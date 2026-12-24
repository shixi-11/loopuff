import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from '../src/runner.js';
import {compile} from '../src/language-parser.js';
import {explicitSource} from '../src/source-format.js';
import {createArcadeClient} from '../src/arcade-client.js';

const code=source=>{try{compile(source);return null;}catch(error){return error.code;}};
const both=[
 ['let score = 10; if score > 9 then 1.log() else 0.log()',['1']],
 ['let score = 1\nif score > 9 then 1.log()\nelse 0.log()\n5.log()',['0','5']],
 ['let x = 1\nlet y = 1\nif x < y then 1.log()\nelse if x > y then 2.log()\nelse 3.log(); 9.log()',['3','9']],
 ['if 1 > 0 then if 2 > 3 then 1.log() else 2.log()',['2']],
 ['if 1 > 0 then { 1.log(); 2.log() } else 3.log()',['1','2']],
 ['let a\na ! 7\n?(x <- a) x.log() // done',['7']],
 ['let a; let b; a ! 3; b ! 4; ?(x <- a & y <- b) if x < y then x.log() else y.log()',['3']],
 ['fn pick(b) { if b > 1 then return 1 else return 2 }\npick(5).log()',['1']],
 ['let energy = 10\n(energy + 4).log()',['14']]
];

test('an if branch and a receive body may be one statement without braces, and a line break separates statements',()=>{
 for(const [source,logs]of both)assert.deepEqual(run(source).logs,logs,source);
});
test('programs written with braces keep working unchanged',()=>{
 for(const [source,logs]of [['let score = 10; if score > 9 then { 1.log() } else { 0.log() }',['1']],['let a; a ! 7; ?(x <- a) { x.log() }',['7']],['let x = 2; if x < 1 then { 1.log() } else { if x > 1 then { 2.log() } else { 3.log() } }',['2']]]){
  assert.deepEqual(run(source).logs,logs);assert.equal(explicitSource(source),source);
 }
});
test('braces stay required where the language needs them',()=>{
 for(const source of ['for i in [1, 2] i.log()','let n = 0; while n < 2 n.log()','fn f(a) return a','let n = 0; if 1 > 0 then n = 2','if 1 > 0 then for i in [1] { i.log() }','if 1 > 0 then 1.log(); else 2.log()'])assert.equal(code(source),'syntax',source);
});
test('the longer form for the scoring service writes every brace and separator and behaves the same',()=>{
 for(const [source,logs]of both){
  const long=explicitSource(source);assert.deepEqual(run(long).logs,logs,long);
  assert.doesNotMatch(long.replace(/else if/g,'elseif'),/then (?!\{)|else (?!\{)|\) (?=if|[a-z]+\.log)/,long);assert.equal(explicitSource(long),long);
 }
 assert.equal(explicitSource('if 1 >'),'if 1 >');
});
test('rewards send the longer form, so an earlier scoring service still reads the answer',async()=>{
 const bodies=[],client=createArcadeClient({url:'https://example.invalid/zh/',fetchImpl:async(_,options)=>{bodies.push(JSON.parse(options.body));return {ok:false,json:async()=>({error:{code:'LESSON_NOT_PASSED'}})};}});
 await assert.rejects(client.claim('arcade:score','if score > 9 then 1.log() else 0.log()'));
 assert.equal(bodies[0].source,'if score > 9 then { 1.log() } else { 0.log() }');
});
