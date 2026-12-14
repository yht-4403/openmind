// 直接调用项目 CLI，避免再起一个 Node 进程。
const fs=require('node:fs'),path=require('node:path')
try{
  const project=process.env.JC_MINDMAP_HOME||path.resolve(__dirname,'../../..')
  const cli=path.join(project,'scripts','cli.cjs')
  if(!fs.existsSync(cli))throw Error('请设置 JC_MINDMAP_HOME 指向 Open Mubu 项目目录。')
  const args=process.argv.slice(2)
  console.log(require(cli)(args[0]==='--help'?args:['draw',...args]))
}catch(e){console.error(e.message);process.exitCode=1}
