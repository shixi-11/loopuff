import {course} from './course.js';
import {lessonWork} from './progress.js';
import {startProgress} from './learning-paths.js';
import {noteLevels} from './first-note.js';
import {holes} from './signs.js';

/** Where the main button leads: the next of note, signs and first line for a newcomer, the lesson for others. */
export function firstStop(work,first){
 if(Object.keys(work).some(key=>key.startsWith('start-')||key.startsWith('arcade-')))return {view:'start',resumed:true};
 const {note,signs}=first,begun=note.done.length>0||note.notes.some(list=>list.length>0);
 if(note.done.length<noteLevels.length)return {view:'note',resumed:begun};
 return {view:signs.right.length<holes.length?'signs':'start',resumed:true};
}
export function homeDestination(state,work,first){
 const current=course[state.lesson]?.id,completed=state.completed||[];
 if(lessonWork(state,current)||completed.length||startProgress(work).length===6){
  return {view:'lesson',lessonId:lessonWork(state,current)?current:(course.find(item=>!completed.includes(item.id))||course.at(-1)).id,resumed:true};
 }
 return firstStop(work,first);
}
