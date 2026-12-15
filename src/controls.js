'use strict'
for(const [id,box] of [['percent','zoomBox'],['layout','layoutBox'],['theme','themeBox']]){
  const b=$(id),popup=$(box)
  b.setAttribute('aria-controls',box)
  b.setAttribute('aria-expanded','false')
  function show(){
    closeMenus()
    b.classList.add('open')
    b.setAttribute('aria-expanded','true')
    popup.hidden=false
  }
  b.onpointerenter=e=>{if(e.pointerType==='mouse')show()}
  b.onclick=e=>{if(e.pointerType==='touch'&&!popup.hidden)closeMenus();else show()}
  b.onkeydown=e=>{if(e.key==='ArrowDown'){show();popup.querySelector('button').focus()}}
}
$('dock').onpointerleave=e=>{
  if(e.pointerType==='mouse'&&!e.buttons&&$('dock').querySelector('.fly:not([hidden])')){
    clearTimeout(hideTimer)
    hideTimer=setTimeout(()=>{if($('dock').querySelector('.fly:not([hidden])'))closeMenus()},180)
  }
}
$('dock').onpointerenter=()=>clearTimeout(hideTimer)
