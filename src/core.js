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
return {themes,colors,orthogonal,scaleFor,siblingNumber,badgeColors,badgeSize,label}
})())
