import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const [source,binary,archives]=process.argv.slice(2)
assert(source && binary,'Pass paths to the pinned DSH checkout and esbuild executable')
const root=resolve(source)
const bundler=resolve(binary)
assert.equal(execFileSync(bundler,['--version'],{encoding:'utf8'}).trim(),'0.28.1')
mkdirSync('.runtime',{recursive:true})
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim()
assert.equal(git('rev-parse','HEAD'),'3c8592f5417a5cb74e52832ac656260f3a3b58ee')
assert.equal(git('status','--porcelain'),'')
assert.equal(createHash('sha256').update(readFileSync(root+'/pnpm-lock.yaml')).digest('hex'),'cdd22db56ec40d5f140c48276e0d5a5f5cc9cf9253bd8b6b79c08c4dea4a94cd')
const zod=resolve('node_modules/zod')
assert.equal(JSON.parse(readFileSync(zod+'/package.json')).version,'4.6.6')
const aliases=['--alias:dsh-client-session-entry='+root+'/packages/api/session-controller/src/client/sessions/service.ts','--alias:zod='+zod,'--alias:@deepseek-ai/dsh-app-boot='+root+'/packages/boot/app-boot/src/compatibility-preflight.ts']
for (const [pkg,version] of Object.entries({'resolve.exports':'2.0.3',yaml:'2.9.0',zustand:'4.5.7',immer:'10.2.0',semver:'7.8.5'})) {
  const dir=resolve('.runtime/deps',pkg)
  mkdirSync(dir,{recursive:true})
  const file=pkg+'-'+version+'.tgz'
  const tgz=resolve(archives ?? '.runtime',file)
  if (!archives && !existsSync(tgz))
    execFileSync('curl',['-fsSL','--retry','2','--max-time','90','https://registry.npmjs.org/'+pkg+'/-/'+file,'-o',tgz])
  const integrity=createHash('sha512').update(readFileSync(tgz)).digest('base64')
  const lock=readFileSync(root+'/pnpm-lock.yaml','utf8')
  assert(lock.includes('  '+pkg+'@'+version+':\n    resolution: {integrity: sha512-'+integrity+'}'),file)
  execFileSync('tar',['xzf',tgz,'--strip-components','1','-C',dir])
  assert.equal(JSON.parse(readFileSync(dir+'/package.json')).version,version)
  aliases.push('--alias:'+pkg+'='+dir+(pkg==='resolve.exports'?'/dist/index.mjs':''))
}
for(const dir of ['vendor/loader','vendor/include','vendor/cordis','vendor/cosmokit','vendor/schemastery',
  ...'util/deque preset/agent-preset-registry client/modules api/gateway typert/registry client/store util/workspace-path util/brand util/values util/timeout util/crypto util/error typert/protocol llm/llm core/session core/scope core/agent core/agent-loop core/tools core/system-prompt core/tool-registry-native core/session-store core/session-data session/session-persistence session/session-data-persisted session/session-projection'.split(' ').map(p=>'packages/'+p)]){
  const pkg=JSON.parse(readFileSync(root+'/'+dir+'/package.json'))
  aliases.push('--alias:'+pkg.name+'='+root+'/'+dir+'/src')
}
execFileSync(bundler,['scripts/runtime.ts','--bundle',
  "--banner:js=import {createRequire as makeRequire} from 'node:module';const require=makeRequire(import.meta.url);",
  '--metafile=.runtime/inputs.json','--target=node22','--platform=node','--format=esm','--outfile=.runtime/dsh.mjs',...aliases],{stdio:'inherit'})
assert.equal(git('status','--porcelain'),'')

for (const file of Object.keys(JSON.parse(readFileSync('.runtime/inputs.json')).inputs)) {
  const path=resolve(file)
  assert([root,resolve('scripts'),resolve('node_modules'),resolve('.runtime/deps')].some(dir=>path.startsWith(dir+'/')),file)
}

// The source runner has no installed CLI. Expose the SAME bundled functions
// to records.js without shipping a store or replacing an installed one.
import {writeFileSync,symlinkSync,lstatSync,readlinkSync} from 'node:fs'
const facade=resolve('.runtime/session-store')
const link=resolve('node_modules/@deepseek-ai/dsh-session-store')
mkdirSync(resolve('node_modules/@deepseek-ai'),{recursive:true})
if(lstatSync(link,{throwIfNoEntry:false}))
  assert.equal(readlinkSync(link),facade,'Use a clean workspace without a session-store installation')
mkdirSync(facade,{recursive:true})
writeFileSync(facade+'/package.json',JSON.stringify({private:true,type:'module',version:'0.3.0-rc.2',main:'index.js'}))
writeFileSync(facade+'/index.js',"export {appendPluginRecord,pluginRecordOf} from '../dsh.mjs'\n")
if(!existsSync(link))symlinkSync(facade,link,'dir')
