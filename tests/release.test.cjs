'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const {randomUUID}=require('node:crypto')
const {execFileSync}=require('node:child_process')
const {copy,sourceFiles}=require('../scripts/package.cjs')
const {uri,sample}=require('./mcp-app-fixture.cjs')

function unpack(t,panel){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'open-mubu-test-'))
  const dir=path.join(tmp,'导图 demo')
  copy(dir,panel)
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))
  const env={...process.env,OPEN_MUBU_STATE_DIR:path.join(tmp,'state'),NODE_PATH:'',CODEX_THREAD_ID:'pack-'+randomUUID()}
  return {dir,run(args,data){
    const result=execFileSync(process.execPath,args,{cwd:dir,env,encoding:'utf8',stdio:'pipe',timeout:9000,input:data})
    return result.trim()
  }}
}
test('公开清单覆盖运行、测试与语言文件，解压后 MCP 能读取界面并返回结构数据',t=>{
  for(const dir of ['lib','scripts','src','tests']){
    for(const name of fs.readdirSync(dir).filter(name=>/\.(cjs|js|css)$/.test(name))){
      assert(sourceFiles.includes(dir+'/'+name),'检查是否需要更新公开文件清单 '+dir+'/'+name)
    }
  }
  const {run}=unpack(t,false)
  const rpc=(id,method,params)=>JSON.stringify({jsonrpc:'2.0',id,method,params})
  const output=run(['scripts/cli.cjs','mcp'],[
    rpc(1,'initialize',{protocolVersion:'2025-11-25'}),rpc(undefined,'notifications/initialized'),
    rpc(2,'resources/read',{uri}),rpc(3,'tools/call',{name:'show_mindmap',arguments:sample})
  ].join('\n')+'\n').split('\n').map(s=>JSON.parse(s))
  assert.match(output[1].result.contents[0].text,/createMindmapView/)
  assert.equal(output[2].result.structuredContent.tree.topic,'旅行摄影')
  assert.match(run(['scripts/cli.cjs','panel','--help']),/restore/)
})
test('轻量包无需安装依赖，可启动、复用、保存和恢复，保留手改与跳转',async t=>{
  const {dir,run}=unpack(t,true)
  assert(!fs.existsSync(path.join(dir,'node_modules')))
  const cli=(args,input)=>JSON.parse(run(['scripts/panel.cjs',...args],input&&JSON.stringify(input)))
  const call=(...args)=>cli(args)
  try{
    const coffee=call('coffee')
    assert.equal(coffee.mapId,'coffee')
    assert.ok(coffee.tree.children[0].imageKey&&coffee.tree.children[1].htmlKey)
    cli(['update'],{mapId:'coffee',baseVersion:coffee.version,ops:[{op:'rename',id:'j6',topic:'我的选择'}]})
    const same=call('coffee')
    assert.equal(same.url,coffee.url)
    assert.equal(same.tree.children[1].children[0].topic,'我的选择')
    const intro=call('tutorial')
    assert.equal(intro.tree.topic,'openmind 入门')
    assert.equal(call('tutorial').url,intro.url)
    assert.match(run(['scripts/panel.cjs','prompt','brief']),/精简提纲/)
    assert.equal(run(['scripts/panel.cjs','prompt','html']),require('../src/writing.js').htmlPrompt)
    assert.match(fs.readFileSync(path.join(dir,'examples/bakery.html'),'utf8'),/少赚 100 元/)
    const demo=call('demo')
    const next=cli(['update'],{mapId:'demo',baseVersion:1,ops:[
      {op:'add',id:'ref',parentId:'j2',topic:'看选片',targetId:'j8'}
    ]})
    const url=new URL(demo.url)
    const page=await fetch(url)
    assert.equal(page.status,200)
    assert.match(await page.text(),/createMindmapView/)
    const edited=await fetch(url.origin+url.pathname+'/edit',{method:'POST',
      headers:{Origin:url.origin,Authorization:'Bearer '+url.hash.slice(1),'Content-Type':'application/json'},
      body:JSON.stringify({mapId:'demo',baseVersion:next.version,id:'j3',topic:'我修改的内容'})})
    assert.equal(edited.status,200)
    const changed=call('demo')
    assert.equal(changed.version,3)
    assert.equal(changed.url,demo.url)
    const file=path.join(dir,'备份.omubu.json')
    const saved=call('save',file,'demo')
    assert.equal(saved.version,3)
    const raw=fs.readFileSync(file,'utf8')
    assert(!raw.includes('127.0.0.1')&&!raw.includes(url.hash.slice(1))&&!raw.includes('"url"'))
    assert.throws(()=>call('save',file,'demo'))
    assert.throws(()=>call('restore',file))
    assert.equal(fs.readFileSync(file,'utf8'),raw)
    call('stop')
    const resumed=call('get','demo')
    assert.notEqual(resumed.url,changed.url)
    assert.deepEqual(resumed.tree,changed.tree)
    assert.throws(()=>call('restore',file))
    const restored=call('restore',file,'--session','copy')
    call('stop','--session','copy')
    assert.notEqual(restored.url,demo.url)
    assert.equal(restored.version,3)
    assert.deepEqual(restored.tree,changed.tree)
    assert.equal(restored.tree.children[0].children[0].manual,true)
    assert.throws(()=>cli(['update'],{mapId:'demo',baseVersion:3,ops:[{op:'remove',id:'j2'}]}))
  }finally{call('stop')}
})

test('统一启动入口支持带空格的路径，轻量版缺少 Node 时给出提示，不下载任何程序',t=>{
  const {dir}=unpack(t,true)
  const launcher=path.join(dir,'zhitu')
  fs.accessSync(launcher,fs.constants.X_OK)
  assert(!fs.existsSync(path.join(dir,'runtime')))
  const call=env=>execFileSync(launcher,['--help'],{env,encoding:'utf8',stdio:'pipe'})
  assert.match(call({...process.env,PATH:path.dirname(process.execPath)}),/demo/)
  assert.throws(()=>call({PATH:'/missing'}),e=>e.status===1&&e.stderr.includes('轻量版需要 Node.js'))
  const temp=path.join(dir,'temp')
  fs.mkdirSync(temp)
  const stub=path.join(temp,'node')
  fs.writeFileSync(stub,'#!/bin/sh\nexit 1\n',{mode:0o755})
  assert.throws(()=>call({PATH:temp}),e=>e.status===1&&e.stderr.includes('标准版'))
})

test('标准版拒绝不支持的平台和错误的发行包',t=>{
  const {includeRuntime,targetName,version}=require('../scripts/runtime.cjs')
  const {dir}=unpack(t,true)
  assert.throws(()=>targetName('win32-x64'),/标准包支持/)
  fs.writeFileSync(path.join(dir,'node-'+version+'-linux-arm64.tar.gz'),'invalid')
  assert.throws(()=>includeRuntime(dir,'linux-arm64',dir),/SHA-256/)
  assert(!fs.existsSync(path.join(dir,'runtime')))
})

test('解压后的面板与完整版引用同一套大纲编辑器、菜单、分支操作和样式',t=>{
  const {dir}=unpack(t,true)
  const panel=require(path.join(dir,'lib/viewer.cjs')).html({script:fs.readFileSync(path.join(dir,'src/panel.js'),'utf8')})
  const full=require('../scripts/build.cjs')()
  for(const file of ['editor.js','editor.css','editor-controls.js','branches.js','outline.js']){
    const source=fs.readFileSync(path.join(dir,'src',file),'utf8')
    assert(full.includes(source)&&panel.includes(source),file)
  }
  assert(!panel.includes('id="outlineRows"'))
  assert(!panel.includes('MindElixir.default'))
})
