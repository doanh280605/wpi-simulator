import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three.module.js';
import {createCampusCollision,EYE_HEIGHT} from '../src/building-pipeline/collision.js';
import {createCampusCollision as upstreamCollision} from '../labs/upstream/harvard-simulator/src/collision.js';
import {createFootMotion,MOTION} from '../src/building-pipeline/motion.js';
const bounds={meta:{bounds:[-100,-100,100,100]}},material=new T.MeshBasicMaterial(),reports=[];
function fixture(build=()=>{},floor=true){
  const scene=new T.Scene(),group=new T.Group();group.name='Campus architecture';scene.add(group);
  function box(x,y,z,w,h,d){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);group.add(mesh);return mesh;}
  if(floor)box(0,-.25,0,190,.5,190);build(box,group);
  const collision=createCampusCollision(T,scene,bounds),motion=createFootMotion(T,collision),pos={x:-2,y:.002,z:0};motion.reset(pos,true);
  return {scene,group,box,collision,motion,pos};
}
// Common-fixture parity: same transforms, thin wall, ceiling and instanced box;
// compare the complete sweep state to the actual pinned implementation.
const parity=fixture((box,g)=>{box(0,1,0,.08,2,4);box(-2,2.3,0,4,.1,4);const i=new T.InstancedMesh(new T.BoxGeometry(.3,1,1),material,1);i.setMatrixAt(0,new T.Matrix4().makeTranslation(3,.5,0));g.add(i);});
const original=upstreamCollision(T,parity.scene,bounds,()=>-Infinity),adapted=parity.collision;
assert.equal(original.triangleCount,adapted.triangleCount);
for(const [p,d] of [[[-2,EYE_HEIGHT+.002,0],[4,0,0]],[[-2,EYE_HEIGHT+.002,0],[0,2,0]],[[2,EYE_HEIGHT+.002,0],[2,0,0]],[[.5,4,0],[0,-8,0]]]){
  const a=new T.Vector3(...p),b=a.clone(),delta=new T.Vector3(...d),va=delta.clone(),vb=delta.clone();
  const ah={...adapted.move(a,delta,va)},bh={...original.move(b,delta,vb)};
  assert(a.distanceTo(b)<1e-10);assert(va.distanceTo(vb)<1e-10);assert.deepEqual(ah,bh);
}reports.push({name:'pinned SAT/slide/ceiling/instance parity',pass:true,triangles:adapted.triangleCount});
for(const fps of [15,60,144]){
  const f=fixture(),dt=1/fps,initial=f.pos.y;let peak=initial,airborne=0,landed=false;
  for(let i=0;i<fps*2;i++){const s=f.motion.update(f.pos,dt,{jump:true});peak=Math.max(peak,f.pos.y);if(s.airborne)airborne+=dt;else if(i>0)landed=true;}
  assert(landed);assert(Math.abs(peak-initial-MOTION.jumpImpulse**2/(2*MOTION.gravity))<.012,'jump height '+fps);
  assert(Math.abs(airborne-2*MOTION.jumpImpulse/MOTION.gravity)<dt+.02,'airtime '+fps);
  assert(Math.abs(f.pos.y-.002)<.004,'held Space repeated jump');
  f.motion.update(f.pos,dt,{jump:false});f.motion.update(f.pos,dt,{jump:true});assert(f.motion.state.airborne,'release/press must jump');
  const before=f.motion.velocity.y;f.motion.update(f.pos,dt,{jump:false});f.motion.update(f.pos,dt,{jump:true});assert(f.motion.velocity.y<before,'no double jump');
  reports.push({name:'trajectory/hold/release/no double jump',fps,height:peak-initial,airborneSeconds:airborne});
  for(const [forward,side] of [[1,0],[-1,0],[1,1],[-1,-1]]){
    const q=fixture();for(let i=0;i<fps;i++)q.motion.update(q.pos,dt,{forward,side,sprint:true});q.motion.update(q.pos,dt,{forward,side,sprint:true,jump:true});
    assert(q.motion.state.airborne);assert(Math.hypot(q.motion.velocity.x,q.motion.velocity.z)<=MOTION.airSpeed+1e-9);
    const x=q.pos.x,z=q.pos.z,vx=q.motion.velocity.x;
    for(let i=0;i<Math.ceil(fps*.15);i++)q.motion.update(q.pos,dt,{side:1,sprint:true});
    assert(q.pos.x>x||q.motion.velocity.x>vx+.01,'A/D steering must change lateral velocity while retaining momentum');assert(Math.hypot(q.motion.velocity.x,q.motion.velocity.z)<=MOTION.airSpeed+1e-9);
    assert(Number.isFinite(q.pos.y+z));
  }
  const ceiling=fixture(box=>box(-2,2.1,0,4,.15,4));ceiling.motion.update(ceiling.pos,dt,{jump:true});let hit=false;
  for(let i=0;i<fps;i++){ceiling.motion.update(ceiling.pos,dt,{});hit||=ceiling.motion.state.ceiling;assert(ceiling.pos.y+1.94<=2.027,'head penetrated ceiling');}assert(hit||ceiling.pos.y<.01);
  const wall=fixture(box=>box(0,1.5,0,.04,3,8));
  for(let i=0;i<fps;i++)wall.motion.update(wall.pos,dt,{side:1,sprint:true,jump:i===Math.floor(fps*.2)});
  assert(wall.pos.x<-.30,'thin wall tunneling');
  const deck=fixture(box=>box(0,3,0,8,.2,8));deck.motion.reset(deck.pos,false);deck.pos.y=.6;
  for(let i=0;i<fps;i++)deck.motion.update(deck.pos,dt,{});assert(deck.pos.y<.01,'underpass snapped to overhead deck');
  deck.pos.y=5;deck.motion.reset(deck.pos,false);for(let i=0;i<fps*2;i++)deck.motion.update(deck.pos,dt,{});assert(Math.abs(deck.pos.y-3.102)<.005,'did not land on descending deck crossing');
  const ledge=fixture(box=>box(-2,.75,0,2,1.5,4));ledge.pos.y=1.502;ledge.motion.reset(ledge.pos,true);let fall=false;
  for(let i=0;i<fps;i++){ledge.motion.update(ledge.pos,dt,{side:1,sprint:true});fall||=ledge.motion.state.verticalVelocity<-.1;}assert(fall,'walking off ledge must fall');assert(ledge.pos.y<.01);
  const step=fixture(box=>{for(let i=0;i<4;i++)box(i*.65,.2*(i+1),0,.65,.4*(i+1),4);box(5,.8,0,7,1.6,4);});
  for(let i=0;i<fps*1.5&&step.pos.x<5;i++)step.motion.update(step.pos,dt,{side:1,sprint:true});assert(step.pos.x>3&&step.pos.y>1.59,'steps failed '+JSON.stringify({pos:step.pos,state:step.motion.state,velocity:step.motion.velocity.toArray(),fps}));
  const slope=fixture((box,g)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,-3,-1,0,3,3,2,3,-1,0,-3,3,2,3,3,2,-3],3));g.add(new T.Mesh(geo,material));box(20,.75,0,34,1.5,6);});
  for(let i=0;i<fps;i++)slope.motion.update(slope.pos,dt,{side:1,sprint:true,jump:i===Math.floor(fps*.3)});assert(slope.pos.y>.3,'slope landing');
  slope.motion.reset(slope.pos,false);assert.equal(slope.motion.velocity.length(),0,'teleport must clear velocity');
  reports.push({name:'steering/ceiling/wall/underpass/deck/ledge/steps/slope/reset',fps,pass:true});
}
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
for(const n of ['yard-survey-walls.js','facade-clipping.js'])assert.equal(hash('vendor/harvard/'+n),hash('labs/upstream/harvard-simulator/src/'+n));
const result={pass:true,tuning:MOTION,expected:{height:MOTION.jumpImpulse**2/(2*MOTION.gravity),airtime:2*MOTION.jumpImpulse/MOTION.gravity},reports,scope:'Deterministic physics/common-fixture parity; campus/browser acceptance separate'};
writeFileSync((process.env.UNITY_REVIEW_OUT??'research/unity-terrace-movement-2026-12-08')+'/jumping-fixtures.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
