import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {inside,createCollision} from '../src/physics.js';
import {campusTime} from '../src/campus-time.js';
import {CampusRoom} from '../src/network.js';
const data=JSON.parse(await readFile('data/world.json','utf8'));
const roomState={id:'level-check',x:4,z:62,rotation:0};assert(CampusRoom.prototype.valid(roomState));assert(CampusRoom.prototype.valid({...roomState,y:2}));assert(!CampusRoom.prototype.valid({...roomState,y:Infinity}));assert(!CampusRoom.prototype.valid({...roomState,y:200}));
assert.equal(data.landmarks.length,21);assert(data.buildings.length>100);assert(data.paths.length>100);
assert.equal(new Set(data.landmarks.map(l=>l.id)).size,21);
const terrain=JSON.parse(await readFile('data/terrain.json','utf8'));assert.equal(terrain.values.length,terrain.width*terrain.height);assert(terrain.values.every(Number.isFinite));assert(terrain.source.startsWith('USGS'));
const collision=createCollision(data.buildings,[-500,-610,500,350]);
for(const l of data.landmarks){assert(l.points.every(p=>p.every(Number.isFinite)));const p=collision.safeSpot(l.x,l.z);assert(!collision.blocked(p.x,p.z));}
const rectangle={points:[[0,0],[10,0],[10,10],[0,10]],height:10,ground:0};const c=createCollision([rectangle],[-30,-30,30,30]);
const p={x:-3,z:5};c.move(p,20,0);assert(p.x<0,'Movement must not tunnel through a building');assert(c.blocked(5,5));assert(!c.blocked(5,5,0,12));assert(inside(4,4,rectangle.points));
assert(c.cameraFraction({x:-3,y:2,z:5},{x:3,y:2,z:5})<.5,'Camera boom must stop before masonry');
assert.equal(c.cameraFraction({x:-3,y:13,z:5},{x:3,y:13,z:5}),1,'Camera may pass over a roof');
assert.equal(campusTime(new Date('2026-07-01T16:00:00Z')).label,'12:00 PM');
assert.equal(campusTime(new Date('2026-01-01T17:00:00Z')).label,'12:00 PM');
assert(campusTime(new Date('2026-07-01T16:00:00Z')).altitude>.5);
assert(campusTime(new Date('2026-07-01T04:00:00Z')).altitude<0);
for(const b of data.buildings){
  if(b.roofMesh){assert(b.measuredRoofSurface);assert.equal(b.roofMesh.length%9,0);assert(b.roofMesh.every(Number.isFinite));
    for(let i=0;i<b.roofMesh.length;i+=9){const v=b.roofMesh;const up=(v[i+5]-v[i+2])*(v[i+6]-v[i])-(v[i+3]-v[i])*(v[i+8]-v[i+2]);assert(up>=-1e-6,'Measured roofs must face upward');}
  }
}
assert.equal(data.buildings.find(b=>b.id==='977042892').minHeight,10);
assert.equal(data.buildings.find(b=>b.id==='87658299').height,10);
const files=await readdir('src',{recursive:true});for(const f of files.filter(f=>f.endsWith('.js'))){const r=spawnSync(process.execPath,['--check','src/'+f],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);}
for(const f of ['historic.js','east.js','west.js']){const mod=await import('../src/landmarks/'+f);const decorate=Object.entries(mod).find(([k])=>k.startsWith('decorate'))[1];let calls=0;const ctx=new Proxy({},{get:()=> (...args)=>{assert(args.slice(0,6).every(x=>typeof x!=='number'||Number.isFinite(x)));calls++;}});decorate(ctx,data.landmarks.map(l=>({...l,ground:0})));assert(calls>20);}
const reviewViews=[];
for(const file of ['historic','east','west','innovation-studio','unity-hall','gordon-library']){const mod=await import('../src/landmarks/'+file+'.js');for(const [key,value] of Object.entries(mod))if(key.endsWith('Review'))reviewViews.push(...(value.views?[value.views[0]]:Object.values(value)));}
assert.equal(reviewViews.length,21);for(const view of reviewViews)assert(!data.buildings.some(b=>inside(view.position[0],view.position[2],b.points)),view.name+' camera is inside a building');
console.log('PASS: 21 landmarks and outside review cameras, measured roof winding/finite geometry, USGS terrain, stacked Studio/Messenger, walking/camera collision, Worcester clock/DST/solar position, all module syntax.');
