// Door latch, hinge and closing impacts. Render with Node.js.
const fs=require('node:fs');
const path=require('node:path');
const rate=44100, tau=Math.PI*2;
const dir=path.join(__dirname,'../assets/audio/doors');
fs.mkdirSync(dir,{recursive:true});
let seed=902;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
function makeDoor(closing){
  const duration=closing?.72:.83, samples=new Float32Array(Math.ceil(rate*duration));
  let phase=0, filtered=0;
  for(let i=0;i<samples.length;i++){
    const t=i/rate, n=noise(); filtered+=.13*(n-filtered);
    const hingeStart=closing?.03:.11, hingeEnd=closing?.48:.73;
    const u=(t-hingeStart)/(hingeEnd-hingeStart);
    let v=0;
    if(u>0 && u<1){
      const env=Math.min(1,u*12,(1-u)*10);
      const f=(closing?155-45*u:105+45*u)+8*Math.sin(u*23)+4*Math.sin(u*57);
      phase+=tau*f/rate;
      v+=env*(.13*Math.sin(phase)+.055*Math.sin(phase*2.07)
        +.025*Math.sin(phase*3.13)+filtered*.045);
    }
    function knock(at, pitch, gain){
      const d=t-at;
      if(d<0)return 0;
      return gain*Math.min(1,d/.001)*Math.exp(-d*55)
        *(Math.sin(tau*pitch*d)+.32*Math.sin(tau*pitch*2.4*d)+.18*filtered);
    }
    if(closing) v+=knock(.51,83,.72)+knock(.55,225,.23);
    else v+=knock(.025,310,.35)+knock(.068,190,.23);
    samples[i]=v*Math.min(1,(duration-t)/.025);
  }
  return samples;
}
function write(name,samples){
  let peak=0;for(const v of samples)peak=Math.max(peak,Math.abs(v));
  const out=Buffer.alloc(44+samples.length*2);
  out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);
  out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);
  out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*2,28);out.writeUInt16LE(2,32);
  out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(samples.length*2,40);
  for(let i=0;i<samples.length;i++)out.writeInt16LE(Math.round(samples[i]/peak*.8*32767),44+i*2);
  fs.writeFileSync(path.join(dir,name+'.wav'),out);
}
const open=makeDoor(false), close=makeDoor(true);
write('open',open);write('close',close);
const sequence=new Float32Array(open.length+Math.round(rate*.12)+close.length);
sequence.set(open);sequence.set(close,open.length+Math.round(rate*.12));
write('open-close',sequence);
process.stdout.write('Rendered door effects\n');
