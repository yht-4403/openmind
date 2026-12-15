// 原始 HTML 仅在未挂载的模板里解析。重新创建正文标签，只复制文本和有限的数字属性。
window.cardDocument=function(source){
  const allowed=new Set('p div section article h1 h2 h3 h4 h5 h6 br hr strong b i em u s mark small sub sup blockquote ul ol li dl dt dd pre code kbd span details summary progress meter'.split(' '))
  const skip=new Set('script style noscript template iframe object embed svg math title head textarea audio video canvas'.split(' '))
  const template=document.createElement('template')
  template.innerHTML=source
  const content=document.createElement('article')
  function append(parent,part,depth){
    if(depth>40)return
    if(part.nodeType===3){parent.append(part.nodeValue);return}
    if(part.nodeType!==1||part.namespaceURI!=='http://www.w3.org/1999/xhtml')return
    const tag=part.localName
    if(skip.has(tag))return
    if(allowed.has(tag)){
      const el=document.createElement(tag)
      if(tag==='details'&&part.hasAttribute('open'))el.open=true
      if(tag==='meter'||tag==='progress'){
        for(const attr of ['min','max','value']){
          const value=part.getAttribute(attr)
          if(value!==null&&Number.isFinite(Number(value)))el.setAttribute(attr,String(Number(value)))
        }
      }
      parent.append(el)
      parent=el
    }
    for(const child of part.childNodes)append(parent,child,depth+1)
  }
  for(const child of template.content.childNodes)append(content,child,0)
  if(!content.textContent.trim()&&!content.querySelector('meter,progress'))
    throw Error('没有可显示的正文。请加入标题、段落或可展开的问答。')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<style>
body{margin:0;padding:4px 23px 24px;color:#222;font:16px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;overflow-wrap:anywhere}
h1,h2,h3{font-size:1.22em;line-height:1.45;margin:.65em 0}
p,ul,ol{margin:.75em 0}ol,ul{padding-left:1.5em}
hr{border:0;border-top:1px solid #ddd;margin:1.3em 0}
mark,kbd,code{color:inherit;background:#eee;padding:.12em .25em;border-radius:3px}
pre{white-space:pre-wrap}small{color:#595959}
blockquote{border-left:3px solid #333;padding-left:1em;margin:1em 0}
details{border-top:1px solid #ddd;padding:10px 0}
summary{cursor:pointer;font-weight:600;padding:3px 0}
progress,meter{accent-color:#222;display:block;width:100%}
</style></head><body>${content.innerHTML}</body></html>`
}
