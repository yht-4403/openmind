const test=require('node:test')
const assert=require('node:assert/strict')
const {update}=require('../lib/live.cjs')
const create=()=>update(null,{mapId:'demo',baseVersion:0,outline:'# 摄影\n## 构图\n- 例子\n## 光线\n- 例子'})
const change=(prev,...ops)=>update(prev,{mapId:prev.mapId,baseVersion:prev.version,ops})
const remove=id=>({op:'remove',id})
const rename=(id,topic)=>({op:'rename',id,topic})
test('插入、改名、移动同名节点，旧版本保持原样',()=>{
  const a=create()
  const b=change(a,{op:'add',parentId:'j1',id:'time',topic:'时机',index:0},rename('j4','用光'))
  const c=change(b,{op:'move',id:'j5',parentId:'time'},remove('j2'))
  assert.deepEqual(c.tree.children.map(n=>n.id),['time','j4'])
  assert.equal(c.tree.children[0].children[0].id,'j5')
  assert.equal(c.tree.children[1].topic,'用光')
  assert.equal(c.version,3)
  assert.deepEqual(a,create())
  assert.throws(()=>update(b,{mapId:'demo',baseVersion:1,ops:[remove('j2')]}),{code:'CONFLICT'})
  assert.throws(()=>update(a,{mapId:'other',baseVersion:1,ops:[remove('j2')]}),{code:'CONFLICT'})
  assert.throws(()=>update(a,{mapId:'demo',baseVersion:1,outline:'# 整体覆盖'}))
})
test('保护用户改字，拒绝整段删除，允许其他节点继续更新',()=>{
  const a=update(create(),{mapId:'demo',baseVersion:1,ops:[rename('j3','取景')]},{manual:true})
  assert.throws(()=>change(a,rename('j3','覆盖')),{code:'CONFLICT'})
  assert.throws(()=>change(a,rename('j4','阴影'),remove('j2')),{code:'CONFLICT'})
  assert.equal(a.tree.children[1].topic,'光线')
  const b=change(a,rename('j4','光线方向'))
  assert.equal(b.tree.children[0].children[0].topic,'取景')
  assert.equal(b.tree.children[0].children[0].manual,true)
})
test('拒绝无效更新及越界层级，失败时回滚',()=>{
  const a=create()
  for(const op of [remove('j1'),rename('j2','  '),rename('j3','甲\n乙'),
    {op:'add',id:'j1',topic:'重复',parentId:'j2'},{op:'move',id:'j2',parentId:'j3'},
    {op:'move',id:'j2',parentId:'j4',index:2},{op:'move',id:'j1',parentId:'j4'}])
    assert.throws(()=>change(a,op))
  assert.throws(()=>change(a,...Array.from({length:16},(_,i)=>({op:'add',topic:'深度',id:'d'+i,parentId:i?'d'+(i-1):'j3'}))),/18/)
  assert.deepEqual(a,create())
})
test('跨章链接允许同批增加目标，拒绝悬空、嵌套引用和误删目标',()=>{
  const a=change(create(),
    {op:'add',parentId:'j2',topic:'看用光',id:'ref',targetId:'light'},
    {op:'add',parentId:'j1',topic:'用光',id:'light',expanded:false})
  assert.equal(a.tree.children.at(-1).expanded,false)
  assert.throws(()=>change(a,remove('light')),{code:'CONFLICT'})
  assert.throws(()=>change(a,{op:'add',parentId:'j4',topic:'链接',targetId:'ref'}),{code:'CONFLICT'})
  assert.throws(()=>change(a,{op:'add',parentId:'ref',topic:'子项'}),{code:'CONFLICT'})
  assert.equal(change(a,remove('light'),remove('ref')).tree.children.length,2)
})
test('恢复时验证版本、树、ID、手改标记和链接，剔除非导图字段',()=>{
  const {snapshot}=require('../lib/live.cjs')
  const source=create()
  assert.deepEqual(snapshot({...source,url:'ignored',tree:{...source.tree,extra:true}}),source)
  for(const patch of [{format:'unknown'},{version:0},{reading:'xyz'},{tree:{...source.tree,id:'j2'}},
    {tree:{...source.tree,manual:'false'}},{tree:{...source.tree,targetId:'j5'}},
    {tree:{...source.tree,children:[{id:'ref',topic:'broken',expanded:true,targetId:'missing',children:[]}]}}])
    assert.throws(()=>snapshot({...source,...patch}))
})

test('引导按大纲先父后子，编号按同级重排，可收起或只看前两级',()=>{
  const {plan,options}=require('../src/reading.js')
  const {tree}=update(null,{mapId:'demo',baseVersion:0,outline:'# 书\n## 甲\n- 甲一\n  - 例子\n- 甲二\n## 乙'})
  const path=guide=>plan(tree,guide,n=>n.expanded===false)
  const ids=p=>p.steps.map(n=>n.id)
  assert.deepEqual(ids(path('branches')),['j2','j3','j6'])
  assert.deepEqual(ids(path('nodes')),['j2','j3','j4','j5','j6'])
  assert.deepEqual(ids(path(2)),['j2','j3','j5','j6'])
  assert.deepEqual([...path(1).entries.values()].map(n=>n.number),[1,1,0,2,2])
  assert.equal(path('branches').closest('j4'),'j3')
  assert.equal(path('branches').lit('j2','j3'),true)
  assert.equal(path('branches').lit('j4','j3'),true)
  assert.equal(path('branches').lit('j5','j3'),false)
  tree.children[0].expanded=false
  assert.deepEqual(ids(path('nodes')),['j2','j6'])
  assert.throws(()=>options({guide:0}))
  assert.throws(()=>options({numberDepth:18}))
})

test('内嵌配图通过备份恢复，保护手动删除的配图，拒绝外链与伪造格式',()=>{
  const {snapshot}=require('../lib/live.cjs')
  const {picture,limit}=require('../lib/picture.cjs')
  const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
  const original=create()
  const next=change(original,{op:'add',id:'pic',parentId:'j2',topic:'取景',image:png})
  assert.deepEqual(snapshot(next),next)
  const clear={op:'image',id:'pic',image:null}
  const manual=update(next,{mapId:'demo',baseVersion:2,ops:[clear]},{manual:true})
  const result=change(manual,rename('pic','构图例子')).tree.children[0].children[1]
  assert.equal(result.image,undefined)
  assert.equal(result.manualImage,true)
  assert.throws(()=>change(manual,{op:'image',id:'pic',image:png}),{code:'CONFLICT'})
  assert.throws(()=>change(manual,remove('j2')),{code:'CONFLICT'})
  assert.throws(()=>snapshot({...next,tree:{...next.tree,manualImage:1}}))
  const ref=change(original,{op:'add',parentId:'j2',targetId:'j4',topic:'引用',image:png})
  assert.equal(ref.tree.children[0].children[1].image,png)
  const wide=Buffer.from(png.split(',')[1],'base64')
  wide.writeUInt32BE(2049,16)
  const data=b=>'data:image/png;base64,'+b.toString('base64')
  for(const bad of ['file:///image.png','https://example.com/a.jpg','data:image/svg+xml;base64,PHN2Zz4=',
    data(Buffer.from('broken')),data(wide),data(Buffer.alloc(limit+1)),png.replace('png','jpeg')]){
    assert.throws(()=>picture(bad))
    assert.throws(()=>change(original,{op:'image',id:'j3',image:bad}))
  }
})

test('HTML 卡片可以与图片区分开修改，手动移除后仍保护该字段',()=>{
  const {snapshot}=require('../lib/live.cjs')
  const html='<details><summary>问题</summary>答案</details>'
  const base=change(create(),{op:'html',id:'j1',html},{op:'add',parentId:'j4',topic:'链接',id:'ref',targetId:'j2',html})
  assert.deepEqual(snapshot(base),base)
  const op={op:'html',id:'ref',html:null}
  const edited=update(base,{mapId:'demo',baseVersion:2,ops:[op]},{manual:true})
  assert.deepEqual(snapshot(edited),edited)
  assert.equal(edited.tree.children[1].children[1].manualHtml,true)
  assert.throws(()=>change(edited,{...op,html}),{code:'CONFLICT'})
  assert.throws(()=>change(edited,remove('j4')),{code:'CONFLICT'})
  for(const value of ['','我'.repeat(11000),78,{}])assert.throws(()=>change(base,{...op,html:value}))
  assert.doesNotThrow(()=>change(edited,rename('ref','更新标题')))
})

test('面板大纲按 ID 批量保存，移动保留链接、卡片和位置标记，拒绝越权或部分写入',()=>{
  const {snapshot}=require('../lib/live.cjs')
  const edit=(doc,...ops)=>update(doc,{mapId:doc.mapId,baseVersion:doc.version,ops},{manual:true,outlineEdit:true})
  const source=change(create(),{op:'html',id:'j3',html:'<p>构图卡片</p>'},
    {op:'add',id:'jump',parentId:'j2',targetId:'j3',topic:'示例'})
  const next=edit(source,{op:'add',parentId:'j4',index:0,id:'new',topic:'等候日落'},
    {op:'move',id:'j3',parentId:'new'},rename('j3','手改的例子'))
  assert.deepEqual(snapshot(next),next)
  assert.equal(next.version,3)
  const child=next.tree.children[1].children[0].children[0]
  assert.equal(child.id,'j3')
  assert.equal(child.html,'<p>构图卡片</p>')
  assert(child.manual&&child.manualPosition)
  assert.equal(next.tree.children[0].children[0].targetId,'j3')
  assert.throws(()=>change(next,{op:'move',id:'j3',parentId:'j2'}),{code:'CONFLICT'})
  assert.throws(()=>change(next,rename('new','覆盖')), {code:'CONFLICT'})
  for(const op of [remove('new'),remove('j3'),remove('j1'),{op:'html',id:'j3',html:null},
    {op:'add',id:'f',parentId:'j1',topic:'不允许',chapterId:'book'},
    {op:'move',id:'new',parentId:'j3'},{op:'move',id:'j5',parentId:'jump'}]){
    assert.throws(()=>edit(next,rename('j1','不应生效'),op))
    assert.equal(next.tree.topic,'摄影')
  }
  const renamed=edit(next,rename('j5','自己改的例子'))
  assert.equal(edit(renamed,remove('j5')).tree.children[1].children.length,1)
})

test('独子无序号也不留空，新增同级才编号，临时聚焦仍保留原序号',()=>{
  const {plan}=require('../src/reading.js')
  const {layout}=require('../lib/layout.cjs')
  const one=update(null,{mapId:'one',baseVersion:0,outline:'# 教程\n## 导出\n- 分享 PNG'})
  const two=change(one,{op:'add',parentId:'j2',id:'second',topic:'分享 HTML'})
  const again=change(two,remove('j3'))
  function check(doc,expected){
    const steps=plan(doc.tree,'nodes',()=>false).steps
    assert.deepEqual(steps.map(s=>s.number),expected)
    const nodes=layout(doc.tree,{reading:true,theme:3},s=>s.length*16).nodes.slice(1)
    assert.deepEqual(nodes.map(n=>n.number),expected)
    for(const n of nodes)if(!n.number)assert.equal(n.gutter+n.diameter,0)
  }
  check(one,[0,0])
  check(two,[0,1,2])
  check(again,[0,0])
  const focused=layout(two.tree,{reading:true,theme:3,leaf:'second',leafParent:'j2'},s=>s.length*16)
  assert.deepEqual(focused.nodes.map(n=>n.number),[0,0,2])
})

test('六种子图按主题 ID 关联，补入一笔退款后旧图不变，备份可恢复',()=>{
  const {mapId,outline,diagrams,receipt}=require('../examples/refund.cjs')
  const doc=update(null,{mapId,baseVersion:0,outline,diagrams})
  const final=update(doc,{mapId,baseVersion:1,ops:receipt})
  const times=d=>d.tree.children[2].children[1].diagram.nodes
  assert.equal(times(doc).length,3)
  assert.equal(times(final).at(-1).time,'14:06')
  assert.deepEqual(require('../lib/live.cjs').snapshot(JSON.parse(JSON.stringify(final))),final)
  for(const bad of [
    [{id:'j404',diagram:diagrams[0].diagram}],
    [diagrams[0]],
    [{id:'j1',diagram:{...diagrams[0].diagram,kind:'unknown'}}],
    [{id:'j1',diagram:diagrams[0].diagram,links:[{from:'issue',to:'j1'}]}]
  ])assert.throws(()=>update(null,{mapId,baseVersion:0,outline,diagrams:bad}))
  assert.throws(()=>update(doc,{mapId,baseVersion:1,ops:[remove('j10')]}),{code:'CONFLICT'})
  const link=links=>({op:'diagram',id:'j4',links})
  const cycle=change(doc,link([{from:'split',to:'j3'}]))
  assert.equal(cycle.tree.children[0].children[1].diagramLinks[0].to,'j3')
  assert.deepEqual(require('../lib/live.cjs').snapshot(cycle),cycle)
  assert.throws(()=>change(cycle,link([{from:'split',to:'j3'},{from:'split',to:'j6'}])),{code:'CONFLICT'})
  assert(!change(cycle,link([])).tree.children[0].children[1].diagramLinks)
})

test('同一节点可放 HTML、配图和子图，保护图内手改并允许其他节点继续更新',()=>{
  const {diagrams}=require('../examples/refund.cjs')
  const diagram=diagrams[4].diagram
  const value=require('../examples/coffee.cjs')().tree.children[0].image
  const a=change(create(),{op:'diagram',id:'j1',diagram},{op:'html',id:'j1',html:'<p>详情</p>'},{op:'image',id:'j1',image:value},
    {op:'add',id:'detail',parentId:'j4',topic:'明细',diagram})
  assert(a.tree.image&&a.tree.html&&a.tree.diagram)
  const edit=(id,label)=>({op:'diagram',id:'detail',ops:[{op:'set',id,changes:{label}}]})
  const b=update(a,{mapId:'demo',baseVersion:2,ops:[edit('shop','我改的')]},{manual:true})
  for(const op of [edit('shop','被覆盖'),{op:'diagram',id:'detail',diagram:null},{op:'diagram',id:'detail',diagram},remove('j4')])
    assert.throws(()=>change(b,op),{code:'CONFLICT'})
  const c=change(b,edit('bank','发卡行'))
  assert.equal(c.tree.children[1].children[1].diagram.nodes[0].label,'我改的')
  assert(!change(c,{op:'diagram',id:'j1',diagram:null}).tree.diagram)
})
