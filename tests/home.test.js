import test from 'node:test';
import assert from 'node:assert/strict';
import {homeDestination} from '../src/home.js';
import {loadFirstWork} from '../src/first-work.js';
import {checkStart} from '../src/learning-paths.js';
test('first visits enter the novice route while real saved course work remains resumable',()=>{
 const first=loadFirstWork({getItem:()=>null});
 assert.deepEqual(homeDestination({lesson:0,completed:[],resumePhase:'guide'},{},first),{view:'note',resumed:false});
 assert.deepEqual(homeDestination({lesson:0,completed:[]},{},{...first,note:{...first.note,notes:[['take'],[]]}}),{view:'note',resumed:true});
 const noted={...first,note:{...first.note,done:[0,1,2]}};
 assert.equal(homeDestination({lesson:0,completed:[]},{},noted).view,'signs');
 assert.equal(homeDestination({lesson:0,completed:[]},{},{...noted,signs:{...first.signs,right:[0,1,2,3,4,5]}}).view,'start');
 const work={};checkStart(work,'run');assert.deepEqual(homeDestination({lesson:0,completed:[]},work,first),{view:'start',resumed:true});
 const state={lesson:2,completed:['signal'],lessonWork:{names:{phase:'independent',draft:'(4 + 10).log()'}}};
 assert.deepEqual(homeDestination(state,work,first),{view:'lesson',lessonId:'names',resumed:true});
 assert.equal(state.lessonWork.names.draft,'(4 + 10).log()');
});
