
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r\n/g,'\n');
let source=html.slice(html.indexOf('<script>')+8,html.indexOf('</script>'));
const marker='    requestAnimationFrame(loop);\n  })();';
assert(source.includes(marker),'Game entry point missing');
source=source.replace(marker,'    globalThis.gameTest={state,nearestObject,update,render,setMode,resetGame,bossZoom,bossSongMs,BOSS_CHART,BOSS_BEAT_MS,bossNoteX,canMoveVertically,bossFallFrameIndex,BOSS_DOWN_DURATION,BOSS_AWAKEN_MS,BOSS_AWAKENED_CHART,bossStaggerMax};\n'+marker);
let clock=1000;
const events={};
const gradient={addColorStop(){}};
const ctx=new Proxy({},{
  get(o,k){if(k in o)return o[k];if(k==='measureText')return t=>({width:String(t).length*8});if(String(k).startsWith('create')&&String(k).includes('Gradient'))return ()=>gradient;return ()=>{};},
  set(o,k,v){o[k]=v;return true;}
});
const canvas={width:960,height:540,style:{},getContext:()=>ctx,addEventListener(){},getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})};
const sandbox={
  document:{getElementById:()=>canvas},
  window:{addEventListener:(name,fn)=>{events[name]=fn;}},
  Image:class {constructor(){this.complete=true;this.naturalWidth=100;this.naturalHeight=100;}},
  performance:{now:()=>clock},
  requestAnimationFrame(){},
};
vm.runInNewContext(source,sandbox,{filename:'index.html'});
const g=sandbox.gameTest,s=g.state;
function key(code){events.keydown({code,repeat:false,preventDefault(){}});events.keyup({code});}
function at(x,y){s.player.x=x;s.player.y=y;}
function transition(){assert.equal(s.mode,'transition');clock=s.transition.start+s.transition.duration+1;g.update(0,clock);g.render();}
function dialogue(){let guard=40;while(s.mode==='dialogue'&&guard-->0)key('KeyE');assert(guard>0);}
function interact(x,y){at(x,y);key('KeyE');}
function finishPowerIntro(){
  assert.equal(s.mode,'roomPowerIntro');
  const expected=s.location==='harinRoom'
    ? ['이 방도 마찬가지군.','어서 조명 복구를 해보자']
    : ['젠장 아파트에 전기가 나갔다.','조명을 복구해야 단서를 찾을 수 있는데..','최대한 빨리 복구해보자'];
  assert.deepEqual(Array.from(s.roomPowerIntro.lines),expected);
  for(let i=0;i<expected.length;i++){
    assert.equal(s.roomPowerIntro.index,i);g.render();
    key('Enter');key('KeyE');
    assert.equal(s.roomPowerIntro.index,i);
    key('Space');key('Space');
  }
  assert.equal(s.mode,'roomChallenge');
}
function solveLights(){
  if(s.mode==='roomPowerIntro')finishPowerIntro();
  assert.equal(s.mode,'roomChallenge');
  g.render();
  const order=Array.from(s.lightChallenge.order);
  for(const letter of order){
    const challenge=s.lightChallenge;
    key('Key'+letter);
    assert.equal(challenge.flashKind,'success','Correct keys should trigger light pulses');
    assert.notEqual(challenge.flashAt,null);
    if(s.mode==='roomChallenge')g.render();
  }
  assert.equal(s.mode,'dialogue');
  assert.equal(s.dialogue.lines[0],'! 불이 들어온 것 같다.');
  key('Enter');key('KeyE');
  assert.equal(s.mode,'dialogue');
  key('Space');
  assert.equal(s.mode,'explore');
  assert.equal(s.roomLightFlash.location,s.location,'Final light pulse should reach the room');
}
g.resetGame();g.setMode('explore');
events.keydown({code:'ArrowUp',repeat:false,preventDefault(){}});g.update(.1,clock);
events.keyup({code:'ArrowUp'});
assert.equal(s.player.y,505,'Alley stays on the pavement');
interact(830,505);transition();
assert.equal(s.location,'apartmentExterior');
interact(465,450);transition();
assert.equal(s.location,'corridor');
const corridorY=s.player.y;
events.keydown({code:'ArrowUp',repeat:false,preventDefault(){}});g.update(.1,clock);
events.keyup({code:'ArrowUp'});
assert.equal(s.player.y,corridorY,'Vertical movement must be disabled outside rooms');
at(145,410);
assert.equal(g.nearestObject(),null,'Stairs must be disabled before clues');
key('KeyE');assert.equal(s.mode,'explore');
interact(350,414);dialogue();assert(s.clues.has('east'));
interact(680,414);dialogue();assert(s.clues.has('west'));
interact(480,410);transition();
finishPowerIntro();
const wrong=['A','S','W','D'].find(k=>k!==s.lightChallenge.order[0]);
key('Key'+wrong);assert(s.lightChallenge.failed);assert.equal(s.lightChallenge.flashKind,'error');
key('Enter');solveLights();
const roomY=s.player.y;
events.keydown({code:'ArrowUp',repeat:false,preventDefault(){}});g.update(.1,clock);
events.keyup({code:'ArrowUp'});
assert(s.player.y<roomY,'Vertical movement must work in the rooms');
interact(355,360);dialogue();assert(s.clues.has('clock'));
interact(890,470);transition();
interact(850,410);transition();solveLights();
interact(635,360);assert.equal(s.clues.size,4);dialogue();
interact(88,470);transition();
at(235,410);assert.equal(g.nearestObject(),null,'Outside exit must be disabled after clues');
at(145,410);assert.equal(g.nearestObject().label,'계단으로 8층 올라가기');
key('KeyE');transition();assert.equal(s.location,'archiveHall');
interact(850,405);transition();assert.equal(s.location,'archive');assert.equal(s.mode,'dialogue');
assert.equal(s.dialogue.title,'기록실 관리자');
assert.equal(g.nearestObject(),null,'Desk must remain locked before knockdown');
dialogue();assert.equal(s.mode,'boss');g.render();
assert.equal(g.bossZoom(),1);
clock+=850;
assert(Math.abs(g.bossZoom()-1.12)<.0001,'Boss camera should finish its zoom');
const frozen=g.bossSongMs();
key('KeyP');assert.equal(s.mode,'pause');clock+=5000;key('KeyP');assert.equal(s.mode,'boss');
assert.equal(g.bossSongMs(),frozen,'Pause must preserve the song position');
function hitAt(offset){
  clock+=s.boss.nextBeat-g.bossSongMs()+offset;
  key(s.boss.notes[s.boss.index]);
}
hitAt(90);hitAt(90);hitAt(90);
assert.equal(s.boss.combo,3);
assert.equal(s.boss.events.at(-1).kind,'hit');
assert.equal(s.boss.stagger,4,'Third consecutive hit adds a combo bonus');
key(s.boss.notes[s.boss.index]==='ArrowLeft'?'ArrowRight':'ArrowLeft');
assert.equal(s.boss.combo,0);assert.equal(s.boss.feedback,'MISS');
assert.equal(s.boss.events.at(-1).reason,'key');assert.equal(s.boss.events.at(-1).previousCombo,3);
g.render();
clock+=s.boss.nextBeat-g.bossSongMs()+146;g.update(0,clock);
assert.equal(s.boss.combo,0,'A missed note resets the combo');
let guard=12;
while(s.mode==='boss'&&guard-->0)hitAt(0);
assert.equal(s.mode,'bossDown');assert(s.boss.perfect>=3);
assert(s.boss.hit<10,'Perfect timing and combos accelerate knockdown');
assert.deepEqual([0,130,260,390,520,650,1300].map(g.bossFallFrameIndex),[0,1,2,3,4,5,5]);
g.render();clock+=g.BOSS_DOWN_DURATION+1;g.update(0,clock);
assert.equal(s.mode,'bossAwaken');assert.equal(s.boss.phase,2);
assert(!s.bossDefeated);assert.equal(g.nearestObject(),null,'Desk stays locked during awakening');
g.render();clock+=g.BOSS_AWAKEN_MS+1;g.update(0,clock);
assert.equal(s.mode,'boss');assert.equal(g.bossStaggerMax(),22);
assert.equal(s.boss.notes.length,g.BOSS_AWAKENED_CHART.length);
assert(s.boss.notes.length>g.BOSS_CHART.length,'Awakened chart is denser');
g.render();
guard=30;while(s.mode==='boss'&&guard-->0)hitAt(0);
assert.equal(s.mode,'bossDown');assert.equal(s.boss.phase,2);
clock+=g.BOSS_DOWN_DURATION+1;g.update(0,clock);
assert.equal(s.mode,'explore');assert(s.bossDefeated);g.render();
interact(480,455);assert.equal(s.mode,'truth');
for(let page=0;page<6;page++){
  assert.equal(s.truthPage,page);assert.equal(s.truthChars,0);
  clock+=500;g.update(0,clock);assert(s.truthChars>0);g.render();
  if(page===0){
    key('Space');assert(s.truthHoldUntil>clock,'Space completes the current line');
  }else{
    clock+=10000;g.update(0,clock);
  }
  clock+=2500;g.update(0,clock);
}
assert.equal(s.mode,'ending');assert(s.truthRead);g.render();
console.log('PASS: exploration, four clues, stair gating, 8F door, boss and ending');



const score=JSON.parse(fs.readFileSync(path.join(__dirname,'../assets/audio/boss-score.json'),'utf8'));
assert.equal(60000/g.BOSS_BEAT_MS,score.bpm);
assert.equal(g.bossNoteX(1000,1000),480,'A note meets the center line at its audio timestamp');
assert.equal(g.bossNoteX(1000,1000+g.BOSS_BEAT_MS),404,'Notes travel one beat per beat');
assert.equal(g.bossNoteX(1000+g.BOSS_BEAT_MS/2,1000),518,'Half-beat spacing follows the music');
assert.equal(JSON.stringify(Array.from(g.BOSS_CHART,x=>x[0])),JSON.stringify(score.noteBeats));
assert.equal(JSON.stringify(Array.from(g.BOSS_CHART,x=>x[1])),JSON.stringify(score.keys));
console.log('PASS: audio score matches game chart and movement limits');
