// 浏览器内离线合成。坐标为 1440 × 810，操作位置由实拍按钮的边界提供。
window.buildStage=async function({shots,targets}){
  const style=document.createElement('style')
  style.textContent=[
    '*{box-sizing:border-box}body{margin:0;overflow:hidden;background:#f7f7fd;color:#1b1c37;font:600 30px -apple-system,"PingFang SC",sans-serif}',
    'div,img,svg{position:absolute} div{white-space:pre} .scene{inset:0;overflow:hidden;background:radial-gradient(ellipse at 83% 104%,#dcdbff,transparent 60%),#f7f7fd}',
    '.dark{background:radial-gradient(ellipse at 100% 2%,#373375,transparent 64%),#19182f;color:white}',
    '.mark{left:66px;top:48px;font:700 32px/46px Arial;letter-spacing:-1px;padding-left:60px}',
    '.mark svg{left:0;top:0}.tag{font-size:23px;color:#574bd2}.dark .tag{color:#a7f1de}',
    '.head{font-size:60px;letter-spacing:-2px;line-height:1.21;font-weight:750}.body{font-weight:450;font-size:28px;line-height:1.6;color:#555574}.dark .body{color:#d4d1f4}',
    '.screen{border-radius:19px;overflow:hidden;background:white;box-shadow:0 22px 60px #22215326,0 0 0 1px #1d176b1a}.screen img{width:100%;height:100%;inset:0}',
    '.quote{font-size:33px;line-height:1.45;font-weight:550;padding:20px 26px;background:#e5e2ff;color:#25224c;border-radius:24px 24px 24px 5px}',
    '.point{width:40px;height:40px;border-radius:50%;border:3px solid #6350ff}.mouse{filter:drop-shadow(1px 2px 2px #0004)}',
    '.foot{font:600 23px Arial;letter-spacing:1px;color:#68698a}.dark .foot{color:#beb9ec}'
  ].join('')
  document.head.append(style)
  const tl=gsap.timeline({paused:true}),decodes=[]
  function el(parent,cls,left,top,label=''){
    const v=document.createElement('div')
    v.className=cls
    Object.assign(v.style,{left:left+'px',top:top+'px'})
    v.textContent=label
    parent.append(v)
    return v
  }
  const enter=(node,start,dx=0,dy=22,duration=.45)=>tl.from(node,{x:dx,y:dy,opacity:0,duration,ease:'power3.out'},start)
  function scene(t,dark=false){
    const s=el(document.body,'scene'+(dark?' dark':''),0,0)
    if(t)tl.from(s,{opacity:0,duration:.18,ease:'power1.out'},t)
    const brand=el(s,'mark',66,48,'枝图   /   Open Mubu')
    brand.insertAdjacentHTML('afterbegin','<svg width="46" height="46" viewBox="0 0 74 74"><rect width="74" height="74" rx="20" fill="#6258df"/><path d="M22 37h31M36 37V19h16M36 37v18h16" stroke="white" fill="none" stroke-width="4.3"/><rect x="11" y="29" width="17" height="16" rx="5" fill="white"/><rect x="46" y="13" width="17" height="12" rx="4" fill="#a0f1d8"/><rect x="46" y="31" width="17" height="12" rx="4" fill="white"/><rect x="46" y="49" width="17" height="12" rx="4" fill="#ffcc9d"/></svg>')
    return s
  }
  function screen(s,t,x,y,w,keys){
    const h=w*650/580
    const box=el(s,'screen',x,y)
    Object.assign(box.style,{width:w+'px',height:h+'px'})
    if(t)enter(box,t,50,0,.48)
    for(const [id,at] of keys){
      const img=new Image()
      img.src=shots[id]
      box.append(img)
      decodes.push(img.decode())
      if(at)tl.from(img,{opacity:0,duration:.12},at)
    }
    return (id,at)=>{
      const [tx,ty]=targets[id].map(v=>v*w/580)
      const pointer=el(s,'mouse',x+tx,y+ty)
      pointer.innerHTML='<svg width="36" height="42" viewBox="0 0 36 42"><path d="M2 2 L30 20 L17 22 L25 36 L18 40 L10 25 L2 33Z" stroke="white" stroke-linejoin="round" stroke-width="2" fill="#272442"/></svg>'
      const wave=el(s,'point',x+tx-20,y+ty-20)
      tl.from(pointer,{x:-84,y:98,opacity:0,duration:.52,ease:'power2.inOut'},at-.63)
        .from(wave,{scale:.22,opacity:0,duration:.12},at-.12)
        .to(wave,{scale:2,opacity:0,duration:.4},at)
        .to(pointer,{opacity:0,duration:.14},at+.14)
    }
  }
  function branches(s,start,labels){
    const wrap=el(s,'',814,230)
    wrap.innerHTML='<svg width="562" height="361" viewBox="0 0 562 361"><path d="M38 174H180V48H298M180 174H298M180 174V300H298" stroke="#a69eff" stroke-width="6" stroke-linejoin="round" fill="none"/><rect x="0" y="137" rx="21" width="108" height="74" fill="#7064ef"/></svg>'
    const line=wrap.querySelector('path')
    line.setAttribute('stroke-dasharray','900 900')
    tl.from(line,{attr:{'stroke-dasharray':'0 900'},duration:.9,ease:'power2.inOut'},start+.08)
    labels.forEach((label,i)=>{
      const node=el(wrap,'',285,4+i*126,label)
      Object.assign(node.style,{background:['#a7f1de','#fff','#ffd3ae'][i],color:'#23213c',padding:'20px 32px',fontSize:'35px',borderRadius:'18px'})
      enter(node,start+.25+i*.17,-22,0)
    })
  }
  // 左侧是演示提问和字幕，右侧来自真实面板。保持画面坐标，便于跟踪同一分支。
  function caption(s,t,tag,line1,line2,detail){
    const group=el(s,'',0,0)
    el(group,'tag',68,181,tag)
    const title=el(group,'head',64,250,line1+'\n'+line2)
    title.style.fontSize='64px'
    const text=el(group,'body',68,478,detail)
    text.style.fontSize='31px'
    if(t){
      enter(group,t,0,23,.35)
      enter(text,t+.12,0,14,.26)
    }
    return group
  }
  const exit=(node,t)=>tl.to(node,{duration:.2,opacity:0,y:-22},t)
  let s=scene(0,true)
  const click=screen(s,0,762,41,648,[['coffee'],['price',5.67],['quiz',8.76],['card',10.07],['answer',11.67],['coffee',13.78],['added',15.62],['focus',16.89]])
  const opening=el(s,'head',65,223,'聊了半小时，\n重点还得自己整理？')
  opening.style.fontSize='68px'
  const hook=el(s,'head',65,473,'左边聊，右边画。')
  hook.style.color='#a7f1de'
  enter(hook,.56)
  const host=el(s,'body',68,593,'在 ChatGPT 桌面端右侧打开枝图。')
  const qualifier=el(s,'foot',68,715,'需安装本机面板，客户端需支持本机命令和分屏')
  enter(host,.68)
  exit(qualifier,3.53);exit(opening,3.53);exit(hook,3.53);exit(host,3.53)
  const note=caption(s,3.75,'用 AI 学市场营销','同一杯拿铁，','为什么贵了 4 元？','配图就在对应的知识点旁边。\n点一下就能放大。')
  click('coffee',5.65)
  exit(note,8.52)
  const test=caption(s,8.75,'把 HTML 问答放进导图','还有 20 分钟发车，','你会选哪杯？','自己先想一遍，\n再点开卡片看理由。')
  click('quiz',10.05)
  click('card',11.65)
  exit(test,13.52)
  const follow=el(s,'',0,0)
  el(follow,'tag',68,164,'再问一句')
  const q=el(follow,'quote',68,233,'换成只剩 6 分钟呢？\n把两种情况放在一起。')
  q.style.fontSize='37px'
  enter(follow,13.75);enter(q,13.92)
  enter(el(s,'head',65,470,'原图多了一条。'),15.62)
  enter(el(s,'body',68,587,'讲到哪里，右边就跟到哪里。'),16.89)
  s=scene(18.75)
  enter(el(s,'tag',68,174,'客服、产品、开发一起看'),18.8)
  enter(el(s,'head',65,249,'退款卡在哪一步？'),18.9)
  const examples=[['flow','凭证没交齐，下一步找谁？','看审批流程'],['sequence','钱退了，买家收到通知了吗？','看消息顺序'],['architecture','该查订单系统，还是支付系统？','看系统之间的调用']]
  examples.forEach(([,label,kind],i)=>{
    const g=el(s,'',66,375)
    el(g,'body',0,0,label)
    const k=el(g,'head',0,79,kind)
    k.style.cssText='color:#584cc9;font-size:48px;left:0;top:79px'
    const at=19+i*1.56
    enter(g,at,0,18,.28)
    if(i<2)exit(g,at+1.36)
  })
  el(s,'foot',68,708,'流程图  /  时序图  /  架构图  /  泳道图  /  关系网络  /  时间轴')
  screen(s,18.75,762,41,648,examples.map(([id],i)=>[id,i?19+i*1.56:0]))
  s=scene(23.75,true)
  caption(s,23.75,'分享给团队','同事要改图？','发过去就能接着改。','发一份 draw.io 文件，\n或把 JSON 交给另一个 AI。')
  const download=screen(s,23.75,762,41,648,[['architecture'],['download',24.77]])
  download('architecture',24.75)
  download('download',26.92)
  s=scene(27.5)
  enter(el(s,'tag',68,191,'枝图  /  开源免费'),27.56)
  const final=el(s,'head',65,257,'下次聊完，\n手里就有一张图。')
  final.style.fontSize='72px'
  enter(final,27.6)
  enter(el(s,'body',68,514,'先试咖啡案例，双击就能看。'),27.76)
  el(s,'foot',68,710,'github.com/yht-4403/open-mubu')
  branches(s,27.5,['学一本书','讲清方案','梳理流程'])
  await Promise.all(decodes)
  await document.fonts.ready
  window.frame=time=>{tl.time(time)}
}
