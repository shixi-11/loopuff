import {createLoopuffRelay} from '../server/http-relay.mjs';
import {arcadeGameIds} from '../src/arcade-protocol.js';
const upstream='https://games.tail1291c2.ts.net/loopuff/api/arcade';
const integer=value=>Number.isSafeInteger(value)&&value>=0;
function profile(value){
 if(value===null)return null;
 if(typeof value?.nickname!=='string'||!integer(value.coins)||!Array.isArray(value.achievements)||!value.achievements.every(key=>typeof key==='string'))throw Error('Invalid profile');
 return {nickname:value.nickname,coins:value.coins,achievements:value.achievements};
}
const nickname=value=>typeof value==='string'&&value.length>0&&value.length<=96;
function ladderRow(row,rank){
 if(!integer(row?.rank)||(rank!==undefined&&row.rank!==rank)||typeof row.id!=='string'||row.id.length>80||!nickname(row.nickname)||!integer(row.score)||!integer(row.wins))throw Error('Invalid ladder row');
 return {rank:row.rank,id:row.id,nickname:row.nickname,score:row.score,wins:row.wins};
}
function strategyBoard(value){
 if(!arcadeGameIds.includes(value?.game)||!Array.isArray(value.ladder)||value.ladder.length>20)throw Error('Invalid strategy board');
 const week=value.week;
 if(!integer(week?.id)||!integer(week.startsAt)||!integer(week.endsAt)||week.endsAt<=week.startsAt||typeof week.current!=='boolean')throw Error('Invalid ladder week');
 return {game:value.game,week:{id:week.id,startsAt:week.startsAt,endsAt:week.endsAt,current:week.current},ladder:value.ladder.map((row,i)=>ladderRow(row,i+1)),mine:value.mine===null?null:ladderRow(value.mine)};
}
const outcomes=['win','loss','draw','error'];
export function filterArcade(data){
 if(data?.error)return {error:{code:String(data.error.code||'ARCADE_UNAVAILABLE').slice(0,100)}};
 if(Array.isArray(data?.ladder))return strategyBoard(data);
 if(Array.isArray(data?.scores)&&'improved' in data){
  if(!arcadeGameIds.includes(data.game)||!integer(data.score)||!integer(data.best)||typeof data.improved!=='boolean'||data.scores.length>3||!data.scores.every(integer))throw Error('Invalid strategy result');
  return {game:data.game,score:data.score,best:data.best,improved:data.improved,scores:data.scores,board:strategyBoard(data.board)};
 }
 if(Array.isArray(data?.rounds)){
  if(!arcadeGameIds.includes(data.game)||!nickname(data.opponent)||!['win','loss','draw'].includes(data.outcome)||data.rounds.length>3||!data.rounds.every(r=>integer(r?.mine)&&integer(r.rival)&&outcomes.includes(r.result)))throw Error('Invalid duel');
  return {game:data.game,opponent:data.opponent,outcome:data.outcome,rounds:data.rounds.map(r=>({mine:r.mine,rival:r.rival,result:r.result})),board:strategyBoard(data.board)};
 }
 if(data?.leaderboard){
  if(!arcadeGameIds.includes(data.game)||!Array.isArray(data.leaderboard))throw Error('Invalid leaderboard');
  return {game:data.game,leaderboard:data.leaderboard.map(row=>{
   if(!integer(row.rank)||typeof row.nickname!=='string'||!integer(row.score)||!Number.isFinite(row.durationMs)||row.durationMs<0||typeof row.won!=='boolean')throw Error('Invalid row');
   return {rank:row.rank,nickname:row.nickname,score:row.score,durationMs:row.durationMs,won:row.won};
  }),profile:profile(data.profile)};
 }
 if(typeof data?.runId==='string'){
  if('seed' in data){if(!arcadeGameIds.includes(data.game)||!integer(data.seed)||!integer(data.expiresAt))throw Error('Invalid run');return {runId:data.runId,game:data.game,seed:data.seed,expiresAt:data.expiresAt};}
  if(!arcadeGameIds.includes(data.game)||!integer(data.score)||typeof data.won!=='boolean'||!Number.isFinite(data.durationMs)||data.durationMs<0||!integer(data.awarded))throw Error('Invalid result');
  return {runId:data.runId,game:data.game,score:data.score,won:data.won,durationMs:data.durationMs,awarded:data.awarded,profile:profile(data.profile)};
 }
 if(data?.passed===true){if(!integer(data.awarded))throw Error('Invalid award');return {passed:true,awarded:data.awarded,profile:profile(data.profile)};}
 if('profile' in (data??{}))return {profile:profile(data.profile)};
 throw Error('Invalid arcade response');
}
export function createArcadeRelay({fetchImpl=fetch,target=upstream}={}){
 return (req,res)=>{
  const query=new URL(req.url||'/', 'http://localhost').searchParams,game=query.get('game');
  const url=new URL(target);if(game!==null)url.searchParams.set('game',game);
  if(query.get('board')==='strategy')url.searchParams.set('board','strategy');
  if(query.get('week')==='previous')url.searchParams.set('week','previous');
  return createLoopuffRelay({target:url.href,fetchImpl,checkGetOrigin:true,bodyLimit:2*1024*1024,unavailable:{error:{code:'ARCADE_UNAVAILABLE'}},filter:filterArcade})(req,res);
 };
}
export default createArcadeRelay();
