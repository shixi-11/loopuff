import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {noteLevels,followNote,noteFromCode,orders,mostOrders} from '../src/first-note.js';
import {loadFirstWork} from '../src/first-work.js';
import {runPicture} from '../src/lamp-player.js';
import {signs,signPieces,withoutSign,trySource,holes,tryHole} from '../src/signs.js';

const text=JSON.parse(readFileSync(new URL('../public/locales/zh.json',import.meta.url),'utf8')).firstSteps;
test('a note is followed to the letter, also where it goes wrong',()=>{
 const [carry,fetch]=noteLevels,said=(level,note)=>followNote(level,note).steps.map(step=>step.said);
 assert.deepEqual(said(carry,['take','right','put']),['take','right','post']);
 assert.deepEqual(said(carry,['right','put']),['right','empty']);
 assert.deepEqual(said(carry,['take','put','take','right','right']),['take','drop','take','right','blocked']);
 assert.deepEqual(said(fetch,['take','left','left','left','take','take']),['nothing','left','left','edge','take','already']);
 assert.equal(followNote(fetch,['left','left','take','right','right','put']).posted,true);
 const why=(level,note)=>followNote(level,note).why.reason;
 assert.deepEqual([why(carry,['take','right']),why(carry,['take']),why(carry,['take','put','right']),why(carry,['right','take','put']),why(carry,['put']),why(carry,['right'])],['hold','far','early','missed','bare','untouched']);
 for(const reason of ['hold','far','early','missed','bare','untouched','over'])assert.ok(text.note.ends[reason],reason);
});
test('the same note written as code gives the same orders, loops included',()=>{
 const level=noteLevels[2],whole=level.source+'\nright()\nput()';
 assert.equal(followNote(level,noteFromCode(level.source).note).posted,false);
 for(const source of [whole,'take()\nfor n in [1, 2] { right() }\nput()'])assert.equal(followNote(level,noteFromCode(source).note).posted,true,source);
 const {marks}=noteFromCode(whole);assert.deepEqual(marks.map(([from,to])=>whole.slice(from,to)),['take()','right()','right()','put()']);
 assert.deepEqual([noteFromCode('take').note,noteFromCode('take()\nright').nameless],[[],2]);
 assert.deepEqual([noteFromCode('take()\nright（）').code,noteFromCode('take(\nput()').position],['wide',4]);
 assert.deepEqual([noteFromCode('take()\njump()').code,noteFromCode('take(').code,noteFromCode('7.log()').code],['name','syntax','order']);
 assert.equal(noteFromCode('right()\n'.repeat(mostOrders+1)).code,'long');
 assert.equal(noteFromCode('take()\nright(2)').code,'arity');
});
test('every sign works in its line, and taking it out does what the page says',()=>{
 for(const sign of signs){
  assert.equal(signPieces(sign).map(piece=>piece.text).join(''),sign.code);assert.ok(signPieces(sign).some(piece=>piece.own),sign.id);
  const whole=trySource(sign.code);assert.ok(!whole.failed&&!whole.waiting&&whole.values.length,sign.id);
  const out=trySource(withoutSign(sign));
  if(sign.id==='choice')assert.deepEqual(out.values,['1','0']);
  else if(sign.id==='send')assert.ok(out.waiting);
  else if(sign.id==='receive')assert.ok(!out.failed&&!out.values.length);
  else assert.ok(out.failed,sign.id);
  assert.ok(text.signs.signs[sign.id].without,sign.id);
 }
});
test('each hole has one key that fits',()=>{for(const hole of holes)assert.deepEqual(hole.keys.filter(key=>tryHole(hole,key).right),[hole.answer]);assert.deepEqual(text.signs.game.wrong.map(lines=>lines.length),holes.map(hole=>hole.keys.length-1));});
test('mailboxes are drawn for letters, not for a mark in the text',()=>{
 for(const source of ['let n = 5\nif n != 4 then 1.log()\nelse 0.log()','7.log() // wow!','let box\nbox ! 1\n3.log()'])assert.equal(runPicture(trySource(source)),null,source);
 for(const sign of signs.filter(sign=>sign.group==='post'))assert.ok(runPicture(trySource(sign.code)),sign.id);
});
test('unreadable saved work is an empty start',()=>{
 const read=value=>loadFirstWork({getItem:()=>value});
 assert.deepEqual(read('{'),read(null));assert.deepEqual(read(JSON.stringify({note:{level:9,notes:[['jump','take'],3],done:[1,1,7]},signs:{id:'x',right:[2,'a']}})).note,{...read(null).note,notes:[['take'],[]],done:[1]});
 assert.deepEqual(read(JSON.stringify({compare:{pair:'fn',language:'toString',drafts:{fn:'1.log()',x:'2',show:3}}})).compare,{pair:'fn',language:'python',drafts:{fn:'1.log()'}});
});
test('every answer of the note has its words',()=>{
 for(const order of orders)assert.ok(text.note.orders[order]);
 for(const said of ['take','already','nothing','drop','post','empty','left','right','edge','blocked'])assert.ok(text.note.said[said],said);
});
