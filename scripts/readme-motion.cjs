'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {execFileSync,spawn,spawnSync}=require('node:child_process')
const {session,cli}=require('../tests/panel-fixture.cjs')
const {once}=require('node:events')
const output=path.resolve('dist/walkthrough')
const alipay=process.argv.includes('--alipay')
const refund=alipay||process.argv.includes('--refund')
const editor=process.argv.includes('--editor')
const hostArg=process.argv.indexOf('--desktop')
const desktop=hostArg<0?null:process.argv[hostArg+1]
if(hostArg>=0&&(!desktop||editor||desktop.startsWith('--')))throw Error('--desktop 需要原始分屏窗口截图。')
if(refund&&editor)throw Error('请只指定一种演示。')
const movieName=alipay?'openmind-alipay-refund':refund?'openmind-refund':editor?'picnic':desktop?'openmind-marketing-15':'openmind'
const dir=path.resolve('test-results',alipay?'alipay-film':refund?'refund-film':editor?'editor-film':desktop?'openmind-film':'openmind-panel-film')
const stage=refund?require('./refund-motion.cjs').stage:editor?require('./editor-motion.cjs').stage:require('./promo-stage.js')
const fps=60,seconds=editor?27:29.75
for(const folder of [output,dir])fs.mkdirSync(folder,{recursive:true})

// 重新制作时在临时会话中回放同样的修改，不访问日常会话或本机聊天记录。
async function capture(browser,client){
  const run=(...args)=>JSON.parse(execFileSync(process.execPath,[cli,...args,'--session',client.sessionId],{encoding:'utf8',stdio:'pipe'}))
  const targets={},issues=[]
  const page=await browser.newPage({viewport:{width:795,height:768},deviceScaleFactor:3})
  page.on('pageerror',e=>issues.push(e.message))
  const bakery=require('./promo-bakery.cjs')
  await bakery.start(browser,client)
  if(desktop)await bakery.inline(browser,dir)
  const start=run('get',bakery.mapId,'--compact')
  assert.equal(start.version,2)
  const origin=new URL(start.url).origin
  assert.equal(new URL(origin).hostname,'127.0.0.1')
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  page.setDefaultTimeout(6000)
  async function shot(id,selector,fx=.56,fy=.52){
    await page.evaluate(()=>document.fonts.ready)
    if(selector){
      const target=typeof selector==='string'?page.locator(selector):selector
      const b=await target.boundingBox()
      assert(b&&b.width,id)
      targets[id]=[Math.round(b.x+b.width*fx),Math.round(b.y+b.height*fy)]
    }
    await page.screenshot({caret:'hide',path:path.join(dir,id+'.png')})
  }
  async function click(id){
    const [x,y]=targets[id]
    await page.mouse.move(x,y)
    await page.mouse.click(x,y,{delay:55})
  }
  async function transform(){
    return page.locator('#world').evaluate(el=>{
      const {a:s,e:x,f:y}=new DOMMatrix(getComputedStyle(el).transform)
      return {s,x,y}
    })
  }
  await page.goto(start.url)
  await page.waitForFunction(()=>document.querySelector('[data-picture=j2] img')?.naturalWidth>0)
  await page.waitForTimeout(300)
  await shot('map','[data-picture=j2]',.72,.6)
  await click('map')
  await page.waitForSelector('#fullPicture')
  await page.locator('#fullPicture').evaluate(img=>img.decode())
  await shot('pic','#closePicture')
  await click('pic')
  await page.waitForSelector('#lightbox',{state:'hidden'})
  await shot('back','[data-card=j5]')
  await click('back')
  const frame=page.frameLocator('#cardBody iframe')
  await frame.locator('.explain').waitFor()
  assert.equal(await frame.locator('section i').count(),15)
  assert.equal(await frame.locator('details,hr').count(),0)
  assert.equal(await frame.locator('article').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight&&document.documentElement.scrollWidth<=innerWidth),true)
  assert.equal(await page.locator('#cardBody iframe').getAttribute('sandbox'),'')
  await page.mouse.move(112,507)
  await shot('html','#closeCard')
  await click('html')
  await page.locator('iframe').waitFor({state:'detached'})
  await page.mouse.move(749,603)
  await shot('before')
  // 用滚轮给新分支留出空间。视口仍是录制用的 795 × 768。
  targets.wheel=[58,138]
  await page.mouse.move(...targets.wheel)
  targets.beforeZoom=await transform()
  await page.mouse.wheel(0,132)
  await page.waitForFunction(()=>Number(document.querySelector('#scene').dataset.scale)<.8)
  targets.afterZoom=await transform()
  await shot('room')
  client.update({mapId:bakery.mapId,baseVersion:2,ops:bakery.ops})
  await page.waitForFunction(()=>Number(document.querySelector('#scene').dataset.version)>2,null,{timeout:5000})
  await page.waitForSelector('[data-node=j10]')
  assert.equal(await page.locator('#scene').getAttribute('data-focus'),'')
  const inside=()=>page.locator('[data-node]').evaluateAll(els=>els.every(el=>{
    const b=el.getBoundingClientRect()
    return b.left>=0&&b.right<=innerWidth&&b.top>=47&&b.bottom<innerHeight-60
  }))
  assert(await inside(),'新增分支超出画面')
  await shot('added','#readStep',.83,.72)
  assert.equal(await page.locator('#readStep').textContent(),'聚焦')
  // 用实际的聚焦和下一步按钮回放分支。逐步核对高亮、位置和阅读进度。
  const guide=[['price','j2'],['accounts','j5'],['today','j6'],['focus','j10'],['decision','j7']]
  targets.views={added:await transform()}
  let previous='added'
  for(const [i,[name,id]] of guide.entries()){
    await click(previous)
    await page.waitForSelector('#scene[data-focus='+id+']')
    await page.locator('#world').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
    assert.equal(await page.locator('[aria-current=step][data-node]').getAttribute('data-node'),id)
    assert.equal(await page.locator('#readStep').textContent(),(i+1)+' / '+guide.length)
    assert.ok(await page.locator('[data-node].dim').count()>0)
    assert(await inside(),'聚焦时出现截断的分支 '+id)
    targets.views[name]=await transform()
    if(i)assert.deepEqual(targets.views[name],targets.views.price)
    await page.mouse.move(743,658)
    const last=i===guide.length-1
    await shot(name,last?'#readExit':'#readNext',last ? .84 : .63,.68)
    previous=name
  }
  await click(previous)
  await page.waitForTimeout(350)
  assert.equal(await page.locator('#scene').getAttribute('data-focus'),'')
  targets.views.after=await transform()
  assert.deepEqual(targets.views.after,targets.views.price)
  await shot('after','#toOutline')
  await click('after')
  await page.waitForSelector('#rows .body')
  await page.waitForTimeout(350)
  const title=page.locator('[data-line=j7] .body')
  await title.waitFor()
  assert.equal(await title.textContent(),'还要继续发券吗？')
  await shot('edit',title,.1)
  await click('edit')
  await page.keyboard.press('Control+a')
  assert.equal(await page.evaluate(()=>getSelection().toString()),'还要继续发券吗？')
  await shot('selection')
  const words=['算上','复购，','多赚 ','100 元']
  for(const [i,part] of words.entries()){
    await page.keyboard.insertText(part)
    await shot('word'+i)
  }
  assert.equal(await title.textContent(),words.join(''))
  await page.mouse.move(225,280)
  await shot('save','#toMap')
  await click('save')
  await page.waitForSelector('#scene[data-version="4"]')
  await page.mouse.move(739,655)
  await page.waitForTimeout(460)
  await shot('result','[data-node=j7]',.5,.5)
  const doc=run('get',bakery.mapId,'--compact')
  assert.equal(doc.url,start.url)
  assert.equal(doc.version,4)
  assert.equal(doc.tree.children[2].topic,'算上复购，多赚 100 元')
  assert.equal(doc.tree.children[0].imageKey,start.tree.children[0].imageKey)
  assert.equal(doc.tree.children[1].htmlKey,start.tree.children[1].htmlKey)
  assert.deepEqual(issues,[])
  await page.close()
  fs.writeFileSync(path.join(dir,'targets.json'),JSON.stringify(targets))
}

// 书名及章节按清华大学出版社书目，数字为演示编写。
async function credits(browser){
  const brand=fs.readFileSync('docs/readme/brand-day.svg','utf8')
    .replace('width="880" height="116" viewBox="0 0 880 116"','width="215" height="51" viewBox="283 19 310 76"')
  const p=await browser.newPage({offline:true,viewport:{width:760,height:1080},deviceScaleFactor:2})
  await p.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;color:#1c1d1b;font:500 25px/1.45 "Helvetica Neue","PingFang SC",sans-serif}
    section{position:absolute;left:88px;width:658px}section[hidden]{display:none}
    #brand{top:80px;display:flex;align-items:center;gap:10px;font-size:32px;font-weight:600}
    #brand span{line-height:1.2}
    .question{top:220px}.reply{top:677px}
    #q1 b{display:block;font-size:32px;line-height:1.55;font-weight:550;letter-spacing:-.6px;white-space:nowrap}
    #q1 small{margin:8px 0 45px}#q1 strong{font-size:47px}
    small{font-size:24px;display:block;margin-bottom:26px;color:#696a65;letter-spacing:.8px}
    strong{display:block;font-size:43px;font-weight:600;line-height:1.49;letter-spacing:-.9px}
    .reply small{margin-bottom:19px}p{font-size:31px;line-height:1.62;font-weight:400;margin:0;color:#3c3d39}
    #rule{top:625px;width:594px;border-bottom:1px solid #d4d5cf}
  </style><section id="brand">${brand}<span>- 思维导图</span></section>
  <section id="rule"></section>
  <section class="question" id="q1"><b>陪我读《市场营销原理（全球版·第15版）》</b><small>菲利普·科特勒、加里·阿姆斯特朗 著</small><strong>面包店发了 4 元券，<br>订单涨了 50%，<br>怎么反而少赚了 100 元？</strong></section>
  <section class="reply" id="a1"><small>第 2 章　/　营销投资回报率　·　模拟案例</small><p>把两笔账画在一张图上。<br>多卖的 50 盒赚了多少？<br>原本能卖的 100 盒又少赚多少？</p></section>
  <section class="question" id="q2"><small>第 2 章　/　追问</small><strong>如果发券还带来了<br>20 单原价复购，<br>这次活动到底赚没赚？<br>把复购加到原图里。</strong></section>
  <section class="reply" id="a2"><small>openmind　/　模拟案例</small><p>每单赚 10 元，20 单赚 200 元。<br>减去当天少赚的 100 元，<br>这次活动一共多赚 100 元。</p></section></html>`)
  for(const id of ['brand','q1','q2','a1','a2']){
    await p.evaluate(id=>{
      for(const el of document.querySelectorAll('section'))el.hidden=el.id!==id&&!(id==='brand'&&el.id==='rule')
    },id)
    await p.screenshot({path:path.join(dir,id+'.png'),omitBackground:true})
  }
  await p.close()
}

async function encode(frame,clicks,keys,messages){
  const pcm=path.join(dir,'score.pcm')
  fs.writeFileSync(pcm,require('./promo-audio.cjs')(seconds,clicks,keys,messages))
  const name=movieName+'.mp4'
  const movie=path.join(dir,name)
  const audio=['-f','s16le','-ar','48000','-ac','2','-i',pcm]
  if(desktop||refund){
    const target='loudnorm=I=-16:TP=-1.6:LRA=8'
    const measured=spawnSync('ffmpeg',['-hide_banner','-nostats',...audio,'-af',target+':print_format=json','-f','null','-'],{encoding:'utf8'})
    assert.equal(measured.status,0,measured.stderr)
    const stats=JSON.parse(measured.stderr.slice(measured.stderr.lastIndexOf('{'),measured.stderr.lastIndexOf('}')+1))
    audio.push('-af',[target,'measured_I='+stats.input_i,'measured_TP='+stats.input_tp,
      'measured_LRA='+stats.input_lra,'measured_thresh='+stats.input_thresh,
      'offset='+stats.target_offset,'linear=true'].join(':'),'-ar','48000','-t',String(seconds))
  }
  const child=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size','1920x1080','-framerate',String(fps),'-i','pipe:0',
    ...audio,'-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-c:v','libx264','-preset','fast','-crf','15','-c:a','aac','-b:a','160k','-movflags','+faststart',movie],{stdio:['pipe','ignore','inherit']})
  const done=once(child,'close')
  try{
    for(let i=0;i<seconds*fps;i++){
      const pixels=frame(i/fps).data()
      if(!child.stdin.write(pixels))await once(child.stdin,'drain')
      if(i%(fps*5)===0)console.log(i/fps+' s')
    }
    child.stdin.end()
    assert.equal((await done)[0],0)
  }finally{if(child.exitCode===null)child.kill()}
  const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,avg_frame_rate,nb_frames','-of','json',movie]))
  assert.deepEqual(meta.streams[0],{width:1920,height:1080,avg_frame_rate:'60/1',nb_frames:String(fps*seconds)})
  fs.renameSync(movie,path.join(output,name))
}
function preview(){
  const folder=fs.mkdtempSync(path.join(dir,'preview-'))
  try{
    execFileSync('ffmpeg',['-loglevel','error','-i',path.join(output,movieName+'.mp4'),'-vf',
      (desktop||refund?'':'setpts=0.66*PTS,')+'fps=10,scale=960:-2:flags=lanczos','%04d.png'],{cwd:folder})
    execFileSync('img2webp',['-loop','0','-lossy','-m','3','-q','84','-d','100',...fs.readdirSync(folder).sort(),'-o',path.join(output,movieName+'.webp')],{cwd:folder,stdio:'ignore'})
  }finally{fs.rmSync(folder,{recursive:true,force:true})}
}
async function main(){
  if(process.argv.includes('--preview'))return preview()
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--force-device-scale-factor='+(editor?2:3)]})
  try{
    if(refund){
      const film=require('./refund-motion.cjs')
      if(!process.argv.includes('--reuse'))await film.capture(browser,dir,desktop)
      await film.captions(browser,dir)
    }else if(editor){
      if(!process.argv.includes('--reuse'))await require('./editor-motion.cjs').capture(browser,dir)
    }else if(!process.argv.includes('--reuse')){
      const client=session()
      try{await capture(browser,client)}finally{client.stop()}
    }
    if(!editor&&!refund)await credits(browser)
  }finally{await browser.close()}
  const {frame,clicks,keys,messages}=await stage(dir,desktop)
  if(process.argv.includes('--render')){
    await encode(frame,clicks,keys,messages)
    if(!editor&&!process.argv.includes('--mp4-only'))preview()
  }else{
    const checks=editor?[0,1.5,3,5,7,8,9,11,13,15,17,19,21,22,23,25,26.8]:[0,2.5,3.5,4.5,6,6.5,7,8,9,9.4,9.8,10.5,11.8,13.6,14.5,15.9,17.5,18.3,19.8,21,22.5,23.5,24.9,25.8,26.6,27.6,28.6,29.7]
    if(!editor)checks.push(8.63,9.56,10.28,12.36,12.8,16.31,16.8,17.2,18.1,19.2,20.5,21.78,22.26,23.1)
    if(desktop)checks.push(2.38,2.77,3.8,4.63,5,5.25,5.45,5.74,6.25,6.83,7.17,7.8)
    for(const t of refund?[0,2.6,4.7,5.98,6.57,7.25,8.45,9.7,10.6,11.7,12.28,13.4,14.7,15.81,17.3,18.41,19.8,20.7,21.8,22.9,23.8,24.6,25.8,26.84,27.7,29.7]:checks){
      fs.writeFileSync(path.join(dir,'frame-'+t+'.png'),frame(t).toBuffer('image/png'))
    }
  }
}
main().catch(e=>{console.error(e.message.replace(/http:\/\/127\.0\.0\.1[^\s]*/g,'[本机面板]'));process.exitCode=1})
