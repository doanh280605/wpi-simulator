import * as THREE from 'three';
import {unityPoint} from './landmarks/unity-hall.js';
import sourcePlan from '../data/unity/site-object-layout.json' with {type:'json'};
import {boundSiteAssembly,splitPlanAtU} from './building-pipeline/site-bounds.js';
// WPI adapter selects the reviewed assemblies; the shared compiler knows no
// building names, IDs or Cambridge/WPI site-layout keys.
const bounded=sourcePlan.wallStop?boundSiteAssembly({wall:sourcePlan.southRetaining,court:sourcePlan.paving.find(p=>p.id===sourcePlan.wallStop.court),rule:sourcePlan.wallStop}):null;
const S=bounded?{...sourcePlan,southRetaining:bounded.wall,paving:sourcePlan.paving.map(p=>p.id===bounded.court.id?bounded.court:p),compiledBounds:bounded.bounds}:sourcePlan;

// FG01 is an explicit finished cut interpretation of the connector photo.
// It never rewrites the historical DEM. Its 150mm west transition is INSIDE
// the 360mm retaining wall thickness; the upper planting west of it is intact.
const origin=unityPoint(0,0),axis=unityPoint(1,0),UX=axis[0]-origin[0],UZ=axis[2]-origin[2],N=UX*UX+UZ*UZ;
const siteLocal=(x,z)=>[((x-origin[0])*UX+(z-origin[2])*UZ)/N,(-(x-origin[0])*UZ+(z-origin[2])*UX)/N];
const gradeBounds=[[-53,-27,-20,17],...(S.finishedGrade.localFills??[]).map(({ring,featherMetres:f})=>{
 const u=ring.map(p=>p[0]),v=ring.map(p=>p[1]);return [Math.min(...u)-f,Math.min(...v)-f,Math.max(...u)+f,Math.max(...v)+f];
})];
const touchesGrade=q=>gradeBounds.some(([u0,v0,u1,v1])=>Math.max(...q.map(p=>p[0]))>=u0&&Math.min(...q.map(p=>p[0]))<=u1&&Math.max(...q.map(p=>p[1]))>=v0&&Math.min(...q.map(p=>p[1]))<=v1);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function createUnityFinishedGrade(nativeHeight,upper){
 const F=S.finishedGrade,path=F.wallPathUV??S.retaining.extensionUV;
 const landing=upper+.012;
 const terraceWeightFor=(u,v,s)=>{const terrace=s.ring;
  // The south dining terrace must never raise earth beneath the suspended
  // pavilion. Its outer backing stops INSIDE the retaining wall thickness.
  if(s.id==='PV04'&&u>-42.6&&v<Math.max(12.1,10.297+(Math.max(-42.417,Math.min(-20.74,u))+42.417)/21.677*1.00549+.12))return 0;
  let inside=false,distance=Infinity;for(let i=0,j=terrace.length-1;i<terrace.length;j=i++){
  const a=terrace[j],b=terrace[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((u-a[0])*dx+(v-a[1])*dz)/(dx*dx+dz*dz)));
  distance=Math.min(distance,Math.hypot(u-a[0]-dx*t,v-a[1]-dz*t));if((a[1]>v)!==(b[1]>v)&&u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 // The public downhill connection meets the outer terrace margin. Spread
 // that fill over the lawn instead of making a steep 750mm berm across it.
 // Keep the inner retaining edge and the separate west approach unchanged.
 }const outer=(1-smooth(-44.5,-43.5,u))*(1-smooth(-7,-5,v)),blend=s.id==='PV04'&&v>S.southRetaining.terraceEdgeV?F.southTerrace.southBlendWidthMetres:.75+3.25*outer;
 const backingBound=s.id==='PV04'&&S.wallStop?1-smooth(S.compiledBounds.wallEnd[0],S.wallStop.uphillMaxU,u):1;
 return (inside?1:1-smooth(0,blend,distance))*backingBound;};
 const terraceWeight=(u,v)=>Math.max(...S.paving.filter(s=>s.id!=='PV02').map(s=>terraceWeightFor(u,v,s)));
 const wallU=v=>{let i=1;while(i<path.length-1&&v>path[i][1])i++;const a=path[i-1],b=path[i],m=(b[0]-a[0])/(b[1]-a[1]);return {u:a[0]+(v-a[1])*m,m};};
 const weight=(u,v)=>{if(v<F.vBounds[0]||v>F.vBounds[1])return 0;const w=wallU(v),d=(u-w.u)/Math.sqrt(1+w.m*w.m);if(d<F.signedDistanceBounds[0]||d>F.signedDistanceBounds[1])return 0;return smooth(F.signedDistanceBounds[0],F.signedDistanceFull[0],d)*(1-smooth(F.signedDistanceFull[1],F.signedDistanceBounds[1],d))*smooth(F.vBounds[0],F.vFull[0],v)*(1-smooth(F.vFull[1],F.vBounds[1],v));};
 const approachWeight=(u,v)=>1-smooth(0,.5,Math.hypot(Math.max(-52-u,0,u+47.6),Math.max(-2.8-v,0,v-1.6)));
 const approachY=(u,v)=>{const [x,,z]=unityPoint(u,v),t=smooth(-52,-47.6,u);return (nativeHeight(x,z)+.045)*(1-t)+landing*t;};
 const baseFinished=(x,z)=>{const native=nativeHeight(x,z),[u,v]=siteLocal(x,z),w=weight(u,v),cut=native+Math.min(0,upper+F.toeRelativeToUpper-native)*w,a=approachWeight(u,v),approach=cut+(approachY(u,v)-.045-cut)*a,t=terraceWeight(u,v);return approach+(landing-.045-approach)*t;};
 // Back the full-width final tread and its adjoining footway. A centre-only
 // patch leaves the cross-slope stair's high edge hanging over the junction.
 const southLanding=(u,v)=>1-smooth(0,.55,Math.hypot(Math.max(-47-u,0,u+44.6),Math.max(-20.3-v,0,v+17.8)));
 // Blend finished soil once. The paving datum is an offset from that soil.
 const grade=(x,z,support)=>{
  const [u,v]=siteLocal(x,z),base=baseFinished(x,z);
  const y=base+Math.max(0,upper-.27-base)*southLanding(u,v);
  let offset=.05-.075*Math.max(terraceWeight(u,v),approachWeight(u,v)),soil=y-offset;
  for(const p of F.localFills??[]){
  let inside=false,distance=Infinity;
  for(let i=0,j=p.ring.length-1;i<p.ring.length;j=i++){
   const a=p.ring[j],b=p.ring[i],dx=b[0]-a[0],dv=b[1]-a[1],t=Math.max(0,Math.min(1,((u-a[0])*dx+(v-a[1])*dv)/(dx*dx+dv*dv)));
   distance=Math.min(distance,Math.hypot(u-a[0]-dx*t,v-a[1]-dv*t));
   if((a[1]>v)!==(b[1]>v)&&u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
   const w=inside?1:1-smooth(0,p.featherMetres,distance);
   if(w===0)continue;
   let target=upper+p.soilRelativeUpper;
   const edge=p.footwayTransition;
   if(edge&&u<edge.fullGradeU){
    const [px,,pz]=unityPoint(edge.footwaySampleU,v),contact=nativeHeight(px,pz)-.04;
    target=contact+(target-contact)*smooth(edge.edgeU,edge.fullGradeU,u);
   }
   soil+=Math.max(0,target-soil)*w;
   offset+=(p.supportAboveSoil-offset)*w;
  }
  return support?soil+offset:soil;
 };
 const finished=(x,z)=>grade(x,z,true);
 finished.approachY=approachY;
 finished.pavingResolution=triangle=>touchesGrade(triangle.map(p=>siteLocal(...p)))?.25:Infinity;
 finished.soilHeight=(x,z)=>grade(x,z,false);
 finished.datum=nativeHeight.datum;finished.source={...S.finishedGrade,terrace:'Backed terrace; outer downhill connection blends over4m, inner retaining/approach margins retain0.75m blend; source DEM unchanged'};finished.native=nativeHeight;finished.cutWeight=(x,z)=>Math.max(weight(...siteLocal(x,z)),terraceWeight(...siteLocal(x,z)));
 return finished;
}

// Local mesh refinement samples the SAME FG01 function as plant/ground support.
// Geometry is returned separately; input terrain and raw source arrays stay intact.
export function applyUnityFinishedGradeGeometry(source,finishedHeight){
 const pos=source.attributes.position,uv=source.attributes.uv,oldIndex=source.index,positions=Array.from(pos.array),uvs=uv?Array.from(uv.array):[],indices=[];let addedTriangles=0;
 const vertex=i=>({x:pos.getX(i),z:pos.getZ(i),uv:uv?[uv.getX(i),uv.getY(i)]:null});
 const midpoint=(a,b)=>({x:(a.x+b.x)/2,z:(a.z+b.z)/2,uv:uv?[(a.uv[0]+b.uv[0])/2,(a.uv[1]+b.uv[1])/2]:null});
 const emit=(a,b,c,depth)=>{if(depth){const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);emit(a,ab,ca,depth-1);emit(ab,b,bc,depth-1);emit(ca,bc,c,depth-1);emit(ab,bc,ca,depth-1);return;}
  const polygon=[a,b,c].map(p=>[...siteLocal(p.x,p.z),p.x,p.z,...(p.uv??[])]),pieces=S.wallStop?splitPlanAtU(polygon,[S.compiledBounds.wallEnd[0],S.wallStop.uphillMaxU]):[polygon];
  for(const p of pieces)for(let j=1;j+1<p.length;j++){for(const q of[p[0],p[j],p[j+1]]){const [u,v,x,z,...texture]=q;indices.push(positions.length/3);positions.push(x,finishedHeight.soilHeight?.(x,z)??finishedHeight(x,z)-.05,z);if(uv)uvs.push(...texture);}addedTriangles++;}
 };
 const count=oldIndex?.count??pos.count;
 for(let k=0;k<count;k+=3){const ids=[0,1,2].map(j=>oldIndex?oldIndex.getX(k+j):k+j),p=ids.map(vertex),q=p.map(p=>siteLocal(p.x,p.z));
  const touch=touchesGrade(q);
  if(touch)emit(...p,3);else indices.push(...ids);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();g.userData={...source.userData,finishedGrade:'FG01',addedRefinedTriangles:addedTriangles,rawDEMUnmodified:true};return g;
}

// Preview-only finished surfaces. Original path vectors/DEM are never mutated.
export function createUnitySiteObjects(scene,height,displayedGround,controls){
 const upper=controls.upper,landing=upper+.012,group=new THREE.Group();
 group.name='Unity / finished-source site objects';
 const o=unityPoint(0,0),p=unityPoint(1,0);group.position.fromArray(o);group.rotation.y=-Math.atan2(p[2]-o[2],p[0]-o[0]);scene.add(group);
 const counts={meshes:0,triangles:0,tables:S.tables.length,seatWalls:S.seatWalls.length,railRuns:4,pavingSurfaces:S.paving.length,retainingWalls:2};
 const materials={
  paving:new THREE.MeshStandardMaterial({color:'#a2a49b',roughness:.94}),
  concrete:new THREE.MeshStandardMaterial({color:'#a7a798',roughness:.93}),
  cap:new THREE.MeshStandardMaterial({color:'#aaa99d',roughness:.85}),
  stone:new THREE.MeshStandardMaterial({color:'#74766f',roughness:1}),
  retainingStone:new THREE.MeshStandardMaterial({color:'#74766f',roughness:1}),
  steel:new THREE.MeshStandardMaterial({color:'#353a37',metalness:.50,roughness:.47}),
  wood:new THREE.MeshStandardMaterial({color:'#a85f30',metalness:0,roughness:.61}),
  woodAlt:new THREE.MeshStandardMaterial({color:'#b36b37',metalness:0,roughness:.62}),
  silver:new THREE.MeshStandardMaterial({color:'#9ca6a6',metalness:.66,roughness:.34}),
  wire:new THREE.MeshStandardMaterial({color:'#77847e',metalness:.4,roughness:.55,transparent:true,opacity:.63})
 };
 // Metric ashlar courses on the tall wall, continuous through every segment.
 materials.retainingStone.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 retainingUV;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nretainingUV=position.xy;');
  shader.fragmentShader='varying vec2 retainingUV;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float row=floor(retainingUV.y/.23);vec2 q=vec2(retainingUV.x/.61+mod(row,2.)*.47,retainingUV.y/.23);
   vec2 b=fract(q);float joint=step(.018,b.x)*step(.034,b.y);
   float shade=.82+.31*fract(sin(dot(floor(q),vec2(13.19,73.31)))*43758.54);
   diffuseColor.rgb*=mix(.58,shade,joint);`);
 };
 // Metric paver grid; shader follows local geometry coordinates and keeps all
 // finish polygons in the same pattern, without loading source photographs.
 materials.paving.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 sitePaver;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsitePaver=position.xz;');
  shader.fragmentShader='varying vec2 sitePaver;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float r=floor(sitePaver.y/.16);vec2 q=vec2(sitePaver.x/.32+mod(r,2.)*.5,sitePaver.y/.16);
   vec2 b=fract(q);float joint=step(.021,b.x)*step(.040,b.y);
   float v=.94+.10*fract(sin(dot(floor(q),vec2(12.98,78.23)))*43758.54);
   diffuseColor.rgb*=mix(.69,v,joint);`);
 };
 const add=(g,m,id)=>{const mesh=new THREE.Mesh(g,materials[m]);mesh.name=id;mesh.userData.feature=mesh.userData.featureId=g.userData.feature=id;mesh.userData.sourcePlan='data/unity/site-object-layout.json';if(/^SR01|^PV04/.test(id))mesh.userData.boundFeature=S.compiledBounds?.feature;mesh.receiveShadow=true;mesh.castShadow=m!=='paving'&&m!=='wire';group.add(mesh);counts.meshes++;counts.triangles+=(g.index?.count??g.attributes.position.count)/3;return mesh;};
 function box(u,v,y,w,h,d,m,id,angle=0){if(!(w>0&&h>0&&d>0))return;const g=new THREE.BoxGeometry(w,h,d);g.rotateY(-angle);g.translate(u,y,v);return add(g,m,id);}
 function beam(a,b,r,m,id){const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),d=vb.clone().sub(va);if(d.length()<1e-6)return;const g=new THREE.CylinderGeometry(r,r,d.length(),7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...va.add(vb).multiplyScalar(.5).toArray());return add(g,m,id);}
 function meshGuard(a,b,base,id,spec={}){
  const du=b[0]-a[0],dv=b[1]-a[1],len=Math.hypot(du,dv),n=Math.ceil(len/(spec.postSpacing??1.6)),h=spec.height??1.02;
  beam([a[0],base+h,a[1]],[b[0],base+h,b[1]],.025,'steel',id+'-top');beam([a[0],base+.12,a[1]],[b[0],base+.12,b[1]],.014,'steel',id+'-bottom');
  for(let j=0;j<=n;j++){const t=j/n;box(a[0]+du*t,a[1]+dv*t,base+h/2,.052,h,.052,'steel',id+'-post');}
  const pitch=spec.pitch??.21;
  for(let x=-.8;x<len;x+=pitch)for(const sign of [-1,1]){
   let l=Math.max(0,x),r=Math.min(len,x+.80);if(r<=l)continue;const y=(s)=>base+.13+(sign===1?(s-x):.80-(s-x));
   beam([a[0]+du*l/len,y(l),a[1]+dv*l/len],[a[0]+du*r/len,y(r),a[1]+dv*r/len],spec.wireRadius??.0032,'wire',id+'-woven-infill');
  }
 }
 const native=(u,v)=>{const [x,,z]=unityPoint(u,v);return displayedGround(x,z);};
 const ground=(u,v)=>{const [x,,z]=unityPoint(u,v);return height(x,z);};
 const inside=(u,v,ring)=>{let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>v)!==(b[1]>v)&&u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;};
 const terraceRing=S.paving[0].ring,collisionSegments=[];
 function paving(ring,y,id){const sh=new THREE.Shape(ring.map(([u,v])=>new THREE.Vector2(u,-v))),g=new THREE.ShapeGeometry(sh);g.rotateX(-Math.PI/2);const pos=g.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,y(pos.getX(i),pos.getZ(i)));g.computeVertexNormals();return add(g,'paving',id);}
 paving(terraceRing,()=>landing,'PV01-finished-upper-terrace');
 for(const s of S.paving.slice(2))paving(s.ring,()=>landing,s.id+'-pavilion-return');
 // A short supported deck overhang preserves the existing passage below the
 // south terrace's inner margin. Earth backing starts beyond that passage.
 const southDeck=S.paving.find(s=>s.id==='PV04');
 if(southDeck){const sh=new THREE.Shape(southDeck.ring.map(([u,v])=>new THREE.Vector2(u,-v))),g=new THREE.ExtrudeGeometry(sh,{depth:.18,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,landing-.19,0);add(g,'concrete','PV04-structural-deck');}
 // The short original west approach stays at its displayed ground; the
 // landing endpoint is explicitly joined without rewriting the route/DEM.
 const approachRing=S.paving[1].ring;
 const approachY=(u,v)=>height.approachY?.(u,v)??Math.max(landing,native(u,v)+.035);
 // Tessellation follows the existing approach grade instead of spanning the
 // entire path with a single sloping triangle.
 for(let u=-52;u<-47.6-1e-5;u+=.4)for(let v=-2.8;v<1.6-1e-5;v+=.4)paving([[u,v],[Math.min(u+.4,-47.6),v],[Math.min(u+.4,-47.6),Math.min(v+.4,1.6)],[u,Math.min(v+.4,1.6)]],approachY,'PV02-west-approach');
 // Three north-row groups remain unchanged. ST01 is the separate south-return
 // group confirmed by the user's road-facing photograph, on its own paving.
 const contact=[];
 for(const t of S.tables){
  const [u,v]=t.uv,base=landing,w=t.size[0],seatDepth=.30,seatOffset=.64,support=t.support??'PV01';
  box(u,v,base+.745,w,.045,.70,'steel',t.id+'-top');
  for(const du of [-.79,.79])box(u+du,v,base+.35,.095,.70,.66,'steel',t.id+'-table-end');
  box(u,v,base+.66,w-.10,.07,.07,'steel',t.id+'-underframe');
  for(const dv of [-seatOffset,seatOffset]){
   for(let slat=0;slat<3;slat++)box(u,v+dv+(slat-1)*.098,base+.445,w,.045,.092,slat===1?'woodAlt':'wood',t.id+'-timber-seat');
   for(const du of [-.79,.79]){box(u+du,v+dv,base+.2125,.095,.425,seatDepth,'steel',t.id+'-bench-end');contact.push({id:t.id,u:u+du,v:v+dv,y:base,support});}
  }
  for(const du of [-.79,.79])contact.push({id:t.id,u:u+du,v,y:base,support});
 }
 // Low seat wall: visible gray stone body, warm cap slabs, fine joints. The
 // cap anchors were inverted on the cap plane rather than on the paving.
 for(const w of S.seatWalls){
  const du=w.b[0]-w.a[0],dv=w.b[1]-w.a[1],len=Math.hypot(du,dv),angle=Math.atan2(dv,du);
  const bottom=Math.min(landing,ground(...w.a)-.05,ground(...w.b)-.05),top=landing+w.height-.075;
  box((w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2,(bottom+top)/2,len,top-bottom,w.width-.045,'stone',w.id+'-stone-core',angle);
  for(let t=0;t<len;t+=.96){const end=Math.min(len,t+.96),mid=(t+end)/2;box(w.a[0]+du*mid/len,w.a[1]+dv*mid/len,landing+w.height-.035,end-t-.012,.07,w.width+.035,'cap',w.id+'-cap',angle);}
  // Individual uneven stone courses on the corridor face, not repeating brick.
  for(let row=0;row<2;row++)for(let t=row*.22;t<len;t+=.54){const end=Math.min(len,t+.54),mid=(t+end)/2,off=w.width/2-.016;box(w.a[0]+du*mid/len-dv/len*off,w.a[1]+dv*mid/len+du/len*off,landing+.094+row*.175,end-t-.018,.157,.035,'stone',w.id+'-stone-course',angle);}
 }
 // The R31 slab is a distinct stone bench beside the dirt shortcut. Its
 // source-camera estimate and clearance correction live in the site data.
 if(S.stoneBench){
  const b=S.stoneBench,angle=b.orientationRadians,du=Math.cos(angle),dv=Math.sin(angle),feet=[-.31,.31].map(t=>[b.uv[0]+du*b.length*t,b.uv[1]+dv*b.length*t]);
  const capY=Math.max(...feet.map(p=>ground(...p)))+b.height,capBottom=capY-b.capThickness;
  box(...b.uv,capY-b.capThickness/2,b.length,b.capThickness,b.width,'stone',b.id+'-slab',angle);
  for(const [i,p]of feet.entries()){const base=ground(...p)-.04;box(...p,(base+capBottom)/2,.24,capBottom-base,b.width*.75,'stone',b.id+'-support-'+i,angle);}
  collisionSegments.push({a:[b.uv[0]-du*b.length/2,b.uv[1]-dv*b.length/2],b:[b.uv[0]+du*b.length/2,b.uv[1]+dv*b.length/2],width:b.width,bottom:Math.min(...feet.map(p=>ground(...p)))-.04,top:capY,id:b.id});
 }
 // Retain the separate below-pavilion wall controls. No slab/solid volume is
 // added below the rest of the suspended connector, preserving the passage.
 const retaining=controls.westRetaining??[];
 for(let i=1;i<retaining.length;i++){
  const a=retaining[i-1],b=retaining[i],bottom=Math.min(a.bottom,b.bottom),top=upper-.22;
  box(-42.6,(a.v+b.v)/2,(bottom+top)/2,.36,top-bottom,b.v-a.v,'concrete','T01-retained-control');
 }
 // Observed north continuation, bounded estimated plan. Toe follows original
 // downslope ground rather than filling the valley to a broad platform.
 const wallPath=S.retaining.extensionUV,wallTop=upper-.22;
 for(let i=1;i<wallPath.length;i++){
  const a=wallPath[i-1],b=wallPath[i],du=b[0]-a[0],dv=b[1]-a[1],len=Math.hypot(du,dv),n=Math.ceil(len/.8),ang=Math.atan2(dv,du);
  for(let j=0;j<n;j++){const t=(j+.5)/n,u=a[0]+du*t,v=a[1]+dv*t,bottom=Math.min(upper+S.finishedGrade.toeRelativeToUpper-.20,ground(u+.2,v)-.20);box(u,v,(wallTop+bottom)/2,len/n+.012,wallTop-bottom,.36,'concrete','T01-estimated-downhill-extension',ang);
   collisionSegments.push({a:[a[0]+du*j/n,a[1]+dv*j/n],b:[a[0]+du*(j+1)/n,a[1]+dv*(j+1)/n],width:.36,bottom,top:wallTop+1.02,id:'T01-RL01'});}
 }
 // The source's long foreground wall retains the SOUTH dining terrace. Its
 // stone body reaches the real outside hill; deck height stays at the adjoining
 // road/upper terrace, with a separate parapet and guard above that deck.
 const sr=S.southRetaining;
 if(sr){
  const raw=(u,v)=>{const [x,,z]=unityPoint(u,v);return (height.native??height)(x,z);};
  const top=landing+sr.parapetHeight,bodyTop=top-sr.capThickness;
  for(let i=1;i<sr.path.length;i++){
   const a=sr.path[i-1],b=sr.path[i],du=b[0]-a[0],dv=b[1]-a[1],len=Math.hypot(du,dv),n=Math.ceil(len/sr.segmentLength),angle=Math.atan2(dv,du);
   for(let j=0;j<n;j++){
    const l=j/n,r=(j+1)/n,t=(l+r)/2,u=a[0]+du*t,v=a[1]+dv*t;
    const bottom=Math.min(landing-.25,raw(u,v+sr.width/2)-sr.toeEmbed,ground(u,v+sr.width/2)-sr.toeEmbed);
    box(u,v,(bottom+bodyTop)/2,len/n+.012,bodyTop-bottom,sr.width,'retainingStone',sr.id+'-retaining-core',angle);
    box(u,v,top-sr.capThickness/2,len/n-.008,sr.capThickness,sr.width+.06,'cap',sr.id+'-cap',angle);
    collisionSegments.push({a:[a[0]+du*l,a[1]+dv*l],b:[a[0]+du*r,a[1]+dv*r],width:sr.width+.06,bottom,top:top+(sr.meshGuard?.height??0),id:sr.id});
   }
  }
  if(sr.meshGuard)for(let i=1;i<sr.path.length;i++)meshGuard(sr.path[i-1],sr.path[i],top,sr.id+'-guard',sr.meshGuard);
  if(sr.closure){
   const {a,b,id}=sr.closure,du=b[0]-a[0],dv=b[1]-a[1],len=Math.hypot(du,dv),n=Math.ceil(len/sr.segmentLength),angle=Math.atan2(dv,du);
   for(let j=0;j<n;j++){
    const l=j/n,r=(j+1)/n,u=a[0]+du*(l+r)/2,v=a[1]+dv*(l+r)/2,bottom=Math.min(landing-.25,ground(u,v)-sr.toeEmbed);
    box(u,v,(bottom+bodyTop)/2,len/n+.012,bodyTop-bottom,sr.width,'retainingStone',id,angle);
    box(u,v,top-sr.capThickness/2,len/n-.008,sr.capThickness,sr.width+.06,'cap',id+'-cap',angle);
    collisionSegments.push({a:[a[0]+du*l,a[1]+dv*l],b:[a[0]+du*r,a[1]+dv*r],width:sr.width+.06,bottom,top:top+(sr.meshGuard?.height??0),id});
   }
  }
  if(sr.meshGuard&&sr.closure)meshGuard(sr.closure.a,sr.closure.b,top,sr.endGuard.id,sr.meshGuard);
  const r=sr.endGuard,a=r.a,b=r.b,du=b[0]-a[0],dv=b[1]-a[1],len=Math.hypot(du,dv),n=Math.ceil(len/1.5);
  if(!sr.meshGuard){
  for(const h of [.12,r.height])beam([a[0],landing+h,a[1]],[b[0],landing+h,b[1]],h===r.height?.025:.015,'steel',r.id+'-rail');
  for(let j=0;j<=n;j++){const t=j/n;box(a[0]+du*t,a[1]+dv*t,landing+r.height/2,r.width,r.height,r.width,'steel',r.id+'-post');}
  collisionSegments.push({a,b,width:r.width,bottom:landing-.1,top:landing+r.height,id:r.id});
  }
 }
 // Thin source-backed continuation beneath the bridge, separate from the
 // retained legacy west control. It never creates a platform across the passage.
 const ret=S.retaining.underBridgeReturn;
 for(let v=ret.v[0];v<ret.v[1];v+=.8){const end=Math.min(v+.8,ret.v[1]),mid=(v+end)/2,bottom=Math.min(upper+S.finishedGrade.toeRelativeToUpper-.2,ground(ret.u+.2,mid)-.2);box(ret.u,mid,(wallTop+bottom)/2,.36,wallTop-bottom,end-v+.01,'concrete','T01-source-underbridge-return');collisionSegments.push({a:[ret.u,v],b:[ret.u,end],width:.36,bottom,top:wallTop,id:'T01-source-underbridge-return'});}
 // Rail stays on the downhill edge EAST of furniture and the facade bed.
 // Fine crossed wires reproduce mesh infill without an opaque panel.
 for(let i=1;i<wallPath.length;i++)meshGuard(wallPath[i-1],wallPath[i],wallTop,'RL01');
 // Short silver rails beside the separate west approach, never across the
 // upper terrace or between the furniture and its clear walking corridor.
 for(const r of S.railings.filter(r=>r.id.startsWith('HR'))){
  const base=(u,v)=>approachY(u,v),a=r.a,b=r.b,n=3;
  beam([a[0],base(...a)+r.height,a[1]],[b[0],base(...b)+r.height,b[1]],.024,'silver',r.id+'-top');
  for(let j=0;j<=n;j++){const t=j/n,u=a[0]+(b[0]-a[0])*t,v=a[1]+(b[1]-a[1])*t,y=base(u,v);beam([u,y,v],[u,y+r.height,v],.02,'silver',r.id+'-post');box(u,v,y+.008,.13,.016,.13,'silver',r.id+'-foot');}
 }
 // Batch repeated members by stable feature ID/material. This keeps the fine
 // rail mesh and approach tessellation from becoming hundreds of draw calls.
 const batches=new Map();for(const mesh of group.children){const key=mesh.name+'|'+mesh.material.uuid;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(mesh);}
 counts.unbatchedMeshes=counts.meshes;
 for(const list of batches.values())if(list.length>1){
  const positions=[],normals=[];for(const mesh of list){const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,ix=g.index;for(let j=0;j<(ix?.count??p.count);j++){const k=ix?ix.getX(j):j;positions.push(p.getX(k),p.getY(k),p.getZ(k));normals.push(n.getX(k),n.getY(k),n.getZ(k));}group.remove(mesh);g.dispose();}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));const mesh=new THREE.Mesh(g,list[0].material);mesh.name=list[0].name;mesh.userData={...list[0].userData};mesh.receiveShadow=true;mesh.castShadow=list[0].castShadow;group.add(mesh);
 }
 counts.meshes=group.children.length;
 const supports=[{id:'PV01',ring:terraceRing.map(([u,v])=>{const [x,,z]=unityPoint(u,v);return [x,z];}),height:landing,kind:'finished-landing-estimate'},{id:'PV02',ring:approachRing.map(([u,v])=>{const [x,,z]=unityPoint(u,v);return [x,z];}),kind:'displayed-ground-approach-estimate'}];
 for(const s of S.paving.slice(2))supports.push({id:s.id,ring:s.ring.map(([u,v])=>{const [x,,z]=unityPoint(u,v);return [x,z];}),height:landing,kind:'finished-landing-estimate'});
 const validation={contactCount:contact.length,allFeetOnPaving:contact.every(p=>{const s=S.paving.find(s=>s.id===p.support);return s&&inside(p.u,p.v,s.ring);}),feet:contact,minimumTopClearance:'Original connector underside remains open; PV04 backing is excluded north of the south glass line.'};
 return {group,counts,supports,validation,collisionSegments,classification:S.classification,sourcePlan:S};
}
