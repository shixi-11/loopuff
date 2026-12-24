import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountArcadeLearning} from '../src/arcade-learning-ui.js';
import {arcadeLearningSteps} from '../src/arcade-learning.js';
const catalog=JSON.parse(readFileSync(new URL('../public/locales/zh.json',import.meta.url)));
function fixture(initialStep='run',save=()=>true){
 const descriptors=new Map(['document','requestAnimationFrame','cancelAnimationFrame','matchMedia'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 let serial=0;const queue=new Map(),context=new Proxy({},{get:(obj,key)=>obj[key]??(()=>{})});Object.assign(globalThis,{document:{hidden:false},matchMedia:()=>({matches:false}),requestAnimationFrame:callback=>{queue.set(++serial,callback);return serial;},cancelAnimationFrame:id=>queue.delete(id)});
 const nodes=new Map(),handlers={},root={innerHTML:'',addEventListener(k,v){handlers[k]=v;},removeEventListener(k){delete handlers[k];},querySelector(selector){if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',hidden:false,disabled:false,dataset:{},value:'',setAttribute(){},focus(){},scrollIntoView(){},getContext:()=>context});return nodes.get(selector);}};
 const visited=[],model={drafts:{'start-decide':'1.log()'}},view=mountArcadeLearning(root,{text:catalog.arcadeLearning,pathText:catalog.learningPaths,games:catalog.handheld.games,states:catalog.handheld,errors:catalog.ui,model,initialStep,urls:{guide:'/guide',advance:'/advance',play:'/play',step:id=>'/start/'+id+'/'},onSelect:id=>visited.push(id),onChange:save,reduced:{matches:true}});
 return {root,model,visited,edit(value){handlers.input({target:{id:'arcade-lesson-editor',value}});},click(action){handlers.click({target:{closest:()=>({dataset:{arcadeLesson:action}})}});},run(){handlers.submit({target:{id:'arcade-lesson-form'},preventDefault(){}});},select(value){handlers.click({target:{closest:()=>({dataset:{learnStep:value}})},preventDefault(){}});},close(){view.dispose();for(const[key,descriptor]of descriptors)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}};
}

test('running a worked example produces real output without passing or replacing the learner draft',()=>{
 let writes=0;const f=fixture('run',()=>{writes++;return true;});try{
  f.edit('18.log()');const before=JSON.stringify(f.model.drafts),count=writes;
  f.click('example');assert.match(f.root.querySelector('[data-learning-example-result]').innerHTML,/>3<\/output>/);
  assert.equal(JSON.stringify(f.model.drafts),before);assert.equal(writes,count);
  assert.equal(f.root.querySelector('[data-arcade-lesson-status]').dataset.passed,'false');
  f.select('score');f.click('example');assert.match(f.root.querySelector('[data-learning-example-result]').innerHTML,/>0<\/span><\/td><td><output dir="ltr">3<[\s\S]*>9<\/span><\/td><td><output dir="ltr">5</);
  assert.equal(f.model.drafts['arcade-score-checked'],undefined);
 }finally{f.close();}
});

test('the result area asks for a guess first, then shows the result with its explanation, never an empty placeholder',async()=>{
 const t=catalog.arcadeLearning,f=fixture();try{
  const result=f.root.querySelector('[data-arcade-lesson-result]'),reflection=f.root.querySelector('[data-learning-reflection]');
  assert.ok(result.innerHTML.includes(t.predictTitle));assert.ok(!result.innerHTML.includes('<output'));assert.equal(reflection.hidden,true);
  f.run();await f.model.arcadeSavePromise;assert.match(result.innerHTML,/>7<\/output>/);assert.equal(reflection.hidden,false);assert.match(reflection.innerHTML,/<code dir="ltr">\.log\(\)<\/code>/);
  assert.equal(f.root.querySelector('[data-arcade-lesson="next"]').hidden,false);
  assert.equal(f.model.drafts['start-run-checked'],'7.log()');f.edit('8.log()');assert.equal(reflection.hidden,true);assert.ok(result.innerHTML.includes(t.predictTitle));
 }finally{f.close();}
});
test('every exercise is a link of its own, and opening one reports it once',()=>{
 const f=fixture('repair');try{const track=()=>f.root.querySelector('[data-start-track]').innerHTML;
  assert.equal((track().match(/<a /g)||[]).length,arcadeLearningSteps.length);assert.match(track(),/href="\/start\/repair\/" data-learn-step="repair" data-name="[^"]+" aria-current="step"/);
  f.select('strategy');assert.deepEqual(f.visited,['strategy']);assert.match(track(),/data-learn-step="strategy" data-name="[^"]+" aria-current="step"/);
  f.select('strategy');assert.deepEqual(f.visited,['strategy']);f.select('foreign');assert.deepEqual(f.visited,['strategy']);
 }finally{f.close();}
});
test('all five scores stay in view after one run',async()=>{
 const f=fixture('score');try{f.run();await f.model.arcadeSavePromise;const html=f.root.querySelector('[data-arcade-lesson-result]').innerHTML;
  assert.equal((html.match(/data-passed="true"/g)||[]).length,2);assert.equal((html.match(/data-passed="false"/g)||[]).length,3);
 }finally{f.close();}
});
test('pause and finish remain distinct visible states, with actual movement and shot feedback',async()=>{
 const f=fixture('finish');try{f.run();await f.model.arcadeSavePromise;const result=f.root.querySelector('[data-arcade-lesson-result]').innerHTML;assert.ok(result.includes(catalog.handheld.paused));assert.equal(f.root.querySelector('[data-arcade-lesson-status]').dataset.passed,'false');
  f.edit('finish()');f.run();await f.model.arcadeSavePromise;assert.equal(f.root.querySelector('[data-arcade-lesson-status]').dataset.passed,'true');
  f.select('control');f.edit(arcadeLearningSteps.find(s=>s.id==='control').example);f.run();await f.model.arcadeSavePromise;assert.match(f.root.querySelector('[data-arcade-lesson-result]').innerHTML,/72 <svg[^]*?<\/svg> 79/);
 }finally{f.close();}
});
test('syntax errors show the source position and a visible marked excerpt, not a dangling prompt',async()=>{
 const f=fixture('repair');try{f.run();await f.model.arcadeSavePromise;assert.match(f.root.querySelector('[data-arcade-lesson-status]').innerHTML,/7/);const excerpt=f.root.querySelector('[data-arcade-lesson-error]');assert.equal(excerpt.hidden,false);assert.match(excerpt.innerHTML,/<mark>/);assert.match(excerpt.innerHTML,/7\.log\(/);
 }finally{f.close();}
});
test('last-step success offers real exits without falsely claiming every exercise is complete',async()=>{
 const f=fixture('strategy');try{f.edit(arcadeLearningSteps.at(-1).example);f.run();await f.model.arcadeSavePromise;assert.equal(f.root.querySelector('[data-arcade-lesson-complete]').hidden,false);assert.equal(f.root.querySelector('[data-arcade-lesson-all]').hidden,true);assert.equal(f.model.drafts['start-decide'],'1.log()');
  f.edit('drop()');assert.equal(f.root.querySelector('[data-arcade-lesson-complete]').hidden,true);assert.equal(f.model.drafts['arcade-strategy-checked'],undefined);
 }finally{f.close();}
});
test('failed persistence blocks continuation while retaining the submitted draft',async()=>{
 const f=fixture('run',()=>false);try{f.run();await f.model.arcadeSavePromise;assert.equal(f.root.querySelector('[data-arcade-lesson="next"]').disabled,true);assert.equal(f.root.querySelector('[data-arcade-lesson-save]').textContent,catalog.arcadeLearning.saveError);assert.equal(f.model.drafts['start-run-checked'],'7.log()');}finally{f.close();}
});
