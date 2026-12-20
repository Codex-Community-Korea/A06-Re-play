const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, '게임 스크립트가 있어야 합니다.');
let now = 10000;
const listeners = {};
const playedTracks = [];
class TestAudio {
  constructor(src) { this.src=src; this.paused=true; }
  play() { this.paused=false; playedTracks.push(this.src); return Promise.resolve(); }
  pause() { this.paused=true; }
}
const canvas = {
  width: 960, height: 540,
  getContext: () => ({}),
  addEventListener: (name, fn) => { listeners['canvas:' + name] = fn; }
};
const sandbox = {
  Audio: TestAudio,
  Image: class { constructor() { this.complete = false; this.naturalWidth = 0; } },
  document: { getElementById: () => canvas },
  window: { addEventListener: (name, fn) => { listeners[name] = fn; } },
  performance: { now: () => now },
  requestAnimationFrame: () => {}
};
// 테스트에서만 내부 상태에 접근합니다. 게임 파일은 변경하지 않습니다.
const instrumented = script.replace(/\}\)\(\);\s*$/, 'globalThis.testGame = { state, update, enterLocation, applyLocation, resetGame }; })();');
assert.notEqual(instrumented, script, '게임 초기화 구조를 확인하세요.');
vm.runInNewContext(instrumented, sandbox, { timeout: 2000 });
const { state, update } = sandbox.testGame;
function press(code) {
  listeners.keydown({ code, preventDefault() {} });
  listeners.keyup({ code });
}
function finishDialogue() {
  let limit = 20;
  while (state.mode === 'dialogue' && limit-- > 0) press('KeyE');
  assert.notEqual(state.mode, 'dialogue');
}
sandbox.testGame.resetGame();
assert.equal(state.mode,'intro');
for(let i=0;i<20 && state.mode==='intro';i++) press('Space');
assert.equal(state.mode,'explore');
for(const [location,x] of [['doyunRoom',355],['harinRoom',625]]) {
  sandbox.testGame.applyLocation(location,145);
  assert.equal(state.mode,'roomChallenge');
  let c=state.lightChallenge;
  assert.equal(c.buttons.length,8);
  assert.equal(c.duration,12000);
  assert.equal(c.buttons.at(-1).x,x);
  assert.equal(c.buttons.at(-1).letter,c.order.at(-1));
  const wrong=['A','S','W','D'].find(k=>k!==c.order[0]);
  press('Key'+wrong);
  assert.equal(c.failed,true);
  press('Enter');
  c=state.lightChallenge;
  assert.equal(c.failed,false);
  for(const letter of [...c.order]) press('Key'+letter);
  assert.equal(state.mode,'explore');
  assert.equal(state.roomLights[location].hintX,x);
  sandbox.testGame.applyLocation(location,145);
  assert.equal(state.mode,'explore');
}
sandbox.testGame.applyLocation('doyunRoom',355);
state.player.y=360;
press('KeyE');
assert.equal(state.mode,'dialogue');
finishDialogue();
assert.ok(state.clues.has('clock'));
sandbox.testGame.applyLocation('harinRoom',635);
state.player.y=360;
press('KeyE');
assert.equal(state.mode,'dialogue');
finishDialogue();
assert.ok(state.clues.has('signal'));
for(const [x,clue] of [[350,'east'],[680,'west']]) {
  sandbox.testGame.applyLocation('corridor',x);
  state.player.y=414;
  press('KeyE');
  assert.equal(state.mode,'dialogue');
  finishDialogue();
  assert.ok(state.clues.has(clue));
}
press('Tab');
assert.equal(state.mode,'evidence');
press('Tab');
press('KeyP');
assert.equal(state.mode,'pause');
press('KeyP');
sandbox.testGame.applyLocation('alley',760);
update(0,now);
assert.equal(state.mode,'combat');
for(const key of [...state.combat.pattern]) press(key);
assert.ok(state.enemyDefeated);
finishDialogue();
sandbox.testGame.applyLocation('corridor',480);
state.player.y=410;
press('KeyE');
assert.equal(state.mode,'puzzle');
for(const digit of '2210') press('Digit'+digit);
assert.ok(state.puzzle.solved);
press('KeyE');
now+=600;
update(0,now);
assert.equal(state.mode,'boss');
for(const key of [...state.boss.notes]) {
  now=state.boss.nextBeat;
  press(key);
}
assert.equal(state.mode,'ending');
press('Enter');
assert.equal(state.mode,'intro');
process.stdout.write('조명 및 단서 점검 통과\n');
