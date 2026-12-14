const test=require('node:test'),assert=require('node:assert/strict')
const O=require('../src/outline.js'),B=require('../src/branches.js')
const fixture=()=>O.parse('# 根\n## 甲\n## 乙\n- 子\n  - 孙\n## 丙\n## 丁')
test('跨级选中只移动一次，缩进、提升、上移、下移保留子树顺序',()=>{
 const root=fixture(),[a,b,c,d]=root.children
 const all=new Set([b,b.children[0],c])
 B.run(root,all,'indent')
 assert.deepEqual(a.children,[b,c])
 assert.equal(b.children[0].children[0].topic,'孙')
 B.run(root,all,'outdent')
 B.run(root,all,'down')
 assert.deepEqual(root.children,[a,d,b,c])
 B.run(root,all,'up')
 assert.equal(O.stringify(root),O.stringify(fixture()))
 B.run(root,new Set([b,d]),'up')
 assert.deepEqual(root.children,[b,a,d,c])
})
test('无效移动没有部分写入，拖放不能形成环',()=>{
 const root=fixture(),[a,b,c]=root.children
 assert.throws(()=>B.run(root,new Set([a,b]),'indent'))
 assert.throws(()=>B.run(root,new Set([b]),'drop',b.children[0],'inside'))
 assert.throws(()=>B.run(root,new Set([a,b.children[0]]),'outdent'))
 assert.equal(O.stringify(root),O.stringify(fixture()))
 B.run(root,new Set([a,c]),'drop',b,'inside')
 assert.deepEqual(b.children.slice(-2),[a,c])
})
test('剪贴板往返保留缩进和折叠子项，纯文本支持多行',()=>{
 const root=fixture()
 root.children[1].expanded=false
 const source=B.clip(root.children)
 assert.equal(B.clip(B.paste(source,O)),source)
 assert.equal(B.clip(B.paste('日出\n  相机\n风景',O)),'- 日出\n  - 相机\n- 风景')
})
