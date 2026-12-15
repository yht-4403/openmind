// 在当前图的全部主题中查找，包含尚未展开的分支。键盘浏览结果时不移动画布。
window.createFinder=function({tree,go}){
  const $=id=>document.getElementById(id)
  const dialog=$('finder'),field=$('query'),list=$('matches'),label=$('matchCount')
  let items=[],results=[],active=-1
  function collect(){
    items=[]
    function add(node,path){
      const text=node.topic.replace(/\s*↗\s*$/u,'')||node.topic
      items.push({id:node.id,text,path})
      for(const child of node.children)add(child,[...path,text])
    }
    add(tree(),[])
  }
  function highlight(i){
    if(!results.length)return
    list.children[active]?.setAttribute('aria-selected','false')
    active=(i+results.length)%results.length
    const row=list.children[active]
    row.setAttribute('aria-selected','true')
    field.setAttribute('aria-activedescendant',row.id)
    row.scrollIntoView({block:'nearest'})
  }
  function select(i){
    const hit=results[i]
    if(!hit)return
    dialog.close()
    go(hit.id)
  }
  function filter(keep){
    const previous=keep?results[active]?.id:''
    const term=field.value.trim().toLowerCase()
    results=term?items.filter(item=>item.text.toLowerCase().includes(term)):items.filter(item=>item.path.length===1)
    label.textContent=term?'找到 '+results.length+' 个主题':'一级分支 · '+results.length
    list.replaceChildren()
    active=-1
    field.removeAttribute('aria-activedescendant')
    if(!results.length){
      const p=document.createElement('p')
      p.textContent=term?'没有找到匹配的主题，换个关键词试试。':'这张图还没有分支。'
      list.append(p)
      return
    }
    results.forEach(({text,path},i)=>{
      const row=document.createElement('button')
      row.id='match-'+i
      row.tabIndex=-1
      row.setAttribute('role','option')
      row.setAttribute('aria-selected','false')
      const name=document.createElement('span')
      if(term){
        const offset=text.toLowerCase().indexOf(term)
        const mark=document.createElement('mark')
        mark.textContent=text.slice(offset,offset+term.length)
        name.append(text.slice(0,offset),mark,text.slice(offset+term.length))
      }else name.textContent=text
      row.append(name)
      if(term&&path.length){
        const parent=document.createElement('small')
        parent.textContent=path.slice(-2).join('  ›  ')
        row.append(parent)
      }
      row.title=[...path,text].join('  ›  ')
      row.onclick=()=>select(i)
      list.append(row)
    })
    highlight(Math.max(0,results.findIndex(row=>row.id===previous)))
  }
  function open(){
    if(!tree()||dialog.open)return
    collect()
    field.value=''
    dialog.showModal()
    filter(false)
    field.focus()
  }
  $('find').onclick=open
  $('closeFind').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  field.oninput=()=>filter(false)
  field.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229)return
    if(e.key==='Escape'){e.preventDefault();dialog.close();return}
    if(e.key==='ArrowDown'||e.key==='ArrowUp')highlight(active+(e.key==='ArrowDown'?1:-1))
    else if(e.key==='Enter')select(active)
    else return
    e.preventDefault()
  }
  return {open,refresh(){if(dialog.open){collect();filter(true)}}}
}
