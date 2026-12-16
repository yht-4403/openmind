'use strict'
// 在专用会话里用公开示例实点六张图。素材只来自本地面板、MCP 测试框和指定窗口截图。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {gsap}=require('gsap')
const {session}=require('../tests/panel-fixture.cjs')
const alipay=process.argv.includes('--alipay')
const {mapId,outline,diagrams,receipt}=alipay?require('../examples/alipay-refund.cjs'):require('../examples/refund.cjs')
const {drawPointer}=require('./promo-stage.js')
const chat=require('./promo-chat.cjs')
const initial={mapId,outline,diagrams,numberDepth:1}
const story=alipay?{
  title:'支付宝分次退款',tab:'支付宝退款 · openmind',
  ask:'用一笔订单，讲讲支付宝分次退款的业务逻辑。',
  first:'鼠标 100 元，键盘 200 元，',result:'合计 300 元。',
  second:'用券抵了 30 元，买家',end:'实付 270 元。',
  draw:'用 openmind 画出来。先退鼠标，再退键盘。'
}:{
  title:'少到账的 100 元',tab:'退款去向 · openmind',
  ask:'申请退款 128 元，为什么只收到 28 元？',
  first:'先看商家批了',result:'多少钱。',second:'再对照付款记录，看钱退回了',end:'哪些账户。',
  draw:'用 openmind 画一张思维导图，把六张图放进对应分支。'
}
const beats=alipay?[
  ['map',0,'退款流程　/　模拟订单','支付宝分次退款<br>一笔订单，两次退货','买家用了一张 30 元券','鼠标 100 元，键盘 200 元。<br>两件合计 300 元，实付 270 元。'],
  ['flow',7.28,'第一笔退款　/　流程图','买家只退鼠标，<br>商家同意退 100 元。','部分退款','键盘留在原订单里，<br>之后还能单独申请退款。'],
  ['lanes',9.64,'第一笔退款　/　泳道图','支付宝原路退回 100 元，<br>这次先不退券。','这笔订单优先退实付款','这 100 元从实付的 270 元里退。'],
  ['network',12.68,'剩余可退金额　/　关系网络图','剩下的 200 元里，<br>有 30 元是优惠券。','还能退回的实付款','270 元 − 100 元 = 170 元'],
  ['arch',15.85,'商家退款系统　/　架构示意','买家再退键盘，<br>商家另开一张退款单。','同一笔付款，两张退款单','同一张退款单重复提交，只退一次。'],
  ['sequence',18.44,'第二笔退款　/　时序图','键盘的 200 元，<br>分成钱和券退回。','先退完剩余的实付款','退回 170 元，再退一张 30 元券。'],
  ['timeline',21.45,'订单记录　/　时间轴','两次退款加起来，<br>不能超过原订单总额。','退款金额包含优惠券','鼠标 100 元 + 键盘 200 元<br>合计 300 元。'],
  ['end',26.80,'支付宝分次退款　/　模拟订单','买家共收回 270 元，<br>还有一张 30 元券。','100 元 + 170 元 = 270 元','退回的券能否再用，要看用券规则。']
]:[
  ['map',0,'售后退款　/　模拟案例','申请退款 128 元，<br>怎么只收到 28 元？','一张思维导图，六张子图','顺着分支，查清这 100 元的去向。'],
  ['flow',7.28,'退款审核　/　流程图','商家批了全额退款。','从流程图进入泳道图','点「原路退款」，看谁来退钱。'],
  ['lanes',9.64,'退款审核　/　泳道图','商家发起退款，<br>支付平台接手。','核对交接记录','平台收到的退款申请是 128 元。'],
  ['network',12.68,'退款去向　/　关系网络图','128 元分两笔付。','对照原订单','余额付了 28 元，已经退回。<br>银行卡付的 100 元还在处理中。'],
  ['arch',15.85,'退款去向　/　系统架构图','两笔钱分开退。','找到银行卡那一笔','点「银行接口」，查看银行回执。'],
  ['sequence',18.44,'到账进度　/　时序图','银行回复「处理中」。','查看银行回执','这时只有 28 元退到了余额。'],
  ['timeline',21.45,'到账进度　/　时间轴','10:05，银行受理。','核对到账时间','余额在 10:02 到账。<br>银行卡还没有到账记录。'],
  ['note',23.23,'补充记录　/　追问','银行卡到账了。<br>帮我补进原图。','新的银行回执','14:06，收到退款 100 元。'],
  ['end',26.80,'退款核对完成　/　模拟案例','128 元都退回来了。','回到思维导图','10:02　余额到账 28 元<br>14:06　银行卡到账 100 元']
]
async function capture(browser,dir,desktop){
  if(desktop)await require('./promo-bakery.cjs').inline(browser,dir,initial)
  const client=session(),targets={},errors=[]
  const page=await browser.newPage({viewport:{width:795,height:768},deviceScaleFactor:3})
  page.setDefaultTimeout(4600)
  page.on('pageerror',e=>errors.push(e.message))
  try{
    const first=client.update({...initial,baseVersion:0})
    const {origin,hostname}=new URL(first.url)
    assert.equal(hostname,'127.0.0.1')
    await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
    await page.goto(first.url)
    await page.locator('[data-graph=j10]').waitFor()
    const graph=page.locator('#graphHost')
    const capture=async(name,x=55,y=407)=>{
      await page.mouse.move(x,y)
      await page.evaluate(()=>document.fonts.ready)
      await page.waitForTimeout(190)
      await page.screenshot({path:path.join(dir,name+'.png'),caret:'hide'})
    }
    async function hit(name,selector,dest,x=.68,y=.66){
      const b=await page.locator(selector).boundingBox()
      assert(b&&b.width&&b.height,'找不到 '+name)
      targets[name]=[Math.round(b.x+b.width*x),Math.round(b.y+b.height*y)]
      await capture(name,...targets[name])
      await page.mouse.click(...targets[name],{delay:55})
      if(dest){
        await graph.locator('#scene[data-map-id='+dest+']').waitFor()
        const bounds=await graph.locator('#scene').evaluate(el=>{
          const rect=el.getBoundingClientRect()
          return [...el.querySelectorAll('[data-node],[data-edge]')].every(g=>{
            const n=g.getBoundingClientRect()
            return n.left>=rect.left&&n.right<=rect.right&&n.top>=rect.top&&n.bottom<=rect.bottom
          })
        })
        assert(bounds,'子图超出画面 '+dest)
      }else await page.locator('#graphBox').waitFor({state:'hidden'})
    }
    assert.equal(await page.locator('[data-graph]').count(),6)
    const transform=()=>page.locator('#world').evaluate(el=>el.style.transform)
    const position=await transform()
    await capture('map')
    await hit('openFlow','[data-graph=j3]','j3')
    await capture('flow')
    await hit('openLanes','[data-open-graph=j4]','j4',.934,.065)
    await capture('lanes')
    if(alipay)await hit('openNet','[data-open-graph=j6]','j6',.93,.08)
    else{
      await hit('exitLanes','#closeGraph',null,.5,.5)
      assert.equal(await transform(),position)
      await hit('openNet','[data-graph=j6]','j6')
    }
    await capture('network')
    await hit('openArch','[data-open-graph=j7]','j7',.956,.07)
    await capture('arch')
    await hit('openSeq','[data-open-graph=j9]','j9',.935,.08)
    await capture('sequence')
    await hit('openTimes','[data-open-graph=j10]','j10',.94,.075)
    await capture('timeline')
    const next=client.update({mapId,baseVersion:1,ops:receipt})
    assert.equal(next.url,first.url)
    await graph.locator('[data-node=paid]').waitFor()
    await capture('paid')
    await hit('exitTimes','#closeGraph',null,.5,.5)
    const last=receipt.at(-1)
    await page.locator('[data-node='+last.id+']').filter({hasText:last.topic}).waitFor()
    await capture('end')
    assert.deepEqual(errors,[])
    fs.writeFileSync(path.join(dir,'refund-targets.json'),JSON.stringify(targets))
  }finally{await page.close();client.stop()}
}
async function captions(browser,dir){
  const brand=fs.readFileSync('docs/readme/brand-day.svg','utf8')
    .replace('width="880" height="116" viewBox="0 0 880 116"','width="215" height="51" viewBox="283 19 310 76"')
  const p=await browser.newPage({offline:true,viewport:{width:785,height:1080},deviceScaleFactor:2})
  await p.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;font-family:"Helvetica Neue","PingFang SC",sans-serif;color:#20211f}
    header,section{position:absolute;left:93px;right:6px}
    header{top:80px;display:flex;align-items:center;gap:12px;font-size:32px;font-weight:600}
    section{top:251px}small{display:block;color:#686b65;font-size:25px;font-weight:500;margin:0 0 34px}
    strong{display:block;letter-spacing:-1.2px;font-size:50px;font-weight:620;line-height:1.42}
    #more{top:655px}#more small{margin-bottom:21px}
    p{font-size:32px;line-height:1.64;font-weight:420;margin:0;letter-spacing:-.5px}
    footer{position:absolute;top:591px;left:94px;width:592px;border-bottom:1px solid #d4d5cf}
    [hidden]{display:none}
  </style><header>${brand}<span>- 思维导图</span></header><footer></footer>
  <section id="main"><small></small><strong></strong></section><section id="more"><small></small><p></p></section></html>`)
  const save=name=>p.screenshot({path:path.join(dir,'caption-'+name+'.png'),omitBackground:true})
  await p.evaluate(()=>{for(const s of document.querySelectorAll('section'))s.hidden=true})
  await save('brand')
  for(const [name,,intro,heading,small,body] of beats){
    const check=await p.evaluate(({intro,heading,small,body})=>{
      for(const el of document.querySelectorAll('header,footer'))el.hidden=true
      for(const el of document.querySelectorAll('section'))el.hidden=false
      const q=s=>document.querySelector(s)
      q('#main small').textContent=intro;q('strong').innerHTML=heading
      q('#more small').textContent=small;q('p').innerHTML=body
      return q('p').offsetHeight<114&&q('strong').offsetHeight<154
    },{intro,heading,small,body})
    assert(check,'文字超出两行 '+name)
    await save(name)
  }
  await p.close()
}
const smooth=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n)}
async function stage(dir,desktop){
  const target=JSON.parse(fs.readFileSync(path.join(dir,'refund-targets.json')))
  const host=desktop?await chat.prepare(desktop,dir,story):null
  const clicks=[],keys=[],events=[[0,'map',0]]
  const pointer={x:126,y:422,opacity:0}
  const tl=gsap.timeline({paused:true,defaults:{ease:'power1.inOut'}})
  const go=(start,duration,x,y)=>tl.to(pointer,{duration,x,y},start)
  const tap=(at,duration,name,next)=>{
    go(at-duration-.1,duration,...target[name])
    events.push([at-.18,name,.115],[at,next,.20])
    clicks.push(at)
  }
  tl.to(pointer,{opacity:1,duration:.24},host?5.63:4.56)
  go(5.86,.55,364,301)
  tap(7.28,.76,'openFlow','flow')
  go(7.43,.71,414,357)
  go(8.14,.65,442,461)
  tap(9.64,.75,'openLanes','lanes')
  if(alipay){
    go(9.77,.55,281,200)
    go(10.32,.55,451,376)
    go(10.87,.57,620,549)
    go(11.44,.42,573,584)
  }else{
    go(9.81,.77,476,486)
    go(10.58,.62,698,562)
  }
  if(!alipay)tap(11.94,.64,'exitLanes','map')
  tap(12.68,alipay ? .72 : .63,'openNet','network')
  go(12.78,.65,520,484)
  go(13.43,.78,alipay?620:685,alipay?508:484)
  go(14.21,.79,alipay?587:671,alipay?354:382)
  tap(15.85,.75,'openArch','arch')
  go(16.07,.74,alipay?484:410,393)
  go(16.81,.72,397,alipay?475:531)
  tap(18.44,.73,'openSeq','sequence')
  go(18.6,.79,482,402)
  go(19.39,.91,667,510)
  tap(21.45,.99,'openTimes','timeline')
  go(21.7,1.1,214,344)
  go(22.8,.9,218,484)
  events.push([24.31,'paid',.29])
  go(24.23,.7,249,532)
  go(24.93,.79,721,541)
  tap(26.8,.94,'exitTimes','end')
  go(26.95,1.16,671,610)
  tl.to(pointer,{opacity:0,duration:.54},28.27)
  const images={}
  const names=new Set([...events.map(e=>e[1]),'caption-brand',...beats.map(b=>'caption-'+b[0])])
  for(const n of names)images[n]=await loadImage(path.join(dir,n+'.png'))
  for(const [n,[x,y]] of Object.entries(target)){
    assert(x>0&&x<770&&y>0&&y<742,n)
    assert(images[n].width===2385&&images[n].height===2304,n)
  }
  const screen=createCanvas(1920,1080),c=screen.getContext('2d')
  const shadow=createCanvas(1275,1248),sh=shadow.getContext('2d')
  sh.shadowColor='#13160922';sh.shadowOffsetY=17;sh.shadowBlur=48;sh.fillStyle='white'
  sh.beginPath();sh.roundRect(240,240,795,768,14);sh.fill()
  const paper='#f3f3f0',normal={x:1341,y:540,s:1.28}
  function frame(t){
    tl.time(t)
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
    c.fillStyle=paper;c.fillRect(0,0,1920,1080)
    const placing=smooth((t-6.17)/.86)
    const cam={...normal}
    if(host&&t>=chat.start&&t<=7.04){
      for(const k of ['x','y','s'])cam[k]=chat.splitView[k]+(normal[k]-chat.splitView[k])*placing
      host(c,t,cam,images.map)
      if(t<chat.settled)return screen
    }
    const reveal=host&&t>=chat.start?placing:1
    if(reveal){
      c.save()
      c.globalAlpha=reveal
      c.fillStyle=paper;c.fillRect(0,0,1920,1080)
      c.drawImage(images['caption-brand'],0,0,785,1080)
      const beat=beats.findLastIndex(([,s])=>t>=s)
      const [id,at]=beats[beat],q=beat?smooth((t-at)/.29):1
      if(q<1){
        c.globalAlpha=Math.max(0,1-q*2.1)*reveal
        c.drawImage(images['caption-'+beats[beat-1][0]],0,-17*q,785,1080)
      }
      c.globalAlpha=Math.max(0,2*q-1)*reveal
      c.drawImage(images['caption-'+id],0,21*(1-q),785,1080)
      c.restore()
      c.save()
      c.translate(cam.x-397.5*cam.s,cam.y-384*cam.s)
      c.scale(cam.s,cam.s)
      c.globalAlpha=reveal
      c.drawImage(shadow,-240,-240)
      c.beginPath();c.roundRect(0,0,795,768,14)
      c.strokeStyle='#0000001b';c.lineWidth=1.4;c.stroke();c.clip()
      c.globalAlpha=1
      const i=events.findLastIndex(([start])=>start<=t)
      const [s,name,d]=events[i],a=d?smooth((t-s)/d):1
      if(a<1)c.drawImage(images[events[i-1][1]],0,0,795,768)
      c.globalAlpha=a
      c.drawImage(images[name],0,0,795,768)
      c.restore()
    }
    const x=cam.x+(pointer.x-397.5)*cam.s,y=cam.y+(pointer.y-384)*cam.s
    if(pointer.opacity)assert(x>0&&x<1874&&y>0&&y<1023,'鼠标超出画面 '+t)
    drawPointer(c,t,pointer,x,y,cam.s,clicks)
    return screen
  }
  return {frame,clicks,keys,messages:[...(host?chat.messages:[]),23.23,24.31]}
}
module.exports={capture,captions,stage}
