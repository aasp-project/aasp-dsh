import {cpSync,existsSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const slug=process.argv[2]
if(!/^[a-z][a-z0-9-]{1,39}$/.test(slug||'')||['switch','todo','apps','host','frameink','research-workspace'].includes(slug))
  throw Error('Choose a unique lowercase application slug, 2 to 40 characters.')
const title=slug[0].toUpperCase()+slug.slice(1)
const dest=resolve(slug)
if(existsSync(dest))throw Error('Destination exists')
const src=fileURLToPath(new URL('./switch/',import.meta.url))
cpSync(src,dest,{recursive:true,errorOnExist:true,force:false})
for(const file of ['package.json','index.js','view.js','cordis.patch.yml','README.md','README.zh-CN.md']){
  const out=join(dest,file)
  let data=readFileSync(out,'utf8').replaceAll('switch',slug).replaceAll('Switch',title)
  data=data.replaceAll('@aasp/dsh-example-'+slug,'aasp-local-'+slug)
  if(file==='package.json'){
    const pkg=JSON.parse(data)
    pkg.version='0.1.0-dev.0'
    pkg.private=true
    for(const key of ["homepage","repository","bugs","keywords"])delete pkg[key]
    data=JSON.stringify(pkg,null,2)+'\n'
  }else data=data.replaceAll('0.1.1-preview.11','0.1.0-dev.0')
  writeFileSync(out,data)
}
console.log('Created',slug,'with a Boolean state example. Review the manifest and reducer before distribution.')
