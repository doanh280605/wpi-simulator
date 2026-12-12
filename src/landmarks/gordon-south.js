import * as THREE from '../../vendor/three.module.js';
import input from '../../data/gordon/south-facade-r07.json' with {type:'json'};
import contract from '../../data/gordon/south-contract-r07.json' with {type:'json'};
import {compileWallFace} from '../building-pipeline/compiler.js';
import {validateBuildingContract} from '../building-pipeline/contract.js';
import {paint,landmarkMaterials} from './realism-kit.js';

// Thin WPI input adapter. Actual apertures/reveals/panes use the same pinned
// compiler as Unity. Hidden repetitions/depths remain user-directed estimates.
export const gordonSouthInput=input;
export function buildGordonSouth(ctx,b){
 validateBuildingContract(contract,{gordonSouth:input});
 const D=input.continuation,P=D.pattern,[sx,sz]=input.frame.authoringScale;
 const toAuthoring=new THREE.Matrix4().makeScale(1/sx,1,1/sz);
 const datum=b.survey.ground-b.ground,roof=input.historicalRoofNAVD88-datum;
 const sill=roof-P.bottomBelowRoofM,head=roof-P.topBelowRoofM;
 const faces=new Map(input.faces.map(f=>[f.id,f])),chain=[];
 let station=0;
 for(const id of D.faceIdsWestToEast){const f=faces.get(id);chain.push({...f,start:station,end:station+f.length});station+=f.length;}
 const add=(geometry,surface,color,id,kind=0)=>{
  paint(geometry,color,kind);geometry.applyMatrix4(toAuthoring);geometry.userData.feature=id;
  geometry.userData.designStatus='user-directed estimate';geometry.userData.inputFeatureSHA256=input.featureSHA256;
  ctx.add(geometry,landmarkMaterials[surface]);
 };
 const at=s=>{const f=chain.find(f=>s<=f.end+1e-8)??chain.at(-1),t=(s-f.start)/f.length;
  return {x:f.b[0]+(f.a[0]-f.b[0])*t,z:f.b[1]+(f.a[1]-f.b[1])*t,
   normal:f.outwardNormalXZ,angle:-Math.atan2(f.a[1]-f.b[1],f.a[0]-f.b[0])};};
 const box=(s,y,w,h,d,offset,surface,color,id)=>{const q=at(s),g=new THREE.BoxGeometry(w,h,d);
  g.rotateY(q.angle);g.translate(q.x+q.normal[0]*offset,y,q.z+q.normal[1]*offset);add(g,surface,color,id);};
 const emitted=[];
 for(const f of chain){
  const openings=D.bays.filter(o=>o.composition==='recessed dark glazing').flatMap(o=>{
   const lo=Math.max(o.stationRangeM[0],f.start),hi=Math.min(o.stationRangeM[1],f.end);
   return hi-lo>1e-5?[{id:o.id,x:lo-f.start,w:hi-lo,y:sill,h:head-sill}]:[];
  });
  // Reverse the outline segment to match west-to-east stationing; keep its
  // original outward normal and stable face ID. Do not rotate/mirror the plan.
  for(const {geometry,material} of compileWallFace({id:'Gordon-'+f.id,a:f.b,b:f.a,
   bottom:b.foundationBottom??b.ground-.25,top:roof,normal:f.outwardNormalXZ,openings,
   thickness:.30,recess:P.glassRecessM,wall:'wall',glass:'glass',verticalOrigin:b.ground})){
    const surface=material==='glass'?'glass':material==='frame'?'metal':'masonry';
    add(geometry,surface,material==='glass'?'#557b88':material==='frame'?'#303a3d':'#a46650','Gordon-'+f.id,material==='wall'?1:0);
   }
  emitted.push({id:f.id,openingIds:openings.map(o=>o.id)});
 }
 // Continue the retained adjacent roof edge across this replacement face;
 // otherwise its old end caps project above an unfinished south-side join.
 const edge=input.retainedParapet,edgeBase=b.ground+edge.baseAboveBuildingGroundM;
 for(const f of chain){
  const s=(f.start+f.end)/2;
  box(s,edgeBase+edge.brickCenterAboveRoofM,f.length+.05,edge.brickHeightM,edge.brickDepthM,0,'masonry','#944c37','Gordon-'+f.id+'-parapet');
  box(s,edgeBase+edge.capCenterAboveRoofM,f.length+.10,edge.capHeightM,edge.capDepthM,.04,'metal','#8d9085','Gordon-'+f.id+'-cap');
 }
 for(const f of D.fins)box(f.axisStationM,(sill+head)/2,P.finWidthM,head-sill,
  P.finProjectionM,P.finProjectionM/2-.03,'masonry','#d6d2c5',f.id);
 for(const bay of D.bays){
  const [lo,hi]=bay.stationRangeM,mid=(lo+hi)/2;
  if(bay.composition==='pale infill')box(mid,(sill+head)/2,hi-lo,head-sill,.035,.012,'masonry','#c6c7bd',bay.id+'-infill');
  else for(const y of [sill+.03,head-.03])box(mid,y,hi-lo,.06,.08,.025-P.glassRecessM,'metal','#303a3d',bay.id+'-rail');
 }
 b.gordonSouth={revision:7,featureSHA256:input.featureSHA256,roof,sill,head,emitted,
  fins:D.fins.length,bays:D.bays.length,estimated:true};
 return b.gordonSouth;
}
