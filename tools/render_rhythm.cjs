// Instrumental rhythm-battle music only. No gameplay chart is generated.
const fs=require('node:fs');
const path=require('node:path');
const rate=44100, seconds=24, count=rate*seconds, tau=2*Math.PI;
const L=new Float32Array(count), R=new Float32Array(count);
let seed=2210;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
function add(i,v,pan=0){
  i=((i%count)+count)%count;
  L[i]+=v*Math.sqrt((1-pan)/2);R[i]+=v*Math.sqrt((1+pan)/2);
}
function synth(start,len,midi,vol,pan,kind){
  const f=440*2**((midi-69)/12), off=Math.round(start*rate);
  for(let j=0;j<len*rate;j++){
    const t=j/rate,p=tau*f*t;
    let v,env;
    if(kind==='pad'){
      env=Math.min(1,t/.18,(len-t)/.24);
      v=(Math.sin(p)+.3*Math.sin(p*1.003)+.2*Math.sin(2*p))/1.5;
    }else if(kind==='bass'){
      env=Math.min(1,t/.008,(len-t)/.045)*Math.exp(-t*2);
      v=(Math.sin(p)+.4*Math.sin(2*p)+.22*Math.sin(3*p))/1.62;
    }else{
      env=Math.min(1,t/.006,(len-t)/.07)*Math.exp(-t*4);
      v=Math.sin(p+.9*Math.sin(2*p)*Math.exp(-t*6))+.18*Math.sin(3*p);
    }
    const a=v*env*vol;
    add(off+j,a,pan);
    if(kind==='lead'){
      add(off+j+Math.round(rate*.1875),a*.23,-pan);
      add(off+j+Math.round(rate*.375),a*.1,pan);
    }
  }
}
function drum(start,kind,vol){
  const off=Math.round(start*rate),len=kind==='kick'?.32:kind==='snare'?.2:.075;
  let low=0;
  for(let j=0;j<len*rate;j++){
    const t=j/rate,n=noise();low+=.18*(n-low);
    let v;
    if(kind==='kick')v=Math.sin(tau*(48*t+2.7*(1-Math.exp(-t/.035))))*Math.exp(-t*16);
    else if(kind==='snare')v=(n*.75+Math.sin(tau*180*t)*.25)*Math.exp(-t*22);
    else v=(n-low)*Math.exp(-t*55);
    add(off+j,v*vol*Math.min(1,t/.002),kind==='hat'?.5:0);
  }
}
const beat=.375, bar=beat*4;
const chords=[[50,57,60,64],[46,53,57,62],[43,50,53,57],[45,52,56,60]];
const hooks=[[74,77,76,69],[70,74,72,69],[67,70,69,65],[69,72,73,76]];
for(let b=0;b<16;b++){
  const start=b*bar,chord=chords[b%4],hook=hooks[b%4];
  chord.forEach((n,k)=>synth(start,bar+.12,n,.023,[-.6,-.2,.2,.6][k],'pad'));
  for(let k=0;k<8;k++){
    const t=start+k*beat/2;
    synth(t,.16,chord[0]-12+(k===6?7:0),.115,0,'bass');
    drum(t,'hat',k%2?.035:.055);
    if(k===0||k===4||k===7)drum(t,'kick',.19);
    if(k===2||k===6)drum(t,'snare',.13);
    if(b>=4 && k%2===0)
      synth(t,.33,hook[k/2],.095,k%4===0?-.2:.2,'lead');
    if(b>=8 && k%2===1)
      synth(t,.18,chord[1+(k%3)]+12,.032,k%4===1?-.55:.55,'lead');
  }
}
let peak=0;
for(let i=0;i<count;i++)peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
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
fs.writeFileSync(path.join(dir,'rhythm-battle-loop.wav'),out);
process.stdout.write('Rendered rhythm-battle-loop.wav\n');
