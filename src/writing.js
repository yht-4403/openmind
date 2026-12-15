// 同一套写作指令供离线编辑器、CLI 和 MCP 读取。这里不请求模型，也不改写用户内容。
;((api)=>{
  if(typeof module==='object')module.exports=api
  else window.MapWriting=api
})((()=>{
  const tutorial='# 枝图入门\n## 切换到导图\n- 点击顶部的「思维导图」，这份大纲就会变成一张图。\n## 调整主题层级\n- 在大纲里按 Tab 缩进\n  - 在「出发前」下一行写「查天气」，按 Tab 后，「查天气」就成了「出发前」的子项。\n## 选择分享格式\n- 对方只需要看图\n  - 导出 PNG 前先展开想分享的分支，折叠的内容不会出现在图片里。\n- 对方还要继续编辑\n  - 导出 HTML，对方用浏览器打开文件就能接着改。'
  const brief='# 枝图入门\n## 切换到导图\n- 点击顶部「思维导图」\n## 调整主题层级\n- Tab 缩进\n  - 「查天气」归入「出发前」\n## 选择分享格式\n- 只看图\n  - 展开要分享的分支，再导出 PNG\n- 继续编辑\n  - 导出 HTML'
  const guide='默认用直述讲解。一级标题写明主题、动作或结论。二级分支说明条件、原因或区别。不论深度，只要是最末一项，就用一两句完整的话讲清一个要点。教程写明操作和可见结果，知识点说明为什么成立、适用条件或具体例子。保留原文中的限制、数字和不确定性。避免孤立的术语，不为凑层级拆句。'
  const styles={
    direct:{name:'直述讲解',sample:tutorial,example:'导出 PNG 前先展开想分享的分支，折叠的内容不会出现在图片里。',rule:guide},
    brief:{name:'精简提纲',sample:brief,example:'展开要分享的分支，再导出 PNG。',rule:'用精简提纲。标题写清对象或动作。每个末项只保留一个便于复习的要点，保留影响结论的条件、数字和例外。'}
  }
  function prompt(style='direct'){
    if(!Object.hasOwn(styles,style))throw Error('文案风格可选 direct 或 brief。')
    const s=styles[style]
    return ['请按「'+s.name+'」把我提供的材料整理成思维导图。',s.rule,
      '写法示例（只参考表达，不要复制到无关主题里）','## 选择分享格式','- 对方只需要看图','  - '+s.example,
      '只输出 Markdown 大纲。用一个 # 写总标题，## 写一级分支，用 - 写子项。再深入一级就在行首多缩进两个空格。不手写序号。',
      '不要补写材料里没有的事实。已有大纲和要求原样保留的文字，未经允许不要改写。如果我还没提供材料，请先等我发来。'].join('\n')
  }
  return {styles,tutorial,guide,prompt}
})())
