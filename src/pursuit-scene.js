import {createPixelStage,stageDot} from './pixel-stage.js';
import {createStreet} from './street-view.js';
import {loadChaseAssets} from './chase-scene.js';
import {pursuitSegment,pursuitPosition,pursuitJumpHeight} from './pursuit.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const sharedStreet=(a,b)=>a.road===b.road&&a.section===b.section&&a.path===b.path;
export function mountPursuitScene(root,{getState,text,roles,onError=()=>{}}){
 const canvas=root.querySelector('canvas'),stage=createPixelStage(canvas),street=createStreet(stage);let art=null,disposed=false,width=0,height=0,place=null,walked=0;
 const ready=loadChaseAssets().then(value=>{if(disposed)return false;art=value;root.dataset.scene='ready';draw();return true;}).catch(()=>{if(!disposed){root.dataset.scene='error';onError();}return false;});
 function size(){
  width=Math.max(1,root.clientWidth);height=clamp(Math.min(width*.46,innerHeight-300),280,610);if(root.closest('.is-expanded'))height=Math.max(180,root.clientHeight);
  stage.resize(width,height,stageDot(width,height));draw();
 }
 const prop=(index,x,y)=>stage.figure(art.props,art.atlas.props.frames[index],x,y);
 /** `rows` cuts the figure for the small window; `limit` keeps a name clear of that window. */
 function person(state,role,x,ground,{rows,limit}={}){
  const a=state.actors[role],dot=stage.dot,tall=art.atlas[role].frames[0][3]*dot,lift=rows?0:pursuitJumpHeight(a)*tall*.32;
  const pose=state.outcome==='caught'?(role==='police'?7:6):state.outcome==='escaped'&&role==='thief'?7:a.delayMs?6:a.jumpMs?5:state.status==='running'?1+Math.floor(a.travelled*2)%4:0;
  const frame=art.atlas[role].frames[pose];
  if(!rows)stage.shadow(x,ground,26*dot);
  stage.figure(art[role],frame,x,ground+dot-lift,{flip:a.direction===-1,rows:rows?Math.min(rows,frame[3]):frame[3]});
  if(!rows&&state.status!=='finished')stage.text(roles[role],x,Math.max(22,ground-tall-lift-10),{colour:role===state.role?'#ffcc68':'#dce5df',limit});
 }
 function draw(){
  if(disposed||!width||!art)return;
  const state=getState(),role=state.role,other=role==='police'?'thief':'police',a=state.actors[role],b=state.actors[other],route=pursuitSegment(state,role),dot=stage.dot,{rect}=stage;
  const ground=Math.round(height*.77/dot)*dot,tall=art.atlas[role].frames[0][3]*dot,unit=width<600?13:17,anchor=width*.44,x=n=>anchor+(n-a.distance)*unit;
  // Distances start again on every stretch; the scenery goes on from where it was.
  const stretch=`${a.road}:${a.section}:${a.path}`;if(place&&place.stretch!==stretch)walked+=place.distance-a.distance;place={stretch,distance:a.distance};
  stage.begin('#0a1a22');street.draw({camera:(walked+a.distance)*unit-anchor,ground,width,height,alley:route.path===1});
  const first=Math.max(0,Math.floor((a.distance-anchor/unit)/10)*10),last=Math.min(route.length,a.distance+(width-anchor)/unit);
  for(let n=first;n<=last;n+=10){rect(x(n),ground+3*dot,dot,3*dot,'#ffe2a0');stage.text(`${n}m`,x(n),ground+6*dot+14,{size:12});}
  for(const point of route.obstacles){const sx=x(point);if(sx< -100||sx>width+100)continue;prop(0,sx,ground+2*dot);}
  for(const [i,point]of route.pickups.entries()){
   if(a.collected.includes(`${a.road}:${a.section}:${a.path}:${i}`))continue;
   const sx=x(point);if(sx< -30||sx>width+30)continue;
   stage.box(sx-6*dot,ground-16*dot,12*dot,12*dot,'#dce5df','#071722');rect(sx-3*dot,ground-11*dot,6*dot,2*dot,'#d6782c');rect(sx-dot,ground-13*dot,2*dot,6*dot,'#d6782c');
  }
  if(a.road==='exit'&&x(200)<width+200)prop(1,x(200),ground+2*dot);
  else if(x(route.length)>-30&&x(route.length)<width+30){rect(x(route.length),ground-24*dot,dot,26*dot,'#9fb5b1');rect(x(route.length)+dot,ground-24*dot,10*dot,6*dot,'#ffcc68');}
  const same=sharedStreet(a,b)||state.outcome==='caught',otherX=sharedStreet(a,b)?x(b.distance):anchor+(pursuitPosition(state,other)-pursuitPosition(state,role))*unit;
  const inset=!(same&&otherX>-tall&&otherX<width+tall),insetW=Math.min(224,width*.43),insetLeft=width-insetW-12;
  person(state,role,anchor,ground,{limit:inset?insetLeft-6:Infinity});
  if(!inset)person(state,other,otherX,ground);
  else{
   // The rival is on another street: a small window shows them from the knees up.
   // It stays above the barriers.
   const top=12,left=insetLeft,insetH=Math.max(44+16*dot,Math.min(44*dot+44,ground-27*dot-top));
   stage.box(left,top,insetW,insetH,'#0a1a22','#41686c');rect(left+dot,top+insetH-3*dot,insetW-2*dot,2*dot,'#1b3a44');
   stage.clip(left+dot,top+dot,insetW-2*dot,insetH-2*dot,()=>person(state,other,left+insetW/2,top+insetH-2*dot,{rows:Math.min(42,Math.floor((insetH-40)/dot)-2)}));
   stage.text(text.rivalStreet,left+insetW/2,top+20,{size:12,room:insetW-14});
   stage.text(`${roles[other]} · ${Math.min(21,b.section+1)} / 20 · ${b.path===1?text.alley:text.wide}`,left+insetW/2,top+37,{colour:'#9fb5b1',size:11,room:insetW-14});
  }
  const mapLeft=24,mapRight=width-24,mapY=height-8*dot-8;
  rect(mapLeft-8,mapY-3*dot,mapRight-mapLeft+16,11*dot,'#071722');
  for(const [i,kind]of ['police','thief'].entries()){
   const y=mapY+i*4*dot;rect(mapLeft,y,mapRight-mapLeft,dot,'#284b53');
   for(let n=0;n<=20;n++)rect(mapLeft+n/20*(mapRight-mapLeft),y-dot,dot,3*dot,'#284b53');
   rect(mapLeft+clamp(pursuitPosition(state,kind)/4720,0,1)*(mapRight-mapLeft)-dot,y-dot,3*dot,3*dot,kind===role?'#ffcc68':'#dce5df');
  }
  stage.present();
 }
 const observer=new ResizeObserver(size);observer.observe(root);window.addEventListener('resize',size);size();
 return {ready,draw,resize:size,dispose(){disposed=true;observer.disconnect();window.removeEventListener('resize',size);}};
}
