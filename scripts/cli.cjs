#!/usr/bin/env node
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {save,link,read}=require('../lib/files.cjs')
const {themes}=require('../lib/index.cjs')
function run(args){
  let mode=args[0]
  if(mode==='--help'||mode==='help'||!mode)return [
    'Open Mubu · 在本地渲染 Markdown 大纲或 JSON',
    'open-mubu render 输入.md 输出.png [--layout right|both|left] [--theme 暖纸] [--scale 3]',
    'open-mubu link 输入.md 原文.md [--update 原图.jcmap.json] [--after 唯一标题 | --end]',
    '阅读模式 --reading plain|numbered|guided，--number-depth 0 至 17，--guide branches|nodes|1 至 17。',
    'open-mubu panel demo [--session demo]，其余面板命令见 panel --help',
    'open-mubu mcp',
    '输入文件用 - 可从标准输入读取。输出支持 PNG、SVG 和离线 HTML。',
    '配色可选 '+themes.join('、')
  ].join('\n')
  if(!['render','link','draw'].includes(mode))throw Error('请使用 render、link、mcp 或 --help。')
  const rest=args.slice(1),opts={},pos=[]
  const known=mode==='draw'?['note','out','layout','theme','scale','update','after','end']:
    mode==='link'?['layout','theme','update','after','end']:['layout','theme','scale']
  known.push('reading','number-depth','guide')
  while(rest.length){
    const key=rest.shift()
    if(!key.startsWith('--')){pos.push(key);continue}
    const name=key.slice(2)
    if(!known.includes(name)||name in opts)throw Error('无效或重复的参数 '+key)
    if(name==='end'){opts.end=true;continue}
    if(!rest.length||!rest[0]||rest[0].startsWith('--'))throw Error('参数缺少值 '+key)
    opts[name]=rest.shift()
  }
  if(opts['number-depth']!==undefined)opts.numberDepth=Number(opts['number-depth'])
  if(/^\d+$/.test(opts.guide))opts.guide=Number(opts.guide)
  if(opts.scale)opts.scale=Number(opts.scale)
  if(mode==='draw'){
    opts.reading??='numbered'
    if(pos.length||opts.note&&opts.out)throw Error('请只指定 --out 或 --note。')
    for(const f of [opts.note,opts.out,opts.update])if(f&&!path.isAbsolute(f))throw Error('请使用绝对路径。')
  }else if(pos.length!==2)throw Error('请指定输入与输出路径。')
  if(mode==='link'||opts.note){
    if(opts.scale!==undefined)throw Error('笔记图片使用默认高清倍率。')
    return JSON.stringify(link(read(pos[0]||'-'),opts.note||pos[1],opts))
  }
  if(opts.after||opts.update||opts.end)throw Error('请先指定目标笔记。')
  const text=read(pos[0]||'-')
  const target=opts.out||pos[1]||path.join(fs.mkdtempSync(path.join(os.tmpdir(),'jc-draw-')),'导图.png')
  return save(text,target,opts)
}
if(require.main===module){
  try{
    if(process.argv[2]==='mcp')require('./mcp.cjs').start()
    else if(process.argv[2]==='panel')require('./panel.cjs').run(process.argv.slice(3))
    else console.log(run(process.argv.slice(2)))
  }catch(e){console.error(e.message);process.exitCode=1}
}
module.exports=run
