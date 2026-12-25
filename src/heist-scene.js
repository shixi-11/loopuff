import {createPixelStage} from './pixel-stage.js';
import {loadChaseActors} from './chase-scene.js';
import {heistWorld,heistPhase,heistRules} from './heist.js';
export function mountHeistScene(root,{getState,text:t,onError=()=>{}}){
 const canvas=root.querySelector('canvas'),stage=createPixelStage(canvas);let width=0,height=0,art=null,disposed=false;
 const ready=loadChaseActors().then(value=>{if(disposed)return false;art=value;draw();return true;}).catch(()=>{if(!disposed)onError();return false;});
 function resize(){
  width=Math.max(1,root.clientWidth);height=root.closest('.is-expanded')?Math.max(240,root.clientHeight):Math.max(290,Math.min(480,width*.44));
  stage.resize(width,height,Math.max(2,Math.min(4,Math.floor(Math.min(width/290,height/120)))));draw();
 }
 function draw(){
  if(disposed||!width)return;
  const s=getState(),w=heistWorld(s.seed),dot=stage.dot,ground=Math.round(height*.76/dot)*dot,unit=width<600?9:12,anchor=width*.35,x=n=>anchor+(n-s.x)/1000*unit,tall=54*dot;
  const {rect,box}=stage;
  stage.begin('#0f2630');
  // Architecture follows world coordinates, so the corridor scrolls with motion.
  const bay=18*unit,first=Math.floor((s.x-anchor/unit*1000)/18000)*18000;
  for(let n=first;n<s.x+width/unit*1000;n+=18000){
   const a=x(n);
   for(let y=0,row=0;y<ground;y+=10*dot,row++){rect(a,y,bay,dot,'#0a1a22');for(let i=0;i<3;i++)rect(a+(i+(row&1?.5:0))*bay/3,y,dot,10*dot,'#0a1a22');}
   box(a+6*dot+12,ground-tall-22*dot,bay-12*dot-24,tall+4*dot,'#132b34','#1b3a44');
   rect(a+bay/2-9*dot,ground-tall-28*dot,18*dot,2*dot,'#ffcc68');rect(a+bay/2-11*dot,ground-tall-30*dot,22*dot,2*dot,'#41686c');
   for(let i=1;i<5;i++)stage.mesh(a+bay/2-(9+i)*dot,ground-tall-(27-i)*dot,(18+2*i)*dot,dot,'#41686c');
   rect(a,0,6*dot,ground,'#1b3a44');rect(a,0,dot,ground,'#41686c');rect(a+5*dot,0,dot,ground,'#0a1a22');
   rect(a-dot,ground-5*dot,8*dot,5*dot,'#284b53');
  }
  rect(0,ground-3*dot,width,dot,'#284b53');
  for(const [left,right]of w.covers){
   const a=x(left),b=x(right);if(b<0||a>width)continue;
   rect(a,ground-tall-30*dot,b-a,tall+30*dot,'#050f14');stage.mesh(a-4*dot,ground-tall-30*dot,4*dot,tall+30*dot,'#050f14');stage.mesh(b,ground-tall-30*dot,4*dot,tall+30*dot,'#050f14');
   stage.text(t.cover,(a+b)/2,ground-tall-16*dot,{colour:'#9fb5b1',room:Math.max(30,b-a-8)});
  }
  const gx=x(s.guardX);
  if(s.door||s.guardX>=w.door){
   // What the guard can see: a widening strip of light, one column at a time.
   const end=s.guardX+s.facing*heistRules.viewRange,clipped=!s.door&&end<w.door?w.door:end,far=x(clipped),reach=Math.abs(x(end)-gx)||1,step=Math.sign(far-gx)*dot;
   if(step)for(let at=gx;step>0?at<far:at>far;at+=step){if(at<-dot||at>width)continue;const open=Math.abs(at-gx)/reach,high=(26+22*open)*dot,low=(30-30*open)*dot;stage.mesh(at,ground-low-high,dot,high,'#6b3a22');}
  }
  rect(0,ground,width,dot,'#688c89');rect(0,ground+dot,width,height-ground,'#0a1a22');
  for(let n=Math.floor((s.x-anchor/unit*1000)/6000)*6000;n<s.x+width/unit*1000;n+=6000)rect(x(n),ground+dot,dot,6*dot,'#17343e');
  rect(0,ground+7*dot,width,dot,'#17343e');
  for(const [i,n]of [w.key,w.door,w.safe,w.exit].entries()){
   const sx=x(n),done=[s.key,s.door,s.bag,false][i];if(sx<-90||sx>width+90)continue;
   if(i===0){
    box(sx-8*dot,ground-18*dot,16*dot,18*dot,'#17343e','#41686c');
    if(!done){rect(sx-6*dot,ground-27*dot,5*dot,5*dot,'#ffcc68');rect(sx-4*dot,ground-25*dot,dot,dot,'#3a2018');rect(sx-dot,ground-25*dot,8*dot,dot,'#ffcc68');rect(sx+4*dot,ground-24*dot,dot,2*dot,'#ffcc68');rect(sx+6*dot,ground-24*dot,dot,2*dot,'#ffcc68');}
   }else if(i===1){
    if(s.door){rect(sx-9*dot,ground-tall-14*dot,2*dot,tall+14*dot,'#41686c');rect(sx+7*dot,ground-tall-14*dot,2*dot,tall+14*dot,'#41686c');rect(sx-9*dot,ground-tall-16*dot,18*dot,2*dot,'#41686c');}
    else{box(sx-9*dot,ground-tall-16*dot,18*dot,tall+16*dot,'#284b53','#688c89');for(const y of [10,34])box(sx-6*dot,ground-tall-12*dot+y*dot,12*dot,20*dot,'#1b3a44','#41686c');rect(sx+2*dot,ground-26*dot,3*dot,4*dot,'#ffcc68');}
   }else if(i===2){
    box(sx-13*dot,ground-26*dot,26*dot,26*dot,done?'#071722':'#41686c','#688c89');
    if(!done){box(sx-6*dot,ground-19*dot,12*dot,12*dot,'#1b3a44','#9fb5b1');rect(sx-dot,ground-17*dot,2*dot,8*dot,'#ffcc68');rect(sx-4*dot,ground-14*dot,8*dot,2*dot,'#ffcc68');}
   }else{
    box(sx-15*dot,ground-tall-12*dot,30*dot,tall+12*dot,'#071722','#9fb5b1');stage.mesh(sx-14*dot,ground-tall-11*dot,28*dot,tall+11*dot,'#17343e');stage.icon('next',sx-4*dot,ground-34*dot,'#ffcc68');
   }
   stage.text([t.key,t.door,t.safe,t.exit][i],sx,ground+26,{colour:i===heistPhase(s)?'#ffcc68':'#9fb5b1',room:100});
  }
  function person(kind,px,flip,hidden=false){
   if(!art||px<-100||px>width+100)return;
   const moving=s.status==='running'&&(kind==='police'||[1,2,5,6].includes(s.command)),frame=art.atlas[kind].frames[moving?1+Math.floor((kind==='police'?s.guardX:s.x)/900)%4:0];
   if(!hidden)stage.shadow(px,ground,26*dot);
   stage.figure(art[kind],frame,px,ground+dot,{flip,alpha:hidden?.4:1});
  }
  person('police',gx,s.facing===-1);person('thief',anchor,s.command===5,s.hidden);
  if(s.bag){const back=s.command===5?1:-1;box(anchor+back*13*dot-5*dot,ground-26*dot,10*dot,11*dot,'#d6782c','#6b3a22');rect(anchor+back*13*dot-dot,ground-23*dot,2*dot,4*dot,'#ffcc68');}
  stage.text(t.player,anchor,ground-tall-10,{colour:'#ffcc68'});if(gx>30&&gx<width-30&&Math.abs(gx-anchor)>40)stage.text(t.guard,gx,ground-tall-10);
  const left=24,right=width-24,y=height-20;rect(left,y,right-left,dot,'#284b53');
  for(const [n,colour]of [[w.key,s.key?'#41686c':'#d6782c'],[w.door,s.door?'#41686c':'#d6782c'],[w.safe,s.bag?'#41686c':'#d6782c'],[w.exit,'#9fb5b1']])rect(left+n/w.exit*(right-left)-dot,y-2*dot,2*dot,5*dot,colour);
  for(const [n,colour]of [[s.guardX,'#9fb5b1'],[s.x,'#ffcc68']])rect(left+n/w.exit*(right-left)-1.5*dot,y-dot,3*dot,3*dot,colour);
  stage.present();
 }
 const observer=new ResizeObserver(resize);observer.observe(root);window.addEventListener('resize',resize);resize();return {ready,draw,resize,dispose(){disposed=true;observer.disconnect();window.removeEventListener('resize',resize);}};
}
