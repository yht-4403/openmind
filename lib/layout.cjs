// 一次自底向上计算子树高度，再自顶向下给节点定位。度量函数由渲染后端提供。
const core=require('../src/core.js')
const segmenter=new Intl.Segmenter('zh',{granularity:'grapheme'})
const noStart=/^[，。；：？！、）】》…,.!?;:)\]}%”’]/u
const noEnd=/[（【《“‘([{]$/u
function lines(text,width,measure){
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
      if(chars.length-end===1&&end>start+2)end--
      while(end>start+1&&(noStart.test(chars[end])||noEnd.test(chars[end-1])))end--
    }
    const line=chars.slice(start,end).join('').trim()
    if(line)result.push(line)
    start=end
  }
  return result
}
function layout(tree,style,measure){
  const colors=core.colors(style.theme,style.background)
  const closed=new Set(style.folded)
  function size(n,depth,branch){
    const font=depth===0?21:depth===1?18:16
    const bold=depth<2
    const pad=depth===0?30:depth===1?19:6
    const line=depth===0?30:depth===1?27:24
    const max=depth===0?381:depth===1?490:462
    const width=s=>measure(s,font,bold)
    const number=depth===1&&style.reading?branch+1:0
    const rows=lines(number?core.label(n.topic):n.topic,max,width)
    const w=Math.ceil(Math.max(...rows.map(width)))+pad*2+(number?39:0)
    const h=line*rows.length+(depth===0?24:depth===1?20:0)
    const kids=closed.has(n.id)||n.expanded===false?[]:n.children.map((c,i)=>size(c,depth+1,depth===0?i:branch))
    const gap=depth===0?26:19
    const total=kids.reduce((sum,k)=>sum+k.span,0)+Math.max(0,kids.length-1)*gap
    return {number,rows,font,bold,pad,line,w,h,kids,gap,depth,branch,total,span:Math.max(h,total)}
  }
  const root=size(tree,0,0),nodes=[],edges=[]
  let left=0,right=0
  function put(n,x,y){
    n.x=x;n.y=y
    nodes.push(n);left=Math.min(left,x);right=Math.max(right,x+n.w)
  }
  function span(kids,gap){return kids.reduce((s,k)=>s+k.span,0)+Math.max(0,kids.length-1)*gap}
  function place(n,kids,sign){
    const start=sign===1?n.x+n.w:n.x
    const end=start+sign*(n.depth===0?92:46)
    let top=n.y-span(kids,n.gap)/2
    for(const child of kids){
      const y=top+child.span/2
      put(child,sign===1?end:end-child.w,y)
      edges.push({d:core.orthogonal(start,n.y,end,y),color:colors.palette[child.branch%colors.palette.length]})
      place(child,child.kids,sign)
      top+=child.span+n.gap
    }
  }
  const cut=style.layout===1?Math.ceil(root.kids.length/2):style.layout===2?0:root.kids.length
  const rhs=root.kids.slice(0,cut),lhs=root.kids.slice(cut)
  const height=Math.ceil(Math.max(root.h,span(rhs,26),span(lhs,26)))+112
  put(root,0,height/2)
  place(root,rhs,1);place(root,lhs,-1)
  return {nodes,edges,colors,width:right-left+136,height,dx:68-left}
}
module.exports={layout,lines}
