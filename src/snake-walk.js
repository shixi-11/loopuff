import {screenRatio} from './pixel-stage.js';

// The game reads one displayed integer as the number of cells the snake moves.
// It is not a Tolang built-in and never changes the runner's language semantics.
export function walkOutcome(logs,target,maximum=12){
  if(logs.length!==1||!/^\d+$/.test(String(logs[0])))return {valid:false};
  const distance=Number(logs[0]);
  if(!Number.isSafeInteger(distance)||distance>maximum)return {valid:false};
  return {valid:true,distance,target,landed:distance===target,
    direction:distance<target?'short':distance>target?'long':'landed'};
}
/** The snake after some steps as [column, rows below the lane], head first: five cells, one more once it has eaten. */
export function snakeCells(steps,ate=false){
  // It comes in from the lower left, turns up at column -2 and then follows the lane.
  return Array.from({length:ate?6:5},(_,i)=>{const n=steps-i;return n>=-2?[n,0]:[n+1,1];});
}

const cells=16,rows=3,lane=1,stepMs=170;

export function mountSnakeWalk(root,{target,text,reduced}){
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),status=root.querySelector('[role=status]');
  // Everything is drawn small, one dot at a time, then enlarged by a whole number.
  const small=document.createElement('canvas'),pen=small.getContext('2d');
  let width=800,height=320,scale=1,dot=2,cell=14,timer=0,disposed=false,outcome=null,shown=0;
  const fill=(key,number)=>text[key].replace('{n}',String(number));
  const paint=(x,y,w,h,colour)=>{pen.fillStyle=colour;pen.fillRect(x,y,w,h);};
  // The first cell the head stands on is 0; three cells before it hold the body.
  const left=()=>Math.floor((small.width-cells*cell)/2),at=n=>left()+(n+3)*cell,top=4;
  function fruit(){
    const x=at(target)+Math.floor((cell-8)/2),y=top+lane*cell+Math.floor((cell-10)/2);
    paint(x+1,y+2,6,8,'#ffcc68');paint(x,y+4,8,4,'#ffcc68');paint(x+2,y+3,2,2,'#ffe2a0');paint(x+4,y,3,2,'#8fd4a4');paint(x+1,y+9,6,1,'#d6782c');
  }
  // The head: corners cut by a dot, lit along the top, shaded below.
  function lump(x,y,size,[light,main,shade]){
    paint(x+1,y,size-2,size,main);paint(x,y+1,size,size-2,main);
    paint(x+1,y,size-2,1,light);paint(x+1,y+size-2,size-2,1,shade);paint(x+2,y+size-1,size-4,1,shade);
  }
  function snake(steps,ate){
    const y=top+lane*cell,body=snakeCells(steps,ate),inset=Math.max(1,Math.round(cell*.14)),size=cell-2*inset;
    const main=['#6ad8d2','#63bcbf'],spot=(i,j=0,k=0)=>[at(body[i][0])+j,y+body[i][1]*cell+k];
    // Link every cell to the one before it, tail first, so the body is unbroken even at the corner.
    for(let i=body.length-1;i>0;i--){
      const last=i===body.length-1,slim=last?Math.round(cell*.3):inset,wide=cell-2*slim,[x,line]=spot(i,slim,slim),dx=body[i-1][0]-body[i][0],dy=body[i-1][1]-body[i][1];
      paint(x,line,wide,wide,main[i%2]);
      if(dx)paint(x+wide,line,cell-wide,wide,main[i%2]);else if(dy)paint(x,line-(cell-wide),wide,cell-wide,main[i%2]);
    }
    // Light along the top edge and shade along the lower one, left out where two cells meet.
    for(let i=body.length-1;i>0;i--){
      const last=i===body.length-1,slim=last?Math.round(cell*.3):inset,wide=cell-2*slim,[x,line]=spot(i,slim,slim);
      const up=body[i-1][1]!==body[i][1],below=!last&&body[i+1][1]!==body[i][1],reach=up?wide:last?cell-slim+inset:cell,skip=below?wide:0;
      paint(x+skip,line+wide-2,reach-skip,2,'#3f979b');
      if(up)paint(x+wide-1,line-(cell-wide),1,cell-2,'#3f979b');else paint(x,line,reach,1,'#9fe9e4');
      if(!last)for(const row of [.36,.56]){const [sx,sy]=spot(i,(cell>>1)-1,Math.round(cell*row));paint(sx,sy,2,1,'#3f979b');}
    }
    const x=at(steps),eye=Math.max(1,Math.round(cell/7)),edge=Math.max(1,Math.round(cell*.08));
    lump(x,y+edge,cell-2*edge,['#e4fffb','#b3fff4','#6ad8d2']);
    for(const line of [y+edge+eye,y+cell-edge-2*eye-1])paint(x+cell-2*eye-3*edge,line,eye,eye,'#102c35');
    if(!ate&&steps<12){const front=x+cell-2*edge,middle=y+(cell>>1)-1;paint(front,middle,3,1,'#d6782c');paint(front+3,middle-1,1,1,'#d6782c');paint(front+3,middle+1,1,1,'#d6782c');}
  }
  function draw(steps=0){
    if(disposed)return;
    shown=steps;const x=left(),high=rows*cell,ate=!!outcome?.landed&&steps===outcome.distance;
    paint(0,0,small.width,small.height,'#071722');
    paint(x-2,top-2,cells*cell+4,high+4,'#41686c');paint(x,top,cells*cell,high,'#0f2630');
    for(let j=0;j<rows;j++)for(let i=0;i<cells;i++)paint(x+i*cell+(cell>>1),top+j*cell+(cell>>1),1,1,'#284b53');
    for(let i=1;i<=(outcome?steps:0);i++)paint(at(i-1)+(cell>>1)-1,top+lane*cell+(cell>>1)-1,2,2,'#d6782c');
    const over=steps>target;
    if(!ate&&!over)fruit();
    snake(steps,ate);
    // The fruit was passed, not eaten, so it stays in sight on top of the body.
    if(over)fruit();
    if(ate)for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]])paint(at(target)+(cell>>1)+dx*(cell-3)-1,top+lane*cell+(cell>>1)+dy*(cell-3)-1,2,2,'#ffcc68');
    for(let n=0;n<=12;n++)paint(at(n)+(cell>>1),top+high+3,1,3,n===target?'#ffcc68':'#688c89');
    ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(small,0,0,small.width*dot*scale,small.height*dot*scale);
    ctx.textAlign='center';
    // Where cells are narrow only every other number fits, with room left around the target.
    const tight=cell*dot<20;
    for(let n=0;n<=12;n++){
      if(tight&&n!==target&&(n%2||Math.abs(n-target)===1))continue;
      ctx.fillStyle=n===target?'#ffcc68':'#9fb5b1';ctx.font=`${n===target?'700 ':''}${(cell*dot<26?12:15)*scale}px monospace`;
      ctx.fillText(String(n),(at(n)+cell/2)*dot*scale,((top+high+6)*dot+16)*scale);
    }
  }
  function finish(){status.textContent=fill(outcome.direction,outcome.distance);}
  function walk(){
    timer=0;if(disposed||!outcome)return;
    if(shown<outcome.distance)draw(shown+1);
    if(shown>=outcome.distance)finish();else timer=setTimeout(walk,stepMs);
  }
  const halt=()=>{clearTimeout(timer);timer=0;};
  function resize(){
    width=Math.max(1,root.clientWidth);scale=screenRatio();
    dot=width<460?2:Math.max(2,Math.min(4,Math.floor(width/(cells*14+4))));cell=Math.min(18,Math.floor((width/dot-4)/cells));
    height=(top+rows*cell+6)*dot+26;small.width=Math.ceil(width/dot);small.height=Math.ceil(height/dot);
    canvas.width=width*scale;canvas.height=height*scale;canvas.style.height=height+'px';draw(shown);
  }
  const observer=new ResizeObserver(resize);observer.observe(root);
  const onMotion=()=>{if(reduced.matches&&outcome){halt();draw(outcome.distance);finish();}};
  reduced.addEventListener('change',onMotion);status.textContent=fill('ready',target);resize();
  function clear(message){halt();outcome=null;draw();status.textContent=message;delete root.dataset.outcome;delete root.dataset.distance;}
  return {
    reset(){clear(fill('ready',target));},
    play(logs){
      const next=walkOutcome(logs,target);
      if(!next.valid){clear(text.invalid);return next;}
      halt();outcome=next;draw(0);status.textContent=fill('running',next.distance);
      if(reduced.matches){draw(next.distance);finish();}else timer=setTimeout(walk,stepMs*2);
      root.dataset.outcome=next.direction;root.dataset.distance=String(next.distance);return next;
    },
    error(){clear(text.codeError);},
    dispose(){disposed=true;halt();observer.disconnect();reduced.removeEventListener('change',onMotion);}
  };
}
