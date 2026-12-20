import {page} from './page.js'
const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const styles=`
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:22px;margin-top:32px}
article{display:flex;flex-direction:column;padding:14px;max-width:530px}
.art{height:175px;border-radius:16px;display:grid;place-items:center;background:repeating-radial-gradient(circle at 50% 115%,transparent 0 22px,#ffffff55 23px 24px),var(--tone)}
.art svg{width:160px;filter:drop-shadow(0 9px 7px #27265724)}
.copy{padding:21px 9px 23px;flex:1}
.copy p{margin-top:10px;text-wrap:pretty}
.tag.idle{color:var(--muted)}
.tag.idle:before{background:transparent;border:1.5px solid currentColor}
@media(prefers-color-scheme:dark){.art{background:repeating-radial-gradient(circle at 50% 115%,transparent 0 22px,#ffffff16 23px 24px),color-mix(in srgb,var(--tone) 26%,var(--paper))}
.art svg{filter:drop-shadow(0 5px 8px #12152755) brightness(.94)}}
.action{margin:0 8px 8px}
.tag{margin-bottom:10px}
.intro p{margin-top:10px;font-size:16px}
.refresh{color:var(--primary);font-size:14px;display:inline-flex;align-items:center;gap:6px;min-height:44px}
@media(max-width:650px){.intro{position:relative;display:block}.intro p{font-size:14px}.refresh{position:absolute;right:0;top:-3px;font-size:13px}.grid{margin-top:22px;justify-items:center}
.grid{gap:14px}
article{width:100%;display:grid;grid-template-columns:76px 1fr;gap:10px 14px;align-items:center;border-radius:18px}
.art{height:78px;align-self:start}.art svg{width:76px}.copy{padding:0}.copy p{font-size:14px;margin-top:5px}
.tag{margin-bottom:3px}.action{grid-column:1/-1;margin:0;min-height:44px}h2{font-size:18px}}
@media(max-width:355px){.refresh{position:static}.grid{margin-top:6px}}

body{font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums}
:lang(zh){line-break:strict;letter-spacing:normal}
body :is(button,input,select,textarea,.button){border-radius:9px}
body :is(button,input,textarea,select,a,summary,[tabindex]):focus-visible{outline:3px solid #168974;outline-offset:3px}
body :is(h1,h2,h3){text-wrap:balance;font-weight:650}
body :is(label,summary,small){text-transform:none;letter-spacing:normal}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}}

body :is(input,select,textarea):focus-visible{outline-offset:1px}
@media(max-width:540px){body :is(input:not([type=checkbox],[type=radio]),textarea,select){font-size:16px}}
@media(prefers-color-scheme:light){:root{--ink:#15272d;--bg:#f4f7f7;--canvas:#f4f7f7;--line:#dbe3e5;--muted:#50616a;--shadow:0 2px 4px #13333605;--green:#006e57;--primary:#066753;--pale:#e3f4ef}}
article{box-shadow:none}article .art{border-radius:14px}
article .art svg{filter:none}
article .art{background:color-mix(in srgb,var(--tone) 70%,var(--paper))}
:root{--ui:system-ui,sans-serif;--sheet:#fdfefc;--mist:#f2f6f4;--lilac:#f5f5fb;--rule:#dae6e2;--text:#122e2c;--glow:#f6ad2722;--ring:#14866d;--signal:#006555;--float:0 2px 4px #13282308,0 14px 40px -18px #102d3533}

html,body{overflow-x:clip}
h1,h2,h3{min-width:0;overflow-wrap:break-word;text-wrap:balance}
h1{font-weight:680;letter-spacing:-.035em}
:lang(zh) :is(h1,h2,h3){letter-spacing:normal;line-height:1.35}
body :is(a,button,select,input,textarea,summary,[tabindex]):focus-visible{outline:3px solid var(--ring);outline-offset:3px;transition:none}
:where(a,button,summary):active{filter:brightness(.90)}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}

:where(button,input,select,textarea):disabled{cursor:not-allowed}
@media(forced-colors:active){:focus-visible{outline:3px solid Highlight!important}}

article{box-shadow:none;border-radius:22px}
.grid .art{border-radius:14px}
.grid .action{min-height:46px}
.grid h2{letter-spacing:-.02em}
@media(min-width:900px){main{max-width:1120px;margin:clamp(48px,7vh,88px) auto}h1{font-size:48px}
.grid{gap:20px;margin-top:36px}.art{height:188px}.copy{padding:20px 8px}.grid article:hover{box-shadow:var(--float)}}

.grid .action.primary{background:var(--signal);color:var(--sheet)}
.grid .action.primary:hover{filter:brightness(.9)}
.grid .tag:before{display:none}
.grid .copy{flex:1}
@media(min-width:900px){.grid .art{height:164px}.grid .copy{padding:20px 8px 12px}.grid .action{margin:8px 8px 8px}}
@media(max-width:620px){.grid .art{height:68px}.grid .art svg{width:68px}.grid .action{margin-top:8px}}
@media(prefers-color-scheme:dark){:root{--ring:#76dcca}}`
const examples=new Map([
 ['todo',['#ded9ff','Review your tasks and decide which changes to accept.','查看任务，逐项确认修改建议。',`<g transform="rotate(-9 90 70)"><rect x="42" y="16" width="96" height="110" rx="14" fill="white"/><path stroke="#c3bbf4" stroke-width="6" stroke-linecap="round" d="M82 46h35M82 72h35M82 98h25"/><g fill="#6552d2"><circle cx="63" cy="46" r="9"/><circle cx="63" cy="72" r="9"/></g><path stroke="white" stroke-width="2.5" fill="none" d="m59 46 3 3 5-6m-8 29 3 3 5-6"/><circle cx="63" cy="98" r="8" stroke="#c3bbf4" stroke-width="3" fill="none"/></g>`]],
 ['research-workspace',['#bfece2','Bring your sources together and check a draft against the original.','汇集资料，对照原文核查草稿。',`<g transform="rotate(9 90 70)"><rect x="42" y="16" width="96" height="110" rx="14" fill="#1b907f"/><rect x="36" y="21" width="96" height="105" rx="12" fill="white"/><path stroke="#8fcebf" stroke-width="6" stroke-linecap="round" d="M56 46h55M56 62h48M56 78h32M56 94h50"/></g><circle cx="116" cy="82" r="24" stroke="#136b60" stroke-width="7" fill="#d8fff6aa"/><path d="m133 100 17 17" stroke="#136b60" stroke-width="10" stroke-linecap="round"/>`]],
 ['switch',['#ffe4b4','Turn a light on or off. Refresh other tabs to see the change.','切换灯光，刷新查看共享状态。',`<rect x="25" y="34" width="130" height="72" rx="36" fill="#d78a26"/><circle cx="119" cy="70" r="30" fill="white"/><g fill="none" stroke="#b36a0d" stroke-width="4" stroke-linecap="round"><circle cx="119" cy="70" r="9"/><path d="M119 52v3m0 30v3m-18-18h3m30 0h3m-31-13 2 2m22 22 2 2m-26 0 2-2m22-22 2-2"/></g>`]]
])
export function catalog(apps,zh,dsh){
 const t=(en,cn)=>zh?cn:en
 const title=t('Applications','应用中心')
 const order=id=>[...examples.keys(),id].indexOf(id)
 function card({id,title,href,instances}){
   const name=escape(title||id)
   const [tone,en,cn,art]=examples.get(id)||['#dfe4ed','','','<rect x="50" y="30" width="80" height="80" rx="20" fill="white"/>']
   const status=instances?t(instances+' running',instances+' 个运行中'):href?t('Ready','就绪'):t('No browser view','无浏览器界面')
   const url=href&&escape(href)+(zh&&id==='switch'?'?lang=zh':'')
   return `<article><div class="art" style="--tone:${tone}"><svg aria-hidden="true" viewBox="0 0 180 140">${art}</svg></div>
   <div class="copy"><div class="tag ${instances?'':'idle'}">${status}</div><h2>${name}</h2><p>${t(en,cn)}</p></div>
   ${href?`<a class="action ${id==='todo'?'primary':''}" href="${url}" aria-label="${instances?t('Resume ','继续 '):t('Open ','打开 ')}${name}">${instances?t('Resume','继续'):t('Open','打开')} →</a>`:''}</article>`
 }
 return page(zh,title,dsh?'<a href="/">← DSH Web</a>':'',styles,`<div class="row intro"><div><h1>${title}</h1><p>${t('Open an app or pick up where you left off.','打开应用，或继续之前的工作。')}</p></div>
 <a class="refresh" href="/aasp${zh?'?lang=zh':''}">↻ ${t('Refresh status','刷新状态')}</a></div>
 <div class="grid">${apps.slice().sort((a,b)=>order(a.id)-order(b.id)).map(card).join('')||t('No applications registered. Install an app to get started.','暂无应用，请先安装应用。')}</div>`)
}
