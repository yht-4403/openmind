'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {wheelZoom}=require('../src/core.js')
function canvas(){
  let scale=1
  const points=[]
  const handle=wheelZoom((factor,x,y)=>{scale*=factor;points.push([x,y])})
  return {points,get scale(){return scale},send(deltaY,timeStamp,options={}){
    handle({timeStamp,deltaY,deltaX:0,deltaMode:0,metaKey:true,clientX:72,clientY:89,...options})
  }}
}
function near(actual,expected){assert(Math.abs(actual-expected)<1e-9,actual+' vs '+expected)}
test('滚轮按档缩放，反向滚动回到起点，保留指针坐标',()=>{
  for(const [deltaMode,delta] of [[1,3],[2,1],[0,100],[0,120],[0,4.000244140625],[0,900]]){
    const c=canvas()
    for(let i=0;i<4;i++)c.send(-delta,80*i,{deltaMode})
    near(c.scale,2.0736)
    for(let i=0;i<4;i++)c.send(delta,320+80*i,{deltaMode})
    near(c.scale,1)
    assert.deepEqual(c.points[0],[72,89])
  }
})
test('小整数慢滚一格也明显放大，快速连续的小增量平滑缩放',async()=>{
  const a=canvas(),b=canvas()
  a.send(-3,0)
  for(let i=0;i<6;i++)b.send(-3,i*8)
  await new Promise(resolve=>setTimeout(resolve,55))
  near(a.scale,1.2)
  near(b.scale,Math.exp(.003*18))
  assert.equal(b.points.length,6)
  a.send(3,120)
  await new Promise(resolve=>setTimeout(resolve,55))
  near(a.scale,1)
})
test('触控板捏合、斜向滚动、切换设备及异常输入',()=>{
  const c=canvas()
  c.send(-.5,0,{ctrlKey:true,metaKey:false})
  near(c.scale,Math.exp(.005))
  c.send(-2,8,{deltaX:1})
  near(c.scale,Math.exp(.011))
  c.send(-120,400)
  near(c.scale,Math.exp(.011)*1.2)
  c.send(0,410);c.send(NaN,420)
  assert.equal(c.points.length,3)
  c.send(1.25,440)
  near(c.scale,Math.exp(.011-.003*1.25)*1.2)
})
test('连续滚动减速到小整数时不跳档，换组合键后重新判断',async()=>{
  const c=canvas()
  c.send(-1,0);c.send(-2,10);c.send(-2,22);c.send(-1,64)
  near(c.scale,Math.exp(.003*6))
  c.send(-3,75,{metaKey:false,ctrlKey:true})
  await new Promise(resolve=>setTimeout(resolve,55))
  near(c.scale,Math.exp(.003*6)*1.2)
})
