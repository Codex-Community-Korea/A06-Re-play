
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r\n/g,'\n');
let source=html.slice(html.indexOf('<script>')+8,html.indexOf('</script>'));
const marker='    requestAnimationFrame(loop);\n  })();';
assert(source.includes(marker),'Game entry point missing');
source=source.replace(marker,'    globalThis.gameTest={state,nearestObject,update,render,setMode,resetGame,bossZoom};\n'+marker);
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
function dialogue(){let guard=20;while(s.mode==='dialogue'&&guard-->0)key('KeyE');assert(guard>0);}
function interact(x,y){at(x,y);key('KeyE');}
function solveLights(){
  assert.equal(s.mode,'roomPowerIntro');
  for(let i=0;i<3;i++){
    assert.equal(s.roomPowerIntro.index,i);
    g.render();
    key('Space');key('Space');
  }
  assert.equal(s.mode,'roomChallenge');
  g.render();
  const order=Array.from(s.lightChallenge.order);
  for(const letter of order)key('Key'+letter);
  assert.equal(s.mode,'dialogue');
  assert.equal(s.dialogue.lines[0],'! 불이 들어온 것 같다.');
  dialogue();
  assert.equal(s.mode,'explore');
}
g.resetGame();g.setMode('explore');
// The alley uses the visible pavement strip, including when keys are held.
events.keydown({code:'ArrowUp',preventDefault(){}});
for(let i=0;i<100;i++)g.update(.033,clock);
events.keyup({code:'ArrowUp'});
assert.equal(s.player.y,490,'Cannot walk up into the buildings');
events.keydown({code:'ArrowDown',preventDefault(){}});
for(let i=0;i<100;i++)g.update(.033,clock);
events.keyup({code:'ArrowDown'});
assert.equal(s.player.y,532,'Cannot walk off the bottom of the pavement');
at(160,505);
interact(830,505);transition();
assert.equal(s.location,'apartmentExterior');
interact(465,450);transition();
assert.equal(s.location,'corridor');
at(145,410);
assert.equal(g.nearestObject(),null,'Stairs must be disabled before clues');
key('KeyE');assert.equal(s.mode,'explore');
interact(350,414);dialogue();assert(s.clues.has('east'));
interact(680,414);dialogue();assert(s.clues.has('west'));
interact(480,410);transition();solveLights();
interact(355,360);dialogue();assert(s.clues.has('clock'));
interact(890,470);transition();
interact(850,410);transition();solveLights();
interact(635,360);assert.equal(s.clues.size,4);dialogue();
interact(88,470);transition();
at(235,410);assert.equal(g.nearestObject(),null,'Outside exit must be disabled after clues');
at(145,410);assert.equal(g.nearestObject().label,'계단으로 8층 올라가기');
key('KeyE');transition();assert.equal(s.location,'archiveHall');
interact(850,405);transition();assert.equal(s.location,'archive');assert.equal(s.mode,'dialogue');
dialogue();assert.equal(s.mode,'boss');g.render();
assert.equal(g.bossZoom(),1);
clock+=850;
assert.ok(Math.abs(g.bossZoom()-1.12)<.0001,'Boss camera should finish its zoom');
key('KeyP');assert.equal(s.mode,'pause');clock+=5000;key('KeyP');assert.equal(s.mode,'boss');
for(let i=0;i<10;i++){clock=s.boss.nextBeat;key(s.boss.notes[s.boss.index]);}
assert.equal(s.mode,'ending');assert(s.bossDefeated);g.render();
console.log('PASS: exploration, four clues, stair gating, 8F door, boss and ending');


