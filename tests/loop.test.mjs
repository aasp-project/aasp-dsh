import test from 'node:test'
import assert from 'node:assert/strict'
import {scenario,fixture} from './scenario.mjs'
test('AgentLoop streams tool calls across two apps and admits a concurrent edit',{timeout:12000},async()=>{
  let requests=0
  const result=await scenario({model:'fixture',provider:'fixture',timeout:5000,max:500,temperature:0,
    request(body){requests++;return fixture(body)}})
  assert.equal(requests,4)
  assert.equal(result.report.length,2)
})
