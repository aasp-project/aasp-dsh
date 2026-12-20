import test from 'node:test'
import assert from 'node:assert/strict'
import {boot,runtime} from './runtime.mjs'
import {connect} from '@aasp/dsh-client'
import {applicationPlugin} from '@aasp/dsh-application'
import {application} from '@aasp/dsh-example-counter'

async function setup(t) {
  const h=await boot()
  t.after(()=>h.ctx.fiber.dispose())
  const c=await h.load('example-counter')
  const a=await h.load('example-todo')
  const m=h.ctx.agentApp
  assert.deepEqual(m.list(),['counter','todo'])
  return {...h,c,a,m}
}
async function update(ctx,id,disabled) {
  await ctx.loader.update(id,{disabled})
  await ctx.loader.await()
}
test('application waits for the service with no host installed',async t=>{
  const ctx=new runtime.Context()
  t.after(()=>ctx.fiber.dispose())
  ctx.baseUrl=new URL('../',import.meta.url).href
  await ctx.plugin(runtime.Loader)
  const id=await ctx.loader.create({name:'@aasp/dsh-example-counter'})
  await ctx.loader.await()
  assert.equal(ctx.loader.resolve(id).fiber.state,0)
  assert.equal(ctx.get('agentApp'),undefined)
})
test('reject incomplete metadata and duplicate registrations without replacing the active app',async t=>{
  const {m}=await setup(t)
  assert.throws(()=>applicationPlugin(application,{id:'counter',projections:['count']}),/INVALID_MANIFEST/)
  await assert.rejects(m.register(application,{id:'counter',projections:['count','last']}),/DUPLICATE_APPLICATION/)
  await assert.rejects(m.launch('missing'),/UNKNOWN_APP/)
  assert.deepEqual(m.list(),['counter','todo'])
})
test('one context, two apps, separate agents, replayable projections and disposal',async t=>{
  const {m,ctx}=await setup(t)
  const {instance:{id},owner}=await m.launch('counter')
  const b=(await m.launch('counter')).instance.id
  const todo=(await m.launch('todo')).instance.id
  assert.equal(ctx.agents.list().length,3)
  assert.equal(new Set(m.bindings().map(x=>x.sessionId)).size,3)
  assert.equal(m.read(id,'last'),null)
  await m.submit(id,{name:'increment'})
  assert.equal(m.read(id,'count'),1)
  assert.equal(m.read(b,'count'),0)
  assert.throws(()=>m.read(todo,'count'),/UNKNOWN_PROJECTION/)
  await m.submit(todo,{name:'add',payload:{title:'Read'}})
  assert.equal(m.read(todo,'items').length,1)
  await assert.rejects(m.dispose(id,'wrong'),/INSTANCE_UNAVAILABLE/)
  await m.dispose(id,owner)
  await assert.rejects(m.submit(id,{name:'increment'}),/INSTANCE_UNAVAILABLE/)
  assert.equal(m.read(b,'count'),0)
  assert.equal(ctx.agents.list().length,2)
})
test('disable, re-enable, remove and reinstall without losing a peer',async t=>{
  const {m,c,ctx,load}=await setup(t)
  const x=await m.launch('counter'), y=await m.launch('todo')
  const id=x.instance.id
  let ended=0
  m.observe(id,'count',()=>{},()=>ended++)
  await m.submit(y.instance.id,{name:'add',payload:{title:'Persist'}})
  await update(ctx,c,true)
  assert.equal(ended,1)
  assert.deepEqual(m.list(),['todo'])
  assert.throws(()=>m.read(id,'count'),/INSTANCE_UNAVAILABLE/)
  await update(ctx,c,false)
  const fresh=await m.launch('counter')
  assert.notEqual(fresh.instance.id,id)
  assert.equal(m.read(fresh.instance.id,'count'),0)
  ctx.loader.remove(c)
  await ctx.loader.await()
  assert.deepEqual(m.list(),['todo'])
  await load('example-counter')
  assert.deepEqual(m.list(),['counter','todo'])
  assert.equal(m.read(y.instance.id,'items')[0].title,'Persist')
})
test('host deactivation ends all instances and reactivates dependents',async t=>{
  const {m,host,ctx}=await setup(t)
  const a=await m.launch('counter')
  await m.launch('todo')
  await update(ctx,host,true)
  assert.equal(ctx.get('agentApp'),undefined)
  assert.equal(ctx.agents.list().length,0)
  await assert.rejects(m.launch('counter'),/UNKNOWN_APP/)
  await update(ctx,host,false)
  assert.deepEqual(ctx.agentApp.list(),['counter','todo'])
  assert.throws(()=>ctx.agentApp.read(a.instance.id,'count'),/INSTANCE_UNAVAILABLE/)
})
test('two DSH client contexts use native command and projection interfaces',async t=>{
  const {m}=await setup(t)
  let grant
  const methods=[]
  const c=await connect(runtime,m,{onGrant:g=>grant=g,audit:e=>methods.push(e.endpoint)})
  const a=await c.launch('counter')
  const peer=await connect(runtime,m,{grants:[grant]})
  const stranger=await connect(runtime,m)
  t.after(async()=>{for(const x of [c,peer,stranger])await x.close()})
  const x=await c.attach(a), y=await peer.attach(a)
  await assert.rejects(stranger.attach(a),/INSTANCE_UNAVAILABLE/)
  assert.equal(y.read('count'),0)
  await x.submit({name:'increment',payload:3})
  assert.equal(y.read('count'),3)
  await assert.rejects(y.submit({name:'increment'}),/INSTANCE_UNAVAILABLE/)
  await assert.rejects(peer.dispose(a.instance.id),/INSTANCE_UNAVAILABLE/)
  x.detach()
  const again=await peer.attach(a)
  assert.equal(again.read('count'),3)
  await c.dispose(a.instance.id)
  assert.throws(()=>again.read('count'),/INSTANCE_UNAVAILABLE/)
  assert.ok(['agentApp/launch','agentApp/sendIntent','agentApp/dispose'].every(k=>methods.includes(k)))
})
test('preset capabilities are scoped to the specified agent, unresolved presets leave no agent',async t=>{
  const {m,ctx}=await setup(t)
  const preset='demo-preset'
  await ctx.plugin(runtime.AgentPresetRegistry,{default:preset})
  await ctx.agentPresets.register({id:preset,plugins:[{name:new URL('./preset.mjs',import.meta.url).href}]})
  const app={...application,id:'with-preset'}
  const meta={id:app.id,projections:['count','last']}
  const off=await m.register(app,{...meta,preset:'absent'})
  await assert.rejects(m.launch(app.id))
  assert.equal(m.bindings().length,0)
  assert.equal(ctx.agents.list().length,0)
  await off()
  const stop=await m.register(app,{...meta,preset})
  await m.launch(app.id)
  const agent=ctx.agents.list()[0]
  assert.equal(ctx.agentPresets.composedPreset(agent.ctx),preset)
  assert.ok(agent.ctx.tools.get('preset_probe',agent))
  assert.ok(!ctx.tools.get('preset_probe'))
  await stop()
})
test('a disposed turn cannot write through retained agent actions',async t=>{
  const {m}=await setup(t)
  const {instance:{id},owner}=await m.launch('counter')
  const actions=await m.withAgent(id,owner,async(_,a)=>a)
  await m.withAgent(id,owner,async()=>{
    assert.throws(()=>actions.submit({name:'increment'}),/INSTANCE_UNAVAILABLE/)
  })
  assert.equal(m.read(id,'count'),0)
  await m.dispose(id,owner)
  assert.throws(()=>actions.read('count'),/INSTANCE_UNAVAILABLE/)
})
test('concurrent clients apply at most one edit to a task version',async t=>{
  const {m}=await setup(t)
  const {instance:{id}}=await m.launch('todo')
  await m.submit(id,{name:'add',payload:{title:'Initial'}})
  const [task]=m.read(id,'items')
  const result=await Promise.allSettled(['A','B'].map(title=>
    m.submit(id,{name:'rename',payload:{id:task.id,version:task.version,title}})))
  assert.equal(result.filter(r=>r.status==='fulfilled').length,1)
  assert.equal(result.find(r=>r.status==='rejected').reason.message,'STALE_TASK')
  assert.equal(m.read(id,'items')[0].version,2)
})
