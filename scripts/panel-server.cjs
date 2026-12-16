'use strict'
// 每个会话一个进程。控制接口只在私有目录里的 Unix socket 上监听。
// 本机存档不含临时地址和凭证，重启后仅恢复图与阅读位置。
const http=require('node:http')
const {randomBytes,createHash}=require('node:crypto')
const {readFileSync}=require('node:fs')
const path=require('node:path')
const {once}=require('node:events')

function reply(res,status,body){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
  res.end(JSON.stringify(body))
}
function failure(res,error){
  const {message,code}=error
  reply(res,code==='CONFLICT'?409:400,{error:message,code})
}
async function read(input,limit=1024*1024){
  const chunks=[]
  let size=0
  for await(const chunk of input){
    size+=chunk.length
    if(size>limit)throw Error('请求内容过长。')
    chunks.push(chunk)
  }
  let data
  try{data=JSON.parse(Buffer.concat(chunks).toString())}catch{throw Error('需要有效的 JSON。')}
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('需要 JSON 对象。')
  return data
}

async function serve(socketPath){
  const {update}=require('../lib/live.cjs')
  const {repository,bundle,unpack,maxBytes}=require('../lib/session.cjs')
  const {index}=require('../src/branches.js')
  const store=repository(socketPath)
  const {html}=require('../lib/viewer.cjs')
  const page=html({script:readFileSync(path.join(__dirname,'../src/panel.js'),'utf8')})
  let diagramPage
  const maps=new Map(),routes=new Map()
  let origin,expiry
  function active(){
    clearTimeout(expiry)
    expiry=setTimeout(stop,60*60*1000).unref()
  }
  function stop(){
    clearTimeout(expiry)
    control.close()
    panel.close()
    panel.closeAllConnections()
  }
  const address=map=>origin+'/p/'+map.route+'#'+map.token
  const documents=()=>Array.from(maps.values(),m=>m.snapshot)
  function register(snapshot){
    const map={snapshot,progress:store.view(snapshot),route:randomBytes(12).toString('hex'),
      token:randomBytes(32).toString('hex'),listeners:new Set()}
    maps.set(snapshot.mapId,map)
    routes.set(map.route,map)
    return map
  }
  // 讲解指令只在当前进程有效。只移动焦点时不改内容版本，不干扰手工编辑。
  function cueFor(doc,id,scopeId){
    if(id===undefined&&scopeId===undefined)return
    if(doc.diagram){
      if(scopeId!==undefined||![...doc.diagram.nodes,...doc.diagram.edges].some(n=>n.id===id))throw Error('请聚焦已有节点或连线。')
      return {focusId:id,serial:randomBytes(8).toString('hex')}
    }
    const {order,parents}=index(doc.tree)
    const target=order.find(n=>n.id===id)
    if(!target||target===doc.tree)throw Error('聚焦目标必须是本图内的非根节点。')
    if(scopeId!==undefined){
      let ancestor=target
      while(ancestor&&ancestor.id!==scopeId)ancestor=parents.get(ancestor)
      if(!ancestor||ancestor===doc.tree||!ancestor.children.length)throw Error('请指定包含目标的分支。')
    }
    return {focusId:id,scopeId,serial:randomBytes(8).toString('hex')}
  }
  // 浏览器只接收内容摘要。旧版本或其他图的附件不在当前索引中。
  function summary(map){
    if(map.snapshot.diagram)return map.snapshot
    if(map.small)return map.small
    const assets=new Map()
    function compact({image,html,diagram,children,...node}){
      if(diagram){
        node.diagramKind=diagram.kind
        node.diagramTitle=diagram.title
      }
      for(const [name,value] of [['image',image],['html',html],['diagram',JSON.stringify(diagram)]]){
        if(value===undefined)continue
        const key=createHash('sha256').update(name).update(value).digest('hex')
        node[name+'Key']=key
        assets.set(key,value)
      }
      node.children=children.map(compact)
      return node
    }
    map.small={...map.snapshot,tree:compact(map.snapshot.tree)}
    map.assets=assets
    return map.small
  }
  function usage(){
    return {bytes:store.bytes(),limit:maxBytes}
  }
  function current(map){
    return {...summary(map),gallery:map.gallery,cue:map.cue,progress:map.progress,usage:usage()}
  }
  function notify(map){
    for(const res of map.listeners)reply(res,200,current(map))
    map.listeners.clear()
    active()
  }
  function commit(next,chapters=[],cue){
    // 写入成功才通知浏览器或确认 AI 更新。章节与总图共用一次原子替换。
    store.save([...documents().filter(d=>d.mapId!==next.mapId),next,...chapters])
    for(const doc of chapters)register(doc)
    const map=maps.get(next.mapId)||register(next)
    map.snapshot=next
    map.small=null;map.assets=null
    map.cue=cue
    notify(map)
    return map
  }
  for(const doc of store.load())register(doc)
  function wait(map,res){
    if(map.listeners.size>=24)return reply(res,429,{error:'本图连接过多，请关闭多余的页面。'})
    map.listeners.add(res)
    const timer=setTimeout(()=>res.writeHead(204).end(),20000)
    res.on('close',()=>{clearTimeout(timer);map.listeners.delete(res)})
  }
  const panel=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-src 'self'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    const {host,origin:source,authorization}=req.headers
    if('http://'+host!==origin||(source!==undefined&&source!==origin))return res.writeHead(403).end()
    const route=/^\/p\/([a-f0-9]{24})(?:\/(state|edit|display|progress|chapter|asset))?(?:\?after=(\d+)(?:&seen=([a-f0-9]{16}))?)?$/.exec(req.url)
    const map=route&&routes.get(route[1])
    if(!map)return res.writeHead(404).end()
    if(!route[2]&&req.method==='GET'){
      if(map.snapshot.diagram)diagramPage??=require('../lib/diagram-page.cjs').html()
      return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(map.snapshot.diagram?diagramPage:page)
    }
    if(authorization!=='Bearer '+map.token)return res.writeHead(403).end()
    if(route[2]==='state'&&req.method==='GET'){
      active()
      if(Number(route[3])===map.snapshot.version&&(!map.cue||map.cue.serial===route[4]))return wait(map,res)
      return reply(res,200,current(map))
    }
    if(!['edit','display','progress','chapter','asset'].includes(route[2])||req.method!=='POST')return res.writeHead(404).end()
    if(source!==origin||req.headers['content-type']!=='application/json')return res.writeHead(403).end()
    try{
      const data=await read(req,route[2]==='edit'?1400*1024:route[2]==='progress'?65536:8192)
      if(map.snapshot.diagram&&route[2]==='chapter'&&map.gallery?.some(item=>item.mapId===data.id)){
        return reply(res,200,{url:address(maps.get(data.id))})
      }
      if(map.snapshot.diagram&&['asset','chapter'].includes(route[2]))throw Error('此图没有附件或章节。')
      if(route[2]==='asset'){
        summary(map)
        const value=map.assets.get(data.key)
        if(!value)return reply(res,409,{error:'此附件已更新，请重新打开。',code:'CONFLICT'})
        return reply(res,200,{value})
      }
      if(route[2]==='progress'){
        if(data.version!==map.snapshot.version)return reply(res,409,{error:'图已更新。',code:'CONFLICT'})
        map.progress=store.remember(map.snapshot,data)
        return res.writeHead(204).end()
      }
      if(route[2]==='chapter'){
        const leaf=index(map.snapshot.tree).order.find(n=>n.id===data.id)
        const chapter=leaf?.chapterId&&maps.get(leaf.chapterId)
        if(!chapter)return reply(res,400,{error:'章节入口已失效。'})
        return reply(res,200,{url:address(chapter)})
      }
      // 回执只含最近一次视图状态。连接数和版本分开，旧回执不代表页面仍在。
      if(route[2]==='display'){
        const {version,visible,nodes,width,height}=data
        if(version!==map.snapshot.version||typeof visible!=='boolean'||
          ![nodes,width,height].every(n=>Number.isSafeInteger(n)&&n>=0))return res.writeHead(400).end()
        const {focus,template,inView,seen}=data
        if(focus!==undefined&&(typeof focus!=='string'||focus.length>80||typeof inView!=='boolean'||
          !(map.snapshot.diagram?[map.snapshot.diagram.kind]:['right','left','both','column']).includes(template)))return res.writeHead(400).end()
        if(map.cue&&seen!==map.cue.serial)return res.writeHead(204).end()
        map.display={version,visible,nodes,width,height,focus,template,inView,at:Date.now(),
          ...(map.snapshot.diagram?{ui:'diagram',view:'diagram'}:data.ui==='shared-editor'?{ui:data.ui,view:data.view==='outline'?'outline':'map'}:{})}
        return res.writeHead(204).end()
      }
      const {id,topic,image,html,baseVersion,mapId,outlineOps}=data
      if(map.snapshot.diagram){
        if(mapId!==map.snapshot.mapId||Object.keys(data).some(k=>!['mapId','baseVersion','id','topic'].includes(k)))throw Error('只能修改本图的一项文字。')
        const next=update(map.snapshot,{mapId,baseVersion,ops:[{op:'set',id,changes:{label:topic}}]},{manual:true})
        commit(next)
        return reply(res,200,next)
      }
      if(data.diagramEdit!==undefined){
        if(mapId!==map.snapshot.mapId||Object.keys(data).some(k=>!['mapId','baseVersion','id','diagramEdit'].includes(k)))
          throw Error('只能修改当前子图的一项文字。')
        const op={op:'set',id:data.diagramEdit.id,changes:{label:data.diagramEdit.topic}}
        const next=update(map.snapshot,{mapId,baseVersion,ops:[{op:'diagram',id,ops:[op]}]},{manual:true})
        commit(next)
        return reply(res,200,{...summary(map),usage:usage()})
      }
      if(outlineOps!==undefined){
        if(mapId!==map.snapshot.mapId||Object.keys(data).some(k=>!['mapId','baseVersion','outlineOps'].includes(k)))
          throw Error('大纲只能更新当前导图。')
        const next=update(map.snapshot,{mapId,baseVersion,ops:outlineOps},{manual:true,outlineEdit:true})
        commit(next)
        return reply(res,200,{...summary(map),usage:usage()})
      }
      if(mapId!==map.snapshot.mapId||Object.keys(data).some(k=>!['mapId','baseVersion','id','topic','image','html'].includes(k)))
        throw Error('只能修改本图的单个主题。')
      const ops=[]
      if(topic!==undefined)ops.push({op:'rename',id,topic})
      if(image!==undefined)ops.push({op:'image',id,image})
      if(html!==undefined)ops.push({op:'html',id,html})
      const next=update(map.snapshot,{mapId,baseVersion,ops},{manual:true})
      commit(next)
      reply(res,200,{...summary(map),usage:usage()})
    }catch(e){failure(res,e)}
  })
  const control=http.createServer(async(req,res)=>{
    if(req.method!=='POST'||!['/get','/status','/focus','/update','/restore','/gallery','/stop'].includes(req.url))return res.writeHead(404).end()
    try{
      if(req.url==='/stop'){
        reply(res,200,{stopped:true})
        return stop()
      }
      const request=await read(req,req.url==='/restore'?maxBytes:2*1024*1024)
      let map=maps.get(request.mapId)
      if(req.url==='/gallery'){
        // 固定示例清单由本机服务读取，先检查所有冲突和容量，整组只落盘一次。
        const samples=require('../lib/diagram.cjs').types.map(kind=>unpack(require('../examples/diagrams/'+kind+'.json')))
        const missing=[]
        for(const sample of samples){
          const existing=maps.get(sample.mapId)
          if(!existing)missing.push(sample)
          else if(existing.snapshot.diagram?.kind!==sample.diagram.kind)
            throw Object.assign(Error('存在其他同名图，请换一个示例会话。'),{code:'CONFLICT'})
        }
        if(missing.length){
          store.save([...documents(),...missing])
          for(const sample of missing)register(sample)
        }
        const group=samples.map(({mapId,diagram})=>({mapId,kind:diagram.kind}))
        for(const {mapId} of group)maps.get(mapId).gallery=group
        map=maps.get(group[0].mapId)
      }
      if(req.url==='/restore'){
        const {chapters=[],...main}=unpack(request)
        if(map||chapters.some(c=>maps.has(c.mapId)))throw Object.assign(Error('同名导图已存在，恢复备份时请换一个会话。'),{code:'CONFLICT'})
        map=commit(main,chapters)
      }else if(req.url==='/update'){
        const next=update(map?.snapshot||null,request)
        map=commit(next,[],cueFor(next,request.focusId,request.scopeId))
      }
      if(!map)throw Error('本会话没有这张图。')
      if(req.url==='/focus'){
        if(!request.focusId)throw Error('请指定要聚焦的节点。')
        map.cue=cueFor(map.snapshot,request.focusId,request.scopeId)
        notify(map)
        return reply(res,200,{mapId:map.snapshot.mapId,version:map.snapshot.version,focusId:request.focusId})
      }
      active()
      if(req.url==='/status')return reply(res,200,{mapId:map.snapshot.mapId,version:map.snapshot.version,
        waiting:map.listeners.size,display:map.display??null,progress:map.progress??null,storage:store.dir,usage:usage()})
      if(req.url==='/get'&&request.bundle)return reply(res,200,bundle(documents(),request.mapId))
      reply(res,200,{url:address(map),...(req.headers['x-map-compact']==='1'?summary(map):map.snapshot)})
    }catch(e){failure(res,e)}
  })
  try{
    await once(panel.listen(0,'127.0.0.1'),'listening')
    origin='http://127.0.0.1:'+panel.address().port
    await once(control.listen(socketPath),'listening')
  }catch(error){
    panel.close()
    throw error
  }
  process.once('SIGTERM',stop)
  process.once('SIGINT',stop)
  active()
}
module.exports={serve,read}
