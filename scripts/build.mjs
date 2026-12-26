import { cp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { resolve, relative, isAbsolute } from 'node:path';
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { course, locales } from '../src/course.js';
import {startRouteSteps} from '../src/guide-work.js';
import {pixelIcon,iconStyles} from '../src/pixel-icons.js';
import {renderLearningNavigation} from '../src/learning-navigation.js';
import {verifyPursuitExercise} from './verify-pursuit-exercise.mjs';
import {chaseAssets,chaseAtlas} from '../src/chase-assets.js';
import {verifyStartExercises} from './verify-start-exercises.mjs';
verifyPursuitExercise();
verifyStartExercises();
const root = resolve(import.meta.dirname, '..'), out = resolve(root, 'dist');
const inside = relative(root, out);
if (!inside || inside.startsWith('..') || isAbsolute(inside) || inside !== 'dist') throw Error('invalid build output');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(resolve(root, 'public'), out, { recursive: true });
await cp(resolve(root, 'src'), resolve(out, 'src'), { recursive: true });
await mkdir(resolve(out,'server'),{recursive:true});
for(const file of ['save-format.mjs','pursuit-format.mjs','diagnostic-format.mjs','heist-format.mjs','academy-format.mjs','pet-format.mjs'])await cp(resolve(root,'server',file),resolve(out,'server',file));
const bundled=await build({entryPoints:[resolve(root,'src/app.js')],bundle:true,format:'esm',target:'es2022',minify:true,write:false});
const script=bundled.outputFiles[0].text;
const scriptName=`app-${createHash('sha256').update(script).digest('hex').slice(0,12)}.js`;
await writeFile(resolve(out,'src',scriptName),script);
const cssFiles=['theme.css','style.css','vault.css','ui.css','home.css','chase.css','dispatch.css','saves.css','guide.css','pursuit.css','program-scene.css','heist.css','pixel.css','arcade.css','academy.css','hub.css','start.css','controls.css','lesson.css','page.css','first.css','compare.css','responsive.css','layout.css'];
const css=(await transform(iconStyles(['done','plus','minus'],{'down-light':['down','#dce5df'],'box-off':['box-off','#688c89'],'box-on':['box-on','#ffcc68'],'dot-off':['dot-off','#688c89'],'dot-on':['dot-on','#ffcc68'],thumb:['thumb','#ffcc68']})+(await Promise.all(cssFiles.map(file=>readFile(resolve(out,file),'utf8')))).join('\n'),{loader:'css',minify:true})).code;
const cssName=`style-${createHash('sha256').update(css).digest('hex').slice(0,12)}.css`;
await writeFile(resolve(out,cssName),css);
const html=(await readFile(resolve(out,'index.html'),'utf8'))
  .replace('href="./style.css"',`href="./${cssName}"`)
  .replace('<link rel="stylesheet" href="./vault.css">','')
  .replace('<link rel="stylesheet" href="./pixel.css">','')
  .replace('<link rel="stylesheet" href="./theme.css">','')
  .replace('src="./src/app.js"',`src="./src/${scriptName}"`)
  .replace(/<select id="language-select"[^>]*><\/select>/,select=>pixelIcon('globe')+select+pixelIcon('down'))
  .replace(/(<button id="sound-toggle"[^>]*>)[\s\S]*?(?=<\/button>)/,(_,open)=>open+pixelIcon('sound')+pixelIcon('muted'));
await writeFile(resolve(out,'index.html'),html);
const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const [locale] of locales){
  const messages=JSON.parse(await readFile(resolve(root,`public/locales/${locale}.json`),'utf8'));
  const lang=locale==='zh'?'zh-CN':locale==='zh-Hant'?'zh-TW':locale;
  const entries=['','levels/','guide/','guide/start/',...startRouteSteps.map(id=>`guide/start/${id}/`),'guide/advance/','guide/compare/','guide/map/','guide/build/','guide/arena/','guide/pet/','guide/tvm/','guide/agent/','guide/note/','guide/signs/','guide/check/','account/','saves/','leaderboard/','play/','play/vault/','play/chase/','play/dispatch/','play/heist/','play/lamps/',...course.flatMap(lesson=>[`learn/${lesson.id}/`,`learn/${lesson.id}/result/`])];
  for(const entry of entries){
  const canonical=`https://shixilin.com/games/loopuff/${locale}/${entry==='levels/'?'guide/map/':entry}`;
  const lessonIndex=course.findIndex(lesson=>entry.startsWith(`learn/${lesson.id}/`));
  const title=entry==='leaderboard/'?messages.leaderboard.title:entry.startsWith('guide/start/')?messages.arcadeLearning.steps[entry.split('/')[2]]?.title||messages.learningPaths.beginnerTitle:entry==='guide/advance/'?messages.learningPaths.advancedTitle:entry==='play/heist/'?messages.heist.title:entry==='play/lamps/'?messages.lamps.title:entry==='guide/check/'?messages.diagnostic.title:entry==='guide/map/'?messages.academy.map.title:entry==='guide/build/'?messages.academy.title:entry==='guide/pet/'?messages.pet.title:['guide/tvm/','guide/agent/'].includes(entry)?messages[entry.split('/')[1]].title:['guide/note/','guide/signs/'].includes(entry)?messages.firstSteps[entry.split('/')[1]].title:entry==='guide/arena/'?messages.academy.arena.title:entry==='guide/compare/'?messages.firstSteps.compare.title:entry==='saves/'?messages.saves.title:entry==='play/dispatch/'?messages.dispatch.title:entry==='play/chase/'?messages.chase.title:entry.endsWith('/result/')?messages.assessment.title:entry==='account/'?messages.account.entry:entry==='play/'?messages.vault.arcade:entry==='play/vault/'?messages.vault.title:entry==='levels/'?messages.ui.navCourse:entry==='guide/'?messages.ui.navGuide:lessonIndex>=0?messages.lessons[lessonIndex].title:messages.ui.tagline;
  let page=html.replace('<html lang="zh-CN">',`<html lang="${lang}" dir="${locale==='ar'?'rtl':'ltr'}">`)
    .replace('<base href="./">',`<base href="${'../'.repeat(1+entry.split('/').filter(Boolean).length)}">`)
    .replace('</head>',`<script id="initial-catalog" type="application/json" data-locale="${locale}">${JSON.stringify(messages).replace(/</g,'\\u003c')}</script></head>`)
    .replace('<span id="brand-name">Loopuff</span>',`<span id="brand-name">${escape(messages.ui.name)}</span>`)
    .replace('<a id="account-entry" class="account-entry" data-action="open-account" href="./zh/account/">登录 / 注册</a>',`<a id="account-entry" class="account-entry" data-action="open-account" href="./${locale}/account/">${escape(messages.account.entry)}</a>`)
    .replace('<select id="language-select" aria-label="Language"></select>',`<select id="language-select" aria-label="${escape(messages.ui.language)}">${locales.map(([id,label])=>`<option value="${id}"${id===locale?' selected':''}>${escape(label)}</option>`).join('')}</select>`)
    .replace('<label class="language-control">',`<label class="language-control" data-name="${escape(locales.find(([id])=>id===locale)[1])}">`)
    .replace('<nav id="page-navigation" class="page-navigation" aria-label="主导航" hidden></nav>',`<nav id="page-navigation" class="page-navigation" aria-label="${escape(messages.ui.navigation)}">${[['',messages.ui.navHome],['play/',messages.vault.arcade],['guide/',messages.ui.navGuide],['leaderboard/',messages.leaderboard.title]].map(([path,label])=>path==='guide/'?renderLearningNavigation({label,shortLabel:messages.ui.navGuideShort,href:`./${locale}/guide/`,active:entry.startsWith('guide/')||entry.startsWith('learn/'),items:[['map',messages.academy.map.title,['map','note','signs','start','advance','check','compare']],['build',messages.academy.title,['build','arena']],['pet',messages.pet.title,['pet']],['tvm',messages.tvm.title,['tvm']],['agent',messages.agent.title,['agent']]].map(([view,label,views])=>({label,href:`./${locale}/guide/${view}/`,action:'open-'+view,active:views.some(item=>entry.startsWith(`guide/${item}/`))}))}):`<a href="./${locale}/${path}"${entry===path||path==='guide/'&&entry.startsWith('guide/')||path==='play/'&&(entry==='levels/'||entry.startsWith('play/'))?' aria-current="page"':''}>${path==='guide/'?`<span class="nav-label-full">${escape(label)}</span><span class="nav-label-short">${escape(messages.ui.navGuideShort)}</span>`:escape(label)}</a>`).join('')}</nav>`)
    .replace(/<h1>[\s\S]*?<\/h1>/,`<h1>${messages.ui.hero.split(/\\n|\n/).map(line=>escape(line).replace(escape(messages.ui.heroAccent),`<span class="hero-accent">${escape(messages.ui.heroAccent)}</span>`)).join('<br>')}</h1>`)
    .replace(/<p class="welcome-copy">[\s\S]*?<\/p>/,`<p class="welcome-copy">${escape(messages.ui.lead).replace(/(用 Tolang (?:写出|寫出))/,'<br>$1').replace(/自己的(?:程序|程式)/g,'<span class="text-phrase">$&</span>')}</p>`)
    .replace('<body>',`<body data-view="${entry?'learning':'game'}"${entry?' data-entry="learning"':' data-phase="welcome"'}>`)
    .replace(/<title>[^<]*<\/title>/,`<title>${messages.ui.name} · ${title}</title><link rel="canonical" href="${canonical}">${entry.endsWith('/result/')?'<meta name="robots" content="noindex,follow">':''}`);
  if(entry==='play/')page=page.replace('</head>','<link rel="preload" as="image" href="./assets/pixel-district.webp?v=eight-stores-20261113"><link rel="preload" as="image" href="./assets/pixel-game-signs.webp"></head>');
  if(entry)page=page.replace('<link rel="preload" as="image" href="./assets/pixel-expedition.webp?v=1" fetchpriority="high">','').replace('<main class="universe" id="universe"','<main class="universe" id="universe" hidden');
  if(entry==='play/chase/')page=page.replace('</head>',Object.values(chaseAssets).map(file=>'<link rel="preload" as="image" href="./assets/'+file+'" fetchpriority="high">').join('')+'<link rel="preload" as="fetch" href="./assets/'+chaseAtlas+'" crossorigin="anonymous">'+'</head>');
  await mkdir(resolve(out,locale,entry),{recursive:true});await writeFile(resolve(out,locale,entry,'index.html'),page);
  }
}
console.log('Built static game in dist/');
