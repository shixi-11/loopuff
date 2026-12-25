import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreet} from '../src/street-view.js';
test('nothing behind the walkers is as bright as they are, apart from the lamps on the wide road',t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'document'),painted=new Map();
  t.after(()=>{if(old)Object.defineProperty(globalThis,'document',old);else delete globalThis.document;});
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement(){
    const canvas={colours:new Set()};canvas.getContext=()=>({fillRect(){canvas.colours.add(this.fillStyle);}});return canvas;
  }}});
  const strips=[],stage={dot:3,rect:(x,y,w,h,colour)=>painted.set(colour,true),strip:(image,offset,ground)=>strips.push({image,offset,ground})};
  const street=createStreet(stage);
  street.draw({camera:900,ground:360,width:1100,height:480});
  assert.deepEqual(strips.map(s=>Math.round(s.offset)),[108,360,900],'the farther the slower');
  const bright=['#ffcc68','#ffe2a0','#d6782c','#dce5df','#9fb5b1'];
  for(const {image} of strips.slice(0,2))for(const colour of bright)assert.ok(!image.colours.has(colour),colour);
  for(const colour of bright)assert.ok(!painted.has(colour),colour);
  assert.ok(strips[2].image.colours.has('#ffcc68'));
  strips.length=0;street.draw({camera:0,ground:360,width:1100,height:480,alley:true});
  assert.equal(strips.length,2,'no lamps in the narrow way');for(const colour of bright)assert.ok(!strips[1].image.colours.has(colour));
});
