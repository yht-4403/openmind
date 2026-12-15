'use strict'
const {execFileSync}=require('node:child_process')
const {randomUUID}=require('node:crypto')
const path=require('node:path')
const fs=require('node:fs'),os=require('node:os')
const root=fs.mkdtempSync(path.join(os.tmpdir(),'open-mubu-state-'))
process.env.OPEN_MUBU_STATE_DIR=root
process.once('exit',()=>fs.rmSync(root,{recursive:true,force:true}))
const cli=path.resolve(__dirname,'../scripts/panel.cjs')
const initial={baseVersion:0,outline:'# 旅行摄影\n## 路线\n- 选择机位\n## 拍摄\n- 全景\n- 近景\n## 整理\n- 挑选照片'}
function session(){
  const sessionId='test-'+randomUUID()
  function run(command,data,mapId){
    const args=[cli,command]
    if(mapId)args.push(mapId)
    try{
      return JSON.parse(execFileSync(process.execPath,args,{
        env:{...process.env,CODEX_THREAD_ID:sessionId},stdio:'pipe',encoding:'utf8',
        input:data?JSON.stringify(data):'',timeout:8000
      }))
    }catch(e){
      if(!e.stderr?.startsWith('{'))throw e
      const err=JSON.parse(e.stderr)
      throw Object.assign(Error(err.error),{code:err.code})
    }
  }
  return {
    sessionId,status:()=>run('status'),update:data=>run('update',data),get:mapId=>run('get',null,mapId),stop:()=>run('stop')
  }
}
module.exports={cli,initial,session}
