import assert from 'node:assert/strict'
import {runtime,boot} from './runtime.mjs'
import {ChatAdapter} from './adapter.mjs'
import {connect} from '@aasp/dsh-client'

export function fixture(body) {
  const continuation=body.messages.at(-1).role==='tool'
  const name=body.tools[0].function.name
  const args=name==='add_task'?{title:'Review agenda'}:{amount:'3'}
  const delta=continuation?{content:'Done.'}:{tool_calls:[{index:0,id:crypto.randomUUID(),function:{name,arguments:JSON.stringify(args)}}]}
  return new Response('data: '+JSON.stringify({choices:[{delta,finish_reason:continuation?'stop':'tool_calls'}]})+'\n\ndata: [DONE]\n\n')
}

export async function scenario(config) {
  const {ctx,load}=await boot({agentOptions:{provider:config.provider,model:config.model}})
  const m=ctx.agentApp, turns=new Map(), owners=new Map(), report=[]
  const c=await connect(runtime,m,{onGrant:g=>owners.set(g.id,g.owner)})
  try {
    await load('example-counter')
    await load('example-todo')
    ctx.llm.registerAdapter([config.provider],new ChatAdapter(config,turns))
    function tool(name,field,description,convert) {
      ctx.tools.register({name,description,parameters:{type:'object',properties:{[field]:{type:'string'}},
        required:[field],additionalProperties:false},
        output:{schema:{type:'string'},render:(_,s)=>[{type:'text',text:s}]},
        async execute(input,exec) {
          const turn=turns.get(exec.agent?.id)
          assert.ok(turn && turn.tool===name && !exec.signal.aborted && !turn.applied)
          const p=runtime.z.strictObject({[field]:runtime.z.string()}).parse(input)
          turn.actions.submit(convert(p[field]))
          turn.applied=true
          return JSON.stringify({applied:true})
        }
      })
    }
    tool('add_task','title','Add a new task using its exact title.',title=>({name:'add',payload:{title}}))
    tool('increment_counter','amount','Increase the counter by this positive integer written as a string.',s=>({name:'increment',payload:Number(s)}))
    const a=await c.launch('counter'), b=await c.launch('todo')
    const x=await c.attach(a),y=await c.attach(b)
    async function run(binding,tool,prompt) {
      const id=binding.instance.id
      await m.withAgent(id,owners.get(id),async(agent,actions)=>{
        const turn={tool,actions,reason:new Map(),steps:0,chunks:0,emit(){turn.chunks++}}
        turns.set(agent.id,turn)
        try {
          agent.followup(runtime.createUserMessage({content:[{type:'text',text:prompt}],
            source:{kind:'agent-app-intent',instanceId:id,operation:{id:crypto.randomUUID(),intent:{name:'ask',payload:{prompt}}}}}))
          await agent.whenIdle()
          const end=agent.session.snapshotEvents().findLast(e=>e.type==='turn/end')
          if(turn.failure)throw Error(turn.failure)
          assert.equal(end?.data.reason.kind,'completed')
          assert.ok(turn.applied && turn.steps>=2 && turn.chunks>0,'Missing tool or continuation')
          report.push({app:binding.instance.appId,tool,steps:turn.steps,textChunks:turn.chunks,completed:true})
        } finally {turns.delete(agent.id)}
      })
    }
    // Hold the first response at the adapter so the GUI-equivalent input commits first.
    const started=Promise.withResolvers(), release=Promise.withResolvers()
    const send=config.request
    let first=true
    config.request=async(body,signal)=>{
      const response=Promise.resolve(send(body,signal))
      if(first){
        first=false
        started.resolve()
        await release.promise
      }
      return response
    }
    const pending=run(a,'increment_counter','Increment the counter by exactly 3. Call increment_counter with amount "3".')
    try {
      await Promise.race([started.promise,pending])
      await x.submit({name:'increment',payload:2})
      assert.equal(x.read('count'),2)
      assert.deepEqual(y.read('items'),[])
    } finally {release.resolve();await pending}
    assert.equal(x.read('count'),5)
    await run(b,'add_task','Use add_task to add exactly one task with the title "Review agenda".')
    const items=y.read('items')
    assert.equal(items.length,1)
    assert.equal(items[0].title,'Review agenda')
    assert.equal(x.read('count'),5)
    await c.dispose(a.instance.id)
    assert.equal(y.read('items').length,1)
    await c.dispose(b.instance.id)
    assert.equal(ctx.agents.list().length,0)
    return {report,beforeRelease:2,final:5,tasks:items.length,remainingAgents:0}
  } finally {await c.close();await ctx.fiber.dispose()}
}
