// Cinematic suspense cue, 20 seconds. Audio only.
const fs=require('node:fs');
const path=require('node:path');
const rate=44100, duration=20, count=rate*duration, tau=2*Math.PI;
const L=new Float32Array(count), R=new Float32Array(count);
let seed=781;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
function mix(i,v,pan=0){
  if(i<0||i>=count)return;
  L[i]+=v*Math.sqrt((1-pan)/2);R[i]+=v*Math.sqrt((1+pan)/2);
}
function drone(start,len,root,level){
  const off=Math.round(start*rate);
  for(let j=0;j<len*rate;j++){
    const t=j/rate, f=root, p=tau*f*t;
    const env=Math.min(1,t/.65,(len-t)/.7);
    const swell=.75+.25*Math.sin(t*1.7);
    const v=(Math.sin(p)+.42*Math.sin(p*1.013)+.28*Math.sin(p*1.0595)
      +.18*Math.sin(p*2.01)+.13*Math.sin(p*3.02))*env*swell*level;
    mix(off+j,v,-.25);mix(off+j,v*.38,.65);
  }
}
function impact(at,weight){
  const off=Math.round(at*rate);
  let low=0;
  for(let j=0;j<rate*.65;j++){
    const t=j/rate,n=noise();low+=.065*(n-low);
    const p=tau*(43*t+1.1*(1-Math.exp(-t/.04)));
    const env=Math.min(1,t/.002);
    const v=(Math.sin(p)*Math.exp(-t*10)*.32
      +low*Math.exp(-t*15)*.34+(n-low)*Math.exp(-t*100)*.065)*env*weight;
    mix(off+j,v,0);
  }
}
function tick(at,pan,weight){
  const off=Math.round(at*rate);
  for(let j=0;j<rate*.055;j++){
    const t=j/rate;
    const v=(Math.sin(tau*410*t)+.3*Math.sin(tau*619*t))
      *Math.exp(-t*105)*Math.min(1,t/.001)*.032*weight;
    mix(off+j,v,pan);
  }
}
function swell(start,len,amount){
  const off=Math.round(start*rate);
  let low=0;
  for(let j=0;j<len*rate;j++){
    const t=j/rate,u=t/len,n=noise();low+=.07*(n-low);
    const env=u*u*Math.min(1,(len-t)/.07);
    mix(off+j,(n-low)*env*amount,-.5);
    mix(off+j,low*env*amount*1.6,.5);
  }
}
// Bowed, detuned upper registers and low pulses create a sense of pursuit.
function scrape(start,len,base,amount,pan){
  const off=Math.round(start*rate);
  let phase=0,grit=0;
  for(let j=0;j<len*rate;j++){
    const t=j/rate,u=t/len,n=noise();
    grit+=.22*(n-grit);
    const f=base*(1+.16*u+.018*Math.sin(t*37));
    phase+=tau*f/rate;
    const env=Math.min(1,t/.045,(len-t)/.09)*(.4+.6*u);
    const v=(Math.sin(phase)+.48*Math.sin(phase*1.0595)
      +.32*Math.sin(phase*2.01)+.18*Math.sin(phase*3.03)
      +(n-grit)*.16)*env*amount;
    mix(off+j,v,pan);
  }
}
function pulse(at,weight){
  const off=Math.round(at*rate);
  for(let j=0;j<rate*.13;j++){
    const t=j/rate, p=tau*(64*t+1.6*(1-Math.exp(-t/.018)));
    const env=Math.min(1,t/.002)*Math.exp(-t*29);
    mix(off+j,(Math.tanh(2*Math.sin(p))+.35*Math.sin(2.03*p))*env*.12*weight,0);
  }
}
drone(0,6.8,55,.065);
drone(5.7,7.5,51.91,.077);
drone(12.1,7.9,55,.09);
drone(0,20,82.41,.022);
drone(0,20,87.31,.019);
// Uneven low impacts, with shorter gaps as danger approaches.
for(const t of [0.04,1.9,3.4,4.15,5.65,6.5,7.8,8.3,9.7,10.55,
  11.3,12.05,12.6,13.35,14.1,14.55,15.3,15.8,16.4,16.85,17.35,17.85,18.3,18.65,19.1,19.6])
  impact(t,.65+t/32);
// 216 BPM. Omit selected pulses to make the pattern unpredictable.
const beat=60/216;
for(let i=0;i<144;i++){
  const t=i*beat/2;
  if(i%11!==8) pulse(t,i%4===0?1.15:.58);
  if(i%2===0) tick(t,i%4===0?-.5:.5,.45+t/22);
}
for(let i=0;i<64;i++){
  const t=12+i*beat/4;
  if(i%7!==3) pulse(t,.42);
}
scrape(1.8,1.1,610,.028,-.7);
scrape(5.2,1.7,735,.035,.65);
scrape(9.4,1.2,680,.042,-.6);
scrape(12.6,2.2,790,.04,.55);
scrape(16.1,1.4,880,.052,-.7);
scrape(18.1,1.7,930,.06,.6);
swell(3.8,2,.065);swell(9.7,2.4,.085);swell(15.1,4.5,.12);
let peak=0;
for(let i=0;i<count;i++){
  const t=i/rate,fade=Math.max(0,Math.min(1,t/.012,(duration-t)/.12));
  L[i]*=fade;R[i]*=fade;peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
}
const out=Buffer.alloc(44+count*4);
out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);
out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);
out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*4,28);out.writeUInt16LE(4,32);
out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(count*4,40);
for(let i=0;i<count;i++){
  out.writeInt16LE(Math.round(L[i]/peak*.86*32767),44+i*4);
  out.writeInt16LE(Math.round(R[i]/peak*.86*32767),46+i*4);
}
fs.writeFileSync(path.join(__dirname,'../assets/audio/boss-20s.wav'),out);
console.log('Rendered 20-second suspense cue');
