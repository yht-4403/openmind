// 一次自底向上计算子树高度，再自顶向下给节点定位。度量函数由渲染后端提供。
;(function(factory){
  if(typeof module!=='undefined')module.exports=factory(require('../src/core.js'))
  else window.MapLayout=factory(window.MapCore)
})(core=>{
const segmenter=new Intl.Segmenter('zh',{granularity:'grapheme'})
const noStart=/^[，。；：？！、）】》…,.!?;:)\]}%”’]/u
const noEnd=/[（【《“‘([{]$/u
function lines(text,width,measure,keepSuffix=false,verbatim=false,fill=false){
  if(measure(text)<=width)return [text]
  const chars=Array.from(segmenter.segment(text),part=>part.segment)
  const result=[]
  for(let start=0;start<chars.length;){
    let lo=start+1,hi=chars.length
    while(lo<hi){
      const mid=Math.ceil((lo+hi)/2)
      if(measure(chars.slice(start,mid).join(''))<=width)lo=mid
      else hi=mid-1
    }
    let end=lo
    if(end<chars.length){
      const token=/[a-zA-Z0-9_]/u
      while(end>start+1&&token.test(chars[end-1])&&token.test(chars[end]))end--
      if(end-start<(lo-start)*.58)end=lo
      if(!fill&&chars.length-end===1&&end>start+2)end--
      if(keepSuffix){
        const suffix=chars.lastIndexOf('·')
        if(suffix>start&&suffix<end&&measure(chars.slice(suffix).join(''))<=width)end=suffix
      }
      while(end>start+1&&(noStart.test(chars[end])||noEnd.test(chars[end-1])))end--
    }
    const line=chars.slice(start,end).join('')
    if(line.trim())result.push(verbatim?line:line.trim())
    else if(verbatim&&result.length)result[result.length-1]+=line
    start=end
  }
  return result
}
// 优先按短句或词语断行。分隔点仅在换行处省略，导图中的原始标题不变。
const words=new Intl.Segmenter('zh',{granularity:'word'})
function balance(label,rows,max,width){
  const cuts=Array.from(words.segment(label),part=>part.index)
  let rest=label
  const lines=[]
  for(let left=rows.length;left>1;left--){
    let best,score=Infinity
    for(const pos of cuts){
      const cut=pos-(label.length-rest.length)
      if(cut<=0)continue
      const prefix=rest.slice(0,cut).trim(),suffix=rest.slice(cut).trim()
      const a=prefix.replace(/\s+·$/u,''),b=suffix.replace(/^·\s+/u,'')
      if(!a||!b||noStart.test(b)||noEnd.test(a.at(-1)))continue
      const w=width(a),remaining=width(b)/(left-1)
      if(w>max||remaining>max||/\d$/u.test(a)&&/^(元|分|秒|人|章|页)/u.test(b))continue
      const pause=prefix!==a||suffix!==b||/[，。？！]$/u.test(a)
      const penalty=Math.abs(w-remaining)-(pause?max*.55:0)
      if(penalty<score){best=[a,b];score=penalty}
    }
    if(!best)return
    lines.push(best[0]);rest=best[1]
  }
  rows.splice(0,rows.length,...lines,rest)
}
function layout(tree,style,measure){
  const colors=core.colors(style.theme,style.background)
  const closed=new Set(style.folded)
  const indent=depth=>Math.min(depth,6)*15
  function size(n,depth,branch,order=0){
    const reference=style.compact&&(n.targetId||n.chapterId)
    const font=reference?15:depth===0?21:depth===1?18:16
    const bold=!reference&&depth<2
    const pad=style.compact?(depth===0?15:depth===1?10:5):(depth===0?30:depth===1?19:6)
    const line=depth===0?30:depth===1?27:24
    const width=s=>measure(s,font,bold)
    const number=depth&&depth<=(style.numberDepth??3)&&style.reading?order:0
    const diameter=number?(depth===1?29:number<100?22:25):0
    const gutter=number?diameter+(depth===1?10:6):0
    // 横向画布以正文实际字宽换行，缩放、序号、引用和窗口大小不挤占正文。
    const body=depth>=2&&!style.column
    const normalWidth=body?core.bodyWidth:style.compact?(depth===0?126:162):(depth===0?381:490)
    const icon=reference?22:0
    const narrow=!body&&style.compact&&style.viewport<500&&!style.column
    const room=narrow?Math.max(85,Math.floor((style.viewport-32)/.87-42)/2-pad*2-gutter-icon):normalWidth
    const max=style.column?Math.max(55,style.column-indent(depth)-pad*2-gutter-icon-(n.children.length?58:30)):Math.min(room,normalWidth)
    // 引用图标独立占位，保留原文，避免行尾箭头变成孤行。
    const title=reference?n.topic.replace(/\s*↗\s*$/u,'')||n.topic:n.topic
    const label=number?core.label(title):title
    const chinese=/\p{Script=Han}/u.test(label)
    const rows=lines(label,max,width,!!style.column,style.compact&&!chinese,body)
    if(!body&&style.compact&&rows.length>1&&rows.length<=3&&chinese)balance(label,rows,max,width)
    const thumb=style.compact&&(n.image||n.imageKey)?Math.min(174,max+gutter):0
    const photoH=thumb?Math.round(thumb*.60):0
    const card=style.compact&&(n.html||n.htmlKey)?Math.min(104,max+gutter+icon):0
    const graph=style.compact&&(n.diagram||n.diagramKey)?Math.min(128,Math.max(90,max+gutter+icon)):0
    const extra=(thumb?photoH+12:0)+(card?36:0)+(graph?36:0)
    const w=Math.max(thumb,card,graph,Math.ceil(Math.max(...rows.map(width)))+gutter+icon)+pad*2
    const h=line*rows.length+(depth===0?24:depth===1?20:style.compact?6:0)+extra
    // 读到末级时，保留它在原图里的编号。其余同级不再占用精读视图的高度。
    const kids=[]
    if(!closed.has(n.id)&&(style.compact||n.expanded!==false)){
      n.children.forEach((c,i)=>{
        if(!style.column&&style.leafParent&&n.id===style.leafParent&&c.id!==style.leaf)return
        kids.push(size(c,depth+1,depth===0?i:branch,core.siblingNumber(n.children,i)))
      })
    }
    const gap=style.linked&&depth===1?12:depth===0?26:19
    const fork=core.forkBounds(kids,gap)
    const half=(h-extra)/2
    const above=Math.max(half,fork.above),below=Math.max(half+extra,fork.below)
    return {id:n.id,number,diameter,gutter,thumb,photoH,card,graph,extra,rows,font,bold,pad,line,w,h,kids,gap,depth,branch,above,below}
  }
  const root=size(tree,0,0),nodes=[],edges=[]
  let left=0,right=0
  function put(n,x,y){
    n.x=x;n.y=y
    n.titleY=y-n.extra/2
    nodes.push(n);left=Math.min(left,x);right=Math.max(right,x+n.w)
  }
  // 窄面板的目录保留原层级和编号，直接向下阅读，避免整本书缩成小字。
  if(style.column){
    let top=56
    function row(n){
      put(n,indent(n.depth),top+n.h/2)
      top+=n.h+9
      for(const child of n.kids){
        const x=indent(child.depth)-8
        edges.push({id:child.id,branch:child.branch,color:colors.ink,
          d:'M '+x+' '+(n.y+n.h/2)+' V '+(top+(child.h-child.extra)/2)+' h 7'})
        row(child)
      }
    }
    row(root)
    return {nodes,edges,colors,column:true,width:right+164,height:top+56,dx:68}
  }
  function place(n,kids,sign){
    const start=sign===1?n.x+n.w:n.x
    const end=start+sign*(style.compact?(n.depth===0?38:style.viewport<500?42:54):n.depth===0?92:46)
    let top=n.titleY-core.forkBounds(kids,n.gap).above
    for(const child of kids){
      const y=top+child.above+child.extra/2
      put(child,sign===1?end:end-child.w,y)
      edges.push({id:child.id,branch:child.branch,d:core.orthogonal(start,n.titleY,end,child.titleY),color:colors.palette[child.branch%colors.palette.length]})
      place(child,child.kids,sign)
      top+=child.above+child.below+n.gap
    }
  }
  const cut=style.layout===1?Math.ceil(root.kids.length/2):style.layout===2?0:root.kids.length
  const rhs=root.kids.slice(0,cut),lhs=root.kids.slice(cut)
  const rightFork=core.forkBounds(rhs,root.gap),leftFork=core.forkBounds(lhs,root.gap)
  const half=(root.h-root.extra)/2
  const above=Math.max(half,rightFork.above,leftFork.above)
  const below=Math.max(half+root.extra,rightFork.below,leftFork.below)
  const height=Math.ceil(above+below)+112
  put(root,0,56+above+root.extra/2)
  place(root,rhs,1);place(root,lhs,-1)
  return {nodes,edges,colors,width:right-left+136,height,dx:68-left}
}
return {layout,lines}
})
