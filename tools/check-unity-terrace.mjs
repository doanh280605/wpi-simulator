import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {reviewScene} from './unity-wall-review-scene.mjs';
import {validateOpenVolumes} from '../src/building-pipeline/site-bounds.js';
const out='research/unity-terrace-movement-2026-12-08',m=await reviewScene(),T=m.THREE,S=m.unity.site.sourcePlan;
const base=m.levels.upper+.012,sr=S.southRetaining,guard=m.unity.site.group.children.filter(o=>o.name.includes('woven-infill')&&o.name.startsWith('SR01'));
assert(guard.length===2,'Both exposed terrace edges need the shared RL01 mesh');
for(const mesh of m.unity.site.group.children)for(const a of Object.values(mesh.geometry.attributes))assert(a.array.every(Number.isFinite));
for(const mesh of m.unity.site.group.children.filter(o=>o.name.includes('retaining-core')&&o.name.startsWith('SR01'))){mesh.geometry.computeBoundingBox();assert(mesh.geometry.boundingBox.max.y<=base+.12+.001,'Opaque parapet still above curb');}
for(const segment of m.unity.site.collisionSegments.filter(s=>s.id.startsWith('SR01')))assert(Math.abs(segment.top-(base+.12+1.02))<1e-5,'Guard collider height diverged');
const table=S.tables.find(p=>p.id==='ST01'),stop=S.compiledBounds.wallEnd[0],clearance=stop-table.uv[0]-table.size[0]/2-.03;
assert(clearance>=S.terraceFeedback.benchClearanceMinimumMetres);
const corners=[];for(let u=-42.5;u<=-37.5;u+=.25){const v=10.28+(u+42.6)/21.86;const local=new T.Vector3(u,base+.2,v+.025).applyMatrix4(m.unity.site.group.matrixWorld);const hits=new T.Raycaster(local,new T.Vector3(0,-1,0),0,.3).intersectObjects(m.unity.site.group.children);assert(hits.some(h=>['PV03-pavilion-return','PV04-pavilion-return'].includes(h.object.name)),'Corner paving hole '+u);corners.push(u);}
const o=m.unityPoint(0,0),a=m.unityPoint(1,0),ux=a[0]-o[0],uz=a[2]-o[2],n=ux*ux+uz*uz;
const local=p=>[((p.x-o[0])*ux+(p.z-o[2])*uz)/n,(-(p.x-o[0])*uz+(p.z-o[2])*ux)/n,p.y];
function* triangles(){for(const mesh of [...m.unity.site.group.children,m.soil]){const g=mesh.geometry,p=g.attributes.position,ix=g.index;for(let k=0;k<(ix?.count??p.count);k+=3)yield {feature:mesh.name,points:[0,1,2].map(j=>local(new T.Vector3().fromBufferAttribute(p,ix?ix.getX(k+j):k+j).applyMatrix4(mesh.matrixWorld)))};}}
const raw=S.wallStop.protectedOpenArea,negative=validateOpenVolumes({triangles:triangles(),volumes:[{...raw,minY:m.levels.upper+raw.minRelativeUpper,maxY:m.levels.upper+raw.maxRelativeUpper}],floorHeight:(u,v)=>{const [x,,z]=m.unityPoint(u,v);return m.native(x,z)+.15;}});assert(negative.pass,'Terrace fill reintroduced undercroft obstruction');
const cameras=[];for(const id of ['R38','R39']){const c=JSON.parse(await readFile('research/unity-wall-stop-handoff-2026-12-07/implementation-r06/'+id+'-camera.json'));for(const [x,y]of c.heldOutChecks.glassFloorPixels??[]){const [cx,cy]=c.principalPoint,ray=new T.Raycaster(new T.Vector3(...c.position),new T.Vector3((x-cx)/c.focalPixels,-(y-cy)/c.focalPixels,-1).normalize().applyQuaternion(new T.Quaternion().fromArray(c.quaternion)),.01,100),hit=ray.intersectObjects([...m.unity.group.children,...m.unity.site.group.children],false)[0];assert(hit?.object.material===m.unity.materials.glass);cameras.push({id,pixel:[x,y],glass:true});}}
const before=JSON.parse(await readFile(out+'/before-state.json')),changes=[];for(const [p,h]of Object.entries(before)){if(createHash('sha256').update(await readFile(p)).digest('hex')!==h)changes.push(p);}assert.deepEqual(changes.sort(),['data/unity/site-object-layout.json','src/building-pipeline/motion.js','src/harvard-student.js','src/unity-site-objects.js'].sort());
const result={pass:true,guardAssemblies:guard.map(m=>m.name),benchEndFenceClearanceMetres:clearance,cornerSupportSamples:corners.length,protectedUndercroft:negative,glassChecks:cameras,changes};await writeFile(out+'/validation.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
