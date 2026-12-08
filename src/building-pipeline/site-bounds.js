import {carve} from '../../vendor/harvard/facade-clipping.js';

// Shared negative-space adapter. The pinned Harvard signed half-plane kernel
// interpolates all coordinates. A reviewed extent binds wall, cap, guard,
// paving/deck, support, earth backing and collision before any are emitted.
export function boundSiteAssembly({wall:sourceWall,court:sourceCourt,rule}){
 const wall=structuredClone(sourceWall),court=structuredClone(sourceCourt);
 if(wall.id!==rule.wall||court?.id!==rule.court)throw Error('Unknown bounded site assembly');
 const [a,b]=wall.path;
 // Keep the outside of the cap inside the reviewed boundary as well.
 const stop=rule.uphillMaxU-(wall.width+.06)/2;
 if(!(a[0]<stop&&stop<b[0]))throw Error('Wall stop does not trim this assembly');
 const t=(stop-a[0])/(b[0]-a[0]),end=a.map((v,i)=>v+(b[i]-v)*t);
 wall.path=[a,end];
 wall.closure={...wall.closure,a:end,b:[stop,rule.localJoinV]};
 wall.endGuard={...wall.endGuard,a:end,b:[stop,rule.localJoinV]};
 const lo=Math.min(...court.ring.map(p=>p[0]))-1,vs=court.ring.map(p=>p[1]),v0=Math.min(...vs)-1,v1=Math.max(...vs)+1;
 court.ring=carve(court.ring,[[lo,v0],[stop,v0],[stop,v1],[lo,v1]]);
 return {wall,court,bounds:{feature:rule.id,wallEnd:end,outerMaxU:rule.uphillMaxU,upstream:'pinned facade-clipping::carve',classification:rule.classification}};
}

// Split grade triangles at the SAME backing bounds before sampling heights.
// Without these cuts, interpolation across a coarse triangle can carry uphill
// fill past a correctly bounded height callback into protected air.
export function splitPlanAtU(polygon,cuts){
 let pieces=[polygon];
 for(const cut of cuts){const next=[];for(const p of pieces){
  const us=p.map(q=>q[0]);if(Math.max(...us)<=cut||Math.min(...us)>=cut){next.push(p);continue;}
  const vs=p.map(q=>q[1]),lo=Math.min(...us)-1,v0=Math.min(...vs)-1,v1=Math.max(...vs)+1,outside=[];
  const inside=carve(p,[[lo,v0],[cut,v0],[cut,v1],[lo,v1]],outside);
  if(inside.length>=3)next.push(inside);next.push(...outside);
 }pieces=next;}
 return pieces;
}

// Triangle/prism intersection, including faces whose vertices all lie outside
// the protected footprint. The same kernel retains interpolated Y at cuts.
export function triangleInOpenVolume(triangle,volume){
 let p=carve(triangle,volume.plan);
 if(p.length<3)return [];
 // Clip in U/Y too, preserving V as the interpolated third coordinate.
 const u=p.map(q=>q[0]),lo=Math.min(...u)-1,hi=Math.max(...u)+1;
 p=carve(p.map(([u,v,y])=>[u,y,v]),[[lo,volume.minY],[hi,volume.minY],[hi,volume.maxY],[lo,volume.maxY]]);
 return p.map(([u,y,v])=>[u,v,y]);
}

export function validateOpenVolumes({triangles,volumes,floorHeight=()=>-Infinity,tolerance=.03}){
 const violations=[];
 for(const {feature,points}of triangles)for(const volume of volumes){
  const p=triangleInOpenVolume(points,volume);if(p.length<3)continue;
  // Subsample long edges so a broad fill triangle cannot hide behind low
  // vertices. The floor is independent source/native grade, never new fill.
  const samples=[...p,p.reduce((a,q)=>a.map((v,i)=>v+q[i]/p.length),[0,0,0])];
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.25);for(let j=1;j<n;j++)samples.push(a.map((v,k)=>v+(b[k]-v)*j/n));}
  const hit=samples.find(([u,v,y])=>y>floorHeight(u,v)+tolerance);
  if(hit)violations.push({volume:volume.id,feature,point:hit});
 }
 return {pass:violations.length===0,violations};
}
