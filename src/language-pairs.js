// One program written in Tolang and in three other languages. A change of a number,
// a name or a sign on the Tolang side is carried over to the others.
//   {slot}        a value both sides share
//   ‹role:text›   the pieces that do the same job
const T=String.raw;
export const pairLanguages=Object.freeze({python:'Python',javascript:'JavaScript',rust:'Rust'});
export const languagePairs=Object.freeze([
 {id:'show',slots:{a:7},tolang:T`{a}‹show:.log()›`,
  python:T`‹show:print(›{a}‹show:)›`,
  javascript:T`‹show:console.log(›{a}‹show:)›;`,
  rust:T`fn main() {
    ‹show:println!("{}", ›{a}‹show:)›;
}`},
 {id:'sum',slots:{a:2,op:'+',b:3},tolang:T`‹sum:({a} {op} {b})›‹show:.log()›`,
  python:T`‹show:print(›‹sum:{a} {op} {b}›‹show:)›`,
  javascript:T`‹show:console.log(›‹sum:{a} {op} {b}›‹show:)›;`,
  rust:T`fn main() {
    ‹show:println!("{}", ›‹sum:{a} {op} {b}›‹show:)›;
}`},
 {id:'name',slots:{n:'n',a:5,op:'+',b:2},tolang:T`‹name:let {n} = {a}›
‹sum:({n} {op} {b})›‹show:.log()›`,
  python:T`‹name:{n} = {a}›
‹show:print(›‹sum:{n} {op} {b}›‹show:)›`,
  javascript:T`‹name:let {n} = {a}›;
‹show:console.log(›‹sum:{n} {op} {b}›‹show:)›;`,
  rust:T`fn main() {
    ‹name:let {n} = {a}›;
    ‹show:println!("{}", ›‹sum:{n} {op} {b}›‹show:)›;
}`},
 {id:'ask',slots:{n:'n',a:6,cmp:'>',b:4,c:1,d:2},tolang:T`‹name:let {n} = {a}›
‹ask:if {n} {cmp} {b} then› {c}‹show:.log()›
‹else:else› {d}‹show:.log()›`,
  python:T`‹name:{n} = {a}›
‹ask:if {n} {cmp} {b}:›
    ‹show:print(›{c}‹show:)›
‹else:else:›
    ‹show:print(›{d}‹show:)›`,
  javascript:T`‹name:let {n} = {a}›;
‹ask:if ({n} {cmp} {b}) {›
  ‹show:console.log(›{c}‹show:)›;
‹else:} else {›
  ‹show:console.log(›{d}‹show:)›;
}`,
  rust:T`fn main() {
    ‹name:let {n} = {a}›;
    ‹ask:if {n} {cmp} {b} {›
        ‹show:println!("{}", ›{c}‹show:)›;
    ‹else:} else {›
        ‹show:println!("{}", ›{d}‹show:)›;
    }
}`},
 {id:'loop',slots:{n:'n',list:'2, 4, 6'},tolang:T`‹loop:for {n} in [{list}] {›
  {n}‹show:.log()›
‹loop:}›`,
  python:T`‹loop:for {n} in [{list}]:›
    ‹show:print(›{n}‹show:)›`,
  javascript:T`‹loop:for (const {n} of [{list}]) {›
  ‹show:console.log(›{n}‹show:)›;
‹loop:}›`,
  rust:T`fn main() {
    ‹loop:for {n} in [{list}] {›
        ‹show:println!("{}", ›{n}‹show:)›;
    ‹loop:}›
}`},
 {id:'fn',slots:{f:'add',p:'a',q:'b',op:'+',r:'total',x:3,y:4},tolang:T`‹make:sync fn {f}({p}, {q}) {›
  ‹back:return {p} {op} {q}›
‹make:}›
‹name:let {r} =› ‹call:{f}({x}, {y})›
{r}‹show:.log()›`,
  python:T`‹make:def {f}({p}, {q}):›
    ‹back:return {p} {op} {q}›

‹name:{r} =› ‹call:{f}({x}, {y})›
‹show:print(›{r}‹show:)›`,
  javascript:T`‹make:function {f}({p}, {q}) {›
  ‹back:return {p} {op} {q}›;
‹make:}›
‹name:let {r} =› ‹call:{f}({x}, {y})›;
‹show:console.log(›{r}‹show:)›;`,
  rust:T`‹make:fn {f}({p}: i32, {q}: i32) -> i32 {›
    ‹back:return {p} {op} {q}›;
‹make:}›

fn main() {
    ‹name:let {r} =› ‹call:{f}({x}, {y})›;
    ‹show:println!("{}", ›{r}‹show:)›;
}`},
 {id:'reply',near:true,slots:{f:'addTwo',p:'n',op:'+',b:2,r:'result',x:5},tolang:T`‹make:fn {f}({p}) {›
  ‹back:return ! ({p} {op} {b})›
‹make:}›
‹wait:let {r} = {f}({x})›
{r}‹show:.log()›`,
  python:T`import asyncio

‹make:async def {f}({p}):›
    ‹back:return {p} {op} {b}›

async def main():
    ‹wait:{r} = await {f}({x})›
    ‹show:print(›{r}‹show:)›

asyncio.run(main())`,
  javascript:T`‹make:async function {f}({p}) {›
  ‹back:return {p} {op} {b}›;
‹make:}›
‹wait:let {r} = await {f}({x})›;
‹show:console.log(›{r}‹show:)›;`,
  rust:T`use std::sync::mpsc::{channel, Sender};
use std::thread;

‹make:fn {f}({p}: i32, reply: Sender<i32>) {›
    ‹back:reply.send({p} {op} {b})›.unwrap();
‹make:}›

fn main() {
    let (reply, inbox) = channel();
    thread::spawn(move || {f}({x}, reply));
    ‹wait:let {r} = inbox.recv()›.unwrap();
    ‹show:println!("{}", ›{r}‹show:)›;
}`},
 {id:'mail',near:true,slots:{x:4,y:6,op:'+'},tolang:T`‹box:let west, east›
‹send:west ! {x}›
‹send:east ! {y}›
‹wait:?(a <- west & b <- east)› (a {op} b)‹show:.log()›`,
  python:T`from queue import Queue

‹box:west, east = Queue(), Queue()›
‹send:west.put({x})›
‹send:east.put({y})›
‹wait:a = west.get()›
‹wait:b = east.get()›
‹show:print(›a {op} b‹show:)›`,
  javascript:T`let west = Promise.resolve({x});
let east = Promise.resolve({y});
‹wait:let [a, b] = await Promise.all([west, east])›;
‹show:console.log(›a {op} b‹show:)›;`,
  rust:T`use std::sync::mpsc::channel;

fn main() {
    ‹box:let (to_west, west) = channel()›;
    ‹box:let (to_east, east) = channel()›;
    ‹send:to_west.send({x})›.unwrap();
    ‹send:to_east.send({y})›.unwrap();
    ‹wait:let a = west.recv()›.unwrap();
    ‹wait:let b = east.recv()›.unwrap();
    ‹show:println!("{}", ›a {op} b‹show:)›;
}`}
]);
const kinds={a:'number',b:'number',c:'number',d:'number',x:'number',y:'number',op:'op',cmp:'cmp',list:'list'};
const kindOf=slot=>kinds[slot]??'word';
const shapes={number:'(?:0|[1-9]\\d{0,2})',op:'[+*-]',cmp:'>=|<=|==|!=|>|<',list:'(?:0|[1-9]\\d{0,2})(?:\\s*,\\s*(?:0|[1-9]\\d{0,2})){0,5}',word:'[a-z][A-Za-z0-9]*'};
// Words that mean something else in one of the four languages stay on the Tolang side.
const taken=new Set('and as async await box break class const continue def del else enum except false finally fn for from function global if impl import in inbox is lambda let loop main match mod move mut new none nonlocal not null or pass print println pub raise ref reply return self static struct super switch sync then this throw trait true try type undefined unsafe use var void where while with yield i32 thread channel console asyncio do delete default debugger case catch export extends extern typeof instanceof eval arguments package interface private public protected abstract final priv virtual override macro unsized become crate dyn gen elif assert'.split(' '));

/** Pieces of a template: text, the slot it came from and the role it plays. */
export function pairTokens(template,values){
 const tokens=[];let role='',from=0;
 const push=(text,slot)=>{if(text)tokens.push({text,slot,role});};
 for(const mark of template.matchAll(/‹(\w+):|›|\{(\w+)\}/g)){
  if(mark[2]&&!Object.hasOwn(values,mark[2]))continue;
  push(template.slice(from,mark.index));from=mark.index+mark[0].length;
  if(mark[2])push(String(values[mark[2]]),mark[2]);else role=mark[1]??'';
 }
 push(template.slice(from));return tokens;
}
/** Reads the shared values back out of the Tolang side; null when it no longer has this shape. */
export function readPair(pair,source){
 const seen=new Map();let pattern='';
 for(const {text,slot} of pairTokens(pair.tolang,pair.slots)){
  if(slot){pattern+=seen.has(slot)?`\\s*\\${seen.get(slot)}\\b\\s*`:`\\s*(${shapes[kindOf(slot)]})\\s*`;if(!seen.has(slot))seen.set(slot,seen.size+1);}
  else pattern+=(text.match(/\w+|[^\w\s]/g)??[]).map(piece=>/\w/.test(piece)?`\\b${piece}\\b`:`\\${piece}`).join('\\s*')+'\\s*';
 }
 const found=source.match(new RegExp(`^\\s*${pattern}\\s*$`));if(!found)return null;
 const values=Object.fromEntries([...seen].map(([slot,index])=>[slot,kindOf(slot)==='number'?Number(found[index]):kindOf(slot)==='list'?found[index].split(',').map(item=>Number(item)).join(', '):found[index]]));
 const words=Object.keys(values).filter(slot=>kindOf(slot)==='word').map(slot=>values[slot]);
 return new Set(words).size<words.length||words.some(word=>taken.has(word))?null:values;
}
export const writePair=(pair,language,values=pair.slots)=>pairTokens(pair[language],spell(language,values)).map(token=>token.text).join('');
/** The same values in the spelling of another language. */
export const spell=(language,values)=>language==='javascript'&&['==','!='].includes(values.cmp)?{...values,cmp:values.cmp+'='}:values;
/** Colours for the text the reader typed, by role, when it still has the shape of the example. */
export function colourSource(pair,source){
 const values=readPair(pair,source);if(!values)return null;
 const plain=[];let at=0;
 // Spaces are the reader's own; every other mark is walked off in order.
 for(const token of pairTokens(pair.tolang,values))for(const mark of token.text)if(!/\s/.test(mark)){
  while(/\s/.test(source[at]??'x'))at++;
  if(source[at]!==mark){if(token.slot==='list')continue;return null;}
  plain.push({at,role:token.role});at++;
 }
 const roles=Array(source.length).fill('');plain.forEach((item,index)=>{roles[item.at]=item.role;const next=plain[index+1];if(item.role&&next?.role===item.role&&!source.slice(item.at,next.at).includes('\n'))roles.fill(item.role,item.at,next.at);});
 const parts=[];roles.forEach((role,index)=>{const last=parts.at(-1);if(last&&last.role===role)last.text+=source[index];else parts.push({role,text:source[index],from:index});});
 return {values,parts};
}
/** The jobs in a program, in the order the Tolang side does them, and whether the other side has them too. */
export function pairRoles(pair,language){
 const list=key=>[...new Set(pairTokens(pair[key],pair.slots).map(token=>token.role).filter(Boolean))],other=new Set(list(language));
 return list('tolang').map(role=>({role,both:other.has(role)}));
}
