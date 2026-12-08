// Unity-only finished-entry interpretation. The 2021 DEM predates completion.
// These are estimated sill/landing controls tied to existing OSM endpoints,
// not surveyed 2026 elevations. Never change the source DEM or way vectors.
import {inside,segmentDistance} from '../physics.js';
import L from './unity-layout.json' with {type:'json'};
const ORIGIN=[150,30],U=[.9895,.1445],V=[-.1445,.9895];
const local=p=>[(p[0]-150)*U[0]+(p[1]-30)*U[1],(p[0]-150)*V[0]+(p[1]-30)*V[1]];
function clip(points,axis,value,less=true){
 const out=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],av=local(a)[axis],bv=local(b)[axis],da=(av-value)*(less?1:-1),db=(bv-value)*(less?1:-1);
  if(da<=0)out.push(a);
  if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
 }return out;
}
function ribbon(points,width){
 const left=[],right=[];
 for(let i=0;i<points.length;i++){
  const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz),x=-dz/n*width/2,z=dx/n*width/2;
  // Cap beyond the terminal coordinate so the exact door/junction is covered.
  const cap=i===0?-.40:i===points.length-1?.40:0,px=points[i][0]+dx/n*cap,pz=points[i][1]+dz/n*cap;
  left.push([px+x,pz+z]);right.push([px-x,pz-z]);
 }return [...left,...right.reverse()];
}

export function prepareUnitySite(data,terrain){
 const b=data.buildings.find(b=>b.id==='988097287');if(!b)return null;
 const upperPath=data.paths.find(p=>p.id==='1019764625'),lowerPath=data.paths.find(p=>p.id==='1020328368');
 if(!upperPath||!lowerPath)throw Error('Unity entrance source ways are missing.');
 const upper=Math.max(...upperPath.points.map(p=>terrain(...p)))+.060;
 const lower=terrain(...lowerPath.points[0])+.060;
 b.unityLevels={upper,lower,upperDoor:[...upperPath.points[0]],lowerDoor:[...lowerPath.points[0]],
  source:'Original OSM level-4/level-0 corridor joins + historical NAVD88 terrain; finished sills estimated, not surveyed',
  datum:terrain.datum};
 // A west abutment is visible in the connector photograph. Its buried toe is
 // estimated from the existing slope two metres east, not a new terrain fit.
 const point=(u,v)=>[150+U[0]*u+V[0]*v,30+U[1]*u+V[1]*v];
 b.unityLevels.westRetaining=[-8,-4.1,0,5,10.3].map(v=>({v,top:upper-.22,
  bottom:Math.min(upper-.34,terrain(...point(-42.6,v)),terrain(...point(-40.6,v)))-.12}));
 // Keep the original footprint and provenance. Only collision volumes describe
 // the recessed lower vestibule and the independently elevated connector.
 const main=clip(b.points,0,-20.74,false),bridge=clip(b.points,0,-20.74),door=local(lowerPath.points[0]),top=lower+3.0;
 b.collisionVolumes=[
  {points:main,minHeight:top-b.ground,maxHeight:lower+L.levels.highRoofAboveLower+.15-b.ground},
  {points:clip(main,0,door[0]),minHeight:b.foundationBottom-b.ground,maxHeight:top-b.ground},
  {points:clip(clip(main,0,door[0],false),1,L.glazing.vNorth),minHeight:b.foundationBottom-b.ground,maxHeight:top-b.ground},
  {points:clip(clip(main,0,door[0],false),1,5.448,false),minHeight:b.foundationBottom-b.ground,maxHeight:top-b.ground},
  {points:bridge,minHeight:upper-.22-b.ground,maxHeight:upper+L.connector.primaryHeightEstimate+.15-b.ground}
 ].filter(v=>v.points.length>=3);
 for(let i=1;i<b.unityLevels.westRetaining.length;i++){
  const a=b.unityLevels.westRetaining[i-1],c=b.unityLevels.westRetaining[i];
  b.collisionVolumes.push({points:[point(-42.78,a.v),point(-42.42,a.v),point(-42.42,c.v),point(-42.78,c.v)],
   minHeight:Math.min(a.bottom,c.bottom)-b.ground,maxHeight:upper-.22-b.ground});
 }
 b.collisionSource=b.unityLevels.source+'; lower vestibule opening follows its source route, roof footprint unchanged';
 for(const [path,upperLanding]of [[upperPath,true],[lowerPath,false]]){
  const elevations=path.points.map(p=>(upperLanding?upper:terrain(...p)+.060)+terrain.datum-.045);
  data.groundSurfaces.push({material:'concrete',layer:path.layer,ring:ribbon(path.points,path.renderWidth||path.width),holes:[],
   support:{id:'unity-entry-'+path.id,kind:'ramp',mode:'navd88-profile',rails:false,points:path.points.map(p=>[...p]),elevations,
    source:b.unityLevels.source,accuracy:'Estimated finished entry, preserves source horizontal geometry; not an as-built survey'}});
 }
 return b.unityLevels;
}

// The common fallback assumes paving +.045m. Below Unity's connector there
// is bare rendered soil at -.05m instead. Follow the visible material within
// this pilot only; explicit landings, stairs and elevated levels take priority.
export function makeUnityWalkingHeight(data,terrain,support){
 const b=data.buildings.find(b=>b.id==='988097287');if(!b)return support;
 const xs=b.points.map(p=>p[0]),zs=b.points.map(p=>p[1]),bounds=[Math.min(...xs)-15,Math.min(...zs)-15,Math.max(...xs)+15,Math.max(...zs)+15];
 const surfaces=data.groundSurfaces.map(s=>{
  const xs=s.ring.map(p=>p[0]),zs=s.ring.map(p=>p[1]);return {s,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
 }).filter(({box:a})=>a[0]<=bounds[2]&&a[2]>=bounds[0]&&a[1]<=bounds[3]&&a[3]>=bounds[1]);
 return (x,z,previousY=null)=>{
  const y=support(x,z,previousY);
  if(x<bounds[0]||x>bounds[2]||z<bounds[1]||z>bounds[3])return y;
  const base=terrain(x,z);if(Math.abs(y-base-.045)>1e-7)return y;
  if(!inside(x,z,b.points)&&!b.points.some((p,i)=>segmentDistance(x,z,p,b.points[(i+1)%b.points.length])<15))return y;
  let offset=-.05;
  for(const {s,box:a}of surfaces){
   if(x<a[0]||x>a[2]||z<a[1]||z>a[3]||!inside(x,z,s.ring)||s.holes.some(r=>inside(x,z,r)))continue;
   if(s.support)return y;
   offset=Math.max(offset,s.material==='grass'?.012:s.material==='mulch'?.018:.045);
  }
  return Math.max(base+offset,terrain.soilHeight?.(x,z)??-Infinity);
 };
}
