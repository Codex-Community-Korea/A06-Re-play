// Quiet piano for Doyun and a bright, playful arrangement for Harin.
const fs=require('node:fs');
const path=require('node:path');
const rate=44100, seconds=24, count=rate*seconds, tau=Math.PI*2;
const dir=path.join(__dirname,'../assets/audio');
fs.mkdirSync(dir,{recursive:true});
function renderRoom(night){
  const L=new Float32Array(count), R=new Float32Array(count);
  let seed=night?771:2210;
  function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
  function add(i,v,pan=0){
    i=((i%count)+count)%count;
    L[i]+=v*Math.sqrt((1-pan)/2); R[i]+=v*Math.sqrt((1+pan)/2);
  }
  function tone(start,len,midi,vol,pan,kind){
    const f=440*2**((midi-69)/12), off=Math.round(start*rate);
    for(let j=0;j<len*rate;j++){
      const t=j/rate, p=tau*f*t;
      let v,env;
      if(kind==='bed'){
        env=Math.min(1,t/.38,(len-t)/.45);
        v=(Math.sin(p)+.22*Math.sin(p*1.002)+.16*Math.sin(2*p))/1.38;
      }else if(kind==='keys'){
        env=Math.min(1,t/.007,(len-t)/.1)*Math.exp(-t*3.1);
        v=Math.sin(p)+.36*Math.sin(2*p)*Math.exp(-t*4)+.13*Math.sin(3*p)*Math.exp(-t*7);
      }else{
        env=Math.min(1,t/.022,(len-t)/.12)*Math.exp(-t*2);
        v=Math.sin(p+.55*Math.sin(p*2)*Math.exp(-t*4))+.12*Math.sin(3*p)*Math.exp(-t*6);
      }
      const a=v*env*vol;
      add(off+j,a,pan);
      if(kind!=='bed'){
        add(off+j+Math.round(rate*.28),a*.22,-pan);
        add(off+j+Math.round(rate*.56),a*.09,pan);
      }
    }
  }
  let filtered=0;
  for(let i=-1500;i<count;i++){
    const n=noise(); filtered+=.04*(n-filtered);
    if(i>=0) add(i,filtered*.035+(n-filtered)*.003,-.3);
  }
  // A shared motif represents their shared identity.
  const chords=night
    ? [[53,57,60,64],[48,55,60,64],[50,57,62,65],[46,53,58,62]]
    : [[50,57,60,64],[46,53,57,62],[43,50,53,57],[48,55,59,62]];
  const tune=night
    ? [[74,77,76,0,72,69,72,0],[76,0,72,74,76,77,0,79],
       [77,74,0,72,74,77,76,0],[74,72,70,0,72,74,0,72]]
    : [[74,0,77,0,76,0,0,69],[70,0,74,0,72,0,69,0],
       [67,0,70,0,69,0,65,0],[72,0,0,71,69,0,67,0]];
  for(let b=0;b<12;b++){
    const t=b*2, chord=chords[b%4];
    chord.forEach((n,k)=>tone(t,2.3,n,night?.013:.022,[-.65,-.2,.2,.65][k],'bed'));
    tone(t,1.7,chord[0]-12,night?.025:.04,0,'bed');
    if(night){
      // Alternating bass and offbeat mallets give the room a buoyant pulse.
      for(const pos of [0,1])
        tone(t+pos,.42,chord[0]+(pos?7:0),.075,0,'keys');
      for(const pos of [.25,.75,1.25,1.75])
        tone(t+pos,.28,chord[1+(Math.floor(pos*4)%3)]+12,.033,pos<1?-.55:.55,'bell');
    }else{
      for(const pos of [0,1.15])
        tone(t+pos,.85,chord[pos?2:1]+12,.024,pos?.4:-.4,'keys');
    }
    tune[b%4].forEach((n,k)=>{
      if(n) tone(t+k*.25+(night && k%2===1 ? .035 : 0),night?.38:.85,n,
        night?.07:.06,night?-.15:.12,night?'bell':'keys');
    });
  }
  let peak=0;
  for(let i=0;i<count;i++) peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
  const out=Buffer.alloc(44+count*4);
  out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);
  out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);
  out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*4,28);out.writeUInt16LE(4,32);
  out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(count*4,40);
  for(let i=0;i<count;i++){
    out.writeInt16LE(Math.round(L[i]/peak*.8*32767),44+i*4);
    out.writeInt16LE(Math.round(R[i]/peak*.8*32767),46+i*4);
  }
  fs.writeFileSync(path.join(dir,night?'harin-room-loop.wav':'doyun-room-loop.wav'),out);
}
renderRoom(false);
renderRoom(true);
process.stdout.write('Rendered both room loops\n');
