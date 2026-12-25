// The street behind both chases. It is built from a few flat layers so that
// people, barriers and distances are what the eye finds first.
// Every number here is in dots; heights are measured up from the walking line.
const high=180;
const sky=[[0,'#284b53'],[52,'#1b3a44'],[92,'#17343e'],[130,'#0f2630']];
const stars=[[22,150],[61,132],[118,160],[150,120],[203,146],[251,166],[296,128],[340,154],[392,138],[437,162],[470,124]];
// Far towers: left edge, width, height. The harbour cranes stand between them.
const towers=[[0,26,62],[30,18,84],[52,34,54],[112,22,72],[138,30,92],[172,20,60],[232,36,66],[272,16,98],[292,28,74],[356,24,58],[384,32,86],[420,20,68],[444,36,78]];
const cranes=[[86,70],[204,78],[330,72]];
// Houses along the wide road: left edge, width, height, and what is at street level.
const houses=[[0,86,118,'door'],[92,64,96,'shutter'],[190,104,128,'shop'],[300,70,104,'door'],[410,92,122,'shutter'],[508,60,92,'shop']];
const lit=new Set([2,9,13,22,27,35,38]);
const layers={far:480,houses:600,alley:240,lamps:160};
function layer(name){
  const canvas=document.createElement('canvas'),pen=canvas.getContext('2d');canvas.width=layers[name];canvas.height=high;
  const put=(x,up,w,h,colour)=>{pen.fillStyle=colour;pen.fillRect(x,high-up-h,w,h);};
  if(name==='far'){
    for(const [x,w,h] of towers){put(x,0,w,h,'#17343e');put(x+(w>>1),h,2,8,'#17343e');put(x,h-1,w,1,'#284b53');for(let y=h-10;y>44;y-=9)put(x+4,y,w-8,2,'#1b3a44');}
    for(const [x,h] of cranes){put(x,0,4,h,'#17343e');put(x-20,h-8,44,3,'#17343e');put(x-20,h-14,2,6,'#17343e');put(x+1,h,2,6,'#17343e');}
  }
  if(name==='houses'){
    let window=0;
    put(0,0,layers.houses,16,'#0a1a22');put(0,16,layers.houses,2,'#284b53');for(let x=4;x<layers.houses;x+=12)put(x,18,2,6,'#1b3a44');put(0,24,layers.houses,1,'#284b53');
    for(const [x,w,h,front] of houses){
      put(x,0,w,h,'#132b34');put(x,0,2,h,'#1b3a44');put(x+w-4,0,4,h,'#0f2630');put(x-2,h,w+4,3,'#284b53');put(x,60,w,2,'#1b3a44');
      const columns=Math.floor((w-14)/16),left=x+Math.round((w-columns*16+7)/2);
      for(let up=68;up+14<h;up+=19)for(let c=0;c<columns;c++,window++){
        const wx=left+c*16,on=lit.has(window%43);
        put(wx,up,9,12,on?'#6b3a22':'#0a1a22');if(on){put(wx+4,up,1,12,'#3a2018');put(wx,up+6,9,1,'#3a2018');}put(wx-1,up-1,11,1,'#284b53');
      }
      const middle=x+(w>>1);
      if(front==='door'){put(middle-9,0,18,40,'#0a1a22');put(middle-7,0,14,38,'#0f2630');put(middle-9,40,18,2,'#284b53');}
      if(front==='shutter'){put(middle-20,0,40,42,'#0f2630');for(let y=4;y<42;y+=6)put(middle-20,y,40,1,'#0a1a22');put(middle-22,42,44,2,'#284b53');}
      if(front==='shop'){put(middle-32,12,64,30,'#0a1a22');put(middle-32,12,64,1,'#284b53');put(middle-36,44,72,7,'#1b3a44');for(let s=0;s<72;s+=16)put(middle-36+s,44,8,7,'#284b53');}
    }
  }
  if(name==='alley'){
    // The narrow way: one long wall close to the pavement, without windows to look at.
    put(0,0,layers.alley,124,'#132b34');put(0,124,layers.alley,3,'#284b53');put(0,60,layers.alley,2,'#1b3a44');
    for(let up=66,row=0;up<122;up+=8,row++){put(0,up,layers.alley,1,'#0f2630');for(let x=row&1?0:12;x<layers.alley;x+=24)put(x,up,1,8,'#0f2630');}
    put(40,0,3,124,'#284b53');put(39,86,5,2,'#41686c');put(39,30,5,2,'#41686c');put(150,0,26,40,'#0a1a22');put(152,0,22,38,'#0f2630');put(98,70,20,12,'#0a1a22');for(let y=72;y<82;y+=3)put(98,y,20,1,'#284b53');
  }
  if(name==='lamps'){
    put(79,0,3,72,'#0a1a22');put(79,0,1,72,'#41686c');put(77,0,7,4,'#0a1a22');put(74,72,13,2,'#41686c');put(76,74,9,7,'#ffcc68');put(78,75,5,5,'#ffe2a0');put(74,81,13,2,'#41686c');put(78,83,5,2,'#41686c');
  }
  return canvas;
}
export function createStreet(stage){
  const made={};
  const strip=(name,camera,ground,pace)=>stage.strip(made[name]??=layer(name),camera*pace,ground);
  return {
    /** `camera` is how far along the road the left edge is, in CSS pixels. */
    draw({camera,ground,width,height,alley=false}){
      const {rect,dot}=stage;
      for(let i=0;i<sky.length;i++){const top=ground-(sky[i+1]?.[0]??high*4)*dot;rect(0,top,width,ground-sky[i][0]*dot-top,sky[i][1]);}
      const far=camera*.12/dot;
      for(const [x,up] of stars)for(let n=0;n*480<width/dot+480;n++){const at=x+n*480-far%480;if(at>=0&&at*dot<width)rect(at*dot,ground-up*dot,dot,dot,'#41686c');}
      strip('far',camera,ground,.12);
      strip(alley?'alley':'houses',camera,ground,alley?.6:.4);
      // Pavement with joints that pass at walking speed, a kerb, then the dark road.
      rect(0,ground,width,dot,'#688c89');rect(0,ground+dot,width,15*dot,'#1b3a44');
      const joint=24*dot;for(let x=-(camera%joint+joint)%joint;x<width;x+=joint)rect(x,ground+dot,dot,15*dot,'#132b34');
      rect(0,ground+16*dot,width,2*dot,'#284b53');rect(0,ground+18*dot,width,Math.max(dot,height-ground),'#0a1a22');
      if(!alley)strip('lamps',camera,ground,1);
    }
  };
}
