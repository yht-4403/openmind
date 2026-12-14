// 使用实际编辑器和独立离线会话。按时间定位画面，不读取用户草稿。
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const dir=path.resolve('test-results/motion')
fs.mkdirSync(dir,{recursive:true})
const source=`# 旅行摄影
## 出发前
- 选好拍摄地点
- 查日落时间
- 备份存储卡
## 现场拍摄
- 全景交代环境
- 中景记录人物动作
- 特写保留细节
## 整理照片
- 备份原片
- 按地点归档
- 挑选组图`
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1200,height:700},reducedMotion:'reduce'})
 p.on('pageerror',e=>{throw e})
 await p.goto(pathToFileURL(path.resolve('dist/open-mubu.html')).href)
 await p.evaluate(async s=>{
   await document.fonts.ready
   if(!$('rail').hidden)$('hideRail').click()
   create(s,'outline','numbered')
   document.head.insertAdjacentHTML('beforeend',`<style>
   :root{--side:268px;--top:62px}
   body{padding-top:var(--top);padding-left:var(--side)}
   #tour,#story,#pointer{position:fixed;z-index:99;pointer-events:none}
   #tour{inset:0 0 auto;height:var(--top);display:flex;align-items:center;background:white;border-bottom:1px solid #e5e5e5}
   #brand{width:var(--side);font-size:20px;padding-left:28px;letter-spacing:.015em;font-weight:700;display:flex;align-items:center;gap:11px}
   #brand svg{width:30px;height:30px}
   #tour div{height:100%;position:relative;flex:1;display:flex;justify-content:center;align-items:center;font-size:17px;color:#84858b;font-weight:550}
   #tour i{position:absolute;bottom:0;left:0;width:100%;height:3px;transform-origin:left;background:#5755d4}
   #story{inset:var(--top) auto 0 0;width:var(--side);padding:0 24px 22px 28px;display:flex;flex-direction:column;justify-content:center;background:#fafafa;border-right:1px solid #e4e4e4}
   #story strong{font-size:48px;line-height:1;color:#5856cf;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
   #story b{font-size:25px;letter-spacing:.01em;margin:18px 0 10px}
   #story p{font-size:16px;line-height:1.8;color:#66666d;text-wrap:pretty}
   #pointer{left:0;top:0;filter:drop-shadow(0 2px 2px #0003)}
   #ring{position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;border:3px solid #665bf0}
   #note{padding-top:36px}
   #dock{right:16px}
   @media(max-width:990px){:root{--side:0px;--top:52px}#story,#brand{display:none}#tour div{font-size:14px}}
   </style>`)
   document.body.insertAdjacentHTML('beforeend',`
   <div id="tour"><span id="brand"><svg viewBox="0 0 32 32" fill="none" stroke="#5856d9" stroke-width="3" stroke-linejoin="round"><path d="M5 16h10V6h12M15 16h12M15 16v10h12"/><g fill="#5856d9" stroke="none"><rect x="0" y="11" width="10" height="10" rx="3"/><rect x="22" y="2" width="10" height="8" rx="2"/><rect x="22" y="12" width="10" height="8" rx="2"/><rect x="22" y="22" width="10" height="8" rx="2"/></g></svg>Open Mubu</span>
   <div>编辑大纲<i></i></div><div>生成导图<i></i></div><div>引导阅读<i></i></div></div>
   <aside id="story"><strong></strong><b></b><p></p></aside>
   <div id="pointer"><div id="ring"></div><svg width="26" height="31" viewBox="0 0 26 31"><path d="M2 2L23 17L14 18L19 27L14 29L9 20L2 26Z" fill="#202128" stroke="white" stroke-width="2" stroke-linejoin="round"/></svg></div>`)
   const clamp=t=>Math.max(0,Math.min(1,t))
   const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
   const at=el=>{const r=el.getBoundingClientRect();return [r.x+r.width*.53,r.y+r.height*.52]}
   let state=''
   window.setMotionFrame=(scene,ms,duration)=>{
     const t=ms/duration
     const titles=['整理拍摄计划','一键切换视图','逐个阅读分支']
     const captions=['用缩进区分拍摄阶段和每个阶段要做的事。','同一份大纲向右展开，一级分支自动编号。','按上下键切换分支，其他内容随之淡化。']
     const next=['outline','numbered','guided'][scene]
     if(state!==next){
       if(!scene)switchTo('outline')
       else{if(view!=='map')switchTo('map');setReading(next);if(innerWidth<600)fit()}
       state=next
       $('story').querySelector('strong').textContent='0'+(scene+1)
       $('story').querySelector('b').textContent=titles[scene]
       $('story').querySelector('p').textContent=captions[scene]
     }
     document.querySelectorAll('#tour div').forEach((el,i)=>{
       el.style.color=scene===i?'#514fc4':'#85858c'
       el.firstElementChild.style.transform='scaleX('+clamp(scene-i+t)+')'
     })
     let x=innerWidth*.64,y=innerHeight*.64,ring=0
     if(!scene){
       const lines=[...document.querySelectorAll('#rows .row')]
       lines.forEach((el,i)=>{
         const v=ease((t-i*.026)/.115)
         el.style.opacity=.28+.72*v;el.style.transform='translateY('+(1-v)*9+'px)'
       })
       const end=at($('toggle')),u=ease((t-.52)/.39)
       x+=(end[0]-x)*u;y+=(end[1]-y)*u
       ring=clamp((t-.91)/.09)
     }else{
       const end=at($('reading')),start=at($('toggle'))
       const u=ease((t-.44)/.45)
       x=start[0]+(end[0]-start[0])*u;y=start[1]+(end[1]-start[1])*u
       if(scene===1)ring=clamp((t-.90)/.1)
       if(scene===2){
         const target=at($('readNext')),a=ease((t-.055)/.25)
         x=end[0]+(target[0]-end[0])*a;y=end[1]+(target[1]-end[1])*a
         step=t<.34?0:t<.67?1:2
         paintGuide()
         ring=clamp((t-(t<.5?.30:.63))/.08)
       }
       const items=[...engine.nodes.querySelectorAll('me-main>me-wrapper')]
       const paths=engine.nodes.querySelectorAll('svg.lines path')
       items.forEach((el,i)=>{
         let v=ease((t-.03-i*.065)/.17)
         if(scene===2){
           const a=ease(t/.055),b=ease((t-.34)/.06),c=ease((t-.67)/.06)
           v=1-.74*a+.74*[a-b,b-c,c][i]
         }
         el.style.opacity=v;paths[i].style.opacity=v
         el.style.transform='translateX('+(scene===1?(v-1)*14:0)+'px)'
       })
     }
     $('pointer').style.transform='translate('+x+'px,'+y+'px)'
     $('ring').style.opacity=Math.sin(Math.PI*ring)
     $('ring').style.transform='scale('+(.35+ring*.9)+')'
   }
 },source)
 const frame=(scene,t)=>p.evaluate(([i,t])=>window.setMotionFrame(i,t,1),[scene,t])
 if(!process.argv.includes('--render')){
   for(const width of [1440,768,390,1200]){
     await p.setViewportSize({width,height:width===390?844:width===1200?700:820})
     await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
     for(let i=0;i<3;i++){
       await frame(i,.52)
       if(await p.evaluate(()=>document.body.scrollWidth>innerWidth))throw Error('横向溢出 '+width)
       await p.screenshot({path:path.join(dir,width+'-'+i+'.png')})
     }
   }
   return
 }
 for(let i=0;i<720;i++){
   const file=path.join(dir,'f'+String(i).padStart(4,'0')+'.png')
   if(fs.existsSync(file))continue
   await frame(Math.floor(i/240),(i%240)/240)
   await p.screenshot({path:file})
 }
 }finally{await browser.close()}
 const list=['-loop','0','-min_size','-kmin','15','-kmax','50','-lossless','-m','3']
 for(let i=0;i<720;i++)list.push('-d',String(Math.round((i+1)*1000/60)-Math.round(i*1000/60)),'f'+String(i).padStart(4,'0')+'.png')
 execFileSync('img2webp',[...list,'-o','open-mubu.webp'],{cwd:dir})
 execFileSync('ffmpeg',['-v','error','-y','-framerate','60','-i','f%04d.png','-c:v','libx264','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart','open-mubu.mp4'],{cwd:dir})
}
run().catch(e=>{console.error(e);process.exitCode=1})
