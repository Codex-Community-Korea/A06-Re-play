// Offline instrumental score. Run with Node.js to regenerate the WAV.
const fs = require('node:fs');
const path = require('node:path');
const rate = 44100, duration = 24, count = rate * duration;
const left = new Float32Array(count), right = new Float32Array(count);
const tau = Math.PI * 2;
let seed = 2210;
function noise() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
}
function add(i, v, pan = 0) {
  if (i < 0 || i >= count) return;
  left[i] += v * Math.sqrt((1 - pan) / 2);
  right[i] += v * Math.sqrt((1 + pan) / 2);
}
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function synth(start, length, note, volume, pan, voice) {
  const f = hz(note), n = Math.floor(length * rate), offset = Math.floor(start * rate);
  for (let j = 0; j < n; j++) {
    const t = j / rate, p = tau * f * t;
    let v, env;
    if (voice === 'pad') {
      env = Math.min(1, t / .28, (length - t) / .38);
      v = (Math.sin(p) + .34 * Math.sin(p * 1.003) + .23 * Math.sin(p * 2) + .1 * Math.sin(p * 3)) / 1.67;
    } else if (voice === 'pluck') {
      env = Math.min(1, t / .008) * Math.exp(-t * 5.5) * Math.min(1, (length - t) / .06);
      v = Math.sin(p + .65 * Math.sin(p * 2) * Math.exp(-t * 8)) + .18 * Math.sin(p * 3);
    } else {
      env = Math.min(1, t / .014, (length - t) / .07) * Math.exp(-t * 1.8);
      v = Math.sin(p) + .28 * Math.sin(2*p) + .1 * Math.sin(3*p);
    }
    const a = v * env * volume;
    add(offset+j, a, pan);
    if (voice === 'pluck') {
      add(offset+j+Math.floor(rate*.19), a*.26, -pan-.35);
      add(offset+j+Math.floor(rate*.38), a*.12, pan+.2);
    }
  }
}
function drum(start, kind, vol) {
  const len = kind === 'kick' ? .32 : kind === 'snare' ? .19 : .065;
  const offset = Math.floor(start * rate);
  let low = 0;
  for (let j=0;j<len*rate;j++) {
    const t=j/rate, n=noise();
    low += .12*(n-low);
    let v;
    if(kind==='kick') v=Math.sin(tau*(48*t+65*.035*(1-Math.exp(-t/.035))))*Math.exp(-t*15);
    else if(kind==='snare') v=(n*.7+Math.sin(tau*175*t)*.25)*Math.exp(-t*23);
    else v=(n-low)*Math.exp(-t*65);
    add(offset+j, v*vol*Math.min(1,t/.002), kind==='hat' ? .55 : 0);
  }
}
// Rain and distant radio static.
let rain=0, crackle=0;
for(let i=0;i<count;i++) {
  const t=i/rate, n=noise();
  rain += .045*(n-rain);
  crackle += .42*(noise()-crackle);
  const radio = Math.max(0,1-t/3)*(.5+.5*Math.sin(tau*7*t));
  add(i, rain*.105 + (n-rain)*.012 + crackle*radio*.055, -.35);
  add(i, (noise()-rain)*.009 + rain*.045, .65);
}
const chords = [
  [50,57,60,64], [46,53,57,60], [43,50,53,57], [45,52,56,60]
];
const melody = [
  [74,0,77,76,69,0,72,0], [70,0,74,72,69,0,65,0],
  [67,0,70,69,65,0,62,0], [69,72,76,0,73,0,69,0]
];
const beat=.5, bar=2;
for(let b=0;b<12;b++) {
  const chord=chords[b%4], start=b*bar;
  chord.forEach((n,k)=>synth(start,2.15,n,.035,[-.65,-.2,.25,.65][k],'pad'));
  if(b===0) {
    // Low, slowly beating tones and isolated echoes establish the mystery.
    synth(start,2.1, chord[0]-12,.055,0,'pad');
    synth(start,2.1, chord[0]-11,.018,-.4,'pad');
    synth(start+.65,.95,77,.055,-.35,'pluck');
    synth(start+1.25,.65,73,.045,.35,'pluck');
  }
  if(b>=1 && b<11) {
    for(let k=0;k<8;k++) {
      const t=start+k*.25;
      synth(t,.24,chord[1+(k%3)]+12,.032,k%2 ? .55 : -.55,'pluck');
      if(b>=2) drum(t,'hat',k%2 ? .035 : .055);
    }
    for(let k=0;k<4;k++) {
      synth(start+k*beat,.42,chord[0]-12+(k===3?12:0),.12,0,'bass');
      drum(start+k*beat,k%2 ? 'snare' : 'kick',(k%2 ? .13 : .19)*(b===1 ? .65 : 1));
    }
  }
  if(b>=2 && b<11) melody[b%4].forEach((n,k)=>{
    if(n) synth(start+k*.25,.55,n,.105,.12,'pluck');
  });
}
let peak=0;
for(let i=0;i<count;i++) {
  const t=i/rate, fade=Math.max(0,Math.min(1,t/.18,(duration-t)/1.15));
  left[i]*=fade; right[i]*=fade;
  peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
}
const out=Buffer.alloc(44+count*4);
out.write('RIFF',0); out.writeUInt32LE(out.length-8,4); out.write('WAVEfmt ',8);
out.writeUInt32LE(16,16); out.writeUInt16LE(1,20); out.writeUInt16LE(2,22);
out.writeUInt32LE(rate,24); out.writeUInt32LE(rate*4,28); out.writeUInt16LE(4,32);
out.writeUInt16LE(16,34); out.write('data',36); out.writeUInt32LE(count*4,40);
const gain=.88/peak;
for(let i=0;i<count;i++) {
  out.writeInt16LE(Math.round(left[i]*gain*32767),44+i*4);
  out.writeInt16LE(Math.round(right[i]*gain*32767),46+i*4);
}
const dir=path.join(__dirname,'../assets/audio');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'intro-2210.wav'),out);
process.stdout.write('Rendered intro-2210.wav\n');
