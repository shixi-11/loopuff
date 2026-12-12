import {randomBytes,randomUUID,createHmac} from 'node:crypto';

export const arcadeGameIds=Object.freeze(['blocks','tanks','flight','snake','breakout','sokoban']);
export class ArcadeError extends Error {
  constructor(code='INVALID_REQUEST',status=400){super(code);this.code=code;this.status=status;}
}
export function normalizeNickname(value){
  if(typeof value!=='string')throw new ArcadeError('INVALID_NICKNAME');
  const name=value.normalize('NFKC').trim().replace(/ +/g,' ');
  if([...name].length<2||[...name].length>24||!/[\p{L}\p{N}]/u.test(name)||!/^[\p{L}\p{M}\p{N} _-]+$/u.test(name))throw new ArcadeError('INVALID_NICKNAME');
  return name;
}

// Account identities are private foreign keys. Only nicknames, scores and
// durations leave this store through public leaderboard/profile projections.
export function createArcadeStore(db,{now=Date.now,newId=randomUUID,newSeed=()=>randomBytes(4).readUInt32LE()}={}){
  db.exec(`
    CREATE TABLE IF NOT EXISTS loopuff_arcade_profiles (
      user_id TEXT PRIMARY KEY NOT NULL REFERENCES user(id) ON DELETE CASCADE,
      nickname TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS loopuff_arcade_runs (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
      game TEXT NOT NULL,
      seed INTEGER NOT NULL,
      started_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      result TEXT
    );
    CREATE INDEX IF NOT EXISTS loopuff_arcade_runs_user ON loopuff_arcade_runs(user_id,started_at);
    CREATE TABLE IF NOT EXISTS loopuff_arcade_scores (
      user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
      game TEXT NOT NULL,
      score INTEGER NOT NULL CHECK(score>0),
      duration_us INTEGER NOT NULL CHECK(duration_us>0),
      won INTEGER NOT NULL,
      submitted_at INTEGER NOT NULL,
      PRIMARY KEY(user_id,game)
    );
    CREATE INDEX IF NOT EXISTS loopuff_arcade_ranking ON loopuff_arcade_scores(game,score DESC,duration_us ASC,submitted_at ASC);
    CREATE TABLE IF NOT EXISTS loopuff_arcade_achievements (
      user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
      achievement TEXT NOT NULL,
      coins INTEGER NOT NULL CHECK(coins>0),
      earned_at INTEGER NOT NULL,
      PRIMARY KEY(user_id,achievement)
    );
    CREATE TABLE IF NOT EXISTS loopuff_arcade_lessons (
      user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
      lesson_id TEXT NOT NULL,
      source_hash TEXT NOT NULL,
      passed_at INTEGER NOT NULL,
      PRIMARY KEY(user_id,lesson_id)
    );
    CREATE TABLE IF NOT EXISTS loopuff_ladder_meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS loopuff_ladder_entries (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
      game TEXT NOT NULL,
      week INTEGER NOT NULL,
      source TEXT NOT NULL,
      score INTEGER NOT NULL CHECK(score>0),
      submitted_at INTEGER NOT NULL,
      UNIQUE(user_id,game,week)
    );
    CREATE INDEX IF NOT EXISTS loopuff_ladder_ranking ON loopuff_ladder_entries(game,week,score DESC,submitted_at ASC);
    CREATE TABLE IF NOT EXISTS loopuff_ladder_wins (
      winner TEXT NOT NULL REFERENCES loopuff_ladder_entries(id) ON DELETE CASCADE,
      loser TEXT NOT NULL REFERENCES loopuff_ladder_entries(id) ON DELETE CASCADE,
      won_at INTEGER NOT NULL,
      PRIMARY KEY(winner,loser)
    );
  `);
  const ensure=db.prepare('INSERT INTO loopuff_arcade_profiles(user_id,nickname) VALUES (?,?) ON CONFLICT(user_id) DO NOTHING');
  const readProfile=db.prepare('SELECT nickname FROM loopuff_arcade_profiles WHERE user_id=?');
  const readAwards=db.prepare('SELECT achievement,coins FROM loopuff_arcade_achievements WHERE user_id=? ORDER BY achievement');
  const award=db.prepare('INSERT INTO loopuff_arcade_achievements(user_id,achievement,coins,earned_at) VALUES (?,?,?,?) ON CONFLICT(user_id,achievement) DO NOTHING');
  const run=db.prepare('SELECT id,user_id AS userId,game,seed,started_at AS startedAt,expires_at AS expiresAt,result FROM loopuff_arcade_runs WHERE id=? AND user_id=?');
  function transaction(work){db.exec('BEGIN IMMEDIATE');try{const result=work();db.exec('COMMIT');return result;}catch(error){db.exec('ROLLBACK');throw error;}}
  function profile(userId){
    ensure.run(userId,`Player-${randomBytes(5).toString('hex')}`);
    const awards=readAwards.all(userId);
    return {nickname:readProfile.get(userId).nickname,coins:awards.reduce((sum,item)=>sum+item.coins,0),achievements:awards.map(item=>item.achievement)};
  }
  function getRun(userId,runId){
    const row=run.get(runId,userId);if(!row)throw new ArcadeError('RUN_NOT_FOUND',404);
    if(row.result!==null)return {...row,result:JSON.parse(row.result)};
    if(now()>row.expiresAt)throw new ArcadeError('RUN_EXPIRED',410);
    return row;
  }
  function give(userId,key,coins){return award.run(userId,key,coins,now()).changes?coins:0;}
  return {
    now,
    profile,
    setNickname(userId,nickname){const safe=normalizeNickname(nickname);return transaction(()=>{profile(userId);db.prepare('UPDATE loopuff_arcade_profiles SET nickname=? WHERE user_id=?').run(safe,userId);return profile(userId);});},
    startRun(userId,game){
      if(!arcadeGameIds.includes(game))throw new ArcadeError('INVALID_GAME');
      return transaction(()=>{
        profile(userId);const timestamp=now(),id=newId(),seed=newSeed()>>>0,expiresAt=timestamp+30*60*1000;
        db.prepare('INSERT INTO loopuff_arcade_runs(id,user_id,game,seed,started_at,expires_at) VALUES (?,?,?,?,?,?)').run(id,userId,game,seed,timestamp,expiresAt);
        return {runId:id,game,seed,expiresAt};
      });
    },
    getRun,
    finishRun(userId,runId,{score,won,durationUs}){
      if(!Number.isSafeInteger(score)||score<0||!Number.isSafeInteger(durationUs)||durationUs<1||durationUs>1800000000||typeof won!=='boolean')throw new ArcadeError('INVALID_REPLAY');
      return transaction(()=>{
        const current=getRun(userId,runId);if(current.result!==null)return current.result;
        if(durationUs>Math.max(0,now()-current.startedAt+5000)*1000)throw new ArcadeError('RUN_TIME_EXCEEDED');
        profile(userId);
        if(score>0)db.prepare(`INSERT INTO loopuff_arcade_scores(user_id,game,score,duration_us,won,submitted_at) VALUES (?,?,?,?,?,?)
          ON CONFLICT(user_id,game) DO UPDATE SET score=excluded.score,duration_us=excluded.duration_us,won=excluded.won,submitted_at=excluded.submitted_at
          WHERE excluded.score>loopuff_arcade_scores.score OR (excluded.score=loopuff_arcade_scores.score AND excluded.duration_us<loopuff_arcade_scores.duration_us)`).run(userId,current.game,score,durationUs,Number(won),now());
        let awarded=0;
        if(score>0&&durationUs>=10000000)awarded+=give(userId,`game:${current.game}:played`,5);
        if(won)awarded+=give(userId,`game:${current.game}:won`,20);
        const result={runId,game:current.game,score,won,durationMs:durationUs/1000,awarded,profile:profile(userId)};
        db.prepare('UPDATE loopuff_arcade_runs SET result=? WHERE id=? AND user_id=? AND result IS NULL').run(JSON.stringify(result),runId,userId);
        return result;
      });
    },
    claimLesson(userId,lessonId,sourceHash){
      return transaction(()=>{
        profile(userId);
        db.prepare('INSERT INTO loopuff_arcade_lessons(user_id,lesson_id,source_hash,passed_at) VALUES (?,?,?,?) ON CONFLICT(user_id,lesson_id) DO NOTHING').run(userId,lessonId,sourceHash,now());
        const awarded=give(userId,`lesson:${lessonId}`,10);
        return {passed:true,awarded,profile:profile(userId)};
      });
    },
    // Weekly openings come from a random key that never leaves the server, so
    // a strategy cannot be tuned to openings it is unable to see in advance.
    ladderSeeds(week,game){
      if(!arcadeGameIds.includes(game)||!Number.isSafeInteger(week))throw new ArcadeError('INVALID_GAME');
      db.prepare('INSERT INTO loopuff_ladder_meta(key,value) VALUES (?,?) ON CONFLICT(key) DO NOTHING').run('seed-key',randomBytes(32).toString('hex'));
      const key=Buffer.from(db.prepare('SELECT value FROM loopuff_ladder_meta WHERE key=?').get('seed-key').value,'hex');
      const digest=createHmac('sha256',key).update(`loopuff-ladder:${week}:${game}`).digest();
      return [0,4,8].map(offset=>digest.readUInt32LE(offset));
    },
    // Source stays private to the server judge: public projections carry only
    // the opaque entry id, nickname, score and distinct opponents beaten.
    strategyEntry(userId,game,week){
      if(!arcadeGameIds.includes(game))throw new ArcadeError('INVALID_GAME');
      return db.prepare('SELECT id,source,score FROM loopuff_ladder_entries WHERE user_id=? AND game=? AND week=?').get(userId,game,week)??null;
    },
    strategyOpponent(game,week,entryId){
      if(typeof entryId!=='string'||entryId.length>80)throw new ArcadeError('INVALID_OPPONENT');
      const row=db.prepare('SELECT e.id,e.user_id AS userId,e.source,p.nickname FROM loopuff_ladder_entries e JOIN loopuff_arcade_profiles p ON p.user_id=e.user_id WHERE e.id=? AND e.game=? AND e.week=?').get(entryId,game,week);
      if(!row)throw new ArcadeError('OPPONENT_NOT_FOUND',404);
      return row;
    },
    submitStrategy(userId,game,week,source,score){
      if(!arcadeGameIds.includes(game))throw new ArcadeError('INVALID_GAME');
      if(typeof source!=='string'||source.length>4096||!Number.isSafeInteger(score)||score<1)throw new ArcadeError('STRATEGY_NOT_RANKED',422);
      return transaction(()=>{
        profile(userId);
        const current=db.prepare('SELECT id,score FROM loopuff_ladder_entries WHERE user_id=? AND game=? AND week=?').get(userId,game,week);
        // Keep the week's personal best; the stored source is the one that earned it.
        if(!current)db.prepare('INSERT INTO loopuff_ladder_entries(id,user_id,game,week,source,score,submitted_at) VALUES (?,?,?,?,?,?,?)').run(newId(),userId,game,week,source,score,now());
        else if(score>current.score)db.prepare('UPDATE loopuff_ladder_entries SET source=?,score=?,submitted_at=? WHERE id=?').run(source,score,now(),current.id);
        return {game,score,best:Math.max(score,current?.score??0),improved:!current||score>current.score};
      });
    },
    recordDuel(winner,loser){
      if(winner===loser)return;
      db.prepare('INSERT INTO loopuff_ladder_wins(winner,loser,won_at) VALUES (?,?,?) ON CONFLICT(winner,loser) DO NOTHING').run(winner,loser,now());
    },
    strategyBoard(game,week,userId=null){
      if(!arcadeGameIds.includes(game))throw new ArcadeError('INVALID_GAME');
      const rows=db.prepare(`SELECT e.id,e.user_id AS userId,p.nickname,e.score,(SELECT COUNT(*) FROM loopuff_ladder_wins w WHERE w.winner=e.id) AS wins
        FROM loopuff_ladder_entries e JOIN loopuff_arcade_profiles p ON p.user_id=e.user_id
        WHERE e.game=? AND e.week=? ORDER BY e.score DESC,e.submitted_at ASC,e.id ASC`).all(game,week);
      const index=userId?rows.findIndex(row=>row.userId===userId):-1;
      const project=(row,i)=>({rank:i+1,id:row.id,nickname:row.nickname,score:row.score,wins:row.wins});
      return {game,ladder:rows.slice(0,20).map(project),mine:index<0?null:project(rows[index],index)};
    },
    leaderboard(game){
      if(!arcadeGameIds.includes(game))throw new ArcadeError('INVALID_GAME');
      const rows=db.prepare(`SELECT p.nickname,s.score,s.duration_us AS durationUs,s.won FROM loopuff_arcade_scores s JOIN loopuff_arcade_profiles p ON p.user_id=s.user_id
        WHERE s.game=? ORDER BY s.score DESC,s.duration_us ASC,s.submitted_at ASC,s.user_id ASC LIMIT 20`).all(game);
      return rows.map((row,index)=>({rank:index+1,nickname:row.nickname,score:row.score,durationMs:row.durationUs/1000,won:Boolean(row.won)}));
    }
  };
}
