// Short procedural footstep effects for indoor floors and wet streets.
const fs=require('node:fs');
const path=require('node:path');
const rate=44100, tau=Math.PI*2;
const dir=path.join(__dirname,'../assets/audio/footsteps');
fs.mkdirSync(dir,{recursive:true});
let seed=371;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
for(const surface of ['indoor','wet']) for(let variant=0;variant<4;variant++){
  const wet=surface==='wet', duration=.26, count=Math.floor(rate*duration);
  const samples=new Float32Array(count);
  let low=0, grit=0;
  for(let i=0;i<count;i++){
    const t=i/rate, n=noise();
    low+=.075*(n-low); grit+=.3*(n-grit);
    const attack=Math.min(1,t/.002), pitch=78+variant*4;
    const thud=Math.sin(tau*(pitch*t+1.3*(1-Math.exp(-t/.025))))*Math.exp(-t*32);
    const scrape=(n-grit)*Math.exp(-t*25)*.24;
    const heel=t>.047 ? Math.sin(tau*112*(t-.047))*Math.exp(-(t-.047)*65)*.2 : 0;
    const splash=wet && t>.035
      ? (n-low)*Math.exp(-(t-.035)*21)*.19 : 0;
    samples[i]=(thud*.62+low*Math.exp(-t*18)*.8+scrape+heel+splash)*attack
      *Math.min(1,(duration-t)/.025);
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
