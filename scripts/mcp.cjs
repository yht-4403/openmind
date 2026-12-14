'use strict'
// 只开放内存绘图。协议消息占一行，标准输出只写 JSON-RPC。
const {render,layouts,themes}=require('../lib/index.cjs')
const {version}=require('../package.json')
const tool={
  name:'render_mindmap',description:'将已提炼的 Markdown 大纲绘成中文思维导图。一个 # 标题，## 分支，子项用缩进列表。只返回图片或 SVG，不读写用户文档。',
  inputSchema:{type:'object',additionalProperties:false,required:['outline'],properties:{
    outline:{type:'string',minLength:1,maxLength:131072},
    format:{type:'string',enum:['png','svg'],default:'png'},
    layout:{type:'string',enum:layouts,default:'right'},
    reading:{type:'string',enum:['plain','numbered'],default:'numbered'},
    theme:{type:'string',enum:themes,default:'暖纸'},
    scale:{type:'integer',minimum:1,maximum:3,default:2}
  }},
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true}
}
const supported=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
function start(){
  let state='new'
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
      return ok({protocolVersion:supported.includes(params.protocolVersion)?params.protocolVersion:supported[0],
        capabilities:{tools:{listChanged:false}},serverInfo:{name:'jc-mindmap',version}})
    }
    if(state!=='ready')return fail(id,-32002,'尚未初始化。')
    if(method==='tools/list')return ok({tools:[tool]})
    if(method!=='tools/call')return fail(id,-32601,'未知方法。')
    if(params?.name!==tool.name)return fail(id,-32602,'未知工具。')
    const a=params.arguments
    if(typeof a?.outline!=='string'||!a.outline.trim()||a.outline.length>131072||
      Object.keys(a).some(k=>!Object.hasOwn(tool.inputSchema.properties,k))||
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
