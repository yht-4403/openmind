// 仅复制公开源码到指定空目录，避免将导出样图、测试数据和本机文档带入。
const fs=require('node:fs')
const path=require('node:path')
const dest=process.argv[2]
if(!dest||fs.existsSync(dest))throw Error('请提供尚不存在的输出目录')
const files=['LICENSE','README.md','GUIDE.md','scripts/readme-motion.cjs','API.md','UI-GUIDE.md','RELEASE.md','THIRD_PARTY.md','.gitignore','package.json','package-lock.json','index.html',
  'skills/jc-mindmap-latest/SKILL.md','skills/jc-mindmap-latest/agents/openai.yaml','skills/jc-mindmap-latest/scripts/draw.cjs',
  'scripts/readme-examples.cjs','tests/readme.test.cjs',
  ...['zh-TW','en','ja','ko'].map(lang=>'docs/'+lang+'/README.md'),
  'docs/readme/brand-day.svg','docs/readme/brand-night.svg','docs/readme/play.svg',
  ...['zh','tw','en','ja','ko'].flatMap(lang=>[
    'docs/readme/download-'+lang+'.svg',
    ...['day','night','small-day','small-night'].map(mode=>'docs/readme/map-'+lang+'-'+mode+'.svg')
  ]),
  'src/core.js','src/branches.js','lib/index.cjs','lib/graphics.cjs','lib/layout.cjs','lib/files.cjs',
  'scripts/cli.cjs','scripts/mcp.cjs','tests/reading.cjs','tests/editor.cjs','tests/api.test.cjs','tests/branches.test.cjs',
  'src/app.js','src/sidebar.js','src/scroll.js','src/folder.js','src/notes.js','tests/notes.test.cjs','tests/vault.cjs','tests/rail.cjs','tests/precision.cjs','src/controls.js','src/editor.js','src/outline.js','src/style.css',
  'scripts/build.cjs','scripts/package.cjs','scripts/render.cjs','scripts/link.cjs','scripts/serve.cjs',
  'tests/browser.cjs','tests/outline.test.cjs','examples/preview.svg','examples/旅行摄影.md','examples/导图用法.md',
  'vendor/mind-elixir/LICENSE','vendor/mind-elixir/MindElixir.css','vendor/mind-elixir/MindElixir.iife.js']
for(const name of files){
  const target=path.join(dest,name)
  fs.mkdirSync(path.dirname(target),{recursive:true})
  fs.copyFileSync(path.join(__dirname,'..',name),target,fs.constants.COPYFILE_EXCL)
}
