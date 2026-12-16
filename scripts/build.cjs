// 打包时把指定的单篇大纲和依赖嵌入网页。导图内容不能结束 script 标签。
const fs=require('node:fs')
const path=require('node:path')
const {randomUUID}=require('node:crypto')
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')
function bundle(text,style={}){
  let html=read('index.html')
    .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>'<style>'+read(file)+'</style>')
    .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>'+read(file).replace(/<\/script/gi,'<\\/script')+'</script>')
  if(text){
    const doc=JSON.stringify({text,theme:3,layout:0,...style}).replace(/</g,'\\u003c')
    html=html.replace('</head>',()=>'<script type="application/json" id="seed" data-key="'+randomUUID()+'">'+doc+'</script></head>')
  }
  return html
}
module.exports=bundle
function standalone(doc){
  const example=JSON.stringify(doc).replace(/</g,'\\u003c')
  const script="document.body.classList.remove('embedded');window.createMindmapView().update("+example+")"
  return require('../lib/viewer.cjs').html({embedded:true,script})
}
async function main(){
  const dist=path.join(__dirname,'../dist')
  fs.mkdirSync(dist,{recursive:true})
  const editor=bundle()
  for(const name of ['openmind.html','open-mubu.html'])fs.writeFileSync(path.join(dist,name),editor)
  // 可直接双击的只读样例。仅打包公开示例，不读取本机会话。
  const coffee=standalone(require('../examples/coffee.cjs')())
  for(const name of ['openmind-coffee.html','open-mubu-coffee.html'])fs.writeFileSync(path.join(dist,name),coffee)
  if(process.argv.includes('--refund')){
    const {mapId,outline,diagrams}=require('../examples/refund.cjs')
    const doc=require('../lib/live.cjs').update(null,{mapId,outline,diagrams,baseVersion:0,numberDepth:1})
    fs.writeFileSync(path.join(dist,'openmind-refund.html'),standalone(doc))
  }
  if(process.argv.includes('--alipay')){
    const complete=require('../examples/alipay-refund.cjs').complete()
    fs.writeFileSync(path.join(dist,'openmind-alipay-refund.html'),standalone(complete))
  }
  if(process.argv.includes('--bakery')){
    const browser=await require('playwright-core').chromium.launch({channel:'chrome',headless:true})
    try{
      const bakery=await require('./promo-bakery.cjs').example(browser)
      fs.writeFileSync(path.join(dist,'openmind-bakery.html'),standalone(bakery))
    }finally{await browser.close()}
  }
}
if(require.main===module)main().catch(err=>{console.error(err);process.exitCode=1})
