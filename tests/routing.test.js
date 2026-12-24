import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { locales } from '../src/course.js';
import { startRouteSteps } from '../src/guide-work.js';
import { pathLocale, selectedLocale, languageUrl, parseRoute, routeUrl } from '../src/routing.js';

test('lesson and result links survive language switches on both hosts',()=>{
  for(const [locale]of locales)for(const prefix of ['', '/games/loopuff']){
    const input=`https://example.com${prefix}/zh/learn/names/result/`;
    const target=languageUrl(input,locale);
    assert.equal(target.pathname,`${prefix}/${locale}/learn/names/result/`);
    assert.deepEqual(parseRoute(target.pathname),{locale,view:'result',lessonId:'names'});
    assert.equal(routeUrl(target.href,locale,'lesson','names').pathname,`${prefix}/${locale}/learn/names/`);
    assert.equal(pathLocale(target.pathname),locale);
  }
  for(const path of ['/zh/learn/unknown/result/','/zh/learn/names/unknown/','/zh/guide/extra/'])assert.equal(parseRoute(path),null);
  assert.throws(()=>routeUrl('https://example.com/','zh','result','unknown'),/Unknown lesson/);
});
test('all languages have clean paths on the official site and standalone host',()=>{
  for(const [locale]of locales)for(const prefix of ['', '/games/loopuff']){
    const url=languageUrl(`https://example.com${prefix}/?lang=en#learn`,locale);
    assert.equal(url.pathname,`${prefix}/${locale}/`);assert.equal(url.search,'');assert.equal(url.hash,'#learn');
    assert.equal(pathLocale(url.pathname),locale);
    assert.equal(selectedLocale(url.href,'en',['de']),locale);
  }
});
test('language paths win over saved and browser preferences',()=>{
  const url='https://shixilin.com/games/loopuff/zh-Hant/?lang=en&lesson=2#code';
  assert.equal(selectedLocale(url,'de',['ar']),'zh-Hant');
  assert.equal(languageUrl(url,'zh-Hant').href,'https://shixilin.com/games/loopuff/zh-Hant/?lesson=2#code');
  assert.equal(selectedLocale('https://example.com/?lang=ja','zh',['ar']),'zh');
  assert.equal(selectedLocale('https://example.com/','zh-Hant',['en']),'zh-Hant');
  assert.equal(selectedLocale('https://example.com/',null,['vi-VN']),'vi');
  assert.equal(selectedLocale('https://example.com/',null,['zh-TW']),'zh-Hant');
});
test('every starting exercise has a readable address that survives a language change',()=>{
  for(const [locale]of locales)for(const prefix of ['', '/games/loopuff'])for(const step of startRouteSteps){
    const url=routeUrl(`https://example.com${prefix}/zh/guide/start/?step=run#code`,locale,'start',step);
    assert.equal(url.pathname,`${prefix}/${locale}/guide/start/${step}/`);assert.equal(url.search,'');
    assert.deepEqual(parseRoute(url.pathname),{locale,view:'start',step});
    assert.equal(languageUrl(url.href,'en').pathname,`${prefix}/en/guide/start/${step}/`);
  }
  for(const path of ['/zh/guide/start/unknown/','/zh/guide/start/change/more/','/zh/guide/advance/change/'])assert.equal(parseRoute(path),null);
  assert.throws(()=>routeUrl('https://example.com/zh/','zh','start','signal'));
});
test('build emits localized entry points with canonical metadata',async()=>{
  execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/build.mjs',import.meta.url))],{cwd:fileURLToPath(new URL('../',import.meta.url))});
  for(const [locale]of locales){
    const html=await readFile(new URL(`../dist/${locale}/index.html`,import.meta.url),'utf8');
    assert.ok(html.includes(`https://shixilin.com/games/loopuff/${locale}/`));
    assert.ok(!html.includes('?lang='));
    for(const suffix of ['levels/','guide/','guide/start/','guide/start/change/','guide/start/strategy/','guide/advance/','guide/compare/','guide/map/','guide/check/','saves/','leaderboard/','play/','play/vault/','play/chase/','play/dispatch/','play/heist/','learn/signal/','learn/names/result/']){
      const page=await readFile(new URL(`../dist/${locale}/${suffix}index.html`,import.meta.url),'utf8');
      assert.ok(page.includes(`https://shixilin.com/games/loopuff/${locale}/${suffix==='levels/'?'play/':suffix}`));
      const navigation=page.match(/<nav id="page-navigation"[^>]*>([\s\S]*?)<\/nav>/)[1];
      const submenu=navigation.match(/id="learning-navigation-panel"[^>]*hidden[^>]*>([\s\S]*?)<\/div>/)?.[1];
      assert.ok(submenu,'learning submenu starts collapsed');assert.equal((submenu.match(/<a /g)||[]).length,4);
      assert.equal((navigation.match(/<a /g)||[]).length-4,4,'four main destinations remain');
      for(const view of ['map','build','pet','tvm'])assert.ok(submenu.includes(`href="./${locale}/guide/${view}/"`),'copyable submenu URL '+view);
      assert.ok(navigation.includes(`href="./${locale}/leaderboard/"`));assert.ok(!navigation.includes('/levels/'));assert.ok(!navigation.includes('course-progress'));
      const base=page.match(/<base href="([^"]+)"/)[1];
      for(const prefix of ['', '/games/loopuff']){
        const resolved=new URL(base,`https://example.com${prefix}/${locale}/${suffix}`);
        assert.equal(new URL('./src/app.js',resolved).pathname,`${prefix}/src/app.js`);
        assert.equal(new URL('./assets/world-flight-90.webp',resolved).pathname,`${prefix}/assets/world-flight-90.webp`);
      }
      const initial=page.match(/<script id="initial-catalog" type="application\/json" data-locale="([^"]+)">([\s\S]*?)<\/script>/);
      assert.equal(initial[1],locale);
      const catalog=JSON.parse(initial[2]);
      assert.ok(navigation.includes(catalog.leaderboard.title));
      assert.ok(page.includes(`<span id="brand-name">${catalog.ui.name}</span>`));
      assert.ok(page.includes(`value="${locale}" selected`));
    }
  }
});

test('legacy level URLs remain parseable for the arcade mission compatibility entry',()=>{
  for(const [locale]of locales)for(const prefix of ['', '/games/loopuff']){
    const url=routeUrl(`https://example.com${prefix}/zh/learn/signal/`,locale,'levels');
    assert.equal(url.pathname,`${prefix}/${locale}/levels/`);
    assert.deepEqual(parseRoute(url.pathname),{locale,view:'levels'});
    assert.equal(languageUrl(url.href,'en').pathname,`${prefix}/en/levels/`);
  }
});

test('street entries request their real art before application startup and skip the unused aircraft preload',async()=>{
 const {chaseAssets,chaseAtlas}=await import('../src/chase-assets.js');
 for(const [locale]of locales){
  const street=await readFile(new URL(`../dist/${locale}/play/chase/index.html`,import.meta.url),'utf8'),home=await readFile(new URL(`../dist/${locale}/index.html`,import.meta.url),'utf8');
  for(const file of [...Object.values(chaseAssets),chaseAtlas])assert.ok(street.includes(`href="./assets/${file}"`));
  assert.ok(!street.includes('as="image" href="./assets/aircraft-2d.png'));
  assert.ok(!street.includes('as="image" href="./assets/pixel-expedition.webp'));
  assert.ok(home.includes('as="image" href="./assets/pixel-expedition.webp'));
 }
});

test('the home address works without its final slash and keeps its query',async()=>{
 const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
 const script=html.match(/<script>([^<]*location\.pathname[^<]*)<\/script>/);
 assert.ok(script.index<html.indexOf('<base '),'the address is settled before relative links are read');
 const open=(pathname,search='',hash='')=>{let url=pathname+search+hash;new Function('location','history',script[1])({pathname,search,hash},{replaceState:(_,__,next)=>{url=next;}});return url;};
 assert.equal(open('/games/loopuff'),'/games/loopuff/');
 assert.equal(open('/games/loopuff','?lang=en','#top'),'/games/loopuff/?lang=en#top');
 assert.equal(open('/games/loopuff/'),'/games/loopuff/');
 assert.equal(open('/games/loopuff/index.html'),'/games/loopuff/index.html');
});
