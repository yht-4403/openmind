'use strict'
// 同一份 schema 供 MCP、命令行和接入方使用。关系按 ID 引用，显示坐标不写入原稿。
const {randomUUID}=require('node:crypto')
const format='zhitu/1'
const types=['flow','architecture','network','sequence','timeline','swimlane']
const id={type:'string',pattern:'^[a-zA-Z0-9_-]{1,80}$'}
const label={type:'string',minLength:1,maxLength:120}
const extensions={type:'object',description:'可选的自定义 JSON 属性，使用自己的命名空间。不会执行或参与布局。'}
const make=(required,properties)=>({type:'object',additionalProperties:false,required,properties})
const item=(fields,required=['id','label'])=>make(required,{id,label,manual:{type:'boolean'},extensions,...fields})
const lane=item({})
const node=item({lane:id,time:label,shape:{type:'string',enum:['box','decision','terminal','database']}})
const edge=item({from:id,to:id,style:{type:'string',enum:['solid','dashed']},directed:{type:'boolean'}},['id','from','to'])
const schema=make(['kind','title','nodes','edges'],{
  kind:{type:'string',enum:types},title:label,extensions,
  lanes:{type:'array',maxItems:12,minItems:1,items:lane},
  nodes:{type:'array',maxItems:80,minItems:1,items:node},
  edges:{type:'array',maxItems:160,items:edge}
})
const documentSchema=make(['format','mapId','version','diagram'],{
  format:{const:format},mapId:id,version:{type:'integer',minimum:1,maximum:Number.MAX_SAFE_INTEGER-1},diagram:schema
})
function conflict(message){throw Object.assign(Error(message),{code:'CONFLICT'})}
function check(value,rule,path){
  if(rule===extensions){
    if(!value||typeof value!=='object'||Array.isArray(value))throw Error(path+' 应为 JSON 对象。')
    const validate=(v,depth)=>{
      if(depth>10)throw Error(path+' 嵌套过深。')
      if(typeof v==='number'&&!Number.isFinite(v))throw Error('扩展包含无效数字。')
      if(v&&typeof v==='object')for(const child of Object.values(v))validate(child,depth+1)
    }
    validate(value,0)
    return
  }
  if(rule.const!==undefined){
    if(value!==rule.const)throw Error('当前支持的文件格式为 '+format+'。')
  }else if(rule.type==='object'){
    if(!value||typeof value!=='object'||Array.isArray(value))throw Error(path+' 应为对象。')
    for(const key of rule.required)if(!Object.hasOwn(value,key))throw Error(path+' 缺少 '+key+'。')
    for(const [key,v] of Object.entries(value)){
      if(!Object.hasOwn(rule.properties,key))throw Error(path+' 不支持 '+key+'，自定义字段请放入 extensions。')
      check(v,rule.properties[key],path+'.'+key)
    }
  }else if(rule.type==='array'){
    if(!Array.isArray(value)||value.length<(rule.minItems||0)||value.length>rule.maxItems)
      throw Error(path+' 需要 '+(rule.minItems||0)+' 至 '+rule.maxItems+' 项。')
    value.forEach((v,i)=>check(v,rule.items,path+'['+i+']'))
  }else if(rule.type==='integer'){
    if(!Number.isSafeInteger(value)||value<rule.minimum||value>rule.maximum)throw Error('无效版本号。')
  }else if(typeof value!==rule.type||rule.enum&&!rule.enum.includes(value)||
    rule.pattern&&!new RegExp(rule.pattern).test(value)||
    rule===label&&(!value.trim()||[...value].length>120||/[\x00-\x1f\ufffe\uffff\ud800-\udfff]/u.test(value))){
    throw Error(path+' 无效。'+(rule.enum?'可选 '+rule.enum.join('、'):rule===label?'请写一行文字，最多 120 字。':''))
  }
}
function snapshot(raw){
  check(raw,documentSchema,'document')
  if(Buffer.byteLength(JSON.stringify(raw))>512*1024)throw Error('每张关系图最多 512 KB。')
  const {kind,nodes,edges,lanes}=raw.diagram
  const ids=new Set(),points=new Set(nodes.map(n=>n.id)),roles=new Set((lanes||[]).map(l=>l.id))
  for(const {id} of [...(lanes||[]),...nodes,...edges]){
    if(ids.has(id))throw Error('图内 ID 重复 '+id)
    ids.add(id)
  }
  if((kind==='swimlane')!==!!lanes)throw Error('只有泳道图需要 lanes。')
  if(kind==='timeline'&&edges.length)throw Error('时间轴按 nodes 的顺序展示，请将 edges 留空。')
  for(const n of nodes){
    if(kind==='swimlane'?!roles.has(n.lane):n.lane!==undefined)throw Error(n.id+' 的 lane 缺失或不适用。')
    if((kind==='timeline')!==!!n.time)throw Error(n.id+' 的 time 缺失或不适用。')
    if(n.shape&&['sequence','timeline'].includes(kind))throw Error('时序图和时间轴不接受 shape。')
  }
  for(const e of edges){
    if(!points.has(e.from)||!points.has(e.to))throw Error('连线 '+e.id+' 的端点不存在。')
    if(kind==='sequence'&&(!e.label||e.directed===false))throw Error('时序消息需要文字和方向。')
  }
  return structuredClone(raw)
}
function update(previous,request,{manual=false,outlineEdit=false}={}){
  const {mapId,baseVersion,ops,diagram}=request
  if(outlineEdit||Object.keys(request).some(k=>!['mapId','baseVersion','ops','diagram','focusId'].includes(k)))
    throw Error('请按关系图协议更新。')
  if(!previous){
    if(manual||ops!==undefined||baseVersion!==0)throw Error('请用 diagram 创建关系图。')
    return snapshot({format,mapId,version:1,diagram})
  }
  if(!previous.diagram||diagram!==undefined||mapId!==previous.mapId||baseVersion!==previous.version)
    conflict('图或版本已变更，请重新读取并提交局部修改。')
  if(!Array.isArray(ops)||ops.length<1||ops.length>250)throw Error('每次提交 1 至 250 项操作。')
  const next=structuredClone(previous),d=next.diagram
  const lists=()=>[d.nodes,d.edges,d.lanes||[]]
  const used=new Set(lists().flat().map(n=>n.id))
  for(const op of ops){
    const keys={addNode:['node','index'],addEdge:['edge','index'],addLane:['lane','index'],set:['id','changes'],remove:['id'],move:['id','index'],title:['title']}
    if(!Object.hasOwn(keys,op?.op)||Object.keys(op).some(k=>k!=='op'&&!keys[op.op].includes(k)))throw Error('无效的关系图操作。')
    if(manual&&(ops.length!==1||op.op!=='set'||!op.changes||Object.keys(op.changes).join()!=='label'))throw Error('面板仅允许单项改名。')
    const insert=(list,value,pos)=>{
      if(!Number.isInteger(pos)||pos<0||pos>list.length)throw Error('插入位置超出范围。')
      list.splice(pos,0,value)
    }
    if(op.op==='title'){d.title=op.title;continue}
    if(op.op.startsWith('add')){
      const field=keys[op.op][0],value=op[field],list=d[field+'s']
      if(!list||!value||used.has(value.id)||value.manual!==undefined)throw Error('新增项缺失、含手改标记或 ID 重复。')
      used.add(value.id)
      insert(list,value,op.index===undefined?list.length:op.index)
      continue
    }
    const list=lists().find(list=>list.some(item=>item.id===op.id))
    if(!list)conflict('找不到 '+op.id+'，请重新读取。')
    const index=list.findIndex(item=>item.id===op.id),target=list[index]
    if(op.op==='set'){
      const c=op.changes
      if(!c||typeof c!=='object'||Array.isArray(c)||!Object.keys(c).length||
        Object.keys(c).some(k=>!['label','from','to','directed','time','lane','shape','style','extensions'].includes(k)))
        throw Error('不可更改 ID 或手改标记。')
      if(!manual&&target.manual&&'label' in c&&target.label!==c.label)conflict('请保留手动修改过的文字。')
      for(const [key,value] of Object.entries(c)){
        if(value===null)delete target[key]
        else target[key]=value
      }
      if(manual)target.manual=true
    }else{
      if(op.op==='remove'&&target.manual)conflict('请保留手动修改过的内容。')
      list.splice(index,1)
      if(op.op==='move')insert(list,target,op.index)
    }
  }
  next.version++
  return snapshot(next)
}
function create(diagram,mapId=randomUUID()){return update(null,{mapId,baseVersion:0,diagram})}
function render(raw,ext='svg'){
  const doc=snapshot(raw)
  const model=['drawio','svg'].includes(ext)?require('../src/diagram-layout.js').layout(doc.diagram):undefined
  return require('../src/diagram-files.js').serialize(doc,ext,model)
}
module.exports={types,format,schema,documentSchema,snapshot,update,create,render}
