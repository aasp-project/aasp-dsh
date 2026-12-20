import {check,validateIntent} from '@aasp/core'
const projectionKey = (app,key) => 'aasp:'+app+':'+key

// The caller is a trusted deployment. Never accept grants from RPC payloads.
export async function connect(runtime,host,{grants=[],onTerminal=()=>{},onGrant=()=>{},audit=()=>{}}={}) {
  const {Context,ClientSessions,Gateway,TypertRegistry,z}=runtime
  const rights=new Map()
  for(const {id,owner,access='read'} of grants) {
    check(host.owns(id,owner)&&['read','write'].includes(access),'INSTANCE_UNAVAILABLE')
    rights.set(id,{access})
  }
  let closed=false
  const ctx=new Context()
  const codec={mode:'strict',typeSymbol:'AaspRequest',create:()=>z.record(z.string(),z.unknown())}
  const descriptors=['launch','sendIntent','dispose'].map(method=>({
    id:'agentApp/'+method,namespace:'agentApp',method,service:'agentApp',
    invocation:{kind:'direct'},parameters:[{name:'request',source:'json',wire:'request',codec}],
    result:{mode:'src-json'}
  }))

  const views=new Map(),ended=new Set()
  // A Session's sequenced projection rows outlive the last retained view.
  // Never restart frame numbers on reattachment to the same client context.
  let sequence=0
  const connection={interactions:'none',rpc:{
    open(){throw Error('UNSUPPORTED_STREAM')},
    async call(_,endpoint,{args}){
      const request=structuredClone(args.request)
      audit({kind:'rpc',endpoint,request})
      let value
      try{
        check(!closed,'CLIENT_CLOSED')
        if(endpoint==='agentApp/launch'){
          const {instance,binding,owner}=await host.launch(request.appId)
          try {
            check(!closed,'CLIENT_CLOSED')
            rights.set(instance.id,{owner,access:'write'})
            onGrant({id:instance.id,owner})
            value={instance,binding}
          } catch (error) {
            rights.delete(instance.id)
            await host.dispose(instance.id,owner)
            throw error
          }
        }else if(endpoint==='agentApp/sendIntent'){
          const {instanceId,...intent}=request
          validateIntent(intent)
          check(rights.get(instanceId)?.access==='write','INSTANCE_UNAVAILABLE')
          value=await host.submit(instanceId,intent)
        }else{
          check(endpoint==='agentApp/dispose','UNKNOWN_METHOD')
          value=await host.dispose(request.instanceId,rights.get(request.instanceId)?.owner)
        }
      }catch(e){return {ok:false,error:{code:e.message,message:e.message,details:e.entered?{entered:true}:{}}}}
      return {ok:true,value:structuredClone(value)}
    }
  }}
  ctx.provide('connection',connection)
  await ctx.plugin(TypertRegistry)
  await ctx.plugin(Gateway)
  await ctx.remote.$mount({package:'aasp',descriptors})
  const sessions=new ClientSessions(ctx,ctx.remote)
  async function command(method,request){
    const result=await ctx.remote.agentApp[method](request)
    if(!result.ok)throw Object.assign(Error(result.error.code),{entered:result.error.details?.entered===true})
    return result.value
  }
  function detach(id){
    const v=views.get(id)
    if(!v)return
    views.delete(id)
    for(const stop of v.off)stop()
    v.ref.release()
  }
  function terminal(id){
    if(ended.has(id))return
    const sessionId=views.get(id)?.ref.sessionId
    ended.add(id);detach(id);rights.delete(id)
    if(sessionId)sessions.handleSessionRemoved(sessionId)
    audit({kind:'terminal',id})
    onTerminal(id)
  }
  async function attach({instance:{id,appId},binding:{sessionId}}){
    check(!closed&&rights.has(id)&&!ended.has(id)&&host.bindings().some(b=>b.id===id&&b.sessionId===sessionId&&b.appId===appId),'INSTANCE_UNAVAILABLE')
    detach(id)
    sessions.handleSessionAdded({sessionId,agentAvailable:true,updatedAt:Date.now(),running:false,blank:true})
    const ref=ctx.sessions.retain(sessionId,{source:'aasp',connection:false})
    const v={ref,off:[]}
    views.set(id,v)
    try {
      await ref.ready
      check(views.get(id)===v&&!ended.has(id),'INSTANCE_UNAVAILABLE')
      const active=()=>check(views.get(id)===v&&!ended.has(id),'INSTANCE_UNAVAILABLE')
      const face=key=>{
        active()
        audit({kind:'ctx.sessions.faceOf',id,key})
        return ctx.sessions.binding(sessionId).session.projections.faceOf(projectionKey(appId,key))
      }
      for(const key of host.projections(appId)){
        const k=projectionKey(appId,key)
        v.off.push(host.observe(id,key,val=>{
          const seq=++sequence
          {
            if(views.get(id)!==v||ended.has(id)){audit({kind:'discard',id});return}
            sessions.handleControlFrame({type:'projection',sessionId,seq,changes:[{key:k,val}]})
          }
        },()=>terminal(id)))
      }
      return {
        read(key){return structuredClone(face(key).getSnapshot())},
        observe(key,fn){
          const f=face(key)
          const stop=f.subscribe(()=>{if(views.get(id)===v)fn(structuredClone(f.getSnapshot()))})
          v.off.push(stop);return stop
        },
        async submit(intent){active();validateIntent(intent);return command('sendIntent',{instanceId:id,...intent})},
        detach(){if(views.get(id)===v)detach(id)}
      }
    } catch (error) { if (views.get(id)===v) detach(id); throw error }
  }
  return {ctx,attach,launch:appId=>command('launch',{appId}),
    status:id=>ended.has(id)?'disposed':views.has(id)?'attached':'unknown',
    async dispose(id){
      try{
        const ack=await command('dispose',{instanceId:id})
        check(ack.instanceId===id&&ack.disposed===true,'INVALID_ACK')
        terminal(id)
        return ack
      }catch(e){
        if(!ended.has(id))detach(id)
        throw e
      }
    },
    async close(){closed=true;rights.clear();for(const id of views.keys())detach(id);await ctx.fiber.dispose()}
  }
}
