'use strict'
// 窗口和输入框采自授权截图。对话按模拟案例编排，使用当前产品名。
// 只取用下方列出的区域，原始标题、地址、输入草稿和原图里的旧案例均不绘制。
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const path=require('node:path')
const mix=(a,b,p)=>a+(b-a)*p
function progress(t,start,duration){
  const q=Math.min(1,Math.max(0,(t-start)/duration))
  return q*q*(3-2*q)
}
const splitView={x:1410.3,y:599.28,s:1.14}
const start=2.1,open=4.75,settled=5.7,exit=7.16
const messages=[2.43,3.03,4,open]
const font='"PingFang SC","Helvetica Neue",sans-serif'

async function prepare(file,dir,story={}){
  const src=await loadImage(file)
  if(src.width!==3024||src.height!==1898)throw Error('需要原始 3024 × 1898 的分屏截图。')
  const inline=await loadImage(path.join(dir,'inline.png'))
  if(inline.width!==2190||inline.height!==1260)throw Error('聊天内导图尺寸发生变化。')
  // 所有面板都按截图的物理像素制作，窗口分开时保持边角和字号等比缩放。
  const surface=(w,h,paint)=>{
    const sheet=createCanvas(w,h)
    const p=sheet.getContext('2d')
    p.imageSmoothingQuality='high'
    const copy=(x,y,w,h,dx=0,dy=0)=>p.drawImage(src,x,y,w,h,dx,dy,w,h)
    const text=(value,x,y,size=30,weight=400,ink='#181a1c')=>{
      p.fillStyle=ink;p.font=weight+' '+size+'px '+font
      p.fillText(value,x,y)
      return p.measureText(value).width
    }
    paint(p,copy,text)
    return sheet
  }
  const header=surface(1580,101,(p,copy,text)=>{
    copy(0,0,458,101)
    copy(800,0,285,101,458)
    copy(743,0,837,101,743)
    const end=470+text(story.title||'面包店发券划算吗？',470,62,28,600)
    if(end>740)throw Error('对话标题超出顶栏')
  })
  const input=surface(1580,259,(p,copy,text)=>{
    copy(0,1639,1580,33)
    copy(70,1639,10,15,54);copy(1500,1639,10,15,1516)
    copy(0,1672,54,66,0,33)
    copy(1511,1672,69,66,1511,33)
    copy(0,1738,1580,160,0,99)
    text('询问后续问题',62,75,30,400,'#b9babb')
  })
  const browser=surface(1590,208,(p,copy,text)=>{
    copy(1580,0,79,101)
    copy(1990,0,235,101,410)
    copy(2772,0,252,101,1338)
    p.fillStyle='#f2f2f2';p.fillRect(79,19,331,62)
    text(story.tab||'面包店发券 · openmind',82,61,27,500)
    copy(1580,101,389,107,0,101)
    for(let x=389;x<1221;x+=16)copy(1952,101,16,107,x,101)
    copy(2655,101,369,107,1221,101)
    text('127.0.0.1',401,165,29,400)
  })
  const message=line=>surface(1580,104,(p,copy,text)=>{
    p.font='600 30px '+font
    const w=Math.ceil(p.measureText(line).width)+76
    const left=1521-w
    // 沿用原消息两端的圆角及内部底色。
    copy(710,180,49,96,left,4)
    copy(1472,180,50,96,1472,4)
    p.drawImage(src,800,183,12,11,left+49,5,w-98,94)
    p.drawImage(src,800,183,12,11,left+26,16,w-52,70)
    text(line,left+37,65,30,600,'#452410')
  })
  const question=message(story.ask||'发了 4 元券，多卖了 50 盒，怎么反而少赚 100 元？')
  const followup=message(story.draw||'用 openmind 画成思维导图，右侧也打开一份。')
  const answer=surface(1580,160,(p,copy,text)=>{
    const x=58+text(story.first||'多卖的 50 盒，赚了 ',58,50,33)
    text(story.result||'300 元。',x,50,33,600)
    const y=58+text(story.second||'原本能卖掉的 100 盒，却少赚了 ',58,114,33)
    text(story.end||'400 元。',y,114,33,600)
  })
  const embed=surface(1580,1080,(p,copy,text)=>{
    text('案例演示',58,52,30,500,'#86888a')
    copy(0,447,1574,106,0,88)
    p.fillStyle='#fff';p.fillRect(140,113,324,61)
    text('隐藏 显示交互思维导图',147,158,29,500,'#909193')
    p.drawImage(inline,59,194,1460,840)
    p.strokeStyle='#e3e3e3';p.lineWidth=2;p.beginPath()
    p.moveTo(58,193);p.lineTo(58,1028);p.quadraticCurveTo(58,1051,81,1051)
    p.lineTo(1497,1051);p.quadraticCurveTo(1520,1051,1520,1028);p.lineTo(1520,193);p.stroke()
  })

  function conversation(c,t,footer){
    const scroll=progress(t,open,.66)
    c.save()
    c.beginPath();c.rect(0,101,1580,footer-101);c.clip()
    // 先后出现的消息沿自己的对齐边落位，回复进入历史区时整体上滚。
    function bubble(img,y,at){
      const p=progress(t,at,.32)
      if(!p)return
      c.save()
      c.globalAlpha*=Math.min(1,p*1.65)
      c.translate(1521,y+32*(1-p))
      const s=1-.065*(1-p)+.025*Math.sin(Math.PI*p)
      c.scale(s,s)
      c.drawImage(img,-1521,0)
      c.restore()
    }
    const offset=scroll*399
    bubble(question,158-offset,messages[0])
    // 原生助手回复是文本流，两句依次显示，保持已排好的行宽。
    for(let line=0;line<2;line++){
      const p=progress(t,messages[1]+.27*line,.31)
      if(!p)continue
      c.save()
      c.globalAlpha*=Math.min(1,p*1.9)
      c.drawImage(answer,0,65*line,1580,65,0,306+65*line-offset+14*(1-p),1580,65)
      c.restore()
    }
    bubble(followup,576-offset,messages[2])
    const appear=progress(t,open+.1,.58)
    if(appear){
      c.save()
      c.globalAlpha*=appear
      c.drawImage(embed,0,359+(1-scroll)*399+(1-appear)*75)
      c.restore()
    }
    c.restore()
    c.drawImage(header,0,0)
    c.drawImage(input,0,footer)
  }

  return (c,t,cam,map)=>{
    const easing=progress(t,open,settled-open)
    const arrival=progress(t,start,.38)
    const lock=t>=settled
    const s=lock?cam.s/2:mix(.96,splitView.s/2,easing)
    const w=lock?3170:mix(1580*.96,3170*splitView.s/2,easing)/s
    const h=lock?1744:mix(968,1744*splitView.s/2,easing)/s
    const x=lock?cam.x-2375*s:(1920-w*s)/2
    const y=lock?cam.y-976*s:(1080-h*s)/2
    if(t<=6.33&&(x<0||y<0||x+w*s>1920||y+h*s>1080))throw Error('聊天界面超出画面')
    c.save()
    c.globalAlpha=Math.min(1,arrival*2.5)
    c.fillStyle='#f3f3f0';c.fillRect(0,0,1920,1080)
    c.globalAlpha=arrival
    c.translate(x,y+(1-arrival)*26)
    c.scale(s,s)
    c.shadowOffsetY=13;c.shadowColor='#14141420';c.shadowBlur=36
    c.fillStyle='#fff';c.beginPath();c.roundRect(1,1,w-2,h-2,33);c.fill()
    c.shadowColor='transparent';c.clip()
    conversation(c,t,h-259)
    if(w>1580){
      // 水平推出整块面板，内容从第一次出现到后面的近景始终是同一张实拍。
      const shift=(w-1580)/1590
      c.save()
      c.beginPath();c.rect(1580,0,1590,1744);c.clip()
      c.translate(1580+(1-shift)*(-590),0)
      c.drawImage(browser,0,0)
      c.drawImage(map,0,208,1590,1536)
      c.restore()
      c.fillStyle='#e6e6e6';c.fillRect(1578,0,2,h)
    }
    c.restore()
  }
}
module.exports={prepare,splitView,start,settled,exit,messages}
