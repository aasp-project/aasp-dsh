import {boot,runtime} from '../tests/runtime.mjs'
import {connect} from '@aasp/dsh-client'

const {ctx,load}=await boot()
try {
  await load('example-counter')
  await load('example-todo')
  const manager=ctx.agentApp
  const client=await connect(runtime,manager)
  try {
    const a=await client.launch('counter')
    const b=await client.launch('todo')
    const x=await client.attach(a),y=await client.attach(b)
    await x.submit({name:'increment',payload:3})
    await y.submit({name:'add',payload:{title:'Review agenda'}})
    console.log('Applications',manager.list())
    console.log('Count',x.read('count'),'tasks',y.read('items').length)
    await client.dispose(a.instance.id)
    await client.dispose(b.instance.id)
    console.log('Remaining agents',ctx.agents.list().length)
  } finally {await client.close()}
} finally {await ctx.fiber.dispose()}
