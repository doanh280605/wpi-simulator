import * as THREE from 'three';
import {buildUnityHall,unityPlainMaterials,unityPoint,unityLayout} from './landmarks/unity-hall.js';
import {prepareUnityFinish,batchUnityMeshes} from './unity-photo-finish.js';
import {createUnitySiteObjects,createUnityFinishedGrade,applyUnityFinishedGradeGeometry} from './unity-site-objects.js';
import {createUnityLandscape} from './unity-landscape.js';
import {surfaceHeight} from './walking-surfaces.js';
import {inside} from './physics.js';
import planting from '../data/unity/planting-layout.json' with {type:'json'};
import contract from '../data/unity/review05-contract.json' with {type:'json'};
import sitePlan from '../data/unity/site-object-layout.json' with {type:'json'};
import {validateBuildingContract} from './building-pipeline/contract.js';

// The reviewed model remains in the common authored coordinate frame. Its Y
// coordinates are absolute scene heights, including the two original sills.
export function createUnityWorld(scene,data,nativeHeight,levels,renderer){
 validateBuildingContract(contract,{layout:unityLayout,site:sitePlan});
 const b=data.buildings.find(b=>b.id==='988097287');
 const height=createUnityFinishedGrade(nativeHeight,levels.upper);
 const rows=data.groundSurfaces.map(s=>({s,box:[Math.min(...s.ring.map(p=>p[0])),Math.min(...s.ring.map(p=>p[1])),Math.max(...s.ring.map(p=>p[0])),Math.max(...s.ring.map(p=>p[1]))]})).filter(({box:a})=>a[0]<210&&a[2]>90&&a[1]<75&&a[3]>-10);
 const memo=new Map();
 const displayedGround=(x,z)=>{
  const key=x.toFixed(3)+','+z.toFixed(3);if(memo.has(key))return memo.get(key);
  let y=height(x,z);
  for(const {s,box:a}of rows)if(x>=a[0]&&x<=a[2]&&z>=a[1]&&z<=a[3]&&inside(x,z,s.ring)&&!s.holes.some(r=>inside(x,z,r)))y=Math.max(y,surfaceHeight(s,x,z,height)+(s.material==='grass'?.012:.045));
  memo.set(key,y);return y;
 };
 const finish=prepareUnityFinish(unityPlainMaterials,renderer),group=new THREE.Group(),paving=[];
 group.name='Unity Hall / reviewed V7';scene.add(group);
 const model=buildUnityHall({add(g,m){
  const mesh=new THREE.Mesh(g,m);mesh.userData={...g.userData};mesh.castShadow=!m.transparent&&m!==unityPlainMaterials.glass;mesh.receiveShadow=true;group.add(mesh);
  if(g.userData.feature==='E01-native-apron')paving.push(mesh);
 }},b,data,{connectorHeight:6.4,mainRoofAboveLower:22.6,groundHeight:displayedGround});
 // Build the support index before batching disposes the individual apron cells.
 const support=triangleSupport(paving);
 const batching=batchUnityMeshes(group,levels.upper);
 const site=createUnitySiteObjects(scene,height,displayedGround,levels);
 site.group.updateMatrix();
 support.add(site.group.children.filter(m=>m.name.startsWith('PV0')),site.group.matrix);
 support.add(site.group.children.filter(m=>m.name.endsWith('-cap')),site.group.matrix);
 const landscape=createUnityLandscape(scene,height,levels.upper,data.paths);
 const localTrees=planting.localTrees.map(p=>{const [x,,z]=unityPoint(...p.uv);return {...p,x,z,baseY:p.base==='upper-bed'?Math.max(height(x,z),levels.upper-.11):height(x,z)};});
 addSiteCollision(b,site.sourcePlan,height,levels,displayedGround,site.collisionSegments);
 return {group,model,batching,site,landscape,height,localTrees,finish,contract,materials:unityPlainMaterials,
  groundGeometry:g=>applyUnityFinishedGradeGeometry(g,height),
  walking:base=>(x,z,previousY=null)=>{const y=base(x,z,previousY),paving=support.height(x,z,previousY??y);return paving===null?y:Math.max(y,paving);},
  lampEntries:entries=>entries.map(p=>{if(p.id!=='campus-lamp-94')return p;const [x,,z]=unityPoint(-48.8,3.2),[ax,,az]=unityPoint(-48,-.5);return {...p,x,z,aim:[ax,az],sourcePosition:[p.x,p.z],userCorrection:'Moved outside canopy and approach corridor'};})};
}

// Index actual rendered paving triangles, including their grade transitions.
// Previous foot height prevents an elevated landing from catching a walker below.
function triangleSupport(meshes){
 const cells=new Map(),size=2;
 const add=(meshes,matrix=null)=>{for(const mesh of meshes){const g=mesh.geometry,p=g.attributes.position,ix=g.index;
  for(let i=0;i<(ix?.count??p.count);i+=3){const t=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(p,ix?ix.getX(i+j):i+j));if(matrix)for(const v of t)v.applyMatrix4(matrix);
   const minX=Math.min(...t.map(v=>v.x)),maxX=Math.max(...t.map(v=>v.x)),minZ=Math.min(...t.map(v=>v.z)),maxZ=Math.max(...t.map(v=>v.z));
   for(let x=Math.floor(minX/size);x<=Math.floor(maxX/size);x++)for(let z=Math.floor(minZ/size);z<=Math.floor(maxZ/size);z++){const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(t);}
  }
 }};
 add(meshes);
 return {add,height(x,z,previous){let best=null;for(const [a,b,c]of cells.get(Math.floor(x/size)+','+Math.floor(z/size))||[]){
  const den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(den)<1e-12)continue;
  const u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/den,v=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/den,w=1-u-v;
  if(Math.min(u,v,w)<-1e-7)continue;const y=u*a.y+v*b.y+w*c.y;
  if(previous!==null&&Math.abs(y-previous)>.55)continue;
  best=best===null?y:Math.max(best,y);
 }return best;}};
}

function addSiteCollision(b,S,height,levels,displayedGround,renderedSegments=[]){
 const point=(u,v)=>{const [x,,z]=unityPoint(u,v);return [x,z];};
 const segment=(a,c,width,bottom,top,id)=>{
  const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len*width/2,nz=dx/len*width/2;
  b.collisionVolumes.push({id,points:[[a[0]+nx,a[1]+nz],[c[0]+nx,c[1]+nz],[c[0]-nx,c[1]-nz],[a[0]-nx,a[1]-nz]].map(p=>point(...p)),minHeight:bottom-b.ground,maxHeight:top-b.ground});
 };
 const landing=levels.upper+.012;
 const southDeck=S.paving.find(s=>s.id==='PV04');
 if(southDeck)b.collisionVolumes.push({id:'PV04-structural-deck',points:southDeck.ring.map(p=>point(...p)),minHeight:landing-.19-b.ground,maxHeight:landing-.01-b.ground});
 for(const t of S.tables)segment([t.uv[0]-t.size[0]/2,t.uv[1]],[t.uv[0]+t.size[0]/2,t.uv[1]],t.size[1],landing-.1,landing+.79,t.id);
 for(const w of S.seatWalls)segment(w.a,w.b,w.width+.035,Math.min(landing-.5,height(...point(...w.a))-.1,height(...point(...w.b))-.1),landing+w.height-.02,w.id);
 // These records come from the emitted wall pieces, so the visible buried
 // cores, parapet, library continuation and end guard share collision bounds.
 for(const s of renderedSegments)segment(s.a,s.b,s.width,s.bottom,s.top,s.id);
 const r=S.retaining.underBridgeReturn;
 segment([r.u,r.v[0]],[r.u,r.v[1]],.36,Math.min(height(...point(r.u,r.v[0])),height(...point(r.u,r.v[1])),levels.upper+S.finishedGrade.toeRelativeToUpper)-.3,levels.upper-.22,'T01-return');
 for(const r of S.railings.filter(r=>r.id.startsWith('HR'))){const y=p=>Math.max(landing,displayedGround(...point(...p))+.035);segment(r.a,r.b,.05,Math.min(y(r.a),y(r.b))-.1,Math.max(y(r.a),y(r.b))+r.height,r.id);}
 const K=unityLayout.canopy;
 for(const v of K.postV)segment([K.postU-.001,v],[K.postU+.001,v],K.postRadius*2,levels.upper-.1,levels.upper+6.4+K.heightOffsetEstimate,'P01-post');
}

// Capture the actual campus, with the Unity model hidden to avoid self-reflection.
// Both probes are refreshed by the world's clock/environment refresh lifecycle.
export function createUnityWorldReflections(scene,unity,scale){
 const materials=unity.materials,main=materials.glass,upper=main.clone();let targets=[],revision=0;
 unity.group.traverse(mesh=>{if(mesh.material===main){mesh.geometry.computeBoundingBox();if(mesh.geometry.boundingBox.min.y>=unity.model.upper-.1)mesh.material=upper;}});
 return {refresh(renderer,clock){
  const visible=unity.group.visible,next=[],transient=scene.children.filter(o=>o.userData.motion||o.userData.transient).map(o=>[o,o.visible]),sky=scene.children.find(o=>o.isMesh&&o.geometry.type==='SphereGeometry'&&o.geometry.parameters.radius===1500),skyPosition=sky?.position.clone();
  unity.group.visible=false;
  for(const [o]of transient)o.visible=false;
  try{for(const [name,position]of [['main',[191,unity.model.low+9,31]],['upper',[105,unity.model.upper+3,27]]]){
   const target=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),camera=new THREE.CubeCamera(.2,800,target);
   camera.position.set(position[0]*scale[0],position[1],position[2]*scale[1]);if(sky)sky.position.set(...position);scene.updateMatrixWorld(true);camera.update(renderer,scene);next.push({name,target});
  }}finally{unity.group.visible=visible;for(const [o,v]of transient)o.visible=v;if(skyPosition)sky.position.copy(skyPosition);}
  main.envMap=next[0].target.texture;upper.envMap=next[1].target.texture;materials.canopyGlass.envMap=next[1].target.texture;
  main.needsUpdate=upper.needsUpdate=materials.canopyGlass.needsUpdate=true;
  for(const t of targets)t.target.dispose();targets=next;
  unity.reflections={revision:++revision,clock:clock.iso,solarAltitude:clock.altitude,cubeResolution:256,captures:2,source:'Actual full campus geometry, landscape, sky and current lighting',probes:next.map(t=>t.name)};
 }};
}
