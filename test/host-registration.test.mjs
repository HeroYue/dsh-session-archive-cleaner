import assert from 'node:assert/strict'
import test from 'node:test'
import { apply } from '../index.js'

test('publishes one plain Gateway-compatible Remote binding without package imports', () => {
  const provided = []
  const cleanups = []
  const ctx = {
    effect(setup) {
      const cleanup = setup()
      cleanups.push(cleanup)
      return cleanup
    },
    provide(name, value) {
      provided.push({ name, value })
      return () => {}
    },
  }

  apply(ctx)

  assert.equal(provided.length, 1)
  const [{ name, value: service }] = provided
  assert.equal(name, 'sessionArchiveCleaner')
  assert.equal(service.typertRemote.serviceKey, 'sessionArchiveCleaner')
  assert.equal(service.typertRemote.namespace, 'sessionArchiveCleaner')
  assert.equal(service.typertRemote.service, service)
  assert.equal(typeof service.delete, 'function')

  const descriptor = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(service),
    '@deepseek-ai/dsh-typert-protocol/remote-methods',
  )
  assert.deepEqual(descriptor?.value, {
    version: 1,
    methods: [{ method: 'delete', exportName: 'delete', invocation: { kind: 'direct' } }],
  })
  assert.equal(/async\s+delete\s*\(\s*request\s*\)/.test(Function.prototype.toString.call(service.delete)), true)
  assert.equal(cleanups.length, 1)
})
