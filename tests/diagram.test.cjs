'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const {execFileSync}=require('node:child_process')
const {randomUUID}=require('node:crypto')
const {types,create,snapshot,update}=require('../lib/diagram.cjs')
const {layout}=require('../src/diagram-layout.js')
const {serialize}=require('../src/diagram-files.js')
const {exchange}=require('./mcp-app-fixture.cjs')
const example=kind=>require('../examples/diagrams/'+kind+'.json')
test('六类关系图可以脱离面板地址往返，节点和边都能直接寻址',()=>{
  for(const kind of types){
    const doc=snapshot(example(kind))
    const model=layout(doc.diagram)
    assert(model.width>0&&model.height>0)
    assert.equal(model.nodes.length,doc.diagram.nodes.length)
    assert.equal(model.edges.length,doc.diagram.edges.length)
    const portable=serialize({...doc,url:'privateRoute',progress:{x:10}},'json')
    assert.deepEqual(snapshot(JSON.parse(portable)),doc)
    for(const ext of ['drawio','svg','mmd','md']){
      const text=serialize(doc,ext,model)
      assert.equal(require('../lib/index.cjs').diagrams.render(doc,ext),text)
      assert(!/NaN|undefined|privateRoute/.test(text))
    }
    assert.equal(serialize(doc,'svg',model),serialize(doc,'svg',layout(doc.diagram)))
    for(const n of [...model.nodes,...model.edges]){
      assert(Number.isFinite(n.x)&&Number.isFinite(n.y))
      assert(n.x>=0&&n.x<=model.width&&n.y>=0&&n.y<=model.height)
    }
  }
})
test('类型检查、重复 ID、无效引用、未知格式、手改和过期版本',()=>{
  const base=example('flow')
  const change=(doc,ops,options)=>update(doc,{mapId:base.mapId,baseVersion:doc.version,ops},options)
  const set={op:'set',id:'review',changes:{label:'修改'}}
  const next=change(base,[set],{manual:true})
  assert.equal(next.version,2)
  assert.equal(next.diagram.nodes.find(n=>n.id==='review').manual,true)
  assert.throws(()=>change(next,[{...set,changes:{label:'覆盖'}}]),{code:'CONFLICT'})
  assert.throws(()=>change(next,[{op:'remove',id:'review'}]),{code:'CONFLICT'})
  assert.throws(()=>change(base,[set,{op:'remove',id:'refund'}]),/端点/)
  assert.equal(base.diagram.nodes.find(n=>n.id==='review').label,'商家审核')
  assert.throws(()=>change(base,[{op:'addNode',node:{id:'start',label:'重复'}}]),/重复/)
  assert.throws(()=>change(base,[{...set,changes:{id:'new'}}]))
  assert.throws(()=>update(next,{mapId:base.mapId,baseVersion:1,ops:[set]}),{code:'CONFLICT'})
  assert.throws(()=>snapshot({...base,format:'zhitu/2'}))
  assert.throws(()=>create({...base.diagram,kind:'unknown'}))
  assert.throws(()=>create({...base.diagram,kind:'timeline'}))
  assert.throws(()=>create({...base.diagram,kind:'swimlane'}))
  assert.throws(()=>create({...base.diagram,kind:'sequence'}))
  const added=change(next,[{op:'addNode',node:{id:'follow',label:'回访',extensions:{sales:{days:2}}}},
    {op:'addEdge',edge:{id:'after',from:'end',to:'follow'}},{op:'move',id:'follow',index:0}])
  assert.equal(added.diagram.nodes[0].extensions.sales.days,2)
  assert.deepEqual(snapshot(JSON.parse(serialize(added,'json'))),added)
  assert.doesNotThrow(()=>change(added,[{op:'remove',id:'follow'},{op:'remove',id:'after'}]))
})
test('文字保留为数据，图形和 Mermaid 不引入脚本或额外指令',()=>{
  const doc=create({kind:'flow',title:'<&>"',nodes:[{id:'__proto__',label:'</text><script>alert(1)</script>'},{id:'toString',label:'"; click n0 "url'}],
    edges:[{id:'constructor',from:'__proto__',to:'toString',label:'-->|" <&'}]})
  const model=layout(doc.diagram)
  for(const ext of ['svg','drawio','mmd'])assert.doesNotMatch(serialize(doc,ext,model),/<script>|"; click/)
  assert.throws(()=>create({...doc.diagram,title:'a\nb'}))
  assert.throws(()=>snapshot({...doc,url:'forbidden'}))
})
test('MCP 列出旧工具和新的结构化工具，无文件读写或外部资源',()=>{
  const call=args=>['tools/call',{name:'show_diagram',arguments:args}]
  const args={diagram:example('sequence').diagram,focusId:'lookup',includeMermaid:true}
  const [,tools,resources,show,bad,invalid]=exchange([['tools/list'],['resources/list'],call(args),call({...args,out:'test'}),call({...args,focusId:'missing'})])
  assert.deepEqual(tools.result.tools.map(t=>t.name),['render_mindmap','show_mindmap','show_diagram'])
  assert.equal(tools.result.tools[2]._meta.ui.resourceUri,resources.result.resources[1].uri)
  assert.deepEqual(show.result.structuredContent.diagram,args.diagram)
  assert.match(show.result.content[1].text,/^sequenceDiagram/)
  assert.equal(show.result._meta.focusId,'lookup')
  assert.deepEqual(snapshot(show.result.structuredContent),show.result.structuredContent)
  assert(bad.result.isError&&invalid.result.isError)
})
test('打包后的轻量版独立运行，可导出、导入、重启并保留版本，不覆盖同名文件',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'diagram-'+randomUUID()))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const cwd=path.join(dir,'lite')
  require('../scripts/package.cjs').copy(cwd,true)
  const env={...process.env,OPEN_MUBU_STATE_DIR:path.join(dir,'state'),CODEX_THREAD_ID:randomUUID(),NODE_PATH:''}
  const raw=(args,input)=>execFileSync(path.join(cwd,'zhitu'),args,{cwd,env,encoding:'utf8',input,stdio:'pipe',timeout:8000})
  const run=(...args)=>JSON.parse(raw(args))
  const clone=env.CODEX_THREAD_ID+'-copy'
  try{
    const gal=run('gallery')
    assert.equal(gal.mapId,'refund-flow')
    assert.equal(run('gallery').url,gal.url)
    const id='refund-swimlane'
    const doc=run('export','-',id)
    assert.deepEqual(doc,example('swimlane'))
    assert.equal(run('schema').properties.format.const,'zhitu/1')
    const patch={document:doc,baseVersion:1,ops:[{op:'set',id:'ship',changes:{label:'确认发货'}}]}
    const modified=JSON.parse(raw(['transform'],JSON.stringify(patch)))
    assert.equal(modified.version,2)
    assert.equal(modified.diagram.edges[2].label,'确认发货')
    assert.deepEqual(run('export','-',id),doc)
    assert.throws(()=>raw(['transform'],JSON.stringify({...patch,baseVersion:0})))
    const output=path.join(dir,'图.json')
    run('export',output,id)
    assert.throws(()=>run('export',output,id))
    assert.throws(()=>run('import',output))
    run('import',output,'--session',clone)
    run('stop','--session',clone)
    assert.deepEqual(run('export','-',id,'--session',clone),doc)
    const saved=path.join(dir,'save.json')
    run('save',saved,id)
    assert.deepEqual(JSON.parse(fs.readFileSync(saved,'utf8')),doc)
    const rpc=(id,method,params)=>JSON.stringify({jsonrpc:'2.0',id,method,params})
    const messages=[rpc(1,'initialize',{protocolVersion:'2025-11-25'}),rpc(undefined,'notifications/initialized'),rpc(2,'tools/list')]
    assert.match(raw(['mcp'],messages.join('\n')+'\n'),/show_diagram/)
  }finally{
    run('stop');run('stop','--session',clone)
  }
})

test('第 4 张示例重名时不写入前 3 张，也不改已有内容',t=>{
  const s=require('./panel-fixture.cjs').session()
  t.after(()=>s.stop())
  const old=s.update({mapId:'refund-sequence',baseVersion:0,outline:'# 自建图'})
  assert.throws(()=>execFileSync(process.execPath,[path.resolve(__dirname,'../scripts/panel.cjs'),'gallery','--session',s.sessionId],{stdio:'pipe'}),
    e=>e.stderr.includes('CONFLICT'))
  assert.throws(()=>s.get('refund-flow'),/没有这张图/)
  assert.deepEqual(s.get('refund-sequence'),old)
})
