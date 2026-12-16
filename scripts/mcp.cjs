'use strict'
// 只开放内存绘图。协议消息占一行，标准输出只写 JSON-RPC。
const {render,layouts,themes}=require('../lib/index.cjs')
const {version}=require('../package.json')
const app=require('./mcp-app.cjs')
const diagrams=require('./diagram-app.cjs')
const writing=require('../src/writing.js')
const tool={
  name:'render_mindmap',description:writing.guide+'将已提炼的 Markdown 大纲绘成中文思维导图。一个 # 标题，## 分支，子项用缩进列表。只返回图片或 SVG，不读写用户文档。',
  inputSchema:{type:'object',additionalProperties:false,required:['outline'],properties:{
    outline:{type:'string',minLength:1,maxLength:131072},
    format:{type:'string',enum:['png','svg'],default:'png'},
    layout:{type:'string',enum:layouts,default:'right'},
    numberDepth:{type:'integer',minimum:0,maximum:17,default:3},
    reading:{type:'string',enum:['plain','numbered'],default:'numbered'},
    theme:{type:'string',enum:themes,default:'素页'},
    scale:{type:'integer',minimum:1,maximum:3,default:2}
  }},
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true}
}
const supported=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
function start({interactiveOnly=false}={}){
  let state='new',uiAdvertised=false
  const send=body=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...body})+'\n')
  const fail=(id,code,message)=>send({id,error:{code,message}})
  function dispatch(line){
    let req
    try{req=JSON.parse(line)}catch{return fail(null,-32700,'消息不是有效 JSON。')}
    if(req?.jsonrpc!=='2.0'||typeof req.method!=='string'){
      if(req?.jsonrpc==='2.0'&&('result' in req||'error' in req))return
      return fail(null,-32600,'无效请求。')
    }
    const {id,method,params={}}=req
    if(id===undefined){
      if(method==='notifications/initialized'&&state==='waiting')state='ready'
      return
    }
    if(!['number','string'].includes(typeof id))return fail(null,-32600,'无效请求编号。')
    const ok=result=>send({id,result})
    if(method==='ping')return ok({})
    if(method==='initialize'){
      if(typeof params?.protocolVersion!=='string')return fail(id,-32602,'缺少协议版本。')
      state='waiting'
      uiAdvertised=app.advertised(params.capabilities)
      return ok({protocolVersion:supported.includes(params.protocolVersion)?params.protocolVersion:supported[0],
        capabilities:{tools:{listChanged:false},prompts:{listChanged:false},resources:{listChanged:false,subscribe:false}},serverInfo:{name:'open-mubu',title:'openmind - 思维导图',version}})
    }
    if(state!=='ready')return fail(id,-32002,'尚未初始化。')
    if(method==='prompts/list')return ok({prompts:[{
      name:'write_outline',description:'把材料写成 openmind 能直接读取的 Markdown 大纲，默认直述讲解。',
      arguments:[{name:'style',description:'direct 直述讲解或 brief 精简提纲',required:false}]
    },{name:'write_html',description:'为本机面板的一个节点生成可粘贴的 HTML 和独立样式。'}]})
    if(method==='prompts/get'){
      if(params?.name==='write_html')return ok({messages:[{role:'user',content:{type:'text',text:writing.htmlPrompt}}]})
      if(params?.name!=='write_outline')return fail(id,-32602,'未知写作指令。')
      try{return ok({messages:[{role:'user',content:{type:'text',text:writing.prompt(params.arguments?.style)}}]})}
      catch(e){return fail(id,-32602,e.message)}
    }
    if(method==='tools/list')return ok({tools:interactiveOnly?[app.tool,diagrams.tool]:[tool,app.tool,diagrams.tool]})
    if(method==='resources/list')return ok({resources:[app.resource,diagrams.resource]})
    if(method==='resources/templates/list')return ok({resourceTemplates:[]})
    if(method==='resources/read'){
      const page=params?.uri===diagrams.resource.uri?diagrams.read():params?.uri&&app.read(params.uri)
      return page?ok(page):fail(id,-32002,'找不到该资源。')
    }
    if(method!=='tools/call')return fail(id,-32601,'未知方法。')
    if(params?.name===app.tool.name){
      if(!app.valid(params.arguments))return fail(id,-32602,'请检查大纲、图 ID 和阅读模式。')
      try{return ok(app.call(params.arguments,uiAdvertised))}
      catch(e){return ok({isError:true,content:[{type:'text',text:e.message}]})}
    }
    if(params?.name===diagrams.tool.name){
      try{return ok(diagrams.call(params.arguments,uiAdvertised))}
      catch(e){return ok({isError:true,content:[{type:'text',text:e.message}]})}
    }
    if(interactiveOnly||params?.name!==tool.name)return fail(id,-32602,'未知工具。')
    const a=params.arguments
    if(typeof a?.outline!=='string'||!a.outline.trim()||a.outline.length>131072||
      Object.keys(a).some(k=>!Object.hasOwn(tool.inputSchema.properties,k))||
      a.numberDepth!==undefined&&(!Number.isInteger(a.numberDepth)||a.numberDepth<0||a.numberDepth>17)||
      a.format!==undefined&&!['png','svg'].includes(a.format)||
      a.reading!==undefined&&!['plain','numbered'].includes(a.reading)||
      a.layout!==undefined&&!layouts.includes(a.layout)||a.theme!==undefined&&!themes.includes(a.theme)||
      a.scale!==undefined&&![1,2,3].includes(a.scale))return fail(id,-32602,'请检查大纲、格式、配色、布局、阅读模式和倍率。')
    try{
      const data=render(a.outline,{reading:'numbered',scale:2,...a})
      if(data.length>8*1024*1024)throw Error('输出过大，请拆分大纲或降低倍率。')
      return ok({content:[typeof data==='string'?{type:'text',text:data}:{type:'image',mimeType:'image/png',data:data.toString('base64')}]})
    }catch(e){return ok({isError:true,content:[{type:'text',text:e.message}]})}
  }
  let partial='',skip=false
  process.stdin.setEncoding('utf8')
  process.stdin.on('data',chunk=>{
    const parts=chunk.split('\n')
    for(let i=0;i<parts.length;i++){
      if(!skip)partial+=parts[i]
      if(partial.length>1024*1024){skip=true;partial=''}
      if(i===parts.length-1)continue
      if(skip)fail(null,-32600,'消息过长。')
      else if(partial.trim())dispatch(partial)
      skip=false;partial=''
    }
  })
}
module.exports={start}
