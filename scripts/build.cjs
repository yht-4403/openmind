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
if(require.main===module){
  const dist=path.join(__dirname,'../dist')
  fs.mkdirSync(dist,{recursive:true})
  fs.writeFileSync(path.join(dist,'open-mubu.html'),bundle())
  // 可直接双击的只读样例。仅打包公开示例，不读取本机会话。
  const example=JSON.stringify(require('../examples/coffee.cjs')()).replace(/</g,'\\u003c')
  const script="document.body.classList.remove('embedded');window.createMindmapView().update("+example+")"
  fs.writeFileSync(path.join(dist,'open-mubu-coffee.html'),require('../lib/viewer.cjs').html({embedded:true,script}))
}
