// 交互视图与编辑器的文档存储独立。按图保留阅读习惯，用稳定节点 ID 找回进度。
window.createMindmapView=function({onEdit,asset,storageKey,onProgress,onChapter,goBack,readingSurface}={}){
  const $=id=>document.getElementById(id)
  const scene=$('scene'),world=$('world'),editor=$('editor'),input=$('editTopic')
  const ctx=document.createElement('canvas').getContext('2d')
  const font=getComputedStyle(document.documentElement).getPropertyValue('--font')
  const measure=(s,size,bold)=>{
    ctx.font=(bold?'700 ':'400 ')+size+'px '+font
    return ctx.measureText(s).width
  }
  let data,layout,focus='',folded=new Set(),scale=1,x=0,y=0,drag,draft
  let prefs=MapReading.options(),route,scope='',template='right',paper='white',queuedCue
  let quiz=null,shown=false,clean=false,autoClean=true,drawnFocus=''
  const outline=onEdit&&window.createPanelOutline({current:()=>data,onEdit,update,position:()=>({focus,folded}),onFold(changes){
    const point=anchor()
    for(const [id,closed] of changes){
      if(!nodes.get(id)?.count)continue
      if(closed)folded.add(id)
      else folded.delete(id)
    }
    for(let p=nodes.get(focus)?.parent;p;p=nodes.get(p)?.parent)if(folded.has(p))focus=p
    draw()
    if(focus&&point?.id!==focus)frame(focus)
    else align(point)
  }})
  installViewTips()
  const finder=createFinder({tree:()=>data?.tree,go:jump})
  const settings=MapReading.controls($('readSettings'),change=>{
    if(!data)return
    if(quiz)finishQuiz()
    if(change.scope){
      scope=scope?'':focus
      return select(focus,true)
    }
    if(change.toggle)return focus?select(''):advance(1)
    const point=anchor()
    prefs=MapReading.options({...prefs,...change})
    draw()
    align(point)
    if(focus)paint(true)
  },{allowScope:false})
  const nodes=new Map(),positions=new Map()
  const study=studyTools({world,nodes,editor,asset,edit:onEdit?edit:null})
  const graphs=window.createSubdiagrams?.({world,nodes,asset,onEdit,current:()=>data,update})
  const reader=readingSurface?.((left,top)=>{x=left;y=top;study.hide()})
  const width=()=>scene.clientWidth
  const column=()=>template==='column'
  const templates=$('templateOptions')
  templates.onclick=e=>{
    const choiceButton=e.target.closest('button')
    if(!choiceButton||!data)return
    if(choiceButton.dataset.paper){
      paper=choiceButton.dataset.paper
      templates.hidePopover()
      draw();transform()
      return
    }
    const choice=choiceButton.dataset.layout
    if(!choice)return
    templates.hidePopover()
    if(choice===template)return
    template=choice
    draw()
    if(focus)paint(true)
    else fit(true)
  }
  const height=()=>Math.max(1,scene.clientHeight-56)
  const status=text=>{$('status').textContent=text}
  function remember(){
    if(!storageKey||!data||quiz)return
    try{
      const opened=[...nodes.values()].filter(({node,count})=>count&&node.expanded===false&&!folded.has(node.id)).map(({node})=>node.id)
      const progress={mapId:data.mapId,template,paper,clean,autoClean,opened,column:column(),focus,scope,scale,x,y,folded:[...folded],anchor:anchor(),...prefs}
      onProgress?.(progress)
      sessionStorage.setItem(storageKey,JSON.stringify(progress))
    }catch{} // 沙箱或无存储权限时仍可在当前视图阅读。
  }
  function restore(){
    if(!storageKey)return
    try{
      const saved=JSON.parse(sessionStorage.getItem(storageKey))??data.progress
      if(saved?.mapId!==data.mapId||![saved.scale,saved.x,saved.y].every(Number.isFinite)||saved.scale<=0)return
      prefs=MapReading.options(saved)
      template=saved.template||'right'
      paper=saved.paper||'white'
      clean=saved.clean===true;autoClean=saved.autoClean!==false
      const opened=new Set(saved.opened)
      for(const id of saved.folded)folded.add(id)
      for(const id of opened)folded.delete(id)
      scope=saved.scope||''
      ;({x,y,scale,focus}=saved)
      return saved
    }catch{}
  }
  function transform(save=true,follow=false){
    study.hide()
    if(reader)reader.place(x,y,scale)
    else{
      world.classList.toggle('follow',follow)
      world.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')'
    }
    scene.dataset.scale=scale
    $('percent').textContent=Math.round(scale*100)+'%'
    if(save){
      remember()
      scene.dispatchEvent(new Event('viewchange'))
    }
  }
  // 以视口中心附近的可见节点为锚点。聚焦分支有优先权，重排后保留屏幕坐标。
  function anchor(prefer=focus){
    let best,dist=Infinity
    for(const n of positions.values()){
      const px=x+scale*n.x,py=y+scale*n.y
      const d=(px+scale*n.w/2-width()/2)**2+(py-height()/2)**2
      if(n.id===prefer||d<dist){
        best={id:n.id,x:px,y:py}
        dist=d
        if(n.id===prefer)break
      }
    }
    return best
  }
  function align(point){
    const n=positions.get(point?.id)
    if(n){x=point.x-scale*n.x;y=point.y-scale*n.y}
    else if(point)return fit(true)
    transform()
  }
  function treeBounds(){
    const left=Math.min(...layout.nodes.map(n=>n.x-(n.x<0&&nodes.get(n.id).count?26:0)))
    const right=Math.max(...layout.nodes.map(n=>n.x+n.w+(n.x>0&&nodes.get(n.id).count?26:0)))
    return {left,right,w:right-left,h:layout.height-112}
  }
  function fit(initial=false,bounds){
    if(!layout)return
    if(layout.column){
      scale=1;x=15;y=4
      transform()
      return
    }
    const {left,right,w,h}=bounds||treeBounds()
    const minInitial=layout.nodes.some(n=>n.graph) ? .55 : .78
    scale=reader&&initial?Math.max(.87,Math.min(1,(width()-36)/w)):
      Math.max(initial ? minInitial : .01,Math.min(1,(width()-36)/w,(height()-76)/h))
    x=(width()-scale*w)/2-left*scale
    if(initial&&w*scale>width()-36&&template!=='both')
      x=template==='left'?width()-18-right*scale:18-left*scale
    y=Math.max(58,26+(height()-scale*h)/2)-56*scale
    transform(true,!!bounds)
  }
  function zoom(next,cx=width()/2,cy=height()/2){
    const z=Math.max(.01,Math.min(next,3))
    x=cx-(cx-x)*z/scale;y=cy-(cy-y)*z/scale
    scale=z;transform()
  }
  function paint(follow=false){
    study.hide()
    route=MapReading.plan(data.tree,quiz?'branches':prefs.guide,n=>folded.has(n.id),scope,true)
    if(quiz)route.steps.splice(0,route.steps.length,...route.steps.filter(s=>s.branch))
    scope=route.scope
    const list=route.steps
    focus=route.closest(focus)||''
    settings.sync(prefs,focus,route)
    const i=list.findIndex(n=>n.id===focus)
    if(i<0)focus=''
    if(drawnFocus!==(clean&&!column()?focus:'')){
      draw()
      if(follow&&focus)frame(focus)
      return
    }
    scene.dataset.focus=focus
    const path=route.entries.get(focus)?.path||[]
    const location=path.map(id=>nodes.get(id).node.topic)
    const crumbs=$('crumbs')
    crumbs.replaceChildren()
    for(const id of [data.tree.id,...path]){
      const b=document.createElement('button')
      b.textContent=nodes.get(id).node.topic
      b.onclick=()=>{crumbs.hidePopover();jump(id)}
      crumbs.append(b)
    }
    const isolated=!!(clean&&focus&&!column())
    const parent=nodes.get(focus)?.parent
    const showParent=isolated&&!nodes.get(focus)?.node.children.length
    const keep=id=>id===focus||nodes.get(id)?.parent===focus||(showParent&&id===parent)
    scene.classList.toggle('isolated',isolated)
    $('isolate').setAttribute('aria-pressed',String(isolated))
    $('isolate').title=isolated?'退出专注，显示旁支':'专注阅读，只看当前内容'
    $('isolate').disabled=column()||!list.length||!!quiz
    $('find').disabled=!!quiz
    if(outline)$('toOutline').disabled=!!quiz
    $('locationLabel').disabled=!!quiz
    $('readLine').hidden=!focus
    $('readLine').style.width=list.length?((i+1)/list.length*100)+'%':'0'
    $('locationLabel').textContent=location.at(-1)||data.tree.topic
    $('locationLabel').title=[data.tree.topic,...location].join('  ›  ')
    $('practice').disabled=![...route.entries.values()].some(n=>n.branch&&(!scope||n.id===scope||n.path.includes(scope)))
    $('practice').setAttribute('aria-pressed',String(!!quiz))
    $('practice').querySelector('span').textContent=quiz?'退出自测':'自测'
    $('practice').setAttribute('aria-label',quiz?'退出自测':'自测')
    $('practice').title=quiz?'退出自测':'自测，遮住子项后回忆'
    $('answer').hidden=!quiz
    $('answer').textContent=shown?'再想想':'看答案'
    $('readExit').hidden=!focus||!!quiz
    $('readSettings').disabled=!!quiz
    document.body.classList.toggle('testing',!!quiz)
    $('readStep').textContent=focus?(i+1)+' / '+list.length:'聚焦'
    $('readStep').title=focus?list[i].topic:'逐个聚焦分支'
    for(const id of ['readStep','readPrev','readNext'])$(id).disabled=!list.length
    for(const el of world.querySelectorAll('[data-branch],[data-node],[data-picture],[data-card],[data-graph]')){
      const id=el.dataset.node||el.dataset.fold||el.dataset.edge||el.dataset.picture||el.dataset.card||el.dataset.graph
      const outside=isolated&&(!keep(id)||(!!el.dataset.edge&&!keep(nodes.get(id)?.parent)))
      el.classList.toggle('outside',outside)
      const masked=!!(quiz&&!shown&&(route.entries.get(id)?.path.includes(focus)||((el.dataset.picture||el.dataset.card||el.dataset.graph)&&id===focus)))
      el.classList.toggle('masked',masked)
      if(el.tagName==='BUTTON')el.inert=outside||masked||!!(quiz&&el.dataset.fold)
      el.classList.toggle('dim',!isolated&&!!el.dataset.branch&&!route.lit(id,focus))
      if(el.dataset.node){
        if(focus===id)el.setAttribute('aria-current','step')
        else el.removeAttribute('aria-current')
      }
    }
    reader?.measure(layout.nodes,n=>!isolated||keep(n.id))
    if(follow&&focus)frame(focus)
  }
  // 先保证正讲的主题有足够字号，再尽量带上直接子项或父主题。深层分支不参与缩放。
  function frame(id){
    const head=positions.get(id)
    if(!head)return
    const available=Math.max(40,width()-36),high=Math.max(40,height()-76)
    const bounds=list=>{
      const left=Math.min(...list.map(n=>n.x)),right=Math.max(...list.map(n=>n.x+n.w))
      const top=Math.min(...list.map(n=>n.y-n.h/2)),bottom=Math.max(...list.map(n=>n.y+n.h/2))
      return {left,top,w:right-left,h:bottom-top}
    }
    const parent=positions.get(nodes.get(id).parent)
    let group=[head,...head.kids]
    const fits=list=>{
      const box=bounds(list)
      return box.w*.84<=available&&box.h*.84<=high
    }
    // 横向导图的正文不随窗口变窄而重排。聚焦时先容纳这一组的行宽，
    // 子项过多时仍以标题为准，避免为了容纳整列而缩成小字。
    const branch=bounds(group)
    if(!fits(group)&&(column()||branch.h*Math.min(.84,available/branch.w)>high))group=[head]
    if(parent&&(!clean||!head.kids.length||column())&&fits([parent,...group]))group.unshift(parent)
    const box=bounds(group)
    scale=Math.max(.01,Math.min(Math.max(1,scale),available/box.w,high/box.h))
    // 聚焦小图时保持分支位置稳定，避免平移切掉根标题或旁支。
    // 大图、手动放大的图和专注视图仍跟随当前分支。
    if(!column()&&!reader&&!clean&&scale<=1){
      const all=treeBounds()
      if(Math.min(available/all.w,high/all.h)>=.9)return fit(false,all)
    }
    if(column()){
      x=Math.max(12,Math.min(15,width()-16-(head.x+head.w)*scale))
      if((head.x+head.w)*scale+x>width()-12)x=width()/2-(head.x+head.w/2)*scale
      if(box.top*scale+y<58||(box.top+box.h)*scale+y>height()-10)y=62-box.top*scale
    }else{
      x=width()/2-(box.left+box.w/2)*scale
      y=56+high/2-(box.top+box.h/2)*scale
    }
    transform(true,true)
  }
  function reveal(id,openSelf){
    let changed=false
    for(let p=openSelf?id:nodes.get(id)?.parent;p;p=nodes.get(p)?.parent)if(folded.delete(p))changed=true
    if(changed)draw()
  }
  // 自测仅遮挡，保留节点、配图和连线的位置。退出时恢复自测前的视口。
  function finishQuiz(){
    if(!quiz)return
    const before=quiz
    quiz=null;shown=false
    ;({focus,scope,folded,x,y,scale}=before)
    draw()
    if(template!==before.template)fit(true)
    else align(before.point)
  }
  $('isolate').onclick=()=>{
    if(!data||column()||quiz)return
    clean=autoClean=!(clean&&focus)
    if(!focus)return advance(1)
    if(clean)reveal(focus,true)
    paint(true)
    remember()
  }
  $('practice').onclick=()=>{
    if(quiz)return finishQuiz()
    if(!data)return
    const entry=route.entries.get(focus)
    const id=(entry?.branch?focus:entry?.path.at(-1))||scope||[...route.entries.values()].find(n=>n.branch)?.id
    if(!id)return
    quiz={focus,scope,template,point:anchor(),folded:new Set(folded),x,y,scale}
    shown=false
    reveal(id,true)
    select(id,true)
  }
  $('answer').onclick=()=>{shown=!shown;paint()}
  function follow(cue){
    clearTimeout(pickTimer)
    if(document.querySelector('dialog[open]')){queuedCue=cue;return}
    if(quiz)finishQuiz()
    if(!nodes.has(cue.focusId))return
    // 显式授课可以选中任意叶子。普通内容变更仍按原来的锚点阅读。
    clean=autoClean
    if(cue.scopeId!==undefined)scope=cue.scopeId
    else if(scope&&scope!==cue.focusId&&!route.entries.get(cue.focusId)?.path.includes(scope))scope=''
    if(cue.scopeId||route.closest(cue.focusId)!==cue.focusId)prefs.guide='nodes'
    reveal(cue.focusId,true)
    select(cue.focusId,true)
  }
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',()=>{
    if(document.querySelector('dialog[open]'))return
    if(dialog===outline?.dialog)scene.dispatchEvent(new Event('viewchange'))
    if(queuedCue){const cue=queuedCue;queuedCue=null;follow(cue)}
  })
  function select(id,follow=false){
    if(!id)clean=false
    clearTimeout(pickTimer)
    if(scope&&scope!==id&&!route.entries.get(id)?.path.includes(scope))scope=''
    focus=id
    paint(follow||clean)
    remember()
  }
  function advance(delta){
    const target=route?.next(focus,delta)
    shown=false
    if(!target)return
    reveal(target.id,true)
    select(target.id,true)
  }
  function draw(){
    const {tree}=data
    // 专注视图只排直接子项，隐去的后代不占空白。保留原图折叠记录。
    drawnFocus=clean&&!column()?focus:''
    const foldedHere=new Set(folded)
    if(drawnFocus){
      for(const n of nodes.get(focus)?.node.children||[])foldedHere.add(n.id)
    }
    scene.dataset.template=template
    document.body.dataset.paper=paper
    for(const b of templates.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.layout===template||b.dataset.paper===paper))
    const leaf=drawnFocus&&!nodes.get(drawnFocus)?.node.children.length?drawnFocus:undefined
    layout=MapLayout.layout(tree,{leaf,leafParent:leaf?nodes.get(leaf)?.parent:undefined,theme:paper==='white'?3:4,layout:template==='left'?2:template==='both'?1:0,reading:true,numberDepth:prefs.numberDepth,folded:foldedHere,compact:true,viewport:width(),linked:!$('links').hidden,column:column()?width():0},measure)
    scene.classList.toggle('column',!!layout.column)
    const {colors}=layout,[badge,digit]=MapCore.badgeColors(colors.bg)
    for(const [key,value] of Object.entries({'map-bg':colors.bg,'map-ink':colors.ink,'map-root':colors.color,'map-label':colors.root,badge,digit}))
      scene.style.setProperty('--'+key,value)
    study.disconnect()
    world.replaceChildren()
    positions.clear()
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('aria-hidden','true')
    world.append(svg)
    for(const edge of layout.edges){
      const line=document.createElementNS(svg.namespaceURI,'path')
      line.setAttribute('d',edge.d);line.setAttribute('stroke',edge.color)
      line.setAttribute('stroke-width','1.35');line.setAttribute('fill','none')
      line.dataset.edge=edge.id
      line.dataset.branch=tree.children[edge.branch].id
      svg.append(line)
    }
    for(const n of layout.nodes){
      positions.set(n.id,n)
      const {node,count}=nodes.get(n.id)
      const b=document.createElement('button')
      b.textContent=n.rows.join('\n')
      b.dataset.node=n.id
      if(!node.targetId&&!node.chapterId)b.title=onEdit?'双击改字或添加图片，也可直接拖入图片':node.topic
      if(node.targetId||node.chapterId){
        const glyph=document.createElementNS(svg.namespaceURI,'svg')
        glyph.setAttribute('viewBox','0 0 16 16')
        glyph.setAttribute('aria-hidden','true')
        const stroke=document.createElementNS(svg.namespaceURI,'path')
        stroke.setAttribute('d','M3 12.5 12.5 3 M5 3h7.5v7.5')
        glyph.append(stroke)
        b.prepend(glyph)
      }
      if(node.chapterId){
        b.dataset.chapter=node.chapterId
        b.title='打开章节图 · '+node.topic
      }
      if(node.targetId){
        b.dataset.target=node.targetId
        b.setAttribute('aria-label',n.rows.join('')+'，跳到'+nodes.get(node.targetId).node.topic)
      }
      if(onEdit&&(node.targetId||node.chapterId))b.setAttribute('aria-description','右键或按 F2 编辑图片和 HTML')
      if(n.depth)b.dataset.branch=tree.children[n.branch].id
      else b.className='root'
      if(n.number){
        b.dataset.seq=n.number
        b.style.setProperty('--diameter',n.diameter+'px')
        b.style.setProperty('--gap',n.gutter-n.diameter+'px')
        b.style.setProperty('--digit-size',MapCore.badgeSize(n.number,n.depth)+'px')
      }
      Object.assign(b.style,{left:n.x+'px',top:(n.y-n.h/2)+'px',width:n.w+'px',height:n.h+'px',
        paddingLeft:n.pad+'px',fontSize:n.font+'px',lineHeight:n.line+'px',fontWeight:n.bold?700:400})
      if(n.extra)b.style.height=n.h-n.extra+'px'
      world.append(b)
      if(n.thumb)study.thumbnail(node,n,b.dataset.branch)
      if(n.card)study.card(node,n,b.dataset.branch)
      if(n.graph)graphs?.button(node,n,b.dataset.branch)
      if(!n.depth||!node.children.length)continue
      const fold=document.createElement('button')
      const closed=foldedHere.has(n.id)
      fold.dataset.fold=n.id
      fold.dataset.branch=b.dataset.branch
      fold.dataset.count=count
      fold.title=(closed?'展开 '+count+' 个子主题':'折叠子主题')+' · '+node.topic
      fold.setAttribute('aria-expanded',String(!closed))
      fold.setAttribute('aria-label',fold.title)
      fold.style.left=(n.x<0?n.x-12:n.x+n.w+12)+'px';fold.style.top=n.titleY+'px'
      world.append(fold)
    }
    paint()
  }
  // 引用节点跳到另一分支，保留原来的阅读位置。返回时按稳定 ID 找回锚点。
  const trail=[]
  function jump(id){
    if(!nodes.has(id))return
    if(quiz)finishQuiz()
    trail.push({point:anchor(),template,scale,focus,scope,x,y,folded:new Set(folded),guide:prefs.guide,clean})
    if(trail.length>40)trail.shift()
    $('links').hidden=$('returnLink').hidden=false

    for(let p=id;p;p=nodes.get(p).parent){
      folded.delete(p)
    }
    scope=''
    if(id===data.tree.id){
      focus='';clean=false;draw();frame(id);return
    }
    if(!route.steps.some(s=>s.id===id))prefs.guide='nodes'
    focus=id;draw()
    frame(id)
    const dest=[...world.querySelectorAll('[data-node]')].find(el=>el.dataset.node===id)
    dest.classList.add('destination')
    dest.focus({preventScroll:true})
  }
  $('returnLink').onclick=()=>{
    if(quiz)finishQuiz()
    const back=trail.pop()
    if(!back)return goBack?.()
    ;({focus,scope,x,y,folded,scale,clean}=back)
    prefs.guide=back.guide
    $('links').hidden=!goBack&&!trail.length&&![...nodes.values()].some(({node})=>node.targetId||node.chapterId)
    $('returnLink').hidden=!trail.length&&!goBack
    draw()
    if(back.template!==template){fit();paint(true)}
    else align(back.point)
  }
  $('overview').onclick=()=>{
    if(quiz)finishQuiz()
    folded=new Set([...nodes.values()].filter(({node})=>node!==data.tree&&node.expanded===false).map(({node})=>node.id))
    focus='';scope='';clean=false;trail.length=0;$('returnLink').hidden=!goBack
    draw();fit()
  }
  function update(next){
    const first=data?.mapId!==next.mapId
    if(!first&&next.version<=data.version)return
    if(quiz)finishQuiz()
    const point=first?null:anchor()
    const resetMode=first||data.reading!==next.reading
    data=next
    if(first){folded=new Set();focus='';scope='';trail.length=0;$('returnLink').hidden=!goBack}
    if(resetMode){
      scope=''
      prefs=MapReading.options({numberDepth:data.reading==='plain'?0:data.numberDepth,guide:data.guide})
      focus=data.reading==='guided'?data.tree.children[0]?.id||'':''
    }
    const previousIds=new Set(nodes.keys())
    nodes.clear()
    $('links').hidden=!goBack&&!trail.length
    function collect(node,parent){
      if(node.targetId||node.chapterId)$('links').hidden=false
      if((first||!previousIds.has(node.id))&&node!==data.tree&&node.expanded===false)folded.add(node.id)
      const count=node.children.reduce((total,child)=>total+collect(child,node.id),0)
      nodes.set(node.id,{node,count,parent})
      return 1+count
    }
    collect(data.tree)
    graphs?.refresh(first)
    finder.refresh()
    outline?.refresh()
    const saved=first&&restore()
    if(!first&&focus&&!nodes.has(focus))focus=route.entries.get(focus)?.path.slice().reverse().find(id=>nodes.has(id))||''
    for(let p=nodes.get(focus)?.parent;p;p=nodes.get(p)?.parent)if(folded.has(p))focus=p
    for(const id of folded)if(!nodes.get(id)?.count)folded.delete(id)
    document.title=data.tree.topic+' · openmind'
    scene.dataset.mapId=data.mapId
    scene.dataset.version=data.version
    draw()
    if(first&&(!saved||!!saved.column!==column())){fit(true);paint(true)}
    else align(saved?.anchor||point)
    if(editor.open&&draft.mapId===data.mapId&&draft.baseVersion!==data.version){
      $('editError').textContent='导图已更新。草稿已保留，保存前将核对原文字。'
    }
  }
  function edit(id){
    if(!onEdit||editor.open||quiz||$('lightbox').open||$('cardBox').open||!nodes.has(id))return false
    study.hide()
    const {topic}=nodes.get(id).node
    draft={id,topic,mapId:data.mapId,baseVersion:data.version}
    input.value=topic
    $('editError').textContent=''
    editor.showModal()
    input.select()
    return study.reset(nodes.get(id).node,data.usage)
  }
  $('cancelEdit').onclick=()=>editor.close()
  editor.oncancel=e=>{if(input.disabled)e.preventDefault()}
  editor.querySelector('form').onsubmit=async e=>{
    e.preventDefault()
    if(input.disabled||$('saveEdit').disabled)return
    const {id,mapId,topic}=draft
    const text=input.value.trim()
    if(!text){$('editError').textContent='请输入主题文字。';return}
    const image=study.imageChange()
    let html
    try{html=study.htmlChange()}catch(error){$('editError').textContent=error.message;return}
    if(text===topic&&image===undefined&&html===undefined){editor.close();return}
    const current=nodes.get(id)?.node
    if(study.conflict(current)){$('editError').textContent='附件已变更，请先保留草稿，再取消并重新编辑。';return}
    if(data.mapId!==mapId||current?.topic!==topic){
      $('editError').textContent=current&&data.mapId===mapId?'原文已改为「'+current.topic+'」。请复制草稿后重新编辑。':'主题已移除，请复制草稿后取消。'
      return
    }
    input.disabled=$('cancelEdit').disabled=true
    study.busy(true)
    try{
      const result=await onEdit({id,mapId,baseVersion:data.version,topic:text===topic?undefined:text,image,html})
      editor.close()
      if(data.mapId===mapId){update(result);if((image||html)&&positions.has(id))frame(id)}
    }catch(error){$('editError').textContent=error.message}
    finally{input.disabled=$('cancelEdit').disabled=false;study.busy(false)}
  }
  let pickTimer
  world.onclick=e=>{
    const {node,fold,chapter,target}=e.target.dataset
    if(quiz&&node&&!chapter&&!target){
      if(route.steps.some(s=>s.id===node)){shown=false;reveal(node,true);select(node,true)}
      return
    }
    if(chapter)return onChapter?.(node)
    if(target)return jump(target)
    if(fold){
      if(drawnFocus&&fold!==focus){
        reveal(fold,true)
        select(fold,true)
        return
      }
      const point=anchor(fold)
      if(folded.has(fold))folded.delete(fold)
      else {
        folded.add(fold)
        if(route.entries.get(focus)?.path.includes(fold))focus=fold
      }
      draw();align(point)
      if(!e.detail)world.querySelector('[data-fold="'+fold+'"]').focus({preventScroll:true})
    }else if(node){
      if(drawnFocus&&node!==focus){
        if(!e.detail){reveal(node,true);select(node,true);return}
        // 给双击留出时间，避免第一次点击就把标题移到别处。
        const button=e.target
        clearTimeout(pickTimer)
        if(e.detail===1)pickTimer=setTimeout(()=>{
          if(!button.isConnected||editor.open||$('finder').open||!drawnFocus||button.inert)return
          reveal(node,true);select(node,true)
        },260)
      }else select(node)
    }
  }
  world.ondblclick=e=>{if(e.target.dataset.node)edit(e.target.dataset.node)}
  const wheelZoom=MapCore.wheelZoom((factor,x,y)=>zoom(scale*factor,x,y))
  scene.addEventListener('wheel',e=>{
    if(reader&&!e.ctrlKey&&!e.metaKey)return
    e.preventDefault()
    if(layout?.column&&!e.ctrlKey&&!e.metaKey){
      const bottom=height()-scale*(layout.height-56)
      y=Math.min(4,Math.max(Math.min(4,bottom),y-e.deltaY))
      transform()
      return
    }
    wheelZoom(e)
  },{passive:false})
  scene.onpointerdown=e=>{
    if(e.button!==0||e.target.closest('button')||drag||(reader&&(e.pointerType==='touch'||e.target.id==='readingPort')))return
    drag={id:e.pointerId,x:e.clientX-x,y:e.clientY-y}
    scene.setPointerCapture(e.pointerId);scene.classList.add('dragging')
  }
  scene.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    x=e.clientX-drag.x;y=e.clientY-drag.y
    transform(false)
  }
  scene.onlostpointercapture=()=>{drag=null;scene.classList.remove('dragging');remember()}
  $('zoomIn').onclick=()=>zoom(scale*1.2)
  $('zoomOut').onclick=()=>zoom(scale/1.2)
  $('percent').onclick=()=>zoom(1)
  $('fit').onclick=()=>clean&&focus&&!column()?frame(focus):fit()
  $('readPrev').onclick=()=>advance(-1)
  $('readNext').onclick=()=>advance(1)
  $('readStep').onclick=()=>focus?paint(true):advance(1)
  $('readExit').onclick=()=>{select('');fit()}
  window.addEventListener('keydown',e=>{
    if(!data||e.defaultPrevented||e.isComposing||document.querySelector('dialog[open]')||settings.open()||templates.matches(':popover-open')||$('crumbs').matches(':popover-open'))return
    if(outline&&!quiz&&e.altKey&&e.code==='KeyO'){e.preventDefault();outline.open();return}
    if(e.altKey)return
    if(!quiz&&((e.key.toLowerCase()==='k'&&(e.metaKey||e.ctrlKey))||e.key==='/')){
      e.preventDefault()
      finder.open()
      return
    }
    if(e.metaKey||e.ctrlKey)return
    if(e.key==='Escape'&&study.previewing())study.hide()
    else if(e.key==='Escape'&&quiz)finishQuiz()
    else if(e.key==='Escape')select('')
    else if(quiz&&e.key===' '&&!e.target.closest('button'))$('answer').click()
    else if(e.key==='ArrowUp'||e.key==='ArrowDown')advance(e.key==='ArrowUp'?-1:1)
    else if(e.key==='F2'&&e.target.dataset.node)edit(e.target.dataset.node)
    else return
    e.preventDefault()
  })
  let lastW=width(),lastH=height()
  new ResizeObserver(()=>{
    if(data&&(lastW!==width()||lastH!==height())){
      if(focus){if(column()||Math.min(width(),lastW)<500)draw();paint(true)}
      else if(!reader&&!column()&&layout.nodes.some(n=>n.graph)&&
        layout.nodes.every(n=>x+n.x*scale>=0&&x+(n.x+n.w)*scale<=lastW&&
          y+(n.y-n.h/2)*scale>=47&&y+(n.y+n.h/2)*scale<=lastH)){
        // 全图可见时，收窄面板也保留全部子图入口。手动放大的局部视图继续按锚点定位。
        draw();fit(true)
      }else if(reader||column()||Math.min(width(),lastW)<500){
        const before=anchor()
        draw();align(before)
      }else if(lastW&&lastH){x+=(width()-lastW)/2;y+=(height()-lastH)/2;transform()}
      else fit(true)
    }
    lastW=width();lastH=height()
  }).observe(scene)
  return {update,status,follow}
}
