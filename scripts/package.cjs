// 使用公开文件白名单。源码包和轻量面板共用同一份面板清单。
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {execFileSync}=require('node:child_process')
const {parseArgs}=require('node:util')
const {includeRuntime,targetName}=require('./runtime.cjs')
const root=path.join(__dirname,'..')
const panelFiles=[
  'examples/coffee.cjs','examples/coffee.webp','examples/bakery.html','examples/refund.cjs','examples/alipay-refund.cjs',
  'DIAGRAMS.md','lib/diagram.cjs','lib/diagram-page.cjs','src/diagram-layout.js','src/diagram-files.js','src/diagram-view.js','src/diagram.css',
  'vendor/dagre/dagre.min.js','vendor/dagre/dagre.min.js.LEGAL.txt','vendor/dagre/LICENSE','vendor/dagre/graphlib-LICENSE',
  ...['flow','architecture','network','sequence','timeline','swimlane'].map(name=>'examples/diagrams/'+name+'.json'),
  'scripts/diagram-app.cjs','scripts/mcp.cjs','scripts/mcp-app.cjs','src/mcp-app.js','src/notes.js','lib/index.cjs','package.json',
  'zhitu','LICENSE','PANEL.md','scripts/panel.cjs','scripts/panel-server.cjs',
  'lib/layout.cjs','lib/picture.cjs','lib/live.cjs','lib/session.cjs','lib/viewer.cjs',
  'src/core.js','src/writing.js','src/reading.js','src/reading.css','src/branches.js','src/outline.js','src/finder.js','src/card.js','src/study.js','src/subdiagram.js','src/viewer.js','src/viewer.css','src/tips.js','src/editor-controls.js','src/editor.js','src/editor.css','src/panel-outline.js','src/panel-outline.css','src/panel.js'
]
const sourceFiles=[
  ...panelFiles,'README.md','GUIDE.md','API.md','UI-GUIDE.md','RELEASE.md','THIRD_PARTY.md',
  '.gitignore','package-lock.json','index.html',
  'skills/jc-mindmap-latest/SKILL.md','skills/jc-mindmap-latest/agents/openai.yaml','skills/jc-mindmap-latest/scripts/draw.cjs',
  ...['zh-TW','en','ja','ko'].map(lang=>'docs/'+lang+'/README.md'),
  'docs/readme/coffee-preview.webp','docs/readme/brand-day.svg','docs/readme/brand-night.svg','docs/readme/play.svg',
  ...['zh','tw','en','ja','ko'].flatMap(lang=>[
    'docs/readme/download-'+lang+'.svg',
    ...['day','night','small-day','small-night'].map(mode=>'docs/readme/map-'+lang+'-'+mode+'.svg')
  ]),
  'lib/graphics.cjs','lib/files.cjs','examples/tutorials.json',
  'scripts/cli.cjs','scripts/build.cjs','scripts/package.cjs','scripts/runtime.cjs',
  'scripts/render.cjs','scripts/link.cjs','scripts/serve.cjs','scripts/readme-examples.cjs','scripts/readme-motion.cjs','scripts/editor-motion.cjs','scripts/promo-stage.js','scripts/promo-chat.cjs','scripts/promo-bakery.cjs','scripts/promo-audio.cjs','scripts/refund-motion.cjs',
  'src/app.js','src/sidebar.js','src/scroll.js','src/folder.js','src/controls.js',
  'src/style.css','examples/preview.svg','examples/旅行摄影.md','examples/导图用法.md',
  'vendor/mind-elixir/LICENSE','vendor/mind-elixir/MindElixir.css','vendor/mind-elixir/MindElixir.iife.js',
  ...['wheel.test','diagram','diagram.test','api.test','branches.test','notes.test','outline.test','readme.test','live.test','release.test',
    'browser','rail','precision','editor','reading','vault','mcp-app','mcp-app-fixture','mcp-app.test',
    'finder','cards','subdiagram','study','lecture','panel-outline','reading-panel','panel','panel-fixture','panel.test'].map(name=>'tests/'+name+'.cjs')
]
function copy(dest,panel,target,local){
  if(target)targetName(target)
  if(fs.existsSync(dest))throw Error('请提供尚不存在的输出目录。')
  const files=panel?panelFiles:sourceFiles
  for(const name of files){
    if(!fs.lstatSync(path.join(root,name)).isFile())throw Error('缺少普通文件 '+name)
  }
  for(const name of files){
    const target=path.join(dest,name)
    fs.mkdirSync(path.dirname(target),{recursive:true})
    fs.copyFileSync(path.join(root,name),target,fs.constants.COPYFILE_EXCL)
  }
  fs.chmodSync(path.join(dest,'zhitu'),0o755)
  if(target)includeRuntime(dest,target,local)
}
function zip(dest,panel,target,local){
  if(fs.existsSync(dest))throw Error('同名文件已存在，请指定新的压缩包路径。')
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'open-mubu-pack-'))
  const folder=target?targetName(target):panel?'open-mubu-panel':'open-mubu'
  try{
    copy(path.join(tmp,folder),panel,target,local)
    const archive=path.join(tmp,'archive.zip')
    execFileSync('zip',['-X','-q','-r',archive,folder],{cwd:tmp})
    fs.mkdirSync(path.dirname(dest),{recursive:true})
    fs.copyFileSync(archive,dest,fs.constants.COPYFILE_EXCL)
    console.log(path.resolve(dest))
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
if(require.main===module){
  const {values,positionals}=parseArgs({options:{
    panel:{type:'boolean'},zip:{type:'boolean'},standard:{type:'string'},archives:{type:'string'}
  },allowPositionals:true})
  const target=values.standard==='host'?process.platform+'-'+process.arch:values.standard
  if(target!==undefined)targetName(target)
  if((values.archives&&!target)||(target&&values.panel)||positionals.length>1||(!positionals.length&&(!target||!values.zip)))
    throw Error('用法  node scripts/package.cjs [--panel | --standard host或平台名] [--archives 压缩包目录] [--zip] 输出位置')
  const dest=positionals[0]||path.join(root,'dist',targetName(target)+'.zip')
  if(values.zip)zip(dest,!!target||values.panel,target,values.archives)
  else copy(dest,!!target||values.panel,target,values.archives)
}
module.exports={copy,panelFiles,sourceFiles}
