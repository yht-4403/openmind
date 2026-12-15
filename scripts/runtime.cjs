'use strict'
// 只在制作标准包时运行。摘要取自 Node.js 发布团队签名的 SHASUMS256.txt。
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {createHash}=require('node:crypto')
const {execFileSync}=require('node:child_process')
const version='v24.24.0'
const hashes={
  'darwin-arm64':'a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14',
  'darwin-x64':'584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272',
  'linux-arm64':'b6f6681e3560e4d61ffbcd6686e25640624276f4b6b28015647bbeee0fb9a5a8',
  'linux-x64':'dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937'
}
function targetName(target){
  if(!Object.hasOwn(hashes,target))throw Error('标准包支持 '+Object.keys(hashes).join('、'))
  return 'open-mubu-panel-standard-'+target
}
function includeRuntime(dest,target,local){
  targetName(target)
  const project='node-'+version+'-'+target
  const archive=project+'.tar.gz'
  const source='https://nodejs.org/dist/'+version+'/'+archive
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'open-mubu-node-'))
  try{
    const file=path.join(tmp,archive)
    if(local)fs.copyFileSync(path.join(local,archive),file)
    else execFileSync('curl',['--proto','=https','-fsSL','--retry','2','--max-time','600','-o',file,source],{stdio:'inherit'})
    const digest=createHash('sha256').update(fs.readFileSync(file)).digest('hex')
    if(digest!==hashes[target])throw Error('Node.js 发布包的 SHA-256 不匹配，已停止打包。')
    execFileSync('tar',['-xzf',file,'-C',tmp,project+'/bin/node',project+'/LICENSE'])
    const dir=path.join(dest,'runtime')
    fs.mkdirSync(path.join(dir,'bin'),{recursive:true})
    for(const name of ['bin/node','LICENSE']){
      const from=path.join(tmp,project,name)
      if(!fs.lstatSync(from).isFile())throw Error('运行环境缺少 '+name)
      fs.copyFileSync(from,path.join(dir,name),fs.constants.COPYFILE_EXCL)
    }
    fs.chmodSync(path.join(dir,'bin/node'),0o755)
    fs.writeFileSync(path.join(dir,'release.json'),JSON.stringify({version,target,source,sha256:digest},null,2)+'\n')
    const launcher=path.join(dest,'zhitu')
    const content=fs.readFileSync(launcher,'utf8')
    if(!/^edition=lite$/m.test(content))throw Error('找不到轻量版启动入口。')
    fs.writeFileSync(launcher,content.replace(/^edition=lite$/m,'edition='+target))
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
module.exports={includeRuntime,targetName,hashes,version}
