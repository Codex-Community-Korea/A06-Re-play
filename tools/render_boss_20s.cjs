// Twenty-second instrumental boss track. This renders audio only.
const fs=require('node:fs');
const path=require('node:path');
const rate=44100, duration=20, count=rate*duration, tau=2*Math.PI;
const L=new Float32Array(count), R=new Float32Array(count);
let seed=2048;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
function mix(i,v,pan=0){
  if(i<0||i>=count)return;
  L[i]+=v*Math.sqrt((1-pan)/2);R[i]+=v*Math.sqrt((1+pan)/2);
}
const hz=n=>440*2**((n-69)/12);
function voice(t,len,n,amp,pan,kind){
  const off=Math.round(t*rate), f=hz(n);
  for(let j=0;j<len*rate;j++){
    const s=j/rate,p=tau*f*s;
    let v,e;
    if(kind==='pad'){
      e=Math.min(1,s/.12,(len-s)/.2);
      v=(Math.sin(p)+.25*Math.sin(p*1.003)+.2*Math.sin(p*2))/1.45;
    }else if(kind==='bass'){
      e=Math.min(1,s/.006,(len-s)/.04)*Math.exp(-s*3.4);
      v=Math.sin(p)+.35*Math.sin(2*p)+.16*Math.sin(3*p);
    }else if(kind==='bell'){
      e=Math.min(1,s/.004,(len-s)/.06)*Math.exp(-s*6);
      v=Math.sin(p)+.32*Math.sin(2*p)*Math.exp(-s*4);
    }else{
      e=Math.min(1,s/.004,(len-s)/.04)*Math.exp(-s*8);
      v=Math.sin(p+.9*Math.sin(2*p)*Math.exp(-s*8));
    }
    const a=v*e*amp;
    mix(off+j,a,pan);
    if(kind==='bell'||kind==='pluck')mix(off+j+Math.round(rate*.1875),a*.19,-pan);
  }
}
function hit(t,kind,amp,pan=0){
  const off=Math.round(t*rate), len=kind==='kick'?.27:kind==='snare'?.16:.055;
  let low=0;
  for(let j=0;j<len*rate;j++){
    const s=j/rate,n=noise();low+=.18*(n-low);
    const v=kind==='kick'
      ? Math.sin(tau*(47*s+2.1*(1-Math.exp(-s/.03))))*Math.exp(-s*18)
      : kind==='snare'
        ? (n*.7+Math.sin(tau*185*s)*.3)*Math.exp(-s*27)
        : (n-low)*Math.exp(-s*65);
    mix(off+j,v*amp*Math.min(1,s/.002),pan);
  }
}
// 120 BPM, four beats per bar, ten bars. Short accents leave room for input cues.
const chords=[[50,57,60,64],[46,53,57,62],[43,50,53,57],[45,52,56,60]];
const riffs=[
  [74,77,76,69,72,69,76,77], [70,74,72,69,65,69,72,74],
  [67,70,69,65,67,69,70,74], [69,72,73,76,73,72,69,68]
];
for(let bar=0;bar<10;bar++){
  const t=bar*2,c=chords[bar%4],r=riffs[bar%4];
  c.forEach((n,k)=>voice(t,2.08,n,.022,[-.6,-.2,.2,.6][k],'pad'));
  for(let k=0;k<8;k++){
    const at=t+k*.25;
    voice(at,.22,c[0]-12+(k===6?7:0),.09,0,'bass');
    hit(at,'hat',k%2?.025:.04,.48);
    if(k===0||k===4||k===7)hit(at,'kick',.16);
    if(k===2||k===6)hit(at,'snare',.11);
    // Five contrasting accent colors for space / up / down / left / right.
    if(k===0||k===4)voice(at,.24,36,.065,0,'bass');
    if((k===1||k===5)&&bar>=1)voice(at,.28,r[k],.085,.15,'bell');
    if((k===3||k===7)&&bar>=2)voice(at,.24,r[k]-12,.075,0,'bass');
    if((k===2||k===6)&&bar>=3)voice(at,.25,r[k],.07,k===2?-.7:.7,'pluck');
    if(k%2===0&&bar>=4)voice(at,.23,r[k]+12,.045,.25,'bell');
    if(bar===8&&k===7)hit(at+.125,'snare',.08);
  }
}
let peak=0;
for(let i=0;i<count;i++){
  const t=i/rate,fade=Math.min(1,t/.008,(duration-t)/.22);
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
const dir=path.join(__dirname,'../assets/audio');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'boss-20s.wav'),out);
process.stdout.write('Rendered boss-20s.wav\n');
