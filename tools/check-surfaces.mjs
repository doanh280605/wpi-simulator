import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import path from 'node:path';
const bundle=await build({entryPoints:['src/ground-surfaces.js'],bundle:true,platform:'node',format:'esm',write:false,alias:{three:path.resolve('vendor/three.module.js')}});
const {surfaceTriangles}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const signedArea=r=>r.reduce((a,p,i)=>{const q=r[(i+1)%r.length];return a+(p[0]*q[1]-p[1]*q[0])/2;},0);
const area=s=>Math.abs(signedArea(s.ring))-s.holes.reduce((a,r)=>a+Math.abs(signedArea(r)),0);
const fixture={ring:[[0,0],[10,0],[10,10],[0,10]],holes:[[[3,3],[7,3],[7,7],[3,7]]]};
const sum=triangles=>triangles.reduce((a,t)=>a+Math.abs(signedArea(t)),0);
assert(Math.abs(sum(surfaceTriangles(fixture,1))-84)<1e-6,'Tessellation must preserve holes and area');
const world=JSON.parse(await readFile('data/world.json','utf8')),edits=JSON.parse(await readFile('data/core-surface-overrides.json','utf8'));
assert.equal(world.groundSource.stats.indoorWaysExcluded,39);assert.equal(world.groundSource.stats.closedAreasRecovered,4);
assert.equal(world.paths.find(p=>p.id==='996757366').outdoor,true,'An outdoor level tag must not discard the route');
assert.equal(world.paths.find(p=>p.id==='997304051').outdoor,false,'Indoor corridors stay excluded');
assert(world.groundSurfaces.some(s=>s.support?.id==='153999662'),'Earle Bridge needs separate deck support');
assert.equal(world.campusBoundary.relation.id,'12130031');
assert(world.campusBoundary.polygons.length>0);
assert.equal(edits.pathOverrides['9601815'].width,7.2);assert.equal(edits.pathOverrides['1218105650'].material,'pavers');
assert.equal(world.groundMarkings.length,1);assert.deepEqual(world.groundMarkings[0].points[0],world.groundMarkings[0].points.at(-1));
let triangles=0,totalArea=0;
for(const s of world.groundSurfaces){
 const ts=surfaceTriangles(s,(x,z)=>x> -230&&x<240&&z> -260&&z<170?4:12),expected=area(s);assert(expected>0);assert(Math.abs(sum(ts)-expected)<Math.max(.01,expected*.00001),'Paving hole/area lost');
 for(const t of ts){assert(t.flat().every(Number.isFinite));assert(signedArea(t)<=1e-8,'Paving triangles must face upward');}
 triangles+=ts.length;totalArea+=expected;
}
assert(triangles<400000,'Paving tessellation budget exceeded');
console.log('PASS: '+world.groundSurfaces.length+' outdoor polygons, holes/winding/finite geometry, '+Math.round(totalArea)+' m², '+triangles+' triangles with runtime LOD, corridor filtering and sourced revisions.');
