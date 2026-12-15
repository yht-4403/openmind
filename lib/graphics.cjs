const {createCanvas,GlobalFonts,Path2D}=require('@napi-rs/canvas')
const {layout}=require('./layout.cjs')
const {scaleFor,badgeColors,badgeSize}=require('../src/core.js')
const family='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Arial",sans-serif'
const font=(size,bold)=>(bold?'700 ':'400 ')+size+'px '+family
// 系统缺少中文字体时，允许指定本地字体文件。字体不嵌入导出文件。
if(process.env.JC_MINDMAP_FONT)GlobalFonts.registerFromPath(process.env.JC_MINDMAP_FONT,'PingFang SC')
const ctx=createCanvas(1,1).getContext('2d')
function measure(s,size,bold){
  ctx.font=font(size,bold)
  return ctx.measureText(s).width
}
function eachText(n,draw){
  n.rows.forEach((s,i)=>draw(s,n.x+n.pad+n.gutter,n.y+(i-(n.rows.length-1)/2)*n.line))
}
const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
function vector({nodes,edges,colors,width,height,dx}){
  const res=['<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">',
    '<rect width="100%" height="100%" fill="'+colors.bg+'"/>','<g transform="translate('+dx+' 0)" font-family="'+escape(family)+'">']
  for(const {d,color} of edges)res.push('<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round"/>')
  for(const n of nodes){
    if(!n.depth)res.push('<rect x="'+n.x+'" y="'+(n.y-n.h/2)+'" width="'+n.w+'" height="'+n.h+'" rx="5" fill="'+colors.color+'"/>')
    if(n.number){
      const [bg,fg]=badgeColors(colors.bg),x=n.x+n.pad+n.diameter/2
      res.push('<circle cx="'+x+'" cy="'+n.y+'" r="'+n.diameter/2+'" fill="'+bg+'"/><text x="'+x+'" y="'+n.y+'" font-family="Arial,sans-serif" font-size="'+badgeSize(n.number,n.depth)+'" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="'+fg+'">'+n.number+'</text>')
    }
    eachText(n,(s,x,y)=>res.push('<text x="'+x+'" y="'+y+'" dominant-baseline="central" font-size="'+n.font+'" font-weight="'+(n.bold?600:400)+'" fill="'+(n.depth?colors.ink:colors.root)+'">'+escape(s)+'</text>'))
  }
  return res.join('')+'</g></svg>'
}
function raster({nodes,edges,colors,width,height,dx},scale){
  const ratio=scaleFor(width,height,scale)
  const canvas=createCanvas(Math.ceil(width*ratio),Math.ceil(height*ratio))
  const c=canvas.getContext('2d')
  c.fillStyle=colors.bg;c.fillRect(0,0,canvas.width,canvas.height)
  c.scale(ratio,ratio);c.translate(dx,0)
  c.lineCap='round';c.lineWidth=2
  for(const {d,color} of edges){c.strokeStyle=color;c.stroke(new Path2D(d))}
  c.textBaseline='middle'
  for(const n of nodes){
    if(!n.depth){
      c.fillStyle=colors.color;c.beginPath()
      c.roundRect(n.x,n.y-n.h/2,n.w,n.h,5);c.fill()
    }
    if(n.number){
      const [bg,fg]=badgeColors(colors.bg),x=n.x+n.pad+n.diameter/2
      c.fillStyle=bg;c.beginPath();c.arc(x,n.y,n.diameter/2,0,2*Math.PI);c.fill()
      c.fillStyle=fg;c.font='700 '+badgeSize(n.number,n.depth)+'px Arial,sans-serif'
      c.textAlign='center';c.fillText(String(n.number),x,n.y);c.textAlign='left'
    }
    c.fillStyle=n.depth?colors.ink:colors.root
    c.font=font(n.font,n.bold)
    eachText(n,(s,x,y)=>c.fillText(s,x,y))
  }
  return canvas.toBuffer('image/png')
}
module.exports=(tree,style,format,scale)=>{
  const result=layout(tree,style,measure)
  return format==='svg'?vector(result):raster(result,scale)
}
