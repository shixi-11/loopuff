import {parse} from './language-parser.js';

/**
 * The same program with every optional brace and separator written out.
 * The scoring service may run an earlier build that only reads this longer
 * form; learners never see it. A source that does not parse is returned as is.
 */
export function explicitSource(source){
 let program;try{program=parse(source);}catch{return source;}
 const inserts=[],put=(at,text,drop=0)=>inserts.push({at,text,drop});
 const sequence=nodes=>{for(const node of nodes){visit(node);if(node.open)put(node.span.end,';');}};
 function visit(node){
  if(!node||typeof node!=='object')return;
  if(node.type==='channel'&&node.names.length>1)node.commas.forEach(at=>put(at,'; let',1));
  for(const [key,value] of Object.entries(node)){
   if(node.bare?.includes(key)){put(value[0].span.start,'{ ');sequence(value);put(value[0].span.end,' }');}
   else if(['yes','no','body'].includes(key)&&Array.isArray(value))sequence(value);
   else if(key==='branches')value.forEach(sequence);
   else if(Array.isArray(value))value.forEach(visit);
   else if(value&&typeof value==='object'&&key!=='span')visit(value);
  }
 }
 // An earlier build waits at a receive before it reads the next line, so the
 // lines after one run beside it. Their messages can then reach it.
 let nested=0;
 program.forEach((node,index)=>{
  const beside=node.type==='receive'&&node.open&&index<program.length-1;
  if(beside)put(node.span.start,'{ ');
  visit(node);
  if(beside){put(node.span.end,' | {');nested++;}
  else if(node.open)put(node.span.end,';');
 });
 if(nested)put(program.at(-1).span.end,' } }'.repeat(nested));
 if(!inserts.length)return source;
 let result='',from=0;
 for(const {at,text,drop} of inserts.map((item,order)=>({...item,order})).sort((a,b)=>a.at-b.at||a.order-b.order)){result+=source.slice(from,at)+text;from=at+drop;}
 result+=source.slice(from);
 return result.length>4096?source:result;
}
