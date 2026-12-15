// 浏览器和命令行使用同一组坐标。稳定 ID 只用于定位，不把用户 ID 当成布局引擎的内部键。
;((lib,factory)=>{
  const api=factory(lib)
  if(typeof module==='object')module.exports=api
  else window.DiagramLayout=api
})(typeof module==='object'?require('../vendor/dagre/dagre.min.js'):window.dagre,dagre=>{
  const types={flow:'流程图',architecture:'系统架构图',network:'关系网络图',sequence:'时序图',timeline:'时间轴',swimlane:'泳道图'}
  const pt=(x,y)=>({x,y})
  const length=(s,font=15)=>[...s].reduce((n,c)=>n+(/[ -~]/.test(c)?/[MW@%]/.test(c)?.95:.62:1.03)*font,0)
  function wrap(text,max,font=15){
    if(!text)return []
    const rows=[]
    let row=''
    for(const part of text.match(/[a-z0-9._-]+|./giu)){
      if(row&&length(row+part,font)>max){rows.push(row.trim());row=''}
      for(const c of part){
        if(row&&length(row+c,font)>max){rows.push(row.trim());row=''}
        row+=c
      }
    }
    if(row.trim())rows.push(row.trim())
    return rows.filter(Boolean)
  }
  function label(text,max=152,font=13){
    const rows=wrap(text,max,font)
    return {rows,w:Math.ceil(Math.max(0,...rows.map(r=>length(r,font))))+14,h:rows.length*19+6}
  }
  function box(n,max=140){
    const {rows,w,h}=label(n.label,max,15)
    const diamond=n.shape==='decision'
    return {...n,rows,w:Math.max(100,w+18)*(diamond?1.6:1),h:Math.max(44,h+18+(n.shape==='database'?14:0))*(diamond?1.65:1)}
  }
  function layers(d){
    const network=d.kind==='network'
    const g=new dagre.graphlib.Graph({multigraph:true})
    g.setGraph({rankdir:network?'LR':'TB',nodesep:32,ranksep:network?54:38,edgesep:24,marginx:24,marginy:22,ranker:'longest-path'})
    const ids=new Map(d.nodes.map((n,i)=>[n.id,'n'+i]))
    const nodes=d.nodes.map(n=>box(n,n.shape==='decision'?110:146))
    for(const n of nodes)g.setNode(ids.get(n.id),{width:n.w,height:n.h})
    const edges=d.edges.map((e,i)=>{
      const tag=label(e.label,network?112:140)
      g.setEdge(ids.get(e.from),ids.get(e.to),{width:e.label?tag.w:0,height:e.label?tag.h:0,labelpos:'c'},'e'+i)
      return {...e,...tag}
    })
    dagre.layout(g)
    const byId=new Map()
    for(const n of nodes){
      const {x,y}=g.node(ids.get(n.id))
      Object.assign(n,{x,y})
      byId.set(n.id,n)
    }
    function boundary(node,p,adj){
      if(node.shape!=='decision')return p
      const dx=adj.x-node.x,dy=adj.y-node.y
      const f=2*(Math.abs(dx)/node.w+Math.abs(dy)/node.h)
      return f?pt(node.x+dx/f,node.y+dy/f):p
    }
    edges.forEach((e,i)=>{
      const {points,x,y}=g.edge(ids.get(e.from),ids.get(e.to),'e'+i)
      points[0]=boundary(byId.get(e.from),points[0],points[1])
      points[points.length-1]=boundary(byId.get(e.to),points.at(-1),points.at(-2))
      const mid=points[Math.floor(points.length/2)]
      Object.assign(e,{points,x:x??mid.x,y:y??mid.y})
    })
    return {width:g.graph().width,height:g.graph().height,nodes,edges,extras:[]}
  }
  // 参与者按声明顺序排列，消息按数组顺序向下读。自身调用单独留出回转空间。
  function sequence(d){
    const extras=[],nodes=d.nodes.map(n=>box(n,116)),edges=[]
    const head=Math.max(...nodes.map(n=>n.h)),gap=Math.max(164,...nodes.map(n=>n.w+24))
    const centers=new Map()
    nodes.forEach((n,i)=>{
      n.x=20+gap*(i+.5);n.y=18+head/2;n.h=head
      centers.set(n.id,n.x)
    })
    let y=head+38,width=40+gap*nodes.length
    d.edges.forEach((e,i)=>{
      const a=centers.get(e.from),b=centers.get(e.to),self=a===b
      const tag=label((i+1)+'  '+e.label,self?140:Math.abs(a-b)-22)
      const x=self?a+tag.w/2+5:(a+b)/2
      const row=y+tag.h+4
      const points=self?[pt(a,row),pt(a+56,row),pt(a+56,row+26),pt(a,row+26)]:[pt(a,row),pt(b,row)]
      width=Math.max(width,x+tag.w/2+20)
      edges.push({...e,...tag,x,y:y+tag.h/2,points})
      y=row+(self?50:26)
    })
    for(const n of nodes)extras.push({line:[pt(n.x,head+18),pt(n.x,y)],dashed:true})
    return {width,height:y+16,nodes,edges,extras}
  }
  function timeline(d){
    const nodes=[],extras=[],edges=[]
    const axis=146
    let y=14
    for(const event of d.nodes){
      const time=label(event.time,108),n=box(event,244)
      n.x=axis+158;n.w=274
      const row=Math.max(n.h,time.h)
      n.y=y+row/2
      nodes.push(n)
      extras.push({...time,x:axis-72,y:n.y,caption:true},{dot:true,x:axis,y:n.y})
      y+=row+21
    }
    extras.unshift({line:[pt(axis,nodes[0].y),pt(axis,nodes.at(-1).y)]})
    return {width:axis+313,height:y-5,nodes,edges,extras}
  }
  // 每个步骤独占一行，分支、跳步和回路走列间留白。按 ID 区分同名职责。
  function swimlane(d){
    const lanes=d.lanes.map(l=>({...l,...label(l.label,126,15)}))
    const head=Math.max(...lanes.map(l=>l.h))+20,col=172
    const laneX=new Map(lanes.map((l,i)=>[l.id,16+col*(i+.5)]))
    const nodes=d.nodes.map(n=>box(n,94)),byId=new Map(),edges=[],extras=[]
    let y=head+38
    for(const [i,n] of nodes.entries()){
      n.x=laneX.get(n.lane);n.w=Math.min(n.w,144)
      n.y=y+n.h/2;n.index=i
      byId.set(n.id,n)
      n.out=d.edges.filter(e=>e.from===n.id).map(e=>({...e,...label(e.label,119)}))
      y+=n.h+26+n.out.reduce((sum,e)=>sum+(e.label?e.h+6:15),0)+14
    }
    const height=y-8,width=32+col*lanes.length
    lanes.forEach((l,i)=>{
      const x=laneX.get(l.id)
      extras.push({lane:true,x,y:height/2,w:col-4,h:height-16,alt:i%2===1})
      extras.push({...l,x,y:12+head/2,caption:true})
    })
    for(const n of nodes){
      const start=n.y+n.h/2
      let off=start+9
      for(const e of n.out){
        const dest=byId.get(e.to),end=dest.y-dest.h/2
        const cross=dest.x!==n.x,straight=dest.index===n.index+1
        const side=dest.x>n.x?-1:1
        const track=dest.x+side*(col/2-7)
        const row=off+(e.label?e.h/2:8)
        const points=[pt(n.x,start),pt(n.x,row)]
        if(!straight)points.push(pt(track,row),pt(track,end-14),pt(dest.x,end-14))
        else if(cross)points.push(pt(dest.x,row))
        points.push(pt(dest.x,end))
        const x=straight&&cross?(n.x+dest.x)/2:!straight?(track+n.x)/2:n.x
        edges.push({...e,points,x,y:row})
        off+=e.label?e.h+6:15
      }
      delete n.out
    }
    return {width,height,nodes,edges,extras}
  }
  function layout(d){
    const f={flow:layers,architecture:layers,network:layers,sequence,timeline,swimlane}[d.kind]
    const out=f(d)
    out.width=Math.ceil(out.width);out.height=Math.ceil(out.height)
    return {...out,kind:d.kind,title:d.title}
  }
  return {types,layout}
})
