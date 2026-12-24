import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {run} from '../src/runner.js';
import {explicitSource} from '../src/source-format.js';
import {course,locales} from '../src/course.js';
import {academyGames,academyController} from '../src/academy.js';
import {arenaRivals,checkStrategy} from '../src/arena.js';
import {cartridges} from '../src/handheld.js';
import {rewriteTask,inspectRewrite} from '../src/rewrite.js';
import {diagnosticPuzzle,inspectDiagnostic} from '../src/diagnostic.js';
import {diagnosticIds} from '../server/diagnostic-format.mjs';
import {dispatchPuzzle,inspectDispatch,dispatchIds} from '../src/dispatch.js';
import {stackBoardSource} from '../src/stack-compare.js';
import {heistStarter,heistExample} from '../src/heist-strategies.js';
import {experimentSource} from '../src/causal-experiments.js';
import {careStarter,battleStarter,rivals} from '../src/pet.js';
import {pursuitPracticeStarter,pursuitPracticeSource} from '../src/pursuit-practice.js';
import {vaultPuzzle} from '../src/vault.js';
import {chasePuzzle} from '../src/chase.js';

const shown=[
 ...course.flatMap(item=>[item.source,item.remix.source,item.remix.template,item.independent.example]),
 ...course.flatMap(item=>[rewriteTask(item.id).starter,rewriteTask(item.id).goal.example]),
 ...[...academyGames,academyController].flatMap(game=>game.steps.flatMap(step=>[step.starter,step.reference])),
 ...Object.values(arenaRivals).flatMap(item=>[item.rookie,item.coach]),...Object.values(rivals).map(item=>item.source),
 ...cartridges.map(item=>item.strategy),
 ...diagnosticIds.map(id=>diagnosticPuzzle(7,id)).flatMap(item=>[item.example,...item.cases.map(sample=>sample.inputCode)]),
 ...dispatchIds.map(id=>dispatchPuzzle(7,id)).flatMap(item=>[item.starter,item.example,...item.cases.map(sample=>sample.inputCode)]),
 ...[0,1,2].flatMap(stage=>[vaultPuzzle(7,stage),chasePuzzle(stage)]).flatMap(item=>[item.starter,item.example]),
 stackBoardSource,heistStarter,heistExample,careStarter,battleStarter,pursuitPracticeStarter,pursuitPracticeSource,
 experimentSource('function',{a:'3',b:'4'}),experimentSource('join',{a:'3',b:'4',west:true,east:true})
].filter(Boolean);

test('every program shown on the site uses the current writing: one statement a line, no | groups',()=>{
 assert.ok(shown.length>150);
 for(const source of shown){
  assert.doesNotMatch(source,/[;|]/,source);
  assert.doesNotMatch(source,/(then|else|\)) \{ [^{}\n]*\.log\(\) \}/,source);
 }
});
test('programs quoted in the twelve catalogs run and use the current writing',async()=>{
 for(const [locale] of locales){
  const text=JSON.parse(await readFile(new URL(`../public/locales/${locale}.json`,import.meta.url),'utf8'));
  for(const item of text.guide.filter(item=>item.code)){assert.doesNotMatch(item.code,/[;|]/,locale);assert.doesNotThrow(()=>run(item.code),locale+item.code);}
  const walk=(value,path)=>{if(typeof value==='string')assert.doesNotMatch(value,/then \{ |\belse \{ |\blet \w+;|\{[^{}]*\| \?/,`${locale} ${path}`);else if(value&&typeof value==='object')for(const [key,item] of Object.entries(value))walk(item,`${path}.${key}`);};
  walk(text,'');
 }
});
test('one let can name several channels, and a value still needs its own let',()=>{
 assert.deepEqual(run('let west, east\nwest ! 4\neast ! 6\n?(a <- west & b <- east) (a + b).log()').logs,['10']);
 assert.throws(()=>run('let a, b = 3'),error=>error.code==='syntax');
 assert.throws(()=>run('let a,\n'),error=>error.code==='syntax');
});
test('a receive may stand before its send, and one that never gets a message holds nothing else back',()=>{
 assert.deepEqual(run('let box\n?(mail <- box) mail.log()\nbox ! 7').logs,['7']);
 const report=run('let box\n?(mail <- box) mail.log()\n5.log()');
 assert.deepEqual(report.logs,['5']);assert.equal(report.waiting,1);
 assert.deepEqual(run('let box\n?(a <- box) a.log()\nbox ! 7\nbox ! 8').logs,['7']);
});
test('drafts written the earlier way still pass every check',()=>{
 for(const id of course.map(item=>item.id))assert.equal(inspectRewrite(id,explicitSource(rewriteTask(id).goal.example)).ok,true,id);
 assert.equal(inspectDiagnostic(7,'message','?(value <- mailbox) { (value + 1).log() }').ok,true);
 assert.equal(inspectDiagnostic(7,'join','{ ?(a <- west & b <- east) { (a + b).log() } }').ok,true);
 assert.equal(inspectDispatch(7,'relay','sync fn total(a,b) { return a+b };\n?(a <- west & b <- east) {\n  let load = total(a,b);\n  if load > threshold then { (load + reserve).log() } else { load.log() }\n}').ok,true);
 for(const game of Object.keys(arenaRivals))assert.equal(checkStrategy(game,explicitSource(arenaRivals[game].coach)).ok,true,game);
});
test('the longer form splits a shared let and runs lines after a receive beside it',()=>{
 for(const [source,logs] of [['let west, east\nwest ! 4\neast ! 6\n?(a <- west & b <- east) (a + b).log()',['10']],['let a, b\n?(x <- a) x.log()\n?(y <- b) y.log()\na ! 1\nb ! 2',['1','2']]]){
  const long=explicitSource(source);assert.doesNotMatch(long,/let \w+,/);assert.deepEqual(run(long).logs.sort(),logs);assert.equal(explicitSource(long),long);
 }
});
