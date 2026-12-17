// 网页与本地渲染器共用的主题、直角路径和导出尺寸。
;(function(api){
  if(typeof module!=='undefined')module.exports=api
  else window.MapCore=api
})((()=>{
const themes=[
  ['松石','#f8faf9','#184844',['#128270','#cb713c','#4d79bd','#8863af','#b0516a']],
  ['海蓝','#eff6ff','#203e62',['#3879c7','#5b61ac','#1f9496','#5085a6']],
  ['秋林','#fff6e9','#583d32',['#b95734','#b28527','#56806c','#955174']],
  ['素页','#ffffff','#3a3a3a'],
  ['暖纸','#faead7','#3a3a3a'],
  ['墨稿','#f2f4f7','#383b40'],
  ['雁皮','#faf9f5','#756854'],
  ['焦点','#202022','#e0e0e1'],
  ['深潜','#151623','#b9c9ed']
]
function colors(id=3,override){
  const [name,base,color,palette]=themes[id]
  const bg=override||base
  const light=(parseInt(bg.slice(1,3),16)*.299+parseInt(bg.slice(3,5),16)*.587+parseInt(bg.slice(5),16)*.114)>145
  const ink=light?(id>=7?'#333337':palette?'#2d3239':color):(id>=7?color:'#f0f0f2')
  const root=id>=7?'#252537':'#ffffff'
  return {name,bg,ink,color,root,palette:palette||[ink]}
}
// 分叉按可见子项的标题中心对齐。奇数对准中间一条，偶数取中间两条的中点。
// 分别记录锚点上、下的占用高度，换行、图片和后代仍占空间。
function forkBounds(kids,gap){
  const middle=Math.floor(kids.length/2)
  let height=0,above=0
  kids.forEach((kid,i)=>{
    if(i)height+=gap??kid.gapBefore
    const y=height+kid.above
    if(i===middle-1)above=y
    if(i===middle)above=kids.length%2?y:(above+y)/2
    height=y+kid.below
  })
  return {above,below:height-above}
}
const bodyWidth=500
// 连线止于文本块边缘。子节点的文字无论换几行，都从垂直中心接入。
function orthogonal(x1,y1,x2,y2){
  // 引擎逐层取整后的节点中心可能相差一个 CSS 像素，近水平边只走一段。
  if(Math.abs(y1-y2)<=1)return 'M '+x1+' '+y1+' H '+x2
  return 'M '+x1+' '+y1+' H '+((x1+x2)/2)+' V '+y2+' H '+x2
}

function scaleFor(w,h,scale=3){
  return Math.min(scale,8192/Math.max(w,h),Math.sqrt(24000000/(w*h)))
}
// 序号按原大纲计算。临时聚焦、布局分栏和折叠都不会改变同级总数。
function siblingNumber(siblings,index){return siblings.length>1?index+1:0}
function badgeSize(i,depth=1){return depth>1?(i<10?14:12):i<10?18:i<100?15:12}
function label(title){return title.replace(/^[①-⑳❶-❿]\s*(?=\S)/u,'')}
function badgeColors(bg){
  const light=parseInt(bg.slice(1,3),16)*.299+parseInt(bg.slice(3,5),16)*.587+parseInt(bg.slice(5),16)*.114>145
  return light?['#3a3a3a','#ffffff']:['#e0e0e1','#202022']
}
// 每个画布单独记录最近的输入。物理滚轮按档，触控板和无级滚轮按距离。
// WheelEvent 不提供设备类型。参考 VS Code 的近期事件加权和 MapLibre 的首帧等待。
function wheelZoom(apply){
  const history=[],wait=32,tick=Math.log(1.2)
  let last=-Infinity,modifier,pending
  function step(e,continuous){
    // 浏览器通常用 Ctrl + 细小的滚动量表示捏合。单次事件最多缩放一档。
    const rate=e.ctrlKey&&!e.metaKey ? .01 : .003
    const distance=continuous?Math.min(tick,Math.abs(e.deltaY)*rate):tick
    apply(Math.exp(-Math.sign(e.deltaY)*distance),e.clientX,e.clientY)
  }
  function flush(continuous){
    if(!pending)return
    clearTimeout(pending.timer)
    const e=pending.event
    pending=null
    step(e,continuous)
  }
  return e=>{
    const mode=e.deltaMode,dy=Math.abs(e.deltaY)
    if(!dy||!Number.isFinite(dy))return
    const key=e.metaKey?'cmd':e.ctrlKey?'ctrl':'plain'
    const gap=key===modifier?e.timeStamp-last:Infinity
    modifier=key
    last=e.timeStamp
    if(gap>180||gap<0)history.length=0
    // 行、页和 macOS 常见的固定滚轮增量可直接按档处理。
    const wheel=mode===1||mode===2||dy%4.000244140625===0
    const fine=!wheel&&(!!e.deltaX||!Number.isInteger(dy))
    const fast=gap>=0&&gap<wait
    const small=dy<40
    // 正值偏向连续输入，负值偏向有刻度的滚轮。减速时仍参考前几帧。
    let sample=-1
    if(!wheel){
      if(fine||fast&&small)sample=1
      else if(small)sample=-.25
      else if(fast&&dy<100)sample=-.5
    }
    if(history.length===5)history.shift()
    history.push(sample)
    const score=history.reduce((sum,value)=>sum*.65+value,0)
    const continuous=!wheel&&(fine||score>0)
    flush(fast&&continuous)
    // 较小的整数可能是慢滚一格，也可能是触控板的第一帧。
    if(!wheel&&!continuous&&small&&!fast){
      pending={event:e,timer:setTimeout(()=>flush(false),wait)}
    }else step(e,continuous)
  }
}
return {themes,colors,bodyWidth,forkBounds,orthogonal,scaleFor,siblingNumber,badgeColors,badgeSize,label,wheelZoom}
})())
