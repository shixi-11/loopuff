import {createPixelStage,stageDot,streetDots} from './pixel-stage.js';
import {loadChaseAssets} from './chase-scene.js';
import {pursuitSegment,pursuitPosition,pursuitJumpHeight} from './pursuit.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const sharedStreet=(a,b)=>a.road===b.road&&a.section===b.section&&a.path===b.path;
export function mountPursuitScene(root,{getState,text,roles,onError=()=>{}}){
 const canvas=root.querySelector('canvas'),stage=createPixelStage(canvas);let art=null,disposed=false,width=0,height=0;
 const ready=loadChaseAssets().then(value=>{if(disposed)return false;art=value;root.dataset.scene='ready';draw();return true;}).catch(()=>{if(!disposed){root.dataset.scene='error';onError();}return false;});
 function size(){
  width=Math.max(1,root.clientWidth);height=clamp(Math.min(width*.46,innerHeight-300),280,610);if(root.closest('.is-expanded'))height=Math.max(180,root.clientHeight);
  stage.resize(width,height,stageDot(width,height));draw();
 }
 const prop=(index,x,y)=>stage.figure(art.props,art.atlas.props.frames[index],x,y);
 function person(state,role,x,ground,rows){
  const a=state.actors[role],dot=stage.dot,tall=art.atlas[role].frames[0][3]*dot,lift=pursuitJumpHeight(a)*tall*.32;
  const pose=state.outcome==='caught'?(role==='police'?7:6):state.outcome==='escaped'&&role==='thief'?7:a.delayMs?6:a.jumpMs?5:state.status==='running'?1+Math.floor(a.travelled*2)%4:0;
  const frame=art.atlas[role].frames[pose];
  if(!rows)stage.shadow(x,ground,26*dot);
  stage.figure(art[role],frame,x,ground+dot-lift,{flip:a.direction===-1,rows:rows?Math.min(rows,frame[3]):frame[3]});
  if(!rows&&state.status!=='finished')stage.text(roles[role],x,Math.max(22,ground-tall-lift-10),{colour:role===state.role?'#ffcc68':'#dce5df'});
 }
 function draw(){
  if(disposed||!width||!art)return;
  const state=getState(),role=state.role,other=role==='police'?'thief':'police',a=state.actors[role],b=state.actors[other],route=pursuitSegment(state,role),dot=stage.dot,{rect}=stage;
  const ground=Math.round(height*.77/dot)*dot,tall=art.atlas[role].frames[0][3]*dot,unit=width<600?13:17,anchor=width*.44,x=n=>anchor+(n-a.distance)*unit;
  const bw=streetDots.width*dot,bh=streetDots.height*dot,pan=(Math.sin(pursuitPosition(state,role)/700)+1)/2*Math.max(0,bw-width);
  stage.begin('#071722');stage.picture(art.street,-pan,ground-bh*streetDots.ground);
  if(route.terrain===3)stage.mesh(0,0,width,height,'#0f2630');
  const first=Math.max(0,Math.floor((a.distance-anchor/unit)/10)*10),last=Math.min(route.length,a.distance+(width-anchor)/unit);
  for(let n=first;n<=last;n+=10){rect(x(n),ground+3*dot,dot,3*dot,'#ffe2a0');stage.text(`${n}m`,x(n),ground+34,{size:12});}
  for(const point of route.obstacles){const sx=x(point);if(sx< -100||sx>width+100)continue;prop(0,sx,ground+2*dot);}
  for(const [i,point]of route.pickups.entries()){
   if(a.collected.includes(`${a.road}:${a.section}:${a.path}:${i}`))continue;
   const sx=x(point);if(sx< -30||sx>width+30)continue;
   stage.box(sx-6*dot,ground-16*dot,12*dot,12*dot,'#dce5df','#071722');rect(sx-3*dot,ground-11*dot,6*dot,2*dot,'#d6782c');rect(sx-dot,ground-13*dot,2*dot,6*dot,'#d6782c');
  }
  if(a.road==='exit'&&x(200)<width+200)prop(1,x(200),ground+2*dot);
  else if(x(route.length)>-30&&x(route.length)<width+30){rect(x(route.length),ground-24*dot,dot,26*dot,'#9fb5b1');rect(x(route.length)+dot,ground-24*dot,10*dot,6*dot,'#ffcc68');}
  person(state,role,anchor,ground);
  const same=sharedStreet(a,b)||state.outcome==='caught',otherX=sharedStreet(a,b)?x(b.distance):anchor+(pursuitPosition(state,other)-pursuitPosition(state,role))*unit;
  if(same&&otherX>-tall&&otherX<width+tall)person(state,other,otherX,ground);
  else{
   // The rival is on another street: a small window shows them from the knees up.
   const insetW=Math.min(224,width*.43),insetH=44*dot+44,left=width-insetW-12,top=12;
   stage.box(left,top,insetW,insetH,'#0a1a22','#41686c');rect(left+dot,top+insetH-3*dot,insetW-2*dot,2*dot,'#1b3a44');
   person(state,other,left+insetW/2,top+insetH-2*dot,42);
   stage.text(text.rivalStreet,left+insetW/2,top+20,{size:12,room:insetW-14});
   stage.text(`${roles[other]} · ${Math.min(21,b.section+1)} / 20 · ${b.path===1?text.alley:text.wide}`,left+insetW/2,top+37,{colour:'#9fb5b1',size:11,room:insetW-14});
  }
  const mapLeft=24,mapRight=width-24,mapY=height-26;
  rect(mapLeft-8,mapY-4*dot,mapRight-mapLeft+16,9*dot+4,'#071722');
  for(const [i,kind]of ['police','thief'].entries()){
   const y=mapY+i*4*dot;rect(mapLeft,y,mapRight-mapLeft,dot,'#284b53');
   for(let n=0;n<=20;n++)rect(mapLeft+n/20*(mapRight-mapLeft),y-dot,dot,3*dot,'#284b53');
   rect(mapLeft+clamp(pursuitPosition(state,kind)/4720,0,1)*(mapRight-mapLeft)-dot,y-dot,3*dot,3*dot,kind==='police'?'#dce5df':'#ffcc68');
  }
  stage.present();
 }
 const observer=new ResizeObserver(size);observer.observe(root);window.addEventListener('resize',size);size();
 return {ready,draw,resize:size,dispose(){disposed=true;observer.disconnect();window.removeEventListener('resize',size);}};
}
