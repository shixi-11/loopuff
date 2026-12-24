// Original bounded learning model; no JS evaluation or ambient host calls.
import { compile } from './language-parser.js';
import { LessonError } from './language-error.js';
const union=(...items)=>new Set(items.flatMap(item=>[...(item||[])]));
const value=(data,concepts=[])=>({data,concepts:new Set(concepts),dataConcepts:new Set(concepts),inputs:new Set()});
const derive=(v,extra=[])=>({...v,concepts:union(v.concepts,extra),dataConcepts:union(v.dataConcepts,extra),...(v.shapeConcepts?{shapeConcepts:union(v.shapeConcepts,extra),shapeDataConcepts:union(v.shapeDataConcepts,extra)}:{})});
const controlled=(v,extra)=>({...v,concepts:union(v.concepts,extra),...(v.shapeConcepts?{shapeConcepts:union(v.shapeConcepts,extra)}:{})});
const computed=(data,concepts,operands)=>({...value(data),concepts:union(concepts,...operands.map(v=>v.concepts)),dataConcepts:union(concepts,...operands.map(v=>v.dataConcepts)),inputs:union(...operands.map(v=>v.inputs)),...(operands.some(v=>v.invocations)?{invocations:union(...operands.map(v=>v.invocations))}:{})});
const control=(flow,...extra)=>({...flow,concepts:union(flow.concepts,...extra)});
const unit=Object.freeze({kind:'unit'});
const isMap=data=>data?.kind==='map',isTuple=data=>data?.kind==='tuple';
// A message carries its own copy, so changing a map after sending it changes nothing at the other end.
const copy=data=>isMap(data)?{kind:'map',entries:new Map([...data.entries].map(([key,item])=>[key,copy(item)]))}:isTuple(data)?{kind:'tuple',items:data.items.map(copy)}:Array.isArray(data)?data.map(copy):data;
const same=(a,b)=>a===b||Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((item,index)=>same(item,b[index]))||isTuple(a)&&isTuple(b)&&same(a.items,b.items)||isMap(a)&&isMap(b)&&a.entries.size===b.entries.size&&[...a.entries].every(([key,item])=>b.entries.has(key)&&same(item,b.entries.get(key)));
function matches(shape,data){
  if(!shape||shape.type==='name'||shape.type==='any')return true;
  if(shape.type==='literal')return shape.value===data;
  return isTuple(data)&&data.items.length===shape.items.length&&shape.items.every((item,index)=>matches(item,data.items[index]));
}
export function run(source,{trace=false,provenance=false,services=false,maxLength,maxEvents=512,maxSteps=20000,watch=[]}={}){
  const program=compile(source,{services,maxLength}),states=[],watched=new Map(),logs=[],outputs=[],calls=[],queue=[],waiting=[],serving=[];
  let steps=0,callCount=0,channelCount=0,messageCount=0,printedSize=0,bindingId=0,receiveId=0,functionCount=0;
  const jointInputs=[],events=[],messageTokens=new Map();let truncated=false,messageSerial=0,requestSerial=0;
  // Lists in a scene are bounded previews; log events retain the full printed value.
  const snapshot=data=>{
    let remaining=192;
    const visit=(item,depth=0)=>{
      if(remaining<4)return '…';
      if(Array.isArray(item)){
        if(depth>=4){remaining-=3;return '[…]';}
        remaining-=2;const parts=[];
        for(let index=0;index<item.length;index++){
          if(index>=16||remaining<4){parts.push('…');break;}
          if(index)remaining-=2;parts.push(visit(item[index],depth+1));
        }
        return '['+parts.join(', ')+']';
      }
      if(isTuple(item)||isMap(item)){const parts=isTuple(item)?item.items.map(part=>visit(part,depth+1)):[...item.entries].map(([key,part])=>visit(key,depth+1)+' -> '+visit(part,depth+1));return isTuple(item)?'('+parts.join(', ')+')':'#{'+parts.join(', ')+'}';}
      const printed=item===unit?'()':item?.kind==='channel'?'@'+item.id:item?.kind==='function'?item.node.name+'(…)':String(item);
      const result=printed.length>remaining?printed.slice(0,remaining-1)+'…':printed;remaining-=result.length;return result;
    };return visit(data);
  };
  const record=(type,node,fields={},env,flow)=>{
    if(!trace)return;if(events.length>=maxEvents){truncated=true;return;}
    const event={type,sequence:events.length+1,context:flow?.callId||fields.context||0,start:node?.span?.start??0,end:node?.span?.end??0,...fields};
    for(const key of ['value','left','right'])if(Object.hasOwn(event,key))event[key]=type==='log'&&key==='value'?event[key]:snapshot(event[key]);
    for(const key of ['values','args'])if(event[key])event[key]=event[key].map(value=>snapshot(value));
    if(env){event.references=channelBindings(env);event.names=scalarNames(env);event.bindingIds=Object.fromEntries(Object.keys(event.names).map(name=>[name,env.get(name).bindingId]));}events.push(event);
  };
  const bind=(v,id=++bindingId)=>({...v,bindingId:id});
  // Intern shallow structural keys. A shared list stays a DAG, never a tree
  // expanded into display text or JSON merely to compare two call inputs.
  const argumentKeys=new Map(),argumentObjects=new WeakMap();
  function argumentIdentity(data){
    if(data&&typeof data==='object'&&argumentObjects.has(data))return argumentObjects.get(data);
    const parts=Array.isArray(data)?['list',...data.map(argumentIdentity)]:isTuple(data)?['tuple',...data.items.map(argumentIdentity)]:isMap(data)?['map',...[...data.entries].flat().map(argumentIdentity)]:data?.kind==='channel'?['channel',data.id]:data?.kind==='function'?['function',data.identity,...data.bound.map(v=>argumentIdentity(v.data))]:[typeof data,data];
    const key=JSON.stringify(parts);if(!argumentKeys.has(key))argumentKeys.set(key,argumentKeys.size+1);const id=argumentKeys.get(key);
    if(data&&typeof data==='object')argumentObjects.set(data,id);return id;
  }
  // A returned list adds a lazy origin for each element when it is visited.
  const fromInvocation=(v,id)=>({...v,invocations:union(v.invocations,[id]),...(v.elements?{elementInvocations:union(v.elementInvocations,[id])}:{})});
  const spend=node=>{if(++steps>maxSteps)throw new LessonError('limit',node?.span?.start||0);};
  const fail=(code,node)=>{throw new LessonError(code,node?.span?.start||0);};
  const integer=(n,node)=>{if(!Number.isSafeInteger(n)||Math.abs(n)>1000000)fail('limit',node);return n;};
  const numeric=(v,node)=>{if(typeof v.data!=='number')fail('type',node);return v.data;};
  const boolean=(v,node)=>{if(typeof v.data!=='boolean')fail('type',node);return v.data;};
  const channel=(v,node)=>{if(v.data?.kind!=='channel')fail('type',node);return v.data;};
  const fresh=(single=false,kept=false)=>({kind:'channel',id:++channelCount,messages:[],single,spent:false,...(kept?{kept}:{})});
  const scalarNames=env=>Object.fromEntries([...env].filter(([,v])=>typeof v.data==='number'||typeof v.data==='boolean').map(([name,v])=>[name,v.data]));
  const channelBindings=env=>[...env].filter(([,v])=>v.data?.kind==='channel').map(([name,v])=>({name,channel:v.data.id,bindingId:v.bindingId}));
  const carry=(outer,inner,keys)=>{for(const key of keys)if(inner.has(key)&&inner.get(key).bindingId===outer.get(key)?.bindingId)outer.set(key,inner.get(key));};
  function display(data,node){
    let size=0;
    const add=part=>{size+=part.length;if(size>4096||printedSize+size>16000)fail('limit',node);return part;};
    const format=item=>{
      if(Array.isArray(item))return add('[ ')+item.map(child=>format(child)+add(' ')).join('')+add(']');
      if(isTuple(item))return add('( ')+item.items.map(child=>format(child)+add(' ')).join('')+add(')');
      if(isMap(item))return add('MAPB ')+[...item.entries].map(([key,child])=>format(key)+add(' ')+format(child)+add(' ')).join('')+add('MAPE');
      if(typeof item==='string'&&services)return add('"'+item+'"');
      if(item===unit)return add('NIL');
      if(typeof item!=='number'&&typeof item!=='boolean')fail('subset',node);
      return add(String(item));
    };
    const printed=format(data);printedSize+=size;return printed;
  }
  const waitsForAnswer=(nodes,env)=>nodes.some(function visit(item){
    if(!item||typeof item!=='object'||item.type==='function'||item.type==='receive')return false;
    if(item.type==='call'&&item.callee.type==='name'&&env.get(item.callee.name)?.data.node?.async)return true;
    return Object.values(item).some(child=>Array.isArray(child)?child.some(visit):visit(child));
  });
  // A container written into another one moves there; its old name is no longer usable.
  const place=(item,env,held)=>{if(services&&item.type==='name'&&held.data&&typeof held.data==='object'&&(Array.isArray(held.data)||isMap(held.data)||isTuple(held.data)))env.set(item.name,{...env.get(item.name),moved:true});return held;};
  const attach=(env,shape,v)=>{
    if(shape.type==='name')env.set(shape.name,bind(v));
    else if(shape.type==='tuple')shape.items.forEach((item,index)=>attach(env,item,{...derive(v),data:v.data.items[index]}));
  };
  function* expression(node,env,flow){
    spend(node);
    if(node.type==='number'||node.type==='boolean')return value(node.value,[node.type]);
    if(node.type==='name'){
      const bound=env.get(node.name);if(!bound)fail('name',node);if(bound.moved)fail('type',node);
      return derive(bound,['name','bind']);
    }
    if(node.type==='list'){
      if(node.values.length>256)fail('limit',node);
      const values=[];for(const item of node.values)values.push(place(item,env,yield* expression(item,env,flow)));
      return {...computed(values.map(v=>v.data),['list'],values),elements:values,shapeConcepts:new Set(['list']),shapeDataConcepts:new Set(['list']),shapeInputs:new Set()};
    }
    if(node.type==='text')return value(node.value,['text']);
    if(node.type==='unit')return value(unit);
    if(node.type==='tuple'){
      const values=[];for(const item of node.values)values.push(place(item,env,yield* expression(item,env,flow)));
      return computed({kind:'tuple',items:values.map(v=>v.data)},['tuple'],values);
    }
    if(node.type==='map'){
      const entries=new Map(),values=[];
      for(const [name,item] of node.entries){
        const key=yield* expression(name,env,flow),v=place(item,env,yield* expression(item,env,flow));
        if(key.data&&typeof key.data==='object')fail('subset',name);entries.set(key.data,v.data);values.push(key,v);
      }
      return computed({kind:'map',entries},['map'],values);
    }
    if(node.type==='choose'){
      const condition=yield* expression(node.condition,env,flow);
      const chosen=yield* expression(boolean(condition,node)?node.yes:node.no,env,{...flow,choosing:true});
      return controlled(chosen,union(condition.concepts,['if']));
    }
    if(node.type==='method'){
      const target=yield* expression(node.object,env,flow),args=[];for(const item of node.args)args.push(yield* expression(item,env,flow));
      const need=count=>{if(args.length!==count)fail('arity',node);};
      const answer=data=>computed(data,['method'],[target,...args]),held=target.data;
      if(node.method==='clone'){need(0);return answer(copy(held));}
      if(isMap(held)){
        const key=args[0]?.data;
        if(node.method==='get'){need(1);return answer(held.entries.has(key)?held.entries.get(key):unit);}
        // Tolang changes the map itself and hands it back.
        if(node.method==='set'){need(2);if(key&&typeof key==='object')fail('subset',node);held.entries.set(key,args[1].data);return {...answer(held),data:held};}
        if(node.method==='contains'){need(1);return answer(held.entries.has(key));}
        if(node.method==='size'){need(0);return answer(held.entries.size);}
      }
      const items=isTuple(held)?held.items:Array.isArray(held)?held:null;
      if(items&&node.method==='nth'){need(1);const index=numeric(args[0],node);return answer(index in items?items[index]:unit);}
      if(items&&node.method==='size'){need(0);return answer(items.length);}
      if(Array.isArray(held)&&node.method==='contains'){need(1);return answer(held.some(item=>same(item,args[0].data)));}
      fail('type',node);
    }
    if(node.type==='unary'){
      const v=yield* expression(node.expr,env,flow);
      return computed(node.op==='-'?integer(-numeric(v,node),node):!boolean(v,node),['unary'],[v]);
    }
    if(node.type==='call'){
      const callee=yield* expression(node.callee,env,flow),fn=callee.data;
      if(fn?.kind!=='function')fail('type',node);
      const args=[...fn.bound];for(const arg of node.args)args.push(yield* expression(arg,env,flow));
      if(args.length>fn.node.params.length)fail('arity',node);
      if(args.length<fn.node.params.length)return {...callee,data:{...fn,bound:args}};
      if(flow.depth>=32||++callCount>1024)fail('limit',node);
      const callEnv=new Map(fn.closure);
      fn.node.params.forEach((name,index)=>callEnv.set(name,bind(args[index])));
      const invocation=callCount,callArgs=provenance?args.map(v=>argumentIdentity(v.data)):undefined;
      const next=control({...flow,depth:flow.depth+1,callId:invocation,inLoop:false,choosing:false},callee.concepts,['call']);
      if(fn.node.async){
        if(flow.sync)fail('subset',node);
        // A loop runs in one go and a chosen value is read at once, so neither can wait for an answer.
        if(services&&flow.inLoop)fail('callLoop',node);
        if(services&&flow.choosing)fail('callBranch',node);
        const reply=fresh(true);
        record('call',node,{name:fn.node.name,kind:'reply',invocation,args:args.map(v=>v.data),replyChannel:reply.id},env,flow);
        yield {kind:'fork',tasks:[execute(fn.node.body,callEnv,{...next,reply,sync:false})]};
        const [answer]=yield {kind:'receive',channels:[reply],span:node.span,names:[],reply:true,context:flow.callId||0,request:trace?++requestSerial:0,references:trace?channelBindings(env):[],scalarNames:trace?scalarNames(env):{},scalarBindings:trace?Object.fromEntries([...env].filter(([,v])=>typeof v.data==='number'||typeof v.data==='boolean').map(([name,v])=>[name,v.bindingId])):{}};
        calls.push({...node.span,kind:'reply',...(provenance?{invocation,definition:fn.identity,args:callArgs}:{})});record('call-result',node,{name:fn.node.name,kind:'reply',invocation,value:answer.data},env,flow);
        const returned=controlled(derive(answer,union(callee.dataConcepts,['call'])),callee.concepts);
        return provenance?fromInvocation(returned,invocation):returned;
      }
      record('call',node,{name:fn.node.name,kind:'sync',invocation,args:args.map(v=>v.data)},env,flow);
      const result=yield* execute(fn.node.body,callEnv,{...next,reply:null,sync:true});
      if(result?.kind!=='return')fail('type',node);
      calls.push({...node.span,kind:'sync',...(provenance?{invocation,definition:fn.identity,args:callArgs}:{})});record('call-result',node,{name:fn.node.name,kind:'sync',invocation,value:result.value.data},env,flow);
      const returned=controlled(derive(result.value,union(callee.dataConcepts,['call'])),callee.concepts);
      return provenance?fromInvocation(returned,invocation):returned;
    }
    if(node.type==='loop'){
      const state=new Map(env),keys=[...env.keys()].filter(name=>!node.names.includes(name));
      for(let i=0;i<node.names.length;i++)state.set(node.names[i],bind(yield* expression(node.values[i],env,flow)));
      for(;;){
        spend(node);
        const inner=new Map(state),result=yield* execute(node.body,inner,control({...flow,inLoop:true},['loop']));
        if(result?.kind==='return')fail('subset',node);
        if(result?.kind==='break'){carry(env,inner,keys);return derive(result.value,['loop']);}
        if(result?.kind!=='continue')fail('subset',node);
        node.names.forEach((name,index)=>state.set(name,bind(result.values[index],state.get(name).bindingId)));
        carry(state,inner,keys);
      }
    }
    // and/or evaluate both operands; there is no JS-style short circuit here.
    const left=yield* expression(node.left,env,flow),right=yield* expression(node.right,env,flow);
    const concepts=union(left.concepts,right.concepts,[node.type]);let result;
    if(node.type==='logical'){
      const a=boolean(left,node),b=boolean(right,node);result=node.op==='and'?a&&b:a||b;
    }else if(node.type==='compare'){
      if(node.op==='=='||node.op==='!='){
        if([left.data,right.data].some(v=>v&&typeof v==='object'&&v!==unit))fail('subset',node);
        const equal=same(left.data,right.data);result=node.op==='=='?equal:!equal;
      }else{
        const a=numeric(left,node),b=numeric(right,node);result=node.op==='<'?a<b:node.op==='<='?a<=b:node.op==='>'?a>b:a>=b;
      }
    }else{
      const a=numeric(left,node),b=numeric(right,node);
      if((node.op==='/'||node.op==='%')&&b===0)fail('zeroDivision',node);
      result=integer(node.op==='+'?a+b:node.op==='-'?a-b:node.op==='*'?a*b:node.op==='/'?Math.trunc(a/b):a%b,node);
    }
    record('calculate',node,{operator:node.op,left:left.data,right:right.data,value:result},env,flow);
    return {...computed(result,[node.type],[left,right]),concepts};
  }
  function* execute(nodes,env,flow){
    for(const node of nodes){
      spend(node);
      switch(node.type){
        case 'bind':case 'assign':{
          const v=yield* expression(node.expr,env,flow);
          env.set(node.name,bind(controlled(derive(v,union(['bind'],node.type==='assign'?['assign']:[])),flow.concepts),node.type==='assign'?env.get(node.name).bindingId:undefined));record(node.type,node,{name:node.name,bindingId:env.get(node.name).bindingId,value:v.data,...(v.data?.kind==='channel'?{channel:v.data.id}:{})},env,flow);break;
        }
        case 'channel':for(const name of node.names){env.set(name,bind(value(fresh(false,node.kept?.includes(name)),union(flow.concepts,['channel','bind']))));record('channel',node,{name,bindingId:env.get(name).bindingId,channel:env.get(name).data.id},env,flow);if(watch.includes(name)&&![...watched.values()].includes(name))watched.set(env.get(name).data,name);}break;
        case 'function':{
          const closure=new Map(env),fn=bind(value({kind:'function',node,closure,bound:[],...(provenance?{identity:++functionCount}:{})},['function']));
          closure.set(node.name,fn);env.set(node.name,fn);record('function',node,{name:node.name,params:node.params,kind:node.async?'reply':'sync'},env,flow);break;
        }
        case 'expression':
          // An answer that arrives by message needs a name to land in.
          if(services&&node.expr.type==='call'&&node.expr.callee.type==='name'&&env.get(node.expr.callee.name)?.data.node?.async)fail('callName',node);
          yield* expression(node.expr,env,flow);break;
        case 'log':{
          const v=yield* expression(node.expr,env,flow);
          if(v.data&&typeof v.data==="object"&&!Array.isArray(v.data)&&(!services||["channel","function"].includes(v.data.kind)))fail('subset',node);
          if(logs.length>=256)fail('limit',node);
          const printed=display(v.data,node);logs.push(printed);
          const dataConcepts=union(v.dataConcepts);
          if(jointInputs.some(group=>group.every(input=>v.inputs.has(input))))dataConcepts.add('join');
          outputs.push({...node.span,value:printed,names:scalarNames(env),concepts:[...union(v.concepts,flow.concepts)].sort(),dataConcepts:[...dataConcepts].sort(),...(provenance?{invocations:[...(v.invocations||[])]}:{})});record('log',node,{value:printed,index:logs.length-1},env,flow);break;
        }
        case 'scope':{
          // `let x in { ... }` has its own names: x ends with the braces, and so does a new value for an outer name.
          const result=yield* execute(node.body,new Map(env),flow);if(result)return result;break;
        }
        case 'block':{
          const result=yield* execute(node.body,env,flow);if(result)return result;break;
        }
        case 'parallel':{
          const next=control(flow,['parallel']);
          yield {kind:'fork',tasks:node.branches.map(branch=>execute(branch,new Map(env),next))};
          break;
        }
        case 'if':{
          const condition=yield* expression(node.condition,env,flow),branch=boolean(condition,node)?node.yes:node.no;
          record('branch',node.condition,{value:condition.data},env,flow);
          const branchFlow=control(flow,condition.concepts,['if']);
          // A branch that waits for an answer goes its own way; what follows the `if` does not wait for it.
          if(services&&!flow.inLoop&&!flow.sync&&waitsForAnswer(branch,env)){yield {kind:'fork',tasks:[execute(branch,new Map(env),branchFlow)]};break;}
          const inner=new Map(env),result=yield* execute(branch,inner,branchFlow);
          carry(env,inner,[...env.keys()]);if(result)return result;
          // A skipped early exit also decides whether the remaining sequence runs.
          const exits=body=>body.some(item=>['return','break','continue'].includes(item.type)||item.type==='block'&&exits(item.body)||item.type==='if'&&(exits(item.yes)||exits(item.no)));
          if(exits(node.yes)||exits(node.no))flow.concepts=union(flow.concepts,branchFlow.concepts);
          break;
        }
        case 'while':{
          const keys=[...env.keys()];
          for(;;){
            spend(node);const condition=yield* expression(node.condition,env,flow);const active=boolean(condition,node);record('while',node.condition,{value:active},env,flow);if(!active)break;
            const inner=new Map(env),result=yield* execute(node.body,inner,control({...flow,inLoop:true},condition.concepts,['while']));
            carry(env,inner,keys);if(result?.kind==='return')return result;if(result?.kind==='break')break;
            if(result?.kind==='continue')fail('subset',node);
          }break;
        }
        case 'for':{
          let iterable;
          if(node.iterable.type==='range'){
            const a=yield* expression(node.iterable.start,env,flow),b=yield* expression(node.iterable.end,env,flow);
            const start=numeric(a,node),end=numeric(b,node)+(node.iterable.inclusive?1:0),length=Math.max(0,end-start);
            if(length>256)fail('limit',node);
            const elements=Array.from({length},(_,index)=>computed(start+index,['range'],[a,b]));
            const range=computed(elements.map(v=>v.data),['range'],[a,b]);
            iterable={...range,elements,shapeConcepts:range.concepts,shapeDataConcepts:range.dataConcepts,shapeInputs:range.inputs};
          }else iterable=yield* expression(node.iterable,env,flow);
          if(!Array.isArray(iterable.data))fail('type',node);if(iterable.data.length>256)fail('limit',node);
          record('list',node,{name:node.name,value:iterable.data},env,flow);
          const keys=[...env.keys()].filter(name=>name!==node.name);
          for(const [index,item] of iterable.data.entries()){
            const shape=iterable.shapeConcepts||new Set();
            spend(node);const inner=new Map(env),next=control({...flow,inLoop:true},shape,['for']);
            const element=derive(iterable.elements?.[index]||value(item),['for']);
            inner.set(node.name,bind({...controlled(element,shape),dataConcepts:union(element.dataConcepts,iterable.shapeDataConcepts),inputs:union(element.inputs,iterable.shapeInputs),...(provenance?{invocations:union(element.invocations,iterable.elementInvocations),...(element.elements?{elementInvocations:union(element.elementInvocations,iterable.elementInvocations)}:{})}:{})}));
            record('iteration',node,{name:node.name,value:item,index},inner,flow);
            const result=yield* execute(node.body,inner,next);carry(env,inner,keys);
            if(result?.kind==='return')return result;if(result?.kind==='break')break;if(result?.kind==='continue')fail('subset',node);
          }break;
        }
        case 'return':{
          const v=yield* expression(node.expr,env,flow),answer=controlled(v,flow.concepts);
          if(node.reply){if(!flow.reply)fail('type',node);send(flow.reply,derive(answer,['reply']),node,flow,env);yield {kind:'tick'};break;}
          record('return',node,{value:answer.data},env,flow);return {kind:'return',value:answer};
        }
        case 'break':{
          const v=node.expr?yield* expression(node.expr,env,flow):value(null);
          return {kind:'break',value:controlled(v,flow.concepts)};
        }
        case 'continue':{
          const values=[];for(const item of node.values){const v=yield* expression(item,env,flow);values.push(controlled(v,flow.concepts));}
          return {kind:'continue',values};
        }
        case 'send':{
          const target=yield* expression(node.channel,env,flow),v=yield* expression(node.expr,env,flow);
          const delivery=union(target.concepts,flow.concepts,['send']);
          send(channel(target,node),{...controlled(derive(v,['send']),delivery),delivery},node,flow,env);
          yield {kind:'tick'};break;
        }
        case 'receive':{
          // A receive never holds up the statements after it: its body becomes a
          // task of its own, started once this sequence ends or has to wait.
          const targets=[];for(const binding of node.bindings){const target=yield* expression(binding.channel,env,flow);channel(target,node);targets.push(target);}
          // Only a `cont` channel keeps a persistent receive, and it cannot be joined.
          if(node.persistent&&!targets[0].data.kept||targets.length>1&&targets.some(v=>v.data.kept))fail('type',node);
          if(node.persistent)yield {kind:'serve',channels:targets.map(v=>v.data),shapes:node.bindings.map(binding=>binding.shape),span:node.span,node,targets,env:new Map(env),flow:{...flow}};
          else yield {kind:'defer',task:receiver(node,targets,new Map(env),{...flow})};break;
        }
        default:fail('subset',node);
      }
    }
    return null;
  }
  function* receiver(node,targets,env,flow){
    const messages=yield {kind:'receive',channels:targets.map(v=>v.data),...(services?{shapes:node.bindings.map(binding=>binding.shape)}:{}),span:node.span,names:node.names||node.bindings.map(binding=>binding.name),context:flow.callId||0,request:trace?++requestSerial:0,references:trace?channelBindings(env):[],scalarNames:trace?scalarNames(env):{},scalarBindings:trace?Object.fromEntries([...env].filter(([,v])=>typeof v.data==='number'||typeof v.data==='boolean').map(([name,v])=>[name,v.bindingId])):{}};
    yield* taken(node,targets,env,{...flow,inLoop:false},messages);
  }
  function* taken(node,targets,env,flow,messages){
    const next=control(flow,...messages.map(v=>v.delivery||[]),...targets.map(v=>v.concepts),['receive'],node.bindings.length>1?['join']:[]);
    const group=node.bindings.map((_,index)=>`${++receiveId}:${index}`);
    if(group.length>1)jointInputs.push(group);
    node.bindings.forEach((binding,index)=>{
      const received=derive(messages[index],['receive']);
      attach(env,binding.shape||{type:'name',name:binding.name},{...received,inputs:union(received.inputs,[group[index]]),...(received.shapeInputs?{shapeInputs:union(received.shapeInputs,[group[index]])}:{})});
    });
    record('received-names',node,{bindings:node.names||node.bindings.map(binding=>binding.name),values:messages.map(message=>message.data)},env,flow);
    yield* execute(node.body,env,next);
  }
  function send(target,message,node,flow,env){
    if(target.single&&target.spent)fail('replyUsed',node);
    if(++messageCount>256)fail('limit',node);target.spent=true;if(services)message={...message,data:copy(message.data)};target.messages.push(message);if(watched.has(target))states.push({name:watched.get(target),data:copy(message.data),sequence:events.length+1,start:node.span.start,end:node.span.end});if(trace){if(!messageTokens.has(target.id))messageTokens.set(target.id,[]);messageTokens.get(target.id).push(++messageSerial);record('send',node,{channel:target.id,message:messageSerial,value:message.data,reply:target.single,context:flow.callId||0},env,flow);}
  }
  function consume(channels,origin){
    // Each leg takes the oldest message that fits its shape; nothing is taken until every leg has one.
    const picks=[],used=new Map();
    for(const [leg,target] of channels.entries()){
      const gone=used.get(target)||new Set(),index=target.messages.findIndex((message,at)=>!gone.has(at)&&matches(origin.shapes?.[leg],message.data));
      if(index<0)return null;gone.add(index);used.set(target,gone);picks.push(index);
    }
    const messages=channels.map((target,leg)=>target.messages[picks[leg]]),tokens=channels.map((target,leg)=>trace?messageTokens.get(target.id)[picks[leg]]:0);
    for(const [target,gone] of used){target.messages=target.messages.filter((_,at)=>!gone.has(at));if(trace)messageTokens.set(target.id,messageTokens.get(target.id).filter((_,at)=>!gone.has(at)));}
    messageCount-=messages.length;if(trace)record('receive',origin,{channels:channels.map(target=>target.id),messages:tokens,bindings:origin.names,values:messages.map(message=>message.data),reply:!!origin.reply,request:origin.request,context:origin.context,references:origin.references,names:origin.scalarNames,bindingIds:origin.scalarBindings});return messages;
  }
  // Messages that no receive took, on the channels the program names at its top level.
  const top=new Map();
  function* unreadMessages(){for(const [name,v] of top)if(v.data?.kind==='channel')for(const message of v.data.messages)yield {name,data:message.data};}
  queue.push({task:execute(program,top,{concepts:new Set(),depth:0,sync:false,reply:null}),resume:undefined});
  try{while(queue.length){
    spend();if(queue.length+waiting.length>128)fail('limit');
    const job=queue.shift(),next=job.task.next(job.resume),event=next.value;job.resume=undefined;
    if(!next.done&&event.kind==='defer'){(job.deferred??=[]).push(event.task);queue.unshift(job);continue;}
    if(next.done||event.kind==='receive')for(const task of job.deferred?.splice(0)||[])queue.push({task,resume:undefined});
    if(!next.done){
      if(event.kind==='fork'){for(const task of event.tasks)queue.push({task,resume:undefined});queue.push(job);}
      else if(event.kind==='receive'){
        const messages=consume(event.channels,event);
        if(messages){job.resume=messages;queue.push(job);}else {record('wait',event,{channels:event.channels.map(target=>target.id),bindings:event.names,reply:!!event.reply,request:event.request,context:event.context,references:event.references,names:event.scalarNames,bindingIds:event.scalarBindings});waiting.push({...job,channels:event.channels,origin:event});}
      }else if(event.kind==='serve'){serving.push(event);queue.unshift(job);}
      else queue.push(job);
    }
    for(const service of serving)for(;;){
      const messages=consume(service.channels,{span:service.span,shapes:service.shapes,names:service.node.names,context:service.flow.callId||0});
      if(!messages)break;
      queue.push({task:taken(service.node,service.targets,new Map(service.env),{...service.flow},messages),resume:undefined});
    }
    for(let i=0;i<waiting.length;){
      const job=waiting[i],messages=consume(job.channels,job.origin);
      if(messages){waiting.splice(i,1);job.resume=messages;queue.push(job);}else i++;
    }
  }
  }
  catch(error){if(trace&&error instanceof LessonError)error.recording={events,truncated,logs:[...logs],outputs:[...outputs]};throw error;}
  return {logs,outputs,calls,steps,statementCount:program.length,waiting:waiting.length,...(watch.length?{states}:{}),...(services?{unread:[...unreadMessages()]}:{}),...(trace?{recording:{events,truncated}}:{})};
}
