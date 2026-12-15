const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {session,cli}=require('./panel-fixture.cjs')
const path=require('node:path')
;(async()=>{
 const c=session()
 const b=await chromium.launch({headless:true,channel:'chrome'})
 try{
   const p=await b.newPage({viewport:{width:546,height:768}})
   p.setDefaultTimeout(3500)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const doc=c.update({baseVersion:0,outline:JSON.stringify({topic:'学习手册',children:[
     {topic:'第一章',expanded:false,children:[{topic:'关键概念',expanded:false,children:[{topic:'定义'},{topic:'应用'}]}]},
     {topic:'第二章',expanded:false,children:[{topic:'练习'}]}
   ]})})
   await p.goto(doc.url)
   await p.locator('#scene[data-template=right]').waitFor()
   const scene=p.locator('#scene')
   const focus=async id=>{await p.locator('#scene[data-focus="'+id+'"]').waitFor()}
   const node=id=>p.locator('[data-node="'+id+'"]')
   const isClosed=async id=>assert.equal(await p.getAttribute('[data-fold="'+id+'"]','aria-expanded'),'false')
   const shown=async id=>{
     await focus(id)
     await p.waitForFunction(key=>{
       const box=document.querySelector('[data-node="'+key+'"]')?.getBoundingClientRect()
       return box&&box.left>=0&&box.right<=innerWidth&&box.top>=49&&box.bottom<=innerHeight-54
     },id)
   }
   for(const id of ['j2','j3','j4','j5']){
     await p.keyboard.press('ArrowDown')
     await shown(id)
     await isClosed('j6')
   }
   await p.keyboard.press('ArrowUp')
   await shown('j4')
   for(const layout of ['both','left','column','right']){
     await p.click('#template')
     await p.click('[data-layout='+layout+']')
     assert.equal(await scene.getAttribute('data-template'),layout)
     await shown('j4')
     await p.waitForTimeout(280)
     const a=await node('j3').boundingBox(),leaf=await node('j4').boundingBox()
     if(layout==='right')assert(a.x+a.width<leaf.x)
     if(layout==='left')assert(a.x>leaf.x+leaf.width)
     if(layout==='column')assert(a.y<leaf.y)
   }
   await p.setViewportSize({width:319,height:690})
   assert.equal(await scene.getAttribute('data-template'),'right')
   const move=id=>JSON.parse(execFileSync(process.execPath,[cli,'focus',id,'--session',c.sessionId],{encoding:'utf8'}))
   assert.equal(move('j7').version,1)
   await shown('j7')
   assert.throws(()=>c.update({baseVersion:1,ops:[{op:'add',topic:'错误',parentId:'j2'}],focusId:'missing'}))
   assert.equal(c.get().version,1)
   assert.equal(c.update({baseVersion:1,focusId:'case',scopeId:'j2',ops:[
     {op:'add',id:'case',topic:'课堂案例',parentId:'j3'}
   ]}).url,doc.url)
   await shown('case')
   await p.waitForTimeout(370)
   assert.equal(c.status().display.focus,'case')
   assert.equal(c.status().display.inView,true)
   await p.screenshot({path:path.resolve('test-results','lecture-narrow.png')})
   await p.keyboard.press('ArrowDown')
   await shown('j2')
   await p.reload()
   await shown('j2')
   await p.setViewportSize({width:700,height:700})
   move('j4')
   await shown('j4')
   await node('j4').dblclick()
   await p.fill('#editTopic','草稿')
   move('j7')
   await p.waitForTimeout(300)
   assert.equal(await p.inputValue('#editTopic'),'草稿')
   await focus('j4')
   await p.click('#cancelEdit')
   await shown('j7')
   assert.deepEqual(errors,[])
   console.log('讲解通过 · 逐层展开、叶子、反向阅读、四种布局、增量定位、重载不重播、草稿保护')
 }finally{await b.close();c.stop()}
})().catch(e=>{console.error(e);process.exitCode=1})
