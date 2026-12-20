// Render a seamless, instrumental street ambience loop with Node.js.
const fs = require('node:fs');
const path = require('node:path');
const rate=44100, seconds=32, count=rate*seconds;
const L=new Float32Array(count), R=new Float32Array(count);
const tau=Math.PI*2;
let seed=2211;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
function add(i,v,pan=0){
  i=((i%count)+count)%count;
  L[i]+=v*Math.sqrt((1-pan)/2); R[i]+=v*Math.sqrt((1+pan)/2);
}
function note(start,len,midi,vol,pan,voice){
  const f=440*2**((midi-69)/12), offset=Math.round(start*rate);
  for(let j=0;j<len*rate;j++){
    const t=j/rate, p=tau*f*t;
    const env=voice==='pad' ? Math.min(1,t/.3,(len-t)/.45)
      : Math.min(1,t/.012,(len-t)/.08)*Math.exp(-t*(voice==='bass'?2.5:4.8));
    const v=voice==='pad' ? (Math.sin(p)+.3*Math.sin(p*1.002)+.2*Math.sin(p*2))/1.5
      : voice==='bass' ? Math.sin(p)+.18*Math.sin(2*p)
      : Math.sin(p+.55*Math.sin(2*p)*Math.exp(-t*7));
    add(offset+j,v*env*vol,pan);
    if(voice==='bell'){
      add(offset+j+Math.round(rate*.25),v*env*vol*.24,-pan);
      add(offset+j+Math.round(rate*.5),v*env*vol*.1,pan);
    }
  }
}
function percussion(start,kind,vol){
  const offset=Math.round(start*rate), len=kind==='kick'?.23:.09;
  let smooth=0;
  for(let j=0;j<len*rate;j++){
    const t=j/rate, n=noise(); smooth+=.15*(n-smooth);
    const v=kind==='kick' ? Math.sin(tau*(48*t+1.8*(1-Math.exp(-t/.03))))*Math.exp(-t*18)
      : (n-smooth)*Math.exp(-t*48);
    add(offset+j,v*vol*Math.min(1,t/.003),kind==='kick'?0:.45);
  }
}
// Periodic filtered rain, initialized with a warm-up pass.
let rain=0;
for(let i=-2000;i<count;i++){
  const n=noise(); rain+=.045*(n-rain);
  if(i>=0){add(i,rain*.11+(n-rain)*.009,-.4);add(i,rain*.045+noise()*.006,.7);}
}
const beat=2/3, bar=beat*4;
const chords=[[50,57,60,64],[46,53,57,60],[43,50,53,57],[45,52,56,60]];
for(let b=0;b<12;b++){
  const t=b*bar, chord=chords[b%4];
  chord.forEach((n,k)=>note(t,bar+.35,n,.027,[-.6,-.2,.2,.6][k],'pad'));
  for(let k=0;k<4;k++){
    note(t+k*beat,.56,chord[0]-12+(k===3?7:0),.095,0,'bass');
    if(k===0||k===2) percussion(t+k*beat,'kick',.105);
    percussion(t+(k+.5)*beat,'hat',k%2?.018:.026);
    if(k%2) note(t+k*beat,.55,chord[1+(b+k)%3]+12,.035,k===1?-.5:.5,'bell');
  }
  if(b%4===1||b%4===3) note(t+beat*2.5,.8,chord[2]+12,.045,.2,'bell');
}
let peak=0;
for(let i=0;i<count;i++)peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
const out=Buffer.alloc(44+count*4);
out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);
out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);
out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*4,28);out.writeUInt16LE(4,32);
out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(count*4,40);
for(let i=0;i<count;i++){
  out.writeInt16LE(Math.round(L[i]/peak*.8*32767),44+i*4);
  out.writeInt16LE(Math.round(R[i]/peak*.8*32767),46+i*4);
}
const dir=path.join(__dirname,'../assets/audio');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'street-night-loop.wav'),out);
process.stdout.write('Rendered street-night-loop.wav\n');
