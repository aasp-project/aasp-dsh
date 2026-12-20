export const inject=['tools']
export function apply(ctx){
  ctx.effect(()=>ctx.tools.register({name:'preset_probe',description:'Test preset scope',
    parameters:{type:'object',properties:{},additionalProperties:false},
    output:{schema:{type:'string'},render:(_,text)=>[{type:'text',text}]},
    execute:async()=> 'active'}))
}
