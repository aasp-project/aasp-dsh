import {check} from '@aasp/core'
import {runtime} from './runtime.mjs'
const {llm}=runtime
async function* frames(response){
  if(!response.ok)throw Error('HTTP '+response.status)
  let buf=''
  for await(const part of response.body.pipeThrough(new TextDecoderStream())){
    buf+=part
    while(buf.includes('\n')){
      const pos=buf.indexOf('\n'),line=buf.slice(0,pos).trim()
      buf=buf.slice(pos+1)
      if(!line.startsWith('data:'))continue
      const json=line.slice(5).trim()
      if(json==='[DONE]')return
      yield JSON.parse(json)
    }
  }
}
const textOf=m=>m.content.filter(c=>c.type==='text').map(c=>c.text).join('')
function message(m,turn){
  if(m.role==='tool')return {role:'tool',content:textOf(m),tool_call_id:m.toolCallId}
  const out={role:m.role,content:textOf(m)}
  const calls=m.content.filter(c=>c.type==='tool-call')
  if(calls.length){
    out.tool_calls=calls.map(c=>({type:'function',id:c.id,function:{name:c.name,arguments:c.arguments}}))
    const reason=turn.reason.get(calls[0].id)
    if(reason)out.reasoning_content=reason
  }
  return out
}
export class ChatAdapter extends llm.LlmAdapter{
  constructor(config,turns){super();this.config=config;this.turns=turns}
  async resolveModel(provider,id){return {provider,id,name:id}}
  async *stream(opts){
    const turn=this.turns.get(opts.sessionId)
    check(turn,'NO_ACTIVE_TURN')
    try{
      check(++turn.steps<=3,'STEP_LIMIT')
      const {model,timeout,temperature,max,request}=this.config
      const start=opts.messages.findLastIndex(m=>m.role==='user')
      check(start>=0)
      const messages=[{role:'system',content:'Use the available tool exactly once to perform the requested action. After the tool returns, confirm briefly in English. Never repeat an action.'},
        ...opts.messages.slice(start).map(m=>message(m,turn))]
      const tools=opts.tools.filter(t=>t.name===turn.tool).map(({name,description,parameters})=>({type:'function',function:{name,description,parameters}}))
      check(tools.length===1,'MISSING_TOOL')
      const signal=AbortSignal.any([AbortSignal.timeout(timeout),opts.signal].filter(Boolean))
      const response=await request({model,temperature,max_tokens:max,stream:true,messages,tools},signal)
      let text='',reason='',finish,usage
      const calls=new Map()
      for await(const frame of frames(response)){
        if(frame.usage)usage=frame.usage
        const choice=frame.choices?.[0]
        if(!choice)continue
        const delta=choice.delta||{}
        if(delta.content){
          if(!text)yield {type:'block-start',index:0,blockType:'text'}
          text+=delta.content
          turn.emit({text:delta.content})
          yield {type:'text-delta',index:0,text:delta.content}
        }
        reason+=delta.reasoning_content||''
        for(const part of delta.tool_calls||[]){
          const i=part.index??0,c=calls.get(i)||{id:'',name:'',arguments:''}
          if(part.id)c.id=part.id
          c.name+=part.function?.name||''
          c.arguments+=part.function?.arguments||''
          calls.set(i,c)
        }
        if(choice.finish_reason)finish=choice.finish_reason
      }
      check(finish==='stop'||finish==='tool_calls','INCOMPLETE_STREAM')
      check(calls.size||text,'EMPTY_RESULT')
      if(text)yield {type:'block-end',index:0,block:{type:'text',text}}
      let index=text?1:0
      for(const c of calls.values()){
        check(c.id&&c.name&&c.arguments)
        if(reason)turn.reason.set(c.id,reason)
        yield {type:'block-start',index,blockType:'tool-call'}
        yield {type:'tool-call-delta',index,id:c.id,name:c.name,argumentsDelta:c.arguments}
        yield {type:'block-end',index,block:{type:'tool-call',...c}}
        index++
      }
      if(usage)yield {type:'usage',usage:{inputTokens:usage.prompt_tokens,outputTokens:usage.completion_tokens}}
      yield {type:'finish',reason:{kind:calls.size?'tool-calls':'stop'}}
    }catch(e){
      turn.failure=/^(HTTP \d+|STEP_LIMIT|INCOMPLETE_STREAM|EMPTY_RESULT)$/.test(e.message)?e.message:
        e.name==='TimeoutError'?'TIMEOUT':e.cause?.code==='ENOTFOUND'?'DNS_ERROR':'MODEL_ERROR'
      throw Error(turn.failure)
    }
  }
}
