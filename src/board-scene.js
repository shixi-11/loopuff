// One score on its way: past a page, a server and a database, and back again.
// Drawn on the same street and with the same light as the mailbox scenes.
import {stage,paintLayers} from './lamp-art.js';
import {number,sceneSize} from './lamp-scene.js';

const places=[52,160,268],LEG=900,WORK=620,LOW=112;
const stops=[0,1,2,1,0];
export const boardLength=(stops.length-1)*(LEG+WORK)+500;
const tone={line:'#050c14',dark:'#12262e',body:'#1f3e47',face:'#2f5963',edge:'#6f9c98',deep:'#0a171e',lamp:'#ffcc68',warm:'#7a4a1c'};
function rect(ctx,colour,x,y,w,h){ctx.fillStyle=tone[colour];ctx.fillRect(x,y,w,h);}
function page(ctx,x,lit){
 rect(ctx,'line',x-27,70,54,44);rect(ctx,'face',x-25,72,50,40);rect(ctx,'edge',x-25,72,50,2);rect(ctx,lit?'warm':'deep',x-22,77,44,31);
 rect(ctx,'body',x-22,77,44,5);for(let i=0;i<3;i++)rect(ctx,'edge',x-20+i*4,79,2,2);
 for(const [y,w] of [[87,26],[93,34],[99,18]])rect(ctx,lit?'lamp':'face',x-17,y,w,2);
 rect(ctx,'line',x-7,114,14,12);rect(ctx,'body',x-5,114,10,12);rect(ctx,'line',x-19,125,38,8);rect(ctx,'face',x-17,126,34,5);rect(ctx,'edge',x-17,126,34,1);
}
function server(ctx,x,lit){
 rect(ctx,'line',x-24,50,48,83);rect(ctx,'body',x-22,52,44,79);rect(ctx,'edge',x-22,52,44,2);rect(ctx,'dark',x-19,57,38,71);
 for(let i=0;i<4;i++){const y=59+i*17;rect(ctx,'face',x-17,y,34,13);rect(ctx,'edge',x-17,y,34,1);rect(ctx,lit?'lamp':'deep',x-14,y+5,3,3);rect(ctx,lit&&i%2?'lamp':'deep',x-9,y+5,3,3);for(let k=0;k<4;k++)rect(ctx,'dark',x+1+k*4,y+4,2,6);}
}
function store(ctx,x,lit){
 rect(ctx,'line',x-20,60,40,2);rect(ctx,'line',x-26,62,52,71);
 for(let i=0;i<3;i++){const y=64+i*23;rect(ctx,'body',x-24,y,48,21);rect(ctx,'face',x-24,y,30,21);rect(ctx,'edge',x-24,y,48,2);rect(ctx,'dark',x-24,y+19,48,2);rect(ctx,lit?'lamp':'deep',x-5,y+8,10,6);rect(ctx,'edge',x-18,y+5,2,12);}
}
/** `score` goes in; `best` is what comes back. Before a run `ms` is null. */
export function paintBoard(ctx,images,{score,best},ms,clock){
 const {scale}=sceneSize;ctx.setTransform(scale,0,0,scale,0,0);
 const beat=LEG+WORK,at=ms===null?-1:ms===Infinity?stops.length-1:Math.min(stops.length-1,Math.floor(ms/beat)),part=ms===null||at>=stops.length-1?0:Math.min(1,(ms-at*beat)/LEG),ease=part*part*(3-2*part);
 const from=places[stops[Math.max(0,at)]],to=places[stops[Math.min(stops.length-1,Math.max(0,at)+1)]],x=ms===null?places[0]:from+(to-from)*ease,working=ms!==null&&(part===1||at===stops.length-1);
 const here=ms===null?-1:working?stops[Math.min(stops.length-1,part===1?at+1:at)]:-1,value=at>=2||(at===1&&part===1)?best:score,y=LOW-22-Math.sin(ease*Math.PI)*16+Math.round(Math.sin(clock/420));
 const light={file:'ground-light',x:Math.round(x-58),y:stage.ground-11,alpha:1};
 paintLayers(ctx,images,[{file:'back',x:0,y:0},light]);
 page(ctx,places[0],here===0);server(ctx,places[1],here===1);store(ctx,places[2],here===2);
 paintLayers(ctx,images,[{file:'ring',x:Math.round(x-24),y:Math.round(y-24),sx:0,sw:48}]);number(ctx,{value:String(value),x:Math.round(x),y:Math.round(y),on:'ring'});
}
/** Which place the light has reached, counted from the first trip. */
export const boardStop=ms=>ms===Infinity?stops.length-1:Math.min(stops.length-1,Math.floor((ms+WORK)/(LEG+WORK)));
