import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {inside,createCollision} from '../src/physics.js';
const data=JSON.parse(await readFile('data/world.json','utf8'));
assert.equal(data.landmarks.length,21);assert(data.buildings.length>100);assert(data.paths.length>100);
assert.equal(new Set(data.landmarks.map(l=>l.id)).size,21);
const terrain=JSON.parse(await readFile('data/terrain.json','utf8'));assert.equal(terrain.values.length,terrain.width*terrain.height);assert(terrain.values.every(Number.isFinite));assert(terrain.source.startsWith('USGS'));
const collision=createCollision(data.buildings,[-500,-610,500,350]);
for(const l of data.landmarks){assert(l.points.every(p=>p.every(Number.isFinite)));const p=collision.safeSpot(l.x,l.z);assert(!collision.blocked(p.x,p.z));}
const rectangle={points:[[0,0],[10,0],[10,10],[0,10]],height:10,ground:0};const c=createCollision([rectangle],[-30,-30,30,30]);
const p={x:-3,z:5};c.move(p,20,0);assert(p.x<0,'Movement must not tunnel through a building');assert(c.blocked(5,5));assert(!c.blocked(5,5,0,12));assert(inside(4,4,rectangle.points));
const files=await readdir('src',{recursive:true});for(const f of files.filter(f=>f.endsWith('.js'))){const r=spawnSync(process.execPath,['--check','src/'+f],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);}
for(const f of ['historic.js','east.js','west.js']){const mod=await import('../src/landmarks/'+f);const decorate=Object.entries(mod).find(([k])=>k.startsWith('decorate'))[1];let calls=0;const ctx=new Proxy({},{get:()=> (...args)=>{assert(args.slice(0,6).every(x=>typeof x!=='number'||Number.isFinite(x)));calls++;}});decorate(ctx,data.landmarks.map(l=>({...l,ground:0})));assert(calls>20);}
console.log('PASS: 21 landmarks, valid USGS grid, collision/tunneling, safe spawn for every landmark, all module syntax and landmark geometry.');
