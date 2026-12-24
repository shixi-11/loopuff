import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {homeSections} from '../src/home-ui.js';
import {locales} from '../src/course.js';
const catalog=locale=>JSON.parse(fs.readFileSync(new URL(`../public/locales/${locale}.json`,import.meta.url)));
test('all home catalogs contain translated sections, six supplied cartridges and their actual destinations',()=>{
 const shape=v=>Array.isArray(v)?v.map(shape):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,shape(v[k])])):typeof v;
 const expected=shape(catalog('en').homeExperience);
 for(const [locale]of locales){
  const c=catalog(locale),urls={play:`/${locale}/play/`,map:`/${locale}/guide/map/`,compare:`/${locale}/guide/compare/`,tvm:`/${locale}/guide/tvm/`};
  const ids=['blocks','tanks','flight','snake','breakout','sokoban'];
  const games=ids.map((id,index)=>({id,title:c.handheld.games[index],art:'',note:c.handheld.short[index],href:urls.play+'?game='+id}));
  const html=homeSections({text:c.homeExperience,paths:c.learningPaths,guide:{mapLabel:c.learningMap.title,compareLabel:c.guideStudio.compareTitle,tvmLabel:c.tvm.title},urls,games});
  assert.deepEqual(shape(c.homeExperience),expected);
  for(const url of Object.values(urls))assert.ok(html.includes(`href="${url}"`));
  for(const game of games){assert.ok(html.includes(`href="${game.href}"`));assert.ok(html.includes(game.title));}
  assert.equal((html.match(/class="home-game"/g)||[]).length,6);
  assert.ok(!html.includes('undefined'));
 }
});
