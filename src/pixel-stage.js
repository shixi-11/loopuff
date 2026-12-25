import {drawPixelIcon} from './pixel-icons.js';

/** The street picture and the figures are this many dots tall or wide at their own size. */
export const streetDots={width:420,height:236,ground:.7};

/** How many CSS pixels one dot takes: enough to fill the stage, while a jumping figure (94 dots) still fits. */
export function stageDot(width,height){return Math.max(2,Math.min(Math.floor(height/94),Math.ceil(Math.max(width/streetDots.width,height/214))));}

/** Screen pixels per CSS pixel, rounded up so the browser never has to enlarge the drawing. */
export const screenRatio=()=>Math.max(1,Math.min(3,Math.ceil(globalThis.devicePixelRatio||1)));

/**
 * A stage drawn small, one dot at a time, then enlarged by a whole number.
 * Positions are in CSS pixels and snap to the dots; words stay sharp because
 * they are written on top, after the enlargement.
 */
export function createPixelStage(canvas){
  const out=canvas.getContext('2d'),small=document.createElement('canvas'),pen=small.getContext('2d');
  let dot=2,ratio=1,words=[];
  const snap=n=>Math.round(n/dot);
  const stage={
    get dot(){return dot;},
    resize(width,height,size){
      dot=size;ratio=screenRatio();
      small.width=Math.ceil(width/dot);small.height=Math.ceil(height/dot);
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);canvas.style.height=`${height}px`;
    },
    begin(colour){words=[];pen.imageSmoothingEnabled=false;pen.globalAlpha=1;pen.fillStyle=colour;pen.fillRect(0,0,small.width,small.height);},
    rect(x,y,w,h,colour,alpha=1){
      const left=snap(x),top=snap(y);pen.globalAlpha=alpha;pen.fillStyle=colour;
      pen.fillRect(left,top,Math.max(1,snap(x+w)-left),Math.max(1,snap(y+h)-top));pen.globalAlpha=1;
    },
    /** A box with one dot of edge. */
    box(x,y,w,h,fill,edge){stage.rect(x,y,w,h,edge);stage.rect(x+dot,y+dot,w-2*dot,h-2*dot,fill);},
    /** Every other dot, for light and shade. */
    mesh(x,y,w,h,colour){
      pen.fillStyle=colour;const left=Math.max(0,snap(x)),right=Math.min(small.width,snap(x+w)),bottom=Math.min(small.height,snap(y+h));
      for(let j=Math.max(0,snap(y));j<bottom;j++)for(let i=left+((left+j)&1);i<right;i+=2)pen.fillRect(i,j,1,1);
    },
    /** The street, scrolled by `pan` from 0 to 1; past its end it goes on in the mirror. */
    street(image,pan,y,width){
      const wide=streetDots.width,start=Math.round(pan*Math.max(wide*.12,wide-width/dot));
      for(let n=0;n*wide-start<small.width;n++){
        pen.save();pen.translate(n*wide-start+(n%2?wide:0),snap(y));if(n%2)pen.scale(-1,1);pen.drawImage(image,0,0);pen.restore();
      }
    },
    clip(x,y,w,h,paint){pen.save();pen.beginPath();pen.rect(snap(x),snap(y),snap(x+w)-snap(x),snap(y+h)-snap(y));pen.clip();paint();pen.restore();},
    /** One figure at its own size, feet at y. `rows` keeps only the upper part. */
    figure(image,frame,x,y,{flip=false,alpha=1,rows=frame[3]}={}){
      const [left,top,w]=frame;pen.save();pen.globalAlpha=alpha;pen.translate(snap(x),snap(y));if(flip)pen.scale(-1,1);
      pen.drawImage(image,left,top,w,rows,-Math.round(w/2),-rows,w,rows);pen.restore();
    },
    shadow(x,y,w){stage.rect(x-w/2,y,w,dot,'#050f14',.6);stage.rect(x-w/2+2*dot,y+dot,w-4*dot,dot,'#050f14',.6);},
    icon(name,x,y,colour){pen.fillStyle=colour;drawPixelIcon(pen,name,snap(x),snap(y),1);},
    text(value,x,y,{colour='#dce5df',size=13,room,limit=Infinity}={}){words.push([value,x,y,colour,size,room,limit]);},
    present(){
      out.setTransform(1,0,0,1,0,0);out.imageSmoothingEnabled=false;out.clearRect(0,0,canvas.width,canvas.height);
      out.drawImage(small,0,0,small.width*dot*ratio,small.height*dot*ratio);out.setTransform(ratio,0,0,ratio,0,0);
      out.textAlign='center';
      for(const [value,wanted,y,colour,size,room,limit] of words){
        out.font=`600 ${size}px system-ui,sans-serif`;const wide=Math.min(room??Infinity,out.measureText?.(value)?.width??0)+10,x=Math.min(wanted,limit-wide/2);
        out.fillStyle='#071722cc';out.fillRect(Math.round(x-wide/2),Math.round(y-size),Math.round(wide),size+6);
        out.fillStyle=colour;if(room)out.fillText(value,x,y,room);else out.fillText(value,x,y);
      }
    }
  };
  return stage;
}
