const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {execFileSync}=require('node:child_process')
const api=require('../lib/index.cjs'),{link}=require('../lib/files.cjs')
const {layout}=require('../lib/layout.cjs'),N=require('../src/notes.js')
const data='# 读书笔记\n## 结论\n- 例子\n  - 详情\n## <标签>&问题\n- 依据'
test('SDK 与三种布局，中文换行、边界、折叠、主题与转义',()=>{
 const sample=data+'\n- '+('第一次接触这个项目，如何调整？'.repeat(12))
 for(const direction of api.layouts){
  const {tree,style}=api.prepare(sample,{layout:direction,theme:'海蓝'})
  const scene=layout(tree,style,(s,f)=>Array.from(s).length*f)
  assert.equal(scene.edges.length,scene.nodes.length-1)
  for(const n of scene.nodes){
    assert(n.x+scene.dx>=0&&n.x+scene.dx+n.w<=scene.width)
    assert(n.y-n.h/2>=0&&n.y+n.h/2<=scene.height)
    assert(!n.rows.some(s=>/^[？，。、]/.test(s)))
    for(const m of scene.nodes)if(m!==n)assert(n.x+n.w<=m.x||m.x+m.w<=n.x||Math.abs(n.y-m.y)>=(n.h+m.h)/2)
  }
  assert(scene.edges.some(e=>!e.d.includes(' V ')))
  const svg=api.render(sample,{format:'svg',layout:direction,theme:'海蓝',folded:['j2']})
  assert(svg.includes('&lt;标签&gt;&amp;问题')&&!svg.includes('详情')&&svg.includes('#eff6ff'))
 }
 const png=api.render(data)
 assert(Buffer.isBuffer(png)&&png.subarray(1,4).toString()==='PNG')
 const html=api.render(data,{format:'html',layout:'both',theme:'海蓝'})
 assert(html.includes('"layout":1')&&html.includes('"theme":1'))
 assert.throws(()=>api.render(data,{background:'bad'}))
 assert.throws(()=>api.render(data,{format:'pdf'}))
})
test('笔记新增、定位插入、更新不重复，外部变更和歧义标题中止',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jc-map-test-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const note=path.join(dir,'日常记录.md')
 const original='\uFEFF# 记录\r\n\r\n## 结论\r\n\r\n正文\r\n\r\n## 其他\r\n## 其他\r\n'
 fs.writeFileSync(note,original)
 assert.throws(()=>link(data,note,{after:'其他'}),/唯一/)
 assert(!fs.existsSync(path.join(dir,'assets')))
 const first=link(data,note,{after:'结论',theme:'海蓝',layout:'left'})
 const saved=fs.readFileSync(note,'utf8')
 assert.equal(saved,original.replace('## 结论','## 结论\r\n\r\n'+first.markdown))
 const next=link(data+'补充',note,{update:first.source,after:'结论'})
 assert.equal(next.image,first.image)
 assert(next.updated&&!next.inserted)
 assert.equal(fs.readFileSync(note,'utf8'),saved)
 const meta=N.unpack(fs.readFileSync(first.source,'utf8'))
 assert.equal(meta.map.theme,1);assert.equal(meta.map.layout,2)
 assert(meta.map.text.includes('补充'))
 const other=path.join(dir,'第二篇.md')
 fs.writeFileSync(other,'另一篇')
 assert.throws(()=>link(data,other,{update:first.source}),/另一篇/)
 fs.appendFileSync(first.image,'用户修改')
 assert.throws(()=>link(data,note,{update:first.source}),/已停止/)
 assert.equal(fs.readFileSync(note,'utf8'),saved)
})
test('MCP stdio 握手、工具发现、PNG、SVG、拒绝路径及错误恢复',()=>{
 let i=0
 const req=(method,params)=>({jsonrpc:'2.0',method,params,id:++i})
 const call=(args={})=>req('tools/call',{name:'render_mindmap',arguments:{outline:data,...args}})
 const msgs=[req('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}}),
  {jsonrpc:'2.0',method:'notifications/initialized'},req('tools/list'),call(),call({format:'svg'}),
  call({path:'私有笔记.md'}),call({outline:'# 两个根\n# 第二个根'}),req('ping')]
 const out=execFileSync(process.execPath,[path.resolve(__dirname,'../scripts/cli.cjs'),'mcp'],{
   input:msgs.map(s=>JSON.stringify(s)).join('\n')+'\n',encoding:'utf8',maxBuffer:1024*1024*4
 }).trim().split('\n').map(s=>JSON.parse(s))
 assert.equal(out.length,7)
 assert.equal(out[0].result.protocolVersion,'2025-11-25')
 assert.equal(out[1].result.tools[0].name,'render_mindmap')
 assert.equal(out[2].result.content[0].mimeType,'image/png')
 assert(Buffer.from(out[2].result.content[0].data,'base64').equals(api.render(data,{scale:2,reading:'numbered'})))
 assert.match(out[3].result.content[0].text,/^<svg/)
 assert.equal(out[4].error.code,-32602)
 assert.equal(out[5].result.isError,true)
 assert.deepEqual(out[6].result,{})
})

test('静态序号按深度、折叠和同级次序绘制，原大纲不变',()=>{
 const circles=numberDepth=>(api.render(data,{reading:'numbered',numberDepth,format:'svg'}).match(/<circle/g)||[]).length
 assert.deepEqual([0,1,2,3,17].map(circles),[0,2,2,2,2])
 assert.throws(()=>circles(18))
 const {tree,style}=api.prepare(data,{reading:'guided',guide:'nodes',numberDepth:2})
 assert.equal(style.guide,'nodes')
 assert.equal(style.text,data)
 assert.deepEqual(layout(tree,style,s=>s.length*16).nodes.map(n=>n.number),[0,1,0,0,2,0])
})

test('横向正文按实测字宽排满一行，序号和窗口不挤占正文，向下布局仍适配窗口',()=>{
 const first='春'.repeat(31),tail='夏秋冬'
 const {tree,style}=api.prepare('# 读书计划\n## 记录\n- '+first+tail+'\n- '+'AB'.repeat(32))
 const measure=(s,f)=>[...s].reduce((w,c)=>w+(c==='A'||c==='B'?f/2:f),0)
 for(const options of [{},{compact:true,viewport:670},{compact:true,viewport:390,linked:true}]){
   const {nodes}=layout(tree,{...style,...options,reading:true},measure)
   assert.deepEqual(nodes[2].rows,[first,tail])
   assert.deepEqual(nodes[3].rows,['AB'.repeat(31),'AB'])
 }
 const column=layout(tree,{...style,compact:true,column:320,viewport:320},measure)
 assert(column.nodes[2].rows.length>2)
 for(const n of column.nodes)assert(n.x+n.w<=320)
})

test('分叉居中取中间子项的标题锚点，左右独立，附件和折叠不影响对齐',()=>{
 const {tree,style}=api.prepare('# 旅行\n## 路线\n- 出发\n- 车站\n- 到达\n- '+'山'.repeat(65)+'\n  - 观景\n  - 拍照\n## 返程\n- 短句\n- 回程\n- '+'林'.repeat(65)+'\n## 装备\n- 相机\n## 其他')
 const last=tree.children[0].children[3]
 last.imageKey='map'
 tree.children[1].htmlKey='info'
 for(const dir of [0,1,2])for(const folded of [[],[last.id]]){
   const {nodes,height}=layout(tree,{...style,compact:true,layout:dir,viewport:670,folded},(s,f)=>s.length*f)
   for(const n of nodes){
     assert(n.y-n.h/2>=56&&n.y+n.h/2<=height-56)
     for(const side of [true,false]){
       const group=n.kids.filter(k=>(k.x>n.x)===side)
       if(!group.length)continue
       const middle=Math.floor(group.length/2)
       assert.equal(n.titleY,(group[middle].titleY+group[group.length-1-middle].titleY)/2)
     }
     for(const m of nodes)if(m!==n)assert(n.x+n.w<=m.x||m.x+m.w<=n.x||Math.abs(n.y-m.y)>=(n.h+m.h)/2)
   }
 }
})
