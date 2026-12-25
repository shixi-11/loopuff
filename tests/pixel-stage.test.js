import test from 'node:test';
import assert from 'node:assert/strict';
import {createPixelStage,stageDot,screenRatio} from '../src/pixel-stage.js';
test('a dot is large enough to fill the stage and small enough for a jumping figure',()=>{
  assert.equal(stageDot(350,280),2);assert.equal(stageDot(1060,487),3);
  assert.equal(stageDot(900,180),2,'a short, wide stage keeps the head in view');
  for(const [w,h] of [[320,280],[1240,300],[1700,800],[2528,1150]])assert.ok(stageDot(w,h)*94<=Math.max(188,h));
});
test('the drawing is never enlarged by the browser',t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'devicePixelRatio');
  t.after(()=>{if(old)Object.defineProperty(globalThis,'devicePixelRatio',old);else delete globalThis.devicePixelRatio;});
  for(const [real,used] of [[1,1],[1.25,2],[2,2],[3,3],[.8,1]]){Object.defineProperty(globalThis,'devicePixelRatio',{value:real,configurable:true});assert.equal(screenRatio(),used);}
});
test('scenery covers the whole stage wherever it has scrolled, and a name keeps its limit',t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'document'),pictures=[],labels=[];
  t.after(()=>{if(old)Object.defineProperty(globalThis,'document',old);else delete globalThis.document;});
  const spy={drawImage:(image,x)=>{if(image.name==='hills')pictures.push(x);},measureText:()=>({width:60}),fillText:(v,x)=>labels.push(x)};
  const context=()=>new Proxy({}, {get:(o,k)=>spy[k]||(()=>{}),set:()=>true});
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>({getContext:context})},configurable:true});
  const stage=createPixelStage({style:{},getContext:context});
  for(const width of [340,840,1260,1700])for(const offset of [-731,0,95,40000]){
    pictures.length=0;stage.resize(width,300,2);stage.begin('#000');stage.strip({name:'hills',width:160,height:90},offset,200);
    assert.ok(pictures[0]<=0&&pictures[0]>-160);assert.ok(pictures.at(-1)+160>=Math.ceil(width/2),`${width} ${offset}`);
    for(let i=1;i<pictures.length;i++)assert.equal(pictures[i]-pictures[i-1],160);
  }
  stage.text('Police',300,20,{limit:310});stage.present();assert.equal(labels.at(-1),275);
});
