// 右侧面板和聊天卡片共用。原生滚动容器负责边界，卡片保留普通滚轮阅读。
window.createDiagramView=function({embedded=false,onHeight,onProgress,onEdit,onSwitch,root=document,onLink}={}){
  const nested=root!==document
  const $=id=>root.getElementById(id),scene=$('scene'),canvas=$('canvas')
  const edit=$('edit'),source=$('source'),input=$('label')
  let doc,model,svg,items,steps,focus='',scale=1,drag,draft,timer
  const status=s=>{$('status').textContent=s}
  function flash(s){
    clearTimeout(timer);status(s)
    timer=setTimeout(()=>status(''),2000)
  }
  function report(){
    if(!doc)return
    onProgress?.({mapId:doc.mapId,x:scene.scrollLeft,y:scene.scrollTop,focus,scale})
    scene.dispatchEvent(new Event('viewchange'))
  }
  function position(){
    const x=(canvas.clientWidth-model.width*scale)/2-scene.scrollLeft
    const y=(canvas.clientHeight-model.height*scale)/2-scene.scrollTop
    return {x,y}
  }
  function zoom(z,cx=scene.clientWidth/2,cy=scene.clientHeight/2){
    const {x,y}=position(),old=scale
    scale=Math.max(.001,Math.min(z,3))
    const w=model.width*scale,h=model.height*scale
    canvas.style.width=Math.ceil(w)+'px';canvas.style.height=Math.ceil(h)+'px'
    svg.setAttribute('width',w);svg.setAttribute('height',h)
    scene.dataset.scale=scale
    $('zoom').textContent=Math.max(.1,Math.round(scale*1000)/10)+'%'
    scene.scrollTo((canvas.clientWidth-w)/2-cx+(cx-x)*scale/old,(canvas.clientHeight-h)/2-cy+(cy-y)*scale/old)
    report()
  }
  function fit(start=false){
    const w=scene.clientWidth/model.width,h=scene.clientHeight/model.height
    zoom(nested?Math.min(1.45,w,h):start?Math.max(.84,Math.min(1,w,embedded?1:h)):Math.min(1,w,h))
    scene.scrollTo(0,0)
  }
  function highlight(id){
    const lit=new Set([id])
    for(const e of model.edges){
      if(id===e.id||id===e.from||id===e.to){
        lit.add(e.id);lit.add(e.from);lit.add(e.to)
      }
    }
    for(const [key,m] of items){
      m.el.classList.toggle('muted',!!id&&!lit.has(key))
      if(key===focus)m.el.setAttribute('aria-current','step')
      else m.el.removeAttribute('aria-current')
    }
    scene.dataset.focus=focus
    const i=steps.indexOf(focus)
    $('step').textContent=i<0?(focus?'回到焦点':'逐步看'):(i+1)+' / '+steps.length
    $('step').title=focus?'重新定位当前项':'从第一项开始阅读'
  }
  function select(id,center=true){
    focus=items.has(id)?id:''
    highlight(focus)
    if(focus&&center){
      const {x,y}=items.get(focus),w=scene.clientWidth,h=scene.clientHeight
      if(scale<.84)zoom(1)
      scene.scrollTo(canvas.clientWidth/2+(x-model.width/2)*scale-w/2,canvas.clientHeight/2+(y-model.height/2)*scale-h/2)
    }
    report()
  }
  function step(delta){
    if(!doc)return
    const i=steps.indexOf(focus),count=steps.length
    select(steps[((i<0&&delta<0?0:i)+count+delta)%count])
  }
  function update(next){
    const first=!doc||doc.mapId!==next.mapId
    if(!first&&next.version<=doc.version)return
    const previous=items?.get(focus)
    const prior=doc&&position(),x=scene.scrollLeft,y=scene.scrollTop
    const nextModel=DiagramLayout.layout(next.diagram)
    const xml=DiagramFiles.svg(nextModel,true)
    // 只解析内部生成并转义过的 SVG，用户输入始终是文字。
    const rendered=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement
    if(rendered.localName!=='svg')throw Error('关系图绘制失败。')
    doc=next;model=nextModel;svg=rendered
    $('diagramTitle').textContent=$('diagramTitle').title=model.title
    if(!nested)document.title=model.title+' · openmind'
    $('kind').textContent=DiagramLayout.types[model.kind]
    if(first&&next.gallery&&onSwitch){
      $('kind').hidden=true
      const picker=$('gallery')
      picker.replaceChildren(...next.gallery.map(item=>new Option(DiagramLayout.types[item.kind],item.mapId)))
      picker.value=doc.mapId;picker.hidden=false
      picker.onchange=()=>{const id=picker.value;picker.value=doc.mapId;onSwitch(id)}
    }
    scene.dataset.template=model.kind;scene.dataset.version=doc.version;scene.dataset.mapId=doc.mapId
    scene.setAttribute('aria-label',model.title)
    canvas.replaceChildren(svg)
    items=new Map([...model.nodes,...model.edges].map(n=>[n.id,n]))
    for(const el of svg.querySelectorAll('[role=button]')){
      const id=el.dataset.node||el.dataset.edge
      items.get(id).el=el
      el.addEventListener('mouseenter',()=>highlight(id))
      el.addEventListener('mouseleave',()=>highlight(focus))
      const target=onLink&&next.links?.get(id)
      if(target){
        const node=items.get(id)
        const badge=document.createElementNS(svg.namespaceURI,'g')
        badge.setAttribute('transform','translate('+(node.x+node.w/2-4)+','+(node.y-node.h/2+4)+')')
        badge.innerHTML='<circle r="10" fill="#232629" stroke="white" stroke-width="1.5"/><path d="M-3 3L3 -3M-3 -3H3V3" fill="none" stroke="white" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>'
        el.append(badge)
        el.dataset.openGraph=target.to
        el.querySelector('title').textContent='打开'+target.label
        el.setAttribute('aria-label',node.label+'，打开'+target.label)
        el.addEventListener('click',()=>onLink(target.to))
      }else{
        el.addEventListener('click',()=>select(id,false))
        if(onEdit)el.addEventListener('dblclick',()=>rename(id))
      }
    }
    steps=(model.kind==='sequence'&&model.edges.length?model.edges:model.nodes).map(n=>n.id)
    onHeight?.(model.height+107)
    const saved=first&&next.progress
    if(saved){
      zoom(saved.scale);scene.scrollTo(saved.x,saved.y);select(saved.focus,false)
    }else if(first){fit(true);select(next.focusId)}
    else{
      zoom(scale)
      const current=items.get(focus)
      if(current&&previous){
        scene.scrollTo((canvas.clientWidth-model.width*scale)/2-prior.x+(current.x-previous.x)*scale,
          (canvas.clientHeight-model.height*scale)/2-prior.y+(current.y-previous.y)*scale)
      }else scene.scrollTo(x,y)
      select(focus,false)
    }
    if(draft&&draft.baseVersion<doc.version)edit.querySelector('small').textContent='图已更新，请先复制草稿，再重新打开这一项。'
  }
  function rename(id){
    if(!onEdit||!items.has(id)||edit.open)return
    draft={mapId:doc.mapId,id,baseVersion:doc.version}
    input.value=items.get(id).label||''
    edit.querySelector('small').textContent=''
    edit.showModal();input.select()
  }
  edit.onclose=()=>{draft=null}
  $('cancel').onclick=()=>edit.close()
  edit.querySelector('form').onsubmit=async e=>{
    e.preventDefault()
    if(!draft||$('save').disabled)return
    $('save').disabled=true
    const current=draft
    try{
      const result=await onEdit({...current,topic:input.value})
      if(current===draft)edit.close()
      if(result)update(result)
    }catch(err){
      if(current===draft)edit.querySelector('small').textContent=err.message+' 草稿已保留。'
    }finally{$('save').disabled=false}
  }
  $('copy').onclick=async()=>{
    if(!doc)return
    const text=DiagramFiles.serialize(doc,'json')
    try{await navigator.clipboard.writeText(text);flash('已复制 JSON 原稿')}
    catch{
      const field=source.querySelector('textarea')
      field.value=text;source.showModal();field.select()
    }
  }
  source.querySelector('button').onclick=()=>source.close()
  $('formats').onclick=e=>{
    const ext=e.target.closest('button')?.dataset.file
    if(!doc||!ext||embedded)return
    const raw=DiagramFiles.serialize(doc,ext,model)
    const mime={json:'application/json',svg:'image/svg+xml',drawio:'application/xml',md:'text/markdown'}
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([raw],{type:(mime[ext]||'text/plain')+';charset=utf-8'}))
    link.download=doc.mapId+'.'+ext
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    $('formats').hidePopover()
  }
  $('fit').onclick=()=>{if(doc){select('');fit()}}
  $('prev').onclick=()=>step(-1)
  $('next').onclick=()=>step(1)
  $('step').onclick=()=>focus?select(focus):step(1)
  $('minus').onclick=()=>doc&&zoom(scale/1.2)
  $('plus').onclick=()=>doc&&zoom(scale*1.2)
  $('zoom').onclick=()=>doc&&zoom(1)
  const wheelZoom=MapCore.wheelZoom((factor,x,y)=>{
    const box=scene.getBoundingClientRect()
    zoom(scale*factor,x-box.x,y-box.y)
  })
  scene.addEventListener('wheel',e=>{
    if(!doc||embedded&&!e.metaKey&&!e.ctrlKey)return
    e.preventDefault()
    wheelZoom(e)
  },{passive:false})
  scene.addEventListener('scroll',report)
  scene.onpointerdown=e=>{
    if(!doc||e.pointerType==='touch'||e.button!==0||e.target.closest('g[role]')||e.target===scene)return
    drag=[e.clientX+scene.scrollLeft,e.clientY+scene.scrollTop]
    scene.classList.add('moving');scene.setPointerCapture(e.pointerId)
    select('')
  }
  scene.onpointermove=e=>{if(drag)scene.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)}
  scene.onlostpointercapture=()=>{drag=null;scene.classList.remove('moving')}
  ;(nested?$('sheet'):window).addEventListener('keydown',e=>{
    if(!doc||edit.open||source.open||$('formats').matches(':popover-open')||e.ctrlKey||e.metaKey)return
    const id=e.target.dataset?.node||e.target.dataset?.edge
    if(e.key==='ArrowDown'||e.key==='ArrowUp')step(e.key==='ArrowDown'?1:-1)
    else if(e.key==='Escape'&&!nested)$('fit').click()
    else if((e.key==='Enter'||e.key===' ')&&e.target.dataset?.openGraph)onLink(e.target.dataset.openGraph)
    else if(e.key==='Enter'&&id)select(id)
    else if(e.key==='F2'&&onEdit)rename(id||focus)
    else return
    e.preventDefault()
  })
  return {status,update,follow:cue=>select(cue.focusId)}
}
