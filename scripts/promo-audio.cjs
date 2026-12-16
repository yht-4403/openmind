'use strict'
// 48 kHz 立体声。为指针按下和松开各合成一个短音，安静的电钢琴垫底。
module.exports=function score(seconds,clicks,keys,messages=[]){
  const rate=48000,length=rate*seconds,out=Buffer.alloc(length*4)
  const channels=[new Float32Array(length),new Float32Array(length)]
  const turn=2*Math.PI
  let seed=173
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/2147483648-1
  }
  function voice(start,seconds,level,pan,osc){
    const at=Math.round(start*rate)
    for(let i=0;i<seconds*rate&&at+i<length;i++){
      const t=i/rate
      const sample=osc(t)*level*Math.min(1,t*1350,(seconds-t)*310)
      channels[0][at+i]+=sample*(1-pan)
      channels[1][at+i]+=sample*(1+pan)
    }
  }
  function note(at,key,volume,decay,pan){
    const f=turn*440*2**((key-69)/12)
    voice(at,decay*5,volume,pan,t=>Math.min(t*90,1)*Math.exp(-t/decay)*
      (Math.sin(f*t+.34*Math.sin(f*2*t)*Math.exp(-6*t))+.14*Math.sin(f*2.002*t)+.05*Math.sin(f*3*t)))
  }
  const chords=[[41,57,60,64,67],[40,55,59,62,67],[38,53,57,60,64],[43,53,57,60,62],[36,52,55,59,62]]
  const phrase=[0,1,2,3,4,0,2,1,0,3,4,4]
  for(const [i,index] of phrase.entries()){
    const start=i*3.75,ch=chords[index]
    note(start,ch[0],.072,1,0)
    ch.slice(1,4).forEach((n,k)=>note(start+k*.075,n,.033,.9,(k-1)*.17))
    note(start+.47,ch[4],.04,.65,.2)
    if(i%3!==1&&i<11)note(start+2.34,ch[3],.026,.52,-.23)
  }
  function tick(at,f,gain){
    voice(at,.076,gain,.1,t=>Math.exp(-t*92)*(.52*noise()+.47*Math.sin(f*t*turn)+.3*Math.sin(f*.62*t*turn)))
  }
  for(const at of clicks){tick(at-.043,1030,.18);tick(at+.024,1760,.115)}
  for(const at of keys)tick(at,625,.12)
  // 消息靠右发送、靠左接收。给两边一升一落的短音，跟着气泡进场。
  for(const [i,at] of messages.entries()){
    const send=i%2===0
    const start=send?408:647,sweep=send?118:-126
    voice(at+.06,.17,.059,send?.13:-.13,t=>
      Math.min(1,t*290)*Math.exp(-t*24)*Math.sin(turn*t*(start+sweep*(1-Math.exp(-t*26)))))
  }
  for(let i=0;i<length;i++){
    const fade=Math.min(1,i/(rate*.08),(length-1-i)/(rate*.94))
    for(let j=0;j<2;j++)out.writeInt16LE(Math.round(32000*fade*Math.tanh(1.53*channels[j][i])),i*4+2*j)
  }
  return out
}
