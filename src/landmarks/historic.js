// OSM footprint bases are built by world.js. This file owns their landmark silhouettes.
// All dimensions beyond the OSM footprint/level tags are visually informed estimates.
export const historicStyles = {
  '87658341': {wall:'#a49c8c',roof:'#454849',trim:'#d4c9b3',height:11.6,roofKind:'flat',floorHeight:4.0,windowWidth:1.35,noWindows:true},
  '87658289': {wall:'#984e3c',roof:'#424747',trim:'#d9cdb5',height:10.3,roofKind:'flat',floorHeight:4.0,windowWidth:1.6},
  '981021226': {wall:'#8d4a38',roof:'#4b4a45',trim:'#c8b89c',height:14.8,roofKind:'flat',floorHeight:3.7,windowWidth:1.4},
  '87658306': {wall:'#994e3a',roof:'#4a4a45',trim:'#d4c5ac',height:12.7,roofKind:'flat',floorHeight:4.2,windowWidth:1.55},
  '87658350': {wall:'#98533f',roof:'#494944',trim:'#cbbb9c',height:14.3,roofKind:'flat',floorHeight:3.6,windowWidth:1.4},
  '87658344': {wall:'#945b46',roof:'#50514b',trim:'#c9bca3',height:11.9,roofKind:'flat',floorHeight:3.8,windowWidth:1.7},
  '87658298': {wall:'#855440',roof:'#55544d',trim:'#c6bba5',height:15.6,roofKind:'flat',floorHeight:3.8,windowWidth:1.6},
};

const A = -0.145;
const HALF_PI = Math.PI * .5;

// Rotate a facade-local point with exactly the same Y convention as Three.js.
function frame(b, angle=A) {
  const c=Math.cos(angle), s=Math.sin(angle), g=Number.isFinite(b.ground)?b.ground:0;
  const ring=b.points.map(([x,z])=>[(x-b.x)*c-(z-b.z)*s,(x-b.x)*s+(z-b.z)*c]);
  return {g,angle,ring,point(u,v){return [b.x+u*c+v*s,b.z-u*s+v*c];}};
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
function roundPlate(ctx,f,u,y,v,r,mat) {
  // A 28-strip disk needs only the shared box primitive and makes a round clock
  // silhouette without adding a new material, helper, texture, or geometry dependency.
  const [x,z]=f.point(u,v),step=2*r/28;
  for(let i=0;i<28;i++) {
    const dy=-r+(i+.5)*step,width=2*Math.sqrt(Math.max(0,r*r-dy*dy));
    ctx.box(x,f.g+y+dy,z,width,step+.004,.08,mat,f.angle);
  }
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
  const f=frame(b);
  // Long granite hall, cross-gabled west end, and the projecting southeast clock tower.
  localRoof(ctx,f,-.5,11.6,-.8,45.7,19.4,6.2);
  localRoof(ctx,f,-17.1,11.6,-.3,18.7,14.0,5.6,'slate',HALF_PI);
  localBox(ctx,f,-.5,11.4,-.8,46.3,.35,19.9,'stone');
  for(const side of [-1,1]) {
    for(let i=0;i<10;i++) {
      const u=-20+i*4.4;
      if(side>0 && u>11.2 && u<18.5)continue;
      const v=facadeHit(f,u,side);
      if(v===null)continue;
      glazedArch(ctx,f,u,3.65,v,1.45,3.15);
      glazedArch(ctx,f,u,7.95,v,1.45,3.15);
      localBox(ctx,f,u,2.0,v,1.8,.18,.42,'stone');
      localBox(ctx,f,u,6.3,v,1.8,.18,.42,'stone');
    }
  }
  for(const side of [-1,1])for(const v of [-5.5,-1.3,2.9]) {
    const u=facadeHit(f,v,side,0);
    if(u===null)continue;
    glazedArch(ctx,f,u,3.65,v,1.35,3.0,HALF_PI);
    glazedArch(ctx,f,u,7.95,v,1.35,3.0,HALF_PI);
  }
  // Roof dormers break the silhouette instead of adding surface texture.
  for(const u of [-15,-7,1,8])for(const v of [-6.6,6.3]) {
    localBox(ctx,f,u,13.4,v,2.5,2.7,2.8,'stone');
    localRoof(ctx,f,u,14.75,v,3.2,3.6,1.7,'slate',HALF_PI);
    glazedArch(ctx,f,u,13.5,v+(v<0?-1.56:1.56),1.0,1.8);
  }
  // OSM tower notch: x≈68.5, z≈67, offset from the hall's bounding-box center.
  const towerU=14.9,towerV=7.2;
  localBox(ctx,f,towerU,11.55,towerV,6.8,23.1,6.8,'stone');
  for(const y of [4.1,11.4,18.1,23.0])localBox(ctx,f,towerU,y,towerV,7.2,.3,7.2,'trim');
  glazedArch(ctx,f,towerU,3.0,towerV+3.60,3.4,4.9);
  glazedArch(ctx,f,towerU,10.6,towerV+3.60,2.1,4.1);
  glazedArch(ctx,f,towerU,16.5,towerV+3.60,1.7,3.0);
  // A clock readable at a player's normal approach distance; hands show noon.
  roundPlate(ctx,f,towerU,20.65,towerV+3.56,1.28,'dark');
  roundPlate(ctx,f,towerU,20.65,towerV+3.66,1.12,'trim');
  for(let i=0;i<12;i++) {
    const angle=i*Math.PI/6;
    localBox(ctx,f,towerU+Math.sin(angle)*.93,20.65+Math.cos(angle)*.93,towerV+3.75,.09,.12,.06,'dark');
  }
  localBox(ctx,f,towerU,21.05,towerV+3.80,.10,1.04,.06,'dark');
  localBox(ctx,f,towerU,20.92,towerV+3.83,.16,.69,.06,'dark');
  const [tx,tz]=f.point(towerU,towerV);
  ctx.cylinder(tx,f.g+27.0,tz,.6,5.0,8,'slate',4);
  localBox(ctx,f,towerU,31.7,towerV,.12,2.0,.12,'dark');
  // Chimneys on the granite hall's ridge.
  for(const u of [-20,-10,5])localBox(ctx,f,u,17.3,-1.2,1.15,2.5,1.65,'stone');
  entranceSteps(ctx,f,towerU,towerV+4.4,5.4);
}

function washburn(ctx,b) {
  const f=frame(b);
  // The historic shop has a mansard-like slate cap, dormers and an arm-and-hammer tower.
  localBox(ctx,f,8.9,11.2,2.0,15.7,1.8,64.0,'slate');
  localRoof(ctx,f,8.9,12.0,2.0,64,15.7,2.5,'slate',HALF_PI);
  localBox(ctx,f,-4.2,11.2,-20.4,34,1.8,20,'slate');
  localRoof(ctx,f,-4.2,12,-20.4,34,20,2.6);
  for(let i=0;i<6;i++) {
    const v=-24+i*10;
    localBox(ctx,f,16.7,12,v,2.3,2.6,2.4,'brick');
    localRoof(ctx,f,16.7,13.3,v,2.8,3.1,1.6,'slate');
    glazedArch(ctx,f,17.93,12.0,v,1.2,1.9,HALF_PI);
  }
  const u=17.0,v=7.3,[tx,tz]=f.point(u,v);
  ctx.cylinder(tx,f.g+15.8,tz,3.2,3.2,11.0,'brick',8);
  ctx.cylinder(tx,f.g+21.6,tz,3.7,3.7,.5,'trim',8);
  ctx.cylinder(tx,f.g+24.0,tz,1.0,4.0,4.4,'slate',8);
  ctx.cylinder(tx,f.g+27.0,tz,.03,1.1,2.0,'slate',8);
  // Small geometry interpretation of the documented arm-and-hammer weathervane.
  ctx.box(tx,f.g+29,tz,.11,3.0,.11,'dark');
  ctx.box(tx+.65,f.g+29.7,tz,1.6,.15,.15,'dark');
  ctx.box(tx+1.3,f.g+30.05,tz,.18,.8,.18,'dark');
  ctx.box(tx+1.35,f.g+30.5,tz,.68,.25,.26,'dark');
  for(const y of [15.5,19.1])glazedArch(ctx,f,u,y,v+3.28,1.3,2.2);
  glazedArch(ctx,f,u,2.6,v+3.65,3.2,4.5);
  bandEdges(ctx,b,10.25,.3);
}

function salisbury(ctx,b) {
  const f=frame(b);
  // Four-storey granite-and-brick laboratory. Roof divided along the two original wings.
  localRoof(ctx,f,8.5,14.8,0,53,20.5,3.0,'slate',HALF_PI);
  localRoof(ctx,f,-10,14.8,-5,29,28,3.3);
  bandEdges(ctx,b,2.0,.45,'stone');
  bandEdges(ctx,b,10.9,.19,'trim');
  bandEdges(ctx,b,14.65,.42,'trim');
  // Broad arched portal at the west-wing approach.
  glazedArch(ctx,f,-21.4,3.0,-.8,3.6,5.1,HALF_PI);
  localBox(ctx,f,-21.5,6.2,-.8,.48,.7,5.4,'trim');
  for(const u of [-13,-4,6]) {
    localBox(ctx,f,u,16.0,-12.5,2.9,2.0,2.7,'brick');
    localRoof(ctx,f,u,17,-12.5,3.4,3.2,1.6,'slate',HALF_PI);
  }
}

function atwaterKent(ctx,b) {
  bandEdges(ctx,b,1.0,.5,'stone');
  bandEdges(ctx,b,8.3,.22);
  bandEdges(ctx,b,12.65,.4);
  // The plan's south facade runs diagonally; its portal is set square to that facade.
  const f=frame(b,-.499);
  glazedArch(ctx,f,7.5,3.1,19.4,4.7,5.5);
  localBox(ctx,f,7.5,6.5,19.4,6.2,.65,.7,'trim');
  localBox(ctx,f,7.5,10.0,19.0,4.5,4.0,.9,'brick');
  glazedArch(ctx,f,7.5,10.1,19.55,2.5,3.5);
  // Glass-and-metal circulation bay paired with the historical masonry volume.
  localBox(ctx,f,-18.0,5.7,2.6,5.3,11.4,7.0,'glass');
  for(let k=0;k<4;k++)localBox(ctx,f,-18.0,2.8+k*2.8,6.17,5.5,.16,.18,'dark');
  localBox(ctx,f,-18.0,11.7,2.6,6.4,.38,7.8,'trim');
}

function stratton(ctx,b) {
  const f=frame(b);
  bandEdges(ctx,b,2.35,.42,'stone');
  bandEdges(ctx,b,14.1,.4);
  localRoof(ctx,f,0,14.3,.4,39,17.5,2.3,'slate',HALF_PI);
  // Completed 2024: copper-clad four-storey circulation link on the west side.
  localBox(ctx,f,-10.5,7.3,-9.2,5.0,14.6,6.5,'copper');
  localBox(ctx,f,-13.12,7.0,-9.2,.24,12.8,4.9,'glass');
  localBox(ctx,f,-10.5,7.0,-12.58,4.25,12.8,.22,'glass');
  localBox(ctx,f,-10.5,14.8,-9.2,5.7,.40,7.2,'copper');
  for(let i=1;i<4;i++)localBox(ctx,f,-10.5,i*3.65,-12.75,4.5,.16,.20,'dark');
  glazedArch(ctx,f,1.2,3.2,19.1,3.0,4.2);
}

function olin(ctx,b) {
  const f=frame(b);
  bandEdges(ctx,b,11.9,.45);
  // Restrained post-war laboratory volume: horizontal cap, long rows of windows.
  localBox(ctx,f,-7.7,4.8,18,1.15,9.6,15.0,'trim');
  localBox(ctx,f,7.7,4.8,18,1.15,9.6,15.0,'trim');
  localBox(ctx,f,0,2.0,28.0,9.2,3.4,.3,'glass');
  localBox(ctx,f,0,4.05,30.1,13.0,.45,5.0,'trim');
  localBox(ctx,f,-5.4,2.0,31.7,.20,4.0,.20,'dark');
  localBox(ctx,f,5.4,2.0,31.7,.20,4.0,.20,'dark');
  localBox(ctx,f,0,12.55,-16,8.0,1.3,10.0,'dark');
}

function goddard(ctx,b) {
  bandEdges(ctx,b,15.6,.42);
  // Mid-century vertical pale panels distinguish Goddard from the Victorian halls.
  const p=b.points,g=Number.isFinite(b.ground)?b.ground:0;
  for(let i=0;i<p.length;i++) {
    const a=p[i],e=p[(i+1)%p.length],dx=e[0]-a[0],dz=e[1]-a[1],len=Math.hypot(dx,dz);
    if(len<12)continue;
    const count=Math.max(1,Math.floor(len/6.2));
    for(let j=1;j<count;j++) {
      const t=j/count;
      ctx.box(a[0]+dx*t,g+8.1,a[1]+dz*t,.72,14.4,.38,'trim',-Math.atan2(dz,dx));
    }
  }
  const f=frame(b,.59);
  localBox(ctx,f,-8.5,2.0,19.5,9.5,3.6,.3,'glass');
  localBox(ctx,f,-8.5,4.2,20.8,11.0,.42,3.2,'trim');
}

const decorators={
  '87658341':boynton,'87658289':washburn,'981021226':salisbury,
  '87658306':atwaterKent,'87658350':stratton,'87658344':olin,'87658298':goddard,
};

export function decorateHistoric(ctx,landmarks) {
  for(const b of landmarks)decorators[b.id]?.(ctx,b);
}
