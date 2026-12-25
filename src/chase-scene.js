import {createPixelStage,stageDot,streetDots} from './pixel-stage.js';
import {chaseAssets,chaseAtlas,chaseLoadTimeoutMs} from './chase-assets.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=t=>t*t*(3-2*t);
const assets=chaseAssets;
const assetPromises=new Map(),resources=new Map();
function resource(file,image){
 const url=new URL('../assets/'+file,import.meta.url).href;
 if(resources.has(url))return resources.get(url);
 let cancel,entry={pending:true,users:0};
 const pending=image?new Promise((resolve,reject)=>{
  const img=new Image();img.fetchPriority='high';img.decoding='async';
  img.onload=()=>resolve(img);img.onerror=()=>reject(Error(file));
  cancel=()=>{img.onload=img.onerror=null;img.src='';reject(Error('Cancelled asset'));};img.src=url;
 }):(()=>{const controller=new AbortController();cancel=()=>controller.abort();return fetch(url,{signal:controller.signal,priority:'high'}).then(r=>{if(!r.ok)throw Error('atlas');return r.json();});})();
 entry.cancel=()=>{if(!entry.pending)return;cancel();if(resources.get(url)===entry)resources.delete(url);};
 entry.promise=pending.then(value=>{entry.pending=false;return value;},error=>{if(resources.get(url)===entry)resources.delete(url);throw error;});
 resources.set(url,entry);return entry;
}
export function validateChaseArt(art,actorsOnly=false){
  for(const [kind,count] of [['police',8],['thief',8],...(actorsOnly?[]:[['props',2]])]){
    const a=art.atlas[kind],image=art[kind];
    if(!a||!image||a.width!==image.width||a.height!==image.height||a.frames?.length!==count)throw Error('Invalid chase atlas');
    for(const r of a.frames)if(!Array.isArray(r)||r.length!==4||r.some(n=>!Number.isInteger(n))||r[0]<0||r[1]<0||r[2]<=0||r[3]<=0||r[0]+r[2]>a.width||r[1]+r[3]>a.height)throw Error('Invalid chase pose');
  }
  return art;
}
export function loadChaseAssets(){return loadArt(false);}
export function loadChaseActors(){return loadArt(true);}
function loadArt(actorsOnly){
 if(assetPromises.has(actorsOnly))return assetPromises.get(actorsOnly);
 const requested=actorsOnly?['police','thief']:Object.keys(assets),entries=[resource(chaseAtlas,false),...requested.map(kind=>resource(assets[kind],true))];
 for(const entry of entries)entry.users++;
 let timer,integrityFailure=false;
 const pending=Promise.all(entries.map(entry=>entry.promise)).then(([atlas,...loaded])=>{
  try{return validateChaseArt({atlas,...Object.fromEntries(requested.map((kind,i)=>[kind,loaded[i]]))},actorsOnly);}catch(error){integrityFailure=true;throw error;}
 });
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Chase assets timed out')),chaseLoadTimeoutMs);});
 const promise=Promise.race([pending,timeout]).catch(error=>{
  for(const entry of entries)if(entry.users===1)entry.cancel();
  if(integrityFailure)for(const [url,entry]of resources)if(entries.includes(entry))resources.delete(url);
  assetPromises.delete(actorsOnly);throw error;
 }).finally(()=>{clearTimeout(timer);for(const entry of entries)entry.users--;});
 assetPromises.set(actorsOnly,promise);return promise;
}

// The player moves before the rival. Sampling changes only presentation, never
// the rules or saved outcome. Both endpoints are exact, including blocked moves.
export function chaseMotion(from,to,role,progress){
  const p=clamp(progress,0,1),player=clamp(p/.72,0,1),rival=clamp((p-.72)/.28,0,1);
  const other=role==='police'?'thief':'police',values={...from};
  values[role]=to.blocked?from[role]+(player===0||player===1?0:Math.sin(Math.PI*player)*.27):from[role]+(to[role]-from[role])*ease(player);
  values[other]=from[other]+(to[other]-from[other])*ease(rival);
  const moving=player>0&&player<1,run=1+Math.floor(p*12)%4;
  const jumping=moving&&!to.blocked&&to.signal>1;
  const poses={police:0,thief:0};
  if(moving)poses[role]=to.blocked?(player>.3?6:run):jumping&&player>.2&&player<.8?5:run;
  if(rival>0&&rival<1&&to[other]!==from[other])poses[other]=run;
  if(p===1&&to.outcome==='caught'){poses.police=7;poses.thief=6;}
  if(p===1&&to.outcome==='escaped')poses.thief=7;
  return {police:values.police,thief:values.thief,poses,lift:jumping?Math.sin(Math.PI*player):0,player};
}

export function mountChaseScene(root,{role,puzzle,reduced,text,onError=()=>{}}){
  const canvas=root.querySelector('canvas'),stage=createPixelStage(canvas);
  let art=null,width=0,height=0,raf=0,disposed=false,paused=false,animation=null,playVersion=0;
  let state={police:0,thief:puzzle.gap,poses:{police:0,thief:0},lift:0};
  const ready=loadChaseAssets().then(value=>{if(disposed)return false;art=value;root.dataset.scene='ready';draw();return true;}).catch(()=>{if(!disposed){root.dataset.scene='error';onError();}return false;});
  function size(){
    width=Math.max(1,root.clientWidth);height=clamp(width*.43,290,470);
    stage.resize(width,height,stageDot(width,height));draw();
  }
  function draw(){
    if(disposed||!art)return;
    const dot=stage.dot,{rect}=stage,tall=art.atlas[role].frames[0][3]*dot,unit=Math.min(108,width/7.5);
    const margin=Math.max(unit*.9,tall*.85),world=puzzle.finish*unit+margin*2;
    const middle=(state.police+state.thief)/2*unit+margin,follow=state[role]*unit+margin;
    const followWeight=clamp((Math.abs(state.police-state.thief)*unit-width*.7)/(width*.2),0,1);
    const camera=clamp(middle*(1-followWeight)+follow*followWeight-width*.45,0,Math.max(0,world-width));
    const x=n=>margin+n*unit-camera,ground=Math.round(height*.735/dot)*dot;
    const bw=streetDots.width*dot,bh=streetDots.height*dot,pan=(camera/Math.max(1,world-width))*Math.max(0,bw-width);
    // The sidewalk's walking line is 70% down the street picture; feet stay on it.
    stage.begin('#071722');stage.picture(art.street,-pan,ground-bh*streetDots.ground);
    // Paving marks and numbered route stones stay in world space as the camera follows.
    for(let n=0;n<=puzzle.finish;n++){
      const sx=x(n);if(sx<-30||sx>width+30)continue;
      rect(sx,ground+3*dot,dot,3*dot,'#ffe2a0');stage.text(String(n),sx,ground+36);
    }
    const prop=(index,at)=>stage.figure(art.props,art.atlas.props.frames[index],at,ground+2*dot);
    prop(1,x(puzzle.finish));
    for(const n of puzzle.blocks)prop(0,x(n));
    for(const kind of ['police','thief']){
      const lift=kind===role?state.lift*tall*.55:0,captured=state.poses.police===7&&state.poses.thief===6;
      const sx=x(state[kind])+(captured?(kind==='police'?-.4:.4)*tall:0);
      stage.shadow(sx,ground,26*dot);
      stage.figure(art[kind],art.atlas[kind].frames[state.poses[kind]],sx,ground+dot-lift);
      stage.text(text[kind],sx,Math.max(20,ground-tall-lift-10),{colour:kind===role?'#ffcc68':'#dce5df'});
    }
    // Mini route map keeps both actors and offscreen roadblocks observable.
    const mapWidth=Math.min(260,width-40),mx=width-mapWidth-20,my=height-24;
    rect(mx-8,my-5*dot,mapWidth+16,11*dot,'#071722');rect(mx,my,mapWidth,dot,'#41686c');
    for(const n of puzzle.blocks)rect(mx+n/puzzle.finish*mapWidth-dot,my-2*dot,2*dot,5*dot,'#d6782c');
    for(const kind of ['police','thief'])rect(mx+state[kind]/puzzle.finish*mapWidth-dot,my-dot,3*dot,3*dot,kind===role?'#ffcc68':'#dce5df');
    stage.present();
  }
  function cancel(){
    playVersion++;
    cancelAnimationFrame(raf);raf=0;
    if(animation){const resolve=animation.resolve;animation=null;resolve(false);}
  }
  function tick(time){
    if(disposed||paused||!animation)return;
    if(animation.last!==null)animation.elapsed+=Math.min(80,Math.max(0,time-animation.last));
    animation.last=time;
    const progress=animation.duration===0?1:clamp(animation.elapsed/animation.duration,0,1);
    state=chaseMotion(animation.from,animation.to,role,progress);draw();
    if(progress===1){const resolve=animation.resolve;animation=null;raf=0;resolve(true);}
    else raf=requestAnimationFrame(tick);
  }
  const observer=new ResizeObserver(size);observer.observe(root);size();
  return {
    ready,
    reset(){cancel();paused=false;state={police:0,thief:puzzle.gap,poses:{police:0,thief:0},lift:0};draw();},
    show(frame){cancel();paused=false;state=chaseMotion(frame,frame,role,1);draw();},
    async play(from,to){
      cancel();paused=false;
      const version=playVersion;
      if(!await ready||disposed||version!==playVersion)return false;
      if(reduced.matches&&!paused){state=chaseMotion(from,to,role,1);draw();return true;}
      return new Promise(resolve=>{animation={from,to,duration:reduced.matches?0:1180,elapsed:0,last:null,resolve};if(!paused)raf=requestAnimationFrame(tick);});
    },
    pause(value){paused=value;if(value){cancelAnimationFrame(raf);raf=0;}else if(animation){animation.last=null;raf=requestAnimationFrame(tick);}},
    dispose(){disposed=true;cancel();observer.disconnect();}
  };
}
