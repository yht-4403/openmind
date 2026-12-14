// 仅使用用户在浏览器中选择的目录。索引留在内存，源文件只记同目录的笔记文件名。
const Folder=(()=>{
  const utf8=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
  const conflict='文件已被其他程序修改，请重新选择笔记或重新打开导图。'
  async function digest(blob){
    const sha=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
    return Array.from(new Uint8Array(sha),n=>n.toString(16).padStart(2,'0')).join('')
  }
  async function remember(value){
    const db=await new Promise((ok,no)=>{
      const req=indexedDB.open('jc-local-vault',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('roots')
      req.onerror=()=>no(req.error)
      req.onsuccess=()=>ok(req.result)
    })
    try{
      return await new Promise((ok,no)=>{
        const tx=db.transaction('roots',value===undefined?'readonly':'readwrite')
        const bucket=tx.objectStore('roots')
        const req=value===undefined?bucket.get('active'):value?bucket.put(value,'active'):bucket.delete('active')
        tx.oncomplete=()=>ok(req.result)
        tx.onabort=()=>no(tx.error)
      })
    }finally{db.close()}
  }
  async function optional(parent,name,dir=false){
    try{return dir?await parent.getDirectoryHandle(name):await parent.getFileHandle(name)}
    catch(e){if(e.name!=='NotFoundError')throw e;return null}
  }
  async function read(handle){
    const file=await handle.getFile()
    if(file.size>5*1024*1024)throw Error('文件超过 5 MB，请另选一篇较短的笔记。')
    return utf8.decode(await file.arrayBuffer())
  }
  async function scan(root){
    const notes=new Map(),maps=[],orphans=[],trash=[]
    let skipped=0
    async function visit(dir,prefix){
      const pending=[]
      for await(const handle of dir.values()){
        const name=handle.name
        if(Notes.skip(name))continue
        if(handle.kind==='directory'){
          if(name==='assets'){
            for await(const entry of handle.values()){
              const deleted=entry.name.endsWith(Notes.suffix+'.trash')
              const suffix=deleted?Notes.suffix+'.trash':Notes.suffix
              if(entry.kind!=='file'||!entry.name.endsWith(suffix))continue
              try{
                const raw=await read(entry),data=Notes.unpack(raw)
                Outline.parse(data.map.text)
                const base=entry.name.slice(0,-suffix.length)
                if(!/^[\p{L}\p{N}._-]+-[a-f0-9]{12}$/u.test(base))continue
                const path=prefix+data.note
                const item={path,base,entry,raw,data,assetDir:dir,prefix}
                if(deleted)trash.push(item)
                else maps.push(item)
              }catch{skipped++}
            }
          }else pending.push(handle)
        }else if(Notes.noteName(name)&&!/^(?:AGENTS|CLAUDE|SKILL)\.md$/i.test(name)){
          const path=prefix+name
          notes.set(path,{path,name,dir,handle,maps:[]})
        }
      }
      for(const h of pending){
        try{await visit(h,prefix+h.name+'/')}catch{skipped++}
      }
    }
    await visit(root,'')
    for(const m of maps){
      const note=notes.get(m.path)
      if(note)note.maps.push(m)
      else orphans.push(m)
    }
    return {notes,orphans,skipped,trash}
  }
  async function permission(root){
    const opts={mode:'readwrite'}
    if(await root.queryPermission(opts)!=='granted'&&await root.requestPermission(opts)!=='granted')
      throw Error('目录未获写入权限。可以单独导出图片。')
  }
  async function write(handle,data,verify){
    const writer=await handle.createWritable({mode:'exclusive'})
    try{
      await writer.write(data)
      if(verify&&!await verify())throw Error(conflict)
      await writer.close()
    }catch(e){await writer.abort().catch(()=>{});throw e}
  }
  async function save(note,doc,blob,old){
    if(old&&old.path!==note.path)throw Error('请重新选择要关联的笔记。')
    await note.handle.getFile()
    const dir=await note.dir.getDirectoryHandle('assets',{create:true})
    const base=old?.base||Notes.stem(Outline.parse(doc.text).topic,crypto.randomUUID().replaceAll('-','').slice(0,12))
    const pic=base+'.png',src=base+Notes.suffix
    const before=await optional(dir,pic),meta=await optional(dir,src)
    if(!old&&(before||meta))throw Error('附件名已存在，请重试。')
    if(old&&(!meta||await read(meta)!==old.raw))throw Error(conflict)
    const previous=before?new Blob([await (await before.getFile()).arrayBuffer()]):null
    if(previous&&old&&await digest(previous)!==old.data.pngSha256)throw Error('图片已在外部修改。请另存一张图。')
    const hash=await digest(blob)
    const raw=Notes.serialize(doc,note.name,hash)
    const image=before||await dir.getFileHandle(pic,{create:true})
    let entry,written=false
    try{
      await write(image,blob,async()=>before?await digest(await image.getFile())===old.data.pngSha256:(await image.getFile()).size===0)
      written=true
      entry=meta||await dir.getFileHandle(src,{create:true})
      await write(entry,raw,async()=>meta?await read(meta)===old.raw:(await entry.getFile()).size===0)
    }catch(e){
      if(written&&await digest(await image.getFile())===hash){
        if(previous)await write(image,previous)
        else await dir.removeEntry(pic)
      }else if(!before&&(await image.getFile()).size===0)await dir.removeEntry(pic)
      if(entry&&!meta&&(await entry.getFile()).size===0)await dir.removeEntry(src)
      throw e
    }
    return {path:note.path,assetDir:note.dir,base,entry,raw,data:Notes.unpack(raw)}
  }
  async function insert(note,original,title,base,position){
    const next=Notes.insert(original,title,base,position)
    if(original===next)return false
    const dir=await note.dir.getDirectoryHandle('assets')
    if(!await optional(dir,base+'.png'))throw Error('找不到导图 PNG，请先保存图片。')
    if(await read(note.handle)!==original)throw Error(conflict)
    await write(note.handle,next,async()=>await read(note.handle)===original)
    return true
  }
  // 不依赖目录句柄的移动支持。写好副本并核对后才移除原文件。
  async function transfer(dir,from,to,expected){
    if(await optional(dir,to))throw Error('目标文件已存在，未覆盖。')
    const src=await dir.getFileHandle(from)
    const bytes=new Blob([await (await src.getFile()).arrayBuffer()])
    if(await digest(bytes)!==expected)throw Error(conflict)
    const dst=await dir.getFileHandle(to,{create:true})
    try{
      await write(dst,bytes,async()=>(await dst.getFile()).size===0)
      if(await digest(await dst.getFile())!==expected||await digest(await src.getFile())!==expected)throw Error(conflict)
      await dir.removeEntry(from)
    }catch(e){
      const copy=await dst.getFile()
      if(!copy.size||await digest(copy)===expected)await dir.removeEntry(to)
      throw e
    }
  }
  async function recycle(map,restore,removeImage=false){
    const dir=await map.assetDir.getDirectoryHandle('assets')
    const src=map.base+Notes.suffix,png=map.base+'.png'
    const from=restore?'.trash':'',to=restore?'':'.trash'
    const rawHash=await digest(new Blob([map.raw]))
    if(await read(await dir.getFileHandle(src+from))!==map.raw)throw Error(conflict)
    if(await optional(dir,src+to))throw Error('已有同名图源，未覆盖。')
    if(restore)removeImage=!!await optional(dir,png+from)
    if(removeImage&&!restore){
      const note=await map.assetDir.getFileHandle(map.data.note)
      if(Notes.embedded(await read(note),map.base))throw Error('笔记已引用图片，请保留 PNG。')
    }
    if(removeImage)await transfer(dir,png+from,png+to,map.data.pngSha256)
    try{await transfer(dir,src+from,src+to,rawHash)}
    catch(e){
      if(removeImage)await transfer(dir,png+to,png+from,map.data.pngSha256)
      throw e
    }
  }
  return {scan,read,remember,permission,save,insert,digest,recycle}
})()
