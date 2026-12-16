// 只通过 MCP Apps 桥接收宿主的工具结果。大纲不会拼接到 HTML，也不回传给其他窗口。
;(()=>{
  // 先握手，收到结果后再挂载。较早启动的 stdio 服务只提供四段脚本和最初的工具栏。
  const $=id=>document.getElementById(id)
  const status=text=>{$('status').textContent=text}
  let view
  function mount(data){
    if(!view){
      if(data.diagram&&window.createDiagramView)view=window.createDiagramView({embedded:true,onHeight:h=>{
        preferredHeight=Math.min(720,Math.max(420,Math.ceil(h)))
        size()
      }})
      else if(window.MapReading&&window.createFinder&&window.studyTools&&window.installViewTips&&$('readSettings')){
        try{view=window.createMindmapView({readingSurface})}catch{view=null}
      }
      if(!view)view=compactView()
    }
    if(data.mapId!==currentMap){
      currentMap=data.mapId
      preferredHeight=420
    }
    view.update(data)
    console.info('[jc-mindmap] inline view rendered')
  }
  const protocolVersion='2026-01-26'
  let origin,currentMap,preferredHeight=420,lastRequest,context={},requestId=1,pending
  const send=message=>parent.postMessage({jsonrpc:'2.0',...message},origin&&origin!=='null'?origin:'*')
  // 宿主可指定固定高度，也可只给上限。实际可用空间始终以 iframe 为准。
  function size(update={}){
    if(update.containerDimensions){
      const dims=update.containerDimensions
      const previous={...context.containerDimensions}
      if('height' in dims||'maxHeight' in dims){delete previous.height;delete previous.maxHeight}
      update={...update,containerDimensions:{...previous,...dims}}
    }
    context={...context,...update}
    const {height,maxHeight}=context.containerDimensions||{}
    const full=context.displayMode==='fullscreen'
    const fixed=Number.isFinite(height)&&height>0
    const target=Math.min(preferredHeight,Number.isFinite(maxHeight)&&maxHeight>0?maxHeight:Infinity)
    document.body.style.maxHeight='100dvh'
    document.body.style.height=full?'100dvh':(fixed?height:target)+'px'
    if(full||fixed)lastRequest=undefined
    else if(target!==lastRequest){
      lastRequest=target
      send({method:'ui/notifications/size-changed',params:{height:target}})
    }
    if(update.displayMode||update.availableDisplayModes)displayButton(full?'inline':'fullscreen')
  }
  function displayButton(mode){
    const allowed=context.availableDisplayModes?.includes(mode)
    let button=$('displayMode')
    if(!allowed){button?.remove();return}
    if(!button){
      button=document.createElement('button')
      button.id='displayMode'
      const tools=$('viewTools')
      const bar=tools&&!$('tools').hidden?tools:document.querySelector('body>nav')
      bar.append(button)
    }
    button.textContent=mode==='fullscreen'?'全屏':'退出全屏'
    button.title=button.dataset.hint=mode==='fullscreen'?'全屏阅读这张图':'回到聊天卡片'
    button.onclick=()=>{
      pending=++requestId
      send({id:pending,method:'ui/request-display-mode',params:{mode}})
    }
  }
  function receive(event){
    const msg=event.data
    if(event.source!==parent||msg?.jsonrpc!=='2.0')return
    if(origin===undefined){
      if(msg.id!==1||msg.method)return
      if(msg.result?.protocolVersion!==protocolVersion){
        status('宿主未完成 MCP Apps 初始化。')
        return
      }
      origin=event.origin
      send({method:'ui/notifications/initialized',params:{}})
      size(msg.result.hostContext)
      return
    }
    if(event.origin!==origin)return
    if(pending&&msg.id===pending&&!msg.method){
      pending=undefined
      const mode=msg.result?.mode
      if(mode==='fullscreen'||mode==='inline')size({displayMode:mode})
      return
    }
    switch(msg.method){
      case 'ui/notifications/tool-result': {
        const data=msg.params?.structuredContent
        if(msg.params?.isError||(!data?.tree&&!(data?.diagram&&window.createDiagramView)))return status('无法显示思维导图，请检查大纲。')
        status('')
        try{
          mount(data)
          if(data.diagram&&msg.params._meta?.focusId)view.follow({focusId:msg.params._meta.focusId})
        }catch{
          status('当前界面无法绘制。请在右侧面板继续阅读。')
        }
        break
      }
      case 'ui/notifications/tool-cancelled':
        status('已取消生成思维导图。')
        break
      case 'ui/notifications/host-context-changed':
        size(msg.params)
        break
      case 'ui/resource-teardown':
        removeEventListener('message',receive)
        send({id:msg.id,result:{}})
        break
    }
  }
  // 只有聊天卡片使用原生滚动。内容边界由排版结果决定，滚到尽头后交给宿主。
  // 保留原图坐标系，折叠、搜索、拖动和按键聚焦仍可使用同一套视口坐标。
  function readingSurface(onPosition){
    const scene=$('scene'),world=$('world'),port=document.createElement('div'),sheet=document.createElement('div')
    const top=$('tools')?.offsetHeight||0
    port.id='readingPort'
    port.tabIndex=0
    port.setAttribute('role','region')
    port.setAttribute('aria-label','滚动阅读导图')
    port.setAttribute('aria-description','上下滚动浏览，按住 Ctrl 或 ⌘ 滚动可缩放。')
    $('percent').title=$('percent').dataset.hint='点击恢复 100% · 按住 Ctrl 或 ⌘ 滚动缩放'
    Object.assign(port.style,{position:'absolute',inset:top+'px 0 56px',overflow:'auto',overflowAnchor:'none',scrollbarWidth:'thin'})
    Object.assign(sheet.style,{position:'relative',overflow:'clip'})
    scene.style.touchAction='auto'
    scene.style.clipPath='none'
    scene.append(port);port.append(sheet);sheet.append(world)
    let bounds,originX=0,originY=0
    function sync(){onPosition(originX-port.scrollLeft,originY-port.scrollTop)}
    port.addEventListener('scroll',sync)
    function measure(nodes,visible=()=>true){
      const list=nodes.filter(visible)
      if(!list.length)return
      const folds=new Set(Array.from(world.querySelectorAll('[data-fold]'),b=>b.dataset.fold))
      const left=Math.min(...list.map(n=>n.x-(n.x<0&&folds.has(n.id)?26:0)))
      const right=Math.max(...list.map(n=>n.x+n.w+(n.x>=0&&folds.has(n.id)?26:0)))
      const first=Math.min(...list.map(n=>n.y-n.h/2))
      const last=Math.max(...list.map(n=>n.y+n.h/2))
      bounds={left,first,width:right-left,height:last-first}
      // 展开内容时可以加高，折叠或缩放时保持整张卡片的位置，避免聊天记录跳动。
      const needed=Math.min(720,Math.ceil(bounds.height+top+56+20+(bounds.width+24>scene.clientWidth?16:0)))
      if(needed>preferredHeight)preferredHeight=needed
      size()
    }
    function place(x,y,scale){
      if(!bounds)return
      const w=bounds.width*scale,h=bounds.height*scale
      sheet.style.width='max(100%, '+Math.ceil(w+24)+'px)'
      sheet.style.height='max(100%, '+Math.ceil(h+20)+'px)'
      // 画面小于窗口时允许在留白内拖动；超出窗口时，位置改由滚动条表示。
      const left=Math.max(12,Math.min(x+bounds.left*scale,port.clientWidth-w-12))
      const first=Math.max(10,Math.min(y+bounds.first*scale-top,port.clientHeight-h-10))
      originX=left-bounds.left*scale
      originY=top+first-bounds.first*scale
      world.style.transform='translate('+originX+'px,'+(originY-top)+'px) scale('+scale+')'
      port.scrollTo(originX-x,originY-y)
      sync()
    }
    return {measure,place}
  }
  // 兼容旧进程的页面骨架，仍使用同一套排版算法。这里不加载外部资源。
  function compactView(){
    const scene=$('scene'),world=$('world'),ctx=document.createElement('canvas').getContext('2d')
    scene.style.clipPath='none'
    if($('tools'))$('tools').hidden=true
    if($('displayMode'))document.querySelector('body>nav').append($('displayMode'))
    let doc,layout,focus='',scale=1,x=0,y=0,drag
    const reader=readingSurface((left,top)=>{x=left;y=top})
    const closed=new Set(),ns='http://www.w3.org/2000/svg'
    function move(){
      reader.place(x,y,scale)
      scene.dataset.scale=scale
      $('percent').textContent=Math.round(100*scale)+'%'
    }
    function frame(fit=false){
      const n=layout.nodes.find(n=>n.depth&&n.id===focus),w=scene.clientWidth,h=scene.clientHeight-58
      if(!n)focus=''
      scale=n?Math.min(1,(w-32)/n.w):fit?Math.min(1,w/layout.width,h/layout.height):Math.max(.87,Math.min(1,(w-36)/(layout.width-136)))
      x=n?w/2-scale*(n.x+n.w/2):Math.max(16,(w-(layout.width-136)*scale)/2)
      y=n?h/2-scale*n.y:Math.max(10,(h-(layout.height-112)*scale)/2)-56*scale
      updateStep()
      move()
    }
    function updateStep(){
      const steps=layout.nodes.slice(1),i=steps.findIndex(n=>n.id===focus)
      if(i<0)focus=''
      $('readStep').textContent=focus?(i+1)+' / '+steps.length:'聚焦'
      $('readExit').hidden=!focus
      for(const b of world.querySelectorAll('[data-node]')){
        if(b.dataset.node===focus)b.setAttribute('aria-current','step')
        else b.removeAttribute('aria-current')
      }
    }
    function draw(anchor){
      layout=MapLayout.layout(doc.tree,{theme:3,layout:0,compact:true,viewport:scene.clientWidth,
        reading:doc.reading!=='plain',numberDepth:doc.numberDepth??3,folded:closed},(s,size,bold)=>{
          ctx.font=(bold?'bold ':'')+size+'px sans-serif'
          return ctx.measureText(s).width
        })
      const svg=document.createElementNS(ns,'svg')
      world.replaceChildren(svg)
      scene.style.setProperty('--map-bg','#fff')
      for(const edge of layout.edges){
        const path=document.createElementNS(ns,'path')
        path.setAttribute('d',edge.d);path.setAttribute('stroke','#888');path.setAttribute('fill','none')
        svg.append(path)
      }
      const all=new Map()
      function visit(node){all.set(node.id,node);node.children.forEach(visit)}
      visit(doc.tree)
      for(const n of layout.nodes){
        const b=document.createElement('button')
        b.dataset.node=n.id;b.textContent=n.rows.join('\n')
        if(!n.depth)b.className='root'
        Object.assign(b.style,{left:n.x+'px',top:n.y-n.h/2+'px',width:n.w+'px',height:n.h+'px',paddingLeft:n.pad+'px',
          fontSize:n.font+'px',fontWeight:n.bold?700:400,lineHeight:n.line+'px'})
        if(n.number){
          b.dataset.seq=n.number
          for(const [k,v] of Object.entries({diameter:n.diameter,gap:n.gutter-n.diameter,'digit-size':MapCore.badgeSize(n.number,n.depth)}))
            b.style.setProperty('--'+k,v+'px')
        }
        b.onclick=()=>{focus=n.id;frame()}
        world.append(b)
        const kids=all.get(n.id).children.length
        if(!kids||!n.depth)continue
        const f=document.createElement('button')
        f.dataset.fold=n.id;f.dataset.count=kids
        f.setAttribute('aria-expanded',String(!closed.has(n.id)))
        f.setAttribute('aria-label',closed.has(n.id)?'展开':'折叠')
        f.style.left=n.x+n.w+12+'px';f.style.top=n.y+'px'
        f.onclick=()=>{
          if(!closed.delete(n.id))closed.add(n.id)
          draw({id:n.id,x:x+n.x*scale,y:y+n.y*scale})
        }
        world.append(f)
      }
      reader.measure(layout.nodes)
      if(anchor){
        const node=layout.nodes.find(n=>n.id===anchor.id)
        if(node){
          x=anchor.x-node.x*scale;y=anchor.y-node.y*scale
          updateStep()
          move()
          return
        }
      }
      frame()
    }
    function step(d){
      const list=layout.nodes.slice(1),i=list.findIndex(n=>n.id===focus)
      if(!list.length)return
      focus=list[((i<0&&d<0?0:i)+list.length+d)%list.length].id
      draw()
    }
    const zoom=factor=>{
      const z=Math.min(3,Math.max(.01,scale*factor))
      x=scene.clientWidth/2+(x-scene.clientWidth/2)*z/scale
      y=scene.clientHeight/2+(y-scene.clientHeight/2)*z/scale
      scale=z;move()
    }
    $('zoomIn').onclick=()=>zoom(1.2);$('zoomOut').onclick=()=>zoom(1/1.2)
    $('percent').onclick=()=>zoom(1/scale)
    $('readNext').onclick=()=>step(1);$('readPrev').onclick=()=>step(-1)
    $('readStep').onclick=()=>focus?frame():step(1)
    $('readExit').onclick=$('fit').onclick=()=>{focus='';frame(true)}
    scene.onpointerdown=e=>{
      if(e.pointerType==='touch'||e.button!==0||e.target.id==='readingPort'||e.target.closest('button'))return
      drag=[e.clientX-x,e.clientY-y];scene.setPointerCapture(e.pointerId)
    }
    scene.onpointermove=e=>{if(drag){x=e.clientX-drag[0];y=e.clientY-drag[1];move()}}
    scene.onlostpointercapture=()=>{drag=null}
    scene.onwheel=e=>{
      if(!e.ctrlKey&&!e.metaKey)return
      e.preventDefault()
      zoom(Math.exp(-Math.max(-150,Math.min(e.deltaY,150))*.002))
    }
    addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'||e.key==='ArrowUp')step(e.key==='ArrowDown'?1:-1)
      if(e.key==='Escape')$('fit').click()
    })
    let lastWidth=scene.clientWidth
    new ResizeObserver(()=>{
      if(!doc)return
      if(lastWidth!==scene.clientWidth){
        lastWidth=scene.clientWidth
        const node=layout.nodes.find(n=>n.depth&&n.y*scale+y>=0)
        draw(node&&{id:node.id,x:x+node.x*scale,y:y+node.y*scale})
      }else move()
    }).observe(scene)
    return {update(next){
      doc=next;closed.clear()
      focus=doc.reading==='guided'?doc.tree.children[0]?.id||'':''
      draw()
    }}
  }
  addEventListener('message',receive)
  send({id:1,method:'ui/initialize',params:{
    protocolVersion,appInfo:{name:'jc-mindmap',version:'1.0.0'},
    appCapabilities:{availableDisplayModes:['inline','fullscreen']}
  }})
})()
