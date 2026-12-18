import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {reviewScene} from './unity-wall-review-scene.mjs';
import {validateOpenVolumes} from '../src/building-pipeline/site-bounds.js';

const m=await reviewScene(),T=m.THREE,up=m.levels.upper;
const down=new T.Vector3(0,-1,0);
const ray=(x,z,roots,y=8,distance=16)=>new T.Raycaster(new T.Vector3(x,y,z),down,0,distance).intersectObjects(roots,true)[0];
const scene=m.scene,grade=m.unity.height;
const soilSamples=[];
for(const [u,v] of [[-42,-24],[-42,-26],[-43,-29],[-46.5,-25],[-48.2,-25],[-45,-31],[-45,-32]]){
  const [x,,z]=m.unityPoint(u,v);
  const hit=ray(x,z,[m.soil]);
  assert(hit&&Math.abs(hit.point.y-grade.soilHeight(x,z))<.12,'Emitted soil differs from finished grade '+[u,v]);
  assert(Math.abs(grade(x,z)-grade.soilHeight(x,z))<=.051,'Soil and support use different fill blends');
  if(v>=-29)assert(hit.point.y>.2,'Depression remained '+[u,v,hit.point.y]);
  const collision=m.collision.raycast(new T.Vector3(x,hit.point.y+.025,z),down,.06);
  assert(collision&&Math.abs(collision.point.y-hit.point.y)<.03,'Soil collision disagrees');
  soilSamples.push([u,v,+hit.point.y.toFixed(3)]);
}

const gordon=m.data.buildings.find(b=>b.id==='87658319'),artGroup=new T.Group();
const architecture=new T.Group();
const ctx={add(geometry,material){architecture.add(new T.Mesh(geometry,material));}};
const g=m.buildGordonLibrary(ctx,gordon,m.data,grade,artGroup);
scene.add(architecture,artGroup);
assert.equal(gordon.gordonSouth.fins,16);
assert.equal(gordon.gordonSouth.bays,15);
const foliage=m.createFoliage(scene,m.data,grade,{blocked:()=>false},m.unity.localTrees);
await foliage.ready;
foliage.update(0,{x:113,y:g.entry,z:-41});
scene.updateMatrixWorld(true);
const collision=m.createCampusCollision(T,scene,{meta:{bounds:m.EXTENT}},()=>-Infinity,{roots:[architecture,m.unity.group,m.unity.site.group,m.soil,m.surfaces.group,scene.getObjectByName('Mapped outdoor steps')]});

function walkBoth(a,b){
  for(const [start,end] of [[a,b],[b,a]]){
    const dx=end[0]-start[0],dz=end[2]-start[2],dist=Math.hypot(dx,dz);
    const support=collision.raycast(new T.Vector3(start[0],start[1]+.3,start[2]),down,1.2);
    assert(support,'Missing support at start '+start);
    const p={x:start[0],y:support.point.y+.002,z:start[2]},motion=m.createFootMotion(T,collision);
    motion.reset(p,true);
    let low=p.y;
    for(let j=0;j<Math.round(dist/1.9*60);j++){
      motion.update(p,1/60,{side:dx/dist,forward:-dz/dist});
      low=Math.min(low,p.y);
    }
    assert(Math.hypot(end[0]-p.x,end[2]-p.z)<.45,'Blocked connection '+JSON.stringify({start,end,p,low}));
    assert(low>Math.min(a[1],b[1])-.45,'Connection still dips');
  }
}
const lawn=(u,v)=>{const [x,,z]=m.unityPoint(u,v);return [x,grade.soilHeight(x,z),z];};
walkBoth(lawn(-47.8,-28.8),lawn(-43.2,-28.8));
walkBoth(lawn(-44,-22.8),lawn(-44,-18.8));
const mid=g.site.rows[Math.floor(g.site.rows.length/2)];
walkBoth(mid[2],mid[0].map((v,i)=>i===1?v:v*.84+mid[1][i]*.16));
// Sweep from the public recess toward the old gaps on both ends.
const [north,south]=[g.front.total*.235,g.front.total*.765];
const at=(s,depth,y)=>new T.Vector3(...g.front.surfacePoint(s,y,depth));
for(const [station,sign] of [[north,-1],[south,1]]){
  for(const recess of [-.76,-1.40,-2.26]){
    const start=at(station-sign*.70,recess,g.entry+m.EYE_HEIGHT+.003);
    const end=at(station+sign*.70,recess,start.y),eye=start.clone();
    const result=collision.moveOnFoot(eye,end.clone().sub(start));
    assert(result.wall&&eye.distanceTo(end)>.50,'Player entered through lobby return');
    for(const elevation of [.26,1.5,2.95]){
      const a=at(station-sign*.70,recess,g.entry+elevation);
      const b=at(station+sign*.70,recess,g.entry+elevation);
      const visible=new T.Raycaster(a,b.clone().sub(a).normalize(),0,a.distanceTo(b)).intersectObjects(architecture.children);
      assert(visible.length,'Missing visible lobby return '+[station,recess,elevation]);
    }
  }
}
const doorApproach=at(g.middle+.23,-1,g.entry+m.EYE_HEIGHT+.003);
const behindDoor=at(g.middle+.23,-3.1,doorApproach.y);
assert(collision.moveOnFoot(doorApproach,behindDoor.clone().sub(doorApproach)).wall,'Closed entrance glass must block passage');
assert.equal(g.site.benches.length,2);
for(const bench of g.site.benches){
  const point=at(bench.station,bench.outset+.05,g.entry);
  const seat=ray(point.x,point.z,[architecture],g.entry+1,.8);
  assert(seat&&Math.abs(seat.point.y-g.entry-.4775)<.03,'Visible bench seat missing '+bench.id);
  const footing=ray(point.x,point.z,[architecture],g.entry+.12,.20);
  assert(footing&&Math.abs(footing.point.y-g.entry)<.012,'Bench lacks apron support '+bench.id);
}
for(let i=1;i<g.site.rows.length;i++){
  const [a,b]=g.site.rows.slice(i-1,i+1);
  for(const j of [1,2]){
    // An interior triangle pick avoids coincident-edge float rounding.
    const p=a[j].map((v,k)=>v*.49+b[j][k]*.49+a[j-1][k]*.02);
    const hit=ray(p[0],p[2],[architecture],p[1]+.095,.19);
    assert(hit&&Math.abs(hit.point.y-p[1])<.04,'Forecourt join '+p);
  }
}

const mounted=g.site.trees.filter(p=>p.id.startsWith('G-P'));
const woods=foliage.group.children.filter(p=>p.isInstancedMesh&&p.name.includes('trunks'));
assert.equal(mounted.length,2);
assert.equal(foliage.group.userData.inventory.baselineSourceCount,251);
assert.equal(foliage.localData.length,8);
for(const p of g.site.trees){
  const ground=ray(p.x,p.z,p.id.startsWith('G-P')?[architecture]:[m.soil],p.baseY+.13,.25);
  assert(ground&&Math.abs(ground.point.y-p.baseY)<.07,'Missing root-bearing soil '+p.id);
  let minimum=Infinity;
  for(const mesh of woods){
    const matrix=new T.Matrix4(),v=new T.Vector3(),position=mesh.geometry.attributes.position;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      if(Math.hypot(matrix.elements[12]-p.x,matrix.elements[14]-p.z)>.001)continue;
      for(let j=0;j<position.count;j++)minimum=Math.min(minimum,v.fromBufferAttribute(position,j).applyMatrix4(matrix).y);
    }
  }
  assert(minimum<=ground.point.y-.002&&minimum>=ground.point.y-.12,'Floating or overburied emitted trunk '+p.id+' '+minimum);
  const proxy=collision.sourceManifest.find(({owner})=>owner.feature===p.id)?.owner.proxy;
  assert.equal(proxy?.kind,'tree-trunk','Tree proxy absent '+p.id);
  const hit=collision.raycast(new T.Vector3(p.x,p.baseY+proxy.height+.08,p.z),down,.16);
  assert(hit&&!hit.webAnchor&&Math.abs(hit.point.y-(p.baseY+proxy.height))<.003,'Proxy does not meet authored trunk '+p.id);
}

for(const [time,night] of [['2026-10-15T16:00:00Z',false],['2026-10-16T01:30:00Z',true]]){
  g.art.update(m.campusTime(new Date(time)).altitude*180/Math.PI);
  assert.equal(g.art.night.visible,night);
  assert.equal(g.art.lights.every(l=>l.intensity>0),night);
}
const position=g.art.day.geometry.attributes.position,norm=g.art.day.geometry.attributes.normal;
assert(norm.array.every(Number.isFinite));
for(let i=0;i<position.count;i++)assert(norm.getX(i)<-.9&&position.getY(i)>g.entry+3);
const panel=m.unity.site.sourcePlan.wallStop.protectedOpenArea;
const o=m.unityPoint(0,0),e=m.unityPoint(1,0),dx=e[0]-o[0],dz=e[2]-o[2];
const local=p=>[(p.x-o[0])*dx+(p.z-o[2])*dz,-(p.x-o[0])*dz+(p.z-o[2])*dx,p.y];
function* triangles(){
  for(const mesh of [...m.unity.site.group.children,m.soil]){
    const geometry=mesh.geometry,p=geometry.attributes.position,ix=geometry.index;
    for(let i=0;i<(ix?.count??p.count);i+=3)yield {feature:mesh.name,points:[0,1,2].map(j=>local(new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld)))};
  }
}
const open=validateOpenVolumes({triangles:triangles(),volumes:[{...panel,minY:up+panel.minRelativeUpper,maxY:up+panel.maxRelativeUpper}],floorHeight:(u,v)=>{const [x,,z]=m.unityPoint(u,v);return m.native(x,z)+.15;}});
assert(open.pass,'Undercroft obstructed');
for(const id of ['R38','R39']){
  const c=JSON.parse(await readFile('research/unity-wall-stop-handoff-2026-12-07/implementation-r06/'+id+'-camera.json'));
  for(const [x,y] of c.heldOutChecks.glassFloorPixels??[]){
    const [cx,cy]=c.principalPoint;
    const direction=new T.Vector3((x-cx)/c.focalPixels,-(y-cy)/c.focalPixels,-1).normalize().applyQuaternion(new T.Quaternion().fromArray(c.quaternion));
    const hit=new T.Raycaster(new T.Vector3(...c.position),direction,.01,100).intersectObjects([...m.unity.group.children,...m.unity.site.group.children,m.soil])[0];
    assert(hit?.object.material===m.unity.materials.glass,'Protected glazing obscured '+id);
  }
}
console.log(JSON.stringify({soilSamples,twoWayRoutes:3,blockedEntranceSweeps:7,benches:2,forecourtSections:g.site.rows.length,verifiedTrees:g.site.trees.length,undercroft:open.pass,artwork:'day/night active and outward-facing'}));
