// Workshop domain of the shared save contract: drafts, the source each step last
// passed with, and arena victories. Host-independent; the browser additionally
// rejects step, game and rival names that this release does not know.

const fail=()=>{throw new Error('SAVE_INVALID');};
const plain=value=>{if(!value||typeof value!=='object'||Array.isArray(value))fail();return value;};
const stepId=key=>{if(!/^[a-z][a-z0-9-]{0,23}\.[a-z][a-z0-9-]{0,23}$/.test(key))fail();return key;};
const name=key=>{if(!/^[a-z][a-z0-9_-]{0,23}$/.test(key))fail();return key;};
const sources=value=>{
 const entries=Object.entries(plain(value));if(entries.length>128)fail();
 return Object.fromEntries(entries.map(([key,source])=>{if(typeof source!=='string'||source.length>4096)fail();return [stepId(key),source];}));
};
export function normalizeAcademy(value){
 plain(value);
 if(Object.keys(value).some(key=>!['drafts','passed','arena'].includes(key))||!['drafts','passed','arena'].every(key=>Object.hasOwn(value,key)))fail();
 const games=Object.entries(plain(value.arena));if(games.length>32)fail();
 const arena=Object.fromEntries(games.map(([game,rivals])=>{
  const won=Object.entries(plain(rivals));if(!won.length||won.length>8||won.some(([,flag])=>flag!==true))fail();
  return [name(game),Object.fromEntries(won.map(([rival])=>[name(rival),true]))];
 }));
 return {drafts:sources(value.drafts),passed:sources(value.passed),arena};
}
