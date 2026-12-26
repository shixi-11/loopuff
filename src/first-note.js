// The first page: a note for the beast, followed to the letter. The last level writes the same note as code.
import {run} from './runner.js';
import {sceneSize} from './lamp-scene.js';
import {stage,CELL,tips,frames,paintLayers} from './lamp-art.js';

export const orders=Object.freeze(['take','put','left','right']);
export const mostOrders=10;
const spots=[48,129,210],last=spots.length-1,BOX=267;
/** Where the beast starts and where the light lies; `source` marks the level written in code. */
export const noteLevels=Object.freeze([
 {id:'carry',at:1,lamp:1},
 {id:'fetch',at:2,lamp:0},
 {id:'code',at:0,lamp:0,source:'take()\nright()'},
]);

/** What to look at first when the light did not arrive, with the line it shows in. */
function whyNot(level,steps,at,lamp){
 const line=said=>steps.findIndex(step=>step.said===said)+1;
 if(lamp==='tail')return {reason:at===last?'hold':'far',line:0};
 if(line('drop'))return {reason:'early',line:steps.findLastIndex(step=>step.said==='drop')+1};
 if(line('nothing'))return {reason:'missed',line:line('nothing')};
 if(line('empty'))return {reason:'bare',line:line('empty')};
 return {reason:'untouched',line:0};
}
/** Follows the note. Nothing is guessed: an order that cannot be done is still an order. */
export function followNote(level,note){
 let at=level.at,lamp=level.lamp;const steps=[];
 for(const order of note){
  const before={at,lamp};let said;
  if(order==='left')said=at>0?(at--,'left'):'edge';
  if(order==='right')said=at<last?(at++,'right'):'blocked';
  if(order==='take')said=lamp==='tail'?'already':lamp===at?(lamp='tail','take'):'nothing';
  if(order==='put')said=lamp!=='tail'?'empty':at===last?(lamp='box','post'):(lamp=at,'drop');
  steps.push({order,said,before,at,lamp,did:!['edge','blocked','already','nothing','empty'].includes(said),left:last-at});
 }
 return {steps,posted:lamp==='box',at,lamp,why:lamp==='box'?null:whyNot(level,steps,at,lamp)};
}

const helpers=orders.map((name,index)=>`sync fn ${name}() { ${index}.log() return 0 }`).join('\n')+'\n';
/** Reads the note written as code. Each order remembers the piece of code that gave it. */
export function noteFromCode(source){
 const wide=source.search(/[（）；，。｛｝،؛]/);if(wide>=0)return {ok:false,code:'wide',position:wide};
 // A name on its own is no order: the program runs on and nothing happens there.
 const lines=source.split('\n'),nameless=lines.findIndex(line=>new RegExp(`^\\s*(${orders.join('|')})\\s*;?\\s*$`).test(line))+1;
 try{
  const result=run(helpers+source,{trace:true}),given=result.recording.events.filter(event=>event.type==='call'&&event.start>=helpers.length&&orders.includes(event.name));
  if(given.length!==result.logs.length)return {ok:false,code:'order',position:0};
  if(given.length>mostOrders)return {ok:false,code:'long',position:0};
  return {ok:true,nameless,note:given.map(event=>event.name),marks:given.map(event=>[event.start-helpers.length,event.end-helpers.length])};
 }catch(error){
  if(!error?.code)throw error;
  let position=Math.max(0,Math.min(source.length,(error.position??0)-helpers.length));
  // An open bracket is noticed only further on; the line to mend is the one it stands on.
  if(error.code==='syntax'){const open=[];[...source].forEach((mark,index)=>{if('([{'.includes(mark))open.push(index);else if(')]}'.includes(mark))open.pop();});if(open.length)position=open.at(-1);}
  return {ok:false,code:error.code,position};
 }
}

const lengths={left:620,right:620,take:760,drop:760,post:1300};
export const stepLength=step=>lengths[step.said]??1000;
/** One moment of one step, or of the rest before and after when `step` is null. */
export function paintNote(ctx,images,{step,at,lamp},ms,clock){
 const {scale}=sceneSize;ctx.setTransform(scale,0,0,scale,0,0);
 const back=[{file:'back',x:0,y:0}],front=[],top=[];
 const add=(to,file,x,y,extra)=>to.push({file,x:Math.round(x),y:Math.round(y),...extra});
 const glow=(x,alpha=1)=>add(back,'ground-light',x-58,stage.ground-11,{alpha});
 const box=(kind,alpha=1)=>add(back,`box-${kind}`,BOX-32,stage.ground-86,{alpha});
 const ring=(x,y,look=0,alpha=1)=>{add(top,'ring',x-24,y-24,{sx:look*48,sw:48,alpha});};
 const beast=(name,index,x,flip=false)=>add(front,`beast-${name}`,flip?x+CELL.x-CELL.w:x-CELL.x,stage.ground-CELL.y,{sx:index*CELL.w,sw:CELL.w,flip});
 const ground=spot=>[spots[spot]+24,stage.ground-14];
 const lying=spot=>{const [x,y]=ground(spot);glow(x,.8);ring(x,y);};
 const lit=()=>{glow(BOX-6);box('lit');};
 const moving=step&&ms<stepLength(step),was=moving?step.before:{at,lamp};
 if(was.lamp!=='box'&&!(moving&&step.said==='post'))box('empty');else if(was.lamp==='box')lit();
 if(typeof was.lamp==='number'&&!(moving&&step.said==='take'))lying(was.lamp);
 const x=spots[was.at];
 if(!moving){
  const name=lamp==='tail'?'sit-ring':lamp==='box'&&at===last?'sit-lit':'sit-dark',index=Math.floor(clock/210)%frames[name];
  // After a walk to the left it stays turned that way until it does something else.
  const flip=step?.said==='left';beast(name,index,x,flip);if(lamp==='tail'){const [tx,ty]=tips[name][index],rx=flip?x-tx:x+tx;glow(rx);ring(rx,stage.ground+ty);}
 }else if(step.said==='left'||step.said==='right'){
  const flip=step.said==='left',index=Math.floor(ms/75)%8,here=x+(spots[step.at]-x)*ms/stepLength(step),name=was.lamp==='tail'?'walk':'walk-dark';
  beast(name,index,here,flip);if(was.lamp==='tail'){const [tx,ty]=tips.walk[index],rx=flip?here-tx:here+tx;glow(rx);ring(rx,stage.ground+ty);}
 }else if(step.said==='take'||step.said==='drop'){
  const [gx,gy]=ground(was.at),[tx,ty]=tips['sit-dark'][0],part=Math.min(1,ms/520),ease=part*part*(3-2*part),up=step.said==='take'?ease:1-ease;
  beast('sit-dark',0,x);glow(gx);ring(gx+(x+tx-gx)*up,gy+(stage.ground+ty-gy)*up);
 }else if(step.said==='post'){
  const reach=Math.min(7,Math.floor(ms/60)),slip=Math.floor((ms-480)/60);
  if(ms<950){box('slot');beast('put',reach,x);const [tx,ty]=tips.put[reach];if(slip<0){glow(x+tx);ring(x+tx,stage.ground+ty);}else if(slip<6)ring(x+tx+slip*.7,stage.ground+ty,2+slip);}
  else{lit();beast('sit-lit',0,x);}
 }else{
  // It did as told and nothing came of it: it looks both ways.
  const flip=Math.floor(ms/240)%2===1,name=was.lamp==='tail'?'walk':'walk-dark';
  beast(name,0,x,flip);if(was.lamp==='tail'){const [tx,ty]=tips.walk[0],rx=flip?x-tx:x+tx;glow(rx);ring(rx,stage.ground+ty);}
 }
 paintLayers(ctx,images,back);
 // The places it can stand on, so steps can be counted.
 ctx.fillStyle='#a9bfba';spots.forEach((spot,index)=>{ctx.globalAlpha=index===was.at?1:.5;ctx.fillRect(spot-12,stage.ground+4,36,2);});ctx.globalAlpha=1;
 paintLayers(ctx,images,front);paintLayers(ctx,images,top);
}
