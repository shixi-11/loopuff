import test from 'node:test';
import assert from 'node:assert/strict';
import {course} from '../src/course.js';
import {rewriteTask} from '../src/rewrite.js';
import {writeIds,writeTask,inspectWrite,writtenSource} from '../src/write.js';
import {rememberLesson,lessonWork} from '../src/progress.js';

test('the lessons that used to be copied each start from an empty page',()=>{
 assert.deepEqual(writeIds,course.filter(lesson=>lesson.mode!=='lab').map(lesson=>lesson.id));
 for(const id of writeIds){
  const task=writeTask(id),lesson=course.find(item=>item.id===id);
  assert.equal(task.starter,'');assert.equal(inspectWrite(id,task.goal.example).ok,true,id);
  assert.equal(inspectWrite(id,lesson.source).ok,false,`copying the example must not pass ${id}`);
  assert.equal(inspectWrite(id,'').ok,false);
  const other=[lesson.logs,lesson.remix.logs,lesson.independent.logs,rewriteTask(id).goal.logs].map(String);
  assert.ok(!other.includes(String(task.goal.logs)),`${id} asks for a new result`);
 }
 assert.throws(()=>writeTask('branch'),RangeError);
});
test('sums and names have to be used, in any wording that works',()=>{
 assert.equal(inspectWrite('addition','9.log()').ok,false);
 assert.equal(inspectWrite('names','(4 + 5).log()').ok,false);
 assert.equal(inspectWrite('addition','let a = 6\n(3 + a).log()').ok,true);
 assert.equal(inspectWrite('names','let apples = 4\n(5 + apples).log()').ok,true);
 assert.equal(inspectWrite('leap','(2 + 2).log()').ok,true);
});
test('a half copied program from an older save is still there to finish',()=>{
 const lesson=course.find(item=>item.id==='names');
 assert.equal(writtenSource(lesson,{fragment:2,typed:'(n'}),'let n = 5\n(n');
 assert.equal(writtenSource(lesson,{fragment:0,typed:'let k = 4'}),'let k = 4');
 assert.equal(writtenSource(lesson,{}),'');
 const state={phase:'typing',fragment:0,typed:'let k = 4\n(k + 5).log()',draft:'',completed:['names']};
 rememberLesson(state,'names');const work=lessonWork(state,'names');
 assert.equal(work.phase,'typing');assert.equal(work.typed,state.typed);assert.deepEqual(state.completed,['names']);
});
