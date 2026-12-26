// Runs one picture on a canvas at the pace of pixel art: twelve moments a second.
import {loadScene,sceneSize,number} from './lamp-scene.js';
import {stage,CELL,tips,frames,paintLayers} from './lamp-art.js';
import {mailPlan,paintMail} from './mail-scene.js';

/** `paint(ctx, images, ms, clock)` draws; `length` says when it is over. The last moment keeps breathing. */
export function mountPlayer(canvas,{reduced={matches:false}}={}){
 canvas.width=sceneSize.width*sceneSize.scale;canvas.height=sceneSize.height*sceneSize.scale;
 let now=null,began=0,raf=0,drawn=-1,disposed=false,loaded=false;
 const images=loadScene(()=>{loaded=true;frame(performance.now());});
 function frame(time){
  if(disposed||!now)return;
  const ms=reduced.matches||now.still?Infinity:Math.max(0,time-began);
  if(loaded)now.paint(canvas.getContext('2d'),images,ms,reduced.matches?0:time);
  if(ms>=now.length&&!now.over){now.over=true;now.done?.();}
 }
 function tick(time){if(disposed)return;raf=requestAnimationFrame(tick);const beat=Math.floor(time/80);if(beat===drawn||document.hidden)return;drawn=beat;frame(time);}
 if(!reduced.matches)raf=requestAnimationFrame(tick);
 return {
  /** `still` shows the last moment at once. */
  play(paint,length,{done,still=false}={}){now={paint,length,done,still,over:false};began=performance.now();frame(began);},
  dispose(){disposed=true;if(raf)cancelAnimationFrame(raf);},
 };
}

/** Where the numbers of a run line up, and how long each takes to get there. */
const HOME=74,SHELF=158,GAP=52,EACH=900;
export const shelfLength=count=>count*EACH+300;
/** A run without letters: every printed number leaves the tail and stays. `failed` puts the light out. */
export function paintShelf(values,{failed=false,rest=''}={}){
 return (ctx,images,ms,clock)=>{
  const {scale}=sceneSize;ctx.setTransform(scale,0,0,scale,0,0);
  const list=[{file:'back',x:0,y:0}],labels=[],step=failed?0:Math.min(values.length,Math.floor(ms/EACH)),part=Math.min(1,(ms-step*EACH)/EACH);
  const glow=(x,alpha=1)=>list.push({file:'ground-light',x:Math.round(x-58),y:stage.ground-11,alpha});
  const ring=(x,y,value,look=0)=>{list.push({file:'ring',x:Math.round(x-24),y:Math.round(y-24),sx:look*48,sw:48});if(value!==''&&value!==undefined)labels.push({value:String(value),x:Math.round(x),y:Math.round(y),on:'ring'});};
  const beast=(name,index)=>list.push({file:`beast-${name}`,x:HOME-CELL.x,y:stage.ground-CELL.y,sx:index*CELL.w,sw:CELL.w});
  if(failed){
   // The light goes out: nothing was printed, so no number stays on show.
   const index=Math.floor(clock/210)%frames['sit-dark'],[tx,ty]=tips['sit-dark'][index],slip=Math.floor((ms-350)/90);
   if(slip<6)glow(HOME+tx,Math.min(1,Math.max(0,1-slip/6)));beast('sit-dark',index);if(slip<6)ring(HOME+tx,stage.ground+ty,'',Math.max(0,2+slip));
  }else{
   const next=step<values.length?values[step]:values.length?undefined:rest,held=next!==undefined&&next!=='',name=held?'sit-ring':'sit-dark',index=Math.floor(clock/210)%frames[name],[tx,ty]=tips[name][index];
   const x=HOME+tx,y=stage.ground+ty,way=held&&step<values.length&&ms!==Infinity?Math.max(0,(part-.45)/.55):0,ease=way*way*(3-2*way);
   for(let i=0;i<step;i++)glow(SHELF+(i%4)*GAP,.7);
   if(held)glow(x+(SHELF+(step%4)*GAP-x)*ease);
   beast(name,index);
   for(let i=Math.max(0,step-4);i<step;i++)ring(SHELF+(i%4)*GAP,96,values[i]);
   if(held)ring(x+(SHELF+(step%4)*GAP-x)*ease,y+(96-y)*ease-Math.sin(ease*Math.PI)*18,next);
  }
  paintLayers(ctx,images,list);labels.forEach(item=>number(ctx,item));
 };
}
/** The mailbox picture of a run, or null when it has no mailboxes or shows a number that was never in one. */
export function runPicture({report,failed}){
 if(failed||!report.events.some(event=>event.type==='channel'||event.replyChannel))return null;
 const plan=mailPlan(report);
 return plan&&plan.steps.every(step=>step.event?.type!=='log'||step.held.some(light=>light.value===step.event.value))?letterPicture(report):null;
}
/** A run with letters, or null when the picture cannot hold it. */
export function letterPicture(report,least=1){
 const plan=mailPlan(report,least);if(!plan)return null;
 const starts=[];let length=0;for(const step of plan.steps){starts.push(length);length+=step.length+(length?180:0);}
 return {length,paint:(ctx,images,ms,clock)=>{let cursor=plan.steps.length-1;while(cursor>0&&starts[cursor]>ms)cursor--;paintMail(ctx,images,plan,cursor,ms===Infinity?1e6:ms-starts[cursor],clock,false);}};
}
