// Short procedural footstep effects for indoor floors and wet streets.
const fs=require('node:fs');
const path=require('node:path');
const rate=44100, tau=Math.PI*2;
const dir=path.join(__dirname,'../assets/audio/footsteps');
fs.mkdirSync(dir,{recursive:true});
let seed=371;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
for(const surface of ['indoor','wet']) for(let variant=0;variant<4;variant++){
  const wet=surface==='wet', duration=.19, count=Math.floor(rate*duration);
  const samples=new Float32Array(count);
  let low=0;
  function impact(t, pitch, strength) {
    if(t<0) return 0;
    const attack=Math.min(1,t/.0015);
    const body=Math.sin(tau*pitch*t)*Math.exp(-t*48)
      +.32*Math.sin(tau*pitch*2.13*t)*Math.exp(-t*72)
      +.12*Math.sin(tau*pitch*3.41*t)*Math.exp(-t*95);
    return strength*attack*body;
  }
  for(let i=0;i<count;i++){
    const t=i/rate, n=noise();
    low+=.22*(n-low);
    // A heel landing followed by the sole settling on the floor.
    const heel=impact(t,105+variant*3,.74);
    const sole=impact(t-(.052+variant*.002),155+variant*4,.36);
    const click=(n-low)*Math.exp(-t*380)*.065*Math.min(1,t/.001);
    const water=wet && t>.055
      ? low*Math.exp(-(t-.055)*85)*.055 : 0;
    samples[i]=(heel+sole+click+water)*Math.min(1,(duration-t)/.018);
  }
  let peak=0;for(const v of samples)peak=Math.max(peak,Math.abs(v));
  const out=Buffer.alloc(44+count*2);
  out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);
  out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);
  out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*2,28);out.writeUInt16LE(2,32);
  out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(count*2,40);
  for(let i=0;i<count;i++)out.writeInt16LE(Math.round(samples[i]/peak*.72*32767),44+i*2);
  fs.writeFileSync(path.join(dir,surface+'-'+variant+'.wav'),out);
}
process.stdout.write('Rendered eight footstep effects\n');
