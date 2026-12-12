// Pet domain of the shared save contract: one pet, its care and battle programs,
// and rivals beaten. Host-independent; the browser additionally rejects rival
// names that this release does not know.

const fail=()=>{throw new Error('SAVE_INVALID');};
const plain=value=>{if(!value||typeof value!=='object'||Array.isArray(value))fail();return value;};
const exact=(value,keys)=>{plain(value);if(Object.keys(value).length!==keys.length||!keys.every(key=>Object.hasOwn(value,key)))fail();return value;};
const int=(value,low,high)=>{if(!Number.isInteger(value)||value<low||value>high)fail();return value;};
const source=value=>{if(typeof value!=='string'||value.length>4096)fail();return value;};
const needs=['hunger','mood','energy'],stats=['power','agility','stamina'];
export const petDailyGain=6;
export function normalizePetDomain(value){
 exact(value,['pet','care','battle','beaten']);
 const p=exact(value.pet,['version','hunger','mood','energy','power','agility','stamina','cares','updatedAt','day','gained']);
 if(p.version!==1)fail();
 const pet={version:1};
 for(const key of needs)pet[key]=int(p[key],0,100);
 for(const key of stats)pet[key]=int(p[key],1,99);
 pet.cares=int(p.cares,0,1e9);pet.updatedAt=int(p.updatedAt,0,1e14);pet.day=int(p.day,0,1e7);
 exact(p.gained,stats);pet.gained=Object.fromEntries(stats.map(key=>[key,int(p.gained[key],0,petDailyGain)]));
 const beaten=Object.entries(plain(value.beaten));
 if(beaten.length>8||beaten.some(([id,flag])=>flag!==true||!/^[a-z][a-z0-9_-]{0,23}$/.test(id)))fail();
 return {pet,care:source(value.care),battle:source(value.battle),beaten:Object.fromEntries(beaten.map(([id])=>[id,true]))};
}
