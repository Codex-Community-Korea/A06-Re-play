// Cinematic pursuit cue, 192 BPM, 16 bars / 20 seconds. Audio only.
const fs=require('node:fs');
const path=require('node:path');
const rate=44100, duration=20, count=rate*duration, tau=2*Math.PI;
const L=new Float32Array(count), R=new Float32Array(count);
let seed=192;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
function mix(i,v,pan=0){
  if(i<0||i>=count)return;
  L[i]+=v*Math.sqrt((1-pan)/2);R[i]+=v*Math.sqrt((1+pan)/2);
}
function strings(at,len,n,amp,pan,short=true){
  const off=Math.round(at*rate), f=440*2**((n-69)/12);
  for(let j=0;j<len*rate;j++){
    const t=j/rate, p=tau*f*t;
    const e=Math.min(1,t/(short?.012:.09),(len-t)/.035);
    const bow=short ? Math.exp(-t*3.4) : .8+.2*Math.sin(t*9);
    const v=(Math.sin(p)+.44*Math.sin(p*1.003)+.31*Math.sin(2*p)
      +.19*Math.sin(3*p)+.10*Math.sin(4*p))/2.04;
    mix(off+j,v*e*bow*amp,pan);
  }
}
function brass(at,len,n,amp){
  const off=Math.round(at*rate),f=440*2**((n-69)/12);
  for(let j=0;j<len*rate;j++){
    const t=j/rate,p=tau*f*t;
    const e=Math.min(1,t/.07,(len-t)/.12);
    const v=Math.tanh(1.5*(Math.sin(p)+.5*Math.sin(2*p)+.3*Math.sin(3*p)+.16*Math.sin(4*p)));
    mix(off+j,v*e*amp,-.1);
  }
}
function drum(at,kind,amp,pan=0){
  const off=Math.round(at*rate),len=kind==='bass'?.42:kind==='tom'?.24:.13;
  let low=0;
  for(let j=0;j<len*rate;j++){
    const t=j/rate,n=noise();low+=.18*(n-low);
    const f=kind==='bass'?48:kind==='tom'?115:185;
    const p=tau*(f*t+1.5*(1-Math.exp(-t/.025)));
    const v=kind==='snare' ? ((n-low)*.7+Math.sin(p)*.3)*Math.exp(-t*27)
      : (Math.sin(p)+.18*Math.sin(2*p))*Math.exp(-t*(kind==='bass'?12:19))
        +low*Math.exp(-t*30)*.24;
    mix(off+j,v*Math.min(1,t/.002)*amp,pan);
  }
}
const beat=60/192, bar=beat*4;
const roots=[50,46,43,45], upper=[57,53,50,52];
const figures=[[0,0,7,0,3,0,7,6],[0,0,7,0,5,0,7,5],
  [0,0,7,0,3,0,7,5],[0,0,7,0,4,0,7,6]];
for(let b=0;b<16;b++){
  const t=b*bar, root=roots[b%4], fig=figures[b%4];
  strings(t,bar+.05,root-12,.095,0,false);
  for(let k=0;k<8;k++){
    const at=t+k*beat/2, n=root+fig[k];
    strings(at,.17,n,.13,-.35);
    if(b>=2) strings(at,.16,n+12,.075,.4);
    if(b>=6 && k%2===1) strings(at+.075,.075,n+7,.045,.2);
    if(k===0||k===4)drum(at,'bass',.23);
    if(k===2||k===6)drum(at,'tom',.14,k===2?-.45:.45);
    if(k===3||k===7)drum(at,'snare',.07,.2);
    if(b>=8 && k%2===1)drum(at+.075,'tom',.065,-.3);
  }
  if(b%4===0||b%4===3)brass(t,beat*1.55,upper[b%4]-12,.10);
  if(b>=8 && b%2===0)brass(t+beat*2,beat*1.3,root,.09);
}
let peak=0;
for(let i=0;i<count;i++){
  const t=i/rate,fade=Math.max(0,Math.min(1,t/.008,(duration-t)/.12));
  L[i]*=fade;R[i]*=fade;peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
}
const out=Buffer.alloc(44+count*4);
out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);
out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);
out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*4,28);out.writeUInt16LE(4,32);
out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(count*4,40);
for(let i=0;i<count;i++){
  out.writeInt16LE(Math.round(L[i]/peak*.88*32767),44+i*4);
  out.writeInt16LE(Math.round(R[i]/peak*.88*32767),46+i*4);
}
fs.writeFileSync(path.join(__dirname,'../assets/audio/boss-20s.wav'),out);
console.log('Rendered 20-second pursuit cue');
