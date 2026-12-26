// Plays the beats of a run with the lamp artwork. A lesson page needs three things
// from a scene: its size, its images, and `play`. Another artwork can offer the same.
import {stage,files,lasts,walkTime,HOME_X,paint} from './lamp-art.js';

export const sceneSize={width:stage.width,height:stage.height,scale:4};
export function loadScene(ready){
 const images={};let left=files.length;
 for(const file of files){const image=images[file]=new Image();image.onload=()=>{if(--left===0)ready();};image.onerror=()=>{if(--left===0)ready();};image.src=new URL(`../assets/lamp/${file}.webp?v=1`,import.meta.url).href;}
 return images;
}

/** The states the artwork goes through for one run, each with its beat and its length. */
export function sceneShots(run){
 const shots=[],add=(state,length,beat,options={})=>shots.push({state,length,beat,...options});
 let near=false,inside=[],held='';
 for(const beat of run.beats){
  if(beat.kind==='send'){
   const from=near?-70:HOME_X,options={value:beat.value,from,inside:inside[0]??''};
   add('arrive',walkTime(from),beat,options);add('put',lasts.put,beat,options);inside=beat.after.box;near=true;
  }
  if(beat.kind==='wait'){if(!near)add('come',walkTime(HOME_X),beat,{from:HOME_X});add(inside.length?'waiting':'nothing',900,beat,{value:inside[0]??''});near=true;}
  if(beat.kind==='receive'){if(!near)add('come',walkTime(HOME_X),beat,{from:HOME_X});add('take',lasts.take,beat,{value:beat.value,inside:beat.after.box[0]??''});inside=beat.after.box;held=beat.value;near=true;}
  if(beat.kind==='log')add(held!==''?'taken':inside.length?'waiting':near?'nothing':'home',1100,beat,{value:held!==''?held:inside[0]??'',inside:held!==''?inside[0]??'':''});
 }
 if(run.outcome!=='error'&&!near)add('come',walkTime(HOME_X),null,{from:HOME_X});
 // Where the run ends comes from the run itself, so a shortened replay ends the same way.
 const end=run.state.held??'',rest=run.state.box;
 const last=run.outcome==='error'&&!near?{state:'home',value:run.first??''}:run.outcome==='wrong'&&end!==''?{state:'wrong',value:end,hold:lasts.wrong}:end!==''?{state:'taken',value:end,inside:rest[0]??''}:rest.length?{state:'waiting',value:rest[0]}:{state:'nothing'};
 return {shots,last,length:shots.reduce((sum,shot)=>sum+shot.length,0)};
}

const glyphs={0:'0e11191513110e',1:'040c040404040e',2:'0e11010204081f',3:'1f02040201110e',4:'02060a121f0202',5:'1f101e0101110e',6:'0608101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01020c','-':'0000001f000000','…':'00000000000015'};
const ink={ring:'#fff0c8',window:'#40220a',lamp:'#ffcc68',dim:'#688c89'};
export function number(ctx,{value,x,y,on}){
 const text=/^-?\d{1,3}$/.test(value)&&value.length<4?value:'…',size=[1.5,1.25,.75][text.length-1];
 ctx.fillStyle=ink[on];let left=x-(text.length*6-1)*size/2;const top=y-3.5*size;
 for(const char of text){for(let row=0;row<7;row++){const bits=parseInt(glyphs[char].slice(row*2,row*2+2),16);for(let col=0;col<5;col++)if(bits&(16>>col))ctx.fillRect(left+col*size,top+row*size,size,size);}left+=6*size;}
}
/** Draws one moment. `at` is the time since the run began, or null before a run. */
export function playScene(ctx,images,run,at,clock=0,goal=[],still=false){
 const {scale}=sceneSize;ctx.setTransform(scale,0,0,scale,0,0);
 const show=(state,ms,options)=>paint(ctx,images,state,ms,options).forEach(item=>number(ctx,item));
 if(at===null||!run){show('home',still?0:clock,{value:goal[0]});return {beat:null,done:false,shown:[]};}
 const {shots,last}=run.scene??=sceneShots(run);let left=at,index=0;
 while(index<shots.length&&left>=shots[index].length)left-=shots[index++].length;
 const shot=shots[index];
 if(!shot){show(last.state,last.hold?Math.min(last.hold,still?last.hold:left):still?0:left,{value:last.value??'',inside:last.inside??''});return {beat:null,done:true,shown:run.state.shown};}
 show(shot.state,left,shot);
 const before=run.beats[run.beats.indexOf(shot.beat)-1]?.after.shown||[];
 return {beat:shot.beat,done:false,shown:shot.beat?(shot.beat.kind==='log'?shot.beat.after.shown:before):[]};
}
