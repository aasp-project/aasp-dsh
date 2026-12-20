import { defineApplication } from '@aasp/application'
import { check } from '@aasp/core'
import { applicationPlugin } from '@aasp/dsh-application'
import manifest from './package.json' with {type:'json'}

export const application = defineApplication({
  id:'counter',
  init:() => ({count:0,last:null}),
  apply(state,{intent}) {
    check(intent.name === 'increment','UNKNOWN_INTENT')
    const n = Object.hasOwn(intent,'payload') ? intent.payload : 1
    check(Number.isSafeInteger(n) && Number.isSafeInteger(state.count+n))
    return {count:state.count+n,last:intent}
  },
  projections:{count:s => s.count,last:s => s.last}
})
export const { name, inject, apply } = applicationPlugin(application, manifest.dsh.app)
