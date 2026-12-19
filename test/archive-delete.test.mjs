import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import test from 'node:test'
import { ArchiveDeleteError, deleteArchivedSession } from '../lib/archive-delete.js'

const SESSION_ID = 'session-11111111-1111-4111-8111-111111111111'
const KEEP_ID = 'session-22222222-2222-4222-8222-222222222222'

async function temporarySessionLayout(t) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-archive-delete-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const sessionDir = join(root, '--project--', SESSION_ID)
  const keepDir = join(root, '--project--', KEEP_ID)
  await mkdir(sessionDir, { recursive: true })
  await mkdir(keepDir, { recursive: true })
  const current = join(sessionDir, 'session.v4.jsonl.zstd')
  await writeFile(join(sessionDir, 'session.jsonl.zstd'), 'old generation')
  await writeFile(current, 'current generation')
  await writeFile(join(keepDir, 'session.v4.jsonl.zstd'), 'keep me')
  return { root, sessionDir, keepDir, current }
}

function fakeContext(layout, options = {}) {
  const calls = []
  const state = {
    archived: options.archived === false ? new Set() : new Set([SESSION_ID]),
    pinned: new Set(options.pinned === false ? [] : [SESSION_ID]),
    liveAgent: options.live === true ? { id: SESSION_ID } : undefined,
    liveSession: options.live === true ? { id: SESSION_ID } : undefined,
  }
  const workspace = {
    id: 'workspace-1',
    sessionIds: [SESSION_ID, KEEP_ID],
    async detachSession(sessionId) {
      calls.push(['detachSession', sessionId])
      this.sessionIds = this.sessionIds.filter((id) => id !== sessionId)
    },
  }
  const effectSymbol = Symbol('effect')
  const serviceContext = {}
  const fiber = {
    _disposables: [],
  }
  const effect = async () => {
    calls.push(['disposeEffect'])
    state.liveAgent = undefined
    state.liveSession = undefined
  }
  Object.defineProperty(effect, effectSymbol, {
    value: { label: `agentLoop.lifecycle(${SESSION_ID})` },
  })
  if (options.live !== true || options.hasLifecycleEffect !== false) fiber._disposables.push(effect)
  serviceContext.fiber = fiber

  const ctx = {
    workspaceRegistry: {
      get archivedSessionIds() { return [...state.archived] },
      list: () => [workspace],
      async unarchiveSession(sessionId) {
        calls.push(['unarchiveSession', sessionId])
        state.archived.delete(sessionId)
      },
      async unpinSession(sessionId) {
        calls.push(['unpinSession', sessionId])
        state.pinned.delete(sessionId)
      },
    },
    agents: { get: () => state.liveAgent },
    sessions: { get: () => state.liveSession },
    sessionPersistence: {
      async stat(sessionId) {
        calls.push(['stat', sessionId])
        if (options.missingStat === true) return undefined
        if (sessionId !== SESSION_ID) return undefined
        return {
          location: {
            kind: 'jsonl',
            path: options.statPath ?? layout.current,
          },
        }
      },
    },
    sessionQuery: {
      async searchSessions(request) {
        calls.push(['searchSessions', request])
        if (options.searchError !== undefined) throw options.searchError
        return {}
      },
    },
    storageDomain: {
      get(name) {
        calls.push(['storageDomain.get', name])
        if (options.cacheError !== undefined) throw options.cacheError
        return {
          table(tableName) {
            assert.equal(tableName, 'sessions')
            return {
              get() { return undefined },
              async delete(key) {
                calls.push(['cacheDelete', key])
                return true
              },
            }
          },
        }
      },
    },
    emit(name, sessionId) {
      calls.push(['emit', name, sessionId])
    },
    reflect: {
      _getImpl(serviceName) {
        if (serviceName === 'sessionController' && options.live === true) {
          return { ctx: serviceContext }
        }
        return undefined
      },
    },
  }
  return { ctx, calls, state, effectSymbol }
}

test('deletes an archived cold Session, its derived records, and no sibling Session', async (t) => {
  const layout = await temporarySessionLayout(t)
  const { ctx, calls, state, effectSymbol } = fakeContext(layout)

  const receipt = await deleteArchivedSession(ctx, SESSION_ID, { effectSymbol })

  assert.deepEqual(receipt, {
    deleted: true,
    sessionId: SESSION_ID,
    removedLog: true,
    removedProjectionCache: true,
    searchReconciled: true,
    warnings: [],
  })
  await assert.rejects(stat(layout.sessionDir), { code: 'ENOENT' })
  assert.equal((await stat(join(layout.keepDir, 'session.v4.jsonl.zstd'))).isFile(), true)
  assert.deepEqual(calls.slice(0, 4), [
    ['stat', SESSION_ID],
    ['searchSessions', { query: 'dsh-archive-delete-reconcile', limit: 1 }],
    ['storageDomain.get', 'session_projcache'],
    ['cacheDelete', SESSION_ID],
  ])
  assert.ok(calls.some(call => JSON.stringify(call) === JSON.stringify(['detachSession', SESSION_ID])))
  assert.ok(calls.some(call => JSON.stringify(call) === JSON.stringify(['unarchiveSession', SESSION_ID])))
  assert.ok(calls.some(call => JSON.stringify(call) === JSON.stringify(['emit', 'api-session/removed', SESSION_ID])))
  assert.equal(state.archived.has(SESSION_ID), false)
  assert.equal(state.pinned.has(SESSION_ID), false)
  assert.deepEqual((await ctx.workspaceRegistry.list())[0].sessionIds, [KEEP_ID])
})

test('refuses an unarchived Session before touching persistence or caches', async (t) => {
  const layout = await temporarySessionLayout(t)
  const { ctx, calls, effectSymbol } = fakeContext(layout, { archived: false })

  await assert.rejects(
    deleteArchivedSession(ctx, SESSION_ID, { effectSymbol }),
    (error) => error instanceof ArchiveDeleteError && error.code === 'session-archive/not-archived',
  )
  assert.deepEqual(calls, [])
  assert.equal((await stat(layout.current)).isFile(), true)
})

test('releases a live archived Session through its owner lifecycle effect before deleting the log', async (t) => {
  const layout = await temporarySessionLayout(t)
  const { ctx, calls, state, effectSymbol } = fakeContext(layout, { live: true })

  const receipt = await deleteArchivedSession(ctx, SESSION_ID, { effectSymbol })

  assert.equal(receipt.deleted, true)
  assert.equal(receipt.warnings.length, 0)
  assert.equal(calls[0][0], 'disposeEffect')
  assert.equal(state.liveAgent, undefined)
  assert.equal(state.liveSession, undefined)
  assert.ok(calls.findIndex(call => call[0] === 'stat') > calls.findIndex(call => call[0] === 'disposeEffect'))
  await assert.rejects(stat(layout.sessionDir), { code: 'ENOENT' })
})

test('keeps the Session intact when a live Session has no discoverable owner effect', async (t) => {
  const layout = await temporarySessionLayout(t)
  const { ctx, calls, effectSymbol } = fakeContext(layout, { live: true, hasLifecycleEffect: false })

  await assert.rejects(
    deleteArchivedSession(ctx, SESSION_ID, { effectSymbol }),
    (error) => error instanceof ArchiveDeleteError && error.code === 'session-archive/live-session',
  )
  assert.deepEqual(calls, [])
  assert.equal((await stat(layout.current)).isFile(), true)
})

test('refuses a log outside its Session-owned directory without deleting it', async (t) => {
  const layout = await temporarySessionLayout(t)
  const elsewhere = join(layout.root, 'somewhere-else')
  await mkdir(elsewhere, { recursive: true })
  const outsideFile = join(elsewhere, 'session.v4.jsonl.zstd')
  await writeFile(outsideFile, 'do not delete')
  const { ctx, calls, effectSymbol } = fakeContext(layout, { statPath: outsideFile })

  await assert.rejects(
    deleteArchivedSession(ctx, SESSION_ID, { effectSymbol }),
    (error) => error instanceof ArchiveDeleteError && error.code === 'session-archive/unsafe-location',
  )
  assert.equal(basename(dirname(outsideFile)), 'somewhere-else')
  assert.equal((await stat(outsideFile)).isFile(), true)
  assert.equal((await stat(layout.current)).isFile(), true)
  assert.deepEqual(calls.map(call => call[0]), ['stat'])
})

test('cleans a dangling archive entry whose log is already absent', async (t) => {
  const layout = await temporarySessionLayout(t)
  const { ctx, state, effectSymbol } = fakeContext(layout, { missingStat: true })

  const receipt = await deleteArchivedSession(ctx, SESSION_ID, { effectSymbol })

  assert.equal(receipt.deleted, true)
  assert.equal(receipt.removedLog, false)
  assert.deepEqual(receipt.warnings, [])
  assert.equal(state.archived.has(SESSION_ID), false)
  assert.equal((await stat(layout.current)).isFile(), true)
})

test('reports derived-cache cleanup failures after the log is gone', async (t) => {
  const layout = await temporarySessionLayout(t)
  const { ctx, effectSymbol } = fakeContext(layout, {
    searchError: Object.assign(new Error('index unavailable'), { code: 'SESSION_QUERY_INDEX_FAILED' }),
    cacheError: new Error('cache domain unavailable'),
  })

  const receipt = await deleteArchivedSession(ctx, SESSION_ID, { effectSymbol })

  assert.equal(receipt.deleted, true)
  assert.equal(receipt.removedLog, true)
  assert.equal(receipt.searchReconciled, false)
  assert.equal(receipt.warnings.some(line => line.startsWith('search index: ')), true)
  assert.equal(receipt.warnings.some(line => line.startsWith('projection cache: ')), true)
  await assert.rejects(stat(layout.sessionDir), { code: 'ENOENT' })
})
