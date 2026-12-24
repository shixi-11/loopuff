import test from 'node:test';
import assert from 'node:assert/strict';
import {messageSteps,inspectMessage} from '../src/message-learning.js';
import {drawMailbox} from '../src/mailbox-scene.js';
import {run} from '../src/runner.js';
import {parseRoute,routeUrl} from '../src/routing.js';

const start=messageSteps[0].starter,kinds=report=>report.run.beats.map(beat=>beat.kind);
test('a receive may be written before its send and never blocks what follows',()=>{
 assert.deepEqual(run('let mailbox\n?(letter <- mailbox) letter.log()\nmailbox ! 7').logs,['7']);
 assert.deepEqual(run('let mailbox\nmailbox ! 7\n?(letter <- mailbox) letter.log()\n1.log()').logs,['1','7']);
 const idle=run('let mailbox\n?(letter <- mailbox) letter.log()\n1.log()');assert.deepEqual([idle.logs,idle.waiting],[['1'],1]);
 assert.deepEqual(run('let m\nm ! 1\nm ! 2\n?(a <- m) a.log()').logs,['1']);
});
test('a receive body cannot leave the loop around it',()=>assert.throws(()=>run('let m\nfor i in [1, 2] { ?(a <- m) break }'),{code:'syntax'}));
test('every step starts unfinished and its solution passes',()=>{
 for(const step of messageSteps){assert.equal(inspectMessage(step.id,step.starter).ok,false);assert.equal(inspectMessage(step.id,step.solution).ok,true);for(const part of step.parts)assert.ok(step.example.includes(part));}
});
test('the picture follows the recorded run',()=>{
 const sent=inspectMessage('send',start+'mailbox ! 7');assert.deepEqual(kinds(sent),['send','receive','log']);
 assert.equal((start+'mailbox ! 7').slice(sent.run.beats[0].start,sent.run.beats[0].end),'mailbox ! 7');
 const spare=inspectMessage('send',start+'mailbox ! 7\nmailbox ! 8');assert.equal(spare.ok,true);assert.deepEqual(spare.run.state.box,['8']);
});
test('each way of missing the goal gets its own answer',()=>{
 for(const [source,outcome] of [[start,'waiting'],[start+'mailbox ! 9','wrong'],['let mailbox\nmailbox ! 7','unread'],['7.log()','shortcut'],['let mailbox\n?(letter <- mailbox) 7.log()\nmailbox ! 3','wrong'],['let mailbox\n?(letter <- mailbox) 1\nmailbox ! 7','silent'],['let mailbox','nothing'],[start+'mailbox !','error']])assert.equal(inspectMessage('send',source).outcome,outcome,source);
});
test('every moment of a run can be drawn',()=>{
 const ctx=new Proxy({},{get:(target,key)=>key in target?target[key]:()=>{},set:(target,key,value)=>{target[key]=value;return true;}});
 for(const source of [start,start+'mailbox ! 7',start+'mailbox ! -12345678',start+'mailbox ! 9'])for(const still of [false,true]){const {run:play}=inspectMessage('send',source);drawMailbox(ctx,{},play,null,0,['7'],still);for(let at=0;at<play.length+4000;at+=170)drawMailbox(ctx,{},play,at,at,['7'],still);assert.equal(drawMailbox(ctx,{},play,Infinity,0,['7'],still).done,true);}
});
test('message lessons have clean addresses',()=>{
 assert.deepEqual(parseRoute('/games/loopuff/zh/guide/messages/send/'),{locale:'zh',view:'messages',step:'send'});
 assert.equal(routeUrl('https://x.test/games/loopuff/zh/guide/?a=1','ja','messages','send').pathname,'/games/loopuff/ja/guide/messages/send/');
 assert.equal(parseRoute('/zh/guide/messages/nope/'),null);
});
