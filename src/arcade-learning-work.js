import {arcadeLearningSteps,arcadeLearningIds,inspectArcadeLearning} from './arcade-learning.js';
import {arcadeWorkKey,startRouteSteps} from './guide-work.js';
import {parseRoute} from './routing.js';
export function arcadeLearningSource(work,id){return work[arcadeWorkKey(id)]??arcadeLearningSteps.find(step=>step.id===id)?.starter??'';}
export function arcadeLearningProgress(work){return arcadeLearningIds.filter(id=>work[arcadeWorkKey(id,true)]===arcadeLearningSource(work,id)&&inspectArcadeLearning(id,arcadeLearningSource(work,id)).ok);}
/** The exercise a guide address asks for: its path, an older ?step= link, or the first one still open. */
export function requestedArcadeLearningStep(input,work){
 const url=new URL(input),route=parseRoute(url.pathname);
 // The workshop has a ?step= of its own, so only a guide address may name an exercise.
 const asked=route?.view==='start'?route.step||url.searchParams.get('step'):null;
 if(startRouteSteps.includes(asked))return asked;
 const passed=new Set(arcadeLearningProgress(work));return arcadeLearningIds.find(id=>!passed.has(id))||arcadeLearningIds.at(-1);
}
