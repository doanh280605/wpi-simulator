import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {reviewScene} from './unity-wall-review-scene.mjs';
import {validateOpenVolumes,triangleInOpenVolume} from '../src/building-pipeline/site-bounds.js';
const out='research/unity-wall-stop-handoff-2026-12-07/implementation-r06',m=await reviewScene();
const {THREE:T,unity,levels}=m,S=unity.site.sourcePlan,L=m.unityLayout;
const o=m.unityPoint(0,0),a=m.unityPoint(1,0),ux=a[0]-o[0],uz=a[2]-o[2],n=ux*ux+uz*uz;
const local=p=>[((p.x-o[0])*ux+(p.z-o[2])*uz)/n,(-(p.x-o[0])*uz+(p.z-o[2])*ux)/n,p.y];
const rawVolume=S.wallStop.protectedOpenArea,volume={...rawVolume,minY:levels.upper+rawVolume.minRelativeUpper,maxY:levels.upper+rawVolume.maxRelativeUpper};
function* triangles(meshes){for(const mesh of meshes){const g=mesh.geometry;if(!g)continue;const p=g.attributes.position,ix=g.index;for(let k=0;k<(ix?.count??p.count);k+=3){const points=[0,1,2].map(j=>local(new T.Vector3().fromBufferAttribute(p,ix?ix.getX(k+j):k+j).applyMatrix4(mesh.matrixWorld)));yield {feature:mesh.userData.feature??mesh.name,points};}}}
let triangleCount=0;function* countedTriangles(){for(const t of triangles([...unity.site.group.children,m.soil,...unity.group.children])){triangleCount++;yield t;}}
const floorHeight=(u,v)=>{const [x,,z]=m.unityPoint(u,v);return m.native(x,z)+.15;};
const negativeSpace=validateOpenVolumes({triangles:countedTriangles(),volumes:[volume],floorHeight});
// Both mutation fixtures must fail: a broad face with all vertices outside
// the prism, and an otherwise invisible collider above the planted slope.
const mutations=[{feature:'injected-screen',points:[[-50,16,0],[-10,16,0],[-10,16,-15]]},{feature:'injected-invisible-collider',points:[[-35,9,0],[-25,9,0],[-25,9,-6]]}];
assert(mutations.every(t=>!validateOpenVolumes({triangles:[t],volumes:[volume],floorHeight}).pass),'Negative-space checker missed injected obstruction');
assert.equal(triangleInOpenVolume([[0,0,0],[1,0,0],[0,1,0]],{plan:[[2,2],[3,2],[3,3],[2,3]],minY:-1,maxY:1}).length,0);

const cameraChecks=[];
for(const id of ['R38','R39']){
 const c=JSON.parse(await readFile(`${out}/${id}-camera.json`)),[W,H]=c.sourceSize,[cx,cy]=c.principalPoint;
 const q=new T.Quaternion().fromArray(c.quaternion),origin=new T.Vector3(...c.position),meshes=[...unity.site.group.children,...unity.group.children,m.soil,...m.surfaces.group.children];
 for(const mesh of meshes){if(mesh.material)mesh.material.side=T.DoubleSide;}
 const samples=[...(c.heldOutChecks.openAirPixels??[]).map(pixel=>({pixel,role:'open-air'})),...(c.heldOutChecks.supportPixels??[]).map(pixel=>({pixel,role:'source-slope/wall'})),...(c.heldOutChecks.glassFloorPixels??[]).map((pixel,i)=>({pixel,role:`glass-floor-${2-i}`}))];
 for(const sample of samples){
  const [x,y]=sample.pixel,direction=new T.Vector3((x-cx)/c.focalPixels,-(y-cy)/c.focalPixels,-1).normalize().applyQuaternion(q),ray=new T.Raycaster(origin,direction,.01,100);
  const hits=ray.intersectObjects(meshes,false).slice(0,5).map(h=>({feature:h.object.name,material:h.object.material.name,glass:h.object.material===unity.materials.glass,point:h.point.toArray(),distance:h.distance}));
  if(sample.role.startsWith('glass-floor'))assert(hits[0]?.glass,'Opaque foreground hit from '+id+' '+sample.role);
  else if(sample.role==='open-air')assert(!hits[0],'Opaque hit in photographed air from '+id);
  else assert(['Terrain','T01-source-underbridge-return'].includes(hits[0]?.feature),'Source-supported slope/wall sample lost support from '+id);
  cameraChecks.push({source:id,...sample,hits});
 }
}
// Compare the identical source cameras against frozen shipped inputs.
const baseline=await reviewScene({before:true}),baselineCameraChecks=[];
for(const check of cameraChecks){
 const c=JSON.parse(await readFile(`${out}/${check.source}-camera.json`)),[cx,cy]=c.principalPoint,[x,y]=check.pixel;
 const B=baseline.THREE,origin=new B.Vector3(...c.position),direction=new B.Vector3((x-cx)/c.focalPixels,-(y-cy)/c.focalPixels,-1).normalize().applyQuaternion(new B.Quaternion().fromArray(c.quaternion));
 const meshes=[...baseline.unity.site.group.children,...baseline.unity.group.children,baseline.soil];for(const mesh of meshes)mesh.material.side=B.DoubleSide;
 const hits=new B.Raycaster(origin,direction,.01,100).intersectObjects(meshes,false).slice(0,2).map(h=>({feature:h.object.name,point:h.point.toArray(),distance:h.distance}));
 baselineCameraChecks.push({source:check.source,pixel:check.pixel,role:check.role,hits});
}
assert(baselineCameraChecks.some(c=>c.hits[0]?.feature==='SR01-retaining-core'),'Baseline did not reproduce rejected screen');
const bound=unity.site.sourcePlan.compiledBounds;
const wallMeshes=unity.site.group.children.filter(o=>/^SR01/.test(o.name));
const wallPoints=[...triangles(wallMeshes)].flatMap(t=>t.points);
assert(Math.max(...wallPoints.map(p=>p[0]))<=S.wallStop.uphillMaxU+.012,'Wall/cap exceeds shared stop');
const b=m.data.buildings.find(b=>b.id==='988097287');
assert(!b.collisionVolumes.some(v=>v.id==='T01-return'),'Obsolete independent collider survived');
function* proxyTriangles(){for(const p of b.collisionVolumes){const bottom=b.ground+p.minHeight,top=b.ground+p.maxHeight,ring=p.points.map(([x,z])=>local(new T.Vector3(x,0,z)));
 for(let i=0;i<ring.length;i++){const a=ring[i],c=ring[(i+1)%ring.length];yield {feature:p.id??'building-proxy',points:[[a[0],a[1],bottom],[c[0],c[1],bottom],[c[0],c[1],top]]};yield {feature:p.id??'building-proxy',points:[[a[0],a[1],bottom],[c[0],c[1],top],[a[0],a[1],top]]};}
 for(let i=1;i+1<ring.length;i++)for(const y of [bottom,top])yield {feature:p.id??'building-proxy',points:[ring[0],ring[i],ring[i+1]].map(p=>[p[0],p[1],y])};
}}
const proxyCheck=validateOpenVolumes({triangles:proxyTriangles(),volumes:[volume],floorHeight});assert(proxyCheck.pass,'Invisible proxy crosses protected opening');
for(const s of unity.site.collisionSegments.filter(s=>s.id.startsWith('SR01')))assert(Math.max(s.a[0],s.b[0])+s.width/2<=S.wallStop.uphillMaxU+.001);
assert(unity.site.group.getObjectByName('T01-source-underbridge-return'),'Required concrete wall missing');
assert(unity.site.group.getObjectByName('SR01-retaining-core'),'Required separate road wall missing');
assert.equal(S.tables.length,4);assert(unity.site.validation.allFeetOnPaving,'Furniture lost support');
// Independent ground samples beyond the end must lose PV04 backing.
const fillSamples=[];for(let u=-36.4;u<-22;u+=1)for(let v=12.5;v<18;v+=1){const [x,,z]=m.unityPoint(u,v);fillSamples.push({u,v,native:m.native(x,z),finished:unity.height(x,z)});}
assert(fillSamples.every(p=>p.finished<=p.native+.03),'Rejected earth backing remains');
assert.deepEqual([...new Set(L.westReturn.north.map(o=>o.y[0]))].sort((a,b)=>b-a).map(y=>L.westReturn.north.filter(o=>o.y[0]===y).length),[4,3,4]);
assert.equal(L.belowBridge.floors,2);assert.equal(L.belowBridge.floorDivisionFraction,.5);
// Check actual aperture rays through both floors as well as camera visibility.
const glassRays=[];for(const fraction of [.25,.75])for(const v of [-2,4,8]){
 const g=L.belowBridge,y=levels.lower+g.bottomAboveLower+(levels.upper+g.topRelativeUpper-levels.lower-g.bottomAboveLower)*fraction;
 const origin=new T.Vector3(...m.unityPoint(-24,v,y)),target=new T.Vector3(...m.unityPoint(-20.74,v,y)),ray=new T.Raycaster(origin,target.clone().sub(origin).normalize(),.01,4);
 const hits=ray.intersectObjects([...unity.site.group.children,...unity.group.children],false);assert(hits[0]?.object.material===unity.materials.glass,'Foreground hit at lower glass');glassRays.push({fraction,v,first:hits[0].object.name});
}
const movement=[];
for(const fps of [15,60])for(const direction of [1,-1]){
 const motion=m.createFootMotion(T,m.collision),p={x:118,z:direction===1?18:37,y:m.height(118,direction===1?18:37)};motion.reset(p,false);const samples=[];
 for(let i=0;i<fps*15&&Math.abs(p.z-(direction===1?37:18))>.1;i++){const dz=(direction===1?37:18)-p.z;motion.update(p,1/fps,{forward:1,yaw:dz>0?Math.PI:0});if(i%fps===0)samples.push({...p,grounded:motion.state.grounded});}
 assert(Math.abs(p.z-(direction===1?37:18))<.2,'Underpass route blocked');assert(samples.every(p=>p.y<levels.upper-1),'Underpass snapped to bridge');movement.push({route:'underpass',fps,direction,end:{...p},samples});
}
for(const id of ['1019764625','1020328368'])for(const direction of [1,-1]){
 const original=m.data.paths.find(p=>p.id===id).points.map(p=>[...p]),a=original[0],b=original[1],len=Math.hypot(b[0]-a[0],b[1]-a[1]);original[0]=a.map((v,i)=>v+(b[i]-v)*.8/len);
 const points=direction===1?original:original.toReversed(),motion=m.createFootMotion(T,m.collision),p={x:points[0][0],z:points[0][1],y:m.height(...points[0])},samples=[];motion.reset(p,false);
 for(const target of points.slice(1)){for(let i=0;i<60*50&&Math.hypot(target[0]-p.x,target[1]-p.z)>.12;i++){const dx=target[0]-p.x,dz=target[1]-p.z;motion.update(p,1/60,{forward:1,yaw:Math.atan2(-dx,-dz)});if(i%60===0)samples.push({...p,grounded:motion.state.grounded});}assert(Math.hypot(target[0]-p.x,target[1]-p.z)<.2,'Approach blocked '+id+' '+direction);}
 movement.push({route:id,fps:60,direction,end:{...p},samples});
}
const before=JSON.parse(await readFile(out+'/before-state.json')),changed=[];
for(const [file,hash]of Object.entries(before.sha256)){const now=createHash('sha256').update(await readFile(file)).digest('hex');if(now!==hash)changed.push(file);}
assert(changed.every(f=>['src/unity-world.js','src/unity-site-objects.js','src/unity-landscape.js','src/building-pipeline/contract.js','data/unity/site-object-layout.json','tools/build-unity-world.mjs'].includes(f)),'Unrelated input changed '+changed);
const result={pass:negativeSpace.pass&&proxyCheck.pass,review:6,bound,negativeSpace:{...negativeSpace,triangles:triangleCount,proxyCheck,mutationFixturesRejected:2},baselineCameraChecks,cameraChecks,glassRays,fillSamples,movement,changed,limits:['Texture I/O stubbed for headless geometry checks','Photographic endpoint and metric bounds remain estimates','Source visibility checks exclude vegetation; soil, paving and structural supports are included']};
await writeFile(out+'/validation.json',JSON.stringify(result,null,2)+'\n');
await writeFile(out+'/compiled-site.json',JSON.stringify(S,null,2)+'\n');
console.log(JSON.stringify({pass:result.pass,negativeSpace:result.negativeSpace,cameraChecks:cameraChecks.map(c=>({source:c.source,pixel:c.pixel,role:c.role,hits:c.hits.map(h=>({feature:h.feature,glass:h.glass}))})),bound,movement:movement.map(r=>({fps:r.fps,direction:r.direction,end:r.end})),changed}));
assert(negativeSpace.pass,'Unsupported triangles cross protected air volume');
