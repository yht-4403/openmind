// 右侧面板、内联图和离线编辑器共用大纲顺序。根主题不占序号或阅读步数。
;(function(factory){
  if(typeof module!=='undefined')module.exports=factory(require('./core.js'))
  else window.MapReading=factory(window.MapCore)
})(core=>{
  function options(input={}){
    const {numberDepth=3,guide='nodes'}=input
    if(!Number.isInteger(numberDepth)||numberDepth<0||numberDepth>17)throw Error('编号深度应为 0 至 17。')
    if(!['branches','nodes'].includes(guide)&&!(Number.isInteger(guide)&&guide>=1&&guide<=17))
      throw Error('引导范围应为 branches、nodes 或 1 至 17。')
    return {numberDepth,guide}
  }
  function plan(root,guide,closed,scope='',includeFolded=false){
    const entries=new Map(),steps=[]
    function visit(parent,depth,path){
      parent.children.forEach((node,i)=>{
        const id=node.id,inside=!scope||id===scope||path.includes(scope)
        const info={id,topic:node.topic,path,depth,number:core.siblingNumber(parent.children,i),branch:!!node.children.length}
        entries.set(id,info)
        const level=scope?depth-(entries.get(scope)?.depth||0):depth
        if(inside&&(guide==='nodes'||(guide==='branches'?level===1||info.branch:level<=guide)||id===scope))
          steps.push(info)
        if(includeFolded||!closed(node))visit(node,depth+1,[...path,id])
      })
    }
    visit(root,1,[])
    function closest(id){
      const chain=[...(entries.get(id)?.path||[]),id].reverse()
      return chain.find(key=>steps.some(s=>s.id===key))
    }
    function lit(id,focus){
      return !focus||id===focus||entries.get(id)?.path.includes(focus)||entries.get(focus)?.path.includes(id)
    }
    if(scope&&!steps.some(info=>info.path.includes(scope)))return plan(root,guide,closed,'',includeFolded)
    function next(id,delta){
      const i=steps.findIndex(n=>n.id===id)
      if(!steps.length)return
      return steps[((i<0&&delta<0?0:i)+delta+steps.length)%steps.length]
    }
    return {entries,steps,closest,lit,scope,next,canLimit:id=>!!entries.get(id)?.branch&&
      [...entries.values()].some(info=>info.path.at(-1)===id)}
  }
  // 使用原生弹层。每次选择立即生效，关闭后把焦点交回触发按钮。
  function controls(trigger,apply,{allowScope=true}={}){
    const menu=document.createElement('section')
    menu.id='readingOptions'
    menu.setAttribute('popover','auto')
    menu.setAttribute('aria-label','阅读设置')
    document.body.append(menu)
    trigger.setAttribute('popovertarget',menu.id)
    trigger.title='设置序号和引导范围'
    trigger.setAttribute('aria-label','阅读设置')
    menu.innerHTML=`
      <header><strong>阅读设置</strong><button id="readReset">恢复默认</button></header>
      <fieldset><legend>主题序号</legend>
        <div class="readChoice">
          <button id="numbersOff">关闭</button>
          <div class="depthPicker" id="numberPicker">
            <button aria-label="减少编号层级">−</button><button>前 3 级</button><button aria-label="增加编号层级">+</button>
          </div>
          <button id="numbersAll">全部</button>
        </div>
      </fieldset>
      <fieldset><legend>按 ↓ 键时，停在哪里</legend>
        <div class="readChoice">
          <button id="guideNodes">每个节点</button>
          <button id="guideBranches">每个分支</button>
          <button id="guideLevels">按层级</button>
        </div>
        <div class="guideHelp">
          <small id="guideNote"></small>
          <div class="depthPicker" id="guidePicker" hidden>
            <button aria-label="减少引导层级">−</button><span></span><button aria-label="增加引导层级">+</button>
          </div>
        </div>
      </fieldset>
      <footer><button id="readScope" hidden></button><button id="readToggle"></button></footer>`
    const get=id=>menu.querySelector('#'+id)
    const press=(b,yes)=>b.setAttribute('aria-pressed',String(yes))
    function picker(id,key,initial,max){
      const el=get(id),[less,label,more]=el.children
      let level=initial
      const use=()=>apply({[key]:level})
      less.onclick=()=>apply({[key]:level-1})
      more.onclick=()=>apply({[key]:level+1})
      if(label.tagName==='BUTTON')label.onclick=use
      return {use,set(value,selected){
        if(selected)level=value
        label.textContent='前 '+level+' 级'
        if(label.tagName==='BUTTON')press(label,selected)
        el.classList.toggle('chosen',selected)
        less.disabled=level===1;more.disabled=level===max
      }}
    }
    const numbering=picker('numberPicker','numberDepth',3,16)
    const guiding=picker('guidePicker','guide',1,17)
    get('numbersOff').onclick=()=>apply({numberDepth:0})
    get('numbersAll').onclick=()=>apply({numberDepth:17})
    get('guideNodes').onclick=()=>apply({guide:'nodes'})
    get('guideBranches').onclick=()=>apply({guide:'branches'})
    get('guideLevels').onclick=guiding.use
    const start=get('readToggle'),limit=get('readScope')
    get('readReset').onclick=()=>apply(options())
    start.onclick=()=>{menu.hidePopover();apply({toggle:true})}
    limit.onclick=()=>{menu.hidePopover();apply({scope:true})}
    menu.addEventListener('beforetoggle',e=>{
      if(e.newState!=='open')return
      const r=trigger.getBoundingClientRect()
      menu.style.right=Math.max(6,Math.min(innerWidth-324,innerWidth-r.right))+'px'
      menu.style.top=Math.max(6,Math.min(r.bottom+8,innerHeight-320))+'px'
    })
    return {
      open:()=>menu.matches(':popover-open'),
      sync({numberDepth,guide},focus,plan){
        // 面板的范围由讲解指定，只有已经限定时才提供退出按钮。
        limit.hidden=!plan.scope&&(!allowScope||!plan.canLimit(focus))
        limit.textContent=plan.scope?'恢复全图阅读':'只在当前分支内翻页'
        trigger.classList.toggle('scoped',!!plan.scope)
        trigger.title=plan.scope?'阅读范围为「'+plan.entries.get(plan.scope).topic+'」':'设置序号和引导范围'
        press(get('numbersOff'),!numberDepth)
        press(get('numbersAll'),numberDepth===17)
        numbering.set(numberDepth,numberDepth>0&&numberDepth<17)
        const levels=Number.isInteger(guide)
        press(get('guideNodes'),guide==='nodes')
        press(get('guideBranches'),guide==='branches')
        press(get('guideLevels'),levels)
        guiding.set(guide,levels)
        get('guidePicker').hidden=!levels
        get('guideNote').textContent=levels?'只读到指定层级':guide==='nodes'?'逐条阅读，自动展开沿途的子项。':'看一级标题和有子项的主题，跳过细节。'
        start.textContent=focus?'退出引导':'开始引导'
        start.disabled=!plan.steps.length
      }
    }
  }
  return {options,plan,controls}
})
