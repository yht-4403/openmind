// 文字光标由浏览器处理。选中分支时焦点转到大纲，避免把节点操作写进文字。
function makeEditor({change,menuFor,sendPaste,validate,prepareNew}){
  const topic=$('topic'),rows=$('rows'),marks=$('marks'),paper=$('paper'),bar=$('batch')
  const B=Branches
  let root,all=[],byNode,dirty=false,history=[],future=[],editing=null
  let selected=new Set(),anchor=null,cursor=null,drag=null
  topic.setAttribute('aria-placeholder','文档标题')
  function text(node,el){
    const value=el.textContent.trim()
    if(value.length>Outline.limits.length){
      notify('每个主题最多 240 个字符。请拆成两个主题。')
      return false
    }
    if(value)node.topic=value
    return !!value
  }
  function commit(){
    if(!editing)return
    const {node,el}=editing
    editing=null
    if(dirty){
      text(node,el)
      if(el.textContent!==node.topic)el.textContent=node.topic
      dirty=false
      change(root)
    }
  }
  function snapshot(){
    return {data:JSON.stringify(root),pick:all.flatMap((e,i)=>selected.has(e.node)?[i]:[]),
      active:Math.max(0,all.findIndex(e=>e.el===document.activeElement))}
  }
  function record(state){
    history.push(state)
    if(history.length>60)history.shift()
    future=[]
  }
  function clear(){
    selected.clear();cursor=anchor=null
    bar.hidden=true
    for(const row of rows.querySelectorAll('.picked'))row.classList.remove('picked')
  }
  function focus(el,offset){
    clear()
    if(!el)return
    el.focus({preventScroll:true})
    const selection=getSelection(),range=document.createRange()
    range.selectNodeContents(el)
    if(offset!==undefined){
      if(el.firstChild)range.setStart(el.firstChild,Math.min(offset,el.firstChild.length))
      range.collapse(true)
    }
    selection.removeAllRanges();selection.addRange(range)
    el.scrollIntoView({block:'nearest'})
  }
  function pick(nodes,start=nodes[0],end=nodes.at(-1),scroll=true){
    selected=new Set(nodes.filter(n=>n!==root&&byNode.has(n)))
    if(!selected.size){clear();return}
    anchor=start;cursor=end
    getSelection().removeAllRanges()
    rows.focus({preventScroll:true})
    const top=new Set(B.roots(root,selected))
    const mark=(node,parentSelected)=>{
      const active=parentSelected||top.has(node)
      if(byNode.has(node))byNode.get(node).row.classList.toggle('picked',active)
      for(const child of node.children)mark(child,active)
    }
    root.children.forEach(n=>mark(n,false))
    bar.hidden=false
    $('batchCount').textContent=top.size+' 个分支'
    if(scroll)byNode.get(end)?.row.scrollIntoView({block:'nearest'})
  }
  function between(start,end,scroll=true){
    const a=byNode.get(start)?.index,b=byNode.get(end)?.index
    if(!a||!b)return
    pick(all.slice(Math.min(a,b),Math.max(a,b)+1).map(x=>x.node),start,end,scroll)
  }
  function undo(redo){
    commit()
    const from=redo?future:history,to=redo?history:future
    if(!from.length)return
    to.push(snapshot())
    restore(from.pop())
  }
  function restore(state){
    root=JSON.parse(state.data)
    change(root);draw()
    if(state.pick.length)pick(state.pick.map(i=>all[i]?.node))
    else focus((all[state.active]||all[0]).el,0)
  }
  // 每次操作只保存一个快照。跨层、超限或循环移动都不留下半次修改。
  function apply(fn){
    commit()
    const before=snapshot()
    try{
      const next=fn()
      Outline.normalize(root)
      validate?.(root)
      if(JSON.stringify(root)!==before.data)record(before)
      change(root);draw()
      if(next.select?.length)pick(next.select)
      else focus((byNode.get(next.node)||all[0]).el,next.offset)
    }catch(e){
      if(JSON.stringify(root)!==before.data)restore(before)
      notify(e.message)
    }
  }
  function operate(cmd,one,target,where){
    const set=one?new Set([one]):selected
    if(!set.size)return
    const first=B.roots(root,set)[0]
    const previous=all[byNode.get(first).index-1].node
    apply(()=>{
      const nodes=B.run(root,set,cmd,target,where)
      const node=nodes[0]||previous
      return {node,offset:node.topic.length,select:one?null:nodes}
    })
  }
  function insert(entry,child=false,split){
    apply(()=>{
      const {node,parent}=entry
      const next={topic:'新主题',children:[],expanded:true}
      prepareNew?.(next)
      if(split!==undefined){
        next.topic=node.topic.slice(split).trim()||'新主题'
        node.topic=node.topic.slice(0,split).trim()||'新主题'
      }
      if(child){
        node.expanded=true;node.children.push(next)
      }else parent.children.splice(parent.children.indexOf(node)+1,0,next)
      return {node:next,offset:split===undefined?undefined:0}
    })
  }
  function merge(entry){
    const {node,parent,index,el}=entry
    const empty=!el.textContent.trim()
    const prev=all[index-1].node
    if(!empty&&prev===root)return
    const dest=prev
    const offset=dest.topic.length
    apply(()=>{
      const i=parent.children.indexOf(node)
      if(empty){
        parent.children.splice(i,1,...node.children)
      }else{
        dest.topic+=node.topic
        parent.children.splice(i,1)
        dest.expanded=true;dest.children.push(...node.children)
      }
      return {node:dest,offset}
    })
  }
  function paste(e,entry){
    const value=e.clipboardData.getData('text/plain')
    if(!value.trim())return
    if(entry?.node===root){
      if(value.trim().includes('\n')||value.length>Outline.limits.length){e.preventDefault();commit();sendPaste(value)}
      return
    }
    if(entry&&!value.trim().includes('\n')&&value.length<=Outline.limits.length&&!/^\s*[-*+]\s/.test(value))return
    e.preventDefault()
    const replace=entry&&(!entry.el.textContent.trim()||
      (getSelection().toString()===entry.el.textContent&&!entry.node.children.length))
    apply(()=>{
      const nodes=B.paste(value,Outline)
      if(!nodes.length)throw Error('请粘贴大纲。')
      if(prepareNew)for(const node of nodes)for(const child of B.index(node).order)prepareNew(child)
      const set=entry?[entry.node]:B.roots(root,selected)
      const {parent}=byNode.get(set[0]),list=parent.children
      const at=list.indexOf(set[0])
      if(!entry){
        if(set.some(n=>byNode.get(n).parent!==parent))throw Error('请在同级分支上粘贴。')
        B.remove(set,B.index(root).parents)
      }
      if(replace&&entry.node.children.length)nodes.at(-1).children.push(...entry.node.children)
      list.splice(at+(entry&&!replace?1:0),replace?1:0,...nodes)
      return {select:nodes}
    })
  }
  function onkey(e){
    if(e.isComposing||e.keyCode===229)return
    const ctrl=e.ctrlKey||e.metaKey,k=e.key,key=k.toLowerCase()
    const field=e.target.closest('[contenteditable]')
    if(!field&&e.target!==rows)return
    const entry=field?all.find(x=>x.el===field):null
    const current=entry?.node||cursor
    const batch=selected.size>0
    const stop=()=>e.preventDefault()
    if(ctrl&&key==='a'){
      stop()
      const sel=getSelection()
      if(field&&!batch&&field.textContent&&!(sel.containsNode(field.firstChild,true)&&sel.toString()===field.textContent)){
        sel.selectAllChildren(field)
      }else pick(root.children)
      return
    }
    if(ctrl&&(key==='z'||key==='y')&&(!dirty||batch)){
      stop();undo(e.shiftKey||key==='y');return
    }
    if(!current)return
    const index=byNode.get(current)?.index
    if(k==='Escape'&&batch){stop();focus(byNode.get(current).el,0);return}
    if(k==='ArrowDown'||k==='ArrowUp'){
      const down=k==='ArrowDown',sel=getSelection()
      const next=all[index+(down?1:-1)]
      if(e.altKey&&!ctrl&&index){
        stop();operate(down?'down':'up',batch?null:current)
      }else if(e.shiftKey&&!ctrl&&index){
        stop();between(anchor||current,next?.parent?next.node:current)
      }else if(batch||field&&sel.isCollapsed&&sel.anchorOffset===(down?field.textContent.length:0)){
        if(next){stop();focus(next.el,down?0:next.el.textContent.length)}
      }
      return
    }
    if(k==='Tab'&&index){
      stop();operate(e.shiftKey?'outdent':'indent',batch?null:current);return
    }
    if(batch){
      if(k==='Delete'||k==='Backspace'){stop();operate('delete')}
      else if(k==='ArrowLeft'||k==='ArrowRight'){stop();operate(k==='ArrowLeft'?'fold':'expand')}
      else if(k==='Enter'){stop();focus(byNode.get(current).el)}
      return
    }
    if(!field)return
    if(k==='Enter'){
      stop()
      if(current===root&&all.length>1){focus(all[1].el,0);return}
      const sel=getSelection(),offset=sel.anchorOffset
      if(!field.textContent.trim()&&current!==root){
        if(entry.parent!==root)operate('outdent',current)
        else merge(entry)
        return
      }
      const split=sel.isCollapsed&&offset>0&&offset<field.textContent.length
      insert(entry,current===root||ctrl,split&&!ctrl?offset:undefined)
    }else if(k==='Backspace'&&current!==root&&getSelection().isCollapsed&&getSelection().anchorOffset===0){
      stop();merge(entry)
    }
  }
  $('note').addEventListener('keydown',onkey)
  // 点击大纲留白后，全选仍应局限于本篇大纲。
  paper.addEventListener('mousedown',e=>{
    if(e.target===paper||e.target===$('note')||e.target===rows){
      e.preventDefault();rows.focus({preventScroll:true})
    }
  })
  document.addEventListener('keydown',e=>{
    if(root&&paper.getClientRects().length&&!paper.inert&&e.target===document.body&&!modal.open&&menu.hidden&&
       (e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='a'){
      e.preventDefault();pick(root.children)
    }
  })
  function edit(entry){
    const {el,node}=entry
    el.onfocus=()=>{clear();editing={el,node}}
    el.onbeforeinput=e=>{
      if(e.isComposing||!e.inputType.startsWith('insert')||!e.data)return
      if(el.textContent.length-getSelection().toString().length+e.data.length>Outline.limits.length){
        e.preventDefault();notify('每个主题最多 240 个字符。请拆分后粘贴。')
      }
    }
    el.oninput=e=>{
      if(!dirty)record(snapshot())
      dirty=true
      if(!e.isComposing&&text(node,el)){
        change(root)
        if(node!==root)entry.row.querySelector('.bullet').setAttribute('aria-label',node.topic)
      }
    }
    el.onblur=commit
    el.onpaste=e=>paste(e,entry)
  }
  rows.onpaste=e=>{if(e.target===rows&&selected.size)paste(e)}
  function clipboard(e){
    if(!selected.size||!e.clipboardData)return
    e.preventDefault()
    e.clipboardData.setData('text/plain',B.clip(B.roots(root,selected)))
    if(e.type==='cut')operate('delete')
  }
  rows.oncopy=rows.oncut=clipboard
  function batchAction(cmd){
    if(cmd==='cancel'){focus(byNode.get(cursor)?.el,0);return}
    if(cmd==='copy'){copyText(B.clip(B.roots(root,selected)),'分支');return}
    operate(cmd)
  }
  bar.onmousedown=e=>e.preventDefault()
  bar.onclick=e=>{
    const cmd=e.target.closest('button')?.dataset.cmd
    if(cmd&&selected.size)batchAction(cmd)
  }
  // 拖文字跨行选择，拖圆点移动。只在跨行后接管浏览器原有的文字选择。
  let pendingClick=false,dropRow,raf=0
  function release(){
    drag=null
    if(dropRow)delete dropRow.dataset.drop
    dropRow=null
    cancelAnimationFrame(raf)
    document.body.classList.remove('dragBranches')
  }
  document.addEventListener('pointerdown',e=>{
    pendingClick=false
    if(e.button!==0||bar.contains(e.target))return
    const row=e.target.closest('#rows .row')
    if(!row||e.target.closest('.rowmenu,.twisty')){clear();return}
    const node=row.entry.node
    if(e.shiftKey||e.metaKey||e.ctrlKey){
      e.preventDefault();pendingClick=true
      const start=anchor||editing?.node
      if(e.shiftKey&&start&&start!==root)between(start,node)
      else{
        const next=new Set(selected)
        if(!next.size&&editing&&editing.node!==root&&editing.node!==node)next.add(editing.node)
        if(next.has(node))next.delete(node);else next.add(node)
        const items=[...next]
        pick(items,next.has(anchor)?anchor:items[0],items.at(-1))
      }
      return
    }
    if(e.pointerType==='touch'){clear();return}
    const move=!!e.target.closest('.bullet')
    if(move)e.preventDefault()
    else clear()
    drag={node,move,nodeSelected:row.classList.contains('picked'),x:e.clientX,y:e.clientY,active:false}
  },true)
  rows.addEventListener('click',e=>{
    if(pendingClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();pendingClick=false}
  },true)
  function point(x,y){
    const rect=paper.getBoundingClientRect()
    const height=rect.height
    const yy=Math.min(rect.bottom-6,Math.max(rect.top+6,y))
    const matches=all.slice(1)
    const closest=matches.find(a=>a.row.getBoundingClientRect().bottom>yy)||matches.at(-1)
    if(!closest)return
    if(!drag.active){
      if(drag.move?Math.hypot(x-drag.x,y-drag.y)<5:closest.node===drag.node)return
      drag.active=true;pendingClick=true
      document.body.classList.add('dragBranches')
      if(drag.move&&!drag.nodeSelected)pick([drag.node],drag.node,drag.node,false)
    }
    getSelection().removeAllRanges()
    if(!drag.move){
      if(cursor!==closest.node)between(drag.node,closest.node,false)
    }else{
      if(dropRow)delete dropRow.dataset.drop
      dropRow=closest.row
      const box=dropRow.getBoundingClientRect(),ratio=(yy-box.y)/box.height
      dropRow.dataset.drop=ratio<.28?'before':ratio>.72?'after':'inside'
    }
    const edge=Math.min(36,height/6)
    const speed=yy<rect.top+edge?-12:yy>rect.bottom-edge?12:0
    if(speed)raf=requestAnimationFrame(()=>{
      if(!drag)return
      paper.scrollTop+=speed;point(x,y)
    })
  }
  document.addEventListener('pointermove',e=>{
    if(!drag)return
    if(!(e.buttons&1)){release();return}
    cancelAnimationFrame(raf)
    point(e.clientX,e.clientY)
  })
  document.addEventListener('pointerup',()=>{
    if(!drag)return
    if(dropRow)operate('drop',null,dropRow.entry.node,dropRow.dataset.drop)
    else if(drag.active)getSelection().removeAllRanges()
    release()
  })
  document.addEventListener('pointercancel',release)
  window.addEventListener('blur',release)
  function draw(){
    clear();editing=null;dirty=false
    rows.replaceChildren();marks.replaceChildren()
    topic.textContent=root.topic
    all=[{node:root,el:topic,index:0}];edit(all[0])
    function build(node,parent,container){
      const block=document.createElement('div'),row=document.createElement('div')
      block.className='block';row.className='row'
      const el=document.createElement('div')
      el.className='body';el.contentEditable='plaintext-only';el.spellcheck=false
      el.textContent=node.topic
      const entry={node,parent,el,index:all.length,row}
      row.entry=entry;all.push(entry);edit(entry)
      if(node.id)row.dataset.line=node.id
      const remove=()=>{
        if(!node.children.length||confirm('同时删除该主题及其子主题？'))operate('delete',node)
      }
      const opts=action('',()=>menuFor(opts,node,()=>insert(entry,true),()=>insert(entry),remove,()=>pick([node])),'more')
      opts.className='rowmenu';opts.setAttribute('aria-label','主题操作')
      row.append(opts)
      const fold=()=>operate(node.expanded===false?'expand':'fold',node)
      if(node.children.length){
        const twist=action('',fold,'down')
        twist.className='twisty'
        twist.setAttribute('aria-label',node.expanded===false?'展开':'折叠')
        twist.setAttribute('aria-expanded',node.expanded!==false)
        row.append(twist)
      }
      const bullet=action('',node.children.length?fold:()=>focus(el,0))
      bullet.className='bullet';bullet.setAttribute('aria-label',node.topic)
      bullet.title='拖动圆点移动分支，按住 Shift 点选一段'
      row.append(bullet,el);block.append(row);container.append(block)
      if(parent===root){
        const mark=document.createElement('button')
        mark.title=node.topic;mark.setAttribute('aria-label',node.topic)
        mark.onclick=()=>el.scrollIntoView({block:'start'});marks.append(mark)
      }
      if(node.expanded===false&&node.children.length)block.classList.add('closed')
      else if(node.children.length){
        const group=document.createElement('div')
        group.className='children'
        node.children.forEach(c=>build(c,node,group))
        block.append(group)
      }
    }
    root.children.forEach(c=>build(c,root,rows))
    byNode=new Map(all.map(e=>[e.node,e]))
    $('append').onclick=()=>insert(all[0],true)
    highlight()
  }
  function highlight(){
    const blocks=[...rows.children]
    let index=blocks.findIndex(b=>b.getBoundingClientRect().bottom>115)
    if(index<0)index=blocks.length-1
    marks.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',i===index))
  }
  paper.onscroll=highlight
  return {
    flush:commit,
    locate(id){
      const entry=all.find(e=>e.node.id===id)||all[0]
      focus(entry.el,entry.el.textContent.length)
      if(entry.index)entry.el.scrollIntoView({block:'center'})
    },
    pasteChildren(text){
      apply(()=>{
        const nodes=B.paste(text,Outline)
        if(prepareNew)for(const node of nodes)for(const child of B.index(node).order)prepareNew(child)
        root.children.push(...nodes)
        return {select:nodes}
      })
    },
    show(tree,reset=false){
      if(reset||root!==tree){history=[];future=[]}
      root=tree;draw()
      if(reset)paper.scrollTop=0
    }
  }
}
