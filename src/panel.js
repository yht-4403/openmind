// 图地址中的片段只在浏览器本地读取，不作为路径或查询参数传输。
;(()=>{
  // 可用一次性 /outline 入口恢复正在看的大纲，打开后仍用原图的标准地址。
  let startInOutline=/^#[a-f0-9]{64}\/outline$/.test(location.hash)
  const token=location.hash.slice(1,startInOutline?65:undefined),routePath=location.pathname
  if(startInOutline)history.replaceState(history.state,'',routePath+'#'+token)
  const isChapter=history.state?.chapter===true
  // 同一内容只并发读取一次。限制缓存大小，读完长章节后允许回收旧图。
  const cache=new Map(),pendingAssets=new Map()
  let cachedBytes=0
  function asset(key){
    if(cache.has(key)){
      const text=cache.get(key)
      cache.delete(key);cache.set(key,text)
      return Promise.resolve(text)
    }
    if(!pendingAssets.has(key)){
      const load=request('asset',{key}).then(({value})=>{
        cache.set(key,value)
        cachedBytes+=value.length
        while(cachedBytes>8*1024*1024){
          const oldest=cache.keys().next().value
          cachedBytes-=cache.get(oldest).length
          cache.delete(oldest)
        }
        return value
      }).finally(()=>pendingAssets.delete(key))
      pendingAssets.set(key,load)
    }
    return pendingAssets.get(key)
  }
  const diagramPage=!!document.getElementById('canvas')
  const view=diagramPage?window.createDiagramView({onEdit:edit,onProgress:remember,onSwitch:chapter}):window.createMindmapView({asset,storageKey:'jc-panel:'+location.pathname,onEdit:edit,
    onProgress:remember,onChapter:chapter,goBack:isChapter?()=>history.back():undefined})
  if(isChapter){
    const overview=document.getElementById('overview')
    overview.setAttribute('aria-label','本章目录')
    overview.title='本章目录'
  }
  let pending,timer,writing=false,navigating=false
  function remember(state){
    pending={...state,version:Number(scene.dataset.version)}
    clearTimeout(timer)
    timer=setTimeout(flush,180)
  }
  async function flush(leaving=false){
    if(!pending||writing&&!leaving)return
    const data=pending
    pending=null
    writing=true
    try{
      await request('progress',data)
    }catch(e){
      if(e.code!=='CONFLICT')view.status('阅读位置未保存，导图内容不受影响。')
    }finally{
      writing=false
      if(pending)timer=setTimeout(flush,180)
    }
  }
  addEventListener('pagehide',()=>flush(true))
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush(true)})
  addEventListener('popstate',()=>location.reload())
  async function chapter(id){
    if(navigating)return
    navigating=true
    try{
      const next=await request('chapter',{id})
      await flush(true)
      if(diagramPage)return location.replace(next.url)
      history.pushState({chapter:true},'',next.url)
      location.reload()
    }catch(e){view.status(e.message);navigating=false}
  }
  const cueKey='jc-cue:'+routePath
  let version=0,seen=''
  try{seen=sessionStorage.getItem(cueKey)||''}catch{}
  window.addEventListener('hashchange',()=>location.reload())

  async function request(route,change){
    const headers={Authorization:'Bearer '+token}
    if(change)headers['Content-Type']='application/json'
    const response=await fetch(routePath+'/'+route,{
      headers,method:change?'POST':'GET',body:change?JSON.stringify(change):undefined,
      keepalive:route==='progress',cache:'no-store',credentials:'omit',mode:'same-origin',redirect:'error',
      signal:AbortSignal.timeout(change?8000:30000)
    })
    if(response.status===204)return null
    if(response.status===403||response.status===404)
      throw Object.assign(Error('面板地址已失效，请从当前对话重新打开 openmind。'),{expired:true})
    const data=await response.json()
    if(!response.ok)throw Object.assign(Error(data.error),{code:data.code})
    return data
  }
  // 绘制后核对实际进入视口的节点。回执失败不影响编辑、重试或后续更新。
  const scene=document.getElementById('scene')
  const outline=document.getElementById('outlineEditor')
  function report(){
    if(!version)return
    const {clientWidth:width,clientHeight:height}=diagramPage?document.body:scene
    const nodes=[...scene.querySelectorAll('[data-node]')].filter(el=>{
      const box=el.getBoundingClientRect()
      return !el.classList.contains('outside')&&box.right>0&&box.bottom>47&&box.left<width&&box.top<height-56
    }).length
    const {focus,template}=scene.dataset
    const box=scene.querySelector('[aria-current=step]')?.getBoundingClientRect()
    const inView=!!box&&box.left>=0&&box.right<=width&&box.top>=49&&box.bottom<=height-54
    request('display',{version:Number(scene.dataset.version),visible:!document.hidden,ui:diagramPage?'diagram':'shared-editor',view:outline?.open?'outline':'map',
      nodes:outline?.open?0:nodes,width,height,focus,template,inView:!outline?.open&&inView,seen}).catch(()=>{})
  }
  const painted=()=>requestAnimationFrame(()=>requestAnimationFrame(report))
  scene.addEventListener('transitionend',e=>{if(e.propertyName==='transform')painted()})
  scene.addEventListener('viewchange',painted)
  if(outline)new MutationObserver(painted).observe(outline,{attributes:true,attributeFilter:['open']})
  let resized
  new ResizeObserver(()=>{
    clearTimeout(resized)
    if(version)resized=setTimeout(painted,150)
  }).observe(scene)
  document.addEventListener('visibilitychange',()=>document.hidden?report():painted())
  async function edit(change){
    try{
      const next=await request('edit',change)
      version=Math.max(version,next.version)
      painted()
      return next
    }catch(e){
      if(e.name==='TypeError'||e.name==='TimeoutError')throw Error('无法确认修改已保存，请恢复连接后核对当前主题。')
      throw e
    }
  }
  async function watch(){
    let delay=500
    while(true){
      try{
        const next=await request('state?after='+version+(seen?'&seen='+seen:''))
        if(delay>500)view.status('')
        delay=500
        if(!next||next.version<version)continue
        if(next.version>version)view.update(next)
        version=next.version
        if(next.cue&&next.cue.serial!==seen){
          view.follow(next.cue)
          seen=next.cue.serial
          try{sessionStorage.setItem(cueKey,seen)}catch{}
        }
        if(startInOutline&&outline){
          startInOutline=false
          document.getElementById('toOutline').click()
        }
        painted()
      }catch(e){
        if(e.expired)return view.status(e.message)
        view.status('本地连接已断开，正在重试。')
        await new Promise(resolve=>setTimeout(resolve,delay))
        delay=Math.min(delay*2,10000)
      }
    }
  }
  if(/^[a-f0-9]{64}$/.test(token))watch()
  else view.status('缺少访问凭证，请从当前对话重新打开 openmind。')
})()
