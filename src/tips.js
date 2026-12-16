// 只给操作控件加提示。正文和跨分支链接保留原有的指向反馈。
function installViewTips(){
  const hints={
    toOutline:'编辑标题和层级 · ⌥ O / Alt O',toMap:'保存修改并返回导图 · ⌥ O / Alt O',
    returnLink:'回到跳转前的位置',overview:'回到目录，恢复最初展开的分支',
    locationLabel:b=>b.title||b.dataset.path||'查看当前主题的上级路径',
    find:'查找全图，包含收起的主题 · ⌘ K / Ctrl K',
    isolate:b=>b.getAttribute('aria-pressed')==='true'?'退出专注，显示其他分支':'专注阅读，只看当前主题和相邻内容',
    practice:b=>b.getAttribute('aria-pressed')==='true'?'结束自测，回到刚才的位置':'自测，先遮住子项，想好再看答案',
    template:'选择分支方向和画布底色',readSettings:'设置主题序号和按 ↓ 键时的停留位置',
    answer:b=>b.textContent==='看答案'?'显示刚才遮住的内容':'重新遮住答案',
    readPrev:'上一步 · ↑',readNext:'下一步，自动展开子项 · ↓',
    readStep:b=>b.textContent==='聚焦'?'从第一项开始引导阅读':'回到当前主题的位置',
    readExit:'退出引导并缩放到全图',zoomOut:'缩小导图',zoomIn:'放大导图',
    percent:'恢复到 100% 大小',fit:'缩放到适合当前窗口的大小',
    saveOutline:'保存大纲，继续编辑 · ⌘ S / Ctrl S',cancelOutline:'丢弃未保存的修改，需再次确认',
    append:'在末尾添加一级主题',
    numbersOff:'隐藏所有序号',numbersAll:'所有层级都显示序号',readReset:'恢复前三级序号和逐条阅读',
    guideNodes:'逐条阅读，包含最末级的内容',guideBranches:'跳过分支末尾的细节',guideLevels:'选择最多读到第几级',
    closeFind:'关闭查找 · Esc',closePicture:'关闭大图 · Esc',closeCard:'关闭 HTML · Esc',
    addPicture:'选择本机的 PNG、JPG 或 WebP 图片',clearPicture:'保存后移除当前配图',
    addCard:'从本机选择 HTML 文件',previewCard:'预览 HTML 和样式',clearCard:'保存后移除这段 HTML',
    showHTML:'粘贴 HTML 或导入本机文件',copyHTMLPrompt:'只复制排版指令，和你的材料一起发给 AI',
    cancelEdit:'放弃本次修改',saveEdit:'保存标题和附件'
  }
  const layouts={right:'从左往右展开',both:'从中间向两边展开',left:'从右往左展开',column:'按大纲顺序从上往下读'}
  const tip=document.createElement('div')
  tip.id='controlTip'
  tip.setAttribute('role','tooltip')
  tip.setAttribute('popover','manual')
  let current,timer
  function hide(){
    clearTimeout(timer)
    if(tip.matches(':popover-open'))tip.hidePopover()
    if(current?.getAttribute('aria-describedby')===tip.id)current.removeAttribute('aria-describedby')
    current=null
  }
  function show(e){
    const b=e.target.closest?.('button')
    if(!b||b===current||e.pointerType==='touch'||(e.type==='focusin'&&!b.matches(':focus-visible')))return
    hide()
    const hint=b.dataset.hint||hints[b.id]||(b.dataset.cmd&&b.title)||(b.classList.contains('rowmenu')&&'添加、选择、复制或删除主题')||layouts[b.dataset.layout]||
      (b.closest('.depthPicker')&&b.getAttribute('aria-label'))||
      (b.dataset.paper&&(b.dataset.paper==='white'?'使用白色画布':'使用暖色画布'))
    if(!hint)return
    const unavailable=b.disabled&&{
      toOutline:'先退出自测，再编辑大纲',readSettings:'先退出自测，再调整阅读设置',
      practice:'当前范围没有可遮住的子项',isolate:'切换到树形布局并退出自测后可开启专注',
      saveOutline:'修改大纲后即可保存'
    }[b.id]
    const text=unavailable||(typeof hint==='function'?hint(b):hint)
    if(b.id==='locationLabel')b.dataset.path=text
    if(b.dataset.cmd)b.dataset.hint=text
    b.removeAttribute('title')
    current=b
    timer=setTimeout(()=>{
      if(!b.isConnected||!b.getClientRects().length||b!==current)return
      const r=b.getBoundingClientRect()
      tip.textContent=text
      ;(b.closest('dialog,[popover]')||document.body).append(tip)
      tip.showPopover()
      if(!b.hasAttribute('aria-describedby'))b.setAttribute('aria-describedby',tip.id)
      const left=r.left+(r.width-tip.offsetWidth)/2
      tip.style.left=Math.max(6,Math.min(left,innerWidth-tip.offsetWidth-6))+'px'
      tip.style.top=Math.max(4,r.bottom+tip.offsetHeight+12<innerHeight?r.bottom+7:r.top-tip.offsetHeight-7)+'px'
    },e.type==='focusin'?160:410)
  }
  for(const type of ['pointerover','focusin'])document.addEventListener(type,show)
  for(const type of ['pointerout','focusout'])document.addEventListener(type,e=>{
    if(current&&!current.contains(e.relatedTarget))hide()
  })
  for(const type of ['pointerdown','keydown','scroll'])document.addEventListener(type,hide,true)
  window.addEventListener('blur',hide)
  window.addEventListener('resize',hide)
}
