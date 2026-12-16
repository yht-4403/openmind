'use strict'
// UI 资源不包含任何图。每次工具调用只返回本次大纲的快照，不按图名跨会话缓存。
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {randomUUID,createHash}=require('node:crypto')
const {update}=require('../lib/live.cjs')

// 在进程启动时一次性装配模板、样式与脚本。同一个资源地址始终返回同一组文件。
const legacyUri='ui://jc-mindmap/view-v1.html'
const script=readFileSync(join(__dirname,'../src/mcp-app.js'),'utf8')
const page=require('../lib/viewer.cjs').html({script,embedded:true})
const digest=createHash('sha256').update(page).digest('hex').slice(0,16)
const uri='ui://jc-mindmap/view-'+digest+'.html'
const mimeType='text/html;profile=mcp-app'
const modes=['plain','numbered','guided']
const resource={
  name:'jc-mindmap',title:'openmind - 思维导图',uri,mimeType,
  _meta:{ui:{csp:{connectDomains:[],resourceDomains:[]},prefersBorder:true}}
}
const tool={
  name:'show_mindmap',title:'显示交互思维导图',
  description:require('../src/writing.js').guide+'从 Markdown 大纲生成独立的只读思维导图。可用 diagrams 在主题下嵌入关系图。支持 MCP Apps 的宿主可直接展开、缩放和聚焦分支。未显示图形时可读取返回的大纲。每次调用创建新快照。',
  inputSchema:{type:'object',additionalProperties:false,required:['outline'],properties:{
    outline:{type:'string',minLength:1,maxLength:131072},
    diagrams:{type:'array',maxItems:500,description:'按大纲从根主题 j1 起逐行编号。links 由子图节点 from 指向另一个主题 to 的子图。',items:{
      type:'object',required:['id','diagram'],additionalProperties:false,properties:{
        id:{type:'string'},diagram:require('../lib/diagram.cjs').schema,
        links:{type:'array',maxItems:80,items:{type:'object',required:['from','to'],additionalProperties:false,
          properties:{from:{type:'string'},to:{type:'string'}}}}
      }
    }},
    mapId:{type:'string',pattern:'^[-a-zA-Z0-9_]{1,80}$'},
    numberDepth:{type:'integer',minimum:0,maximum:17,default:3},
    guide:{oneOf:[{type:'string',enum:['branches','nodes']},{type:'integer',minimum:1,maximum:17}],default:'nodes'},
    reading:{type:'string',enum:modes,default:'numbered'}
  }},
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true},
  _meta:{ui:{resourceUri:uri,visibility:['model']},'ui/resourceUri':uri,'openai/outputTemplate':uri}
}
function advertised(capabilities){
  const types=capabilities?.extensions?.['io.modelcontextprotocol/ui']?.mimeTypes
  return Array.isArray(types)&&types.includes(mimeType)
}
function valid(a){
  try{require('../src/reading.js').options(a)}catch{return false}
  return typeof a?.outline==='string'&&a.outline.trim().length>0&&a.outline.length<=131072&&
    Object.keys(a).every(key=>Object.hasOwn(tool.inputSchema.properties,key))&&
    (a.reading===undefined||modes.includes(a.reading))&&
    (a.mapId===undefined||typeof a.mapId==='string'&&/^[-a-zA-Z0-9_]{1,80}$/.test(a.mapId))
}
function call(args,uiAdvertised){
  const snapshot=update(null,{mapId:randomUUID(),...args,baseVersion:0})
  const {tree}=snapshot
  const text=[tree.topic,...tree.children.map(n=>'- '+n.topic)].join('\n')
  return {content:[{type:'text',text}],structuredContent:snapshot,_meta:{uiAdvertised}}
}
function read(requested=uri){
  if(requested!==uri&&requested!==legacyUri)return null
  return {contents:[{uri:requested,mimeType,text:page,_meta:resource._meta}]}
}
module.exports={resource,tool,advertised,valid,call,read}
