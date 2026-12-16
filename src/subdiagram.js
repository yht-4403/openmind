// 一次只装载当前子图。入口引用大纲内的主题 ID，返回时还原每张图的窗口位置。
window.createSubdiagrams=function({world,nodes,asset,onEdit,current,update}){
  const box=document.getElementById('graphBox'),host=document.getElementById('graphHost')
  const icons={
    flow:'M4 4h16v5H4zM12 9v4m-7 4v-4h14v4M2 17h6v4H2zM16 17h6v4h-6z',
    architecture:'M3 4h18v5H3zM3 15h7v5H3zM14 15h7v5h-7zM7 9v6m10-6v6',
    network:'M4 5h5v5H4zM15 2h5v5h-5zM13 16h6v5h-6zM9 7l6-2M8 10l6 6M17 7l-1 9',
    sequence:'M4 3v18M20 3v18M4 8h12l-3-3M20 16H8l3 3',
    timeline:'M6 3v18M4 6h4M4 12h4M4 18h4M12 6h8M12 12h5M12 18h8',
    swimlane:'M3 4h18v16H3zM9 4v16m6-16v16M3 9h18'
  }
  const history=[],states=new Map()
  let active,entry,view,serial=0
  const get=id=>nodes.get(id)?.node
  const kind=node=>node?.diagramKind||node?.diagram?.kind
  const title=node=>node.diagramTitle||node.diagram.title
  const shadow=host.attachShadow({mode:'open'})
  const $=id=>shadow.getElementById(id)
  function mount(){
    shadow.replaceChildren(document.getElementById('subgraphUI').content.cloneNode(true))
    $('closeGraph').onclick=()=>box.close()
    $('backGraph').onclick=()=>open(history.pop())
    $('edit').addEventListener('close',()=>{if(box.open&&!kind(get(active)))refresh(false)})
    view=createDiagramView({root:shadow,embedded:!onEdit,
      onLink(to){
        const earlier=history.indexOf(to)
        if(earlier<0)history.push(active)
        else history.splice(earlier)
        open(to)
      },
      onEdit:onEdit&&(async change=>{
        const next=await onEdit({mapId:current().mapId,baseVersion:change.baseVersion,id:change.mapId,
          diagramEdit:{id:change.id,topic:change.topic}})
        update(next)
      }),
      onProgress:state=>{if(box.open&&active===state.mapId)states.set(state.mapId,state)}
    })
  }
  async function open(id){
    const node=get(id)
    if(!kind(node)){box.close();return}
    const token=++serial
    if(!view)mount()
    if(!box.open){
      entry=id
      box.showModal()
    }
    const changed=active!==id
    active=id
    $('backGraph').hidden=!history.length
    box.setAttribute('aria-label',DiagramLayout.types[kind(node)]+' · '+title(node))
    if(changed){
      $('canvas').hidden=true
      $('diagramTitle').textContent=title(node)
      $('kind').textContent=DiagramLayout.types[kind(node)]
      $('download')?.setAttribute('disabled','')
      $('copy').disabled=true
      $('scene').inert=true
      shadow.querySelector('nav').inert=true
      $('closeGraph').focus({preventScroll:true})
    }
    try{
      const diagram=node.diagram||JSON.parse(await asset(node.diagramKey))
      if(token!==serial||!box.open)return
      const links=new Map()
      for(const {from,to} of node.diagramLinks||[]){
        const other=get(to)
        if(kind(other))links.set(from,{to,label:DiagramLayout.types[kind(other)]+' · '+title(other)})
      }
      $('canvas').hidden=false
      $('scene').inert=false
      shadow.querySelector('nav').inert=false
      $('download')?.removeAttribute('disabled')
      $('copy').disabled=false
      view.status('')
      view.update({format:'zhitu/1',mapId:id,version:current().version,diagram,links,progress:states.get(id)})
    }catch{
      if(token===serial&&box.open)view.status('读取子图失败，请关闭后重新打开。')
    }
  }
  box.addEventListener('click',e=>{
    if(e.target!==box)return
    const r=box.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()
  })
  box.addEventListener('close',()=>{
    if(box.open)return
    serial++
    active=view=undefined
    history.length=0
    shadow.replaceChildren()
    world.querySelector('[data-graph="'+CSS.escape(entry)+'"]')?.focus({preventScroll:true})
  })
  function refresh(first){
    if(first){states.clear();if(box.open)box.close();return}
    for(const id of states.keys())if(!kind(get(id)))states.delete(id)
    if(!box.open)return
    for(let i=history.length-1;i>=0;i--)if(!kind(get(history[i])))history.splice(i,1)
    if(!kind(get(active))){
      if($('edit').open){
        serial++
        $('edit').querySelector('small').textContent='这张子图已移除，请先复制草稿，再关闭编辑框。'
        return
      }
      if(history.length)open(history.pop())
      else box.close()
    }else open(active)
  }
  function button(node,n,branch){
    const b=document.createElement('button'),type=kind(node),label=DiagramLayout.types[type]
    b.dataset.graph=n.id
    if(n.depth)b.dataset.branch=branch
    b.setAttribute('aria-haspopup','dialog')
    b.setAttribute('aria-label','打开'+label+' · '+title(node))
    b.dataset.hint=title(node)
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 24 24')
    svg.setAttribute('aria-hidden','true')
    const glyph=document.createElementNS(svg.namespaceURI,'path')
    glyph.setAttribute('d',icons[type])
    svg.append(glyph)
    b.append(svg,label)
    Object.assign(b.style,{left:n.x+n.pad+'px',top:n.y+n.h/2-33+'px',maxWidth:n.graph+'px'})
    if(n.graph<108&&label.length>=5)svg.style.display='none'
    b.onclick=()=>open(n.id)
    world.append(b)
  }
  return {button,refresh}
}
