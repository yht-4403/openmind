// 所有写入仅供本地命令调用。MCP 和纯绘图 API 都不接收文件路径。
const fs=require('node:fs'),path=require('node:path')
const {randomBytes,createHash}=require('node:crypto')
const N=require('../src/notes.js'),O=require('../src/outline.js')
const {render,prepare}=require('./index.cjs')
const sha=buf=>createHash('sha256').update(buf).digest('hex')
function read(file,max=O.limits.file){
  if(file!=='-'){
    const stat=fs.lstatSync(file)
    if(!stat.isFile()||stat.size>max)throw Error('请选择大小合适的普通文件。')
  }
  const raw=fs.readFileSync(file==='-'?0:file)
  if(raw.length>max)throw Error('输入内容过长。')
  return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw)
}
function save(input,file,options){
  const format=path.extname(file).slice(1).toLowerCase()
  if(fs.existsSync(file))throw Error('目标已存在，请更换输出文件名。')
  fs.writeFileSync(file,render(input,{...options,format}),{flag:'wx'})
  return path.resolve(file)
}
// 先准备同目录临时文件，核对原始内容后再替换。多文件操作失败时仅回退本次尚未被改动的文件。
function commit(items){
  const done=[],pending=[]
  function check(file,before){
    if(before==null)return
    const stat=fs.lstatSync(file)
    if(!stat.isFile()||stat.size!==before.length||!fs.readFileSync(file).equals(before))throw Error('文件已在外部更新，停止写入。')
  }
  try{
    for(const item of items){
      const {file,data,before}=item
      if(before==null){
        fs.writeFileSync(file,data,{flag:'wx'});done.push(item);continue
      }
      check(file,before)
      const temp=file+'.'+randomBytes(8).toString('hex')+'.tmp'
      fs.writeFileSync(temp,data,{flag:'wx',mode:fs.statSync(file).mode&0o777})
      pending.push(temp)
      check(file,before)
      fs.renameSync(temp,file)
      done.push(item)
    }
  }catch(error){
    for(const {file,before,data} of done.reverse()){
      try{
        check(file,data)
        if(before==null)fs.unlinkSync(file)
        else fs.writeFileSync(file,before)
      }catch{error.message+=' 请检查未能恢复的文件 '+path.basename(file)}
    }
    throw error
  }finally{for(const file of pending)try{fs.unlinkSync(file)}catch{}}
}
function link(input,article,opts={}){
  const note=path.resolve(article),name=path.basename(note)
  if(!N.noteName(name)||!fs.lstatSync(note).isFile())throw Error('请选择现有 Markdown 笔记。')
  const dir=path.join(path.dirname(note),'assets')
  if(fs.existsSync(dir)&&!fs.lstatSync(dir).isDirectory())throw Error('assets 必须是普通目录。')
  const articleText=opts.end||opts.after!=null?read(note,5*1024*1024):null
  if(opts.end&&opts.after!=null)throw Error('请只选一个插入位置。')
  let old,raw,base,previous
  if(opts.update){
    const f=path.resolve(opts.update)
    if(path.dirname(f)!==dir||!f.endsWith(N.suffix))throw Error('请选择同级 assets 中的导图源文件。')
    base=path.basename(f,N.suffix)
    if(!/^[\p{L}\p{N}._-]+-[a-f0-9]{12}$/u.test(base))throw Error('配图文件名不正确。')
    raw=read(f,2*1024*1024)
    old=N.unpack(raw)
    if(old.note!==name)throw Error('这张图属于另一篇笔记。')
    const img=path.join(dir,base+'.png')
    if(!fs.lstatSync(img).isFile())throw Error('找不到原始图片。')
    previous=fs.readFileSync(img)
    if(sha(previous)!==old.pngSha256)throw Error('PNG 在外部被修改过，已停止更新。')
  }
  const {tree,style}=prepare(input,{reading:opts.reading??old?.map.reading,theme:opts.theme??old?.map.theme,layout:opts.layout??old?.map.layout,
    numberDepth:opts.numberDepth??old?.map.numberDepth,guide:opts.guide??old?.map.guide,
    background:opts.theme==null?old?.map.background:null})
  if(old?.map.text===style.text&&old.map.folded)style.folded=old.map.folded
  base??=N.stem(tree.topic,randomBytes(6).toString('hex'))
  const image=path.join(dir,base+'.png'),source=path.join(dir,base+N.suffix)
  let inserted=false,body
  if(articleText!=null&&!N.embedded(articleText,base)){
    let point=-1
    if(opts.after!=null){
      const matches=N.blocks(articleText).filter(b=>b.level&&b.label===opts.after)
      if(matches.length!==1)throw Error('请指定唯一的小标题，未写入任何内容。')
      point=matches[0].end
    }
    body=N.insert(articleText,tree.topic,base,point)
    inserted=body!==articleText
  }
  const data=render(tree,{...style,format:'png'})
  const meta=N.serialize(style,name,sha(data))
  const writes=[{file:image,data,before:previous},{file:source,data:Buffer.from(meta),before:raw?Buffer.from(raw):null}]
  if(inserted)writes.push({file:note,data:Buffer.from(body),before:Buffer.from(articleText)})
  if(!fs.existsSync(dir))fs.mkdirSync(dir)
  commit(writes)
  return {image,source,markdown:N.ref(tree.topic,base),updated:!!old,inserted}
}
module.exports={read,save,link}
