import test from 'node:test';
import assert from 'node:assert/strict';
import {mailPlan,mailPicture,mostBoxes} from '../src/mail-scene.js';
import {observeProgram} from '../src/program-scene.js';
import {course} from '../src/course.js';
import {files} from '../src/lamp-art.js';
const planOf=(source,least)=>mailPlan(observeProgram(source),least);
const lesson=id=>course.find(item=>item.id===id);

test('letters lie in the mailboxes the recorded run put them in',()=>{
 const plan=planOf(lesson('join').source,2),at=kind=>plan.steps.findIndex(step=>step.kind===kind);
 assert.equal(plan.count,2);
 const last=plan.steps[at('receive')-1];assert.deepEqual(last.boxes.map(box=>[box.name,box.letters]),[['west',['4']],['east',['6']]]);
 // Both letters leave in one step, so neither box is emptied before the other.
 const taken=plan.steps[at('receive')];assert.deepEqual(taken.boxes.map(box=>box.letters),[[],[]]);assert.deepEqual(taken.held.map(light=>light.value),['4','6']);
 assert.deepEqual(plan.steps[at('merge')].held.map(light=>light.value),['10']);
});
test('a comparison keeps the number, arithmetic replaces it',()=>{
 const values=planOf(lesson('coordination').source,2).steps.map(step=>step.held.map(light=>light.value).join(' '));
 assert.deepEqual([...new Set(values)],['','6 7','13','18']);
});
test('equal numbers are two letters until they are added',()=>{
 const plan=planOf('let west, east\nwest ! 5\neast ! 5\n?(a <- west & b <- east) (a + b).log()',2);
 assert.deepEqual(plan.steps.at(-3).held.length,2);assert.deepEqual(plan.steps.at(-1).held.map(light=>light.value),['10']);
});
test('a letter that never arrives leaves the other one in its box',()=>{
 const plan=planOf('let west, east\nwest ! 4\n?(a <- west & b <- east) (a + b).log()',2),end=plan.steps.at(-1);
 assert.deepEqual(end.boxes.map(box=>box.letters),[['4'],[]]);assert.deepEqual(end.held,[]);
});
test('a reply is a letter too, and more mailboxes than fit are left to the plain view',()=>{
 const plan=planOf(lesson('reply').source,1);assert.equal(plan.count,1);assert.equal(plan.steps.at(-1).boxes[0].name,'boost()');assert.deepEqual(plan.steps.at(-1).held.map(light=>light.value),['7']);
 assert.ok(planOf('let a, b, c\na ! 1'));assert.equal(planOf('let a, b, c, d\na ! 1'),null);assert.equal(mostBoxes,3);
});
test('before a run the lesson’s mailboxes stand there, dark and without names',()=>{
 for(const id of ['reply','message','join','coordination']){const plan=mailPlan(null,lesson(id).mailboxes);assert.equal(plan.steps.length,1);assert.equal(plan.steps[0].boxes.length,lesson(id).mailboxes);assert.ok(plan.steps[0].boxes.every(box=>!box.name&&!box.letters.length));}
});
test('a number already shown does not come back beside the next letter',()=>{
 const plan=planOf('fn boost(load) { return ! (load + 3) }\nboost(8).log()\nboost(12).log()',1),sends=plan.steps.filter(step=>step.kind==='send');
 assert.equal(sends.length,2);assert.deepEqual(sends[1].held,[]);assert.deepEqual(plan.steps.at(-1).held.map(light=>light.value),['15']);
});
test('a program that cannot be read leaves the mailboxes as they stood',()=>{
 const plan=planOf('let parcel\nparcel ! 11\n?(value <- parcel value.log()',1);assert.equal(plan.steps.length,1);assert.deepEqual(plan.steps[0].boxes,mailPlan(null,1).steps[0].boxes);
});
test('every moment of every lesson draws known pictures inside the stage',()=>{
 for(const id of ['reply','message','join','coordination']){
  const plan=planOf(lesson(id).source,lesson(id).mailboxes);
  plan.steps.forEach((step,cursor)=>{for(let ms=0;ms<step.length+400;ms+=60)for(const refused of [false,true]){
   const {list,over,text,numbers}=mailPicture(plan,cursor,ms,ms,refused);
   for(const item of [...list,...over]){assert.ok(files.includes(item.file),item.file);assert.ok(Number.isInteger(item.x)&&Number.isInteger(item.y),`${id} ${cursor} ${ms}`);}
   for(const item of [...text,...numbers])assert.ok(item.x>8&&item.x<312&&item.y>8&&item.y<152,`${id} ${cursor} ${ms}`);
  }});
 }
});
