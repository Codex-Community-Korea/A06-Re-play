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
const instrumented = script.replace(/\}\)\(\);\s*$/, 'globalThis.testGame = { state, update, enterLocation }; })();');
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
press('Enter');
assert.equal(state.mode, 'explore');
listeners.keydown({code:'ArrowRight',preventDefault(){}});
update(.033, now);
listeners.keyup({code:'ArrowRight'});
assert.ok(playedTracks.some(src=>src.startsWith('assets/audio/footsteps/wet-')));
const stepsBefore=playedTracks.filter(src=>src.includes('/footsteps/')).length;
update(.033, now);
assert.equal(playedTracks.filter(src=>src.includes('/footsteps/')).length,stepsBefore);
state.location='doyunRoom';
update(0, now);
assert.equal(playedTracks.at(-1), 'assets/audio/doyun-room-loop.wav');
state.location='corridor';
update(0, now);
state.location='harinRoom';
update(0, now);
assert.equal(playedTracks.at(-1), 'assets/audio/harin-room-loop.wav');
for (const [location,x] of [['doyunRoom',355],['doyunRoom',630],['harinRoom',345],['harinRoom',625]]) {
  state.location=location;
  state.player.x = x;
  press('KeyE');
  assert.equal(state.mode, 'dialogue');
  finishDialogue();
}
assert.equal(state.clues.size, 4);
press('Tab');
assert.equal(state.mode, 'evidence');
press('Tab');
assert.equal(state.mode, 'explore');
state.location='alley';
state.player.x = 760;
update(0, now);
assert.equal(state.mode, 'combat');
for (const key of [...state.combat.pattern]) press(key);
assert.equal(state.enemyDefeated, true);
finishDialogue();
state.location='corridor';
state.player.x = 480;
press('KeyE');
assert.equal(state.mode, 'puzzle');
for (const digit of '2210') press('Digit' + digit);
assert.equal(state.puzzle.solved, true);
press('KeyE');
assert.equal(state.mode, 'boss');
const notes = [...state.boss.notes];
for (const key of notes) {
  now = state.boss.nextBeat;
  press(key);
}
assert.equal(state.mode, 'ending');
assert.equal(state.boss.hit, notes.length);
press('Enter');
assert.equal(state.mode, 'explore');
assert.equal(state.clues.size, 0);
press('KeyP');
assert.equal(state.mode, 'pause');
press('KeyP');
assert.equal(state.mode, 'explore');
// First entry requires restoring the lights, and a failed attempt can be retried.
sandbox.testGame.enterLocation('doyunRoom',145);
assert.equal(state.mode,'roomChallenge');
let challenge=state.lightChallenge;
assert.equal(challenge.buttons.find(b=>b.letter===challenge.order.at(-1)).x,355);
const first=state.lightChallenge.order[0];
press('Key'+(['A','S','W','D'].find(k=>k!==first)));
assert.equal(state.lightChallenge.failed,true);
press('Enter');
assert.equal(state.lightChallenge.failed,false);
const order=[...state.lightChallenge.order];
for(const letter of order) press('Key'+letter);
assert.equal(state.mode,'explore');
sandbox.testGame.enterLocation('harinRoom',145);
challenge=state.lightChallenge;
assert.equal(challenge.buttons.find(b=>b.letter===challenge.order.at(-1)).x,625);
assert.ok(state.roomLights.doyunRoom);
sandbox.testGame.enterLocation('corridor',135);
sandbox.testGame.enterLocation('doyunRoom',145);
assert.equal(state.mode,'explore');
process.stdout.write('게임 진행 점검 통과\n');
