import test from 'node:test';
import assert from 'node:assert/strict';
import {createArcadeRelay,filterArcade} from '../api/arcade.js';
import {parseRoute,routeUrl,languageUrl} from '../src/routing.js';
const response=()=>({headers:{},setHeader(k,v){this.headers[k]=v;},getHeader(k){return this.headers[k];},status(n){this.statusCode=n;return this;},json(value){this.body=value;return this;}});
test('arcade relay forwards game selection and only Loopuff cookies, never public identities',async()=>{
 const relay=createArcadeRelay({fetchImpl:async(url,options)=>{
  assert.equal(new URL(url).searchParams.get('game'),'snake');assert.equal(options.headers.Cookie,'loopuff.session_token=abc');
  return Response.json({game:'snake',leaderboard:[{rank:1,nickname:'Visitor',score:10,durationMs:20000,won:false,email:'private@invalid',userId:'hidden'}],profile:null,token:'private'});
 }}),res=response();
 await relay({url:'/api/arcade?game=snake',method:'GET',headers:{cookie:'other=secret; loopuff.session_token=abc'}},res);
 assert.equal(res.statusCode,200);assert.deepEqual(Object.keys(res.body.leaderboard[0]),['rank','nickname','score','durationMs','won']);assert.equal(JSON.stringify(res.body).includes('private'),false);
});
test('arcade relay rejects cross-site, oversized and malformed payloads without upstream contact',async()=>{
 let called=0;const relay=createArcadeRelay({fetchImpl:async()=>{called++;throw Error();}});
 for(const [method,origin,body,status]of [['POST','https://evil.invalid','{}',403],['POST','https://shixilin.com','x'.repeat(2*1024*1024+1),413],['POST','https://shixilin.com','{',400],['DELETE',undefined,'',405]]){
  const res=response();await relay({method,headers:{origin},body},res);assert.equal(res.statusCode,status);
 }assert.equal(called,0);
 assert.throws(()=>filterArcade({profile:{nickname:'x',coins:-1,achievements:[]}}));
});
test('leaderboard has normal locale routes and preserves game selection when switching language',()=>{
 const source='https://shixilin.com/games/loopuff/zh/leaderboard/?game=flight';
 assert.deepEqual(parseRoute(new URL(source).pathname),{locale:'zh',view:'leaderboard'});
 assert.equal(routeUrl(source,'en','leaderboard').pathname,'/games/loopuff/en/leaderboard/');
 assert.equal(languageUrl(source,'en').searchParams.get('game'),'flight');
});

test('strategy ladder relay forwards the board query and strips anything but public ladder fields',async()=>{
 const row={rank:1,id:'e1',nickname:'Visitor',score:800,wins:2,userId:'hidden',source:'fire()'},week={id:2971,startsAt:1765036800000,endsAt:1765641600000,current:false,seeds:[1,2,3]};
 const relay=createArcadeRelay({fetchImpl:async url=>{
  assert.equal(new URL(url).searchParams.get('board'),'strategy');assert.equal(new URL(url).searchParams.get('game'),'flight');assert.equal(new URL(url).searchParams.get('week'),'previous');
  return Response.json({game:'flight',week,ladder:[row],mine:{...row}});
 }}),res=response();
 await relay({url:'/api/arcade?game=flight&board=strategy&week=previous',method:'GET',headers:{}},res);
 assert.equal(res.statusCode,200);assert.deepEqual(Object.keys(res.body.ladder[0]),['rank','id','nickname','score','wins']);
 assert.equal(JSON.stringify(res.body).includes('hidden')||JSON.stringify(res.body).includes('fire()')||'seeds' in res.body.week,false);
 const board={game:'flight',week,ladder:[row],mine:null};
 const submitted=filterArcade({game:'flight',score:800,best:800,improved:true,scores:[400,200,200],board,source:'fire()'});
 assert.equal(JSON.stringify(submitted).includes('fire()'),false);assert.deepEqual(submitted.scores,[400,200,200]);
 const duel=filterArcade({game:'flight',opponent:'Visitor',outcome:'win',rounds:[{mine:400,rival:0,result:'win',source:'x'}],board});
 assert.deepEqual(duel.rounds,[{mine:400,rival:0,result:'win'}]);
 assert.throws(()=>filterArcade({game:'flight',week,ladder:[{...row,rank:2}],mine:null}));
 assert.throws(()=>filterArcade({game:'flight',ladder:[row],mine:null}),'a board without its week is rejected');
 assert.throws(()=>filterArcade({game:'flight',opponent:'V',outcome:'win',rounds:[{mine:-1,rival:0,result:'win'}],board}));
});
