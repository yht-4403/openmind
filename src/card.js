// 节点的 html 是唯一的正文来源。只在无窗口的文档里解析，样式只交给沙箱里的页面。
window.nodeHTML=function(source){
  if(new TextEncoder().encode(source).length>32768)throw Error('HTML 超过 32 KB，请精简后再试。')
  const allowed=new Set(('p div section article main header footer aside figure figcaption h1 h2 h3 h4 h5 h6 br hr '+
    'strong b i em u s mark small sub sup blockquote ul ol li dl dt dd pre code kbd span details summary progress meter time abbr cite q samp var wbr').split(' '))
  const skip=new Set('script noscript template iframe object embed svg math title textarea audio video canvas'.split(' '))
  const inert=document.createElement('template').content.ownerDocument
  const input=inert.createElement('html')
  input.innerHTML=source
  const body=inert.createElement('body')
  const styles=[]
  function attributes(from,to){
    for(const attr of ['id','class','style','lang','dir','aria-label','aria-hidden','role','title'])
      if(from.hasAttribute(attr))to.setAttribute(attr,from.getAttribute(attr))
  }
  function append(parent,part,depth){
    if(depth>40)return
    if(part.nodeType===3){parent.append(part.nodeValue);return}
    if(part.nodeType!==1||part.namespaceURI!=='http://www.w3.org/1999/xhtml')return
    const tag=part.localName
    if(skip.has(tag))return
    if(tag==='style'){
      // 独立的样式块，禁用外部导入。不把作者的标记拼进宿主 DOM。
      const sheet=inert.createElement('style')
      if(part.hasAttribute('media'))sheet.setAttribute('media',part.getAttribute('media'))
      sheet.textContent=part.textContent.replace(/<(?=\/style)/gi,'\\3c ')
      styles.push(sheet.outerHTML)
      return
    }
    if(allowed.has(tag)){
      const el=inert.createElement(tag)
      attributes(part,el)
      if(tag==='details'&&part.hasAttribute('open'))el.open=true
      if(tag==='meter'||tag==='progress'){
        for(const attr of ['min','max','value','low','high','optimum']){
          const value=part.getAttribute(attr)
          if(value!==null&&Number.isFinite(Number(value)))el.setAttribute(attr,String(Number(value)))
        }
      }
      parent.append(el)
      parent=el
    }
    for(const child of part.childNodes)append(parent,child,depth+1)
  }
  const original=input.querySelector('body')
  if(!original)throw Error('请加入可显示的 HTML 正文。')
  attributes(original,body)
  for(const sheet of input.querySelectorAll('head > style'))append(body,sheet,0)
  for(const child of original.childNodes)append(body,child,0)
  if(!body.textContent.trim()&&!body.querySelector('meter,progress'))
    throw Error('没有可显示的正文。请加入标题、段落或图示说明。')
  // 仅使用作者提供的数值高度建议，不读取沙箱 DOM，也不接收页面消息。
  const hint=Number(original.querySelector(':scope > :not(style)')?.getAttribute('data-height'))
  const height=Number.isFinite(hint)&&hint>0?Math.max(160,Math.min(720,Math.round(hint))):410
  const srcdoc=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<style>
body{margin:0;padding:25px clamp(20px,6vw,32px);color:#222;font:16px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;overflow-wrap:anywhere}
h1,h2,h3{font-size:1.25em;line-height:1.45;margin:.65em 0}
p,ul,ol{margin:.75em 0}ol,ul{padding-left:1.5em}
:where(body>h1:first-child,body>h2:first-child,body>h3:first-child,body>p:first-child,article>h2:first-child){margin-top:0;margin-right:32px}
hr{border:0;border-top:1px solid #ddd;margin:1.3em 0}
mark,kbd,code{color:inherit;background:#eee;padding:.12em .25em;border-radius:3px}
pre{white-space:pre-wrap}small{color:#595959}
blockquote{border-left:3px solid #333;padding-left:1em;margin:1em 0}
details{margin:12px 0}
summary{cursor:pointer;font-weight:600;padding:3px 0}
progress,meter{accent-color:#222;display:block;width:100%}
</style>${styles.join('')}
<style>@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}</style>
</head>${body.outerHTML}</html>`
  return {srcdoc,height}
}
