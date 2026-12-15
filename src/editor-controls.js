'use strict'
const $=id=>document.getElementById(id)
// 本机侧栏与离线网页使用相同的标题、主题行、跳转条和批量工具栏。
const mount=$('editorMount')
if(mount)mount.outerHTML=` <article id="paper" aria-label="大纲笔记">
  <div id="note">
   <h1 id="topic" contenteditable="plaintext-only" spellcheck="false" aria-label="文档标题"></h1>
   <div id="rows" tabindex="-1" role="group" aria-label="大纲主题"></div>
   <button id="append" data-icon="plus" aria-label="添加一级主题">添加主题</button>
   <div id="count"></div>
  </div>
  <nav id="marks" aria-label="跳转到主题"></nav>
 </article>
 <div id="batch" role="toolbar" aria-label="批量编辑" hidden>
  <span id="batchCount" role="status"></span>
  <button data-cmd="outdent" title="提升一级　Shift + Tab">提升</button>
  <button data-cmd="indent" title="缩进一级　Tab">缩进</button>
  <button data-cmd="up" title="上移　Alt + ↑">上移</button>
  <button data-cmd="down" title="下移　Alt + ↓">下移</button>
  <button data-cmd="fold" title="折叠　←">折叠</button>
  <button data-cmd="expand" title="展开　→">展开</button>
  <button data-cmd="copy" data-icon="copy" title="复制所选分支" aria-label="复制所选分支"></button>
  <button data-cmd="delete" data-icon="trash" title="删除所选分支" aria-label="删除所选分支"></button>
  <button data-cmd="cancel" data-icon="close" title="取消选择　Esc" aria-label="取消选择"></button>
 </div>
`
const paths={
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l5 3',
 bolt:'M11 2H7L3 13l6 1-1 8 12-14-7-1 2-5Z',
 spark:'M9 2l2.4 7L18 11l-6.6 2.4L9 21l-2-7.6L1 11l6-2zM19 2v6M16 5h6M19 15v5M16.5 17.5h5',
 sheets:'M4 3h6v8H4zM14 3h6v5h-6zM4 15h6v6H4zM14 12h6v9h-6z',
 books:'M3 4h4v16H3zM9 4h4v16H9zM15 5l4-1 3 15-4 1z',
 filter:'M3 5h18M6 11h12M10 17h4',
 heart:'M12 2l3.1 6.4L22 9.5l-5 4.9 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-4.9 6.9-1.1z',
 arrow:'M9 5l7 7-7 7',
 restore:'M4 4v6h6M4 10a8 8 0 1 1 1 7',

 rail:'M3 4h18v16H3zM10 4v16M5 8h2M5 12h2',
 search:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l6 6',
 folder:'M2 6h8l2 2h10v12H2zM2 6V4h8l2 2h8',
 link:'M10 14l4-4M8 10l-3 3a4 4 0 0 0 6 6l3-3M16 14l3-3a4 4 0 0 0-6-6l-3 3',
 refresh:'M20 6v5h-5M4 18v-5h5M4 9a8 8 0 0 1 15-1l1 3M20 15a8 8 0 0 1-15 1l-1-3',
 photo:'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M15 8a1.2 1.2 0 1 1-2.4 0a1.2 1.2 0 1 1 2.4 0',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
 map:'M3 12h6M9 5v14M9 5h11M9 12h11M9 19h11',
 levels:'M3 5h9M3 12h6M3 19h9M15 4l3 3 3-3M15 20l3-3 3 3',
 paste:'M8 5H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M8 3h8v4H8zM8 12h8M8 16h6',
 export:'M12 16V2M6 8l6-6 6 6M3 12v8q0 1 1 1h16q1 0 1-1v-8',
 more:'M4 12h.1M12 12h.1M20 12h.1',
 plus:'M12 4v16M4 12h16',close:'M6 6l12 12M6 18L18 6',down:'M6 9l6 6 6-6',
 fit:'M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
 less:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l6 6M7 10h6',
 plusZoom:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l6 6M7 10h6M10 7v6',
 palette:'M12 3C6 3 1 7 1 13s5 8 10 8c4 0 5-2 4-4-1-2-1-3 1-3 4 0 7-1 7-4s-5-7-11-7zM5 13a1 1 0 1 0 2 0a1 1 0 1 0-2 0M8 9a1 1 0 1 0 2 0a1 1 0 1 0-2 0M13 7a1 1 0 1 0 2 0a1 1 0 1 0-2 0M17 9a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
 edit:'M4 20l4-1L21 6l-3-3L5 16zM15 6l3 3',
 copy:'M8 8h12v13H8zM4 16H3V3h12v1',
 trash:'M4 6h16M10 3h4M6 6l1 15h10l1-15M10 10v7M14 10v7',
 file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h6',
 import:'M3 15v6h18v-6M12 3v13M7 11l5 5 5-5',
 right:'M18 16h12M30 4v24M30 4h12M30 16h12M30 28h12',
 left:'M42 16H30M30 4v24M30 4H18M30 16H18M30 28H18',
 both:'M10 4h7v24h-7M17 16h25M50 4h-7v24h7'
}
function icon(name){
  const layout=['right','left','both'].includes(name)
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox',layout?'0 0 60 32':'0 0 24 24')
  svg.setAttribute('class','icon')
  svg.dataset.which=name
  svg.setAttribute('aria-hidden','true')
  const path=document.createElementNS(svg.namespaceURI,'path')
  path.setAttribute('d',paths[name]);svg.append(path)
  if(name==='file'){
    path.setAttribute('d','M5 2h9l5 5v15H5z')
    const lines=document.createElementNS(svg.namespaceURI,'path')
    lines.setAttribute('class','fileLines')
    lines.setAttribute('d','M14 2v6h5M9 12h6M9 16h6')
    svg.append(lines)
  }
  if(name==='more')path.setAttribute('stroke-width','3.5')
  if(layout){
    const x=name==='left'?42:name==='right'?0:21
    const rect=(x,y,w,h,opacity)=>{
      const r=document.createElementNS(svg.namespaceURI,'rect')
      for(const [key,value] of Object.entries({x,y,width:w,height:h,opacity,fill:'currentColor',stroke:'none',rx:1}))r.setAttribute(key,value)
      svg.append(r)
    }
    rect(x,10,18,12,1)
    if(name==='both')for(const x of [0,49])for(const y of [1,25])rect(x,y,11,6,.42)
    else for(const y of [1,13,25])rect(name==='right'?42:2,y,16,6,.42)
  }
  return svg
}
for(const b of document.querySelectorAll('[data-icon]'))b.prepend(icon(b.dataset.icon))
function action(label,fn,image){
  const b=document.createElement('button')
  b.type='button'
  if(image)b.append(icon(image))
  b.append(label)
  b.onclick=fn
  return b
}
let toastTimer
function notify(text){
  clearTimeout(toastTimer)
  $('toast').textContent=text
  $('toast').hidden=false
  toastTimer=setTimeout(()=>$('toast').hidden=true,2600)
}
const menu=$('menu'),modal=$('modal')
let anchor=null,hideTimer
function closeMenus(){
  document.dispatchEvent(new Event('menuclose'))
  clearTimeout(hideTimer)
  menu.hidden=true
  anchor=null
  for(const fly of document.querySelectorAll('.fly'))fly.hidden=true
  for(const b of document.querySelectorAll('button.open')){
    b.classList.remove('open')
    b.setAttribute('aria-expanded','false')
  }
}
function openMenu(trigger,items,title){
  const same=trigger===anchor
  closeMenus()
  if(same)return
  menu.replaceChildren()
  anchor=trigger
  trigger.classList.add('open')
  trigger.setAttribute('aria-expanded','true')
  if(title){
    const cap=document.createElement('div')
    cap.className='caption';cap.textContent=title;menu.append(cap)
  }
  for(const [label,fn,image,hint] of items){
    const item=action(label,()=>{closeMenus();fn()},image)
    if(hint){const key=document.createElement('small');key.textContent=hint;item.append(key)}
    menu.append(item)
  }
  const r=trigger.getBoundingClientRect()
  menu.hidden=false
  const side=trigger.closest('#rail')
  menu.classList.toggle('sideMenu',!!side)
  const left=trigger.classList.contains('docOpts')?r.right+9:side?r.left:r.right-menu.offsetWidth
  menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,left))+'px'
  menu.style.top=Math.max(6,Math.min(innerHeight-menu.offsetHeight-8,(trigger.classList.contains('docOpts')?r.top:r.bottom+(side?10:5))))+'px'
}
function dialog(title){
  closeMenus()
  $('heading').textContent=title
  $('content').replaceChildren()
  modal.showModal()
  return $('content')
}
$('dismiss').onclick=()=>modal.close()
modal.addEventListener('click',e=>{
  if($('dismiss').disabled)return
  const r=modal.getBoundingClientRect()
  if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
})
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#menu,#dock,button.open'))closeMenus()
},true)
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    const focus=anchor||$('dock')?.querySelector('button.open')
    if(anchor)e.preventDefault()
    closeMenus();focus?.focus({preventScroll:true})
  }
  if(e.target.closest('#menu')&&['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault()
    const buttons=[...menu.querySelectorAll('button')]
    buttons[(buttons.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus()
  }
})
async function copyText(text,label='Markdown'){
  try{await navigator.clipboard.writeText(text);notify('已复制'+label)}
  catch{
    if(modal.open)modal.close()
    const box=dialog('复制'+label)
    const field=document.createElement('textarea')
    field.value=text;field.readOnly=true;box.append(field);field.select()
  }
}
function menuFor(b,node,child,sibling,remove,pick){
  openMenu(b,[['添加子主题',child,'plus'],['添加同级主题',sibling,'list'],['选择分支',pick,'list'],['复制分支',()=>copyText(Outline.stringify(node)),'copy'],['删除主题',remove,'trash']])
}
function stats(root){
  let count=0,chars=0
  for(const node of Branches.index(root).order){count++;chars+=node.topic.length}
  return (count-1)+' 个主题，'+chars+' 字'
}
