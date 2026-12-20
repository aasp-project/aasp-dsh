import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const location = process.env.AASP_DSH_RUNTIME || '.runtime/dsh.mjs'
export const runtime = await import(pathToFileURL(resolve(location)))
export async function boot(config={}) {
  const {Context,Loader,SessionData,Sessions,Projections,Agents,Llm,SystemPrompt,Tools,NativeTools,Loop}=runtime
  const ctx=new Context()
  ctx.baseUrl=new URL('../',import.meta.url).href
  for(const p of [Loader,SessionData,Sessions,Projections,Agents,Llm,SystemPrompt,Tools,NativeTools]) await ctx.plugin(p)
  await ctx.plugin(Loop,{})
  async function load(name,options={}) {
    const id=await ctx.loader.create({name:'@aasp/dsh-'+name,...options})
    await ctx.loader.await()
    return id
  }
  const host=await load('host',{config})
  return {ctx,host,load}
}
