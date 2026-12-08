import * as THREE from 'three';
import C from '../data/unity/paving-context.json' with {type:'json'};
import {surfaceHeight} from './walking-surfaces.js';

// The legacy paving compiler cannot know about Unity's later finished terrace.
// Remove only its interior lawn-edge fragments at those two reviewed surfaces.
// Keep the existing paver mesh/support, outside curbs and all source map records.
export function createUnityPaving(scene,data,height,unity){
 const group=new THREE.Group();group.name='Unity / paving joins';scene.add(group);
 const plan=unity?.site?.sourcePlan,siteGroup=unity?.site?.group;
 const report={id:C.id,sourcePlan:C.sourcePlan,classification:C.classification,maskIds:[],meshes:[],removedAreaSquareMetres:0,addedWalkableLayers:0,rawPathChanges:0,rawSurfaceChanges:0,preservedPerimeterProbeMetres:C.interiorProbeOffsetMetres};
 if(!plan||!siteGroup)return {group,supports:[],barriers:[],metadata:report};
 siteGroup.updateMatrix();
 const matrix=siteGroup.matrix,fromLocal=(u,v)=>new THREE.Vector3(u,0,v).applyMatrix4(matrix);
 const inverse=matrix.clone().invert(),landing=unity.model.upper+.012,masks=[];
 const addMask=(id,points,top)=>{const flat=points.map(p=>new THREE.Vector2(p[0],p[1]));for(const f of THREE.ShapeUtils.triangulateShape(flat,[])){const ring=f.map(i=>points[i]);masks.push({ring,top,box:bounds(ring)});}report.maskIds.push(id);};
 for(const s of plan.paving.filter(s=>C.maskSurfaceIds.includes(s.id))){
  const points=s.ring.map(([u,v])=>fromLocal(u,v));
  const top=(x,z)=>{if(s.id==='PV01')return landing;const p=new THREE.Vector3(x,0,z).applyMatrix4(inverse);return height.approachY?.(p.x,p.z)??height(x,z)+.045;};
  addMask(s.id,points.map(p=>[p.x,p.z]),top);
 }
 for(const s of data.groundSurfaces.filter(s=>C.entrySurfaceIds.includes(s.support?.id)))addMask(s.support.id,s.ring,(x,z)=>surfaceHeight(s,x,z,height)+.045);
 const apron=[];
 unity.group.traverse(mesh=>{const g=mesh.geometry;if(!g)return;const p=g.attributes.position,ix=g.index;for(const f of g.userData.features||[])if(f.id===C.modelApronFeature)for(let i=f.start;i<f.start+f.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(inverse);apron.push([v.x,v.z]);}});
 if(apron.length){const a=bounds(apron),ring=[[a[0],a[1]],[a[2],a[1]],[a[2],a[3]],[a[0],a[3]]].map(([u,v])=>{const p=fromLocal(u,v);return [p.x,p.z];});addMask(C.modelApronFeature,ring,(x,z)=>Math.max(unity.model.low+.008,height(x,z)+.125));}
 const paved=(x,z,y)=>masks.some(m=>x>=m.box[0]-.02&&x<=m.box[2]+.02&&z>=m.box[1]-.02&&z<=m.box[3]+.02&&Math.abs(y-m.top(x,z))<C.verticalToleranceMetres&&insideConvex(x,z,m.ring,C.clipToleranceMetres));
 const edgeMeshes=[];
 scene.traverse(o=>{if(o.isMesh&&o.name===C.legacyEdgeMeshName)edgeMeshes.push(o);});
 for(const mesh of edgeMeshes){
  if(mesh.userData.unityPavingJoins){report.meshes.push(mesh.userData.unityPavingJoins);continue;}
  const source=mesh.geometry,position=source.attributes.position,index=source.index,attributes=Object.entries(source.attributes).filter(([name])=>name!=='normal'),output=Object.fromEntries(attributes.map(([name])=>[name,[]]));
  const vertex=i=>Object.fromEntries(attributes.map(([name,a])=>[name,Array.from({length:a.itemSize},(_,j)=>a.array[i*a.itemSize+j])]));
  let beforeArea=0,afterArea=0,touched=0,afterTriangles=0;
  const count=index?.count??position.count;
  for(let i=0;i<count;i+=3){
   const original=[0,1,2].map(j=>vertex(index?index.getX(i+j):i+j)),box=bounds(original.map(v=>[v.position[0],v.position[2]]));
   let fragments=[original];const initialArea=polygonArea3D(original);beforeArea+=initialArea;
   const edges=original.map((p,j)=>{const q=original[(j+1)%3],dx=q.position[0]-p.position[0],dz=q.position[2]-p.position[2];return {dx,dz,len:Math.hypot(dx,dz)};}).sort((a,b)=>b.len-a.len),axis=edges[0];
   const interior=p=>{const c=p.reduce((s,v)=>s.map((n,j)=>n+v.position[j]/p.length),[0,0,0]),nx=-axis.dz/(axis.len||1)*C.interiorProbeOffsetMetres,nz=axis.dx/(axis.len||1)*C.interiorProbeOffsetMetres;return paved(c[0]+nx,c[2]+nz,c[1])&&paved(c[0]-nx,c[2]-nz,c[1]);};
   for(const mask of masks){
    if(!overlap(box,mask.box,C.clipToleranceMetres))continue;
    const x=(box[0]+box[2])/2,z=(box[1]+box[3])/2,top=mask.top(x,z),ys=original.map(v=>v.position[1]);
    if(Math.min(...ys)>top+C.verticalToleranceMetres||Math.max(...ys)<top-C.verticalToleranceMetres)continue;
    fragments=fragments.flatMap(p=>{const cut=subtractConvex(p,mask.ring,C.clipToleranceMetres);return polygonArea3D(cut.inside)<1e-10||!interior(cut.inside)?[p]:cut.outside;});
    if(!fragments.length)break;
   }
   let remainingArea=0;
   for(const polygon of fragments){remainingArea+=polygonArea3D(polygon);for(let j=1;j+1<polygon.length;j++){
    const t=[polygon[0],polygon[j],polygon[j+1]];if(polygonArea3D(t)<1e-10)continue;
    for(const v of t)for(const [name]of attributes)output[name].push(...v[name]);afterTriangles++;
   }}
   afterArea+=remainingArea;if(initialArea-remainingArea>1e-8)touched++;
  }
  const geometry=new THREE.BufferGeometry();for(const [name,a]of attributes)geometry.setAttribute(name,new THREE.Float32BufferAttribute(output[name],a.itemSize,a.normalized));geometry.computeVertexNormals();geometry.userData={...source.userData,unityPavingJoins:C.id};
  geometry.computeBoundingBox();mesh.geometry=geometry;source.dispose();
  const item={name:mesh.name,originalTriangles:count/3,trianglesAfter:afterTriangles,touchedOriginalTriangles:touched,removedAreaSquareMetres:Math.max(0,beforeArea-afterArea),bounds:geometry.boundingBox};
  mesh.userData.unityPavingJoins=item;report.meshes.push(item);report.removedAreaSquareMetres+=item.removedAreaSquareMetres;
 }
 group.userData.paving=report;
 return {group,supports:[],barriers:[],metadata:report};
}

const bounds=ring=>[Math.min(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),Math.max(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[1]))];
const overlap=(a,b,pad=0)=>a[0]<=b[2]+pad&&a[2]>=b[0]-pad&&a[1]<=b[3]+pad&&a[3]>=b[1]-pad;
function interpolate(a,b,t){const out={};for(const name of Object.keys(a))out[name]=a[name].map((v,i)=>v+(b[name][i]-v)*t);return out;}

// Subtract a convex mask by emitting the outside portion at each half-plane.
// New boundary vertices interpolate the original position/color attributes.
function subtractConvex(polygon,ring,tolerance){
 let signedArea=0;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];signedArea+=a[0]*b[1]-a[1]*b[0];}
 const sign=signedArea>=0?1:-1,outside=[];let inside=polygon;
 for(let i=0;i<ring.length&&inside.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],margin=tolerance*Math.hypot(dx,dz);
  const side=v=>sign*(dx*(v.position[2]-a[1])-dz*(v.position[0]-a[0]))+margin;
  const remaining=[],removed=[];
  for(let j=0;j<inside.length;j++){
   const p=inside[j],q=inside[(j+1)%inside.length],dp=side(p),dq=side(q);
   if(dp>=0)remaining.push(p);else removed.push(p);
   if((dp<0&&dq>0)||(dp>0&&dq<0)){const v=interpolate(p,q,dp/(dp-dq));remaining.push(v);removed.push(v);}
  }
  if(removed.length>=3)outside.push(removed);inside=remaining;
 }
 return {outside,inside};
}

function insideConvex(x,z,ring,tolerance){let sign=0;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],c=dx*(z-a[1])-dz*(x-a[0]);if(Math.abs(c)<=tolerance*Math.hypot(dx,dz))continue;const s=Math.sign(c);if(sign&&s!==sign)return false;sign=s;}return true;}

function polygonArea3D(polygon){
 if(polygon.length<3)return 0;const a=polygon[0].position;let area=0;
 for(let i=1;i+1<polygon.length;i++){
  const b=polygon[i].position,c=polygon[i+1].position,ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  area+=Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])*.5;
 }return area;
}
