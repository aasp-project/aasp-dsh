import type {} from '@aasp/dsh-host/source'
import type {MessageSourceMap} from '@deepseek-ai/dsh-llm'

type IntentSource = MessageSourceMap['agent-app-intent']
const example: IntentSource = {
  kind: 'agent-app-intent', instanceId: 'i',
  operation: {id: 'op', intent: {name: 'increment', payload: 1}}
}
// @ts-expect-error a source must carry a string instance ID
const invalid: IntentSource = {...example, instanceId: 42}
