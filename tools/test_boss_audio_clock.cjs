
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r\n/g,'\n');
let source=html.slice(html.indexOf('<script>')+8,html.indexOf('</script>'));
source=source.replace('    requestAnimationFrame(loop);\n  })();',
  '    globalThis.testClock={setMode,bossSongMs,state};\n    requestAnimationFrame(loop);\n  })();');
let clock=1000,track;
class AudioStub{
  constructor(src){this.src=src;this.currentTime=0;this.handlers={};track=this;}
  addEventListener(name,fn){this.handlers[name]=fn;}
  play(){this.handlers.playing?.();return Promise.resolve();}
  pause(){}
}
const box={document:{getElementById:()=>({width:960,height:540,getContext:()=>({}),addEventListener(){}})},
  window:{addEventListener(){}},Image:class {},Audio:AudioStub,
  performance:{now:()=>clock},requestAnimationFrame(){}};
vm.runInNewContext(source,box);
const g=box.testClock;
g.setMode('boss');
assert.match(track.src,/boss-orchestral\.wav$/);
track.currentTime=2.5;assert.equal(g.bossSongMs(),2500);
g.setMode('pause');clock+=10000;assert.equal(g.bossSongMs(),2500);
g.setMode('boss');assert.equal(g.bossSongMs(),2500);
track.currentTime=26.6;g.bossSongMs();
track.currentTime=.05;assert(Math.abs(g.bossSongMs()-(64*60000/144+50))<.01);
g.setMode('ending');assert.equal(g.bossSongMs(),0);
console.log('PASS: audio playhead, pause, resume and loop clock');
