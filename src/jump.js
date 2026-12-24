// The game interprets one displayed integer as a jump distance. It is not a
// Tolang built-in operation and never changes the runner's language semantics.
export function jumpOutcome(logs,target,maximum=12){
  if(logs.length!==1||!/^\d+$/.test(String(logs[0])))return {valid:false};
  const distance=Number(logs[0]);
  if(!Number.isSafeInteger(distance)||distance>maximum)return {valid:false};
  return {valid:true,distance,target,landed:distance===target,
    direction:distance<target?'short':distance>target?'long':'landed'};
}
export function jumpPosition(progress,distance){
  const t=Math.max(0,Math.min(1,progress));
  return {forward:distance*t,height:Math.sin(Math.PI*t)};
}

// The ship, one letter a dot: hull, shade, dark, window, flame.
const ship=['..ss.................','..hss................','..hhss....hwww.......','ffdhhsshhhhwwwws.....','fffdhhhhhhhhhhhhhhs..','ffdsssssssssssssssss.','..dddsssssssddd......','....ddss.............','....ss...............'];
const inks={h:'#dce5df',s:'#9fb5b1',d:'#41686c',w:'#7fd1d8',f:'#ffcc68'};
// Each island is a list of rows: how far it reaches to the left and right of its middle.
const rock=[[13,13],[13,13],[12,12],[10,11],[9,10],[8,7],[6,6],[5,3],[3,2],[2,1]];

export function mountJumpLab(root,{target,text,reduced}){
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),status=root.querySelector('[role=status]');
  // Everything is drawn small, one dot at a time, then enlarged so each dot is three wide.
  const small=document.createElement('canvas'),pen=small.getContext('2d'),dot=3;
  let width=800,height=320,scale=1,frameId=0,disposed=false,outcome=null,start=null,lastProgress=0;
  const fill=(key,number)=>text[key].replace('{n}',String(number));
  const position=n=>Math.round((42+(width-84)*n/12)/dot);
  const paint=(x,y,w,h,colour)=>{pen.fillStyle=colour;pen.fillRect(Math.round(x),Math.round(y),w,h);};
  function platform(at,goal=false){
    const x=position(at),y=Math.round(height*.66/dot),reach=width<500?.72:1;
    rock.forEach(([left,right],i)=>{
      const l=Math.round(left*reach),r=Math.round(right*reach),colour=i<1?(goal?'#ffcc68':'#688c89'):i<2?(goal?'#d6782c':'#41686c'):i<6?'#1b3a44':'#132b34';
      paint(x-l,y+i,l+r,1,colour);if(i>1&&i<8)paint(x-l,y+i,2,1,'#284b53');
    });
    if(goal){const pole=x+Math.round(9*reach);paint(pole,y-14,1,14,'#9fb5b1');paint(pole+1,y-14,6,4,'#ffcc68');paint(pole+1,y-11,6,1,'#d6782c');}
  }
  function draw(progress=0){
    if(disposed)return;
    lastProgress=progress;
    const across=small.width,down=small.height,ground=Math.round(height*.66/dot);
    paint(0,0,across,down,'#071722');
    for(let i=0;i<34;i++)paint(((i*137+43)%997)/997*across,((i*71+19)%211)/211*ground,1,1,i%5===0?'#9fb5b1':'#284b53');
    const line=ground+17;
    for(let x=position(0);x<position(12);x+=3)paint(x,line,1,1,'#41686c');
    for(let n=0;n<=12;n++)paint(position(n),line-1,1,3,'#688c89');
    platform(0);platform(target,true);
    const motion=jumpPosition(progress,outcome?.distance||0),finished=outcome&&progress===1;
    const place=p=>[position(p.forward),ground-8-Math.round(p.height*height*.3/dot)];
    if(outcome)for(let i=0;i<=24;i++){const t=i/24;if(t>progress)break;const [px,py]=place(jumpPosition(t,outcome.distance));paint(px,py+3,1,1,'#ffcc68');}
    const [x,y]=place(motion),drop=finished&&!outcome.landed?16:0,flying=!!outcome&&progress<1;
    ship.forEach((row,j)=>[...row].forEach((ink,i)=>{if(ink!=='.'&&(ink!=='f'||flying))paint(x-10+i,y+j-1+drop,1,1,inks[ink]);}));
    ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(small,0,0,across*dot*scale,down*dot*scale);
    ctx.fillStyle='#9fb5b1';ctx.textAlign='center';ctx.font=`${14*scale}px monospace`;
    for(let n=0;n<=12;n++)if(width>=500||n%2===0||n===target)ctx.fillText(String(n),(position(n)+.5)*dot*scale,(line*dot+24)*scale);
  }
  function animate(now){
    if(disposed)return;
    if(start===null)start=now;
    const progress=Math.min((now-start)/950,1);draw(progress);
    if(progress<1)frameId=requestAnimationFrame(animate);
    else if(outcome)status.textContent=fill(outcome.direction,outcome.distance);
  }
  function resize(){
    width=Math.max(1,root.clientWidth);height=width<500?264:300;scale=Math.max(1,Math.round(devicePixelRatio||1));
    small.width=Math.ceil(width/dot);small.height=Math.ceil(height/dot);
    canvas.width=width*scale;canvas.height=height*scale;canvas.style.height=height+'px';draw(lastProgress);
  }
  const observer=new ResizeObserver(resize);observer.observe(root);
  const onMotion=()=>{if(reduced.matches&&outcome){cancelAnimationFrame(frameId);draw(1);status.textContent=fill(outcome.direction,outcome.distance);}};
  reduced.addEventListener('change',onMotion);status.textContent=fill('ready',target);resize();
  return {
    reset(){cancelAnimationFrame(frameId);outcome=null;draw();status.textContent=fill('ready',target);delete root.dataset.outcome;delete root.dataset.distance;},
    play(logs){
      cancelAnimationFrame(frameId);const next=jumpOutcome(logs,target);outcome=next.valid?next:null;start=null;
      if(!next.valid){draw();status.textContent=text.invalid;delete root.dataset.outcome;delete root.dataset.distance;return next;}
      status.textContent=fill('running',next.distance);
      if(reduced.matches){draw(1);status.textContent=fill(next.direction,next.distance);}else frameId=requestAnimationFrame(animate);
      root.dataset.outcome=next.direction;root.dataset.distance=String(next.distance);return next;
    },
    error(){cancelAnimationFrame(frameId);outcome=null;draw();status.textContent=text.codeError;delete root.dataset.outcome;delete root.dataset.distance;},
    dispose(){disposed=true;cancelAnimationFrame(frameId);observer.disconnect();reduced.removeEventListener('change',onMotion);}
  };
}
