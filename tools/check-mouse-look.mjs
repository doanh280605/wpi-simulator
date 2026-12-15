import assert from 'node:assert/strict';
import {createMouseLook} from '../src/mouse-look.js';

const canvas=new EventTarget(),doc=new EventTarget(),win=new EventTarget(),dialog=new EventTarget();
dialog.open=false;
let playing=false,pauses=0,resumes=0,cleared=0,time=1000,requests=0,reject=false;
const moves=[];
function emit(target,type,props={}){
  const event=new Event(type,{cancelable:true});
  Object.defineProperties(event,Object.fromEntries(Object.entries({timeStamp:time,...props}).map(([k,value])=>[k,{value}])));
  return target.dispatchEvent(event);
}
function change(element){doc.pointerLockElement=element;emit(doc,'pointerlockchange');}
doc.exitPointerLock=()=>change(null);
canvas.requestPointerLock=()=>{requests++;return reject?Promise.reject(new Error('lock denied')):undefined;};
const look=createMouseLook(canvas,{playing:()=>playing,dialog,onMove:(...p)=>moves.push(p),onState(){},
  onPause(){dialog.open=true;pauses++;look.release();},
  onResume(){dialog.open=false;resumes++;look.capture();},
  clearInput(){cleared++;}},doc,win);
const escape=(type='keydown',repeat=false)=>emit(win,type,{code:'Escape',repeat});
const motion=(movementX,movementY,clientX=8000)=>emit(win,'mousemove',{movementX,movementY,clientX});
playing=true;
look.capture();change(canvas);assert.equal(look.mode(),'captured');
motion(280,150);motion(9,-2);assert.deepEqual(moves,[[9,-2]]);
escape();assert.equal(pauses,1);assert.equal(look.mode(),'paused-menu');
escape('keydown',true);assert.equal(emit(dialog,'cancel'),false);assert(dialog.open);motion(11,13);assert.equal(moves.length,1);
escape('keyup');
reject=true;escape();await Promise.resolve();
assert.equal(resumes,1);assert.equal(look.mode(),'awaiting-capture');
motion(10,20);assert.equal(moves.length,1);
reject=false;emit(canvas,'click');change(canvas);assert.equal(look.mode(),'captured');
escape('keyup');time+=900;change(null);escape();escape('keyup');
assert.equal(pauses,2);assert.equal(resumes,1);assert.equal(look.mode(),'paused-menu');
time+=200;escape();escape('keyup');change(canvas);assert.equal(resumes,2);
motion(130,130);motion(450,0);motion(2,3);assert.deepEqual(moves,[[9,-2],[2,3]]);
emit(win,'blur');assert.equal(look.mode(),'paused-menu');assert.equal(pauses,3);assert(cleared>=3);
emit(win,'focus');motion(14,8);assert.equal(moves.length,2);
escape();escape('keyup');emit(doc,'pointerlockerror');assert.equal(look.mode(),'awaiting-capture');
emit(canvas,'click');change(canvas);assert.equal(look.mode(),'captured');
change(null);time+=350;escape();assert.equal(look.mode(),'awaiting-capture');
assert.equal(resumes,4);
assert.equal(requests,7);
console.log('Pointer capture, both Escape orders, denial, blur and mouse deltas passed.');
