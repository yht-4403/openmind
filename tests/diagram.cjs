'use strict'
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {session}=require('./panel-fixture.cjs')
const {types}=require('../lib/diagram.cjs')
const {exchange}=require('./mcp-app-fixture.cjs')
const {resource}=require('../scripts/diagram-app.cjs')
const {mermaid}=require('../src/diagram-files.js')
const out=path.resolve(__dirname,'../test-results')
fs.mkdirSync(out,{recursive:true})
const example=kind=>require('../examples/diagrams/'+kind+'.json')
;(async()=>{
  const browser=await chromium.launch({headless:true,channel:'chrome'})
  const s=session()
  try{
    const page=await browser.newPage({viewport:{width:546,height:768},acceptDownloads:true})
    const errors=[]
    page.setDefaultTimeout(5000)
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort())
    for(const kind of types){
      const {diagram}=example(kind)
      const {url}=s.update({baseVersion:0,mapId:kind,diagram})
      await page.goto(url)
      await page.locator('#scene[data-version="1"]').waitFor().catch(async e=>{
        throw Error(e.message+' '+errors.join(' ')+' '+await page.locator('#status').innerText())
      })
      assert.equal(await page.locator('[data-node]').count(),diagram.nodes.length)
      assert.equal(await page.locator('[data-edge]').count(),diagram.edges.length)
      const scales=await page.locator('#scene').evaluate(s=>{
        const tick=deltaY=>{
          s.dispatchEvent(new WheelEvent('wheel',{deltaY,metaKey:true,clientX:200,clientY:150,cancelable:true}))
          return Number(s.dataset.scale)
        }
        return [Number(s.dataset.scale),tick(-100),tick(100)]
      })
      assert(Math.abs(scales[1]-scales[0]*1.2)<1e-9&&Math.abs(scales[2]-scales[0])<1e-9)
      await page.screenshot({path:path.join(out,'diagram-'+kind+'.png')})
      await page.locator('#next').click()
      assert.equal(await page.locator('[aria-current=step]').count(),1)
      await page.keyboard.press('ArrowDown')
      assert.match(await page.locator('#step').innerText(),/^2 \//)
      await page.locator('#fit').click()
      for(const ext of ['json','svg','drawio','mmd','md']){
        await page.locator('#download').click()
        const [file]=await Promise.all([page.waitForEvent('download'),page.locator('[data-file='+ext+']').click()])
        const raw=fs.readFileSync(await file.path(),'utf8')
        assert(!raw.includes(url.split('#')[1]))
        if(ext==='json')assert.deepEqual(JSON.parse(raw),{...example(kind),mapId:kind})
        if(ext==='svg'||ext==='drawio')assert(await page.evaluate(raw=>!new DOMParser().parseFromString(raw,'application/xml').querySelector('parsererror'),raw))
        if(ext==='mmd')assert.equal(raw,mermaid(diagram))
      }
      await page.setViewportSize({width:340,height:544})
      assert.equal(await page.evaluate(()=>document.body.scrollWidth),340)
      await page.setViewportSize({width:546,height:768})
      console.log(kind,'面板显示、逐步阅读、窄屏和五种导出通过')
    }
    const scene=page.locator('#scene')
    const {execFileSync}=require('node:child_process')
    const gallery=JSON.parse(execFileSync(process.execPath,[require.resolve('../scripts/panel.cjs'),'gallery','--session',s.sessionId],{encoding:'utf8'}))
    await page.goto(gallery.url)
    const picker=page.locator('#gallery')
    await picker.waitFor()
    await page.screenshot({path:path.join(out,'diagram-gallery.png')})
    for(const kind of [...types.slice(1),'flow']){
      await picker.selectOption('refund-'+kind)
      await page.locator('#scene[data-template='+kind+']').waitFor()
      assert.equal(await picker.inputValue(),'refund-'+kind)
    }
    const blocked=await page.evaluate(()=>fetch(location.pathname+'/chapter',{method:'POST',headers:{Authorization:'Bearer '+location.hash.slice(1),'Content-Type':'application/json'},body:JSON.stringify({id:'flow'})}).then(r=>r.status))
    assert.equal(blocked,400)
    const flow=s.get('flow')
    await page.goto(flow.url)
    await page.locator('[data-node=proof]').dblclick()
    await page.locator('#label').fill('补发收据')
    await page.locator('#save').click()
    await page.locator('#scene[data-version="2"]').waitFor()
    assert.equal(s.get('flow').diagram.nodes[2].manual,true)
    assert.throws(()=>s.update({mapId:'flow',baseVersion:2,ops:[{op:'set',id:'proof',changes:{label:'抹掉手改'}}]}),e=>e.code==='CONFLICT')
    await page.locator('#plus').click()
    const before=await scene.getAttribute('data-scale')
    const change=(baseVersion,focusId,label)=>s.update({mapId:'flow',baseVersion,focusId,ops:[{op:'set',id:'approve',changes:{label}}]})
    assert.equal(change(2,'approve','审核通过').url,flow.url)
    await page.locator('#scene[data-focus=approve][data-version="3"]').waitFor()
    assert.equal(change(3,'refund','同意退款').url,flow.url)
    await page.locator('#scene[data-focus=refund][data-version="4"]').waitFor()
    assert.equal(await scene.getAttribute('data-scale'),before)
    await page.waitForTimeout(350)
    await page.reload()
    await page.locator('#scene[data-focus=refund][data-version="4"]').waitFor()
    assert.equal(await scene.getAttribute('data-scale'),before)
    await page.locator('[data-node=refund]').dblclick()
    await page.locator('#label').fill('保留草稿')
    change(4,'approve','原路退回')
    await page.locator('#scene[data-version="5"]').waitFor()
    await page.locator('#save').click()
    await page.waitForFunction(()=>document.querySelector('#edit small').textContent.includes('草稿已保留'))
    assert.equal(await page.locator('#label').inputValue(),'保留草稿')
    assert.equal(s.get('flow').version,5)
    await page.locator('#cancel').click()
    // 真实 stdio 工具应答交给离线沙箱。每个工具调用都重新建立握手。
    const [,read,...results]=exchange([['resources/read',{uri:resource.uri}],...types.map(kind=>['tools/call',{name:'show_diagram',arguments:{diagram:example(kind).diagram,focusId:example(kind).diagram.nodes[0].id}}])])
    const html=read.result.contents[0].text
    const host='http://127.0.0.1:43759/'
    await page.route(host,r=>r.fulfill({contentType:'text/html',body:'<iframe sandbox="allow-scripts" style="width:508px;height:420px"></iframe>'}))
    const app=page.frameLocator('iframe')
    for(const [i,r] of results.entries()){
      await page.goto(host)
      await page.evaluate(({html,result})=>{
        const f=document.querySelector('iframe')
        const send=m=>f.contentWindow.postMessage({jsonrpc:'2.0',...m},'*')
        addEventListener('message',e=>{
          const {method}=e.data
          if(method==='ui/initialize')send({id:1,result:{protocolVersion:'2026-01-26',hostContext:{containerDimensions:{width:508,maxHeight:540}}}})
          if(method==='ui/notifications/initialized')send({method:'ui/notifications/tool-result',params:result})
          if(method==='ui/notifications/size-changed')f.style.height=e.data.params.height+'px'
        })
        f.srcdoc=html
      },{html,result:r.result})
      await app.locator('#scene[data-template='+types[i]+']').waitFor()
      assert.equal(await app.locator('#download').count(),0)
      assert.equal(await app.locator('#scene').getAttribute('data-focus'),example(types[i]).diagram.nodes[0].id)
      await app.locator('#next').click()
      assert.equal(await app.locator('[aria-current=step]').count(),1)
      if(types[i]==='swimlane'){
        const body=app.locator('#scene')
        const z=await body.getAttribute('data-scale')
        await page.mouse.move(270,245)
        await page.mouse.wheel(0,110)
        await page.waitForTimeout(120)
        assert((await body.evaluate(el=>el.scrollTop))>0)
        assert.equal(await body.getAttribute('data-scale'),z)
      }
    }
    assert.deepEqual(errors,[])
    if(process.env.MXGRAPH_JS){
      const mx=await browser.newPage({offline:true})
      await mx.evaluate(()=>{window.mxLoadResources=false;window.mxLoadStylesheets=false})
      await mx.addScriptTag({path:process.env.MXGRAPH_JS})
      const {layout}=require('../src/diagram-layout.js')
      const {drawio}=require('../src/diagram-files.js')
      for(const kind of types){
        const {diagram}=example(kind)
        const xml=drawio(layout(diagram))
        const valid=await mx.evaluate(({xml,diagram})=>{
          const dom=mxUtils.parseXml(xml)
          const model=new mxGraphModel()
          new mxCodec(dom).decode(dom.querySelector('mxGraphModel'),model)
          const g=new mxGraph(document.body,model)
          g.refresh()
          const ok=diagram.nodes.every(n=>model.getCell('n_'+n.id)?.value===n.label)&&
            diagram.edges.every(e=>{
              const cell=model.getCell('e_'+e.id)
              return cell?.edge&&(diagram.kind==='sequence'?cell.geometry.targetPoint:
                cell.source?.id==='n_'+e.from&&cell.target?.id==='n_'+e.to)
            })
          g.destroy()
          return ok
        },{xml,diagram})
        assert(valid,kind)
      }
      console.log('六张 draw.io XML 已通过 mxGraph 解码、渲染和连线检查')
    }
    if(process.env.MERMAID_JS){
      const external=await browser.newPage({offline:true})
      await external.addScriptTag({path:process.env.MERMAID_JS})
      for(const kind of types){
        const text=mermaid(example(kind).diagram)
        const result=await external.evaluate(async text=>{
          mermaid.initialize({startOnLoad:false,securityLevel:'strict'})
          const {svg}=await mermaid.render('testGraph',text)
          return svg.includes('<svg')&&!svg.includes('Syntax error')
        },text)
        assert(result,kind)
      }
      console.log('六种 Mermaid 输出已在本机 Mermaid 引擎渲染')
    }
    console.log('手改、两次局部更新、重载、冲突草稿和六种 MCP 卡片沙箱测试通过')
  }finally{s.stop();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
