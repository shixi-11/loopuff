// A run about letters, drawn with the lamp artwork: every channel is a mailbox,
// every message is a light with its number in it. It draws recorded steps only.
import {stage,CELL,tips,frames,paintLayers} from './lamp-art.js';
import {number,sceneSize} from './lamp-scene.js';

export const mostBoxes=3;
const places=[[216],[150,262],[118,200,282]],PUT=57,SIT=68,PACE=7;
const walk=distance=>Math.abs(distance)<3?0:Math.round(Math.abs(distance)*PACE);
const times={put:1250,fly:900,merge:900,log:900,open:600,other:700,refuse:1300};

/** What is where after each step, or null when there are more mailboxes than the picture holds. */
export function mailPlan(report,least=1){
 const events=report?.events||[],ids=[...new Set(events.filter(event=>event.type==='channel').map(event=>event.channel))];
 for(const event of events)if(event.type==='call'&&event.replyChannel)ids.push(event.replyChannel);
 if(ids.length>mostBoxes)return null;
 const count=Math.max(1,least,ids.length),xs=places[count-1],home=xs[0]-SIT;
 let boxes=xs.map((x,index)=>({x,name:'',letters:[],open:!events.length,id:ids[index]})),held=[],at=Math.max(46,Math.min(62,home-30));
 const steps=[{boxes,held,at,kind:'rest',length:300}];
 for(const event of events){
  const from=at,step={kind:'other',from,length:times.other,event};
  boxes=boxes.map(box=>({...box,letters:[...box.letters]}));held=held.map(light=>({...light}));
  const box=id=>boxes.find(item=>item.id===id);
  const open=(id,name)=>{Object.assign(box(id),{open:true,name});};
  if(event.type==='channel'){open(event.channel,event.name);step.kind='open';step.length=times.open;}
  if(event.type==='call'&&event.replyChannel){open(event.replyChannel,event.name+'()');step.kind='open';}
  if(event.type==='send'){
   // A number that has been shown is done with once a new letter is on its way.
   held=held.filter(light=>!light.shown||light.value===event.value);
   const target=box(event.channel),carried=held.findIndex(light=>light.value===event.value);if(carried>=0)held.splice(carried,1);
   target.letters.push(event.value);at=target.x-SIT;
   Object.assign(step,{kind:'send',box:boxes.indexOf(target),value:event.value,walk:walk(target.x-PUT-from)});step.length=step.walk+times.put;
  }
  if(event.type==='wait'){at=home;step.kind='wait';step.walk=walk(home-from);step.length=step.walk+times.other;}
  if(event.type==='receive'){
   const lights=event.channels.map(id=>boxes.indexOf(box(id)));
   held=held.filter(light=>!light.shown);
   event.values.forEach((value,index)=>{const letters=boxes[lights[index]].letters;letters.splice(letters.indexOf(value),1);held.push({value});});
   held=held.slice(-mostBoxes);at=lights.length>1?home:boxes[lights[0]].x-SIT;
   Object.assign(step,{kind:'receive',lights,values:event.values,walk:walk(at-from)});step.length=step.walk+times.fly;
  }
  if(event.type==='calculate'&&held.length){
   const used=[];for(const value of [event.left,event.right]){const index=held.findIndex((light,index)=>light.value===value&&!used.includes(index));if(index>=0)used.push(index);}
   // A comparison leaves the numbers as they were; arithmetic turns them into one.
   if(used.length&&/^-?\d+$/.test(event.value)){const before=held;held=held.filter((_,index)=>!used.includes(index));held.splice(Math.min(...used),0,{value:event.value});Object.assign(step,{kind:'merge',before,length:times.merge});}
  }
  if(event.type==='log'){step.length=times.log;held=held.map(light=>light.value===event.value?{...light,shown:true}:light);}
  steps.push({...step,boxes,held,at});
 }
 return {steps,count};
}
/** Layers and numbers for one moment, mailboxes first, then the beast: `ms` since the step began, `clock` for breathing. */
export function mailPicture(plan,cursor,ms,clock=0,refused=false){
 const step=plan.steps[Math.min(cursor,plan.steps.length-1)],before=plan.steps[Math.max(0,cursor-1)]||step;
 const list=[{file:'back',x:0,y:0}],text=[],over=[],numbers=[];
 const add=(to,file,x,y,extra)=>to.push({file,x:Math.round(x),y:Math.round(y),...extra});
 const done=ms>=step.length,moving=!done&&step.walk>ms,late=ms-(step.walk||0);
 const boxAt=(box,kind,alpha=1)=>add(list,`box-${kind}`,box.x-32,stage.ground-86,{alpha:alpha*(box.open?1:.4)});
 const glow=(x,alpha=1,y=stage.ground)=>add(list,'ground-light',x-58,y-11,{alpha});
 const ring=(x,y,value,look=0)=>{add(over,'ring',x-24,y-24,{sx:look*48,sw:48});if(value!=='')numbers.push({value:String(value),x:Math.round(x),y:Math.round(y),on:'ring'});};
 const beast=(name,frame,x,flip=false)=>add(over,`beast-${name}`,flip?x+CELL.x-CELL.w:x-CELL.x,stage.ground-CELL.y,{sx:frame*CELL.w,sw:CELL.w,flip});
 const loop=(name,pace)=>Math.floor(clock/pace)%frames[name];
 const sending=step.kind==='send'&&!done,taking=step.kind==='receive'&&!done;
 // Until a letter drops in or lifts out, its mailbox looks as it did a step earlier.
 const shown=sending&&late<950||taking&&late<0?before.boxes:step.boxes;
 shown.forEach((box,index)=>{
  const now={...box,open:step.boxes[index].open},active=(sending&&late>=0&&index===step.box&&late<950)||(taking&&late>=0&&late<200&&step.lights.includes(index));
  if(box.letters.length){glow(box.x-6,.92+.08*Math.sin(clock/900));boxAt(now,'lit');text.push({value:String(box.letters[0]),x:box.x-6,y:105,on:'window'});}
  else boxAt(now,active?'slot':'empty',step.kind==='open'&&!done&&!before.boxes[index].open&&box.open?.4+.6*Math.min(1,ms/500):1);
 });
 const lights=(held,x,name,frame)=>{const [tx,ty]=tips[name][frame];held.forEach((light,index)=>ring(x+tx,stage.ground+ty-index*27,light.value));if(held.length)glow(x+tx);};
 const sit=(held,x)=>{
  const near=step.boxes.some(box=>box.letters.length&&Math.abs(box.x-SIT-x)<3),name=held.length?'sit-ring':near?'sit-lit':'sit-dark',frame=loop(name,210);
  beast(name,frame,x);lights(held,x,name,frame);
 };
 if(moving){
  const goal=step.kind==='send'?step.boxes[step.box].x-PUT:step.at,x=step.from+(goal-step.from)*ms/step.walk,flip=goal<step.from,name=step.kind==='send'?'walk':'walk-dark',frame=Math.floor(ms/75)%8;
  beast(name,frame,x,flip);if(step.kind==='send'){const [tx,ty]=tips.walk[frame],rx=flip?x-tx:x+tx;ring(rx,stage.ground+ty,step.value);glow(rx);}
 }else if(sending){
  const x=step.boxes[step.box].x-PUT,reach=Math.min(7,Math.floor(late/60)),slip=Math.floor((late-480)/60);
  if(late<950){beast('put',reach,x);const [tx,ty]=tips.put[reach];if(slip<0){ring(x+tx,stage.ground+ty,step.value);glow(x+tx);}else if(slip<6)ring(x+tx+slip*.7,stage.ground+ty,'',2+slip);}
  else beast('walk-dark',0,x+(step.at-x)*Math.min(1,(late-950)/300));
 }else if(taking){
  const kept=step.held.slice(0,Math.max(0,step.held.length-step.values.length)),name='sit-dark',frame=0,[tx,ty]=tips[name][frame];
  beast(name,frame,step.at);kept.forEach((light,index)=>ring(step.at+tx,stage.ground+ty-index*27,light.value));
  // Letters that are waited for together leave at the same moment.
  const way=Math.min(1,late/(times.fly-150)),ease=way*way*(3-2*way);
  step.lights.forEach((index,order)=>{const box=step.boxes[index],x0=box.x-9,y0=82,x1=step.at+tx,y1=stage.ground+ty-(kept.length+order)*27;ring(x0+(x1-x0)*ease,y0+(y1-y0)*ease-Math.sin(ease*Math.PI)*(26+order*8),way<.12?'':step.values[order],way<.12?5-Math.floor(way/.024):0);});
  glow(step.at+tx,ease);
 }else if(step.kind==='merge'&&!done&&ms<450){
  const x=step.at,frame=loop('sit-ring',210),[tx,ty]=tips['sit-ring'][frame],pull=ms/450;
  beast('sit-ring',frame,x);step.before.slice().reverse().forEach((light,back)=>{const index=step.before.length-1-back;ring(x+tx,stage.ground+ty-index*27*(1-pull*pull),light.value);});glow(x+tx);
 }else if(refused&&step.held.length){
  const frame=Math.min(9,Math.floor(Math.max(0,ms-step.length-250)/90)),[tx,ty]=tips.refuse[frame];
  beast('refuse',frame,step.at);ring(step.at+tx,stage.ground+ty,step.held.at(-1).value,frame>6?1:0);glow(step.at+tx,1-frame*.055);
 }else sit(step.held,step.at);
 return {list,text,over,numbers};
}
export function paintMail(ctx,images,plan,cursor,ms,clock,refused){
 const {scale}=sceneSize;ctx.setTransform(scale,0,0,scale,0,0);
 const {list,text,over,numbers}=mailPicture(plan,cursor,ms,clock,refused);
 // A number in a mailbox window belongs to the mailbox: the beast walks in front of both.
 paintLayers(ctx,images,list);text.forEach(item=>number(ctx,item));
 paintLayers(ctx,images,over);numbers.forEach(item=>number(ctx,item));
}
