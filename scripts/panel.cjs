#!/usr/bin/env node
'use strict'
const {parseArgs}=require('node:util')
const {createHash}=require('node:crypto')
const {spawn}=require('node:child_process')
const fs=require('node:fs')
const http=require('node:http')
const path=require('node:path')
const {serve,read}=require('./panel-server.cjs')

const {repository,unpack,maxBytes}=require('../lib/session.cjs')
const usage=`用法  node scripts/panel.cjs <命令> [--session 名称]
  demo                 首次创建示例图，再次运行返回原地址
  gallery              在同一面板中浏览六张示例图
  example 类型         打开 flow、architecture、network、sequence、timeline、swimlane 退款示例
  coffee               打开带配图和 HTML 问答的咖啡定价案例
  refund [alipay]      打开退款核对案例，指定 alipay 查看用券订单分次退款示例
  tutorial             创建或打开 openmind 入门教程
  prompt [风格]        输出 AI 写作指令，默认 direct，可选 brief
  prompt html          输出节点 HTML 的内容和排版指令
  schema               输出关系图 JSON Schema
  transform            从标准输入读取 document、baseVersion 和 ops，离线输出新版本
  import 文件          导入 JSON 原稿，不覆盖同名图
  export 文件 [图ID]   导出 json、mmd、md、svg、drawio，文件名 - 表示只输出 JSON
  mcp                  启动只读交互图 MCP 服务
  update               从标准输入读取大纲或节点操作
  get [图ID]           继续上次阅读并返回图和本机地址，默认图 ID 为 main
  status [图ID]        查看连接数、会话用量和最近的绘制回执
  --compact            只返回附件摘要，适用于 get、demo、update、restore
  focus 节点ID [图ID]   自动展开路径并聚焦，内容版本不变
  save 文件 [图ID]     写入新的本地备份，不覆盖已有文件
  restore 文件         从备份恢复，拒绝覆盖当前会话的同名图
  stop                 关闭本会话，保留本机存档
  serve                前台运行服务
Codex 默认使用当前对话。在普通终端请指定 --session demo。`

function endpoint(session){
  if(typeof process.getuid!=='function')throw Error('本机面板需要 macOS 或 Linux。')
  if(!session?.trim())throw Error('请指定 --session 或设置 CODEX_THREAD_ID。')
  const key=createHash('sha256').update(JSON.stringify([process.env.CODEX_HOME||'',session])).digest('hex').slice(0,32)
  const dir=path.join('/tmp','jc-mindmap-'+process.getuid())
  fs.mkdirSync(dir,{mode:0o700,recursive:true})
  const info=fs.lstatSync(dir)
  if(!info.isDirectory()||info.uid!==process.getuid()||(info.mode&0o077)!==0)throw Error('会话目录须仅限当前用户访问。')
  return path.join(dir,key+'.sock')
}
function request(socketPath,command,body,compact){
  return new Promise((resolve,reject)=>{
    const req=http.request({socketPath,path:'/'+command,method:'POST',agent:false,headers:compact?{'X-Map-Compact':'1'}:{}},async res=>{
      try{
        const result=await read(res,maxBytes+1024)
        if(res.statusCode!==200)throw Object.assign(Error(result.error),{code:result.code})
        resolve(result)
      }catch(e){reject(e)}
    })
    req.on('error',reject)
    req.setTimeout(5000,()=>req.destroy(Error('本地 openmind 服务未响应。')))
    req.end(JSON.stringify(body))
  })
}
function start(session){
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[__filename,'serve'],{
      env:{...process.env,CODEX_THREAD_ID:session},detached:true,stdio:['ignore','ignore','ignore','ipc']
    })
    child.once('error',reject)
    child.once('exit',()=>reject(Error('本地 openmind 服务未能启动。')))
    child.once('message',message=>{
      child.disconnect()
      child.unref()
      if(message.error&&message.code!=='EADDRINUSE')reject(Error(message.error))
      else resolve()
    })
  })
}
async function connect(session,command,body,compact){
  const socket=endpoint(session)
  const previous=fs.lstatSync(socket,{throwIfNoEntry:false})
  try{return await request(socket,command,body,compact)}
  catch(e){
    if(!['ECONNREFUSED','ENOENT'].includes(e.code))throw e
    // 如果服务异常退出，只清理同一个已断开的会话套接字。
    if(e.code==='ECONNREFUSED'&&previous?.isSocket()&&fs.lstatSync(socket,{throwIfNoEntry:false})?.ino===previous.ino)
      fs.unlinkSync(socket)
    if(command==='stop')return {stopped:false}
    const saved=repository(socket).exists()
    if(!saved&&command!=='restore'&&command!=='gallery'&&(command!=='update'||body.baseVersion!==0))
      throw Object.assign(Error('本会话没有运行中的 openmind 服务，请先发送初始大纲。'),{code:'NO_SESSION'})
    if(!saved&&command==='update')require('../lib/live.cjs').update(null,body) // 避免无效请求留下空进程
    await start(session)
    return request(socket,command,body,compact)
  }
}
async function main(args){
  const {positionals,values}=parseArgs({args,options:{session:{type:'string'},compact:{type:'boolean'},help:{type:'boolean'}},allowPositionals:true})
  if(values.help||!positionals.length){console.log(usage);return}
  const [command,arg,id]=positionals
  const count={refund:[1,2],coffee:[1],tutorial:[1],prompt:[1,2],transform:[1],gallery:[1],example:[2],import:[2],export:[2,3],schema:[1],demo:[1],update:[1],get:[1,2],status:[1,2],focus:[2,3],save:[2,3],restore:[2],stop:[1],serve:[1]}
  if(!Object.hasOwn(count,command)||!count[command].includes(positionals.length))throw Error(usage)
  const session=values.session??process.env.CODEX_THREAD_ID
  const call=(method,body)=>connect(session,method,body,values.compact||command==='coffee'||command==='refund')
  if(command==='prompt'){
    const writing=require('../src/writing.js')
    console.log(arg==='html'?writing.htmlPrompt:writing.prompt(arg))
    return
  }
  if(command==='transform'){
    const request=await read(process.stdin,2*1024*1024)
    const {document,...patch}=request
    const api=require('../lib/diagram.cjs')
    const previous=api.snapshot(document)
    return api.update(previous,{mapId:previous.mapId,...patch})
  }
  if(command==='schema')return require('../lib/diagram.cjs').documentSchema
  if(command==='gallery')return call('gallery',{})
  if(command==='refund'){
    if(arg!==undefined&&arg!=='alipay')throw Error('可用示例为 refund 或 refund alipay。')
    const {mapId,outline,diagrams,complete}=arg?require('../examples/alipay-refund.cjs'):require('../examples/refund.cjs')
    try{
      if(complete)return await call('restore',complete())
      return await call('update',{mapId,outline,diagrams,baseVersion:0,numberDepth:1})
    }
    catch(e){
      if(e.code!=='CONFLICT')throw e
      return call('get',{mapId})
    }
  }
  if(command==='example'||command==='coffee'){
    if(command==='example'&&!require('../lib/diagram.cjs').types.includes(arg))throw Error('请选择支持的关系图类型。')
    const sample=command==='coffee'?require('../examples/coffee.cjs')():require('../examples/diagrams/'+arg+'.json')
    try{return await call('restore',sample)}
    catch(e){
      if(e.code!=='CONFLICT')throw e
      return call('get',{mapId:sample.mapId})
    }
  }
  if(command==='export'){
    const {format,mapId,version,diagram}=await call('get',{mapId:id??'main'})
    if(!diagram)throw Error('export 用于关系图。大纲导图请使用 save。')
    const doc={format,mapId,version,diagram}
    if(arg==='-')return doc
    const ext=path.extname(arg).slice(1).toLowerCase()
    const raw=require('../lib/diagram.cjs').render(doc,ext)
    fs.writeFileSync(arg,raw+'\n',{mode:0o600,flag:'wx'})
    return {file:path.resolve(arg),mapId,version}
  }
  if(command==='serve'){
    await serve(endpoint(session))
    if(process.send)process.send({ready:true})
    else console.log('openmind 服务已启动，按 Ctrl+C 停止。')
    return
  }
  if(command==='demo'||command==='tutorial'){
    const mapId=command
    try{
      return await call('update',{mapId,baseVersion:0,
        outline:command==='tutorial'?require('../src/writing.js').tutorial:'# 旅行摄影\n## 出发前\n- 查天气\n- 选机位\n## 到现场\n- 拍全景\n- 拍细节\n## 选片\n- 去掉重复画面'})
    }catch(e){
      if(e.code!=='CONFLICT')throw e
      return call('get',{mapId})
    }
  }
  if(command==='focus')return call('focus',{mapId:id??'main',focusId:arg})
  if(command==='save'){
    const data=unpack(await call('get',{mapId:id??'main',bundle:true}))
    const bytes=JSON.stringify(data.diagram?data:{format:'open-mubu/live-1',...data})+'\n'
    fs.writeFileSync(arg,bytes,{flag:'wx',mode:0o600})
    return {file:path.resolve(arg),mapId:data.mapId,version:data.version}
  }
  if(command==='restore'||command==='import'){
    const stat=fs.lstatSync(arg)
    if(!stat.isFile()||stat.size>maxBytes)throw Error('备份应为不超过 32 MB 的普通文件。')
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(arg))
    return call('restore',unpack(JSON.parse(raw)))
  }
  if(command==='update')return call('update',{mapId:'main',...await read(process.stdin,2*1024*1024)})
  return call(command,{mapId:arg??'main'})
}
function run(args){
  if(args.length===1&&args[0]==='mcp')return require('./mcp.cjs').start({interactiveOnly:true})
  main(args).then(result=>{if(result)console.log(JSON.stringify(result))}).catch(e=>{
    const error={error:e.message,code:e.code}
    if(process.send)process.send(error)
    else console.error(JSON.stringify(error))
    process.exitCode=1
  })
}
if(require.main===module)run(process.argv.slice(2))
module.exports={run}
