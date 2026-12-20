export const css=`
*{box-sizing:border-box}
:root{color-scheme:light dark;--bg:#f6f6fb;--paper:white;--ink:#20213b;--muted:#61647a;--line:#e5e5ef;--primary:#5944cb;--pale:#eeebff;--green:#117057;--shadow:0 2px 4px #25224c04,0 10px 24px #25224c0c}
@media(prefers-color-scheme:dark){:root{--bg:#11121d;--paper:#202231;--ink:#f3f3ff;--muted:#bbbed1;--line:#35374c;--primary:#b6aaff;--pale:#353255;--green:#71debd;--shadow:0 12px 30px #0002}}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,sans-serif}
header{background:var(--paper);border-bottom:1px solid var(--line)}
nav,main{width:min(1080px,91%);margin:auto}
nav,.brand,.links,.action,.row{display:flex;align-items:center;gap:10px}
nav,.row{justify-content:space-between}
nav{height:74px}a{text-decoration:none;color:inherit}
.brand{font-weight:750;font-size:19px;letter-spacing:-.6px}

.links{font-size:14px;color:var(--muted);gap:22px}
.links a{padding:12px 0}
a:hover{color:var(--primary)}
:focus-visible{outline:3px solid var(--primary);outline-offset:4px}
main{margin:64px auto}
h1,h2,p{margin:0}h1{font-size:clamp(32px,4vw,44px);letter-spacing:-.026em;line-height:1.15}
h2{font-size:21px;letter-spacing:-.012em;line-height:1.25}
p{color:var(--muted)}
.action,button{font:inherit;font-weight:600;min-height:46px;padding:10px 18px;border:0;border-radius:12px;background:var(--pale);color:var(--primary);cursor:pointer;justify-content:center}
.primary,.action:hover,button:hover{background:#5944cb;color:white}
.primary:hover{background:#4934b7;color:white}
article{background:var(--paper);border:1px solid var(--line);border-radius:24px;box-shadow:var(--shadow);overflow-wrap:anywhere}
.tag{font-size:13px;color:var(--green);display:flex;align-items:center;gap:7px}
.tag:before{content:"";width:7px;height:7px;background:currentColor;border-radius:50%}
@media(max-width:650px){main{margin:30px auto}nav{height:64px}.links{gap:14px;font-size:13px}.brand{font-size:17px;gap:6px}}
@media(prefers-reduced-motion:no-preference){button,.action{transition:background .16s,color .16s}}
.brand svg.aasp-node{width:114px;height:auto;display:block;flex:none;padding:0;background:none;border-radius:0}
@media(prefers-color-scheme:dark){.brand svg.aasp-node path{fill:#FFFFFF}.brand svg.aasp-node path:nth-child(2){fill:#2EE59D}}
@media(max-width:650px){.brand svg.aasp-node{width:85px}}
`
export function page(zh,title,links,styles,body){
  return `<!doctype html><html lang="${zh?'zh-CN':'en'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · AASP</title><style>${css}${styles}</style><body><header><nav>
<a class="brand" href="/aasp${zh?'?lang=zh':''}"><svg class="aasp-node" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 354 96" role="img" aria-label="AASP">
  <path fill="#0B1418" d="M4 68V31A27 27 0 0 1 31 4H88L68 24H31A7 7 0 0 0 24 31V48ZM48 34 62 48 48 62 34 48Z"/>
  <path fill="#029D79" d="M92 28V65A27 27 0 0 1 65 92H8L28 72H65A7 7 0 0 0 72 65V48Z"/>
  <path fill="#0B1418" fill-rule="evenodd" d="M115 78l23-60h15l23 60h-14l-16.44-46-7.92 22H150l-11 11H133.68L129 78ZM179 78l23-60h15l23 60h-14l-16.44-46-7.92 22H214l-11 11H197.68L193 78ZM292.5 18l-11 11H262.5q-7 0-7 6 0 5 7 6l13 2q17 2 17 17 0 18-20 18H242.5l11-11h19q7 0 7-6 0-5-7-6l-13-2q-17-2-17-17 0-18 20-18ZM299 78V18h29q22 0 22 21 0 21-22 21h-16v18ZM312 29v20h15q10 0 10-10 0-10-10-10Z"/>
</svg></a>
<div class="links">${links}<a lang="${zh?'en':'zh-CN'}" href="?lang=${zh?'en':'zh'}">${zh?'English':'中文'}</a></div></nav></header><main>${body}</main></body></html>`
}
