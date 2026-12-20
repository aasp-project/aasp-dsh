// Explicit opt-in. Only the two synthetic tasks and their tool exchanges leave this process.
import {readFileSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {scenario} from '../tests/scenario.mjs'
import assert from 'node:assert/strict'

assert(process.argv[2]==='--live' && process.argv[3], 'Pass --live and a local environment file')
const env=parseEnv(readFileSync(process.argv[3],'utf8'))
const {LLM_BASE_URL:base,LLM_API_KEY:credential,LLM_MODEL:model,LLM_PROVIDER:provider}=env
const target=new URL(base)
assert(target.protocol==='https:' && !target.username && !target.password && !target.search && !target.hash)
assert(credential && model && provider && env.LLM_API_PROTOCOL==='openai-completions')
const requests=[]
try {
  const result=await scenario({model,provider,timeout:60000,temperature:0,max:1024,
    async request(body,signal) {
      assert.equal(body.stream,true)
      assert.equal(body.tools.length,1)
      const name=body.tools[0].function.name
      assert(['increment_counter','add_task'].includes(name))
      assert(body.messages.every(m=>['system','user','assistant','tool'].includes(m.role)))
      assert(body.messages.every(m=>m.role!=='user'||[
        'Increment the counter by exactly 3. Call increment_counter with amount "3".',
        'Use add_task to add exactly one task with the title "Review agenda".'
      ].includes(m.content)))
      const bytes=JSON.stringify(body)
      assert(bytes.length<16000 && !bytes.includes(credential))
      const response=await fetch(base.replace(/\/$/,'')+'/chat/completions',{
        method:'POST',redirect:'error',signal,
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+credential},body:bytes
      })
      requests.push({tool:name,continuation:body.messages.at(-1).role==='tool',stream:true,http:response.status})
      return response
    }})
  console.log(JSON.stringify({status:'PASS',model,requests,...result},null,2))
} catch (error) {
  const reason=/^(HTTP [0-9]+|DNS_ERROR|TIMEOUT|MODEL_ERROR|STEP_LIMIT|EMPTY_RESULT|INCOMPLETE_STREAM)$/.test(error.message)?error.message:'SCENARIO_FAILED'
  console.log(JSON.stringify({status:'FAIL',reason,requests},null,2))
  process.exitCode=1
}
