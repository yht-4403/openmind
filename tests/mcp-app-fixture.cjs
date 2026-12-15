const {execFileSync}=require('node:child_process')
const path=require('node:path')

const {uri}=require('../scripts/mcp-app.cjs').resource
const mimeType='text/html;profile=mcp-app'
const capabilities={extensions:{'io.modelcontextprotocol/ui':{mimeTypes:[mimeType]}}}
const sample={outline:'# 旅行摄影\n## 出发前\n- 查天气\n## 到现场\n- 拍全景',mapId:'travel'}
const call=(args=sample)=>['tools/call',{name:'show_mindmap',arguments:args}]
function exchange(requests,caps=capabilities){
  let id=0
  const request=([method,params])=>({jsonrpc:'2.0',method,params,id:++id})
  const messages=[request(['initialize',{protocolVersion:'2025-11-25',capabilities:caps,
    clientInfo:{name:'test',version:'1'}}]),{jsonrpc:'2.0',method:'notifications/initialized'},...requests.map(request)]
  const output=execFileSync(process.execPath,[path.resolve(__dirname,'../scripts/cli.cjs'),'mcp'],{
    encoding:'utf8',input:messages.map(m=>JSON.stringify(m)).join('\n')+'\n',timeout:8000
  })
  return output.trim().split('\n').map(s=>JSON.parse(s))
}
module.exports={uri,mimeType,sample,call,exchange}
