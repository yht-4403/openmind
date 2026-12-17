'use strict'
// 离线版只保留初始化前的空白界面，避免复制其他文档或浏览器存储。
const blankShell=document.documentElement.cloneNode(true)
blankShell.querySelector('#seed')?.remove()
blankShell.querySelectorAll('[data-icon] .icon').forEach(el=>el.remove())
async function portableFile(doc){
  const page=blankShell.cloneNode(true)
  const files=[...page.querySelectorAll('script[src],link[rel=stylesheet]')]
  if(files.length&&location.protocol==='file:')throw Error('请用打包后的离线版或本机服务导出 HTML。')
  await Promise.all(files.map(async el=>{
    const script=el.tagName==='SCRIPT'
    const url=new URL(el.getAttribute(script?'src':'href'),location.href)
    if(url.origin!==location.origin)throw Error('只支持本站资源。')
    const res=await fetch(url)
    if(!res.ok)throw Error('资源加载失败。')
    const inline=document.createElement(script?'script':'style')
    inline.textContent=(await res.text()).replace(/<\/script/gi,'<\\/script')
    el.replaceWith(inline)
  }))
  const data=document.createElement('script')
  data.type='application/json'
  data.id='seed'
  data.dataset.key=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
  data.textContent=JSON.stringify(Notes.source(doc)).replace(/</g,'\\u003c')
  page.querySelector('head').append(data)
  return new Blob(['<!doctype html>\n'+page.outerHTML],{type:'text/html;charset=utf-8'})
}
const Engine=MindElixir.default
const O=window.Outline
// 独立导图与日常工作区分开保存，避免把打开过的笔记写进交付文件。
const seed=document.getElementById('seed')?.textContent
const key=seed?'jc-mindmap:standalone:'+document.getElementById('seed').dataset.key:'jc-mindmap:1'
const {themes,orthogonal}=MapCore
$('map').style.setProperty('--body-width',MapCore.bodyWidth+'px')
const layouts=[['right','向右逻辑图',Engine.RIGHT],['both','双向导图',Engine.SIDE],['left','向左逻辑图',Engine.LEFT]]
const demo=`# 旅行摄影
## 出发前
- 选地点
  - 查日出和日落时间
  - 提前找好机位
- 装备
  - 相机和备用电池
  - 存储卡和读卡器
## 现场拍摄
- 全景交代环境
- 中景记录人物动作
- 特写保留细节
## 整理照片
- 按日期和地点归档
- 备份原片
- 挑出能串成故事的照片`
let store={active:0,docs:[seed?JSON.parse(seed):{text:MapWriting.tutorial,theme:3,layout:0,reading:'numbered'}]}
let engine,tree,dirty=true,lock=false,view='outline'
try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved){
    if(!Array.isArray(saved.docs)||!saved.docs[saved.active])throw Error()
    for(const d of saved.docs){
      O.parse(d.text)
      if(!Number.isInteger(d.theme)||!themes[d.theme])throw Error()
      if(!Number.isInteger(d.layout)||!layouts[d.layout])d.layout=0
    }
    store=saved
  }
}catch{lock=true}
const current=()=>store.docs[store.active]
function walk(node,fn,depth=0){
  fn(node,depth)
  node.children?.forEach(c=>walk(c,fn,depth+1))
}
function save(){
  document.dispatchEvent(new Event('draftchange'))
  try{
    if(lock)throw Error()
    localStorage.setItem(key,JSON.stringify(store))
    $('status').textContent='已保存'
  }catch{
    $('status').textContent='未保存'
    notify('本机存储不可用，请导出 Markdown 备份。')
  }
}
function title(){
  $('title').textContent=tree.topic
  document.title=tree.topic+' · openmind'
  $('count').textContent=stats(tree)
}
function changed(root,redraw=true){
  const clean=O.normalize(root)
  tree=root
  const next=O.stringify(clean)
  if(next!==current().text)current().edited=Date.now()
  current().text=next
  current().folded=[]
  walk(clean,n=>{if(n.children.length&&n.expanded===false)current().folded.push(n.id)})
  dirty=redraw
  title()
  save()
}
const editor=makeEditor({change:changed,menuFor,sendPaste:text=>pasteDialog(text)})
function colors(id=current().theme,override=current().background){
  return MapCore.colors(id,override)
}
function theme(){
  const {name,bg,ink,color,root,palette}=colors()
  const narrow=$('map').clientWidth<=600
  $('scene').style.setProperty('--map-bg',bg)
  $('scene').style.setProperty('--map-ink',ink)
  return {...Engine.THEME,name,palette,cssVar:{...Engine.THEME.cssVar,
    '--root-bgcolor':color,'--root-color':root,'--main-bgcolor':'transparent',
    '--map-padding':narrow?'60px 16px':'66px 92px','--main-gap-y':narrow?'18px':'26px','--main-gap-x':narrow?'36px':'92px',
    '--node-gap-x':'23px','--node-gap-y':'0px','--selected':ink,'--bgcolor':bg}}
}

// 编辑器用浏览器实际排版的高度，与面板共用分叉中点算法。
// 先读完全部尺寸，再一起设置间距，避免逐节点反复触发布局。
function centerForks(nodes){
  const offsets=[]
  function align(head,groups){
    const style=getComputedStyle(head)
    const half=parseFloat(style.height)/2
    const above=Math.max(half+parseFloat(style.marginBottom),...groups.map(g=>g.above))
    const below=Math.max(half,...groups.map(g=>g.below))
    offsets.push([head,above-half])
    for(const g of groups)offsets.push([g.el,above-g.above])
    return {above,below}
  }
  function group(el){
    const kids=Array.from(el.children,wrapper=>{
      const head=wrapper.firstElementChild,sub=head.nextElementSibling
      const bounds=align(head,sub?.tagName==='ME-CHILDREN'?[group(sub)]:[])
      return {...bounds,gapBefore:parseFloat(getComputedStyle(wrapper).marginTop)}
    })
    const {above,below}=MapCore.forkBounds(kids)
    const outer=kids[0]?.gapBefore||0
    return {el,above:above+outer,below:below+outer}
  }
  const root=nodes.querySelector('me-root')
  if(!root)return
  align(root,Array.from(nodes.querySelectorAll('me-main'),group))
  for(const [el,top] of offsets)el.style.marginTop=top+'px'
}
function primary({pL,pW,pT,pH,cL,cT,cH,cW,direction}){
  const left=direction==='lhs',x=left?pL:pL+pW,y=left?cL+cW:cL
  return orthogonal(x,pT+pH/2,y,cT+cH/2)
}
function secondary({pL,pW,pT,pH,cL,cW,cT,cH,isFirst,direction}){
  const left=direction==='lhs',sign=left?-1:1
  const space=this.container.clientWidth<=600?13:23
  const a=(left?pL:pL+pW)-(isFirst?0:space)*sign
  const b=(left?cL+cW:cL)+space*sign
  return orthogonal(a,pT+pH/2,b,cT+cH/2)
}
function zoomLabel(){
  const value=Math.round(engine.scaleVal*100)
  $('map').style.setProperty('--fold-hit',Math.min(48,34/engine.scaleVal)+'px')
  $('percent').textContent=value+'%'
  $('slider').value=value
}
function fit(){
  if(!engine?.nodes)return
  engine.scaleFit()
  engine.toCenter()
  zoomLabel()
}
function initialView(){
  fit()
  // 长图先展示顶部，留出阅读字号。缩放面板仍可随时查看完整画布。
  const minimum=engine.container.clientWidth<=600 ? .75 : .78
  // 中等宽度下，略缩小就能容纳整张图时，避免截断末项。
  if(engine.scaleVal>=minimum||engine.container.clientWidth>600&&engine.scaleVal>=.64)return
  engine.scale(minimum)
  const page=engine.container.getBoundingClientRect(),bounds=engine.nodes.getBoundingClientRect()
  const dy=bounds.height>page.height?page.top-bounds.top:0
  let dx=0
  if(bounds.width>page.width&&current().layout!==1){
    dx=current().layout===2?page.right-bounds.right:page.left-bounds.left
  }
  engine.move(dx,dy)
}
function counts(){
  for(const el of engine.nodes.querySelectorAll('me-epd')){
    const node=el.previousElementSibling.nodeObj
    let count=0
    walk(node,()=>count++)
    el.dataset.count=count-1
    el.setAttribute('role','button')
    el.setAttribute('aria-expanded',String(node.expanded!==false))
    el.tabIndex=0
    el.title=node.expanded===false?'展开 '+(count-1)+' 个主题':'折叠子主题'
    el.setAttribute('aria-label',el.title+' · '+node.topic)
  }
}
// 编号按大纲顺序计算，双向布局也不依赖屏幕左右顺序。
let guideId='',guideScope='',readingPlan
const readControls=MapReading.controls($('readSettings'),change=>{
  const doc=current()
  if(change.scope){
    guideScope=guideScope?'':guideId
    return paintGuide(true)
  }
  if(change.toggle)return setReading(doc.reading==='guided'?(doc.numberDepth===0?'plain':'numbered'):'guided')
  if(change.numberDepth!==undefined){
    doc.numberDepth=change.numberDepth
    if(doc.reading!=='guided'){
      if(doc.numberDepth)doc.reading='numbered'
      else delete doc.reading
    }
  }
  if(change.guide!==undefined)doc.guide=change.guide
  $('map').classList.toggle('numbered',!!doc.reading)
  paintGuide(true)
  save()
})
const readingModes={plain:'普通',numbered:'序号',guided:'引导'}
function nextReading(){
  if(!current().reading)return 'numbered'
  return current().reading==='numbered'&&tree.children.length?'guided':'plain'
}
function paintGuide(follow=false){
  const scene=$('scene'),mode=current().reading
  const guided=mode==='guided'
  const prefs=MapReading.options({numberDepth:mode?current().numberDepth:0,guide:current().guide})
  const previous=readingPlan?.entries.get(guideId)
  readingPlan=MapReading.plan(engine.nodeData,prefs.guide,n=>n.expanded===false,guideScope,true)
  guideScope=readingPlan.scope
  const list=readingPlan.steps
  guideId=guided?(readingPlan.closest(guideId)||previous?.path.slice().reverse().find(id=>readingPlan.closest(id))||list[0]?.id||''):''
  guideId=readingPlan.closest(guideId)||''
  const step=list.findIndex(n=>n.id===guideId)
  readControls.sync(prefs,guideId,readingPlan)
  const button=$('reading')
  button.textContent=readingModes[mode||'plain']
  button.title='当前为'+button.textContent+'模式，点击切换到'+readingModes[nextReading()]+'模式'
  button.setAttribute('aria-label','阅读模式，'+button.title)
  button.classList.toggle('readingOn',!!mode)
  $('guide').hidden=!guided||!list.length
  scene.classList.toggle('guiding',!$('guide').hidden)
  const [bg,fg]=MapCore.badgeColors(colors().bg)
  scene.style.setProperty('--badge',bg);scene.style.setProperty('--digit',fg)
  let reflow=false
  const paths=engine.nodes.querySelectorAll('svg.lines path')
  let active
  const wrappers=engine.nodes.querySelectorAll('me-main>me-wrapper')
  wrappers.forEach((wrap,j)=>{
    const id=wrap.querySelector('me-tpc').nodeObj.id
    paths[j]?.classList.toggle('dimBranch',!readingPlan.lit(id,guideId))
  })
  for(const node of engine.nodes.querySelectorAll('me-parent>me-tpc')){
    const id=node.nodeObj.id,info=readingPlan.entries.get(id)
    if(!info)continue
    const dim=!readingPlan.lit(id,guideId)
    node.parentElement.classList.toggle('dimBranch',dim)
    if(guideId===id){
      active=node.closest('me-wrapper')
      node.setAttribute('aria-current','step')
    }else node.removeAttribute('aria-current')
    const prose=!info.branch&&info.depth>=2&&info.topic.length>=16
    if(prose!==node.classList.contains('explanation')){
      node.classList.toggle('explanation',prose)
      reflow=true
    }
    const numbered=info.number>0&&info.depth<=prefs.numberDepth
    if(numbered!==node.hasAttribute('data-seq'))reflow=true
    if(numbered){
      node.dataset.seq=info.number
      node.style.setProperty('--digit-size',MapCore.badgeSize(info.number,info.depth)+'px')
      node.style.setProperty('--circle',(info.depth===1?29:info.number<100?22:25)+'px')
    }else delete node.dataset.seq
    const t=node.querySelector('.text')?.firstChild
    const label=numbered?MapCore.label(node.nodeObj.topic):node.nodeObj.topic
    if(t?.nodeType===3&&t.data!==label){t.data=label;reflow=true}
  }
  if(reflow){engine.linkDiv();paintGuide(follow);return}
  if(!guided||!active)return
  $('readStep').textContent=(step+1)+' / '+list.length
  $('readStep').title=list[step].topic
  if(!follow)return
  const port=engine.container.getBoundingClientRect()
  const box=active.getBoundingClientRect(),head=active.querySelector('me-tpc').getBoundingClientRect()
  const width=port.width-100,height=port.height-102
  const focus=box.width<=width?box:head
  let dx=0,dy=0
  if(focus.right>port.left+width+14||focus.left<port.left+12)dx=port.left+18+(width-focus.width)/2-focus.left
  if(box.height>height)dy=port.top+height/2-head.top
  else if(box.top<port.top+16||box.bottom>port.bottom-78)dy=port.top+16+(height-box.height)/2-box.top
  if(dx||dy)engine.move(dx,dy)
}
function setReading(mode){
  closeMenus()
  if(mode==='guided'&&!tree.children.length){notify('请先添加一级分支。');return}
  const before=!!current().reading
  if(mode==='plain')delete current().reading
  else {
    current().reading=mode
    if(mode==='numbered'&&!current().numberDepth)current().numberDepth=3
  }
  guideId='';guideScope='';engine.clearSelection()
  if(before!==!!current().reading){dirty=true;render()}
  else {initialView();paintGuide(true)}
  save()
}
$('reading').onclick=()=>setReading(nextReading())
function advance(delta){
  const target=readingPlan.next(guideId,delta)
  if(!target)return
  // 使用真实折叠控件的展开路径，保留其他分支的折叠选择。
  for(const id of target.path){
    const parent=[...engine.nodes.querySelectorAll('me-tpc')].find(el=>el.nodeObj.id===id)
    if(parent?.nodeObj.expanded===false)engine.expandNode(parent)
  }
  guideId=target.id
  paintGuide(true)
}
$('readPrev').onclick=()=>advance(-1)
$('readNext').onclick=()=>advance(1)
function leaveGuide(){setReading(current().numberDepth===0?'plain':'numbered')}
$('readExit').onclick=leaveGuide
window.addEventListener('keydown',e=>{
  if(view!=='map'||current().reading!=='guided'||modal.open||readControls.open()||!menu.hidden||
    e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.target.isContentEditable||
    e.target.closest('input,textarea,select,#input-box,#rail,.fly')||document.querySelector('#input-box'))return
  if(!['ArrowUp','ArrowDown','Escape'].includes(e.key))return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.key==='Escape')leaveGuide()
  else advance(e.key==='ArrowDown'?1:-1)
},true)
$('map').addEventListener('click',e=>{
  if(current().reading!=='guided'||e.target.closest('me-epd,#input-box'))return
  const selected=e.target.closest('me-tpc')?.nodeObj.id
  if(!selected)return
  if(guideScope&&!readingPlan.closest(selected)){
    guideScope=''
    paintGuide()
  }
  const id=readingPlan.closest(selected)
  if(id){guideId=id;paintGuide(true)}
},true)

function render(){
  if(!dirty&&engine)return
  engine?.destroy()
  $('selection').hidden=true
  $('map').classList.toggle('numbered',!!current().reading)
  const wheelZoom=MapCore.wheelZoom((factor,x,y)=>{
    if(engine===owner)owner.scale(Math.max(owner.scaleMin,Math.min(owner.scaleMax,owner.scaleVal*factor)),{x,y})
  })
  engine=new Engine({el:'#map',direction:layouts[current().layout][2],alignment:'nodes',
    theme:theme(),contextMenu:false,toolBar:false,allowUndo:true,newTopicName:'新主题',
    handleWheel(e){
      e.stopPropagation();e.preventDefault()
      if(e.ctrlKey||e.metaKey)return wheelZoom(e)
      if(e.shiftKey)engine.move(-e.deltaY,0)
      else engine.move(-e.deltaX,-e.deltaY)
    },
    scaleMin:.01,scaleMax:2,generateMainBranch:primary,generateSubBranch:secondary,mouseSelectionButton:2})
  const owner=engine,link=owner.linkDiv.bind(owner)
  owner.linkDiv=branch=>{
    centerForks(owner.nodes)
    link(branch)
  }
  owner.init({nodeData:O.normalize(tree)})
  dirty=false
  function sync(){
    if(engine!==owner)return
    try{
      changed(O.normalize(engine.nodeData),false)
      counts();paintGuide()
    }catch(e){
      notify(e.message)
      setTimeout(()=>{if(owner===engine){dirty=true;render()}},0)
    }
  }
  engine.bus.addListener('operation',op=>{if(op.name!=='beginEdit'){sync();settings()}})
  engine.bus.addListener('expandNode',sync)
  engine.bus.addListener('scale',zoomLabel)
  engine.bus.addListener('selectNodes',()=>{
    const root=!engine.currentNode?.nodeObj.parent
    $('addSibling').disabled=$('deleteNode').disabled=root
    $('selection').hidden=!engine.currentNode
  })
  engine.bus.addListener('unselectNodes',()=>$('selection').hidden=true)
  for(const action of ['undo','redo']){
    const original=engine[action].bind(engine)
    engine[action]=()=>{original();sync()}
  }
  counts()
  paintGuide();initialView();paintGuide(true)
  settings()
}
function switchTo(mode,reset=false){
  editor.flush()
  closeMenus()
  view=mode
  const map=mode==='map'
  document.body.dataset.view=mode
  $('scene').inert=!map
  $('paper').inert=map
  $('toggle').replaceChildren(icon(map?'list':'map'),map?'大纲笔记':'思维导图')
  if(map){render();paintGuide(true)}
  else{
    $('selection').hidden=true
    engine?.clearSelection()
    editor.show(tree,reset)
  }
}
function load(mode){
  guideId='';guideScope=''
  const doc=current()
  tree=O.parse(doc.text)
  if(Array.isArray(doc.folded))walk(tree,n=>{if(n!==tree&&doc.folded.includes(n.id))n.expanded=false})
  dirty=true
  title()
  switchTo(mode,true)
  save()
}
function create(text,mode='map',reading){
  const root=O.parse(text)
  const {theme,layout,background}=current()
  store.docs.unshift({text:O.stringify(root),theme,layout,background,reading,edited:Date.now()})
  store.active=0
  load(mode)
}
function settings(){
  const {layout,theme}=current()
  $('layout').replaceChildren(icon(layouts[layout][0]))
  $('background').value=colors().bg
  for(const [id,index] of [['layoutBox',layout],['themeBox',paletteOrder.indexOf(theme)]]){
    const group=$(id).querySelector('.choices')
    for(const [i,b] of [...group.children].entries()){
      b.setAttribute('aria-pressed',i===index)
      if(id==='themeBox')b.lastChild.replaceWith(previewTree(tree,themes[paletteOrder[i]]))
    }
  }
}
function restyle(field,value){
  const scale=engine.scaleVal
  const offset=engine.map.style.transform
  current()[field]=value
  current().edited=Date.now()
  if(field==='theme'||!current().background)delete current().background
  dirty=true;render()
  if(field!=='layout'){
    engine.scale(scale)
    engine.map.style.transform=offset
    paintGuide(true)
    zoomLabel()
  }
  save()
}
for(const [i,[image,name]] of layouts.entries()){
  const b=action(name,()=>{restyle('layout',i);closeMenus()},image)
  $('layoutBox').querySelector('.choices').append(b)
}
// 预览只换画布颜色，不销毁节点、改变相机或把悬停状态写入导图。
function previewColor(id){
  if(!engine)return
  const c=id===undefined?colors():colors(id,null)
  $('scene').style.setProperty('--map-bg',c.bg)
  $('scene').style.setProperty('--map-ink',c.ink)
  engine.container.style.setProperty('--root-bgcolor',c.color)
  engine.container.style.setProperty('--root-color',c.root)
  engine.nodes.querySelectorAll('.lines path').forEach((line,j)=>{
    const value=c.palette[j%c.palette.length]
    line.style.stroke=value
    const group=engine.nodes.querySelectorAll('me-main>me-wrapper')[j]
    group?.querySelectorAll('.subLines path').forEach(path=>path.style.stroke=value)
  })
  $('background').value=c.bg
}
document.addEventListener('menuclose',()=>{if(!$('themeBox').hidden)previewColor()})
$('themeBox').querySelector('.choices').onpointerleave=()=>previewColor()
$('restoreColor').onclick=()=>restyle('background',null)
// 用当前文档的分支数和文字长度生成缩略图。只画两级，避免长文缩小后变成一团。
function previewTree(data,t){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 108 54')
  svg.setAttribute('aria-hidden','true')
  const [,,ink,palette]=t
  const items=data.children.slice(0,4)
  let markup='<rect x="3" y="20" width="24" height="14" rx="2" fill="'+ink+'"/>'
  for(const [i,n] of items.entries()){
    const y=54*(i+.5)/items.length,c=palette?.[i%palette.length]||ink
    const len=Math.min(n.topic.length*2+9,23)
    markup+='<path stroke="'+c+'" stroke-width="1.7" fill="none" d="M27 27H36V'+y+'H43"/>'
    markup+='<rect x="46" y="'+(y-2.25)+'" width="'+len+'" height="4.5" rx="1" fill="'+ink+'"/>'
    const tips=n.children.slice(0,Math.min(3,Math.floor(54/items.length/6)))
    for(const [j,k] of tips.entries()){
      const end=y+(j-(tips.length-1)/2)*5
      markup+='<path stroke="'+c+'" fill="none" d="M'+(49+len)+' '+y+'H75V'+end+'H81"/>'
      markup+='<rect x="84" y="'+(end-1)+'" width="'+Math.min(k.topic.length*1.5+5,21)+'" height="2" rx="1" fill="'+ink+'" opacity=".78"/>'
    }
  }
  svg.innerHTML=markup
  return svg
}
const paletteOrder=[3,4,5,0,1,2,6,7,8]
for(const i of paletteOrder){
  const [name,bg,ink,palette]=themes[i]
  const b=action(name,()=>{restyle('theme',i);closeMenus()})
  b.style.backgroundColor=bg;b.style.color=ink
  b.onpointerenter=e=>{if(e.pointerType==='mouse')previewColor(i)}
  b.onfocus=()=>previewColor(i)
  b.onblur=()=>previewColor()
  b.append(previewTree(O.parse(demo),themes[i]))
  $('themeBox').querySelector('.choices').append(b)
}
$('background').onchange=e=>restyle('background',e.target.value)
$('toggle').onclick=()=>switchTo(view==='map'?'outline':'map')
$('fit').onclick=fit
$('reset').onclick=()=>{engine.scale(1);engine.toCenter()}
$('slider').oninput=e=>engine.scale(Number(e.target.value)/100)
const steps=[.05,.1,.25,.5,.75,1,1.25,1.5,1.75,2]
$('less').onclick=()=>engine.scale(steps.findLast(n=>n<engine.scaleVal-.001)??.05)
$('more').onclick=()=>engine.scale(steps.find(n=>n>engine.scaleVal+.001)??2)
function level(limit){
  walk(tree,(node,depth)=>node.expanded=depth<limit)
  changed(tree)
  switchTo(view)
}
$('fold').onclick=()=>openMenu($('fold'),[Infinity,1,2,3].map(n=>[n===Infinity?'全部主题':n+' 级主题',()=>level(n),null,'⌘⌥'+(n===Infinity?'⇧↑':n)]),'展开 / 折叠主题')
document.addEventListener('keydown',e=>{
  if(modal.open||e.isComposing||!(e.metaKey||e.ctrlKey)||!e.altKey)return
  if(e.shiftKey&&e.code==='KeyM'){e.preventDefault();document.activeElement.blur();$('toggle').click()}
  if(/^Digit[123]$/.test(e.code)||e.shiftKey&&e.code==='ArrowUp'){
    e.preventDefault();document.activeElement.blur()
    level(e.code==='ArrowUp'?Infinity:Number(e.code.at(-1)))
  }
},true)
$('editNode').onclick=()=>engine.beginEdit()
$('addSibling').onclick=()=>engine.insertSibling('after')
$('addChild').onclick=()=>engine.addChild()
$('deleteNode').onclick=()=>{
  if(engine.currentNode&&(!engine.currentNode.nodeObj.children?.length||confirm('同时删除该主题下的所有子主题？')))engine.removeNodes(engine.currentNodes.slice())
}
$('copyBranch').onclick=()=>{if(engine.currentNode)copyText(O.stringify(engine.currentNode.nodeObj))}
$('map').addEventListener('keydown',e=>{
  if(e.isComposing&&e.target.id==='input-box')e.stopImmediatePropagation()
},true)
// 在画布平移手势之前识别折叠按钮，允许手指或鼠标轻微偏移。
let foldPress
function toggleBranch(handle,all){
  const node=handle.previousElementSibling
  if(!node?.nodeObj||!engine.nodes.contains(handle))return
  if(engine.currentNodes.some(n=>node.parentElement.parentElement.contains(n)&&n!==node))engine.clearSelection()
  if(all)engine.expandNodeAll(node)
  else engine.expandNode(node)
}
for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click','dblclick','keydown']){
  $('map').addEventListener(type,e=>{
    const handle=e.target.closest('me-epd')
    if(!handle||e.button>0)return
    if(type==='keydown'&&!['Enter',' '].includes(e.key))return
    if(type==='pointermove'&&foldPress?.id!==e.pointerId)return
    e.stopImmediatePropagation()
    if(type==='pointerdown'){
      foldPress={id:e.pointerId,x:e.clientX,y:e.clientY,handle}
      handle.setPointerCapture(e.pointerId)
    }else if(type==='pointercancel')foldPress=null
    else if(type==='pointermove'||type==='pointerup'){
      if(foldPress&&Math.hypot(e.clientX-foldPress.x,e.clientY-foldPress.y)>10)foldPress.moved=true
    }else if(type==='click'||type==='keydown'){
      e.preventDefault()
      const cancel=type==='click'&&e.detail&&foldPress?.handle===handle&&foldPress.moved
      foldPress=null
      if(!cancel&&!e.repeat)toggleBranch(handle,e.ctrlKey||e.metaKey)
    }
  },true)
}
function plusHit(e){
  const t=e.target
  if(!t.matches('me-tpc.selected'))return false
  const r=t.getBoundingClientRect()
  return e.clientX<r.left||e.clientX>r.right
}
for(const event of ['pointerdown','pointerup','click']){
  $('map').addEventListener(event,e=>{
    if(!plusHit(e))return
    e.stopImmediatePropagation()
    if(event==='click')engine.addChild()
  },true)
}
let pan
$('map').addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==0||!e.target.classList.contains('map-container'))return
  e.stopPropagation()
  pan=[e.clientX,e.clientY]
  $('map').setPointerCapture(e.pointerId)
  engine.clearSelection()
  $('selection').hidden=true
  engine.container.focus({preventScroll:true})
},true)
$('map').onpointermove=e=>{
  if(!pan)return
  engine.move(e.clientX-pan[0],e.clientY-pan[1])
  pan=[e.clientX,e.clientY]
}
$('map').onlostpointercapture=()=>{pan=null}
function writingHelp(field){
  const details=document.createElement('details')
  details.id='writingHelp'
  details.innerHTML='<summary>让 AI 帮我写大纲</summary><div class="writeRow"><label>文案风格 <select id="writingStyle"></select></label><button id="copyPrompt" type="button">复制 AI 指令</button></div><p id="leafPreview"></p><textarea id="promptText" aria-label="可复制的 AI 指令" readonly hidden></textarea><p role="status" id="promptStatus"></p>'
  const select=details.querySelector('select'),fallback=details.querySelector('textarea')
  const hint=details.querySelector('#promptStatus'),button=details.querySelector('button')
  for(const [key,style] of Object.entries(MapWriting.styles))select.add(new Option(style.name,key))
  try{const saved=localStorage.getItem('open-mubu:writing');if(Object.hasOwn(MapWriting.styles,saved))select.value=saved}catch{}
  function preview(){
    const style=MapWriting.styles[select.value]
    details.querySelector('#leafPreview').textContent='末项示例　'+style.example
    hint.textContent='把指令和材料发给 AI，再把它返回的大纲粘贴到下方。'
    fallback.hidden=true
    fallback.value=MapWriting.prompt(select.value)
  }
  preview()
  select.onchange=()=>{preview();try{localStorage.setItem('open-mubu:writing',select.value)}catch{}}
  button.onclick=async()=>{
    try{
      await navigator.clipboard.writeText(fallback.value)
      hint.textContent='已复制指令。请把指令和材料发给 AI。'
    }catch{
      fallback.hidden=false;fallback.select()
      hint.textContent='请按 ⌘ 或 Ctrl + C 复制选中的指令。'
    }
  }
  details.addEventListener('toggle',()=>{if(!details.open)field.focus()})
  return details
}
function pasteDialog(value='',replace=false){
  const box=dialog(replace?'编辑 Markdown':'粘贴大纲')
  const field=document.createElement('textarea'),foot=document.createElement('div'),msg=document.createElement('span')
  field.id='outline'
  field.setAttribute('aria-label','Markdown 大纲')
  field.value=value
  field.placeholder='# 主题\n## 一级分支\n- 具体内容\n- 也可以直接粘贴 AI 的 Markdown 回答'
  field.spellcheck=false
  foot.className='foot'
  msg.setAttribute('role','status')
  let parsed
  const submit=action(replace?'应用修改':'生成导图',()=>{
    check()
    if(!parsed)return
    modal.close()
    if(replace){changed(parsed);switchTo(view)}
    else create(O.stringify(parsed),'map','numbered')
  })
  submit.id='generate';submit.className='primary'
  function check(){
    parsed=null
    try{
      parsed=replace?O.parse(field.value):O.fromPaste(field.value)
      msg.textContent=stats(parsed)
    }catch(e){msg.textContent=field.value.trim()?e.message:'支持 Markdown、缩进文本和 JSON'}
    msg.classList.toggle('bad',!!field.value&&!parsed)
    submit.disabled=!parsed
  }
  field.oninput=check
  field.onkeydown=e=>{
    if(!e.isComposing&&(e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();submit.click()}
  }
  foot.append(msg,submit)
  if(!replace)box.append(writingHelp(field))
  box.append(field,foot)
  check();field.focus()
}
$('paste').onclick=()=>pasteDialog()
document.addEventListener('paste',e=>{
  if(modal.open)return
  if(e.target.isContentEditable){if(e.target.id==='input-box')e.stopImmediatePropagation();return}
  const text=e.clipboardData.getData('text/plain')
  if(text){e.preventDefault();e.stopImmediatePropagation();pasteDialog(text)}
},true)
function library(){
  const box=dialog('本机导图')
  store.docs.forEach((doc,i)=>{
    const b=action((i===store.active?'✓ ':'')+O.parse(doc.text).topic,()=>{
      modal.close();store.active=i;load(view)
    },'file')
    b.className='file';box.append(b)
  })
  if(store.docs.length>1){
    const b=action('移到回收站',()=>{
      modal.close();document.dispatchEvent(new Event('trashcurrent'))
    },'trash')
    b.className='danger';box.append(b)
  }
}
$('library').onclick=library
function blank(){
  create('# 未命名导图','outline')
  $('topic').focus()
  getSelection().selectAllChildren($('topic'))
}
function help(){
  const box=dialog('编辑帮助')
  for(const s of ['点右侧「设置」选序号深度和引导范围。用 ↑ ↓ 或点分支跳转，Esc 看全图。','粘贴 AI 生成的大纲后，按 ⌘ / Ctrl + Enter 直接出图。新图会单独保存。','Enter 新增同级，⌘ / Ctrl + Enter 添加子主题。多行粘贴可保留缩进。','拖过多行或按 Shift + ↑ / ↓ 连选。按住 ⌘ / Ctrl 点选不相邻的行。⌘ / Ctrl + A 先选当前文字，再按一次选全部分支。','Tab 缩进，Shift + Tab 提升。⌥ / Alt + ↑ / ↓ 移动。拖圆点到目标行中部可移为子主题，拖到行边缘可重新排序。','选中后，← 折叠，→ 展开，Esc 取消。⌘ / Ctrl + Z 撤销，按住 Shift 重做。','双击导图节点改字，选中后按 Tab 添加子主题。滚轮平移，按住 ⌘ / Ctrl 滚动缩放。','图片只导出展开的主题。Markdown 和 JSON 保留所有节点。本机草稿自动保存，知识库配图需要点击更新。']){
    const p=document.createElement('p');p.textContent=s;box.append(p)
  }
}
$('extra').onclick=()=>openMenu($('extra'),[
  ['新建大纲',blank,'plus'],['导入本地文件',()=>$('file').click(),'import'],
  ['编辑 Markdown',()=>pasteDialog(current().text,true),'edit'],
  ['复制 Markdown',()=>copyText(current().text),'copy'],['本机导图',library,'file'],['编辑帮助',help,'list']
])
async function read(file){
  if(!file)return
  try{
    if(file.size>O.limits.file)throw Error('文件超过 512 KB，请拆分后导入。')
    const source=await file.text()
    if(file.name.endsWith(Notes.suffix)){
      const doc=Notes.unpack(source).map
      O.parse(doc.text)
      store.docs.unshift({...doc,edited:Date.now()})
      store.active=0;load('map');notify('已载入独立副本，不会改动原配图。')
      return
    }
    const root=/\.json$/i.test(file.name)?O.normalize(JSON.parse(source)):O.fromPaste(source)
    create(O.stringify(root))
  }catch(e){notify('导入失败。'+e.message)}
}
$('file').onchange=e=>{read(e.target.files[0]);e.target.value=''}
document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()})
document.addEventListener('drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();if(!modal.open)read(e.dataTransfer.files[0])}},true)
async function download(format){
  try{
    const title=tree.topic.replace(/[^\p{L}\p{N} _-]/gu,'_').slice(0,70)
    const blob=await exportFile(format)
    const a=document.createElement('a')
    a.download=title+'.'+format;a.href=URL.createObjectURL(blob);a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch(e){notify('导出失败。'+e.message)}
}
$('export').onclick=()=>openMenu($('export'),[
  ['PNG 高清图片',()=>download('png')],['SVG 矢量图',()=>download('svg')],
  ['Markdown 大纲',()=>download('md')],['JSON 节点树',()=>download('json')],['HTML 可编辑导图',()=>download('html')]
],'导出当前导图')
let viewport=[$('map').clientWidth,$('map').clientHeight]
new ResizeObserver(()=>{
  const width=$('map').clientWidth,height=$('map').clientHeight
  if(viewport[0]===width&&viewport[1]===height)return
  const crossed=(viewport[0]<=600)!==(width<=600)
  viewport=[width,height]
  if(engine&&!dirty){
    if(crossed){dirty=true;render()}
    else {initialView();paintGuide(true)}
  }
}).observe($('map'))
load(seed?'map':'outline')
document.fonts.ready.then(()=>{if(engine&&!dirty){initialView();paintGuide(true)}})
// 在未缩放的画布坐标中重建矢量图。按实际断行输出纯文本，保留中文换行。
function vector(){
  const nodes=engine.nodes, origin=nodes.getBoundingClientRect(), z=engine.scaleVal
  const ns='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(ns,'svg')
  const w=nodes.offsetWidth,h=nodes.offsetHeight
  const point=el=>{
    const r=el.getBoundingClientRect()
    return [(r.left-origin.left)/z,(r.top-origin.top)/z,r.width/z,r.height/z]
  }
  function draw(tag,attrs){
    const el=document.createElementNS(ns,tag)
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v))
    svg.append(el)
    return el
  }
  svg.setAttribute('viewBox','0 0 '+w+' '+h)
  svg.setAttribute('width',w)
  svg.setAttribute('height',h)
  draw('rect',{width:w,height:h,fill:engine.theme.cssVar['--bgcolor']})
  for(const layer of nodes.querySelectorAll('svg.lines,svg.subLines')){
    const [x,y]=point(layer)
    for(const path of layer.querySelectorAll('path')){
      const style=getComputedStyle(path)
      draw('path',{d:path.getAttribute('d'),transform:'translate('+x+' '+y+')',
        fill:'none',stroke:style.stroke,'stroke-width':style.strokeWidth})
    }
  }
  for(const node of nodes.querySelectorAll('me-tpc')){
    const [x,y,width,height]=point(node)
    const css=getComputedStyle(node)
    draw('rect',{x,y,width,height,rx:parseFloat(css.borderRadius)||0,fill:css.backgroundColor,
      stroke:css.borderColor,'stroke-width':css.borderWidth})
    if(node.dataset.seq){
      const [bg,fg]=MapCore.badgeColors(colors().bg)
      const badge=getComputedStyle(node,'::before')
      const r=parseFloat(badge.width)/2,cx=x+parseFloat(badge.left)+r,cy=y+height/2
      draw('circle',{cx,cy,r,fill:bg})
      draw('text',{x:cx,y:cy,fill:fg,'dominant-baseline':'central','text-anchor':'middle',
        'font-family':'Arial,sans-serif','font-size':badge.fontSize,'font-weight':700}).textContent=node.dataset.seq
    }
    const text=node.querySelector('.text')?.firstChild
    if(!text||text.nodeType!==3)continue
    const range=document.createRange(),rows=[]
    let index=0
    for(const char of text.data){
      range.setStart(text,index)
      index+=char.length
      range.setEnd(text,index)
      const r=range.getBoundingClientRect()
      if(!r.height)continue
      if(!rows.length||Math.abs(rows.at(-1).top-r.top)>2*z)
        rows.push({top:r.top,left:r.left,height:r.height,s:''})
      rows.at(-1).s+=char
    }
    for(const line of rows){
      draw('text',{x:(line.left-origin.left)/z,y:(line.top-origin.top+line.height*.5)/z,
        'dominant-baseline':'central','font-family':css.fontFamily,'font-size':css.fontSize,
        'font-weight':css.fontWeight,fill:css.color,'xml:space':'preserve'}).textContent=line.s
    }
  }
  return new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'})
}
async function exportFile(format){
  if(format==='html')return portableFile(current())
  if(format==='md')return new Blob([current().text],{type:'text/markdown;charset=utf-8'})
  if(format==='json')return new Blob([JSON.stringify({nodeData:O.normalize(tree)},null,2)],{type:'application/json'})
  render()
  const svg=vector()
  if(format==='svg')return svg
  const image=new Image(),url=URL.createObjectURL(svg)
  try {
    image.src=url
    await image.decode()
    const canvas=document.createElement('canvas')
    const scale=MapCore.scaleFor(image.width,image.height)
    canvas.width=Math.ceil(image.width*scale)
    canvas.height=Math.ceil(image.height*scale)
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
    return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('图片过大')),'image/png'))
  } finally { URL.revokeObjectURL(url) }
}

mountLibrary()
