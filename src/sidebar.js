'use strict'
function mountLibrary(){
  mountScroll(document.querySelector('.railScroll'))
  mountScroll($('results'))
  const N=Notes,F=Folder
  let root=null,basePath='',index=null,mode='drafts',epoch=0,refreshTimer,limit=60
  let busy=false,reading=false,selected='',linkedOnly=false
  const rail=$('rail'),list=$('railList'),info=elInfo(),search=$('findMap')
  function elInfo(){const n=document.createElement('div');n.id='railInfo';return n}
  let preferred=271
  try{preferred=Number(localStorage.getItem('jc-rail-size'))||271}catch{}
  function setWidth(size){
    const unit=parseFloat(getComputedStyle(document.documentElement).fontSize)
    const width=Math.min(Math.max(16,size/unit),29.3,Math.max(16,(innerWidth-430)/unit))
    document.documentElement.style.setProperty('--rail-width',width+'rem')
  }
  const resize=document.createElement('div');resize.className='resizeRail'
  resize.title='拖动调整宽度，双击恢复默认'
  rail.append(resize)
  setWidth(preferred)
  window.addEventListener('resize',()=>setWidth(preferred))
  resize.onpointerdown=e=>{
    resize.setPointerCapture(e.pointerId);resize.classList.add('dragging')
    e.preventDefault()
  }
  resize.onpointermove=e=>{
    if(resize.hasPointerCapture(e.pointerId))setWidth(e.clientX)
  }
  function persistWidth(){
    preferred=rail.offsetWidth
    try{localStorage.setItem('jc-rail-size',String(preferred))}catch{}
  }
  resize.onlostpointercapture=()=>{resize.classList.remove('dragging');persistWidth()}
  resize.ondblclick=()=>{setWidth(271);persistWidth()}
  const small=matchMedia('(max-width:740px)')
  const el=(cls,text,tag='div')=>{
    const n=document.createElement(tag)
    n.className=cls
    if(text!==undefined)n.textContent=text
    return n
  }
  function fail(e){
    if(e.name==='AbortError')return
    const msg=e.name==='NotAllowedError'?'目录未授权，请重新连接。':e.name==='NotFoundError'?'文件位置已变化，请刷新目录。':e.message
    if(modal.open){
      const box=$('content')
      box.querySelector('.problem')?.remove()
      const warning=el('problem',msg);warning.setAttribute('role','alert');box.prepend(warning)
    }else notify(msg)
  }
  function safe(fn){return async(...args)=>{try{await fn(...args)}catch(e){fail(e)}}}
  function show(value){
    if(!value)stopSearch()
    rail.hidden=!value
    $('shade').hidden=!value||!small.matches
    $('railToggle').setAttribute('aria-expanded',value)
    if(value)draw()
    if(!small.matches&&!seed)try{localStorage.setItem('jc-rail',value?'1':'0')}catch{}
  }
  function tab(next){
    stopSearch();mode=next;limit=60;search.value='';rail.querySelector('.railScroll').scrollTop=0
    show(true)
  }
  function pick(){if(small.matches)show(false)}
  function matchMap(doc=current()){
    const ref=doc.binding
    return ref&&index?.notes.get(ref.path)?.maps.find(m=>m.base===ref.base&&m.data.pngSha256===ref.hash)
  }
  function newerMap(doc=current()){
    const binding=doc.binding
    return binding&&index?.notes.get(binding.path)?.maps.find(m=>m.base===binding.base&&m.data.pngSha256!==binding.hash)
  }
  function same(m,doc=current()){
    return JSON.stringify(N.source(m.data.map))===JSON.stringify(N.source(doc))
  }
  function header(){
    const m=matchMap(),d=current()
    const label=m?same(m)?'已关联':'更新配图':newerMap(d)?'配图已变更':d.binding?'查看归属':'关联笔记'
    $('linkNote').querySelector('span').textContent=label
    $('linkNote').title=d.binding?d.binding.path:'将当前导图存入笔记旁的 assets'
    $('linkNote').classList.toggle('linked',!!m)
    $('linkNote').classList.toggle('pending',!!m&&!same(m))
  }
  function row(label,detail,image,fn,highlight=false){
    const b=action('',safe(fn),image)
    const copy=el('entryText')
    copy.append(el('entryTitle',label,'span'))
    if(detail)copy.append(el('entryDetail',detail,'span'))
    b.className='entry'
    b.title=[label,detail].filter(Boolean).join(' · ')
    b.append(copy)
    if(highlight)b.classList.add('current')
    return b
  }
  const nameOf=doc=>doc.text.split('\n')[0].replace(/^#\s+/,'')
  const groups={drafts:$('draftTab'),recent:$('recentTab'),stars:$('starTab'),notes:$('notesTab')}
  const opened=new Set(), noteFold=new Set()
  let scope='全部',searching=false
  function openDoc(doc){
    const i=store.docs.indexOf(doc)
    if(i<0)return
    stopSearch()
    store.active=i;load(view);pick();draw()
  }
  function removeDoc(doc){
    if(!store.docs.includes(doc))return
    const active=current()
    store.bin??=[]
    store.bin.unshift(doc)
    store.docs.splice(store.docs.indexOf(doc),1)
    if(!store.docs.length)store.docs.push({text:'# 未命名导图',theme:4,layout:0})
    store.active=Math.max(0,store.docs.indexOf(active))
    load(view);draw()
    notify('已移到本机回收站。知识库文件不受影响。')
  }
  async function recycleMap(m,restore,removeImage=false){
    if(busy)return
    busy=true
    const folder=root
    modal.oncancel=e=>e.preventDefault()
    $('dismiss').disabled=true
    const buttons=[...$('content').querySelectorAll('button')]
    buttons.forEach(b=>b.disabled=true)
    try{
      await F.permission(folder)
      await F.recycle(m,restore,removeImage)
      modal.close()
      if(folder===root){
        if(!restore){
          for(const d of [...store.docs,...(store.bin||[])]){
            if(d.binding?.base===m.base&&d.binding.path===m.path)delete d.binding
          }
          save()
        }
        await refresh()
      }
      notify(restore?'配图已恢复。':'配图已移到回收站，原笔记未改动。')
    }finally{
      buttons.forEach(b=>b.disabled=false)
      busy=false;modal.oncancel=null;$('dismiss').disabled=false
    }
  }
  async function deleteMap(n,m){
    if(busy)return
    stopSearch()
    const used=N.embedded(await F.read(n.handle),m.base)
    const box=dialog('删除配图')
    box.append(el('mapName',nameOf(m.data.map)),el('where',n.path))
    const check=document.createElement('input')
    check.type='checkbox'
    if(used)box.append(el('muted','正文已引用这张图片。保留 PNG，只将可编辑图源移到回收站。'))
    else{
      const label=el('trashOption','','label')
      label.append(check,'同时移走 PNG 图片')
      box.append(label,el('muted','默认保留 PNG。若其他笔记也在使用这张图，请保留图片。'))
    }
    box.append(el('muted','原笔记和本机草稿会保留。可在当前知识库的回收站恢复。'))
    const foot=el('foot'),cancel=action('取消',()=>modal.close())
    const confirm=action('移到回收站',safe(()=>recycleMap(m,false,check.checked)),'trash')
    confirm.className='removeMapConfirm'
    foot.append(cancel,confirm);box.append(foot);cancel.focus()
  }
  function deleteButton(n,m,side){
    const b=action('',safe(()=>deleteMap(n,m)),'trash')
    b.className=side?'docOpts removeMap':'removeMap'
    b.title='删除配图'
    b.setAttribute('aria-label','删除配图 · '+nameOf(m.data.map))
    return b
  }
  function restoreBin(){
    const box=dialog('回收站')
    const trashed=index?.trash||[]
    if(!store.bin?.length&&!trashed.length)box.append(el('muted',index?'回收站为空。':'回收站为空。连接知识库后可查看已删除的配图。'))
    if(trashed.length)box.append(el('muted','知识库配图 · '+root.name))
    for(const m of trashed){
      const line=el('mapRecord')
      const label=el('openMap',nameOf(m.data.map))
      label.append(el('where',m.path))
      line.append(label,action('恢复配图',safe(()=>recycleMap(m,true)),'restore'))
      box.append(line)
    }
    if(store.bin?.length)box.append(el('muted','本机草稿'))
    for(const doc of store.bin||[]){
      const line=el('mapRecord')
      line.append(el('openMap',nameOf(doc)),action('恢复',()=>{
        store.bin.splice(store.bin.indexOf(doc),1)
        store.docs.unshift(doc);store.active=0;modal.close();tab('drafts');load(view)
      },'restore'),action('彻底删除',()=>{
        if(confirm('永久删除这份本机草稿？此操作无法撤销。')){
          store.bin.splice(store.bin.indexOf(doc),1);save();line.remove()
        }
      },'trash'))
      box.append(line)
    }
  }
  function rename(doc){
    const box=dialog('重命名'),input=document.createElement('input')
    input.value=nameOf(doc);input.maxLength=240;input.setAttribute('aria-label','文档名称')
    const submit=action('确定',()=>{
      if(!input.value.trim())return
      const t=O.parse(doc.text);t.topic=input.value.trim()
      doc.text=O.stringify(t);doc.edited=Date.now()
      modal.close()
      if(doc===current())load(view)
      else save()
      draw()
    })
    submit.className='primary'
    input.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter')submit.click()}
    box.append(input,submit);input.focus();input.select()
  }
  function draftRow(doc,detailed=false){
    const wrap=el('docRow'),label=nameOf(doc)
    const item=row(label,detailed?doc.binding?.path||'本机导图':'',doc.binding?'link':'file',()=>openDoc(doc),doc===current())
    item.title=doc.binding?.path||label
    const opts=action('',()=>openMenu(opts,[
      ['重命名',()=>rename(doc),'edit'],
      ['创建副本',()=>{const t=O.parse(doc.text);t.topic=t.topic.slice(0,235)+' 副本'
        store.docs.unshift({...N.source(doc),text:O.stringify(t),edited:Date.now()})
        tab('drafts');openDoc(store.docs[0])},'copy'],
      [doc.star?'从快速访问移除':'添加到快速访问',()=>{doc.star=!doc.star;save();draw()},'bolt'],
      ['关联笔记',()=>{openDoc(doc);$('linkNote').click()},'link'],
      ['移到回收站',()=>removeDoc(doc),'trash']
    ]),'more')
    opts.className='docOpts';opts.setAttribute('aria-label','文档操作 · '+label)
    item.oncontextmenu=e=>{e.preventDefault();opts.click()}
    wrap.append(item,opts)
    return wrap
  }
  function noteRow(n,target,detailed=false){
    const wrap=el('docRow noteRow')
    const b=row(n.name.replace(/\.md$/i,''),detailed?(n.path.slice(0,-n.name.length-1)||root.name):'','file',()=>openNote(n),n.path===selected)
    b.title=n.path
    if(n.maps.length){
      const arrow=action('',()=>{
        if(noteFold.has(n.path))noteFold.delete(n.path);else noteFold.add(n.path)
        draw()
      },'arrow')
      arrow.className='treeArrow'
      arrow.setAttribute('aria-label','展开或收起配图')
      arrow.setAttribute('aria-expanded',!noteFold.has(n.path))
      b.append(el('badge',n.maps.length+' 图','span'))
      wrap.append(arrow)
    }
    const copy=action('',()=>copyPath(n),'copy')
    copy.className='docOpts copyPath'
    copy.title='复制本机路径'
    copy.setAttribute('aria-label','复制本机路径 · '+n.name)
    wrap.append(b,copy);target.append(wrap)
    if(!noteFold.has(n.path))for(const m of n.maps){
      const item=row(nameOf(m.data.map),'','map',()=>{stopSearch();openMap(m)},matchMap()===m)
      item.classList.add('childMap')
      item.title=m.base+'.png'
      const group=el('docRow mapRow')
      group.append(item,deleteButton(n,m,true))
      item.oncontextmenu=e=>{
        e.preventDefault()
        openMenu(item,[['打开配图',()=>{stopSearch();openMap(m)},'map'],['删除配图',safe(()=>deleteMap(n,m)),'trash']])
      }
      target.append(group)
    }
  }
  function treeRows(notes,target,base=''){
    const dirs=new Map(),files=[]
    for(const note of notes){
      const next=note.path.slice(base.length).split('/')
      if(next.length===1)files.push(note)
      else{
        const name=next[0]
        if(!dirs.has(name))dirs.set(name,[])
        dirs.get(name).push(note)
      }
    }
    for(const [name,items] of [...dirs].sort(([a],[b])=>a.localeCompare(b,'zh-Hans-CN'))){
      const path=base+name+'/'
      const folder=row(name,'','folder',()=>{
        if(opened.has(path))opened.delete(path);else opened.add(path)
        draw()
      })
      folder.classList.add('folderRow')
      folder.prepend(icon('arrow'))
      folder.setAttribute('aria-expanded',opened.has(path))
      const count=items.reduce((acc,n)=>acc+n.maps.length,0)
      if(count)folder.append(el('badge',count+' 图','span'))
      target.append(folder)
      if(opened.has(path)){
        const group=el('nested')
        treeRows(items,group,path);target.append(group)
      }
    }
    for(const n of files.slice(0,limit))noteRow(n,target)
    if(files.length>limit)target.append(action('显示更多',()=>{limit+=60;draw()}))
  }
  function searchRows(){
    const result=$('results'),q=search.value.trim().normalize().toLowerCase()
    result.replaceChildren()
    const has=s=>s.normalize().toLowerCase().includes(q)
    if(scope!=='知识库'){
      const found=store.docs.filter(d=>has(d.text)||has(d.binding?.path||''))
      if(found.length)result.append(el('railCaption','本机导图'))
      for(const d of found.slice(0,limit))result.append(draftRow(d,true))
      if(found.length>limit)result.append(action('显示更多',()=>{limit+=60;searchRows()}))
    }
    if(scope!=='本机'&&index){
      const found=[...index.notes.values()].filter(n=>has(n.path)||n.maps.some(m=>has(m.data.map.text)))
      found.sort((a,b)=>b.maps.length-a.maps.length||a.path.localeCompare(b.path,'zh-Hans-CN'))
      if(found.length)result.append(el('railCaption','知识库 · '+found.length))
      for(const n of found.slice(0,limit))noteRow(n,result,true)
      if(found.length>limit)result.append(action('显示更多',()=>{limit+=60;searchRows()}))
    }
    if(!result.childElementCount)result.append(el('empty','没有匹配的文档'))
  }
  function startSearch(){
    show(true)
    searching=true
    rail.classList.add('searching')
    $('searchPane').hidden=false
    $('shade').hidden=false
    $('results').parentElement.scrollTop=0
    searchRows()
    search.focus();search.select()
  }
  function stopSearch(){
    searching=false;search.value='';limit=60;scope='全部';$('shade').hidden=!small.matches||rail.hidden
    $('searchPane').hidden=true;rail.classList.remove('searching')
  }
  function draw(){
    header()
    if(rail.hidden)return
    for(const [key,b] of Object.entries(groups)){
      b.setAttribute('aria-expanded',key===mode)
      b.setAttribute('aria-pressed',key===mode)
    }
    const notes=mode==='notes',target=$('vaultList')
    $('vaultLabel').textContent=root?.name||'连接知识库'
    $('refreshVault').hidden=!root
    $('pickRoot').lastChild.textContent=root?'知识库设置':'连接文件夹'
    list.replaceChildren();target.replaceChildren()
    if(searching)searchRows()
    if(!notes){
      if(mode==='closed')return
      const parent=mode==='drafts'?$('draftTab').parentElement:groups[mode]
      parent.after(list)
      const docs=store.docs.slice()
      if(mode==='recent')docs.sort((a,b)=>(b.edited||0)-(a.edited||0))
      for(const doc of docs){
        if(mode==='stars'&&!doc.star)continue
        list.append(draftRow(doc))
      }
      if(!list.childElementCount)list.append(el('empty','在文档菜单中添加快速访问。'))
      return
    }
    if(reading){target.append(el('empty','正在读取文件名…'));return}
    if(!index){
      target.append(el('empty',root?'重新授权后可读取笔记和导图。':'选择存放 Markdown 笔记的文件夹。配图和源文件保存在同级 assets。'))
      const b=action(root?'重新连接':'选择文件夹',root?resume:connect,'folder')
      b.className='primary start';target.append(b)
      if(!window.showDirectoryPicker)target.append(el('empty','此窗口不支持目录读写，请用桌面版 Chrome 或 Edge 打开。'))
      return
    }
    const filter=action(linkedOnly?'仅已配图 ✓':'只看已配图',()=>{linkedOnly=!linkedOnly;draw()})
    filter.className='filter';filter.setAttribute('aria-pressed',linkedOnly);target.append(filter)
    const notesList=[...index.notes.values()].filter(n=>!linkedOnly||n.maps.length)
    notesList.sort((a,b)=>Number(!!b.maps.length)-Number(!!a.maps.length)||b.name.localeCompare(a.name,'zh-Hans-CN'))
    if(linkedOnly){
      for(const n of notesList)noteRow(n,target,true)
    }else treeRows(notesList,target)
    if(!notesList.length)target.append(el('empty','没有匹配的笔记'))
    for(const m of index.orphans)target.append(row(nameOf(m.data.map),'原笔记已移动，打开后可重新关联','map',()=>openMap(m)))
    info.textContent=index.notes.size+' 篇笔记 · '+[...index.notes.values()].reduce((a,n)=>a+n.maps.length,0)+' 张枝图'+(index.skipped?' · '+index.skipped+' 项跳过':'')
    target.append(info)
  }
  async function refresh(){
    if(!root)return
    const seq=++epoch
    reading=true;draw()
    try{
      const next=await F.scan(root)
      if(seq===epoch){
        index=next
        for(const n of index.notes.values())if(n.maps.length){
          const parts=n.path.split('/');parts.pop()
          while(parts.length){opened.add(parts.join('/')+'/');parts.pop()}
        }
      }
    }finally{if(seq===epoch){reading=false;draw()}}
  }
  async function attach(handle){
    if(!root||!await root.isSameEntry(handle))basePath=''
    epoch++;opened.clear();noteFold.clear();root=handle;selected='';index=null;linkedOnly=false;tab('notes')
    try{await F.remember({dir:handle,basePath})}catch{notify('本次可使用，关闭后需要重新选择文件夹。')}
    await refresh()
  }
  const connect=safe(async()=>{
    if(!window.showDirectoryPicker){tab('notes');notify('请使用支持本地文件夹的桌面浏览器。');return}
    const handle=await window.showDirectoryPicker({id:'jc-notes',mode:'read'})
    await attach(handle)
  })
  const resume=safe(async()=>{
    if(!root)return
    if(await root.requestPermission({mode:'read'})==='granted')await refresh()
    else notify('未连接。你仍然可以使用本机导图。')
  })
  async function detach(){
    epoch++;root=null;basePath='';index=null;reading=false;selected=''
    tab('drafts')
    await F.remember(null)
  }
  function openMap(m){
    O.parse(m.data.map.text)
    const i=store.docs.findIndex(doc=>doc.binding?.path===m.path&&doc.binding?.base===m.base&&same(m,doc))
    if(i===-1){
      store.docs.unshift({...N.source(m.data.map),binding:{path:m.path,base:m.base,hash:m.data.pngSha256}})
      store.active=0
    }else{
      store.active=i
      current().binding.hash=m.data.pngSha256
    }
    selected=m.path
    load('map');pick();draw()
  }
  async function writeMap(note,old,button,after){
    if(busy)return
    busy=true
    const doc=current()
    button.disabled=true
    modal.oncancel=e=>e.preventDefault()
    $('dismiss').disabled=true
    try{
      await F.permission(root)
      const image=await exportFile('png')
      const saved=await F.save(note,doc,image,old)
      doc.binding={path:note.path,base:saved.base,hash:saved.data.pngSha256}
      if(old)note.maps.splice(note.maps.indexOf(old),1,saved)
      else note.maps.push(saved)
      save();draw()
      modal.close()
      if(after)await placement(note,saved)
      else notify(old?'配图和源文件已更新':'已存入 assets，笔记正文未改动。')
    }finally{
      button.disabled=false;busy=false;modal.oncancel=null;$('dismiss').disabled=false
    }
  }
  async function placement(note,map){
    const original=await F.read(note.handle)
    const title=nameOf(map.data.map)
    if(N.embedded(original,map.base)){notify('笔记已引用这张图，不会重复插入。');return}
    const box=dialog('插入图片')
    box.append(el('where',note.path))
    const slots=el('slots'),preview=el('reference',N.ref(title,map.base),'code')
    const submit=action('确认插入',safe(async()=>{
      submit.disabled=true
      try{
        await F.permission(root)
        const written=await F.insert(note,original,title,map.base,position)
        modal.close();notify(written?'已插入图片。':'笔记已引用这张图。')
      }finally{submit.disabled=false}
    }))
    submit.className='primary';submit.id='insertImage'
    let position=-1
    function slot(text,end,cls){
      const b=action(text,()=>{
        slots.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
        b.setAttribute('aria-pressed','true');position=end
      })
      b.className=cls;b.setAttribute('aria-pressed',end===-1);slots.append(b)
    }
    slot('文末',-1,'point')
    for(const part of N.blocks(original))
      slot('第 '+part.line+' 行后 · '+part.label,part.end,part.level?'point heading':'point')
    const footer=el('foot')
    footer.append(action('复制引用',()=>{modal.close();copyText(preview.textContent)},'copy'),submit)
    box.append(el('muted','选择标题或段落，图片将放在它的下方。'),slots,preview,footer)
  }
  function configurePath(note){
    if(modal.open)modal.close()
    const box=dialog('设置本机路径')
    const field=document.createElement('input')
    field.placeholder='粘贴「'+root.name+'」文件夹的完整路径'
    field.value=basePath
    field.setAttribute('aria-label','本机知识库路径')
    field.autocomplete='off'
    const prompt=el('muted','浏览器只提供相对路径。请从文件管理器复制「'+root.name+'」的路径，粘贴一次即可。')
    const error=el('problem');error.hidden=true
    const footer=el('foot')
    const savePath=action(note?'保存并复制路径':'保存',()=>{
      try{
        basePath=N.localPath(root.name,field.value)
        const text=note?N.localPath(root.name,basePath,note.path):''
        modal.close()
        if(note)copyText(text,'本机路径')
        F.remember({dir:root,basePath}).catch(()=>notify('路径仅本次有效。'))
      }catch(e){error.textContent=e.message;error.hidden=false}
    })
    savePath.className='primary'
    if(note)footer.append(action('只复制相对路径',()=>{modal.close();copyText(note.path,'相对路径')}))
    footer.append(savePath)
    box.append(prompt,field,error,footer)
    field.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter')savePath.click()}
    field.focus();field.select()
  }
  function copyPath(n){
    if(!basePath)return configurePath(n)
    return copyText(N.localPath(root.name,basePath,n.path),'本机路径')
  }
  function openNote(n){
    stopSearch()
    selected=n.path;draw()
    const box=dialog(n.name.replace(/\.md$/i,''))
    const old=n.maps.find(m=>m===matchMap())
    const location=el('where',basePath?N.localPath(root.name,basePath,n.path):n.path)
    const copy=action('复制本机路径',()=>copyPath(n),'copy')
    copy.id='copyNote';copy.className='primary'
    const actions=el('linkActions')
    actions.append(copy)
    const newer=n.maps.find(m=>m===newerMap())
    if(newer){
      actions.append(action('打开磁盘新版',safe(()=>{modal.close();openMap(newer)}),'refresh'))
    }else if(!old||!same(old)){
      const attach=action(old?'更新图片':'插入当前导图',safe(()=>writeMap(n,old,attach,!old)))
      attach.id='attachCurrent';actions.append(attach)
    }
    box.append(location,actions)
    if(newer)box.append(el('muted','磁盘上的配图有更新。打开新版后，本机草稿仍然保留。'))
    for(const m of n.maps){
      const line=el('mapRecord')
      const open=action(nameOf(m.data.map),safe(()=>{modal.close();openMap(m)}),'map')
      open.className='openMap'
      line.append(open)
      const insert=action('插入图片',safe(async()=>{modal.close();await placement(n,m)}))
      insert.className='insertExisting'
      line.append(insert,deleteButton(n,m,false));box.append(line)
    }
  }
  const folders=()=>[['设置本机路径',()=>configurePath(),'copy'],['切换文件夹',connect,'folder'],['刷新目录',safe(refresh),'refresh'],['断开连接',safe(detach),'close']]
  function templates(){
    const box=dialog('从模板创建')
    for(const [name,desc,text] of [
      ['旅行摄影','按准备、拍摄、整理分阶段',demo],
      ['产品定价','比较两种收费方式',`# 买断制应用的定价
## 改成按月付费
- 一部分顾客不愿订阅
- 估算少卖的订单损失了多少利润
## 保留买断制
- 原有功能继续使用
- 把新增服务单独定价
## 比较总利润
- 扣除获客和维护成本
- 在相同时间段内比较`],
      ['读书笔记','从观点追到证据和例外',`# 阅读记录
## 作者提出的观点
- 用一句话复述
## 支持观点的证据
- 记录原文页码
- 区分实测结果和推断
## 适用范围
- 哪些条件下结论成立
- 有无反例`],
      ['技术排查','按现象、验证和修复整理',`# 网页图片不显示
## 查看请求
- 复制图片地址单独打开
- 检查响应状态码
## 找到原因
- 404 检查资源路径
- 403 核对访问权限
- 200 检查图片格式和样式
## 验证修复
- 重新加载页面
- 在窄屏设备上复查`]
    ]){
      const b=action('',()=>{modal.close();create(text);tab('drafts');pick()})
      b.className='template'
      const copy=el('entryText')
      copy.append(el('entryTitle',name),el('entryDetail',desc))
      b.append(previewTree(O.parse(text),themes[box.children.length%3]),copy)
      box.append(b)
    }
  }
  const newMenu=b=>openMenu(b,[['新建文档',()=>{blank();tab('drafts');pick()},'file'],['粘贴大纲',()=>{pick();pasteDialog()},'paste'],['导入文件',()=>$('file').click(),'import'],['从模板创建',templates,'sheets']])
  $('railToggle').onclick=()=>show(rail.hidden)
  $('hideRail').onclick=()=>show(false)
  $('shade').onclick=()=>searching?stopSearch():show(false)
  $('newMap').onclick=()=>newMenu($('newMap'))
  $('addDoc').onclick=()=>newMenu($('addDoc'))
  $('aiOutline').onclick=()=>{pick();pasteDialog()}
  $('templates').onclick=templates
  $('spaceName').onclick=()=>openMenu($('spaceName'),[['本机导图',()=>tab('drafts'),'file'],[root?'切换知识库':'连接知识库',connect,'books'],['编辑帮助',help,'list']])
  $('pickRoot').onclick=()=>root?openMenu($('pickRoot'),folders()):connect()
  for(const [name,b] of Object.entries(groups))b.onclick=()=>{
    if(name==='notes'&&!root){tab('notes');connect();return}
    tab(mode===name?'closed':name)
  }
  $('refreshVault').onclick=safe(refresh)
  $('bin').onclick=restoreBin
  document.addEventListener('trashcurrent',()=>removeDoc(current()))
  $('startFind').onclick=startSearch
  $('stopFind').onclick=stopSearch
  $('scope').onclick=()=>openMenu($('scope'),['全部','本机','知识库'].map(t=>[t===scope?'✓ '+t:t,()=>{scope=t;$('results').parentElement.scrollTop=0;searchRows();search.focus()}]))
  $('linkNote').onclick=safe(async()=>{
    const m=matchMap()||newerMap()
    if(m)return openNote(index.notes.get(m.path))
    if(selected&&index?.notes.has(selected))return openNote(index.notes.get(selected))
    tab('notes')
    if(!root&&!current().binding)return connect()
    if(current().binding)search.value=current().binding.path.split('/').at(-1).replace(/\.md$/i,'')
    if(index){scope='知识库';startSearch()}
  })
  search.oninput=()=>{limit=60;$('results').parentElement.scrollTop=0;searchRows()}
  let previousDoc=current()
  document.addEventListener('draftchange',()=>{
    const switched=previousDoc!==current()
    previousDoc=current()
    if(switched&&mode!=='notes'&&!searching)mode='drafts'
    if(switched&&!rail.hidden){draw();return}
    header();clearTimeout(refreshTimer)
    if(!rail.hidden)refreshTimer=setTimeout(()=>{if(menu.hidden&&!modal.open)draw()},180)
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!modal.open){
      if(searching)stopSearch()
      else if(small.matches)show(false)
    }
    if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.code==='KeyF'&&!modal.open){
      e.preventDefault();startSearch()
    }
  })
  small.addEventListener('change',()=>show(false))
  let open=!small.matches&&!seed
  try{if(localStorage.getItem('jc-rail')==='0')open=false}catch{}
  show(open);header()
  if(!seed)F.remember().then(async saved=>{
    if(!saved||epoch)return
    const handle=saved.dir||saved
    root=handle;basePath=saved.basePath||''
    if(await handle.queryPermission({mode:'read'})==='granted'&&root===handle)await refresh()
    else draw()
  }).catch(()=>{})
}
