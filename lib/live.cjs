'use strict'
// 交互图只在创建时解析大纲。后续修改必须指向稳定 ID，避免重名、改名或重排引发误配。
const {limits,normalize,fromPaste}=require('../src/outline.js')
const {index}=require('../src/branches.js')
const {options}=require('../src/reading.js')
const {picture}=require('./picture.cjs')
const {randomUUID}=require('node:crypto')

function conflict(message){
  throw Object.assign(Error(message),{code:'CONFLICT'})
}
function checkId(value){
  if(typeof value!=='string'||!/^[-a-zA-Z0-9_]{1,80}$/.test(value))throw Error('ID 需为 1 至 80 位字母、数字、下划线或短横线。')
  return value
}
function topic(value){
  if(typeof value!=='string'||!value.trim()||value.length>limits.length||/[\x00-\x1f]/u.test(value))
    throw Error('请写一行非空文字，最多 240 个字符。')
  return value.trim()
}
// 源码只作为附件存储。客户端用允许的标签重新构造只读内容。
function card(value){
  if(typeof value!=='string'||!value.trim()||value.includes('\0')||Buffer.byteLength(value)>32768)
    throw Error('HTML 不能为空，每个主题最多 32 KB。')
  return value
}
// 子图归属于一个主题。图内的入口只保存其他主题的 ID，不复制目标文档。
const diagrams=require('./diagram.cjs')
function manualDiagram(node){
  const d=node.diagram
  return d&&[...d.nodes,...d.edges,...(d.lanes||[])].some(n=>n.manual)
}
function attach(node,op,manual=false){
  const {diagram,ops,links}=op
  if(diagram!==undefined&&ops!==undefined)throw Error('请单独提供子图 diagram 或修改操作 ops。')
  if(ops!==undefined){
    if(!node.diagram)conflict('该主题还没有子图。')
    const doc=diagrams.create(node.diagram,node.id)
    node.diagram=diagrams.update(doc,{mapId:node.id,baseVersion:1,ops},{manual}).diagram
  }else if(diagram!==undefined){
    if(manual||manualDiagram(node))conflict('子图有手动修改，请保留原图并按 ID 更新。')
    if(diagram===null){
      if(links!==undefined)throw Error('移除子图时不能设置链接。')
      delete node.diagram;delete node.diagramLinks
      return
    }
    node.diagram=diagrams.create(diagram,node.id).diagram
  }else if(!node.diagram||links===undefined)throw Error('请先提供子图 diagram。')
  if(links!==undefined){
    if(manual||!Array.isArray(links)||links.length>80)throw Error('请检查子图链接。')
    node.diagramLinks=links.map(link=>({from:checkId(link?.from),to:checkId(link?.to)}))
    if(!links.length)delete node.diagramLinks
  }
}
function initialDiagrams(tree,items){
  if(items===undefined)return
  const topics=new Map(index(tree).order.map(n=>[n.id,n]))
  if(!Array.isArray(items)||items.length>topics.size)throw Error('每个主题最多附一张子图。')
  for(const item of items){
    const node=topics.get(checkId(item?.id))
    if(!node||node.diagram||!item.diagram||Object.keys(item).some(k=>!['id','diagram','links'].includes(k)))
      throw Error('请为已有主题提供一张子图，按大纲顺序从 j1 开始编号。')
    attach(node,item)
  }
  checkLinks(tree)
}
function checkReading(reading){
  if(!['plain','numbered','guided'].includes(reading))throw Error('阅读模式应为 plain、numbered 或 guided。')
}
// 默认范围只在新建时设置。后续更新沿用原值，优先尊重浏览器里的个人选择。
function defaults(input){
  if(input.numberDepth===undefined&&input.guide===undefined)return {}
  return options(input)
}
// 只接受已知的导图字段。恢复不采信导出路径、旧面板地址和其他元数据。
function snapshot(input){
  if(input.diagram!==undefined)return require('./diagram.cjs').snapshot(input)
  const {mapId,version,tree,reading,format}=input
  checkId(mapId)
  checkReading(reading)
  if(format!==undefined&&format!=='open-mubu/live-1')throw Error('无法识别的面板备份格式。')
  if(!Number.isSafeInteger(version)||version<1||version>=Number.MAX_SAFE_INTEGER)
    throw Error('导图版本无效。')
  const used=new Set()
  function copy(n,depth){
    if(depth>limits.depth||used.size>=limits.nodes)throw Error('导图超过节点或层级限制。')
    const id=checkId(n?.id)
    if(used.has(id))throw Error('节点 ID 重复。')
    used.add(id)
    if(!Array.isArray(n.children)||typeof n.expanded!=='boolean'||
      (n.manual!==undefined&&typeof n.manual!=='boolean')||
      (n.manualPosition!==undefined&&typeof n.manualPosition!=='boolean')||
      (n.manualImage!==undefined&&typeof n.manualImage!=='boolean')||
      (n.manualHtml!==undefined&&typeof n.manualHtml!=='boolean'))throw Error('备份中的节点格式错误。')
    const node={id,topic:topic(n.topic),expanded:n.expanded,children:n.children.map(c=>copy(c,depth+1))}
    if(n.manual)node.manual=true
    if(n.manualPosition)node.manualPosition=true
    if(n.image!==undefined)node.image=picture(n.image)
    if(n.manualImage===true)node.manualImage=true
    if(n.html!==undefined)node.html=card(n.html)
    if(n.diagram!==undefined||n.diagramLinks!==undefined)attach(node,{diagram:n.diagram,links:n.diagramLinks})
    if(n.manualHtml===true)node.manualHtml=true
    if(n.chapterId!==undefined)node.chapterId=checkId(n.chapterId)
    if(n.targetId!==undefined)node.targetId=checkId(n.targetId)
    return node
  }
  const clean=copy(tree,1)
  checkLinks(clean)
  return {mapId,version,tree:clean,reading,...defaults(input)}
}
function update(previous,request,{manual=false,outlineEdit=false}={}){
  const {mapId,baseVersion,outline,ops,reading=previous?.reading??'numbered'}=request
  checkId(mapId)
  checkReading(reading)
  if(previous&&previous.mapId!==mapId)conflict('图 ID 不一致，请重新读取。')
  if(baseVersion!==(previous?.version??0))conflict('版本已变更，请先读取第 '+(previous?.version??0)+' 版。')
  if(previous?.diagram||request.diagram!==undefined)
    return require('./diagram.cjs').update(previous,request,{manual,outlineEdit})
  if(!previous){
    if(manual||typeof outline!=='string'||ops!==undefined)throw Error('请用完整大纲创建导图。')
    if(Buffer.byteLength(outline)>limits.file)throw Error('大纲超过 512 KB。')
    const tree=fromPaste(outline)
    for(const n of index(tree).order)topic(n.topic)
    initialDiagrams(tree,request.diagrams)
    return {mapId,version:1,tree,reading,...defaults(request)}
  }
  if(request.numberDepth!==undefined||request.guide!==undefined)
    throw Error('已有图请在阅读设置里切换范围。')
  if(outline!==undefined||request.diagrams!==undefined||!Array.isArray(ops)||!ops.length||ops.length>limits.nodes)
    throw Error('已有导图每次需提交 1 至 500 项节点操作。')
  if(outlineEdit){
    const keys={add:['parentId','index','topic'],move:['parentId','index'],rename:['topic'],remove:[]}
    for(const op of ops){
      if(!manual||!Object.hasOwn(keys,op?.op)||Object.keys(op).some(k=>!['id','op',...keys[op.op]].includes(k)))
        throw Error('大纲只支持新增、改字、移动和删除单个主题。')
      checkId(op.id)
    }
  }else if(manual&&(ops.length>3||ops.some(op=>!['rename','image','html','diagram'].includes(op?.op)||op.id!==ops[0].id)))throw Error('面板每次只能修改一个主题。')
  // 所有操作都成功后，调用者再替换当前快照。任何一项失败都不改变原树。
  const tree=structuredClone(previous.tree)
  const used=new Set(index(tree).order.map(n=>n.id))
  for(const op of ops){
    const {order,parents}=index(tree)
    function lookup(id){
      const node=order.find(n=>n.id===checkId(id))
      if(!node)conflict('节点不存在，请重新读取导图。')
      return node
    }
    function insert(node){
      const dest=lookup(op.parentId)
      for(let p=dest;p;p=parents.get(p))if(p===node)throw Error('不能移入自身或下级主题。')
      if(parents.has(node)){
        const old=parents.get(node).children
        old.splice(old.indexOf(node),1)
      }
      const i=op.index===undefined?dest.children.length:op.index
      if(!Number.isInteger(i)||i<0||i>dest.children.length)throw Error('插入位置超出范围。')
      dest.children.splice(i,0,node)
    }
    if(op?.op==='add'){
      const id=checkId(op.id===undefined?'n'+randomUUID():op.id)
      if(used.has(id))throw Error('节点 ID 重复。')
      used.add(id)
      if(op.expanded!==undefined&&typeof op.expanded!=='boolean')throw Error('展开状态应为布尔值。')
      const node={id,topic:topic(op.topic),expanded:op.expanded!==false,children:[]}
      if(op.image!==undefined)node.image=picture(op.image)
      if(op.html!==undefined)node.html=card(op.html)
      if(op.diagram!==undefined||op.links!==undefined)attach(node,op)
      if(op.chapterId!==undefined)node.chapterId=checkId(op.chapterId)
      if(op.targetId!==undefined)node.targetId=checkId(op.targetId)
      if(outlineEdit)node.manual=node.manualPosition=true
      insert(node)
    }else{
      const node=lookup(op?.id)
      if(op.op==='diagram'){
        attach(node,op,manual)
      }else if(op.op==='image'){
        if(node.manualImage&&!manual)conflict('此配图已手动修改，请保留原图。')
        if(op.image===null)delete node.image
        else node.image=picture(op.image)
        if(manual)node.manualImage=true
      }else if(op.op==='html'){
        if(node.manualHtml&&!manual)conflict('这段 HTML 已手动修改，请保留原有内容。')
        if(op.html===null)delete node.html
        else node.html=card(op.html)
        if(manual)node.manualHtml=true
      }else if(op.op==='rename'){
        const text=topic(op.topic)
        if(node.manual&&!manual&&node.topic!==text)conflict('此主题已手动修改，请保留原文。')
        node.topic=text
        if(manual)node.manual=true
      }else{
        if(node===tree)throw Error('无法移动或删除根主题。')
        if(op.op==='move'){
          if(!manual&&node.manualPosition)conflict('此主题已手动调整位置，请保留原位置。')
          insert(node)
          if(outlineEdit)node.manualPosition=true
        }
        else if(op.op==='remove'){
          if(outlineEdit&&(node.children.length||node.image||node.html||node.diagram))
            conflict('只能删除没有子项、配图、HTML 或子图的主题。')
          if(!manual&&index(node).order.some(n=>n.manual||n.manualImage||n.manualHtml||n.manualPosition||manualDiagram(n)))conflict('此分支含手动修改的内容，无法删除。')
          const list=parents.get(node).children
          list.splice(list.indexOf(node),1)
        }else throw Error('不支持此操作。')
      }
    }
    normalize(tree) // 复用原节点数与深度限制，保留本树 ID。
  }
  checkLinks(tree)
  return {mapId,version:baseVersion+1,tree,reading,...defaults(previous)}
}
function checkLinks(tree){
  // 图内链接和章节入口都必须是叶子。跨图存在性由会话在提交前检查。
  const all=new Map(index(tree).order.map(n=>[n.id,n]))
  for(const n of all.values()){
    if(n.diagramLinks){
      const available=new Set(n.diagram.nodes.map(p=>p.id))
      for(const {from,to} of n.diagramLinks){
        if(!available.delete(from)||to===n.id||!all.get(to)?.diagram)
          conflict('子图链接需从唯一的图内节点指向另一个带子图的主题。')
      }
    }
    if(n.chapterId&&(n.targetId||n.children.length||n===tree))conflict('章节入口应为单独的叶子节点。')
    if(!n.targetId)continue
    const target=all.get(n.targetId)
    if(!target||target.targetId||target.chapterId||n.children.length)conflict('跳转节点必须是叶子，目标必须为图内已有主题。')
  }
}
module.exports={update,snapshot}
