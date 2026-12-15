'use strict'
const outline=require('../src/outline.js'),core=require('../src/core.js')
const {source}=require('../src/notes.js')
const layouts=['right','both','left']
function parse(input){
  if(Buffer.isBuffer(input))input=input.toString('utf8')
  if(typeof input==='string'){
    if(Buffer.byteLength(input)>outline.limits.file)throw Error('大纲超过 512 KB。')
    if(input.trimStart().startsWith('{'))input=JSON.parse(input)
    else return outline.fromPaste(input)
  }
  return outline.normalize(input)
}
function prepare(input,options={}){
  const tree=parse(input),folded=[]
  function walk(n){
    if(/[\x00-\x08\x0B\x0C\x0E-\x1F]/u.test(n.topic))throw Error('主题含有不可见的控制字符。')
    if(n!==tree&&n.expanded===false&&n.children.length)folded.push(n.id)
    n.children.forEach(walk)
  }
  walk(tree)
  const theme=typeof options.theme==='string'?core.themes.findIndex(t=>t[0]===options.theme):options.theme??3
  const layout=typeof options.layout==='string'?layouts.indexOf(options.layout):options.layout??0
  if(!Number.isInteger(theme)||!core.themes[theme])throw Error('请选择已有的配色。')
  if(!Number.isInteger(layout)||!layouts[layout])throw Error('布局应为 right、left 或 both。')
  if(options.background!=null&&!/^#[a-f0-9]{6}$/i.test(options.background))throw Error('背景色需要六位十六进制值。')
  const reading=options.reading??'plain'
  if(!['plain','numbered','guided'].includes(reading))throw Error('阅读模式应为 plain、numbered 或 guided。')
  require('../src/reading.js').options(options)
  const style=source({reading,numberDepth:options.numberDepth,guide:options.guide,text:outline.stringify(tree),theme,layout,background:options.background,folded:options.folded??folded})
  return {tree,style}
}
function render(input,options={}){
  const {format='png',scale=3}=options
  if(!['png','svg','html'].includes(format))throw Error('请指定 png、svg 或 html。')
  if(!Number.isFinite(scale)||scale<1||scale>4)throw Error('倍率范围为 1 至 4。')
  const {tree,style}=prepare(input,options)
  if(format==='html')return require('../scripts/build.cjs')(style.text,style)
  return require('./graphics.cjs')(tree,style,format,scale)
}
module.exports={diagrams:require('./diagram.cjs'),parse,render,prepare,stringify:outline.stringify,themes:core.themes.map(t=>t[0]),layouts}
