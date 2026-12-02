import {BufferGeometry,Float32BufferAttribute} from '../../vendor/three.module.js';
// Footprint bases and measured eave heights belong to the data pipeline.
// Roof/addition shapes below follow the viewed WPI references; missing dimensions remain estimates.
export const historicStyles = {
  '87658341': {wall:'#a49c8c',roof:'#454849',trim:'#d4c9b3',fallbackHeight:11.6,roofKind:'flat',floorHeight:4.0,windowWidth:1.35,noWindows:true},
  '87658289': {wall:'#984e3c',roof:'#424747',trim:'#d9cdb5',fallbackHeight:10.3,roofKind:'flat',floorHeight:4.0,windowWidth:1.6},
  '981021226': {wall:'#8d4a38',roof:'#4b4a45',trim:'#c8b89c',fallbackHeight:14.8,roofKind:'flat',floorHeight:3.7,windowWidth:1.4},
  '87658306': {wall:'#994e3a',roof:'#4a4a45',trim:'#d4c5ac',fallbackHeight:12.7,roofKind:'flat',floorHeight:4.2,windowWidth:1.55},
  '87658350': {wall:'#98533f',roof:'#494944',trim:'#cbbb9c',fallbackHeight:14.3,roofKind:'flat',floorHeight:3.6,windowWidth:1.4},
  '87658344': {wall:'#945b46',roof:'#50514b',trim:'#c9bca3',fallbackHeight:11.9,roofKind:'flat',floorHeight:3.8,windowWidth:1.7},
  '87658298': {wall:'#855440',roof:'#55544d',trim:'#c6bba5',fallbackHeight:15.6,roofKind:'flat',floorHeight:3.8,windowWidth:1.6},
};

const A = -0.145;
const HALF_PI = Math.PI * .5;
const heightOf=b=>Number.isFinite(b.height)&&b.height>0?b.height:historicStyles[b.id].fallbackHeight;
const riseOf=(b,fallback)=>Number.isFinite(b.roofHeight)&&b.roofHeight>=0?b.roofHeight:fallback;

// Rotate a facade-local point with exactly the same Y convention as Three.js.
function frame(b, angle=A) {
  const c=Math.cos(angle), s=Math.sin(angle), g=Number.isFinite(b.ground)?b.ground:0;
  const ring=b.points.map(([x,z])=>[(x-b.x)*c-(z-b.z)*s,(x-b.x)*s+(z-b.z)*c]);
  return {g,h:heightOf(b),measuredRoofSurface:!!b.measuredRoofSurface,angle,ring,point(u,v){return [b.x+u*c+v*s,b.z-u*s+v*c];}};
}
function localMesh(ctx,f,points,faces,mat) {
  const positions=[];
  for(const face of faces)for(const index of face) {
    const p=points[index],[x,z]=f.point(p[0],p[2]);positions.push(x,f.g+p[1],z);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.computeVertexNormals();ctx.add(geometry,mat);
}
function mansard(ctx,f,u,y,v,w,d,rise,inset=2.1,mat='slate') {
  if(f.measuredRoofSurface||rise<=.04)return;
  const ix=Math.min(inset,w*.46),iz=Math.min(inset,d*.46);
  const p=[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2],
    [-w/2+ix,rise,-d/2+iz],[w/2-ix,rise,-d/2+iz],[w/2-ix,rise,d/2-iz],[-w/2+ix,rise,d/2-iz]];
  const points=p.map(([x,h,z])=>[u+x,y+h,v+z]);
  localMesh(ctx,f,points,[[0,4,5],[0,5,1],[1,5,6],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[3,4,0],[4,7,6],[4,6,5]],mat);
}
function roofClock(ctx,f,u,y,v,r,slope) {
  // A circular dial lies in the steep roof face, not on a square wall plaque.
  const up=1/Math.hypot(1,slope),back=-slope*up;
  const disk=(radius,depth,mat)=>{
    const p=[[u,y,v+depth]],faces=[];
    for(let i=0;i<32;i++){const a=i*Math.PI/16;p.push([u+Math.cos(a)*radius,y+Math.sin(a)*radius*up,v+Math.sin(a)*radius*back+depth]);}
    for(let i=0;i<32;i++)faces.push([0,1+i,1+(i+1)%32]);
    localMesh(ctx,f,p,faces,mat);
  };
  disk(r,.05,'dark');disk(r*.86,.08,'trim');
  // Simple noon hands; the body and roofing receive the detail budget in this pass.
  const hand=(width,length)=>{
    const p=[[-width/2,0],[width/2,0],[width/2,length],[-width/2,length]].map(([x,t])=>[u+x,y+t*up,v+t*back+.11]);
    localMesh(ctx,f,p,[[0,1,2],[0,2,3]],'dark');
  };
  hand(.10,r*.73);hand(.17,r*.46);
}
// Intersect a facade-local ray with the actual footprint, including its small setbacks.
// axis=1 scans v at a fixed u; axis=0 scans u at a fixed v.
function facadeHit(f,fixed,side,axis=1) {
  const cross=1-axis,hits=[];
  for(let i=0;i<f.ring.length;i++) {
    const a=f.ring[i],b=f.ring[(i+1)%f.ring.length],delta=b[cross]-a[cross];
    if(Math.abs(delta)<1e-6)continue;
    const t=(fixed-a[cross])/delta;
    if(t>=-1e-6&&t<=1+1e-6)hits.push(a[axis]+(b[axis]-a[axis])*t);
  }
  if(!hits.length)return null;
  return (side>0?Math.max(...hits):Math.min(...hits))+side*.20;
}
function localBox(ctx,f,u,y,v,w,h,d,mat='trim') {
  const [x,z]=f.point(u,v);ctx.box(x,f.g+y,z,w,h,d,mat,f.angle);
}
function localRoof(ctx,f,u,y,v,w,d,h,mat='slate',turn=0) {
  if(f.measuredRoofSurface||h<=.04)return;
  const [x,z]=f.point(u,v);ctx.roof(x,f.g+y,z,w,d,h,mat,f.angle+turn);
}
function localArch(ctx,f,u,y,v,w,h,d,mat='trim',turn=0) {
  const [x,z]=f.point(u,v);ctx.arch(x,f.g+y,z,w,h,d,mat,f.angle+turn);
}
function glazedArch(ctx,f,u,y,v,w,h,turn=0) {
  // Fill the actual arched opening, not its bounding rectangle. The plate sits behind
  // the projecting surround and safely in front of the footprint wall.
  const radius=w/2,inner=Math.max(.1,radius-.195),spring=y+h/2-radius;
  const [x,z]=f.point(u,v),ry=f.angle+turn;
  ctx.box(x,f.g+y-radius/2,z,inner*2,h-radius+.03,.10,'dark',ry);
  for(let i=0;i<6;i++) {
    const dy=(i+.5)*inner/6,width=2*Math.sqrt(Math.max(0,inner*inner-dy*dy));
    ctx.box(x,f.g+spring+dy,z,width,inner/6+.015,.10,'dark',ry);
  }
  localArch(ctx,f,u,y,v,w,h,.24,'trim',turn);
}
function bandEdges(ctx,b,y,thickness=.22,mat='trim') {
  const p=b.points,g=Number.isFinite(b.ground)?b.ground:0;
  for(let i=0;i<p.length;i++) {
    const a=p[i],c=p[(i+1)%p.length],dx=c[0]-a[0],dz=c[1]-a[1];
    const length=Math.hypot(dx,dz);if(length<.8)continue;
    ctx.box((a[0]+c[0])*.5,g+y,(a[1]+c[1])*.5,length+.12,thickness,.35,mat,-Math.atan2(dz,dx));
  }
}
function entranceSteps(ctx,f,u,v,width=5) {
  // Low plinths stay within 75 cm of the ground; they are scenery, not a new collision wall.
  for(let i=0;i<3;i++)localBox(ctx,f,u,.10+i*.14,v-i*.43,width,.20+i*.28,1.5-i*.35,'stone');
}

function boynton(ctx,b) {
  const f=frame(b),h=f.h,rise=riseOf(b,6.2),level=h/11.6;
  // Viewed front/rear photos show the long steep gable plus the broad west cross-gable.
  localRoof(ctx,f,-.5,h,-.8,45.7,19.4,rise);
  localRoof(ctx,f,-17.1,h,-.3,18.7,14.0,rise*.90,'slate',HALF_PI);
  if(!b.measuredRoofSurface)localBox(ctx,f,-.5,h-.2,-.8,46.3,.35,19.9,'stone');
  for(const side of [-1,1]) {
    for(let i=0;i<10;i++) {
      const u=-20+i*4.4;
      if(side>0 && u>11.2 && u<18.5)continue;
      const v=facadeHit(f,u,side);
      if(v===null)continue;
      // The viewed lower two storeys have rectangular sashes; the Gothic arch is at roof level.
      for(const y of [3.65,7.95]) {
        localBox(ctx,f,u,y*level,v,1.35,3.05*level,.13,'glass');
        localBox(ctx,f,u,(y-1.64)*level,v,1.8,.18,.42,'stone');
      }
    }
  }
  for(const side of [-1,1])for(const v of [-5.5,-1.3,2.9]) {
    const u=facadeHit(f,v,side,0);if(u===null)continue;
    const [x,z]=f.point(u,v);
    for(const y of [3.65,7.95])ctx.box(x,f.g+y*level,z,.13,3.0*level,1.35,'glass',f.angle);
  }
  // The point-cloud surface owns all roof/dormer/tower massing when supplied.
  // Attaching a clock to the measured tower face is deferred with the detail pass.
  if(b.measuredRoofSurface)return;
  // Front gabled stone dormers and rear small pale dormers differ in the actual photographs.
  for(const u of [-12,-5,2,8]) {
    const v=7.25;
    localBox(ctx,f,u,h+rise*.28,v,3.25,rise*.56,2.8,'stone');
    localRoof(ctx,f,u,h+rise*.56,v,3.5,3.8,rise*.34,'stone',HALF_PI);
    glazedArch(ctx,f,u,h+rise*.30,v+1.55,1.65,Math.max(1.5,rise*.52));
  }
  for(const u of [-16,-9,-2,5,12]) {
    localBox(ctx,f,u,h+rise*.24,-7.2,2.2,rise*.48,2.7,'trim');
    localRoof(ctx,f,u,h+rise*.48,-7.2,2.5,3.1,rise*.16,'slate',HALF_PI);
    localBox(ctx,f,u,h+rise*.24,-8.7,1.25,Math.max(1.3,rise*.37),.13,'glass');
  }
  // Granite tower supports a steep square slate roof; its clock sits in that roof face.
  const towerU=14.9,towerV=7.2;
  const towerBody=Number.isFinite(b.towerHeight)?b.towerHeight:h*1.77;
  const towerRise=Number.isFinite(b.towerRoofHeight)?b.towerRoofHeight:7.5;
  localBox(ctx,f,towerU,towerBody/2,towerV,6.8,towerBody,6.8,'stone');
  for(const y of [h*.35,h*.98,towerBody-.15])localBox(ctx,f,towerU,y,towerV,7.2,.3,7.2,'trim');
  glazedArch(ctx,f,towerU,2.9,towerV+3.60,3.4,4.9);
  for(const du of [-1.8,0,1.8])glazedArch(ctx,f,towerU+du,towerBody-3.0,towerV+3.60,1.1,3.5);
  mansard(ctx,f,towerU,towerBody,towerV,7.7,7.7,towerRise,3.5);
  const clockY=towerBody+towerRise*.39;
  const clockV=towerV+3.85-3.5*.39;
  roofClock(ctx,f,towerU,clockY,clockV,1.33,3.5/towerRise);
  localBox(ctx,f,towerU,towerBody+towerRise+1.0,towerV,.10,2.0,.10,'dark');
  for(const u of [-20,-10,5])localBox(ctx,f,u,h+rise*.92,-1.2,1.15,2.2,1.65,'stone');
  entranceSteps(ctx,f,towerU,towerV+4.4,5.4);
}

function washburn(ctx,b) {
  const f=frame(b),h=f.h,rise=riseOf(b,4.4);
  // Viewed west facade: two brick storeys, a steep mansard with a flat upper deck,
  // and a lower flat-roofed west extension. Do not cover that extension with a giant gable.
  mansard(ctx,f,9.1,h,.5,14.7,66.3,rise,2.2);
  bandEdges(ctx,b,h-.1,.3);
  if(b.measuredRoofSurface)return;
  for(let i=0;i<6;i++) {
    const v=-26+i*10;
    localBox(ctx,f,14.65,h+rise*.43,v,2.2,rise*.76,2.2,'trim');
    localRoof(ctx,f,14.65,h+rise*.81,v,2.4,2.6,.65,'trim');
    const [x,z]=f.point(15.9,v);
    ctx.box(x,f.g+h+rise*.43,z,.13,Math.max(1.4,rise*.60),1.15,'glass',f.angle);
  }
  // Octagonal tower follows the projecting bay, rather than a new rectangular wing.
  const u=17.0,v=8.3,[tx,tz]=f.point(u,v);
  const towerBase=h+rise*.6,towerBody=Number.isFinite(b.towerHeight)?b.towerHeight:h+rise+5.4;
  ctx.cylinder(tx,f.g+(towerBase+towerBody)/2,tz,3.2,3.2,towerBody-towerBase,'brick',8);
  ctx.cylinder(tx,f.g+towerBody+.15,tz,3.7,3.7,.3,'trim',8);
  ctx.cylinder(tx,f.g+towerBody+2.3,tz,.8,3.8,4.3,'slate',8);
  ctx.cylinder(tx,f.g+towerBody+5.0,tz,.03,.85,1.4,'slate',8);
  ctx.box(tx,f.g+towerBody+6.8,tz,.11,2.2,.11,'dark');
  ctx.box(tx+.65,f.g+towerBody+7.35,tz,1.6,.15,.15,'dark');
  ctx.box(tx+1.3,f.g+towerBody+7.65,tz,.18,.65,.18,'dark');
  ctx.box(tx+1.35,f.g+towerBody+8.1,tz,.68,.25,.26,'dark');
  glazedArch(ctx,f,u,towerBody-2.1,v+3.3,1.3,2.2);
}

function salisbury(ctx,b) {
  const h=heightOf(b);
  // The actual whole-building WPI photograph shows a flat parapet on both wings.
  // The previous pitched roofs and invented dormers were unsupported and are removed.
  bandEdges(ctx,b,2.0,.45,'stone');
  bandEdges(ctx,b,h*.74,.19,'trim');
  bandEdges(ctx,b,h-.12,.42,'brick');
  const f=frame(b),u=facadeHit(f,-.8,-1,0);
  if(u!==null)glazedArch(ctx,f,u,3.0,-.8,3.6,5.1,HALF_PI);
}

function atwaterKent(ctx,b) {
  const f=frame(b,-.499),h=f.h;
  bandEdges(ctx,b,1.0,.5,'stone');
  bandEdges(ctx,b,h-.12,.3,'brick');
  // Viewed entry addition: large flat brick mass, a tall recess, and a full-height
  // glazed side wall. Earlier small glass box was inside the footprint and in the wrong place.
  const front=facadeHit(f,3,1);
  if(front!==null) {
    glazedArch(ctx,f,3,h*.43,front,4.8,h*.77);
    localBox(ctx,f,-.3,h*.87,front,29,.8,.14,'glass');
  }
  const side=-20.03;
  localBox(ctx,f,side,h*.49,11.5,.16,h*.96,28,'glass');
  for(const v of [-1.5,4.0,9.5,15.0,20.5,25.0])localBox(ctx,f,side-.05,h*.49,v,.22,h*.98,.14,'dark');
  for(const y of [h*.28,h*.55,h*.79])localBox(ctx,f,side-.05,y,11.5,.22,.14,28,'dark');
  // Older-wing roof elevations require separate measured parts; do not invent new masses.
}

function stratton(ctx,b) {
  const f=frame(b),h=f.h;
  bandEdges(ctx,b,2.35,.42,'stone');
  bandEdges(ctx,b,h-.15,.4,'brick');
  // The 2024/2025 photographs show the copper/glass connection in the NORTHWEST
  // notch between Stratton and the lower Project Center, not beside Stratton's west wall.
  const u=-6.2,v=-18.25,linkHeight=h+.8,copper='#b77950';
  localBox(ctx,f,u,linkHeight/2,v,4.5,linkHeight,7.25,copper);
  localBox(ctx,f,-8.58,h*.46,v,.18,h*.85,6.4,'glass');
  localBox(ctx,f,-8.70,h*.26,v,.14,.20,6.5,'dark');
  localBox(ctx,f,-8.70,h*.66,v,.14,.20,6.5,'dark');
  localBox(ctx,f,u,linkHeight+.15,v,4.8,.30,7.55,copper);
  // The low connector bay steps down to the neighboring historic Project Center.
  localBox(ctx,f,u,h*.45,-22.9,4.5,h*.90,2.1,copper);
  localBox(ctx,f,u,h*.39,-24.03,3.9,h*.66,.16,'glass');
}

function olin(ctx,b) {
  const f=frame(b),h=f.h,rise=riseOf(b,3.3);
  // Actual WPI image: Georgian brick hall, pitched roof and a central brick pediment.
  // Remove the invented modern canopy, full-height pale piers and roof plant box.
  mansard(ctx,f,-.1,h,.1,21.7,66.6,rise,9.6);
  const entryV=4.5,front=facadeHit(f,entryV,-1,0);
  if(front!==null) {
    localRoof(ctx,f,-.1,h,entryV,22.5,23,rise,'slate');
    localRoof(ctx,f,front-.05,h,entryV,.28,23,rise,'brick');
    glazedArch(ctx,f,front-.2,2.8,entryV,3.0,4.3,HALF_PI);
  }
  bandEdges(ctx,b,h-.1,.32,'trim');
}

function goddard(ctx,b) {
  const h=heightOf(b);
  // Preserve its real flat-roofed 1965 mass and measured height. No Gothic additions.
  bandEdges(ctx,b,h-.12,.42);
  const p=b.points,g=Number.isFinite(b.ground)?b.ground:0;
  for(let i=0;i<p.length;i++) {
    const a=p[i],e=p[(i+1)%p.length],dx=e[0]-a[0],dz=e[1]-a[1],len=Math.hypot(dx,dz);
    if(len<12)continue;
    const count=Math.max(1,Math.floor(len/6.2));
    for(let j=1;j<count;j++) {
      const t=j/count;
      ctx.box(a[0]+dx*t,g+h*.52,a[1]+dz*t,.72,h*.92,.38,'trim',-Math.atan2(dz,dx));
    }
  }
}

const decorators={
  '87658341':boynton,'87658289':washburn,'981021226':salisbury,
  '87658306':atwaterKent,'87658350':stratton,'87658344':olin,'87658298':goddard,
};

export function decorateHistoric(ctx,landmarks) {
  for(const b of landmarks)decorators[b.id]?.(ctx,b);
}
