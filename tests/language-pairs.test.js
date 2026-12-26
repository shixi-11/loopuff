import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {languagePairs,pairLanguages,pairRoles,readPair,writePair,colourSource} from '../src/language-pairs.js';
import {scoreProgram,scoreFiles} from '../src/compare-ui.js';
import {trySource} from '../src/signs.js';
import {letterPicture} from '../src/lamp-player.js';
import {boardStop,boardLength} from '../src/board-scene.js';

const text=JSON.parse(readFileSync(new URL('../public/locales/zh.json',import.meta.url),'utf8')).firstSteps.compare;
const edits={a:40,b:9,c:8,d:5,x:12,y:30,op:'*',cmp:'==',list:'1, 9, 30, 7',n:'cat',f:'mix',p:'u',q:'v',r:'out'};
const changed=pair=>Object.fromEntries(Object.keys(pair.slots).map(slot=>[slot,edits[slot]]));
test('a change on the Tolang side reaches the other side, and both print the same',async()=>{
 const Run=Object.getPrototypeOf(async()=>{}).constructor;
 for(const pair of languagePairs)for(const values of [pair.slots,changed(pair)]){
  const source=writePair(pair,'tolang',values),run=trySource(source),out=[];
  assert.deepEqual(readPair(pair,source),values,pair.id);
  assert.ok(!run.failed&&!run.waiting&&run.values.length,pair.id);
  await new Run('console',writePair(pair,'javascript',values))({log:value=>out.push(String(value))});
  assert.deepEqual(out,run.values,pair.id);
  assert.equal(colourSource(pair,source).parts.map(part=>part.text).join(''),source);
 }
});
test('spaces are free, another shape or a word of another language is left alone',()=>{
 const [show,,name]=languagePairs;
 assert.deepEqual(readPair(show,' 12 . log( )\n'),{a:12});
 assert.equal(readPair(show,'7.log()\n8.log()'),null);
 assert.equal(readPair(name,'let print = 5\n(print + 2).log()'),null);
 assert.equal(readPair(name,'let n = 5\n(m + 2).log()'),null);
});
test('every job, note and stop has its words',()=>{
 for(const pair of languagePairs){
  assert.ok(text.programs[pair.id],pair.id);
  for(const language of Object.keys(pairLanguages)){assert.ok(text.notes[pair.id][language]);for(const {role,left} of pairRoles(pair,language,pair.slots))assert.ok(text.roles[role]&&left,role);}
  assert.ok(pairRoles(pair,'python',pair.slots).length<=5,pair.id);
 }
});
test('the score board runs the program it shows',()=>{
 for(const [score,best] of [[120,'120'],[60,'90'],[90,'90'],[0,'90'],[999,'999']]){const run=trySource(scoreProgram(score));assert.deepEqual(run.values,[best]);assert.ok(letterPicture(run.report));assert.ok(scoreFiles(score).at(-1).code.includes(`{score: ${score}}`));}
 assert.deepEqual([0,boardLength,Infinity].map(boardStop),[0,text.board.webStops.length-1,text.board.webStops.length-1]);
});
