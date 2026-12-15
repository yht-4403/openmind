'use strict'
// 96 BPM，12 小节。按采样位置合成左右声道，无音频素材依赖。
module.exports=function score(){
  const rate=48000,length=rate*30,out=Buffer.alloc(length*4)
  const channels=[new Float32Array(length),new Float32Array(length)]
  const beat=.625,turn=2*Math.PI
  let seed=11
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/2147483648-1
  }
  function voice(start,seconds,level,pan,osc){
    const at=Math.round(start*rate)
    for(let i=0;i<seconds*rate&&at+i<length;i++){
      const t=i/rate
      const sample=osc(t)*level*Math.min(1,t*280,(seconds-t)*24)
      channels[0][at+i]+=sample*(1-pan)
      channels[1][at+i]+=sample*(1+pan)
    }
  }
  function play(at,note,level,decay,pan){
    const f=turn*440*2**((note-69)/12)
    voice(at*beat,decay*4,level,pan,t=>Math.exp(-t/decay)*
      (Math.sin(f*t+.36*Math.sin(f*2*t)*Math.exp(-11*t))+.17*Math.sin(f*2.002*t)+.06*Math.sin(f*3*t)))
  }
  const chords=[[48,60,64,67,71],[43,59,62,67,69],[45,60,64,67,72],[41,57,60,64,67]]
  const motif=[[76,79,81,79],[74,71,74,79],[72,76,79,84],[81,79,76,72]]
  for(let bar=0;bar<12;bar++){
    const i=bar===11?0:bar%4,base=bar*4,ch=chords[i]
    play(base,ch[0]-12,.14,.84,0)
    ch.slice(1).forEach((n,k)=>play(base+k*.046,n,.06,.76,(k-1.5)*.22))
    if(bar===11){play(base+.5,72,.12,.74,.1);break}
    motif[i].forEach((note,k)=>{
      const time=base+[0,.75,1.5,2.5][k]+(bar%3===1?.25:0)
      if(bar!==5||k<2)play(time,note,.095,.31,k%2?-.18:.16)
      play(time+.45,note,.026,.25,k%2?.33:-.33)
    })
    for(let j=0;j<4;j++){
      if(j%2===0)voice((base+j)*beat,.39,.24,0,t=>Math.sin(turn*(54*t+1.7*(1-Math.exp(-35*t))))*Math.exp(-13*t))
      else voice((base+j)*beat,.16,.044,.05,t=>noise()*Math.exp(-29*t))
      voice((base+j+.5)*beat,.095,.022,-.16,t=>noise()*Math.exp(-47*t))
    }
  }
  for(let i=0;i<length;i++){
    const fade=Math.min(1,i/(rate*.04),(length-1-i)/(rate*.65))
    for(let j=0;j<2;j++)out.writeInt16LE(Math.round(32000*fade*Math.tanh(1.65*channels[j][i])),i*4+2*j)
  }
  return out
}
