import type {MessageSource, MessageSourceMap} from '@deepseek-ai/dsh-llm'
type Value=null|boolean|number|string|Value[]|{[key:string]:Value}
declare module '@deepseek-ai/dsh-llm' {
  interface MessageSourceMap {
    'agent-app-intent': {
      kind:'agent-app-intent'
      instanceId:string
      operation:{id:string,intent:{name:string,payload?:Value}}
    }
  }
}
