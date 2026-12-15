// 纯文本处理在浏览器和本地脚本之间共用。所有位置都以原字符串为准。
(function(api){
  if(typeof module!=='undefined')module.exports=api
  else window.Notes=api
})((()=>{
  const suffix='.jcmap.json'
  const noteName=s=>typeof s==='string'&&!/[\\/\0]/.test(s)&&!s.startsWith('.')&&/\.md$/i.test(s)
  const skip=name=>name.startsWith('.')||['node_modules','vendor','API-Key','dist','__pycache__'].includes(name)
  const safe=s=>s.normalize('NFC').replace(/[^\p{L}\p{N}._-]+/gu,'-').replace(/^[-_.]+|[-_.]+$/g,'').slice(0,40)||'导图'
  const stem=(title,id)=>safe(title)+'-'+id
  function source(doc){
    const {text,theme,layout,background,folded}=doc
    const result={text,theme,layout}
    if(['numbered','guided'].includes(doc.reading))result.reading=doc.reading
    if(Number.isInteger(doc.numberDepth)&&doc.numberDepth>=0&&doc.numberDepth<=17)result.numberDepth=doc.numberDepth
    if(['branches','nodes'].includes(doc.guide)||Number.isInteger(doc.guide)&&doc.guide>=1&&doc.guide<=17)result.guide=doc.guide
    if(/^#[a-f\d]{6}$/i.test(background))result.background=background
    if(Array.isArray(folded))result.folded=folded.filter(v=>/^j\d+$/.test(v))
    return result
  }
  function serialize(doc,note,sha){
    if(!noteName(note))throw Error('请选择 Markdown 笔记。')
    return JSON.stringify({version:1,note,pngSha256:sha,map:source(doc)},null,2)+'\n'
  }
  function unpack(raw){
    const d=JSON.parse(raw)
    if(d.version!==1||!noteName(d.note)||typeof d.map?.text!=='string'||
      !Number.isInteger(d.map.layout)||d.map.layout<0||d.map.layout>2||
      !Number.isInteger(d.map.theme)||d.map.theme<0||d.map.theme>8||
      !/^[a-f0-9]{64}$/.test(d.pngSha256))throw Error('导图源文件格式不正确。')
    return {...d,map:source(d.map)}
  }

  // 跳过前置属性、围栏代码和多行注释，列表、引用和段落内部不切开。
  function blocks(text){
    const out=[]
    let fence=null,front=false,comment=false,math=false,para=null,offset=0
    const finish=()=>{if(para)out.push(para);para=null}
    for(const [i,line] of text.split('\n').entries()){
      const start=offset
      offset+=line.length+1
      const end=offset-1-(line.endsWith('\r')?1:0),s=line.replace(/\r$/,'').replace(/^\uFEFF/,'')
      if(!i&&/^---\s*$/.test(s)){front=true;continue}
      if(front){if(/^(---|\.\.\.)\s*$/.test(s))front=false;continue}
      if(fence){
        if(s.trim().startsWith(fence)&&[...s.trim()].every(c=>c===fence[0]))fence=null
        continue
      }
      const marker=/^ {0,3}(`{3,}|~{3,})/.exec(s)
      if(marker&&!comment&&!math){finish();fence=marker[1];continue}
      if(comment||/^\s*<!--/.test(s)){finish();comment=!s.includes('-->');continue}
      if(/^\s*\$\$\s*$/.test(s)){finish();math=!math;continue}
      if(math)continue
      if(!s.trim()){finish();continue}
      const h=/^ {0,3}(#{1,6})\s+(.+)/.exec(s)
      if(h){
        finish()
        out.push({start,end,level:h[1].length,label:h[2].trim(),line:i+1})
      }else{
        if(!para)para={start,end,level:0,label:s.trim().slice(0,90),line:i+1}
        para.end=end
      }
    }
    finish()
    return out
  }
  function localPath(root,base,relative=''){
    let path=base.trim().replace(/^["']|["']$/g,'').replace(/[\\/]+$/,'')
    if(!/^(?:\/|[A-Za-z]:[\\/]|\\\\)/.test(path)||/[\x00-\x1f]/.test(path))
      throw Error('请粘贴文件夹的完整路径。')
    const windows=!path.startsWith('/')
    const parts=path.split(windows?/[\\/]/:/\//)
    if(parts.some(s=>s==='..'||s==='.')||parts.at(-1).normalize()!==root.normalize())
      throw Error('请选择末尾为「'+root+'」的文件夹路径。')
    if(!relative)return path
    const tail=relative.split('/')
    if(tail.some(s=>!s||s==='.'||s==='..'||/[\\\x00-\x1f]/.test(s)))throw Error('笔记路径无效。')
    return [path,...tail].join(windows?'\\':'/')
  }
  function ref(title,base){
    const alt=title.replace(/[\[\]\\\r\n]/g,' ').trim()||'导图'
    return '!['+alt+'](./assets/'+base+'.png)'
  }
  function images(text){
    const result=[]
    for(const b of blocks(text)){
      const s=text.slice(b.start,b.end)
      for(const m of s.matchAll(/!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]|!\[[^\]]*\]\(([^)]+)\)/g)){
        const url=(m[1]||m[2]).trim().replace(/^<|>$/g,'')
        if(/^(?:https?:|data:|file:|\/)/i.test(url))continue
        try{result.push(decodeURIComponent(url))}catch{result.push(url)}
      }
    }
    return result
  }
  const embedded=(text,base)=>images(text).some(s=>s.split('/').at(-1)===base+'.png')
  function insert(text,title,base,point){
    if(embedded(text,base))return text
    const nl=text.includes('\r\n')?'\r\n':'\n'
    if(point!==-1&&!blocks(text).some(b=>b.end===point))throw Error('插入位置已变化，请重新选择。')
    const at=point===-1?text.length:point
    const before=text.slice(0,at),after=text.slice(at)
    const lead=before===''||before.endsWith(nl+nl)?'':before.endsWith(nl)?nl:nl+nl
    const trail=after===''||after.startsWith(nl+nl)?'':after.startsWith(nl)?nl:nl+nl
    return before+lead+ref(title,base)+trail+after
  }
  return {suffix,noteName,skip,stem,source,serialize,unpack,blocks,localPath,ref,images,embedded,insert}
})())
