// 用独立的临时会话操作真实界面。生成的成片只上传到 Release，不进 Git。
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {execFileSync,spawn}=require('node:child_process')
const {once}=require('node:events')
const {session,cli}=require('../tests/panel-fixture.cjs')
const dir=path.resolve('test-results/promo')
const render=process.argv.includes('--render')
fs.mkdirSync(dir,{recursive:true})
async function capture(browser,client){
  const shots={},targets={},issues=[]
  const page=await browser.newPage({viewport:{width:580,height:650},deviceScaleFactor:2,reducedMotion:'reduce'})
  page.on('pageerror',e=>issues.push(e.message))
  await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')||r.request().url().startsWith('file:')?r.continue():r.abort())
  page.setDefaultTimeout(4500)
  async function shot(id,selector){
    await page.mouse.move(3,3)
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(310)
    if(selector){
      const b=await (typeof selector==='string'?page.locator(selector):selector).boundingBox()
      assert(b&&b.width,id)
      targets[id]=[b.x+b.width*.6,b.y+b.height*.52]
    }
    const img=await page.screenshot({caret:'hide',animations:'disabled',path:path.join(dir,id+'.png')})
    shots[id]='data:image/png;base64,'+img.toString('base64')
  }
  const run=(...args)=>JSON.parse(execFileSync(process.execPath,[cli,...args,'--session',client.sessionId],{encoding:'utf8',stdio:'pipe'}))
  const coffee=run('coffee')
  await page.goto(coffee.url)
  await page.waitForFunction(()=>document.querySelector('[data-picture=j2] img')?.naturalWidth>0)
  await shot('coffee','[data-picture=j2]')
  await page.click('[data-picture=j2]')
  await page.waitForSelector('#fullPicture')
  await shot('price')
  await page.mouse.click(10,10)
  await shot('quiz','[data-card=j5]')
  await page.click('[data-card=j5]')
  const frame=page.frameLocator('#cardBody iframe')
  const answer=frame.locator('summary').first()
  await answer.waitFor()
  await shot('card',answer)
  await answer.click({delay:65})
  await frame.locator('details[open] p').waitFor()
  await shot('answer')
  await page.mouse.click(5,5)
  await page.locator('iframe').waitFor({state:'detached'})
  const second=client.update({mapId:'coffee',baseVersion:coffee.version,ops:[
    {op:'add',parentId:'j5',id:'rush',topic:'只剩 6 分钟，加钱也不能插队。'}]})
  assert.equal(second.url,coffee.url)
  await page.waitForSelector('#scene[data-version="2"]')
  await shot('added')
  run('focus','j5','coffee')
  await page.waitForSelector('#scene[data-focus="j5"]')
  await shot('focus')
  const gallery=run('gallery')
  await page.goto(gallery.url)
  for(const type of ['flow','sequence','swimlane','network','timeline','architecture']){
    if(type!=='flow')await page.selectOption('#gallery','refund-'+type)
    await page.waitForSelector('#scene[data-template='+type+']')
    await page.click('#fit')
    await shot(type,'#download')
  }
  await page.click('#download')
  await shot('download','[data-file=drawio]')
  const file=page.waitForEvent('download')
  await page.click('[data-file=drawio]')
  assert((await file).suggestedFilename().endsWith('.drawio'))
  await page.close()
  assert.deepEqual(issues,[])
  return {shots,targets}
}
async function main(){
  if(process.argv.includes('--preview'))return preview()
  const client=session(),browser=await chromium.launch({channel:'chrome',headless:true,args:['--force-device-scale-factor=2']})
  let encoder
  try{
    const data=await capture(browser,client)
    if(process.argv.includes('--capture'))return
    const p=await browser.newPage({offline:true,viewport:{width:1440,height:810},deviceScaleFactor:render?4/3:1})
    await p.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><body></body></html>')
    await p.addScriptTag({path:require.resolve('gsap/dist/gsap.min.js')})
    await p.addScriptTag({path:require.resolve('./promo-stage.js')})
    await p.evaluate(data=>window.buildStage(data),data)
    const frame=t=>p.evaluate(t=>window.frame(t),t)
    if(!render){
      for(const t of [0,1.5,3.6,5.8,8.2,10.8,11.8,13.5,15.6,17.8,19.4,21.4,23,24.6,26,28.9]){
        await frame(t)
        await p.screenshot({path:path.join(dir,'stage-'+t+'.png')})
      }
      return
    }
    const audio=require('./promo-audio.cjs')()
    fs.writeFileSync(path.join(dir,'music.pcm'),audio)
    encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0',
      '-f','s16le','-ar','48000','-ac','2','-i','music.pcm','-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-crf','16','-c:a','aac','-b:a','160k',
      '-movflags','+faststart','open-mubu.mp4'],{cwd:dir,stdio:['pipe','ignore','inherit']})
    const done=once(encoder,'exit')
    for(let i=0;i<900;i++){
      await frame(i/30)
      const data=await p.screenshot({type:'jpeg',quality:97})
      if(i===0){
        const frameInfo=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_entries','stream=width,height','-i','pipe:0'],{input:data}))
        assert.deepEqual(frameInfo.streams[0],{width:1920,height:1080})
      }
      if(!encoder.stdin.write(data))await once(encoder.stdin,'drain')
      if(i%150===0)console.log('已渲染 '+i/30+' 秒')
    }
    encoder.stdin.end()
    assert.equal((await done)[0],0)
    encoder=null
    preview()
  }finally{encoder?.kill();client.stop();await browser.close()}
}
function preview(){
  // 从视频截取主要操作，生成首页的静音预览。
  for(const name of fs.readdirSync(dir))if(/^demo-\d{3}\.png$/.test(name))fs.unlinkSync(path.join(dir,name))
  execFileSync('ffmpeg',['-loglevel','error','-y','-i','open-mubu.mp4','-vf',
    "select='between(t,1,3.1)+between(t,5.25,7.45)+between(t,9.65,12.85)+between(t,14.6,18.25)+between(t,19.3,22.15)+between(t,24.8,26.2)',setpts=N/30/TB,fps=10,scale=960:-2:flags=lanczos",
    'demo-%03d.png'],{cwd:dir})
  const frames=fs.readdirSync(dir).filter(s=>/^demo-\d{3}\.png$/.test(s)).sort()
  execFileSync('img2webp',['-loop','0','-lossy','-m','4','-q','81','-d','100',...frames,'-o','open-mubu.webp'],{cwd:dir})
}
main().catch(e=>{console.error(e);process.exitCode=1})
