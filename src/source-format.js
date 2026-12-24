import {parse} from './language-parser.js';

/**
 * The same program with every optional brace and separator written out.
 * The scoring service may run an earlier build that only reads this longer
 * form; learners never see it. A source that does not parse is returned as is.
 */
export function explicitSource(source){
 let program;try{program=parse(source);}catch{return source;}
 const inserts=[],put=(at,text)=>inserts.push({at,text});
 const sequence=nodes=>{for(const node of nodes){visit(node);if(node.open)put(node.span.end,';');}};
 function visit(node){
  if(!node||typeof node!=='object')return;
  for(const [key,value] of Object.entries(node)){
   if(node.bare?.includes(key)){put(value[0].span.start,'{ ');sequence(value);put(value[0].span.end,' }');}
   else if(['yes','no','body'].includes(key)&&Array.isArray(value))sequence(value);
   else if(key==='branches')value.forEach(sequence);
   else if(Array.isArray(value))value.forEach(visit);
   else if(value&&typeof value==='object'&&key!=='span')visit(value);
  }
 }
 sequence(program);
 if(!inserts.length)return source;
 let result='',from=0;
 for(const {at,text} of inserts.map((item,order)=>({...item,order})).sort((a,b)=>a.at-b.at||a.order-b.order)){result+=source.slice(from,at)+text;from=at;}
 result+=source.slice(from);
 return result.length>4096?source:result;
}
