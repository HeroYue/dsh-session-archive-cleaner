/**
 * Host-side, idempotent cleanup for one archived Session.
 *
 * The public archive action only hides a Session. DSH 0.3.0-rc.4 has no
 * Session-deletion API, so this module removes the exact Session-owned records
 * its storage, workspace, and projection services expose and keeps the rest of
 * the installation untouched. It never removes workspace directories or files.
 */
import { lstat, rm } from 'node:fs/promises'
import { basename, dirname } from 'node:path'

/** A refusal or expected failure that should keep its stable wire code. */
export class ArchiveDeleteError extends Error {
  constructor(code, message, details = {}) {
    super(message)
    this.name = 'ArchiveDeleteError'
    this.code = code
    this.details = details
  }
}

/** Error text from an unknown rejection without leaking a stack into a receipt. */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

/** Find one labeled Cordis effect on a Fiber (the same metadata getEffects() projects). */
function findEffect(fiber, label, effectSymbol) {
  if (fiber === undefined || effectSymbol === undefined) return undefined
  let disposables
  try {
    disposables = [...(fiber._disposables ?? [])]
  } catch {
    return undefined
  }
  return disposables.find((dispose) => dispose?.[effectSymbol]?.label === label)
}

/**
 * Release a live archived Session through the lifecycle effect that owns it.
 * SessionController creates the Agent handle internally and does not retain the
 * handle; its owner effect is the exact existing teardown capability. Calling
 * that single effect stops the loop, closes its writer, removes the Session
 * and Agent from their registries, and then lets us remove the files safely.
 */
async function disposeLiveSession(ctx, sessionId, effectSymbol) {
  let disposer
  let ownerFiber
  let loopFiber
  try {
    ownerFiber = ctx.reflect?._getImpl?.('sessionController')?.ctx?.fiber
    loopFiber = ctx.reflect?._getImpl?.('agentLoop')?.ctx?.fiber
  } catch {
    // Fall through to the stable live-session refusal below.
  }
  disposer = findEffect(ownerFiber, `agentLoop.lifecycle(${sessionId})`, effectSymbol)
  if (disposer === undefined) {
    disposer = findEffect(loopFiber, `agentLoop.scope(${sessionId})`, effectSymbol)
  }
  if (disposer === undefined) {
    throw new ArchiveDeleteError(
      'session-archive/live-session',
      'The archived Session is still live and could not be released. Restart DeepSeek Harness and try again.',
      { sessionId },
    )
  }
  await disposer()
  if (ctx.agents.get(sessionId) !== undefined || ctx.sessions.get(sessionId) !== undefined) {
    throw new ArchiveDeleteError(
      'session-archive/live-session',
      'The archived Session is still live after teardown. Nothing was deleted.',
      { sessionId },
    )
  }
}

/** Remove only the directory the persistence backend reports as this Session's own. */
async function removeSessionDirectory(sessionId, file) {
  const dir = dirname(file)
  if (basename(dir) !== sessionId || sessionId === '.' || sessionId === '..') {
    throw new ArchiveDeleteError(
      'session-archive/unsafe-location',
      'The Session log is not in its expected Session-owned directory. Nothing was deleted.',
      { sessionId },
    )
  }
  let info
  try {
    info = await lstat(dir)
  } catch (error) {
    if (error?.code === 'ENOENT') return false
    throw error
  }
  if (!info.isDirectory() || info.isSymbolicLink()) {
    throw new ArchiveDeleteError(
      'session-archive/unsafe-location',
      'The Session log directory is a link or not a directory. Nothing was deleted.',
      { sessionId },
    )
  }
  await rm(dir, { recursive: true, force: false, maxRetries: 3, retryDelay: 50 })
  return true
}

/** Let fire-and-forget detach work queued by listeners run before final cache cleanup. */
async function settleListeners() {
  await new Promise(resolve => setTimeout(resolve, 0))
}

/**
 * Delete one archived Session.
 *
 * Preconditions are checked before any destructive action. After the Session
 * log is removed, cleanup of DSH-derived state is best-effort and reported in
 * `warnings`; the durable Session deletion itself remains successful.
 *
 * @param {object} ctx - Host Cordis context carrying the injected services.
 * @param {string} sessionId - exact archived Session id.
 * @param {{ effectSymbol?: symbol }} options - Cordis effect metadata symbol.
 * @returns {Promise<object>} deletion receipt.
 */
export async function deleteArchivedSession(ctx, sessionId, options = {}) {
  if (typeof sessionId !== 'string' || sessionId.length === 0) {
    throw new ArchiveDeleteError('session-archive/invalid-request', 'A Session id is required.', {})
  }
  const registry = ctx.workspaceRegistry
  if (!registry.archivedSessionIds.includes(sessionId)) {
    throw new ArchiveDeleteError(
      'session-archive/not-archived',
      'Only an archived Session can be permanently deleted.',
      { sessionId },
    )
  }

  const warnings = []
  const wasLive = ctx.agents.get(sessionId) !== undefined || ctx.sessions.get(sessionId) !== undefined
  if (wasLive) {
    await disposeLiveSession(ctx, sessionId, options.effectSymbol)
    await settleListeners()
  }

  const snapshot = await ctx.sessionPersistence.stat(sessionId)
  const file = snapshot?.location?.kind === 'jsonl' ? snapshot.location.path : undefined
  let removedLog = false
  if (file !== undefined) {
    removedLog = await removeSessionDirectory(sessionId, file)
  }

  // Make the disposable full-text index observe the missing source and drop its rows now.
  let searchReconciled = false
  try {
    await ctx.sessionQuery.searchSessions({
      query: 'dsh-archive-delete-reconcile',
      limit: 1,
    })
    searchReconciled = true
  } catch (error) {
    if (error?.code !== 'SESSION_QUERY_SEARCH_DISABLED') {
      warnings.push(`search index: ${messageOf(error)}`)
    }
  }

  // The projection cache is a per-record storage-domain document. Delete through
  // the domain so memory, its index, and its durable medium stay in agreement.
  let removedProjectionCache = false
  try {
    const domain = ctx.storageDomain?.get('session_projcache')
    if (domain !== undefined) {
      removedProjectionCache = await domain.table('sessions').delete(sessionId)
    }
  } catch (error) {
    warnings.push(`projection cache: ${messageOf(error)}`)
  }
  // A detach checkpoint is dispatched asynchronously. If one landed after our
  // delete above, remove it once more (the domain serializes both operations).
  if (wasLive && removedProjectionCache) {
    await settleListeners()
    try {
      const domain = ctx.storageDomain?.get('session_projcache')
      if (domain !== undefined && domain.table('sessions').get(sessionId) !== undefined) {
        removedProjectionCache = await domain.table('sessions').delete(sessionId)
      }
    } catch (error) {
      warnings.push(`projection cache: ${messageOf(error)}`)
    }
  }

  // Drop the dangling registry references. Each step is independent so one
  // failed bookkeeping write cannot prevent the others after the log is gone.
  for (const workspace of [...registry.list()]) {
    if (!workspace.sessionIds.includes(sessionId)) continue
    try {
      await workspace.detachSession(sessionId)
    } catch (error) {
      warnings.push(`workspace membership: ${messageOf(error)}`)
    }
  }
  try {
    await registry.unpinSession(sessionId)
  } catch (error) {
    warnings.push(`pin state: ${messageOf(error)}`)
  }
  try {
    await registry.unarchiveSession(sessionId)
  } catch (error) {
    warnings.push(`archive state: ${messageOf(error)}`)
  }

  // Cold rows have no session/disposed edge, so remove their Client list row too.
  try {
    ctx.emit('api-session/removed', sessionId)
  } catch (error) {
    warnings.push(`session list notification: ${messageOf(error)}`)
  }

  return {
    deleted: true,
    sessionId,
    removedLog,
    removedProjectionCache,
    searchReconciled,
    warnings,
  }
}
