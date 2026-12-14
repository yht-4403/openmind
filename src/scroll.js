// 浏览器负责滚动、惯性和键盘，外层滑块只负责呈现与拖动。
function mountScroll(view){
  const shell=document.createElement('div')
  const track=document.createElement('div')
  const thumb=document.createElement('div')
  const inner=document.createElement('div')
  shell.className='scrollShell'
  track.className='scrollTrack'
  track.setAttribute('aria-hidden','true')
  thumb.className='scrollThumb'
  view.before(shell)
  if(view.id==='results'){
    // 搜索结果容器由调用方重新填充。
    view.removeAttribute('id');inner.id='results'
    view.className='searchScroll'
  }
  inner.classList.add('scrollContent')
  inner.append(...view.childNodes)
  view.append(inner)
  track.append(thumb)
  shell.append(view,track)
  let travel=0,max=0,drag=null,release,frame=0
  function sync(){
    frame=0
    const height=view.clientHeight
    max=Math.max(0,view.scrollHeight-height)
    track.hidden=!height||max<1
    if(track.hidden)return
    const length=Math.min(height,Math.max(32,height*height/view.scrollHeight))
    travel=height-length
    thumb.style.height=length+'px'
    thumb.style.transform='translateY('+Math.max(0,Math.min(view.scrollTop/max,1))*travel+'px)'
  }
  function queue(){if(!frame)frame=requestAnimationFrame(sync)}
  const observer=new ResizeObserver(queue)
  observer.observe(view);observer.observe(inner)
  view.addEventListener('scroll',()=>{
    queue()
    shell.classList.add('scrolling')
    clearTimeout(release)
    release=setTimeout(()=>shell.classList.remove('scrolling'),700)
  },{passive:true})
  track.onpointerdown=e=>{
    if(e.button!==0||!travel)return
    e.preventDefault();sync()
    if(e.target!==thumb){
      const r=thumb.getBoundingClientRect()
      view.scrollTop+=e.clientY<r.top?-view.clientHeight:view.clientHeight
      return
    }
    drag={y:e.clientY,top:view.scrollTop}
    track.setPointerCapture(e.pointerId)
    shell.classList.add('dragScroll')
  }
  track.onpointermove=e=>{
    if(drag&&travel)view.scrollTop=drag.top+(e.clientY-drag.y)*max/travel
  }
  track.onlostpointercapture=()=>{drag=null;shell.classList.remove('dragScroll')}
  track.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return
    e.preventDefault()
    view.scrollTop+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?view.clientHeight:1)
  },{passive:false})
  sync()
}
