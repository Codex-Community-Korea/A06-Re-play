// Modern action chase: 192 BPM, 16 bars, 20 seconds. Audio only.
const fs=require('node:fs');
const path=require('node:path');
const rate=44100, duration=20, count=rate*duration, tau=2*Math.PI;
const L=new Float32Array(count),R=new Float32Array(count);
let seed=91;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
function mix(i,v,pan=0){
  if(i<0||i>=count)return;
  L[i]+=v*Math.sqrt((1-pan)/2);R[i]+=v*Math.sqrt((1+pan)/2);
}
function bass(at,n,len,amp){
  const off=Math.round(at*rate),f=440*2**((n-69)/12);
  for(let j=0;j<len*rate;j++){
    const t=j/rate,p=tau*f*t;
    const env=Math.min(1,t/.004,(len-t)/.025)*Math.exp(-t*3);
    const v=Math.tanh(1.6*(Math.sin(p)+.32*Math.sin(2*p)+.17*Math.sin(3*p)));
    mix(off+j,v*env*amp);
  }
}
function guitar(at,n,len,amp,pan){
  const off=Math.round(at*rate),f=440*2**((n-69)/12);
  for(let j=0;j<len*rate;j++){
    const t=j/rate,p=tau*f*t;
    const env=Math.min(1,t/.006,(len-t)/.025)*Math.exp(-t*3.5);
    const v=Math.tanh(1.5*(Math.sin(p)+.48*Math.sin(p*1.5)
      +.34*Math.sin(2*p)+.19*Math.sin(3*p)+.12*Math.sin(4*p)));
    mix(off+j,v*env*amp,pan);
  }
}
function drum(at,type,amp,pan=0){
  const off=Math.round(at*rate),len=type==='kick'?.25:type==='snare'?.17:.07;
  let low=0;
  for(let j=0;j<len*rate;j++){
    const t=j/rate,n=noise();low+=.22*(n-low);
    let v;
    if(type==='kick')v=Math.sin(tau*(48*t+2*(1-Math.exp(-t/.03))))*Math.exp(-t*18);
    else if(type==='snare')v=((n-low)*.82+Math.sin(tau*190*t)*.32)*Math.exp(-t*24);
    else v=(n-low)*Math.exp(-t*65);
    mix(off+j,v*amp*Math.min(1,t/.0015),pan);
  }
}
const beat=60/192,bar=beat*4;
const roots=[40,40,45,47,40,43,45,47];
const riff=[0,0,7,0,12,7,0,7];
for(let b=0;b<16;b++){
  const t=b*bar,root=roots[b%8];
  for(let k=0;k<8;k++){
    const at=t+k*beat/2;
    bass(at,root+(k===6?7:0),.145,.13);
    drum(at,'hat',k%2?.034:.055,.45);
    if([0,3,4,7].includes(k))drum(at,'kick',.22);
    if(k===2||k===6)drum(at,'snare',.16);
    if(k===0||k===2||k===3||k===4||k===6)
      guitar(at,root+12+riff[k],.14,.07,k%2?-.55:.55);
    if(b>=8 && k%2===1)guitar(at+.075,root+19,.07,.045,-.4);
  }
  if(b%4===3)drum(t+bar-.075,'snare',.08);
}
let peak=0;
for(let i=0;i<count;i++){
  const t=i/rate,fade=Math.max(0,Math.min(1,t/.004,(duration-t)/.12));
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
console.log('Rendered 20-second action chase cue');
