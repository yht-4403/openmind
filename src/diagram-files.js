// 所有导出均由结构化数据生成。用户文字作为文本写入，不接受自定义标记或指令。
;((factory)=>{
  const api=factory()
  if(typeof module==='object')module.exports=api
  else window.DiagramFiles=api
})(()=>{
  const xml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
  const ink='#232629',line='#73787f',soft='#e0e3e6'
  const num=v=>Math.round(v*100)/100
  const points=p=>p.map(q=>num(q.x)+','+num(q.y)).join(' ')
  function text(item,size,color,bold=false){
    const {x,y,rows}=item
    return '<text fill="'+color+'" font-size="'+size+'" font-weight="'+(bold?600:400)+'" text-anchor="middle">'+
      rows.map((s,i)=>'<tspan x="'+num(x)+'" y="'+num(y+(i-(rows.length-1)/2)*19+size*.34)+'">'+xml(s)+'</tspan>').join('')+'</text>'
  }
  const rect=({x,y,w,h},r,fill,stroke='none')=>'<rect x="'+num(x-w/2)+'" y="'+num(y-h/2)+'" width="'+num(w)+'" height="'+num(h)+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>'
  function extras(e){
    if(e.line)return '<polyline points="'+points(e.line)+'" stroke="#b5bbc2" stroke-width="1.4" fill="none" '+(e.dashed?'stroke-dasharray="4 5"':'')+'/>'
    if(e.dot)return '<circle cx="'+e.x+'" cy="'+e.y+'" r="5" fill="'+ink+'" stroke="#fff" stroke-width="2"/>'
    if(e.lane)return rect(e,12,e.alt?'#f6f7f8':'#fafbfc',soft)
    return text(e,e.id?15:13,ink,true)
  }
  function shape(n,kind){
    const {x,y,w,h}=n
    if(n.shape==='decision'){
      return '<polygon points="'+[x+','+(y-h/2),x+w/2+','+y,x+','+(y+h/2),x-w/2+','+y].join(' ')+'" fill="#f1f3f5" stroke="'+ink+'"/>'
    }
    if(n.shape==='database'){
      const a=x-w/2,b=x+w/2,c=y-h/2+7,z=y+h/2-7
      return '<path d="M'+a+' '+c+'V'+z+' C'+a+' '+(z+9)+' '+b+' '+(z+9)+' '+b+' '+z+'V'+c+'" fill="#f6f7f8" stroke="'+line+'"/><ellipse cx="'+x+'" cy="'+c+'" rx="'+w/2+'" ry="6" fill="#fff" stroke="'+line+'"/>'
    }
    const dark=n.shape==='terminal'||kind==='sequence'
    return rect(n,kind==='network'||n.shape==='terminal'?h/2:9,dark?ink:'#fff',dark?ink:'#91989f')
  }
  function svg(model,interactive=false){
    const {width,height,nodes,edges,kind,title}=model
    const group=(n,type,body)=>'<g data-'+type+'="'+xml(n.id)+'"'+(interactive?' tabindex="0" role="button" aria-label="'+xml(n.label||n.id)+'"':'')+'><title>'+xml(n.label||n.id)+'</title>'+body+'</g>'
    const arrow='<marker id="tip" viewBox="0 0 10 10" markerWidth="7" markerHeight="7" refX="9.2" refY="5" orient="auto"><path d="M0 0 10 5 0 10Z" fill="'+line+'"/></marker>'
    const path=e=>'<polyline points="'+points(e.points)+'" stroke="'+line+'" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" fill="none"'+
      (e.style==='dashed'?' stroke-dasharray="5 4"':'')+(e.directed===false?'':' marker-end="url(#tip)"')+'/>'
    const links=edges.map(e=>group(e,'edge',path(e)+(interactive?'<polyline points="'+points(e.points)+'" stroke="transparent" stroke-width="12" fill="none"/>':'')+
      (e.rows.length?rect(e,6,'#fff')+text(e,13,ink):''))).join('')
    const boxes=nodes.map(n=>group(n,'node',shape(n,kind)+text(n.shape==='database'?{...n,y:n.y+4}:n,15,
      n.shape==='terminal'||kind==='sequence'?'#fff':ink,kind!=='timeline'))).join('')
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" font-family="system-ui, PingFang SC, Microsoft YaHei, sans-serif" aria-label="'+xml(title)+'">'+
      '<title>'+xml(title)+'</title><defs>'+arrow+'</defs><rect width="100%" height="100%" fill="#fff"/>'+model.extras.map(extras).join('')+links+boxes+'</svg>'
  }
  // Mermaid 节点使用生成的别名，避免 end、subgraph 等保留词及用户指令。
  const escape=s=>s.replace(/[^a-zA-Z0-9 \u3400-\u9fff]/gu,c=>'#'+c.codePointAt(0)+';')
  function mermaid(d){
    const names=new Map(d.nodes.map((n,i)=>[n.id,'n'+i]))
    const q=s=>'"'+escape(s)+'"'
    if(d.kind==='sequence')return ['sequenceDiagram','    autonumber',
      ...d.nodes.map(n=>'    participant '+names.get(n.id)+' as '+escape(n.label)),
      ...d.edges.map(e=>'    '+names.get(e.from)+(e.style==='dashed'?'-->>':'->>')+names.get(e.to)+': '+escape(e.label))].join('\n')
    if(d.kind==='timeline')return ['timeline','    title '+escape(d.title),...d.nodes.map(n=>'    '+escape(n.time)+' : '+escape(n.label))].join('\n')
    const out=['flowchart '+(d.kind==='network'?'LR':'TD')]
    function node(n){
      const [a,b]=({decision:['{','}'],terminal:['([','])'],database:['[(',')]']})[n.shape]||['[',']']
      out.push('    '+names.get(n.id)+a+q(n.label)+b)
    }
    if(d.lanes)d.lanes.forEach((l,i)=>{
      out.push('    subgraph lane'+i+' ['+q(l.label)+']')
      d.nodes.filter(n=>n.lane===l.id).forEach(node)
      out.push('    end')
    })
    else d.nodes.forEach(node)
    for(const e of d.edges){
      const stroke=e.style==='dashed'?(e.directed===false?'-.-':'-.->'):(e.directed===false?'---':'-->')
      out.push('    '+names.get(e.from)+' '+stroke+(e.label?'|'+q(e.label)+'|':'')+' '+names.get(e.to))
    }
    return out.join('\n')
  }
  function drawio(model){
    const {title,kind,nodes,edges,extras}=model
    const out=['<mxfile><diagram name="'+xml(title)+'"><mxGraphModel page="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>']
    function vertex(id,n,value,style){
      out.push('<mxCell id="'+id+'" value="'+xml(value)+'" vertex="1" parent="1" style="html=0;whiteSpace=wrap;fontSize=14;'+style+'"><mxGeometry x="'+num(n.x-n.w/2)+'" y="'+num(n.y-n.h/2)+'" width="'+num(n.w)+'" height="'+num(n.h)+'" as="geometry"/></mxCell>')
    }
    function connector(id,e,attach){
      const p=e.points,point=(v,k)=>'<mxPoint x="'+num(v.x)+'" y="'+num(v.y)+'"'+(k?' as="'+k+'"':'')+'/>'
      const refs=attach?' source="n_'+e.from+'" target="n_'+e.to+'"':''
      out.push('<mxCell id="'+id+'" value="'+xml(e.label||'')+'" edge="1" parent="1"'+refs+' style="html=0;endArrow='+(e.directed===false?'none':'block')+';strokeColor='+line+';labelBackgroundColor=#ffffff;dashed='+(e.style==='dashed'?1:0)+';"><mxGeometry relative="1" as="geometry">'+
        (attach?'':point(p[0],'sourcePoint')+point(p.at(-1),'targetPoint'))+'<Array as="points">'+p.slice(1,-1).map(v=>point(v)).join('')+'</Array></mxGeometry></mxCell>')
    }
    extras.forEach((e,i)=>{
      const id='x_'+i
      if(e.line)connector(id,{points:e.line,directed:false,style:e.dashed?'dashed':'solid'},false)
      else if(e.dot)vertex(id,{...e,w:10,h:10},'','ellipse;fillColor='+ink+';')
      else if(e.lane)vertex(id,e,'','rounded=1;arcSize=3;strokeColor='+soft+';fillColor=#f7f8fa;')
      else vertex(id,e,e.rows.join('\n'),'text;strokeColor=none;fillColor=none;fontStyle=1;')
    })
    for(const n of nodes){
      const style=({terminal:'rounded=1;arcSize=50;',decision:'rhombus;',database:'shape=cylinder3;size=10;'})[n.shape]||'rounded=1;'
      vertex('n_'+n.id,n,n.label,style+'strokeColor='+line+';fillColor=#ffffff;fontColor='+ink+';')
    }
    for(const e of edges)connector('e_'+e.id,e,kind!=='sequence')
    return out.join('')+'</root></mxGraphModel></diagram></mxfile>'
  }
  function serialize(doc,ext,model){
    const d=doc.diagram
    if(ext==='json')return JSON.stringify({format:doc.format,mapId:doc.mapId,version:doc.version,diagram:d},null,2)
    if(ext==='mmd')return mermaid(d)
    if(ext==='md')return '~~~mermaid\n'+mermaid(d)+'\n~~~'
    if(ext==='drawio')return drawio(model)
    if(ext==='svg')return svg(model)
    throw Error('可导出 json、mmd、md、svg 或 drawio。')
  }
  return {svg,mermaid,drawio,serialize}
})
