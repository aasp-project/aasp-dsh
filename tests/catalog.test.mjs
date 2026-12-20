import test from 'node:test'
import assert from 'node:assert/strict'
import {boot} from './runtime.mjs'
test('catalog exposes no capabilities, validates links and survives replacement',async t=>{
  const {ctx,load}=await boot()
  t.after(()=>ctx.fiber.dispose())
  const host=ctx.agentApp
  assert.deepEqual(host.catalog(),[])
  assert.throws(()=>host.publish('missing','Example','/aasp/example'),/UNKNOWN_APP/)
  const old=await load('example-counter')
  const {instance:{id},owner}=await host.launch('counter')
  for(const href of ['https://example.org','//example','javascript:void(0)','/aasp/../x','http://127.0.0.1:1234?secret=1']){
    assert.throws(()=>host.publish('counter','Counter',href),/INVALID_LINK/)
  }
  const stop=host.publish('counter','Counter','/aasp/counter')
  assert.throws(()=>host.publish('counter','Counter','/aasp/counter'),/DUPLICATE_LINK/)
  const view=host.catalog()
  assert.deepEqual(view,[{id:'counter',title:'Counter',href:'/aasp/counter'}])
  view[0].title='mutated'
  assert.equal(host.catalog()[0].title,'Counter')
  await host.dispose(id,owner)
  await ctx.loader.remove(old)
  await ctx.loader.await()
  assert.deepEqual(host.catalog(),[])
  await load('example-counter')
  const remove=host.publish('counter','New','/aasp/counter')
  stop()
  assert.equal(host.catalog()[0].title,'New')
  remove()
  assert.deepEqual(host.catalog(),[{id:'counter'}])
})
test('scoped handles reject foreign instances, wrong grants and replacement registrations',async t=>{
  const {ctx,load}=await boot()
  t.after(()=>ctx.fiber.dispose())
  const old=await load('example-counter')
  await load('example-todo')
  const a=ctx.agentApp.forApp('counter'),b=ctx.agentApp.forApp('todo')
  assert.equal(a.bindings,undefined)
  const x=await a.launch(), y=await b.launch(), id=y.instance.id
  for(const op of [
    ()=>a.read(id,'items'),()=>a.observe(id,'items',()=>{},()=>{}),
    ()=>a.submit(id,{name:'add',payload:{title:'foreign'}}),
    ()=>a.dispose(id,y.owner),()=>a.withAgent(id,y.owner,()=>{})
  ])assert.throws(op,/INSTANCE_UNAVAILABLE/)
  await assert.rejects(b.dispose(id,x.owner),/INSTANCE_UNAVAILABLE/)
  assert.deepEqual(b.read(id,'items'),[])
  const drop=a.publish('Counter','/aasp/counter')
  assert.throws(()=>b.publish('Other','/aasp/counter'),/INVALID_LINK/)
  drop()
  assert.throws(()=>a.publish('Old','http://127.0.0.1:4378'),/INVALID_LINK/)
  await ctx.loader.remove(old)
  await ctx.loader.await()
  await load('example-counter')
  assert.throws(()=>a.launch(),/INSTANCE_UNAVAILABLE/)
  assert.throws(()=>a.publish('Old','/aasp/counter'),/INSTANCE_UNAVAILABLE/)
  await b.dispose(id,y.owner)
})
