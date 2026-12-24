// The mailbox picture: a letter is sent, waits, and is taken. Every movement comes
// from the recorded run of the learner's own program; nothing here is scripted.
// Art is 240 × 120 pixels. Numbers on letters are program values, not wording.
export const sceneSize={width:240,height:120,scale:4};
export const sceneSheet=new URL('../assets/mailbox-scene.webp?v=1',import.meta.url).href;
const flag={sx:59,sy:120,w:38,h:48,x:113,y:45},arms={sx:0,sy:120,w:59,h:37,x:134,y:61};
const box={x:102,y:65},hands={x:159,y:82},board={x:206,y:60},durations={send:950,receive:750,log:650,wait:1300};
const color={paper:'#f7f8ee',shade:'#a3c0cc',ink:'#0b1a21',stamp:'#ea735f',eye:'#7fd4f4',gold:'#f6bd4c',green:'#82e0ae',dark:'#0a1820',cloud:'#dce5df'};

/** Beats of one run: what moved, the code that moved it, and the scene afterwards. */
export function mailboxBeats(report,goal){
 const beats=[],state={box:[],held:null,board:[],waiting:false};
 const push=(kind,event,value)=>beats.push({kind,value,start:event.start,end:event.end,duration:durations[kind],after:structuredClone(state)});
 for(const event of report?.events||[]){
  if(event.reply)continue;
  if(event.type==='send'){state.box.push(event.value);push('send',event,event.value);}
  if(event.type==='wait'){state.waiting=true;push('wait',event);}
  if(event.type==='receive'){for(const value of event.values)state.box.splice(state.box.indexOf(value),1);state.held=event.values.at(-1);state.waiting=false;push('receive',event,state.held);}
  if(event.type==='log'){state.board.push(event.value);push('log',event,event.value);}
 }
 return {beats,length:beats.reduce((sum,beat)=>sum+beat.duration,0),outcome:mailboxOutcome(report,state,goal),state};
}
/** What the learner should hear about, most useful first. */
export function mailboxOutcome(report,state,goal){
 if(!report)return 'idle';
 if(!report.ok)return 'error';
 const got=state.board.join('\n')===goal.join('\n');
 if(state.held===null)return state.waiting?(got?'shortcut':'waiting'):state.box.length?'unread':got?'shortcut':'nothing';
 return got?'passed':state.board.length?'wrong':'silent';
}

const glyphs={0:'0e11191513110e',1:'040c040404040e',2:'0e11010204081f',3:'1f02040201110e',4:'02060a121f0202',5:'1f101e0101110e',6:'0608101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01020c','-':'0000001f000000','…':'00000000000015'};
const digits=value=>{const text=String(value);return /^-?\d{1,5}$/.test(text)?text:'…';};
function number(ctx,value,x,y,size,fill){
 ctx.fillStyle=fill;
 for(const char of digits(value)){for(let row=0;row<7;row++){const bits=parseInt(glyphs[char].slice(row*2,row*2+2),16);for(let col=0;col<5;col++)if(bits&(16>>col))ctx.fillRect(x+col*size,y+row*size,size,size);}x+=6*size;}
}
const wide=(value,size=1)=>(digits(value).length*6-1)*size;
function letter(ctx,value,cx,cy){
 const w=Math.max(17,wide(value)+10),h=13,x=Math.round(cx-w/2),y=Math.round(cy-h/2);
 ctx.fillStyle=color.ink;ctx.fillRect(x-1,y-1,w+2,h+2);
 ctx.fillStyle=color.shade;ctx.fillRect(x,y,w,h);ctx.fillStyle=color.paper;ctx.fillRect(x,y,w-1,h-1);
 ctx.fillStyle=color.stamp;ctx.fillRect(x+w-5,y+1,3,4);
 number(ctx,value,x+3,y+3,1,color.ink);
}
function thought(ctx,paint){
 ctx.fillStyle=color.cloud;
 for(const [x,y,w,h] of [[137,10,30,26],[135,13,34,20],[153,38,4,3],[157,42,2,2]])ctx.fillRect(x,y,w,h);
 paint(152,23);
}
function face(ctx,mood,look){
 const eye=(x,y,w,h)=>ctx.fillRect(x+look,y,w,h);ctx.fillStyle=color.eye;
 if(mood==='closed'){eye(152,65,4,1);eye(162,65,4,1);}
 else if(mood==='happy'){for(const x of [152,162]){eye(x,64,1,2);eye(x+1,62,2,2);eye(x+3,64,1,2);}ctx.fillRect(157,67,4,1);ctx.fillRect(156,66,1,1);ctx.fillRect(161,66,1,1);}
 else if(mood==='puzzled'){eye(152,61,3,5);eye(162,64,3,2);ctx.fillRect(157,68,3,1);ctx.fillRect(160,67,1,1);}
 else{eye(152,61,3,5);eye(162,61,3,5);}
}
const ease=t=>t<.5?2*t*t:1-(2-2*t)**2/2,mix=(a,b,t)=>a+(b-a)*t;

/** Draw one moment. `at` is time since the run began; before a run it is null. */
export function drawMailbox(ctx,sheet,run,at,clock=0,goal=[],still=false){
 const {width,height,scale}=sceneSize;ctx.imageSmoothingEnabled=false;ctx.setTransform(scale,0,0,scale,0,0);
 let left=at??0,index=0;const beats=at===null?[]:run.beats;
 while(index<beats.length&&left>=beats[index].duration)left-=beats[index++].duration;
 const beat=beats[index],before=beats[index-1]?.after||{box:[],held:null,board:[],waiting:false},t=beat?ease(left/beat.duration):1,done=at!==null&&!beat,outcome=done?run.outcome:'';
 let {box:inside,held,board:shown,waiting}=before;
 if(beat?.kind==='receive'){inside=beat.after.box;held=null;waiting=false;}
 if(beat?.kind==='log'&&t>.5)shown=beat.after.board;
 if(beat?.kind==='wait')waiting=true;
 const joy=outcome==='passed',asleep=waiting&&done&&(still||left>2600),image=(p)=>ctx.drawImage(sheet,p.sx,p.sy,p.w,p.h,p.x,p.y,p.w,p.h);
 ctx.drawImage(sheet,0,0,width,height,0,0,width,height);
 if(inside.length||beat?.kind==='receive')image(flag);
 if(joy)image(arms);
 inside.slice(0,4).map((value,i)=>[value,i]).reverse().forEach(([value,i])=>letter(ctx,value,box.x,box.y-i*4));
 // Eyes follow the letter; now and then the robot blinks.
 const blink=!still&&clock%4200<140,toBox=beat?.kind==='send'||waiting||at===null||outcome==='unread';
 face(ctx,asleep||blink&&!joy?'closed':joy?'happy':outcome==='wrong'||outcome==='silent'||outcome==='shortcut'?'puzzled':'open',toBox?-1:beat?.kind==='log'?1:0);
 if(asleep){ctx.fillStyle='#7a4414';ctx.fillRect(158,43,4,4);}
 if(held!==null)letter(ctx,held,hands.x,hands.y);
 if(shown.length){
  if(shown.length===1&&wide(shown[0],2)<=34)number(ctx,shown[0],Math.round(board.x-wide(shown[0],2)/2),board.y-7,2,color.gold);
  else shown.slice(-2).forEach((value,i)=>number(ctx,value,Math.round(board.x-wide(value)/2),board.y-9+i*10,1,color.gold));
 }
 if(beat?.kind==='log'&&t<=.5){ctx.fillStyle=color.gold;const x=Math.round(mix(172,190,t*2));ctx.fillRect(x,64,2,2);ctx.fillRect(x-4,64,1,1);}
 if(joy){
  ctx.fillStyle=color.green;ctx.fillRect(185,41,4,4);ctx.fillRect(222,41,4,4);
  if(still||left<1500)for(let i=0;i<10;i++){const p=still?.55:left/1500,angle=i*.63+3.3,r=10+p*(18+i%3*6),x=Math.round(159+Math.cos(angle)*r*1.2),y=Math.round(52+Math.sin(angle)*r+p*p*8);ctx.fillStyle=[color.gold,color.eye,color.stamp,color.green][i%4];if(p<.9||i%2)ctx.fillRect(x,y,2,2);}
 }
 // One bubble at a time: the letter it hopes for, or the wait itself.
 if(waiting&&!asleep)thought(ctx,(x,y)=>{for(let i=0;i<3;i++){ctx.fillStyle=still||Math.floor(clock/350)%4>i?color.ink:color.shade;ctx.fillRect(x-9+i*8,y-1,3,3);}});
 else if(at===null||outcome==='wrong')thought(ctx,(x,y)=>letter(ctx,goal[0],x,y));
 if(beat?.kind==='send'){const y=mix(46,box.y,t)-Math.sin(t*Math.PI)*24;letter(ctx,beat.value,mix(-12,box.x,t),y);}
 if(beat?.kind==='receive'){const y=mix(box.y,hands.y,t)-Math.sin(t*Math.PI)*22;letter(ctx,beat.value,mix(box.x,hands.x,t),y);}
 return {beat:beat||null,done};
}
