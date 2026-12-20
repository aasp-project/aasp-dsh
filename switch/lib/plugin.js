import { check } from '../lib/core.js'

// The application fiber owns the registration, including its disposal barrier.
export function applicationPlugin(app, metadata) {
  const keys = Object.keys(app.projections)
  check(metadata?.id === app.id && Array.isArray(metadata.projections) &&
    metadata.projections.length === keys.length &&
    keys.every(key => metadata.projections.includes(key)), 'INVALID_MANIFEST')
  return {
    name: 'aasp-' + app.id,
    inject: ['agentApp'],
    async apply(ctx) {
      const release = await ctx.agentApp.register(app, metadata)
      ctx.effect(() => release)
    }
  }
}
