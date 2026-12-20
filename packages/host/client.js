// The Web profile supplies React and the sidebar slot registry.
window.__ModuleLoader__.load({
  id:'@aasp/dsh-host',
  factory:require=>{
    const React=require('react')
    function Applications({wide}){
      return React.createElement('a',{
        href:'/aasp',title:'AASP Applications','aria-label':'AASP Applications',
        style:{display:'inline-flex',gap:8,alignItems:'center',padding:'7px 10px',
          color:'inherit',fontSize:13,textDecoration:'none',borderRadius:8}
      },React.createElement('svg',{width:16,height:16,viewBox:'0 0 16 16','aria-hidden':true},
        ...[0,1,2,3].map(i=>React.createElement('rect',{key:i,x:1+i%2*8,y:1+Math.floor(i/2)*8,width:6,height:6,rx:1.6,fill:'currentColor'}))),
        wide?'Applications':null)
    }
    return {inject:['slots'],apply(ctx){
      ctx.slots.inject('sidebar.footer.action',()=>ctx.slots.register({
        name:'sidebar.footer.action',id:'aasp-applications',order:80,label:'AASP Applications'
      }, Applications))
    }}
  },
  meta:()=>({stylesheets:{}})
})
