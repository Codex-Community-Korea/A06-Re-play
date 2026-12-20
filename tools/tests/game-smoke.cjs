const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replaceAll('\r', '');
const script = html.replaceAll('\r', '').slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
let now = 10000;
const listeners = {};
class TestAudio {
  constructor(src) { this.src=src; this.currentTime=0; this.handlers={}; }
  addEventListener(name, fn) { this.handlers[name]=fn; }
  play() { this.handlers.playing?.(); return Promise.resolve(); }
  pause() {}
}
const canvas = { width:960, height:540, style:{}, getContext:()=>({}), addEventListener() {} };
const sandbox = {
  Audio:TestAudio,
  Image:class { constructor() { this.complete=false; this.naturalWidth=0; } },
  document:{getElementById:()=>canvas},
  window:{addEventListener:(name,fn)=>{listeners[name]=fn;}},
  performance:{now:()=>now}, requestAnimationFrame() {}
};
const entry='    requestAnimationFrame(loop);\n  })();';
const instrumented=script.replace(entry,'    globalThis.testGame={state,resetGame,applyLocation,update};\n'+entry);
assert.notEqual(instrumented,script);
vm.runInNewContext(instrumented,sandbox,{timeout:2000});
const {state,resetGame,applyLocation,update}=sandbox.testGame;
function press(code) {
  listeners.keydown({code,repeat:false,preventDefault() {}});
  listeners.keyup({code});
}
resetGame();
assert.equal(state.mode,'intro');
for(let i=0;i<30&&state.mode==='intro';i++)press('Space');
assert.equal(state.mode,'explore');
for(const location of ['doyunRoom','harinRoom']) {
  applyLocation(location,145);
  assert.equal(state.mode,'roomPowerIntro');
  for(let i=0;i<20&&state.mode==='roomPowerIntro';i++)press('Space');
  assert.equal(state.mode,'roomChallenge');
  let challenge=state.lightChallenge;
  const wrong=['A','S','W','D'].find(k=>k!==challenge.order[0]);
  press('Key'+wrong);assert.equal(challenge.failed,true);
  press('Enter');challenge=state.lightChallenge;
  for(const letter of [...challenge.order])press('Key'+letter);
  assert.equal(state.mode,'dialogue');
  press('KeyE');assert.equal(state.mode,'dialogue');
  press('Space');assert.equal(state.mode,'explore');
  assert.ok(state.roomLights[location]);
  update(0,now);
}
console.log('PASS: game startup and both lighting challenges');
