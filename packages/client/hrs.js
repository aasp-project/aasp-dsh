import {check,equal} from '@aasp/core'
import {connect} from './index.js'

// A trusted deployment supplies these transport hooks. No hook or grant is decoded from HRS.
export function remoteBinding(runtime,{audit=()=>{},deliver=fn=>fn(),reply=value=>value}={}){
  return (manager,appId)=>{
    const local=manager.forApp(appId),sessions=new Map(),closing=new Set()
    let stopped=false
    function get(id){
      const s=sessions.get(id)
      check(s&&!s.ended,'INSTANCE_UNAVAILABLE')
      return s
    }
    function closeClient(s){
      if(s.closing)return s.closing
      s.closing=Promise.resolve().then(()=>s.client.close())
      closing.add(s.closing)
      s.closing.then(()=>closing.delete(s.closing),()=>closing.delete(s.closing))
      return s.closing
    }
    async function launch(options){
      check(!stopped,'INSTANCE_UNAVAILABLE')
      const s={}
      // One private Client per launch keeps grants, admission guards and Session references separate.
      const adapter={
        async launch(requested){
          check(requested===appId&&!s.id,'UNKNOWN_APP')
          const result=await local.launch(options)
          s.id=result.instance.id
          s.owner=result.owner
          return result
        },
        bindings:()=>manager.bindings().filter(b=>b.id===s.id&&b.appId===appId),
        projections:()=>manager.projections(appId),
        observe(id,key,value,end){
          check(id===s.id,'INSTANCE_UNAVAILABLE')
          return local.observe(id,key,v=>deliver(()=>value(v),'projection'),()=>deliver(end,'terminal'))
        },
        async submit(id,intent){
          check(id===s.id&&s.ticket,'INSTANCE_UNAVAILABLE')
          const ticket=s.ticket
          const result=await local.submit(id,intent,input=>{
            ticket.guard(input)
            ticket.input=input
          })
          check(typeof result==='string','INVALID_ACK')
          audit({kind:'sendIntent',id,responseType:typeof result})
          return reply(result,'agentApp/sendIntent')
        },
        async dispose(id,owner){
          check(id===s.id&&owner===s.owner,'INSTANCE_UNAVAILABLE')
          const ack=await local.dispose(id,owner)
          return reply(ack,'agentApp/dispose')
        }
      }
      s.client=await connect(runtime,adapter,{audit,onTerminal(id){
        if(s.ended||id!==s.id)return
        check(!manager.bindings().some(b=>b.id===id),'BARRIER_NOT_ESTABLISHED')
        audit({kind:'barrier',id})
        s.ended=true
        sessions.delete(id)
        s.off?.()
        try{s.end?.()}finally{closeClient(s)}
      }})
      try{
        const response=await s.client.launch(appId)
        check(response.instance.id===s.id&&response.instance.appId===appId,'INVALID_ACK')
        s.view=await s.client.attach(response)
        check(!stopped&&!s.ended,'INSTANCE_UNAVAILABLE')
        sessions.set(s.id,s)
        return {...response,owner:s.owner}
      }catch(e){
        if(s.id)await local.dispose(s.id,s.owner).catch(()=>{})
        await closeClient(s)
        throw e
      }
    }
    return {
      launch,withAgent:local.withAgent,
      read(id,key){
        const value=get(id).view.read(key)
        if(value!==undefined){
          check(equal(value,local.read(id,key)),'WIRE_DIVERGENCE')
          audit({kind:'wire-match',id,key})
        }
        return value
      },
      observe(id,key,pulse,end){
        const s=get(id)
        check(!s.off,'ALREADY_TRACKED')
        s.end=end
        // This listener is registered after all faces. One pulse samples the whole commit.
        s.off=local.observe(id,key,()=>pulse(),()=>{})
        return s.off
      },
      async submit(id,intent,guard){
        const s=get(id)
        check(!s.ticket,'BUSY')
        const ticket=s.ticket={guard}
        try{
          const ack=await s.view.submit(intent)
          check(typeof ack==='string'&&typeof ticket.input==='string','UNCONFIRMED')
          // The remote receipt is opaque. Only the trusted admission ticket identifies the input.
          return ticket.input
        }finally{s.ticket=null}
      },
      async dispose(id,owner){
        const s=get(id)
        check(s.owner===owner,'INSTANCE_UNAVAILABLE')
        return s.client.dispose(id)
      },
      async close(){
        stopped=true
        await Promise.allSettled([...sessions.values()].map(async s=>{
          try{await local.dispose(s.id,s.owner)}finally{await closeClient(s)}
        }))
        sessions.clear()
        await Promise.allSettled([...closing])
      }
    }
  }
}
