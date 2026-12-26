import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cartridges,handheldInput,newHandheld} from '../src/handheld.js';
import {heistInputs,newHeist} from '../src/heist.js';
import {gameValues,valueList} from '../src/value-list.js';
const names=html=>[...html.matchAll(/data-value="([^"]+)"/g)].map(match=>match[1]).sort();
const zh=JSON.parse(fs.readFileSync(new URL('../public/locales/zh.json',import.meta.url)));
test('every number a game strategy can read is explained once',()=>{
 cartridges.forEach((cart,index)=>{const session=newHandheld(1);session.selected=index;session.world=cart.create(1);
  assert.deepEqual(names(gameValues(zh.handheld,cart.id)),Object.keys(handheldInput(session)).sort(),cart.id);});
});
test('every number the heist strategy can read is explained once',()=>{
 assert.deepEqual(names(valueList(zh.heist.values)),Object.keys(heistInputs(newHeist(1))).sort());
});
test('meanings are written as text',()=>assert.match(valueList({x:'<b>'}),/<dt>&lt;b&gt;<\/dt>/));
