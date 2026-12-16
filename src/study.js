// 关联提示只使用当前页面内的节点坐标。目标不可见时展示它的真实路径，不改动视图。
window.studyTools=function({world,nodes,editor,edit,asset}){
  const $=id=>document.getElementById(id)
  const relation=$('relation'),where=$('where'),box=$('lightbox')
  let highlighted,source
  function hide(){
    relation.setAttribute('hidden','')
    where.hidden=true
    highlighted?.classList.remove('related')
    source?.removeAttribute('aria-describedby')
    source=highlighted=null
  }
  function preview(el){
    hide()
    const id=el?.dataset.target
    if(!id||el.inert||!nodes.has(id))return
    const a=el.getBoundingClientRect(),W=document.body.clientWidth,H=document.body.clientHeight
    const target=world.querySelector('[data-node="'+id+'"]')
    let b=target?.getBoundingClientRect()
    source=el
    if(!target||target.inert||b.top<50||b.bottom>H-58||b.left<3||b.right>W-3){
      const path=[]
      for(let p=nodes.get(id).parent;p;p=nodes.get(p).parent)path.unshift(nodes.get(p).node.topic)
      where.querySelector('small').textContent=path.slice(-2).join('  ›  ')||'根主题'
      where.querySelector('strong').textContent=nodes.get(id).node.topic
      where.hidden=false
      el.setAttribute('aria-describedby','where')
      const x=Math.max(8,Math.min(W-where.offsetWidth-8,a.left+a.width/2-where.offsetWidth/2))
      const up=a.top-where.offsetHeight-32
      const down=a.bottom+28
      const y=down+where.offsetHeight<=H-62&&a.top>H*.54?down:up>=55?up:Math.min(down,H-where.offsetHeight-56)
      Object.assign(where.style,{left:x+'px',top:Math.max(4,y)+'px'})
      b=where.getBoundingClientRect()
    }else{
      target.classList.add('related')
      highlighted=target
    }
    const ax=a.left+a.width/2,ay=a.top+a.height/2,bx=b.left+b.width/2,by=b.top+b.height/2
    const horizontal=(a.right+12<b.left||b.right+12<a.left)&&Math.abs(bx-ax)>Math.abs(by-ay)*.6
    const sx=horizontal?(bx>ax?a.right:a.left):ax
    const sy=horizontal?ay:(by>ay?a.bottom:a.top)
    const ex=horizontal?(bx>ax?b.left:b.right):bx
    const ey=horizontal?by:(by>ay?b.top:b.bottom)
    const mid=horizontal?(sx+ex)/2:(sy+ey)/2
    const bends=horizontal?[mid,sy,mid,ey]:[sx,mid,ex,mid]
    relation.querySelector('path').setAttribute('d','M '+sx+' '+sy+' C '+bends.join(' ')+' '+ex+' '+ey)
    const dot=relation.querySelector('circle')
    dot.setAttribute('cx',ex);dot.setAttribute('cy',ey)
    relation.removeAttribute('hidden')
  }
  for(const event of ['pointerover','focusin'])world.addEventListener(event,e=>{
    if(e.pointerType!=='touch'&&e.target.dataset.target)preview(e.target)
  })
  for(const event of ['pointerout','focusout'])world.addEventListener(event,e=>{if(e.target===source)hide()})
  window.addEventListener('resize',hide)
  const cardBox=$('cardBox'),body=$('cardBody'),field=$('cardSource'),area=$('cardArea')
  const read=(node,key)=>node[key+'Key']?asset(node[key+'Key']):Promise.resolve(node[key]??null)
  const visible=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const el=entry.target
      if(entry.isIntersecting&&el.isConnected){
        visible.unobserve(el)
        el.loadPicture()
      }
    }
  },{root:$('scene'),rootMargin:'90px'})
  function thumbnail(node,n,branch){
    const button=document.createElement('button')
    button.dataset.picture=n.id
    if(n.depth)button.dataset.branch=branch
    button.setAttribute('aria-label','放大配图 · '+node.topic)
    const image=document.createElement('img')
    image.alt=node.topic
    image.draggable=false
    const retry=()=>{button.textContent='重新加载图片'}
    image.onerror=retry
    button.append(image)
    button.loadPicture=async()=>{
      try{
        const value=await read(node,'image')
        if(!button.isConnected)return
        button.replaceChildren(image)
        image.src=value
        await image.decode()
      }catch{retry()}
    }
    button.onclick=async()=>{
      hide()
      if(!image.naturalWidth||!image.isConnected)await button.loadPicture()
      if(!image.naturalWidth||!image.isConnected||box.open||editor.open||cardBox.open)return
      const full=$('fullPicture')
      const ratio=image.naturalWidth/image.naturalHeight
      full.style.width='min(calc(100vw - 24px), calc((100dvh - 112px) * '+ratio+'))'
      full.src=image.src
      full.alt=node.topic
      box.showModal()
    }
    Object.assign(button.style,{left:n.x+(n.w-n.thumb)/2+'px',top:n.y+n.h/2-n.photoH-6-(n.card?36:0)-(n.graph?36:0)+'px',
      width:n.thumb+'px',height:n.photoH+'px'})
    world.append(button)
    visible.observe(button)
  }
  box.onclick=e=>{if(e.target!==$('fullPicture'))box.close()}
  box.onclose=()=>$('fullPicture').removeAttribute('src')
  let serial=0,returnTo
  async function openCard(topic,source,id){
    const run=++serial
    hide()
    returnTo=id
    cardBox.setAttribute('aria-label','查看 HTML · '+topic)
    body.replaceChildren()
    cardBox.showModal()
    try{
      const value=await source
      if(run!==serial||!cardBox.open)return
      const frame=document.createElement('iframe')
      frame.setAttribute('sandbox','')
      frame.title=topic
      frame.referrerPolicy='no-referrer'
      const {srcdoc,height}=nodeHTML(value)
      frame.style.setProperty('--page-height',height+'px')
      frame.srcdoc=srcdoc
      body.replaceChildren(frame)
    }catch(e){
      if(run!==serial)return
      const msg=document.createElement('p')
      msg.textContent=e.message
      body.replaceChildren(msg)
    }
  }
  $('closeCard').onclick=()=>cardBox.close()
  cardBox.onclick=e=>{
    const r=cardBox.getBoundingClientRect()
    if(e.target===cardBox&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))cardBox.close()
  }
  cardBox.onclose=()=>{
    if(cardBox.open)return
    const id=returnTo
    serial++
    body.replaceChildren()
    // 窗口改变大小时，导图可能重建了触发按钮。
    if(id)requestAnimationFrame(()=>{
      if(!cardBox.open&&(document.activeElement===document.body||cardBox.contains(document.activeElement)))
        world.querySelector('[data-card="'+CSS.escape(id)+'"]')?.focus({preventScroll:true})
    })
  }
  function card(node,n,branch){
    const button=document.createElement('button')
    button.dataset.card=n.id
    if(n.depth)button.dataset.branch=branch
    button.textContent='HTML'
    button.dataset.hint='打开本条 HTML · 点空白处或按 Esc 关闭'
    button.setAttribute('aria-label','打开 HTML · '+node.topic)
    Object.assign(button.style,{left:n.x+n.pad+'px',top:n.y+n.h/2-33-(n.graph?36:0)+'px',width:n.card+'px'})
    button.onclick=()=>openCard(node.topic,read(node,'html'),n.id)
    world.append(button)
  }
  const picker=$('pictureFile'),clear=$('clearPicture'),add=$('addPicture'),draft=$('pictureDraft')
  let original,current,initial='',ticket=0,usage,sourceNode
  const bytes=text=>new TextEncoder().encode(text).length
  function cost(){
    const size=bytes(field.value)
    const total=(current?.length||0)+bytes(JSON.stringify(field.value))
    const old=(original?.length||0)+bytes(JSON.stringify(initial))
    const estimate=(usage?.bytes||0)+total-old
    const mib=n=>(Math.max(0,n)/1048576).toFixed(2)
    $('usage').textContent=[current?'配图 '+Math.ceil(current.length/1024)+' KB':'',size?'HTML '+Math.ceil(size/1024)+' KB':'',
      usage?'本会话约 '+mib(estimate)+' / '+(usage.limit/1048576)+' MB':''].filter(Boolean).join(' · ')
    $('clearCard').hidden=!field.value
    $('previewCard').disabled=!field.value.trim()
  }
  function busy(flag){
    for(const b of [picker,clear,add,$('saveEdit'),field,$('showHTML'),$('addCard'),$('clearCard'),$('previewCard'),$('cardFile')])b.disabled=flag
    if(!flag)cost()
  }
  function setImage(src){
    current=src
    draft.hidden=clear.hidden=!src
    add.textContent=src?'更换图片':'添加图片'
    if(src)draft.src=src
    else draft.removeAttribute('src')
    cost()
  }
  function showHTML(visible){
    area.hidden=!visible
    $('showHTML').hidden=visible
  }
  $('showHTML').onclick=()=>{showHTML(true);field.focus()}
  async function reset(node,stats){
    const run=++ticket
    sourceNode=node
    usage=stats
    original=null;initial=field.value=''
    showHTML(false)
    $('htmlPrompt').hidden=$('htmlPromptStatus').hidden=true
    setImage(null)
    picker.value=''
    if(!node){busy(false);return false}
    busy(true)
    try{
      const [image,html]=await Promise.all([read(node,'image'),read(node,'html')])
      if(ticket!==run||!editor.open)return false
      original=image
      initial=field.value=html||''
      showHTML(!!initial)
      setImage(image)
      busy(false)
      return true
    }catch(error){
      if(ticket===run)$('editError').textContent='附件未能载入，请取消后重试。'
      return false
    }
  }
  field.oninput=cost
  $('copyHTMLPrompt').onclick=async()=>{
    const prompt=$('htmlPrompt'),status=$('htmlPromptStatus'),run=ticket
    try{
      await navigator.clipboard.writeText(prompt.value)
      if(run!==ticket)return
      prompt.hidden=true
      status.textContent='已复制。把指令和材料发给 AI，将返回的 HTML 粘贴到上方。'
    }catch{
      if(run!==ticket)return
      prompt.hidden=false
      prompt.select()
      status.textContent='请按 ⌘ C 或 Ctrl C 复制选中的指令。'
    }
    status.hidden=false
  }
  $('previewCard').onclick=()=>openCard($('editTopic').value,field.value)
  $('clearCard').onclick=()=>{field.value='';cost();$('editError').textContent=''}
  $('addCard').onclick=()=>$('cardFile').click()
  $('cardFile').onchange=e=>{load(e.target.files[0]);e.target.value=''}
  async function load(file){
    if(!file||!editor.open||$('editTopic').disabled||$('saveEdit').disabled)return
    const token=++ticket
    let bitmap
    busy(true)
    $('editError').textContent=''
    try{
      if(file.type==='text/html'||/\.html?$/i.test(file.name)){
        if(file.size>32768)throw Error('HTML 最多 32 KB，请精简后再试。')
        const html=await file.text()
        if(token!==ticket)return
        nodeHTML(html)
        field.value=html
        showHTML(true)
        return
      }
      if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('请选择 PNG、JPEG、WebP 或 HTML 文件。')
      if(file.size>16*1024*1024)throw Error('原图超过 16 MB，请先缩小图片。')
      try{bitmap=await createImageBitmap(file)}catch{throw Error('图片无法读取，请换一张。')}
      if(token!==ticket)return
      const canvas=document.createElement('canvas')
      const ctx=canvas.getContext('2d')
      let ratio=Math.min(1,1600/Math.max(bitmap.width,bitmap.height))
      for(let i=0;i<6;i++){
        canvas.width=Math.max(1,Math.round(bitmap.width*ratio))
        canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
        ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
        const data=canvas.toDataURL('image/webp',i===0?.9:.83)
        if(data.startsWith('data:image/')&&data.length<=128*1024){setImage(data);return}
        ratio*=.78
      }
      throw Error('图片压缩后仍然太大，请换一张。')
    }catch(error){
      if(token===ticket)$('editError').textContent=error.message
    }finally{
      bitmap?.close()
      if(token===ticket)busy(false)
    }
  }
  add.onclick=()=>picker.click()
  clear.onclick=()=>{setImage(null);$('editError').textContent=''}
  picker.onchange=()=>{load(picker.files[0]);picker.value=''}
  editor.addEventListener('close',()=>reset(null))
  const keyFor=el=>el?.dataset.node||el?.dataset.picture||el?.dataset.card
  async function dropZone(e){
    if(!edit||!e.dataTransfer.types.includes('Files'))return
    e.preventDefault()
    if(box.open||cardBox.open)return
    const key=keyFor(e.target.closest('[data-node],[data-picture],[data-card]'))
    if(!editor.open&&!nodes.has(key))return
    e.dataTransfer.dropEffect='copy'
    if(e.type!=='drop')return
    const file=e.dataTransfer.files[0]
    if(!editor.open&&!await edit(key))return
    load(file)
  }
  document.addEventListener('dragover',dropZone)
  document.addEventListener('drop',dropZone)
  document.addEventListener('paste',async e=>{
    const image=[...e.clipboardData.files].find(file=>file.type.startsWith('image/'))
    if(!edit||!image||box.open||cardBox.open||e.target===field||$('outlineEditor')?.open)return
    const id=keyFor(document.activeElement)||$('scene').dataset.focus
    if(!editor.open&&!nodes.has(id))return
    e.preventDefault()
    if(!editor.open&&!await edit(id))return
    load(image)
  })
  world.addEventListener('contextmenu',e=>{
    const id=keyFor(e.target)
    if(!id||!edit)return
    e.preventDefault()
    edit(id)
  })
  const imageChange=()=>current===original?undefined:current
  function htmlChange(){
    if(field.value===initial)return undefined
    if(!field.value.trim())return null
    nodeHTML(field.value)
    return field.value
  }
  function conflict(node){
    const changed=key=>node?.[key+'Key']!==sourceNode?.[key+'Key']||node?.[key]!==sourceNode?.[key]
    return (imageChange()!==undefined&&changed('image'))||(field.value!==initial&&changed('html'))
  }
  return {hide,previewing:()=>!!source,thumbnail,card,reset,busy,disconnect:()=>visible.disconnect(),
    imageChange,htmlChange,conflict}
}
