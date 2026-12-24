import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {learningExamples,learningParts,learningStage} from '../src/learning-scaffold.js';
import {arcadeLearningIds,inspectArcadeLearning} from '../src/arcade-learning.js';
import {locales} from '../src/course.js';

test('worked examples all execute and demonstrate a different goal without changing assessed task ids',()=>{
 assert.deepEqual(Object.keys(learningExamples),arcadeLearningIds);
 for(const id of arcadeLearningIds){const result=inspectArcadeLearning(id,learningExamples[id]);
  assert.equal(result.ok,false,id+': an example never gives the answer away');
  for(const part of learningParts[id])assert.ok(part==='( )'||learningExamples[id].includes(part),id+': '+part);
  assert.ok(result.cases.length>0,id);assert.ok(!['syntax','name','limit'].includes(result.code),id);
 }
 assert.deepEqual(arcadeLearningIds.map((_,i)=>learningStage(i)),[0,0,0,1,1,1,2,2,2,2,2]);
});

test('every supported language has the complete beginner explanations, not fallback English',()=>{
 const read=locale=>JSON.parse(readFileSync(new URL(`../public/locales/${locale}.json`,import.meta.url))).arcadeLearning,en=read('en');
 const shape=value=>Array.isArray(value)?value.map(shape):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).sort().map(([k,v])=>[k,shape(v)])):typeof value;
 const strings=value=>typeof value==='string'?[value]:Object.values(value).flatMap(strings);
 // Code between backticks and {placeholders} must be the same in every language.
 const code=value=>(value.match(/`[^`]+`/g)||[]).sort(),slots=value=>(value.match(/\{(?:run|game2|game3|n|total)\}/g)||[]).sort();
 for(const[locale]of locales){const t=read(locale);
  assert.deepEqual(shape(t),shape(en),locale);assert.deepEqual(Object.keys(t.steps),arcadeLearningIds,locale);
  assert.equal(t.words.length,3,locale);assert.equal(t.stages.length,3,locale);
  for(const id of arcadeLearningIds){assert.equal(t.steps[id].parts.length,learningParts[id].length,`${locale}:${id}`);
   for(const field of ['goal','hint','reflect'])assert.deepEqual([...new Set(code(t.steps[id][field]))],[...new Set(code(en.steps[id][field]))],`${locale}:${id}:${field}`);
  }
  strings(t).forEach((text,i)=>{assert.ok(text.trim(),locale);assert.equal((text.match(/`/g)||[]).length%2,0,`${locale}: ${text}`);assert.deepEqual(slots(text),slots(strings(en)[i]),`${locale}: ${text}`);});
  if(locale!=='en'){const same=strings(t.steps).filter((text,i)=>text===strings(en.steps)[i]);assert.deepEqual(same,[],locale);}
 }
});
