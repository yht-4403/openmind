'use strict'
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {randomUUID,createHash}=require('node:crypto')
const {snapshot}=require('./live.cjs')
const {index}=require('../src/branches.js')
const {options}=require('../src/reading.js')

// 每个会话一个快照，图和章节链接一起提交。浏览位置独立写入，不改变图版本。
const capacity=32
const maxBytes=capacity*1024*1024
function graph(items){
  if(!Array.isArray(items)||!items.length||items.length>capacity)throw Error('每个会话最多保存 32 张图。')
  const all=new Map(items.map(s=>[s.mapId,s]))
  if(all.size!==items.length)throw Error('导图 ID 重复。')
  for(const doc of items){
    if(doc.diagram)continue
    for(const n of index(doc.tree).order){
      if(n.chapterId&&(!all.has(n.chapterId)||all.get(n.chapterId).diagram||n.chapterId===doc.mapId))
        throw Error('请先在本会话创建目标章节图。')
    }
  }
  return all
}
function bundle(items,id){
  const all=graph(items),seen=new Set()
  function visit(key){
    if(seen.has(key))return
    seen.add(key)
    if(all.get(key).diagram)return
    for(const n of index(all.get(key).tree).order)if(n.chapterId)visit(n.chapterId)
  }
  visit(id)
  const [main,...chapters]=Array.from(seen,key=>all.get(key))
  return chapters.length?{...main,chapters}:main
}
function unpack(raw){
  if(raw.chapters!==undefined&&!Array.isArray(raw.chapters))throw Error('章节备份无效。')
  const docs=[snapshot(raw),...(raw.chapters||[]).map(snapshot)]
  const clean=bundle(docs,raw.mapId)
  if((clean.chapters?.length||0)!==docs.length-1)throw Error('备份中含未关联的导图。')
  return clean
}
function progress(doc,input){
  if(doc.diagram){
    const {mapId,scale,x,y,focus}=input
    if(mapId!==doc.mapId||![x,y,scale].every(n=>Number.isFinite(n)&&Math.abs(n)<1e8)||scale<.001||scale>3||
      (focus!==''&&![...doc.diagram.nodes,...doc.diagram.edges].some(n=>n.id===focus)))throw Error('关系图阅读位置无效。')
    return {mapId,x,y,scale,focus}
  }
  const {mapId,focus,scope='',scale,column,x,y,anchor,folded,opened=[],template='right',paper='white'}=input
  if(!['right','both','left','column'].includes(template))throw Error('未知布局模板。')
  if(!['white','warm'].includes(paper))throw Error('未知底色。')
  const finite=v=>Number.isFinite(v)&&Math.abs(v)<=1e8
  const valid=id=>typeof id==='string'&&/^[-a-zA-Z0-9_]{1,80}$/.test(id)
  if(doc.mapId!==mapId||typeof column!=='boolean'||!finite(scale)||scale<.01||scale>3||
    !finite(x)||!finite(y)||!Array.isArray(folded)||folded.length>500||!folded.every(valid)||
    !Array.isArray(opened)||opened.length+folded.length>500||!opened.every(valid)||
    (scope!==''&&!valid(scope))||(focus!==''&&!valid(focus))||!valid(anchor?.id)||!finite(anchor.x)||!finite(anchor.y))
    throw Error('阅读位置无效。')
  const nodes=new Map(index(doc.tree).order.map(n=>[n.id,n]))
  return {mapId,column,template,paper,clean:input.clean===true,autoClean:input.autoClean!==false,x,y,scale,scope:nodes.has(scope)?scope:'',focus:nodes.has(focus)?focus:'',
    opened:opened.filter(id=>nodes.get(id)?.expanded===false),
    folded:folded.filter(id=>nodes.get(id)?.children.length&&id!==doc.tree.id),
    anchor:{id:anchor.id,x:anchor.x,y:anchor.y},...options(input)}
}
function repository(socket){
  const root=process.env.OPEN_MUBU_STATE_DIR||path.join(os.homedir(),'.open-mubu','sessions')
  const dir=path.join(root,path.basename(socket,'.sock'))
  const file=path.join(dir,'maps.json')
  const position=id=>path.join(dir,createHash('sha256').update(id).digest('hex')+'.view.json')
  function check(){
    const stat=fs.lstatSync(dir)
    if(!stat.isDirectory()||stat.uid!==process.getuid()||(stat.mode&0o077))
      throw Error('自动保存目录须仅限当前用户访问。')
  }
  function read(file,limit){
    check()
    const stat=fs.lstatSync(file)
    if(!stat.isFile()||stat.size>limit||stat.uid!==process.getuid()||(stat.mode&0o077))
      throw Error('本机存档权限或大小异常，已保留原件。')
    return JSON.parse(fs.readFileSync(file,'utf8'))
  }
  function write(target,data){
    fs.mkdirSync(dir,{mode:0o700,recursive:true})
    check()
    const temp=path.join(dir,randomUUID()+'.tmp')
    const bytes=JSON.stringify(data)
    if(Buffer.byteLength(bytes)>maxBytes)throw Error('本地存档超过 32 MB。')
    try{
      fs.writeFileSync(temp,bytes,{mode:0o600,flag:'wx',flush:true})
      fs.renameSync(temp,target)
    }finally{fs.rmSync(temp,{force:true})}
  }
  return {
    dir,exists:()=>fs.existsSync(file),bytes:()=>fs.existsSync(file)?fs.statSync(file).size:0,
    load(){
      if(!fs.existsSync(file))return []
      const items=read(file,maxBytes).map(snapshot)
      graph(items)
      return items
    },
    save(items){graph(items);write(file,items)},
    view(doc){
      const name=position(doc.mapId)
      if(!fs.existsSync(name))return
      try{return progress(doc,read(name,65536))}catch{return undefined}
    },
    remember(doc,raw){
      const state=progress(doc,raw)
      write(position(doc.mapId),state)
      return state
    }
  }
}
module.exports={repository,bundle,unpack,maxBytes}
