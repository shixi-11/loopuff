import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {pageTrail} from '../src/page-trail.js';
const read=name=>readFile(new URL(`../public/${name}`,import.meta.url),'utf8');
const rules=css=>[...css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([,selector,body])=>({selector:selector.trim(),body}));

test('pixel letters are set only at sizes their twelve dots divide',async()=>{
 for(const name of (await readdir(new URL('../public/',import.meta.url))).filter(file=>file.endsWith('.css')))for(const {selector,body} of rules(await read(name))){
  const size=body.match(/font:[^;]*?(\d+)px[^;]*var\(--display\)/)?.[1];
  if(size)assert.ok([24,36,48].includes(+size),`${name}: ${selector} ${size}px`);
 }
});
test('the size of a page title is written in one place',async()=>{
 for(const name of (await readdir(new URL('../public/',import.meta.url))).filter(file=>file.endsWith('.css')&&!['layout.css','style.css','home.css','pixel.css'].includes(file)))for(const {selector,body} of rules(await read(name)))
  if(/\bh1$/.test(selector))assert.doesNotMatch(body,/font/,`${name}: ${selector}`);
 assert.match(await read('layout.css'),/\.learning-page h1\{[^}]*36px/);
 assert.match(await readFile(new URL('../scripts/build.mjs',import.meta.url),'utf8'),/'layout\.css'\]/);
});
test('the way back ends where the reader is and escapes names',()=>{
 const trail=pageTrail('nav',[{label:'Home',href:'/zh/',action:'home'},{label:'<b>'}]);
 assert.match(trail,/<a href="\/zh\/" data-action="home">Home<\/a><span aria-hidden="true">\/<\/span><span aria-current="page">&lt;b&gt;<\/span>/);
});
test('the next exercise opens at its title, above the number track',async()=>{
 const page=await readFile(new URL('../src/arcade-learning-ui.js',import.meta.url),'utf8');
 assert.match(page,/title=el\('#learning-title'\);title\.scrollIntoView/);
 const title=page.indexOf('id="learning-title"');assert.ok(title>0&&page.indexOf('data-start-track',title)>title);
});
