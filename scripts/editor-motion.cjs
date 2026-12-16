'use strict'
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const outline=`# 周六去湖边野餐
## 集合
- 上午十点，公园南门见
- 骑车到湖边草坪
## 谁带什么
- 小林带三明治和水果
- 阿宁带野餐垫和水
## 如果下雨
- 改天再去`
const viewport={width:1280,height:720}
async function capture(browser,dir){
  const targets={},errors=[]
  async function open(file){
    const page=await browser.newPage({offline:true,viewport,deviceScaleFactor:2,reducedMotion:'reduce'})
    page.setDefaultTimeout(4000)
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(path.resolve(file)).href)
    await page.evaluate(()=>document.fonts.ready)
    return page
  }
  const p=await open('dist/open-mubu.html')
  async function shot(page,name,selector){
    await page.waitForTimeout(240)
    if(selector){
      const el=typeof selector==='string'?page.locator(selector):selector
      const rect=await el.boundingBox()
      assert(rect)
      targets[name]=[rect.x+(name==='notes'?55:rect.width*.5),rect.y+rect.height*.5]
    }
    await page.screenshot({path:path.join(dir,name+'.png'),caret:'hide'})
  }
  await p.waitForSelector('#topic')
  if(await p.isVisible('#rail'))await p.click('#hideRail')
  await shot(p,'start','#paste')
  await p.click('#paste')
  await p.waitForSelector('#outline')
  await shot(p,'paste','#outline')
  await p.locator('#outline').fill(outline)
  await shot(p,'text','#generate')
  await p.mouse.click(...targets.text)
  await p.waitForSelector('me-root me-tpc')
  const node=p.locator('me-tpc').filter({hasText:'改天再去'}).first()
  await node.waitFor()
  await p.mouse.move(1040,580)
  await shot(p,'tree',node)
  await node.dblclick({delay:60})
  await p.waitForSelector('#input-box')
  await p.keyboard.press(process.platform==='darwin'?'Meta+a':'Control+a')
  await shot(p,'change')
  for(const [i,s] of ['改去','市','博物馆'].entries()){
    await p.keyboard.insertText(s)
    await shot(p,'change'+i)
  }
  await p.keyboard.press('Enter')
  await p.locator('me-tpc').filter({hasText:'改去市博物馆'}).first().waitFor()
  await p.mouse.click(1040,590)
  await shot(p,'done','#export')
  await p.click('#export')
  const html=p.getByText('HTML 可编辑导图',{exact:true})
  await html.waitFor()
  await shot(p,'menu',html)
  const [download]=await Promise.all([p.waitForEvent('download'),html.click()])
  assert.equal(download.suggestedFilename(),'周六去湖边野餐.html')
  const file=path.join(dir,download.suggestedFilename())
  await download.saveAs(file)
  await shot(p,'exported')
  await p.close()
  const copy=await open(file)
  await copy.locator('me-tpc').filter({hasText:'改去市博物馆'}).first().waitFor()
  assert.equal(await copy.locator('me-tpc').count(),9)
  await shot(copy,'opened','#toggle')
  await copy.click('#toggle')
  await copy.waitForSelector('#topic')
  const line=copy.locator('#rows .body').filter({hasText:'改去市博物馆'})
  await line.waitFor()
  await shot(copy,'notes',line)
  await copy.mouse.click(...targets.notes)
  await copy.keyboard.press('End')
  for(const [i,part] of ['，','十点','门口','见'].entries()){
    await copy.keyboard.insertText(part)
    await shot(copy,'add'+i)
  }
  await shot(copy,'edit','#toggle')
  await copy.click('#toggle')
  await copy.locator('me-tpc').filter({hasText:'改去市博物馆，十点门口见'}).first().waitFor()
  await copy.mouse.move(1100,550)
  await shot(copy,'final')
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(dir,'targets.json'),JSON.stringify(targets))
  await copy.close()
  const caption=await browser.newPage({offline:true,viewport:{width:680,height:74},deviceScaleFactor:2})
  await caption.setContent('<body style="margin:0;text-align:center"><span style="display:inline-block;font:500 30px/72px PingFang SC,sans-serif;color:white;background:#1c1d1bf0;padding:0 32px;border-radius:16px">重新打开导出的「周六去湖边野餐.html」</span></body>')
  await caption.screenshot({path:path.join(dir,'caption.png'),omitBackground:true})
  await caption.close()
}
module.exports={capture}

async function stage(dir){
  const {drawPointer}=require('./promo-stage.js')
  const {createCanvas,loadImage}=require('@napi-rs/canvas')
  const {gsap}=require('gsap')
  const targets=JSON.parse(fs.readFileSync(path.join(dir,'targets.json')))
  const shots=[[0,'start'],[1.72,'paste'],[3.24,'text'],[5.28,'tree'],[8.12,'change'],
    [8.62,'change0'],[8.93,'change1'],[9.29,'change2'],[9.95,'done'],[12.29,'menu'],
    [14.58,'exported'],[16.1,'opened'],[18.97,'notes'],[21.14,'add0'],[21.53,'add1'],
    [21.87,'add2'],[22.25,'add3'],[22.55,'edit'],[24.13,'final']]
  const images={}
  for(const [,name] of shots)images[name]=await loadImage(path.join(dir,name+'.png'))
  const caption=await loadImage(path.join(dir,'caption.png'))
  const screen=createCanvas(1920,1080),c=screen.getContext('2d')
  const cam={x:0,y:0,s:1.5},pointer={x:832,y:266,opacity:1}
  const tl=gsap.timeline({paused:true,defaults:{ease:'power2.inOut'}})
  function zoom(t,duration,x,y,s){
    // 镜头始终留在原窗口内。
    tl.to(cam,{duration,x:(640-x)*s,y:(360-y)*s,s},t)
  }
  const clicks=[]
  function head(t,duration,pos,click=false){
    const [x,y]=typeof pos==='string'?targets[pos]:pos
    tl.to(pointer,{x,y,duration,ease:'power1.inOut'},t-duration-.12)
    if(click)clicks.push(t)
  }
  zoom(.21,1.13,880,225,2.4)
  head(1.72,1.17,'start',true)
  zoom(1.72,.73,640,360,2.03)
  head(3,.83,[500,332])
  head(5.28,1.01,'text',true)
  zoom(5.54,1.04,585,385,2.42)
  head(8,.81,'tree',true)
  clicks.push(8.12)
  zoom(7.26,.72,586,399,2.56)
  head(8.95,.54,[848,531])
  zoom(10.29,1.19,921,202,2.68)
  head(12.29,1.33,'done',true)
  head(14.58,1.14,'menu',true)
  zoom(14.63,1.02,640,360,1.5)
  tl.to(pointer,{opacity:0,duration:.25},14.88)
  tl.to(pointer,{opacity:1,duration:.24},17.75)
  head(18.97,.87,'opened',true)
  zoom(17.63,.85,663,275,1.98)
  zoom(19,.86,534,287,2.24)
  head(20.74,1.34,'notes',true)
  head(21.67,.56,[709,465])
  zoom(22.44,.93,652,270,2.06)
  head(24.13,1.03,'edit',true)
  zoom(24.14,.97,578,385,2.37)
  tl.to(pointer,{opacity:0,duration:.23},24.2)
  function frame(t){
    tl.time(t)
    const name=shots.findLast(([start])=>start<=t)[1]
    const x=960+cam.x-cam.s*640,y=540+cam.y-cam.s*360
    c.imageSmoothingQuality='high'
    c.drawImage(images[name],x,y,1280*cam.s,720*cam.s)
    if(t>=15.76&&t<18.45){
      const mix=Math.min(1,(t-15.76)/.24,(18.45-t)/.26)
      c.globalAlpha=mix
      c.drawImage(caption,620,923+(1-mix)*14,680,74)
      c.globalAlpha=1
    }
    drawPointer(c,t,pointer,x+cam.s*pointer.x,y+cam.s*pointer.y,cam.s,clicks)
    return screen
  }
  return {frame,clicks,keys:shots.filter(([,name])=>/^(add|change)\d$/.test(name)).map(([at])=>at)}
}
module.exports.stage=stage
