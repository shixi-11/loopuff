// What was written and finished on the pages without an account save, kept in this browser.
import {browserStorage} from './save-data.js';
import {orders,mostOrders,noteLevels} from './first-note.js';
import {signs,holes} from './signs.js';
import {languagePairs,pairLanguages} from './language-pairs.js';
import {tvmPrograms} from './tvm.js';
import {teamPrograms} from './team.js';
import {lampPrograms} from './lamps.js';

export const firstWorkKey='loopuff-first-steps-v1';
const indexes=(value,count)=>Array.isArray(value)?[...new Set(value)].filter(item=>Number.isInteger(item)&&item>=0&&item<count):[];
export function loadFirstWork(storage=browserStorage()){
 let value;try{value=JSON.parse(storage?.getItem(firstWorkKey)||'null');}catch{value=null;}
 const rules=(kept,programs)=>{const ids=Object.keys(programs),drafts=kept?.drafts;return {id:ids.includes(kept?.id)?kept.id:ids[0],ran:ids.filter(id=>Array.isArray(kept?.ran)&&kept.ran.includes(id)),drafts:Object.fromEntries(ids.map(id=>[id,drafts?.[id]]).filter(([id,draft])=>typeof draft==='string'&&draft.length<=4096&&draft!==programs[id]))};};
 const note=value?.note,sign=value?.signs,compare=value?.compare;
 return {
  note:{level:indexes([note?.level],noteLevels.length)[0]??0,notes:[0,1].map(index=>Array.isArray(note?.notes?.[index])?note.notes[index].filter(order=>orders.includes(order)).slice(0,mostOrders):[]),source:typeof note?.source==='string'&&note.source.length<=400?note.source:noteLevels[2].source,done:indexes(note?.done,noteLevels.length)},
  signs:{id:signs.some(item=>item.id===sign?.id)?sign.id:signs[0].id,seen:Array.isArray(sign?.seen)?signs.map(item=>item.id).filter(id=>sign.seen.includes(id)):[],hole:indexes([sign?.hole],holes.length)[0]??0,right:indexes(sign?.right,holes.length)},
  compare:{pair:languagePairs.some(item=>item.id===compare?.pair)?compare.pair:languagePairs[0].id,language:Object.hasOwn(pairLanguages,compare?.language)?compare.language:'python',drafts:Object.fromEntries(languagePairs.map(item=>[item.id,compare?.drafts?.[item.id]]).filter(([,draft])=>typeof draft==='string'&&draft.length<=600))},
  tvm:rules(value?.tvm,tvmPrograms),
  agent:rules(value?.agent,teamPrograms),
  lamps:rules(value?.lamps,lampPrograms),
 };
}
export function saveFirstWork(work,storage=browserStorage()){try{storage?.setItem(firstWorkKey,JSON.stringify(work));}catch{/* A full or closed store only costs the memory of this page. */}}
