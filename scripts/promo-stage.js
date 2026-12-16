'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {gsap}=require('gsap')
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas')

// 同一条时间线决定鼠标落点、界面响应和点击音。所有交互都在实拍面板的坐标系里。
module.exports=async function stage(dir,desktop){
  const target=JSON.parse(fs.readFileSync(path.join(dir,'targets.json')))
  if(!target.html||!target.afterZoom||!target.views?.decision)throw Error('需要重新采集聚焦分支的镜头，请去掉 --reuse 后再运行。')
  const clicks=[],keys=[],cut=[[0,'map']]
  const images={}
  const chat=require('./promo-chat.cjs')
  const host=desktop?await chat.prepare(desktop,dir):null
  const screen=createCanvas(1920,1080),c=screen.getContext('2d')
  const paper='#f3f3f0'
  const full={x:1325,y:540,s:1.28}
  const cam={...full},pointer={x:553,y:515,opacity:0}
  const tl=gsap.timeline({paused:true,defaults:{ease:'power2.inOut'}})
  const camera=(t,duration,x=full.x,y=full.y,s=full.s)=>tl.to(cam,{duration,x,y,s},t)
  const move=(t,duration,xy)=>tl.to(pointer,{duration,x:xy[0],y:xy[1],ease:'power1.inOut'},t)
  function tap(at,duration,next){
    const prev=cut.at(-1)[1]
    move(at-duration-.14,duration,target[prev])
    clicks.push(at)
    cut.push([at,next])
  }
  const show=(t,opacity)=>tl.to(pointer,{opacity,duration:.24,ease:'sine.inOut'},t)

  if(host){
    pointer.x=-188;pointer.y=400
    const {x,y,s}=chat.splitView
    camera(5.1,.5,x,y,s)
    show(5.7,1)
    camera(6.33,.8,960,567,2.46)
    tap(7.2,1.33,'pic')
    camera(7.2,.38,960,540,2.1)
    // 放大后沿画面下沿移向关闭键，手势结束时关闭键已经在镜头内。
    move(7.23,.61,[526,604])
    camera(7.85,.76,960,540,1.29)
    tap(8.73,.76,'back')
    camera(8.75,.76,960,503,2.2)
    tap(9.62,.73,'html')
  }else{
    show(2.08,1)
    camera(2.81,.94,960,567,2.22)
    tap(3.96,1.46,'pic')
    camera(3.96,.4,960,540,2.1)
    move(4.12,.57,[480,604])
    camera(5.11,.82,960,540,1.29)
    tap(6.12,.87,'back')
    camera(6.13,.68)
    move(6.34,.94,[541,375])
    camera(8.8,.68,960,503,2.2)
    tap(9.62,1.12,'html')
  }
  camera(9.62,.46,960,540,2.84)
  move(9.63,.48,[460,416])
  move(10.11,.78,[551,447])
  move(10.89,.7,[548,493])
  tap(12.48,.75,'before')

  // 追问后补充复购，按真实的底栏入口逐步讲到两笔账，最后返回全图。
  camera(12.5,.82)
  move(12.65,1.06,target.wheel)
  cut.push([13.85,'room'],[14.72,'added'])
  camera(15.54,.6,1038,66,2.38)
  tap(16.47,1.06,'price')
  camera(16.39,.49,960,540,1.32)
  camera(17.43,.99,960,423,1.61)
  tap(17.65,.38,'accounts')
  tap(18.73,.22,'today')
  tap(19.97,.22,'focus')
  tap(21.24,.22,'decision')
  tap(22.14,.41,'after')
  camera(22.16,.73,960,627,1.55)
  tap(23.08,.78,'edit')
  camera(23.1,.77,1325,270,2.68)
  move(23.09,.76,target.edit)
  clicks.push(24.08)
  cut.push([24.19,'selection'])
  for(const [i,t] of [24.47,24.76,25.03,25.33].entries()){
    cut.push([t,'word'+i])
    keys.push(t)
  }
  move(24.24,.34,[268,506])
  cut.push([25.45,'save'])
  camera(25.58,.76,960,627,1.55)
  tap(26.6,.85,'result')
  camera(26.69,.72,960,552,1.89)
  move(26.73,.98,[target.result[0]+35,target.result[1]+32])
  show(27.95,0)
  camera(27.95,1.1,960,514,2.05)
  // 导出前逐帧检查可见指针，镜头平移、缩放也不能把点击移出屏幕。
  for(let i=0;i<Math.ceil(tl.duration()*60);i++){
    tl.time(i/60)
    const x=cam.x+(pointer.x-397.5)*cam.s,y=cam.y+(pointer.y-384)*cam.s
    if(pointer.opacity&&(x<6||x>1872||y<6||y>1026))throw Error('鼠标超出画面，帧 '+i+'，位置 '+[x,y])
  }
  tl.time(0)
  for(const [,name] of cut){
    const img=await loadImage(path.join(dir,name+'.png'))
    if(img.width!==795*3||img.height!==768*3)throw Error('录制尺寸不符 '+name)
    images[name]=img
  }
  for(const name of ['brand','q1','q2','a1','a2'])images[name]=await loadImage(path.join(dir,name+'.png'))
  const shadow=createCanvas(1275,1248),sh=shadow.getContext('2d')
  sh.shadowColor='#13160922';sh.shadowOffsetY=17;sh.shadowBlur=48;sh.fillStyle='white'
  sh.beginPath();sh.roundRect(240,240,795,768,14);sh.fill()

  function panel(t){
    const i=cut.findLastIndex(([start])=>t>=start)
    const [start,name]=cut[i],dt=t-start
    c.drawImage(images[name],0,0,795,768)
    // 把实测的浏览器平移和缩放同步到鼠标点击，固定工具栏不随导图滑动。
    const wheel=name==='room',duration=wheel ? .45 : .34
    if(dt>=duration||(!wheel&&(!target.views[name]||name==='added')))return
    const prev=cut[i-1][1]
    const from=wheel?target.beforeZoom:target.views[prev]
    const to=wheel?target.afterZoom:target.views[name]
    const q=smooth(dt/duration)
    c.save()
    c.beginPath();c.rect(0,48,795,650);c.clip()
    c.fillStyle='#fff';c.fillRect(0,48,795,650)
    function layer(key,base){
      const scale=(from.s+(to.s-from.s)*q)/base.s
      c.save()
      c.translate(from.x+(to.x-from.x)*q-base.x*scale,from.y+(to.y-from.y)*q-base.y*scale)
      c.scale(scale,scale)
      c.drawImage(images[key],0,144,2385,1950,0,48,795,650)
      c.restore()
    }
    if(!wheel){
      layer(prev,from)
      c.globalAlpha=smooth(dt/.17)
    }
    layer(name,to)
    c.restore()
  }
  function frame(t){
    tl.time(t)
    c.fillStyle=paper
    c.fillRect(0,0,1920,1080)
    c.imageSmoothingEnabled=true
    c.imageSmoothingQuality='high'
    const chatting=host&&t>=chat.start&&t<chat.exit
    if(chatting&&t>=chat.start+.38){
      host(c,t,cam,images.map)
      if(t<chat.settled)return screen
      drawPointer(c,t,pointer,cam.x+(pointer.x-397.5)*cam.s,cam.y+(pointer.y-384)*cam.s,cam.s,clicks)
      return screen
    }
    if((t<5||t>=12.48||!host)&&t<19&&cam.x>1090){
      const alpha=1-smooth((1325-cam.x)/235)
      function caption(name,a=1,dy=0){
        if(a*alpha<=0)return
        c.globalAlpha=a*alpha
        c.drawImage(images[name],0,dy,760,1080)
        c.globalAlpha=1
      }
      caption('brand')
      if(t<12.48){
        caption('q1')
        caption('a1')
      }else{
        const q=smooth((t-12.72)/.52)
        caption('q2',q,16*(1-q))
        const a=smooth((t-14.19)/.39)
        caption('a2',a,14*(1-a))
      }
    }
    c.save()
    c.translate(cam.x-397.5*cam.s,cam.y-384*cam.s)
    c.scale(cam.s,cam.s)
    c.drawImage(shadow,-240,-240)
    c.beginPath();c.roundRect(0,0,795,768,14)
    c.strokeStyle='#0000001b';c.lineWidth=1.6;c.stroke()
    c.clip()
    panel(t)
    c.restore()
    if(chatting)host(c,t,cam,images.map)
    const px=cam.x+(pointer.x-397.5)*cam.s,py=cam.y+(pointer.y-384)*cam.s
    drawPointer(c,t,pointer,px,py,cam.s,clicks)
    return screen
  }
  return {frame,clicks,keys,messages:host?chat.messages:[]}
}

const arrow=new Path2D('M0 0L2 31L9.1 24.4L14.1 35.2Q15 37 17 36L20.4 34.5Q22 33.7 21.1 32L16 21.2L26.6 20.6Z')
const clamp=n=>Math.max(0,Math.min(1,n))
const smooth=x=>{const a=clamp(x);return a*a*(3-2*a)}

function drawPointer(c,t,pointer,px,py,scale,clicks){
  if(pointer.opacity){
    c.save();c.translate(px,py)
    const since=t-clicks.findLast(start=>start<=t)
    if(since>=0&&since<.4){
      const phase=since/.4
      c.beginPath();c.arc(0,0,9+34*(1-(1-phase)**2),0,Math.PI*2)
      c.globalAlpha=.45*(1-phase)
      c.strokeStyle='white';c.lineWidth=5;c.stroke()
      c.strokeStyle='#181918';c.lineWidth=2.5;c.stroke()
    }
    const distance=Math.min(...clicks.map(k=>Math.abs(t-k)))
    const size=(.94+scale*.08)*(1-.16*(1-smooth(distance/.13)))
    c.scale(size,size);c.rotate(-.105)
    c.globalAlpha=pointer.opacity
    c.lineJoin='round';c.lineWidth=4
    c.shadowColor='#00000042';c.shadowBlur=6;c.shadowOffsetY=3
    c.strokeStyle='white';c.stroke(arrow)
    c.shadowColor='transparent';c.fillStyle='#171817';c.fill(arrow);c.restore()
  }
}
module.exports.drawPointer=drawPointer
