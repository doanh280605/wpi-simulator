import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {reviewScene} from './unity-wall-review-scene.mjs';
import {makeTreeForm,makeShrubForm,treeSize,addCanopy} from '../src/unity-canopy.js';
import * as T from '../vendor/three.module.js';
const out='research/unity-vegetation-2026-12-07',sha=b=>createHash('sha256').update(b).digest('hex');
const before=JSON.parse(await readFile(out+'/before-state.json')),P=JSON.parse(await readFile('data/unity/planting-layout.json')),old=JSON.parse(await readFile(out+'/before/data/unity/planting-layout.json'));
assert.deepEqual(P.localTrees.map(({appearance,...p})=>p),old.localTrees,'Existing tree roots/dimensions changed');
for(const f of ['data/world.json','data/terrain.json','src/landmarks/unity-layout.json','src/landmarks/unity-hall.js','src/unity-site-objects.js','src/unity-world.js','data/unity/site-object-layout.json','src/building-pipeline/motion.js','src/building-pipeline/collision.js','src/foliage.js'])assert.equal(sha(await readFile(f)),before.sha256[f],'Protected input changed '+f);
function finite(g){for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite));if(g.index)assert(Math.max(...g.index.array)<g.attributes.position.count);}
const full=makeTreeForm(T,'round',0,false,false,false,1),sparse=makeTreeForm(T,'round',0,false,false,false,.18);
finite(full.wood);finite(full.leaves);finite(sparse.wood);finite(sparse.leaves);assert.deepEqual(full.wood.attributes.position.array,sparse.wood.attributes.position.array,'Pruning changed branches');
assert(sparse.leaves.index.count<full.leaves.index.count*.3&&sparse.leaves.index.count>0,'Sparse retention did not remove whole sprays');
const forms=[];for(const habit of ['evergreen','deciduous'])for(let variant=0;variant<3;variant++){const f=makeShrubForm(T,{habit,variant});finite(f.wood);finite(f.leaves);assert(f.leaves.attributes.uv,'Atlas UV missing');forms.push({habit,variant,triangles:(f.wood.index.count+f.leaves.index.count)/3});}
const trees=P.localTrees.map((p,i)=>({...p,x:i*5,z:0,base:0})),group=new T.Group(),texture=()=>new T.Texture(),canopy=addCanopy(T,group,{trees:trees.map(p=>[p.x,p.z]),treeData:trees},texture);
for(const x of [0,85,160,350,0])canopy.update(x,3,0,false);
assert.equal(canopy.data.length,P.localTrees.length);for(const [i,t]of canopy.data.entries()){assert.equal(t.x,i*5);assert.equal(t.base,0);assert.equal(t.trunkRadius,treeSize(trees[i],i).trunkRadius);}
const m=await reviewScene();await m.unity.landscape.ready;
const rows=m.unity.landscape.shrubRecords;assert(rows.some(p=>p.habit==='evergreen')&&rows.some(p=>p.habit==='deciduous'));for(const p of rows)assert(p.position.every(Number.isFinite)&&p.height>0&&p.radius>0);
for(const mesh of m.unity.landscape.group.children){finite(mesh.geometry);if(mesh.name.startsWith('Photo shrubs')){assert.equal(mesh.material.alphaTest,mesh.userData.role==='leaf sprays'?.36:0);assert(mesh.userData.noPlayerCollision);}}
// Re-check photographed lower glazing against actual architecture/site meshes.
const paneChecks=[];for(const id of ['R38','R39']){const c=JSON.parse(await readFile('research/unity-wall-stop-handoff-2026-12-07/implementation-r06/'+id+'-camera.json'));for(const pixel of c.heldOutChecks.glassFloorPixels??[]){const [cx,cy]=c.principalPoint,[x,y]=pixel,ray=new m.THREE.Raycaster(new m.THREE.Vector3(...c.position),new m.THREE.Vector3((x-cx)/c.focalPixels,-(y-cy)/c.focalPixels,-1).normalize().applyQuaternion(new m.THREE.Quaternion().fromArray(c.quaternion)),.01,100);const hit=ray.intersectObjects([...m.unity.group.children,...m.unity.site.group.children],false)[0];assert(hit?.object.material===m.unity.materials.glass);paneChecks.push({source:id,pixel,pass:true});}}
// Compare runtime inputs; raw acquisition files and local Python environments are not runtime inputs.
const changed=[];for(const [p,h]of Object.entries(before.sha256)){if(!(p.startsWith('src/')||p.startsWith('assets/')||(p.startsWith('data/unity/')||['data/world.json','data/terrain.json','data/core-surface-overrides.json','data/facade-photo-sources.json','data/connection-height-controls.json','data/building-contract.schema.json','data/campus-lamps.json'].includes(p))||p==='package.json'||p==='tools/build-unity-world.mjs'))continue;if(sha(await readFile(p))!==h)changed.push(p);}
assert(changed.every(p=>['src/unity-canopy.js','src/unity-landscape.js','src/world.js','data/unity/planting-layout.json','tools/build-unity-world.mjs'].includes(p)),'Unrelated edits '+changed);
const result={pass:true,baselineTrees:251,localTrees:P.localTrees.length,rootAndDimensionChanges:0,fullTreeLeafTriangles:full.leaves.index.count/3,sparseTreeLeafTriangles:sparse.leaves.index.count/3,shrubForms:forms,landscape:m.unity.landscape.group.userData.plantingStats,sourceMasses:P.specimens,paneChecks,changed,upstream:{commit:'81f8db01f4eb1f39ddeecdf0e5ee0c2ffb70c6d1',file:'src/canopy.js',symbols:['tube','crownSpray','leafTuft','canopyMaterials','addCanopy::update'],sha256:sha(await readFile(out+'/upstream-canopy.js'))},scope:'Deterministic geometry/material/LOD/root preservation; source-camera browser likeness and cost are separate'};
await writeFile(out+'/validation.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
