import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {vaultFirstStep} from '../src/beginner.js';
import {newVault,vaultPuzzle,submitVault} from '../src/vault.js';
import {locales} from '../src/course.js';
const text=JSON.parse(fs.readFileSync(new URL('../public/locales/zh.json',import.meta.url),'utf8')).beginner;

test('every language keeps the numbers of the round in its hints',()=>{
 const placeholders=s=>[...s.matchAll(/\{\w+\}/g)].map(m=>m[0]).sort();
 for(const [locale]of locales){
  const t=JSON.parse(fs.readFileSync(new URL(`../public/locales/${locale}.json`,import.meta.url),'utf8')).beginner;
  for(const key of ['vaultFirst','vaultNames','vaultOrder'])assert.deepEqual(placeholders(t[key]),placeholders(text[key]),locale+'/'+key);
 }
});
test('vault guidance uses actual per-run clues and the existing answer order, preserving the save',()=>{
 const world=newVault(123),before=structuredClone(world);
 for(let stage=0;stage<3;stage++){
  const p=vaultPuzzle(world.seed,stage),note=vaultFirstStep(text,p);
  assert.ok(!/\{\w+\}/.test(note));if(stage<2)assert.ok(note.includes(String(p.b)));
  if(stage===2)for(const value of p.goal.logs)assert.ok(note.includes(value));
  if(stage<2)assert.equal(vaultFirstStep(text,p,'9.log()'),text.vaultCompare);
 }
 assert.deepEqual(world,before);
 const p=vaultPuzzle(world.seed,0);assert.equal(submitVault(world,p.starter).ok,false);assert.equal(submitVault(world,p.example).ok,true);
});
