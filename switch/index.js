import {view} from './view.js'
import {randomUUID} from 'node:crypto'
import {defineApplication} from './lib/application.js'
import {applicationPlugin} from './lib/plugin.js'
import pkg from './package.json' with {type:'json'}

const app=defineApplication({
  id:'switch',init:()=>false,
  apply(value,{intent}){
    if(intent.name!=='flip')throw Error('UNKNOWN_INTENT')
    return !value
  },
  projections:{enabled:value=>value}
})
const plugin=applicationPlugin(app,pkg.dsh.app)
export const name=plugin.name
export const inject=[...plugin.inject,'webServer']
export async function apply(ctx){
  await plugin.apply(ctx)
  const host=ctx.agentApp.forApp(app.id)
  let current, busy=false, revision=randomUUID()
  const path='/aasp/switch'
  ctx.effect(()=>ctx.webServer.register({kind:'exact',path,async handler(req,res,peer){
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
    if(peer?.principal.kind!=='owner'){res.writeHead(403);return res.end()}
    const query=new URL(req.url,'http://localhost').searchParams
    const zh=query.get('lang')==='zh'
    res.setHeader('Content-Type','text/html; charset=utf-8')
    res.setHeader('Referrer-Policy','same-origin')
    const conflict=()=>{
      res.writeHead(409)
      res.end(view(zh,null,false,revision,zh?'状态已变化或操作尚未完成，请刷新核对。':'Another action is pending or the state has changed. Refresh to check.'))
    }
    if(busy)return conflict()
    if(req.method==='POST'){
      if(req.headers.origin!==ctx.webServer.protocol+'//'+req.headers.host){res.writeHead(403);return res.end()}
      if(query.get('rev')!==revision)return conflict()
      const action=query.get('action')
      busy=true
      try{
        if(action==='start'&&!current)current=await host.launch()
        else if(action==='flip'&&current)await host.submit(current.instance.id,{name:'flip'})
        else if(action==='stop'&&current){
          await host.dispose(current.instance.id,current.owner)
          current=undefined
        }else return conflict()
      }catch{
        res.writeHead(503)
        return res.end(view(zh,null,false,revision,zh?'尚未确认操作结果，请刷新核对。':'Result unconfirmed. Refresh to check before trying again.'))
      }finally{revision=randomUUID();busy=false}
      res.writeHead(303,{location:zh?path+"?lang=zh":path});return res.end()
    }
    if(req.method!=='GET'){res.writeHead(405);return res.end()}
    const on=current&&host.read(current.instance.id,'enabled')
    res.end(view(zh,current,on,revision))
  }}))
  ctx.effect(()=>host.publish('Switch',path))
}
