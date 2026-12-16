'use strict'
const {createHash}=require('node:crypto')
const {create,snapshot,documentSchema}=require('../lib/diagram.cjs')
const {mermaid}=require('../src/diagram-files.js')
const page=require('../lib/diagram-page.cjs').html(true)
const digest=createHash('sha256').update(page).digest('hex').slice(0,16)
const uri='ui://jc-mindmap/diagram-'+digest+'.html'
const resource={
  name:'zhitu-diagram',title:'openmind · 关系图',uri,mimeType:'text/html;profile=mcp-app',
  _meta:{ui:{csp:{connectDomains:[],resourceDomains:[]},prefersBorder:true}}
}
const tool={
  name:'show_diagram',title:'显示交互关系图',
  description:'显示独立的只读图。flow 流程，architecture 架构，network 关系网络，sequence 时序（nodes 为参与者，edges 按顺序且每项需 label），timeline 时间轴（节点需 time，edges 为空），swimlane 泳道（lanes 定义角色，每个节点需 lane）。节点和连线 ID 要唯一。可直接传整份 zhitu/1 JSON 或仅传 diagram。可以指定 focusId 聚焦。无需坐标，返回结构化 JSON。不会保存或上传。',
  inputSchema:{type:'object',additionalProperties:false,required:['diagram'],properties:{
    ...documentSchema.properties,format:{type:'string',enum:['zhitu/1']},focusId:{type:'string'},includeMermaid:{type:'boolean'}
  }},
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true},
  _meta:{ui:{resourceUri:uri,visibility:['model']},'ui/resourceUri':uri,'openai/outputTemplate':uri}
}
function call(args,uiAdvertised){
  if(!args||Object.keys(args).some(k=>!Object.hasOwn(tool.inputSchema.properties,k))||
    args.includeMermaid!==undefined&&typeof args.includeMermaid!=='boolean')throw Error('请检查关系图字段。')
  const doc=args.format!==undefined||args.version!==undefined?
    snapshot({format:args.format,mapId:args.mapId,version:args.version,diagram:args.diagram}):
    create(args.diagram,args.mapId)
  const {title,nodes,edges}=doc.diagram
  if(args.focusId!==undefined){
    if(![...nodes,...edges].some(n=>n.id===args.focusId))throw Error('聚焦目标不存在。')
  }
  const content=[{type:'text',text:title+' · '+nodes.length+' 个节点，'+edges.length+' 条连线'}]
  if(args.includeMermaid)content.push({type:'text',text:mermaid(doc.diagram)})
  return {content,structuredContent:doc,_meta:{uiAdvertised,focusId:args.focusId}}
}
const read=()=>({contents:[{uri,mimeType:resource.mimeType,text:page,_meta:resource._meta}]})
module.exports={tool,resource,call,read}
