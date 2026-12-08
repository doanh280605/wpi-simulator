import * as THREE from 'three';
import C from '../data/unity/shortcut-context.json' with {type:'json'};
import {surfaceHeight} from './walking-surfaces.js';

// Source ribbons restore the intended ordering after the older bake gave every
// concrete/gravel polygon priority over asphalt. This is a render-only split:
// route vectors, mapped widths, terrain and raised walking supports stay intact.
export function prepareGroundPriority(data,height=null){
 const scale=data.groundSurfaces?.find(s=>s.meshScale)?.meshScale||[1,1],cell=16,roadIndex=new Map(),pavedIndex=new Map();
 const convert=ring=>ring.map(([x,z])=>[x/scale[0],z/scale[1]]);
 const add=(entry,index,rank)=>{for(const polygon of entry.polygons){const rings=[polygon.ring,...polygon.holes].map(convert),points=rings.flat(),vectors=rings.map(r=>r.map(p=>new THREE.Vector2(...p)));for(const face of THREE.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1))){const ring=face.map(i=>points[i]),box=bounds(ring),mask={ring,box,id:entry.id,material:entry.material,rank};if(area(ring)<1e-10)continue;for(let x=Math.floor(box[0]/cell);x<=Math.floor(box[2]/cell);x++)for(let z=Math.floor(box[1]/cell);z<=Math.floor(box[3]/cell);z++){const key=x+','+z;if(!index.has(key))index.set(key,[]);index.get(key).push(mask);}}}};
 for(const entry of C.roads)add(entry,roadIndex,0);
 // Preserve the existing ordering between paved finishes. All outrank dirt.
 for(const kind of ['brick','pavers','concrete','asphalt'])for(const entry of C.pavedPathsOverUnpaved)if(entry.material===kind)add(entry,pavedIndex,1);
 const sourceRing=convert(C.shortcut.sourceSurface.ring),shortcut=(data.groundSurfaces||[]).find(s=>s.material===C.shortcut.sourceSurface.material&&s.ring.length===sourceRing.length&&s.ring.every((p,i)=>Math.hypot(p[0]-sourceRing[i][0],p[1]-sourceRing[i][1])<.00001));
 const metadata={id:C.id,priority:C.priority,sourceRoads:C.roads.length,sourcePavedRoutes:C.pavedPathsOverUnpaved.length,shortcutId:C.shortcut.id,shortcutMatched:!!shortcut,protectedOverrideIds:C.protectedOverrideIds,roadAreaRestored:0,pavedAreaRestored:0,dirtArea:0,changedTriangles:0,rawRecordsChanged:0};
 const candidates=(box,index)=>{const found=new Set();for(let x=Math.floor(box[0]/cell);x<=Math.floor(box[2]/cell);x++)for(let z=Math.floor(box[1]/cell);z<=Math.floor(box[3]/cell);z++)for(const m of index.get(x+','+z)||[])if(overlap(box,m.box))found.add(m);return [...found];};
 const roadAt=(x,z)=>(roadIndex.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]).some(m=>inside([x,z],m.ring));
 function split(surface,triangle){
  const atGradeRamp=surface.support?.kind==='ramp'&&surface.support.rails===false&&typeof height==='function';
  if((surface.support&&!atGradeRamp)||!['gravel','concrete','pavers','brick'].includes(surface.material))return [{triangle,material:surface.material}];
  const box=bounds(triangle),masks=candidates(box,roadIndex);if(surface.material==='gravel')masks.push(...candidates(box,pavedIndex));
  let remaining=[triangle],out=[],changed=false;
  for(const mask of masks){const next=[];for(const polygon of remaining){const cut=subtract(polygon,mask.ring);if(area(cut.inside)<1e-10||(atGradeRamp&&cut.inside.some(([x,z])=>Math.abs(surfaceHeight(surface,x,z,height)-height(x,z))>.35))){next.push(polygon);continue;}changed=true;const a=area(cut.inside)*scale[0]*scale[1];if(mask.rank===0)metadata.roadAreaRestored+=a;else metadata.pavedAreaRestored+=a;for(const t of fan(cut.inside))out.push({triangle:t,material:mask.material});next.push(...cut.outside);}remaining=next;if(!remaining.length)break;}
  const material=surface===shortcut?'dirt':surface.material;for(const p of remaining){if(material==='dirt')metadata.dirtArea+=area(p)*scale[0]*scale[1];for(const t of fan(p))out.push({triangle:t,material});}
  if(changed||material!==surface.material)metadata.changedTriangles++;
  return out;
 }
 return {split,roadAt,roadMasks:box=>candidates(box,roadIndex),metadata};
}

// Remove crossing bars only where road exists on BOTH sides of the fragment.
// Real outer road curbs and all elevated bridge edging retain their geometry.
export function clipGroundPriorityEdges(mesh,priority,height){
 const source=mesh.geometry,position=source.attributes.position,index=source.index,attrs=Object.entries(source.attributes).filter(([name])=>name!=='normal'),output=Object.fromEntries(attrs.map(([name])=>[name,[]]));
 const vertex=i=>Object.fromEntries(attrs.map(([name,a])=>[name,Array.from({length:a.itemSize},(_,j)=>a.array[i*a.itemSize+j])])),count=index?.count??position.count;
 let removedArea=0,touched=0;
 for(let i=0;i<count;i+=3){const original=[0,1,2].map(j=>vertex(index?index.getX(i+j):i+j)),ring=original.map(v=>[v.position[0],v.position[2]]),box=bounds(ring),axes=ring.map((p,j)=>{const q=ring[(j+1)%3];return {dx:q[0]-p[0],dz:q[1]-p[1],len:Math.hypot(q[0]-p[0],q[1]-p[1])};}).sort((a,b)=>b.len-a.len),axis=axes[0],probe=C.curbInteriorProbeMetres,nx=-axis.dz/(axis.len||1)*probe,nz=axis.dx/(axis.len||1)*probe;
  let fragments=[original],changed=false;
  for(const mask of priority.roadMasks(box)){const next=[];for(const p of fragments){const cut=subtract(p,mask.ring,v=>[v.position[0],v.position[2]],mix);if(area3(cut.inside)<1e-10){next.push(p);continue;}const centre=cut.inside.reduce((s,v)=>s.map((n,j)=>n+v.position[j]/cut.inside.length),[0,0,0]);if(Math.abs(centre[1]-height(centre[0],centre[2]))>.35||!priority.roadAt(centre[0]+nx,centre[2]+nz)||!priority.roadAt(centre[0]-nx,centre[2]-nz)){next.push(p);continue;}removedArea+=area3(cut.inside);changed=true;next.push(...cut.outside);}fragments=next;if(!fragments.length)break;}
  if(changed)touched++;for(const p of fragments)for(let j=1;j+1<p.length;j++)if(area3([p[0],p[j],p[j+1]])>1e-10)for(const v of [p[0],p[j],p[j+1]])for(const [name]of attrs)output[name].push(...v[name]);
 }
 if(touched){const geometry=new THREE.BufferGeometry();for(const [name,a]of attrs)geometry.setAttribute(name,new THREE.Float32BufferAttribute(output[name],a.itemSize,a.normalized));geometry.computeVertexNormals();mesh.geometry=geometry;source.dispose();}
 const report={touchedOriginalTriangles:touched,removedAreaSquareMetres:removedArea};mesh.userData.groundPriority=report;priority.metadata.curbs=report;return report;
}

const bounds=p=>[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];
const overlap=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const signed=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0)/2;
const area=p=>p.length<3?0:Math.abs(signed(p));
const inside=(p,r)=>{const sign=Math.sign(signed(r));return r.every((a,i)=>sign*cross(a,r[(i+1)%r.length],p)>=-1e-8);};
const mix=(a,b,t)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k].map((v,i)=>v+(b[k][i]-v)*t)]));
function subtract(polygon,ring,point=v=>v,interpolate=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)){
 const sign=Math.sign(signed(ring)),outside=[];let inside=polygon;
 for(let i=0;i<ring.length&&inside.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],kept=[],cut=[];for(let j=0;j<inside.length;j++){const p=inside[j],q=inside[(j+1)%inside.length],dp=sign*cross(a,b,point(p)),dq=sign*cross(a,b,point(q));if(dp>=0)kept.push(p);if(dp<=0)cut.push(p);if((dp<0&&dq>0)||(dp>0&&dq<0)){const v=interpolate(p,q,dp/(dp-dq));kept.push(v);cut.push(v);}}if(cut.length>=3)outside.push(cut);inside=kept;}
 return {inside,outside};
}
function* fan(p){for(let i=1;i+1<p.length;i++){const t=[p[0],p[i],p[i+1]];if(area(t)>1e-10)yield t;}}
function area3(p){if(p.length<3)return 0;const a=p[0].position;let total=0;for(let i=1;i+1<p.length;i++){const b=p[i].position.map((v,j)=>v-a[j]),c=p[i+1].position.map((v,j)=>v-a[j]);total+=Math.hypot(b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0])/2;}return total;}
