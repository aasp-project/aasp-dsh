import { isDeepStrictEqual } from 'node:util'
import { randomUUID as uid } from 'node:crypto'
import { connectRecords,record,projectionEvent } from './records.js'
import { z } from 'zod'
import { check, data, validateIntent } from './lib/core.js'

export const name = 'aasp-host'
export const inject = ['agents','sessionProjections','agentLoop']

function key(app, projection) {
  for (const part of [app,projection])
    check(typeof part === 'string' && part.length && !part.includes(':'),'INVALID_PROJECTION_KEY')
  return 'aasp:' + app + ':' + projection
}
const schema = z.custom(value => {
  try { data(value); return true } catch { return false }
})
function definition(app, projection) {
  return {
    key:key(app.id,projection), stateVersion:1, stateSchema:schema,
    init:app.init,
    apply(state,event) {
      event=projectionEvent(event)
      if (event.type === app.id+'/checkpoint') return structuredClone(event.data)
      if (event.type === app.id+'/restore') return app.restore(structuredClone(event.data))
      if (event.type === app.id+'/intent') return app.apply(state,event.data.source.operation)
      if (event.type === app.id+'/effect') return app.apply(state,event.data)
      return state
    },
    wire:{viewSchema:schema, view:state => app.read(state,projection)}
  }
}

function adaptSpecs(appId, keys, specs) {
  check(Array.isArray(specs),'INVALID_SPEC')
  const visible = new Set(), seen = new Set()
  const defs = specs.map(spec => {
    const {id,stateVersion,stateSchema,init,apply,wire} = spec ?? {}
    const name = key(appId,id)
    check(!seen.has(id) && Number.isFinite(stateVersion) &&
      [init,apply,stateSchema?.parse].every(fn => typeof fn === 'function'),'INVALID_SPEC')
    seen.add(id)
    const def = {key:name,stateVersion,stateSchema,init,apply(state,event,...args){return apply.call(this,state,projectionEvent(event),...args)}}
    if (wire !== undefined) {
      check(keys.includes(id) && typeof wire?.viewSchema?.parse === 'function' &&
        typeof wire.view === 'function','INVALID_SPEC')
      visible.add(id)
      def.wire = {viewSchema:wire.viewSchema,view:state=>wire.viewSchema.parse(wire.view(state))}
    }
    return def
  })
  check(keys.every(k => visible.has(k)),'INVALID_SPEC')
  return defs
}

export function apply(ctx, config = {}) {
  const apps = new Map(), live = new Map(), pending = new Map()
  const reserved = new Set(), retiring = new Map()
  const consumed = new WeakMap()
  let stopped = false
  const unavailable = 'INSTANCE_UNAVAILABLE'
  function get(id) {
    const x = live.get(id)
    check(!stopped && x && x.entry.active,unavailable)
    return x
  }
  function notify(x) {
    for (const cb of [...x.listeners]) {
      if (x.listeners.has(cb)) try { cb() } catch { x.listeners.delete(cb) }
    }
  }
  async function close(x) {
    if (!live.delete(x.id)) return
    for (const timer of x.jobs) clearTimeout(timer)
    for (const ticket of pending.values()) if (ticket.x === x) ticket.error = Error(unavailable)
    notify(x)
    x.listeners.clear()
    if(x.rotating)await x.rotating
    await x.handle.dispose()
  }
  async function register(app, descriptor, specs) {
    await connectRecords()
    if (retiring.has(app.id)) await retiring.get(app.id)
    check(!stopped && !reserved.has(app.id),'DUPLICATE_APPLICATION')
    const keys = Object.keys(app.projections)
    check(descriptor.id === app.id && Array.isArray(descriptor.projections) &&
      keys.length && keys.length === descriptor.projections.length &&
      keys.every(k => descriptor.projections.includes(k)),'INVALID_MANIFEST')
    const defs = specs === undefined ? keys.map(k => definition(app,k)) : adaptSpecs(app.id,keys,specs)
    const entry = {app,keys,active:false,handles:[],starting:new Set(),descriptor:structuredClone(descriptor)}
    reserved.add(app.id)
    async function release() {
      if (entry.released) return entry.released
      entry.active = false
      apps.delete(app.id)
      entry.released = (async () => {
        const results = await Promise.allSettled([...live.values()].filter(x => x.entry === entry).map(close))
        await Promise.allSettled([...entry.starting])
        for (const h of entry.handles.reverse()) await h.dispose()
        reserved.delete(app.id)
        for (const r of results) if (r.status === 'rejected') throw r.reason
      })()
      retiring.set(app.id,entry.released)
      try { await entry.released } finally { retiring.delete(app.id) }
    }
    entry.release = release
    try {
      for (const def of defs) entry.handles.push(await ctx.sessionProjections.register(def))
      check(!stopped,unavailable)
      entry.active = true
      apps.set(app.id,entry)
      return release
    } catch (e) { await release(); throw e }
  }
  function read(id, projection) {
    const x = get(id)
    check(x.entry.keys.includes(projection),'UNKNOWN_PROJECTION')
    const values = ctx.sessionProjections.snapshot(x.handle.agent.session).values
    const value = values[key(x.entry.app.id,projection)]
    data(value)
    return structuredClone(value)
  }
  function observe(id, projection, value, end) {
    const x = get(id)
    const cb = () => live.has(id) && x.entry.active && !stopped ? value(read(id,projection)) : end()
    x.listeners.add(cb)
    try { cb() } catch (error) { x.listeners.delete(cb); throw error }
    return () => x.listeners.delete(cb)
  }
  async function start(entry, hooks) {
    const id = uid(), sessionId = uid(), {app} = entry
    let setup
    if (entry.descriptor.preset !== undefined) {
      const presets = ctx.get('agentPresets')
      check(presets && typeof entry.descriptor.preset === 'string' && entry.descriptor.preset,'PRESET_UNAVAILABLE')
      const resolved = await presets.resolve(entry.descriptor.preset)
      check(!resolved.broken,'INVALID_PRESET')
      setup = async agentCtx => { await presets.mount(agentCtx,resolved.id) }
    }
    const presetSetup = setup
    if (hooks.setup) setup = async agentCtx => {
      await presetSetup?.(agentCtx)
      await hooks.setup(agentCtx)
    }
    const create=sessionId=>ctx.agents.create({sessionId,setup,agentOptions:{provider:'aasp-local',model:'structured',...config.agentOptions,...hooks.agentOptions}})
    const handle = await create(sessionId)
    try {
      check(entry.active && !stopped,unavailable)
      const saved = hooks.snapshot
      const state = schema.parse(saved === undefined ? app.init() : app.restore(structuredClone(saved)))
      if (saved !== undefined) record(handle.agent.session,app.id+'/restore',structuredClone(saved))
      const x = {entry,id,state,hooks,sessionId,handle,create,owner:uid(),jobs:new Set(),listeners:new Set(),asking:false}
      live.set(id,x)
      return {instance:{id,appId:app.id},binding:{sessionId},owner:x.owner}
    } catch (err) { await handle.dispose(); throw err }
  }
  async function launch(appId, hooks = {}) {
    const entry = apps.get(appId)
    check(entry?.active && !stopped,'UNKNOWN_APP')
    const task = start(entry,hooks)
    entry.starting.add(task)
    try { return await task } finally { entry.starting.delete(task) }
  }
  function write(x, next, type, payload, actor) {
    const {app} = x.entry
    const append = () => record(x.handle.agent.session,app.id+'/'+type,payload)
    const op = type === 'intent' ? payload.source.operation : null
    if (x.hooks.persist) {
      const undo = x.hooks.persist(app.snapshot(structuredClone(next)),op && structuredClone(op),actor)
      try { append() } catch (error) { undo?.(); throw error }
    } else append()
    x.state = next
    notify(x)
  }
  function commit(x, message, actor = 'user') {
    check(get(x.id) === x,unavailable)
    const {app} = x.entry, op = message.source.operation
    const effect = app.effect(structuredClone(op))
    if (effect !== null) data(effect)
    const next = schema.parse(app.apply(structuredClone(x.state),structuredClone(op)))
    write(x,next,'intent',message,actor)
    if (effect !== null) {
      const timer = setTimeout(() => {
        x.jobs.delete(timer)
        if (live.get(x.id) !== x || !x.entry.active) return
        try {
          const after = schema.parse(app.apply(structuredClone(x.state),structuredClone(effect)))
          write(x,after,'effect',effect,'effect')
        } catch { process.emitWarning('AASP follow-up failed') }
      },config.effectDelay ?? 4000)
      x.jobs.add(timer)
    }
    return op.id
  }
  function message(x,intent) {
    validateIntent(intent)
    return {role:'user',id:uid(),content:[{type:'text',text:intent.name}],
      source:{kind:'agent-app-intent',instanceId:x.id,operation:{id:uid(),intent:structuredClone(intent)}}}
  }
  function accept(agent,msg,ticket) {
    ticket.done = true
    try {
      check(ticket.x.handle.agent === agent && ticket.x.id === msg.source.instanceId,unavailable)
      ticket.guard?.(msg.source.operation.id)
      try { ticket.receipt = commit(ticket.x,msg) }
      catch (error) { error.entered = true; throw error }
    } catch (error) { ticket.error = error }
  }
  // During inference, apply the structured input immediately. Consume it once at pre-step.
  ctx.on('agent/inbox/inserted',async ({agent,message:msg}) => {
    const id = msg.source?.operation?.id, ticket = pending.get(id)
    if (!ticket?.duringAsk || ticket.done || agent !== ticket.x.handle.agent) return
    if (!consumed.has(agent)) consumed.set(agent,new Set())
    consumed.get(agent).add(id)
    accept(agent,msg,ticket)
  })
  ctx.on('agent/pre-step',async ({agent,messages},next) => {
    const rest = []
    for (const msg of messages) {
      const id = msg.source?.operation?.id
      if (consumed.get(agent)?.delete(id)) continue
      const ticket = pending.get(id)
      if (!ticket || ticket.x.handle.agent !== agent) { rest.push(msg); continue }
      if (!ticket.done) accept(agent,msg,ticket)
    }
    if (rest.length === messages.length) return next()
    return {kind:'enter',messages:rest}
  })
  async function submit(id,intent,guard) {
    const x = get(id), msg = message(x,intent)
    // An idle boundary belongs to one followup. Queue simultaneous submissions per instance.
    const previous = x.tail ?? Promise.resolve()
    const current = previous.then(() => deliver(x,msg,guard))
    x.tail = current.catch(() => {})
    return current
  }
  // Only the local snapshot-backed adapters opt in. Never replay a business operation.
  const threshold=Number(process.env.AASP_DSH_HISTORY_EVENTS??512)
  check(Number.isSafeInteger(threshold)&&threshold>=32,'INVALID_HISTORY_LIMIT')
  async function maintain(x){
    if(x.rotating)return x.rotating
    if(!x.hooks.checkpointReady?.()||x.asking||x.jobs.size||x.delivering||
        x.handle.agent.session.seq<threshold)return
    const previous=x.handle, state=x.state
    x.rotating=Promise.resolve().then(async()=>{
      let candidate
      try{
        const sessionId=uid()
        candidate=await x.create(sessionId)
        if(live.get(x.id)!==x||x.state!==state||x.asking||x.jobs.size||!x.hooks.checkpointReady())return
        record(candidate.agent.session,x.entry.app.id+'/checkpoint',structuredClone(state))
        const next=ctx.sessionProjections.snapshot(candidate.agent.session).values
        for(const k of x.entry.keys)
          check(isDeepStrictEqual(next[key(x.entry.app.id,k)],read(x.id,k)),'CHECKPOINT_MISMATCH')
        x.handle=candidate
        x.sessionId=sessionId
        candidate=null
        await previous.dispose()
      }catch{process.emitWarning('DSH session maintenance incomplete')}
      finally{if(candidate)await candidate.dispose()}
    }).finally(()=>{x.rotating=null})
    return x.rotating
  }
  async function deliver(x,msg,guard) {
    await maintain(x)
    check(get(x.id) === x,unavailable)
    const agent = x.handle.agent
    const op = msg.source.operation.id, ticket = {x,guard,duringAsk:x.asking}
    x.delivering=true
    pending.set(op,ticket)
    try {
      agent.followup(msg)
      if (!ticket.done) await agent.whenIdle()
      if (ticket.error) throw ticket.error
      check(ticket.receipt,'NOT_DELIVERED')
      return ticket.receipt
    } finally { pending.delete(op); x.delivering=false }
  }
  async function withAgent(id,owner,run) {
    const x = get(id)
    check(x.owner === owner,unavailable)
    await maintain(x)
    check(get(id)===x,unavailable)
    check(!x.asking,'BUSY')
    const turn = Symbol()
    x.asking = turn
    try {
      const active = () => check(get(id) === x && x.asking === turn,unavailable)
      return await run(x.handle.agent,{
        read:k => { active(); return read(id,k) },
        submit:intent => { active(); return commit(x,message(x,intent),'agent') }
      })
    } finally { x.asking = false }
  }
  async function dispose(id,owner) {
    const x = get(id)
    check(x.owner === owner,unavailable)
    await close(x)
    return {instanceId:id,disposed:true}
  }
  // Only expose links for active entries. An old disposer cannot affect a replacement.
  function publish(id, title, href) {
    const entry=apps.get(id)
    check(entry?.active && !stopped,'UNKNOWN_APP')
    check(!entry.link,'DUPLICATE_LINK')
    check(typeof title==='string' && title.trim() && title.length<=80,'INVALID_TITLE')
    check(typeof href==='string' && /^[/]aasp[/][a-z0-9-]+$/.test(href) &&
      ![...apps.values()].some(other=>other.link?.href===href),'INVALID_LINK')
    const link={title,href}
    entry.link=link
    return ()=>{if(entry.link===link)delete entry.link}
  }
  // Pin the exact registration so stale callers cannot access a replacement.
  function forApp(appId) {
    const entry=apps.get(appId)
    check(entry?.active&&!stopped,'UNKNOWN_APP')
    const active=()=>check(entry.active&&apps.get(appId)===entry&&!stopped,unavailable)
    const scoped=fn=>(id,...args)=>{
      active()
      check(get(id).entry===entry,unavailable)
      return fn(id,...args)
    }
    return Object.freeze({
      launch(options){active();return launch(appId,options)},
      publish(title,href){active();return publish(appId,title,href)},
      read:scoped(read), observe:scoped(observe), submit:scoped(submit),
      withAgent:scoped(withAgent), dispose:scoped(dispose)
    })
  }
  const service = {
    forApp,publish,
    count:id=>[...live.values()].filter(x=>x.entry.app.id===id).length,
    catalog:()=>[...apps.keys()].sort().map(id=>({id,...apps.get(id).link})),
    register,launch,submit,dispose,observe,read,withAgent,
    owns:(id,owner) => get(id).owner === owner,
    list:() => [...apps.keys()].sort(),
    projections:appId => [...(apps.get(appId)?.keys ?? [])],
    bindings:() => [...live.values()].map(x=>({id:x.id,appId:x.entry.app.id,sessionId:x.sessionId}))
  }
  ctx.provide('agentApp',service)
  ctx.effect(() => async () => {
    stopped = true
    await Promise.all([...apps.values()].map(a => a.release()))
  })
}
