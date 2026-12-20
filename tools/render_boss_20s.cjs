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
      e=Math.min(1,s/.08,(len-s)/.12);
      v=(Math.sin(p)+.35*Math.sin(p*1.004)+.3*Math.sin(2*p)+.17*Math.sin(3*p))/1.82;
    }else if(kind==='bass'){
      e=Math.min(1,s/.003,(len-s)/.025)*Math.exp(-s*5);
      v=Math.tanh(1.7*(Math.sin(p)+.48*Math.sin(2*p)+.24*Math.sin(3*p)+.12*Math.sin(4*p)));
    }else{
      e=Math.min(1,s/.003,(len-s)/.025)*Math.exp(-s*7);
      v=(Math.sin(p)+.55*Math.sin(2*p)+.28*Math.sin(3*p)+.16*Math.sin(5*p))/1.8;
    }
    const a=v*e*amp;
    mix(off+j,a,pan);
    if(kind==='lead')mix(off+j+Math.round(rate*.0893),a*.12,-pan);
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
// 168 BPM, four beats per bar, fourteen bars = 20 seconds.
const chords=[[50,57,60,64],[46,53,57,62],[43,50,53,57],[45,52,56,60]];
const riffs=[
  [50,50,57,53,50,51,57,56], [46,46,53,50,46,48,53,52],
  [43,43,50,46,43,45,50,49], [45,45,52,48,45,46,52,49]
];
const beat=60/168, barLength=beat*4;
for(let bar=0;bar<14;bar++){
  const t=bar*barLength,c=chords[bar%4],r=riffs[bar%4];
  [c[0],c[0]+7,c[0]+12].forEach((n,k)=>voice(t,barLength+.04,n,.025,[-.5,0,.5][k],'pad'));
  for(let k=0;k<16;k++){
    const at=t+k*beat/4;
    if(k%2===0 || bar>=7)
      voice(at,.16,r[Math.floor(k/2)]-12,.095,k%4===1?-.18:.08,'bass');
    hit(at,'hat',k%2?.018:.035,.45);
    if([0,6,8,14].includes(k))hit(at,'kick',.21);
    if(k===4||k===12)hit(at,'snare',.16);
    if(k%4===0)voice(at,.2,36,.07,0,'bass');
    if(k%2===0 && bar>=1)
      voice(at,.18,r[k/2]+12,.055,k%4===0?-.55:.55,'lead');
    if(k%4===3 && bar>=5)hit(at,'snare',.035);
    if(bar===13 && k>=12)hit(at,'snare',.075);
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
