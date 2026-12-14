const test=require('node:test')
const assert=require('node:assert/strict')
const N=require('../src/notes.js')
test('前置属性、代码、注释和段内换行不提供错误插入位置',()=>{
 const s='---\ntitle: 文章\n---\n# 标题\n正文\n续行\n\n~~~js\n# 代码\n~~~\n<!--\n## 注释\n-->\n## 结束'
 const parts=N.blocks(s)
 assert.deepEqual(parts.map(b=>b.line),[4,5,14])
 assert.equal(N.insert(s,'配图','pic',parts[1].end),s.replace('续行','续行\n\n![配图](./assets/pic.png)'))
})
test('保持 BOM、CRLF、空白和原文，不重复写入',()=>{
 const s='\uFEFF# 标题\r\n\r\n内容\r\n'
 const out=N.insert(s,'新图','pic',N.blocks(s)[0].end)
 assert.equal(out,'\uFEFF# 标题\r\n\r\n![新图](./assets/pic.png)\r\n\r\n内容\r\n')
 assert.equal(N.insert(out,'改名','pic',-1),out)
 assert.equal(N.insert('![[pic.png|300]]','图','pic',-1),'![[pic.png|300]]')
 assert.equal(N.embedded('```\n![[pic.png]]\n```','pic'),false)
 assert.throws(()=>N.insert(s,'图','pic',42))
})
test('只写相对文件名和图稿，导出不含目录信息',()=>{
 const doc={text:'# 甲',theme:4,layout:0,binding:{path:'/Users/Private'}}
 const s=N.serialize(doc,'笔记.md','a'.repeat(64))
 assert.equal(s.includes('Private'),false)
 assert.equal(N.unpack(s).note,'笔记.md')
 assert.throws(()=>N.serialize(doc,'../笔记.md','x'))
})

test('完整路径按当前文件夹拼接，保留空格和中文名称',()=>{
 assert.equal(N.localPath('笔记','/home/本机 笔记/笔记/','学习/原文.md'),'/home/本机 笔记/笔记/学习/原文.md')
 assert.equal(N.localPath('笔记','D:\\文档\\笔记','学习/原文.md'),'D:\\文档\\笔记\\学习\\原文.md')
 for(const p of ['笔记','/tmp/其他库','/tmp/../笔记'])assert.throws(()=>N.localPath('笔记',p))
 assert.throws(()=>N.localPath('笔记','/tmp/笔记','../原文.md'))
})
