const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {parse,normalize,stringify}=require('../src/outline.js')
test('示例可往返转换',()=>{
 const s=fs.readFileSync('examples/旅行摄影.md','utf8').trim()
 assert.equal(stringify(parse(s)),s)
})
test('缩进、序号、跳级标题和中文',()=>{
 const t=parse('# 主题\n### 甲\n1. 乙\n    - 丙\n## 丁')
 assert.equal(t.children[0].children[0].children[0].topic,'丙')
 assert.equal(t.children[1].topic,'丁')
})
test('识别两种节点格式并去掉附加属性',()=>{
 const t=normalize({root:{data:{text:'标题'},children:[{name:'内容',dangerouslySetInnerHTML:'<b>'}]}})
 assert.equal(stringify(t),'# 标题\n## 内容')
 assert.equal(normalize({nodeData:t}).children[0].dangerouslySetInnerHTML,undefined)
})
test('拒绝无效或超大输入',()=>{
 for(const s of ['','# A\n# B','# A\n正文','# '+'文'.repeat(241),'# A\n'+'- 子\n'.repeat(500)])assert.throws(()=>parse(s))
 assert.throws(()=>normalize({topic:'空',children:{}}))
})
test('AI 围栏、强调和多行缩进大纲',()=>{
 const {fromPaste}=require('../src/outline.js')
 assert.equal(stringify(fromPaste('```markdown\n# 主题\n- **第一项**\n  - 说明\n```')),'# 主题\n## 第一项\n- 说明')
 assert.equal(stringify(fromPaste('标题\n  分支\n    子项目\n  第二项')),'# 标题\n## 分支\n- 子项目\n## 第二项')
 assert.equal(fromPaste('- 甲\n- 乙').children.length,2)
 assert.equal(fromPaste('{"nodeData":{"topic":"根"}}').topic,'根')
})
test('独立文件以纯文本保存文档，保留许可',()=>{
 const bundle=require('../scripts/build.cjs')
 const s='# 示例\n## </script><i>内容</i>'
 const html=bundle(s)
 assert(!html.includes(s.split('## ')[1]))
 assert(html.includes('Copyright (c) 2019 DjZhou'))
 assert(!html.includes('<script src='))
 assert.equal(JSON.parse(html.match(/id="seed"[^>]*>(.*?)<\/script>/)[1]).text,s)
})
