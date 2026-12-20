import {page} from './page.js'
const styles=`
main{max-width:460px;margin:44px auto}
article{text-align:center;padding:32px}
h1{font-size:24px;letter-spacing:-.015em}
.top{display:flex;align-items:center;justify-content:space-between}
@media(prefers-color-scheme:dark){.lamp.on{background:radial-gradient(circle at 50% 42%,#ffefbc,#ecc06d);box-shadow:inset 0 2px 4px #ffedbf80,0 0 36px #efab3740}}
output{display:block;font-size:32px;font-weight:700;letter-spacing:-.035em}
.lamp{margin:24px auto;width:176px;height:176px;display:grid;place-items:center;background:var(--bg);color:var(--muted);border-radius:50%}
.lamp svg{width:54%}
.on{background:radial-gradient(circle at 50% 42%,#fffbe3 12%,#ffeaaf 58%,#ffc852);color:#97520d;box-shadow:inset 0 2px 4px #ffffffa6,0 6px 16px #eb9b1c38,0 0 46px #ffb52742}
form{margin-top:22px}
.primary{width:100%}
.row{margin-top:24px;border-top:1px solid var(--line);padding-top:20px;text-align:left;font-size:14px}
.row button{font-size:15px;background:var(--bg);color:var(--ink)}
.row button:hover{color:var(--primary)}
.refresh{display:inline-block;color:var(--primary);font-size:14px;min-height:44px;padding:11px 0}
@media(max-width:550px){article{padding:22px}main{margin:24px auto}.lamp{width:144px;height:144px}}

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

.lamp.on{background:#ffedb5;color:#84430b;box-shadow:inset 0 0 0 1px #ebba58}
article .primary{background:var(--ink);color:var(--paper)}

.lamp.on{outline:1px solid #cc912e;outline-offset:6px}
article .primary:hover{background:var(--primary);color:var(--paper)}
:root{--ui:system-ui,sans-serif;--sheet:#fdfefc;--mist:#f2f6f4;--lilac:#f5f5fb;--rule:#dae6e2;--text:#122e2c;--glow:#f6ad2722;--ring:#14866d;--signal:#994505;--float:0 2px 4px #13282308,0 14px 40px -18px #102d3533}

html,body{overflow-x:clip}
h1,h2,h3{min-width:0;overflow-wrap:break-word;text-wrap:balance}
h1{font-weight:680;letter-spacing:-.035em}
:lang(zh) :is(h1,h2,h3){letter-spacing:normal;line-height:1.35}
body :is(a,button,select,input,textarea,summary,[tabindex]):focus-visible{outline:3px solid var(--ring);outline-offset:3px;transition:none}
:where(a,button,summary):active{filter:brightness(.90)}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}

:where(button,input,select,textarea):disabled{cursor:not-allowed}
@media(forced-colors:active){:focus-visible{outline:3px solid Highlight!important}}

main{max-width:492px}
article{box-shadow:var(--float);border:0;border-radius:24px}
output{font-size:clamp(34px,4vw,48px);line-height:1.2;letter-spacing:-.03em}
form .row{margin-top:24px;padding-top:16px;border-top:1px solid var(--line)}
.lamp.on{box-shadow:0 0 0 10px var(--glow),0 0 60px var(--glow)}
@media(min-width:700px){main{margin:clamp(48px,8vh,112px) auto}article{padding:36px}}

.lamp.on{box-shadow:0 0 0 8px var(--glow),0 8px 32px var(--glow)}
article form .row{gap:8px;align-items:center}article .row p{text-align:start;line-height:1.5}
@media(max-width:460px){main{margin-top:24px}article{padding:20px}form .row{margin-top:16px}}
@media(prefers-color-scheme:dark){:root{--ring:#76dcca}}`
export function view(zh,current,on,revision,warning=''){
 const t=(en,cn)=>zh?cn:en
 const back=`<a href="/aasp${zh?'?lang=zh':''}">← ${t('Applications','应用中心')}</a>`
 const refresh=`<a class="refresh" href="/aasp/switch${zh?'?lang=zh':''}">↻ ${t('Refresh status','刷新状态')}</a>`
 if(warning)return page(zh,'Switch',back,styles,`<article><h1>Switch</h1><p role="alert">${warning}</p>${refresh}</article>`)
 const state=current?(on?t('On','已开启'):t('Off','已关闭')):t('Stopped','已停止')
 const button=(action,label)=>`<button class="${action==='stop'?'':'primary'}" formaction="?action=${action}&amp;rev=${revision}${zh?'&amp;lang=zh':''}">${label}</button>`
 return page(zh,'Switch',back,styles,`<article><div class="top"><h1>Switch</h1>${refresh}</div><p lang="en">Project Atlas · Interview room light</p>
 <div class="lamp ${on?'on':''}"><svg viewBox="0 0 96 96" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="4" stroke-linecap="round">
 <path d="M38 68C38 57 25 55 25 39a23 23 0 0 1 46 0c0 16-13 18-13 29ZM39 76h18m-14 7h10M48 67V48l-7-7m7 7 7-7"/>
 ${on?'<path d="M48 3v5M10 40h6m64 0h6M20 12l5 5m46 0 5-5"/>':''}</svg></div>
 <output>${state}</output><form method="post">${current?
 button('flip',on?t('Turn off','关灯'):t('Turn on','开灯'))+`<div class="row"><p>${t('Stopping resets the light to off.','停止后灯会重置为关闭。')}</p>${button('stop',t('Stop','停止'))}</div>`:
 button('start',t('Start','启动'))}</form>${current?'':`<p style="margin-top:16px">${t('Start with the light off.','启动时灯默认为关闭。')}</p>`}</article>`)
}
