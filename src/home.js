import {course} from './course.js';
import {lessonWork} from './progress.js';
import {startProgress} from './learning-paths.js';

export function homeDestination(state,work){
 const current=course[state.lesson]?.id,completed=state.completed||[];
 if(lessonWork(state,current)||completed.length||startProgress(work).length===6){
  return {view:'lesson',lessonId:lessonWork(state,current)?current:(course.find(item=>!completed.includes(item.id))||course.at(-1)).id,resumed:true};
 }
 return {view:'start',resumed:Object.keys(work).some(key=>key.startsWith('start-')||key.startsWith('arcade-'))};
}
