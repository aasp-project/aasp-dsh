// Use the running DSH implementation. A second copy cannot operate on
// the session store's private fields. Do not resolve from workspace data.
import {createRequire} from 'node:module'
import {realpathSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
let appendPluginRecord,pluginRecordOf
export async function connectRecords(){
  if(appendPluginRecord)return
  if(!process.argv[1])throw Error('DSH_RUNTIME_REQUIRED')
  const runtime=createRequire(realpathSync(process.argv[1]))
  const store='@deepseek-ai/dsh-session-store'
  if(runtime(store+'/package.json').version!=='0.3.0-rc.2')throw Error('UNSUPPORTED_SESSION_STORE')
  const api=await import(pathToFileURL(runtime.resolve(store)).href)
  if(typeof api.appendPluginRecord!=='function'||typeof api.pluginRecordOf!=='function')throw Error('UNSUPPORTED_SESSION_STORE')
  appendPluginRecord=api.appendPluginRecord
  pluginRecordOf=api.pluginRecordOf
}
const type='plugin:aasp/dsh-host/projection'
export function record(session,name,value){
  appendPluginRecord(session,type,{version:1,name,value})
}
export function projectionEvent(event){
  if(event.type!==type)return event
  const r=pluginRecordOf(event)
  if(r?.data?.version!==1||typeof r.data.name!=='string'||!Object.hasOwn(r.data,'value'))throw Error('INVALID_PROJECTION_RECORD')
  return {...event,type:r.data.name,data:r.data.value}
}
