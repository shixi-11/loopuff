// One run of a program about messages, told as beats: what moved and which code moved it.
// It knows nothing about pictures, so the artwork can change without touching a lesson.
export function messageBeats(report,goal){
 const beats=[],state={box:[],held:null,shown:[],waiting:false};
 const push=(kind,event,value)=>beats.push({kind,value,start:event.start,end:event.end,after:structuredClone(state)});
 for(const event of report?.events||[]){
  if(event.reply)continue;
  if(event.type==='send'){state.box.push(event.value);push('send',event,event.value);}
  if(event.type==='wait'){state.waiting=true;push('wait',event);}
  if(event.type==='receive'){for(const value of event.values)state.box.splice(state.box.indexOf(value),1);state.held=event.values.at(-1);state.waiting=false;push('receive',event,state.held);}
  if(event.type==='log'){state.shown.push(event.value);push('log',event,event.value);}
 }
 return {beats,outcome:messageOutcome(report,state,goal),state};
}
/** What the learner should hear about, most useful first. */
export function messageOutcome(report,state,goal){
 if(!report)return 'idle';
 if(!report.ok)return 'error';
 const got=state.shown.join('\n')===goal.join('\n');
 if(state.held===null)return state.waiting?(got?'shortcut':'waiting'):state.box.length?'unread':got?'shortcut':'nothing';
 return got?'passed':state.shown.length?'wrong':'silent';
}
