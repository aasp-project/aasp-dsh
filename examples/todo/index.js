import { defineApplication } from '@aasp/application'
import { check } from '@aasp/core'
import { applicationPlugin } from '@aasp/dsh-application'
import manifest from './package.json' with {type:'json'}

export const application = defineApplication({
  id:'todo',
  init:() => [],
  apply(tasks,{id,intent}) {
    if (intent.name === 'add' || intent.name === 'rename')
      check(typeof intent.payload?.title === 'string' && intent.payload.title.trim().length)
    if (intent.name === 'add')
      return [...tasks,{id,title:intent.payload.title,version:1,done:false}]
    check(intent.name === 'rename' || intent.name === 'complete','UNKNOWN_INTENT')
    const current = tasks.find(t => t.id === intent.payload.id)
    check(current && current.version === intent.payload.version,'STALE_TASK')
    const patch = intent.name === 'complete' ? {done:true} : {title:intent.payload.title}
    return tasks.map(t => t === current ? {...t,...patch,version:t.version+1} : t)
  },
  projections:{items:s => s}
})
export const { name, inject, apply } = applicationPlugin(application, manifest.dsh.app)
