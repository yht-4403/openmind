// 只移动选区中最外层的分支。父子同时入选时，子节点随父节点移动一次。
;(function(api){
  if(typeof module!=='undefined')module.exports=api
  else window.Branches=api
})((()=>{
  function index(root){
    const order=[],parents=new Map()
    function walk(node,parent){
      order.push(node);parents.set(node,parent)
      for(const child of node.children)walk(child,node)
    }
    walk(root,null)
    return {order,parents}
  }
  function roots(root,selection){
    const result=[]
    function visit(node){
      if(selection.has(node)){result.push(node);return}
      node.children.forEach(visit)
    }
    root.children.forEach(visit)
    return result
  }
  function remove(nodes,parents){
    for(const node of nodes){
      const list=parents.get(node).children
      list.splice(list.indexOf(node),1)
    }
  }
  // 先核对边界，再整体移动。调用者统一校验深度，失败时回滚。
  function run(root,selection,command,target,position){
    const nodes=roots(root,selection)
    if(!nodes.length)return []
    const {parents}=index(root)
    const set=new Set(nodes)
    const parent=parents.get(nodes[0]),siblings=parent.children
    if(command==='delete'){remove(nodes,parents);return []}
    if(command==='fold'||command==='expand'){
      for(const node of nodes)if(node.children.length)node.expanded=command==='expand'
      return nodes
    }
    if(command==='drop'){
      if(!target||target===root||!parents.has(target))throw Error('请选择放置位置。')
      for(let p=target;p;p=parents.get(p))if(set.has(p))throw Error('不能移到选中分支内部。')
      remove(nodes,parents)
      if(position==='inside'){
        target.expanded=true;target.children.push(...nodes)
      }else{
        const list=parents.get(target).children
        list.splice(list.indexOf(target)+(position==='after'?1:0),0,...nodes)
      }
      return nodes
    }
    if(nodes.some(n=>parents.get(n)!==parent))throw Error('请选同一父主题下的分支，或拖动圆点指定位置。')
    const first=siblings.indexOf(nodes[0]),last=siblings.indexOf(nodes.at(-1))
    if(command==='indent'){
      if(first===0)throw Error('上方没有可作为父主题的同级项。')
      const previous=siblings[first-1]
      remove(nodes,parents)
      previous.expanded=true
      previous.children.push(...nodes)
    }else if(command==='outdent'){
      const grand=parents.get(parent)
      if(!grand)throw Error('已经是一级主题。')
      remove(nodes,parents)
      grand.children.splice(grand.children.indexOf(parent)+1,0,...nodes)
    }else if(command==='up'||command==='down'){
      const up=command==='up'
      if(up?first===0:last===siblings.length-1)throw Error(up?'已经在最上方。':'已经在最下方。')
      for(const n of up?nodes:[...nodes].reverse()){
        const i=siblings.indexOf(n),j=i+(up?-1:1)
        siblings[i]=siblings[j];siblings[j]=n
      }
    }else throw Error('不支持该操作。')
    return nodes
  }
  function clip(nodes){
    const lines=[]
    function row(node,level){
      lines.push('  '.repeat(level)+'- '+node.topic)
      for(const child of node.children)row(child,level+1)
    }
    nodes.forEach(n=>row(n,0))
    return lines.join('\n')
  }
  function paste(value,O){
    const text=value.trimEnd().replace(/^\s*\n/,'').replace(/\r\n?/g,'\n')
    if(!text.trim())throw Error('请粘贴有内容的主题。')
    if(/^#\s|^\s*\{|^```/.test(text))return [O.fromPaste(text)]
    const lines=text.split('\n').filter(line=>line.trim())
    if(lines.length>O.limits.nodes)throw Error('最多支持 500 个节点。')
    const clean=lines.map(s=>/^\s*(?:#{2,6}|[-*+•·◦]|\d+[.)])\s+/.test(s)?s:s.replace(/^(\s*)/,'$1- '))
    return O.fromPaste('# 粘贴\n'+clean.join('\n')).children
  }
  return {roots,index,remove,run,clip,paste}
})())
