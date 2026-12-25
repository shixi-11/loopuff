import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from '../src/runner.js';
import { walkOutcome, snakeCells, mountSnakeWalk } from '../src/snake-walk.js';
test('actual code output moves the snake; distinct programs can reach the fruit',()=>{
  for(const source of ['(2 + 4).log()','(1 + 5).log()','let n = 3; (n + n).log()']){
    assert.deepEqual(walkOutcome(run(source).logs,6),{valid:true,distance:6,target:6,landed:true,direction:'landed'});
  }
  assert.equal(walkOutcome(run('(2 + 2).log()').logs,6).direction,'short');
  assert.equal(walkOutcome(run('(4 + 5).log()').logs,6).direction,'long');
});
test('ambiguous or unsupported outputs never become a successful movement',()=>{
  for(const logs of [[],['6','6'],['-1'],['1.5'],['13'],['six'],['Infinity']])assert.equal(walkOutcome(logs,6).valid,false);
  assert.equal(walkOutcome(['0'],6).direction,'short');
});
test('the snake stays in one piece and grows by one cell after eating',()=>{
  for(let steps=0;steps<=12;steps++)for(const ate of [false,true]){
    if(ate&&!steps)continue; // there is always at least one step to the fruit
    const body=snakeCells(steps,ate);
    assert.equal(body.length,ate?6:5);assert.deepEqual(body[0],[steps,0]);
    for(let i=1;i<body.length;i++)assert.equal(Math.abs(body[i][0]-body[i-1][0])+Math.abs(body[i][1]-body[i-1][1]),1);
    assert.ok(body.every(([x,y])=>x>=-3&&(y===0||y===1)));
  }
});
test('the walk ends on the exact cell, reports it, and stops when the page closes',t=>{
  const saved=new Map(),timers=new Map();let id=0;
  const set=(name,value)=>{saved.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});};
  t.after(()=>{for(const [name,d] of saved){if(d)Object.defineProperty(globalThis,name,d);else delete globalThis[name];}});
  const ctx=new Proxy({}, {get:(o,name)=>o[name]||(()=>{}),set:()=>true}),canvas=()=>({style:{},getContext:()=>ctx});
  set('document',{createElement:canvas});set('devicePixelRatio',1);set('ResizeObserver',class{observe(){}disconnect(){}});
  set('setTimeout',cb=>{timers.set(++id,cb);return id;});set('clearTimeout',n=>timers.delete(n));
  const status={},board=canvas(),root={clientWidth:800,dataset:{},querySelector:s=>s==='canvas'?board:status};
  const text={ready:'ready {n}',running:'run {n}',landed:'ate {n}',short:'short {n}',long:'long {n}',invalid:'bad',codeError:'error'};
  const reduced={matches:false,addEventListener(){},removeEventListener(){}};
  const tick=()=>{const all=[...timers.values()];timers.clear();all.forEach(cb=>cb());};
  const lab=mountSnakeWalk(root,{target:4,text,reduced});assert.equal(status.textContent,'ready 4');
  lab.play(['4']);assert.equal(status.textContent,'run 4');
  for(let i=0;i<3;i++)tick();
  assert.equal(status.textContent,'run 4');tick();
  assert.equal(status.textContent,'ate 4');assert.equal(timers.size,0);assert.equal(root.dataset.outcome,'landed');
  lab.play(['0']);tick();assert.equal(status.textContent,'short 0');
  lab.play(['six']);assert.equal(status.textContent,'bad');assert.equal(root.dataset.outcome,undefined);
  reduced.matches=true;lab.play(['7']);assert.equal(status.textContent,'long 7');assert.equal(timers.size,0);
  reduced.matches=false;lab.play(['3']);lab.dispose();assert.equal(timers.size,0);
});
