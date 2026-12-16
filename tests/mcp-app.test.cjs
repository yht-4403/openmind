const test=require('node:test'),assert=require('node:assert/strict')
const {uri,mimeType,sample,call,exchange}=require('./mcp-app-fixture.cjs')
const {update}=require('../lib/live.cjs')

test('MCP Apps 发现工具、读取独立 UI、协商显示能力、返回同一格式的快照',()=>{
  const [init,list,resources,templates,shown,read]=exchange([
    ['tools/list'],['resources/list'],['resources/templates/list'],call(),['resources/read',{uri}]
  ])
  assert.equal(init.result.capabilities.resources.subscribe,false)
  const [legacy,app]=list.result.tools
  assert.equal(legacy.name,'render_mindmap')
  assert.equal(app.name,'show_mindmap')
  assert.equal(app._meta.ui.resourceUri,uri)
  assert.equal(resources.result.resources[0].uri,uri)
  assert.deepEqual(templates.result.resourceTemplates,[])
  const [ui]=read.result.contents
  assert.equal(ui.uri,uri)
  assert.equal(ui.mimeType,mimeType)
  assert.deepEqual(ui._meta.ui.csp,{connectDomains:[],resourceDomains:[]})
  assert.match(ui.text,/^<!doctype html>/i)
  assert.match(ui.text,/ui\/initialize/)
  assert.doesNotMatch(ui.text,/旅行摄影|<script[^>]+src=|<link[^>]+href=/)
  assert.deepEqual(shown.result.structuredContent,update(null,{...sample,baseVersion:0}))
  assert.equal(shown.result._meta.uiAdvertised,true)
  assert.deepEqual(shown.result.content.map(c=>c.type),['text'])
})

test('未声明 MCP Apps 的客户端仍可读大纲，重复图名不共享内容',()=>{
  const [,a,b,c]=exchange([call(),call({...sample,outline:'# 第二张图',reading:'plain'}),call({outline:'# 第三张图'})],{})
  assert.equal(a.result._meta.uiAdvertised,false)
  assert.match(a.result.content[0].text,/旅行摄影/)
  assert.equal(b.result.structuredContent.version,1)
  assert.equal(b.result.structuredContent.reading,'plain')
  assert.doesNotMatch(JSON.stringify(b),/旅行摄影/)
  assert.ok(c.result.structuredContent.mapId)
})

test('MCP Apps 不接受其他资源、文件参数、增量或无效大纲，错误后仍能调用',()=>{
  const [,path,write,ops,badId,badMode,badOutline,last]=exchange([
    ['resources/read',{uri:'file:///forbidden'}],call({...sample,out:'a'}),call({...sample,ops:[]}),
    call({...sample,mapId:'a/b'}),call({...sample,reading:'unknown'}),call({outline:'# A\n# B'}),
    call({...sample,reading:'guided'})
  ])
  assert.equal(path.error.code,-32002)
  for(const output of [write,ops,badId,badMode])assert.equal(output.error.code,-32602)
  assert.equal(badOutline.result.isError,true)
  assert.equal(last.result.structuredContent.reading,'guided')
})
test('新图可配置序号深度和逐点引导，过深的层级返回参数错误',()=>{
  const [,show,invalid]=exchange([call({...sample,numberDepth:1,guide:'nodes'}),call({...sample,guide:18})])
  assert.equal(show.result.structuredContent.numberDepth,1)
  assert.equal(show.result.structuredContent.guide,'nodes')
  assert.equal(invalid.error.code,-32602)
})

test('新服务按完整界面内容生成地址，旧版地址也能得到同一套依赖',()=>{
  const legacy='ui://jc-mindmap/view-v1.html'
  const [,current,earlier]=exchange([['resources/read',{uri}],['resources/read',{uri:legacy}]])
  const source=current.result.contents[0].text
  assert.equal(earlier.result.contents[0].text,source)
  assert.equal(earlier.result.contents[0].uri,legacy)
  const hash=require('node:crypto').createHash('sha256').update(source).digest('hex').slice(0,16)
  assert.equal(uri,'ui://jc-mindmap/view-'+hash+'.html')
  for(const component of ['window.MapReading=','window.createFinder','window.studyTools','function installViewTips'])
    assert(source.includes(component)&&source.indexOf(component)<source.indexOf('window.createMindmapView='))
  assert(!source.includes('function makeEditor('))
})

test('MCP 提供两种文案指令，保留请求中的原文',()=>{
  const {prompt}=require('../src/writing.js')
  const get=style=>['prompts/get',{name:'write_outline',arguments:{style}}]
  const [,list,direct,brief,error,doc]=exchange([['prompts/list'],get(),get('brief'),get('missing'),call()])
  assert.equal(list.result.prompts[0].name,'write_outline')
  assert.equal(direct.result.messages[0].content.text,prompt('direct'))
  assert.equal(brief.result.messages[0].content.text,prompt('brief'))
  assert.equal(error.error.code,-32602)
  assert.equal(doc.result.structuredContent.tree.children[0].children[0].topic,'查天气')
})

test('MCP 单独提供 HTML 排版指令，不改变大纲输出格式',()=>{
  const [,list,html]=exchange([['prompts/list'],['prompts/get',{name:'write_html'}]])
  assert.ok(list.result.prompts.some(p=>p.name==='write_html'))
  assert.equal(html.result.messages[0].content.text,require('../src/writing.js').htmlPrompt)
})
