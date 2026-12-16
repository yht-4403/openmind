// 编辑、选区、拖放、粘贴与撤销由完整版 makeEditor 统一处理。
// 此处只对接会话版本、稳定 ID、折叠和手改保护。
function outlineIndex(root){
  const {order,parents}=Branches.index(root),items=new Map()
  for(const n of order)items.set(n.id,{node:n,parent:parents.get(n)?.id,children:n.children.map(c=>c.id)})
  return items
}
function outlineChanges(base,draft,doc){
  const before=outlineIndex(base.tree),wanted=outlineIndex(draft),latest=outlineIndex(doc.tree)
  const ops=[]
  const conflict=()=>{throw Error('同一处也被改过，草稿已保留。请复制要保留的内容，再放弃修改，对照最新版编辑。')}
  if(base.mapId!==doc.mapId)conflict()
  const checked=new Set()
  function checkParent(id){
    if(!before.has(id)||before.get(id).added||checked.has(id))return
    if(before.get(id).children.join(',')!==latest.get(id)?.children.join(','))conflict()
    checked.add(id)
  }
  // 按目标树自顶向下移动。即将迁出的子项不影响留在原位的兄弟顺序。
  for(const [id,item] of wanted){
    const old=before.get(id),now=latest.get(id)
    if(old&&item.node.topic!==old.node.topic){
      if(now?.node.topic!==old.node.topic)conflict()
      ops.push({op:'rename',id,topic:item.node.topic})
    }
    if(!item.parent)continue
    const parent=item.parent,sequence=wanted.get(parent).children
    const siblings=before.get(parent)?.children||[]
    const pos=sequence.indexOf(id),prev=sequence[pos-1]
    const kept=siblings.filter(key=>wanted.get(key)?.parent===parent)
    if(old?.parent===parent&&kept[pos]===id)continue
    checkParent(parent)
    if(old){
      if(now?.parent!==old.parent)conflict()
      checkParent(old.parent)
      const from=before.get(old.parent).children
      from.splice(from.indexOf(id),1)
    }else{
      if(now)conflict()
      before.set(id,{children:[],parent,node:item.node,added:true})
    }
    const index=prev?siblings.indexOf(prev)+1:0
    siblings.splice(index,0,id)
    ops.push({op:old?'move':'add',id,parentId:parent,index,...(old?{}:{topic:item.node.topic})})
  }
  // 先移走保留的分支，删除按子项在前的顺序提交。服务端仍逐项验证。
  for(const [id,item] of [...before].reverse()){
    if(wanted.has(id))continue
    const now=latest.get(id)
    if(now?.parent!==item.parent||JSON.stringify(now?.node)!==JSON.stringify(item.node))conflict()
    ops.push({op:'remove',id})
  }
  return ops
}
function createPanelOutline({current,onEdit,update,position,onFold}){
  const panel=$('outlineEditor'),notice=$('outlineNotice')
  let base,draft,saving=false,confirming=false,modified=false,initialFolded
  const message=text=>{notice.textContent=text;notice.hidden=!text}
  const editor=makeEditor({
    menuFor,sendPaste:text=>editor.pasteChildren(text),
    prepareNew:node=>{node.id='n'+crypto.randomUUID()},
    validate(root){
      const items=outlineIndex(root)
      for(const {node} of items.values()){
        if((node.targetId||node.chapterId)&&node.children.length)throw Error('链接下不能添加子项。')
        if(node.targetId&&!items.has(node.targetId))throw Error('请先移除指向该主题的链接。')
      }
      for(const node of Branches.index(base.tree).order){
        if(!items.has(node.id)&&(node.imageKey||node.htmlKey||node.diagramKey))throw Error('请先在导图中处理配图、HTML 或子图，已保留原分支。')
      }
    },
    change(root){
      draft=root
      confirming=false
      message('')
      sync()
    }
  })
  function sync(){
    const items=outlineIndex(draft),old=outlineIndex(base.tree)
    modified=items.size!==old.size||[...items].some(([id,{node,children}])=>
      node.topic!==old.get(id)?.node.topic||children.join(',')!==old.get(id)?.children.join(','))
    $('saveOutline').disabled=saving||!modified
    $('cancelOutline').hidden=!modified
    $('cancelOutline').textContent=confirming?'确认放弃':'放弃修改'
    $('outlineInfo').textContent=saving?'保存中…':modified?'未保存':''
    $('count').textContent=stats(draft)
  }
  function load(doc,id){
    base=doc;draft=structuredClone(doc.tree)
    const {focus,folded}=position()
    initialFolded=new Set(folded)
    const {order,parents}=Branches.index(draft)
    for(const node of order)node.expanded=!folded.has(node.id)
    const target=order.find(n=>n.id===(id||focus))||draft
    for(let p=parents.get(target);p;p=parents.get(p))p.expanded=true
    confirming=false;message('')
    editor.show(draft,true)
    editor.locate(target.id)
    sync()
  }
  function open(){
    if(!current()||panel.open)return
    panel.showModal()
    load(current())
  }
  function applyFolds(){
    const changes=new Map()
    for(const n of Branches.index(draft).order){
      if(n!==draft&&n.children.length&&initialFolded.has(n.id)!==(n.expanded===false))
        changes.set(n.id,n.expanded===false)
    }
    if(changes.size)onFold(changes)
  }
  async function save(close){
    if(saving)return
    editor.flush()
    const id=panel.querySelector('#rows .row:focus-within,.row.picked')?.entry?.node.id
    try{
      if(modified){
        const doc=current(),outlineOps=outlineChanges(base,draft,doc)
        saving=true;panel.inert=true;sync()
        const result=await onEdit({mapId:doc.mapId,baseVersion:doc.version,outlineOps})
        update(result)
      }
      applyFolds()
      panel.inert=false
      if(close)panel.close()
      else load(current(),id)
    }catch(e){message(e.message)}
    finally{saving=false;panel.inert=false;sync()}
  }
  function discard(){
    if(saving)return
    editor.flush()
    if(!modified){applyFolds();return panel.close()}
    if(confirming)return load(current())
    confirming=true
    message('再次确认后会放弃未保存的改动。')
    sync()
  }
  $('toOutline').onclick=open
  $('toMap').onclick=()=>save(true)
  $('saveOutline').onclick=()=>save(false)
  $('cancelOutline').onclick=discard
  panel.oncancel=e=>{e.preventDefault();discard()}
  panel.addEventListener('close',()=>{closeMenus();$('toast').hidden=true})
  panel.addEventListener('keydown',e=>{
    if(e.isComposing||saving)return
    if(e.key==='Escape'&&(!menu.hidden||!$('batch').hidden)){
      e.stopPropagation()
      e.preventDefault()
      if(menu.hidden)$('batch').querySelector('[data-cmd=cancel]').click()
      else closeMenus()
    }
    if(e.altKey&&e.code==='KeyO'){e.preventDefault();save(true)}
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save(false)}
  },true)
  addEventListener('beforeunload',e=>{if(panel.open&&modified)e.preventDefault()})
  return {open,dialog:panel,refresh(){
    if(!panel.open||saving)return
    if(!modified)load(current(),document.activeElement.closest('.row')?.entry?.node.id)
    else message('导图有更新。保存时会核对你改过的内容。')
  }}
}
