import test from 'node:test';
import assert from 'node:assert/strict';
import {messageSteps,inspectMessage} from '../src/message-learning.js';
import {playScene,sceneShots} from '../src/lamp-scene.js';
import {files} from '../src/lamp-art.js';
import {run} from '../src/runner.js';
import {parseRoute,routeUrl} from '../src/routing.js';

const start=messageSteps[0].starter,kinds=report=>report.run.beats.map(beat=>beat.kind);
test('a receive may be written before its send and never blocks what follows',()=>{
 assert.deepEqual(run('let box\n?(mail <- box) mail.log()\nbox ! 7').logs,['7']);
 assert.deepEqual(run('let box\nbox ! 7\n?(mail <- box) mail.log()\n1.log()').logs,['1','7']);
 const idle=run('let box\n?(mail <- box) mail.log()\n1.log()');assert.deepEqual([idle.logs,idle.waiting],[['1'],1]);
 assert.deepEqual(run('let m\nm ! 1\nm ! 2\n?(a <- m) a.log()').logs,['1']);
});
test('a receive body cannot leave the loop around it',()=>assert.throws(()=>run('let m\nfor i in [1, 2] { ?(a <- m) break }'),{code:'syntax'}));
test('every step starts unfinished and its solution passes',()=>{
 for(const step of messageSteps){assert.equal(inspectMessage(step.id,step.starter).ok,false);assert.equal(inspectMessage(step.id,step.solution).ok,true);for(const part of step.parts)assert.ok(step.example.includes(part));}
});
test('the picture follows the recorded run',()=>{
 const sent=inspectMessage('send',start+'box ! 7');assert.deepEqual(kinds(sent),['send','receive','log']);
 assert.equal((start+'box ! 7').slice(sent.run.beats[0].start,sent.run.beats[0].end),'box ! 7');
 const spare=inspectMessage('send',start+'box ! 7\nbox ! 8');assert.equal(spare.ok,true);assert.deepEqual(spare.run.state.box,['8']);
});
test('each way of missing the goal gets its own answer',()=>{
 for(const [source,outcome] of [[start,'waiting'],[start+'box ! 9','wrong'],['let box\nbox ! 7','unread'],['7.log()','shortcut'],['let box\n?(mail <- box) 7.log()\nbox ! 3','wrong'],['let box\n?(mail <- box) 1\nbox ! 7','silent'],['let box','nothing'],[start+'box !','error']])assert.equal(inspectMessage('send',source).outcome,outcome,source);
});
test('every moment of a run can be drawn, and only with layers that exist',()=>{
 const ctx=new Proxy({},{get:(target,key)=>key in target?target[key]:()=>{},set:(target,key,value)=>{target[key]=value;return true;}});
 const images=Object.fromEntries(files.map(file=>[file,{width:128,height:104}]));
 for(const source of [start,start+'box ! 7',start+'box ! -12345678',start+'box ! 9','7.log()','let box','let box\nbox ! 7\nbox ! 8',start+'box !'])for(const still of [false,true]){
  const {run:play}=inspectMessage('send',source);playScene(ctx,images,play,null,0,['7'],still);
  const {length}=sceneShots(play);for(let at=0;at<length+4000;at+=97)playScene(ctx,images,play,at,at,['7'],still);
  assert.equal(playScene(ctx,images,play,Infinity,0,['7'],true).done,true);
 }
});
test('the lamp goes where the message is',()=>{
 const last=source=>sceneShots(inspectMessage('send',source).run).last;
 assert.deepEqual(last(start+'box ! 7'),{state:'taken',value:'7'});assert.equal(last(start).state,'nothing');
 assert.deepEqual(last('let box\nbox ! 7'),{state:'waiting',value:'7'});assert.equal(last(start+'box ! 9').state,'wrong');assert.equal(last(start+'box !').state,'home');
 assert.deepEqual(sceneShots(inspectMessage('send',start+'box ! 7').run).shots.map(shot=>shot.state),['arrive','put','take','taken']);
});
test('message lessons have clean addresses',()=>{
 assert.deepEqual(parseRoute('/games/loopuff/zh/guide/messages/send/'),{locale:'zh',view:'messages',step:'send'});
 assert.equal(routeUrl('https://x.test/games/loopuff/zh/guide/?a=1','ja','messages','send').pathname,'/games/loopuff/ja/guide/messages/send/');
 assert.equal(parseRoute('/zh/guide/messages/nope/'),null);
});
