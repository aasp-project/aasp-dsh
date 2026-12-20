import {catalog} from './catalog.js'
export const name='aasp-directory'
export const inject=['agentApp','webServer']
export function apply(ctx){
  for(const path of ['/aasp','/aasp/apps.json']){
    ctx.effect(()=>ctx.webServer.register({kind:'exact',path,handler(req,res,peer){
      res.setHeader('Cache-Control','no-store')
      res.setHeader('Referrer-Policy','no-referrer')
      res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
      if(peer?.principal.kind!=='owner'){res.writeHead(403);return res.end()}
      if(req.method!=='GET'){res.writeHead(405);return res.end()}
      const apps=ctx.agentApp.catalog().map(app=>({...app,instances:ctx.agentApp.count(app.id)}))
      if(path.endsWith('.json')){
        res.setHeader('Content-Type','application/json')
        return res.end(JSON.stringify(apps))
      }
      res.setHeader('Content-Type','text/html; charset=utf-8')
      res.end(catalog(apps,new URL(req.url,'http://localhost').searchParams.get('lang')==='zh',true))
    }}))
  }
}
