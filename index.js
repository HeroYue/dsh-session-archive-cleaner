/**
 * Host half of Delete archived session.
 *
 * The UI receives one deliberately narrow Remote endpoint: `sessionArchiveCleaner/delete`.
 * It validates the archive membership again on the Host before touching any file.
 *
 * This is a plain-JavaScript local bundle. It intentionally has no bare
 * package imports: the profile links it from the user's workspace, outside the
 * installation's node_modules. Gateway's source-mode Remote discovery accepts
 * an ordinary provided service with the public `typertRemote` binding and the
 * public Remote-method metadata that the protocol's decorator writes.
 */
import { ArchiveDeleteError, deleteArchivedSession } from './lib/archive-delete.js'

const REMOTE_METHOD_DESCRIPTOR = '@deepseek-ai/dsh-typert-protocol/remote-methods'
const CORDIS_EFFECT = Symbol.for('cordis.effect')
const SERVICE_KEY = 'sessionArchiveCleaner'

/** Build the structurally identified Remote failure the Gateway encodes unchanged. */
function remoteFailure(error) {
  const failure = new Error(error.message)
  failure.name = 'RemoteError'
  failure.code = error.code
  failure.details = error.details ?? {}
  failure.isDSHRemoteError = true
  return failure
}

class SessionArchiveDeleteService {
  constructor(ctx) {
    this.ctx = ctx
    this.queue = Promise.resolve()
  }

  /**
   * Permanently delete one archived Session and its DSH-owned derived data.
   * Calls are serialized so two clicks cannot race the same Session.
   *
   * @param {{ sessionId?: string }} request - archived Session identity.
   * @returns {Promise<object>} deletion receipt and non-fatal cleanup warnings.
   */
  async delete(request) {
    const run = async () => {
      try {
        return await deleteArchivedSession(this.ctx, request?.sessionId, {
          effectSymbol: CORDIS_EFFECT,
        })
      } catch (error) {
        if (error instanceof ArchiveDeleteError) throw remoteFailure(error)
        throw error
      }
    }
    const result = this.queue.then(run, run)
    this.queue = result.then(() => undefined, () => undefined)
    return result
  }
}

// Equivalent to applying the protocol's `@Remote('delete')` decorator to the
// plain class. Gateway's SRC discovery reads this exact versioned prototype
// descriptor and parses `request` from the class method's parameter list.
Object.defineProperty(SessionArchiveDeleteService.prototype, REMOTE_METHOD_DESCRIPTOR, {
  configurable: true,
  value: {
    version: 1,
    methods: [{ method: 'delete', exportName: 'delete', invocation: { kind: 'direct' } }],
  },
})

export const inject = [
  'agents',
  'sessions',
  'workspaceRegistry',
  'sessionPersistence',
  'sessionQuery',
  'storageDomain',
]

export function apply(ctx) {
  const service = new SessionArchiveDeleteService(ctx)
  Object.defineProperty(service, 'typertRemote', {
    value: Object.freeze({ service, serviceKey: SERVICE_KEY, namespace: SERVICE_KEY }),
    enumerable: false,
  })
  ctx.effect(() => ctx.provide(SERVICE_KEY, service), 'session archive delete: Remote service')
}
