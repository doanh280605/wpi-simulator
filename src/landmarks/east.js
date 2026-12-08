import * as THREE from '../../vendor/three.module.js';
import {box as physicalBox,quad,beam,prism,paint,landmarkMaterials} from './realism-kit.js';

// Photo-corrected silhouette and opening proportions. Raw survey statistics stay
// on each building; prepareEastBuildings chooses explicit model eave elevations.
export const eastStyles = {
  '87658326': { wall: '#955044', roof: '#484948', trim: '#c9bda3', height: 13.9, roofKind: 'flat', floorHeight: 4.1, windowWidth: 1.95,windowHeight:1.95,windowSill:1.10,windowPeriod:5.5,frameColor:'#d9dcd6' },
  '87658345': { wall: '#974e3f', roof: '#4d4c48', trim: '#dbcfb2', height: 13.32, roofKind: 'flat', floorHeight: 4.0, windowWidth: 1.25,windowHeight:2.55,windowSill:.95,windowPeriod:2.65,frameColor:'#e0ded1' },
  '87658301': { wall: '#9b5744', roof: '#4b4b48', trim: '#cfc6af', height: 12.88, roofKind: 'flat', floorHeight: 3.3, windowWidth: 1.35,windowHeight:2.15,windowSill:.8,windowPeriod:2.95,frameColor:'#e1dfd0' },
  '87658319': { wall: '#b6ad96', roof: '#55554e', trim: '#d2c8af', height: 14.8, roofKind: 'flat', floorHeight: 3.5, windowWidth: 1.05 },
  '988097287': { wall: '#79736c', roof: '#464b49', trim: '#c7c9be', height: 19.2, roofKind: 'flat', floorHeight: 3.6, windowWidth: 2.5, parts: unityParts },
  '87658349': { wall: '#8e5140', roof: '#484847', trim: '#c7b395', height: 6.4, roofKind: 'flat', floorHeight: 20, windowWidth: 1.65,windowHeight:4.4,windowSill:.75,windowPeriod:3.4,frameColor:'#40545b' },
  '87658310': { wall: '#a15845', roof: '#4d514b', trim: '#d0c4aa', height: 8.8, roofKind: 'flat', floorHeight: 4.1, windowWidth: 1.65,windowHeight:2.4,windowSill:1.0,windowPeriod:4.5,frameColor:'#cfd4ce' },
};

const REFINED=new Set(['87658326','87658345','87658301','87658349','87658310']);
function cleanRing(points){
  let ring=points.slice(),change=true;
  while(change&&ring.length>4){change=false;const out=[];
    for(let i=0;i<ring.length;i++){
      const p=ring[(i+ring.length-1)%ring.length],a=ring[i],q=ring[(i+1)%ring.length],dx=q[0]-p[0],dz=q[1]-p[1],len=dx*dx+dz*dz;
      const t=((a[0]-p[0])*dx+(a[1]-p[1])*dz)/(len||1),distance=Math.abs(dx*(a[1]-p[1])-dz*(a[0]-p[0]))/Math.sqrt(len||1);
      if(t>0&&t<1&&distance<.13){change=true;continue;}out.push(a);
    }ring=out;
  }return ring;
}
export function prepareEastBuildings(buildings){
  for(const b of buildings){if(!REFINED.has(String(b.id)))continue;
    b.originalPoints??=b.points;b.points=cleanRing(b.points);
    b.measuredRoofSurface=false;delete b.roofMesh;delete b.roofBoundary;
    b.modelSource='Photo-reviewed roof/massing; raw 2021 survey retained separately';
    if(b.id==='87658301'){b.height=Math.min(13.2,Math.max(12.5,(b.roofTop||17)-4.1));b.roofHeight=4.1;}
    if(b.id==='87658345')b.roofHeight=Math.max(2.6,(b.roofTop||16.35)-b.height);
    if(b.id==='87658326')b.roofHeight=2.8;
    if(b.id==='87658349'){
      b.height=6.4;b.roofHeight=1.0;
      // Current south entrance replaces the middle ordinary window bay. The
      // opening reaches grade; the old raised window sill cannot remain here.
      b.extraOpenings=[...(b.extraOpenings||[]).filter(o=>o.source!=='2026-power-south-door'),{x:50.41,z:32.545,width:2.35,bottom:-.30,top:5.15,source:'2026-power-south-door'}];
    }
    if(b.id==='87658310'){b.height=8.8;b.roofHeight=0;b.customEast=true;}
  }
}

function hip(ctx,cx,y,cz,w,d,rise,angle,color='#58605f'){
  let rotate=0;if(w>d){[w,d]=[d,w];rotate=Math.PI/2;}
  const a=[-w/2,0,-d/2],b=[w/2,0,-d/2],c=[w/2,0,d/2],e=[-w/2,0,d/2];
  const f=[0,rise,-d/2+Math.min(w/2,d*.35)],g=[0,rise,d/2-Math.min(w/2,d*.35)];
  const v=[a,f,b,b,f,g,b,g,c,c,g,e,e,g,f,e,f,a].flat();
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.computeVertexNormals();
  for(let i=0;i<geo.attributes.normal.count;i++)if(geo.attributes.normal.getY(i)<0){const p=geo.attributes.position,j=Math.floor(i/3)*3;const first=[p.getX(j),p.getY(j),p.getZ(j)];p.setXYZ(j,p.getX(j+2),p.getY(j+2),p.getZ(j+2));p.setXYZ(j+2,...first);i=j+2;}
  geo.computeVertexNormals();geo.rotateY(angle+rotate);geo.translate(cx,y,cz);ctx.add(paint(geo,color),landmarkMaterials.metal);
}

function sashBars(ctx,b,style){
  eachEdge(b,e=>{
    if(e.length<=2.1)return;const period=style.windowPeriod||3.5,bays=Math.max(1,Math.floor(e.length/period)),stride=e.length/bays;
    const fh=style.floorHeight,wh=style.windowHeight,sill=style.windowSill;
    for(let f=0;f*fh+sill+wh<b.height-.25;f++)for(let col=0;col<bays;col++){
      const t=(col+.5)/bays,x=e.a[0]+(e.b[0]-e.a[0])*t-e.nx*.04,z=e.a[1]+(e.b[1]-e.a[1])*t-e.nz*.04;
      physicalBox(ctx,x,b.ground+f*fh+sill+wh/2,z,.055,wh,.12,'metal',style.frameColor,e.angle,0);
    }
  });
}

// Rubin's bay is hollow glass between stone piers, not a stone cylinder with
// transparent overlays. The base building keeps its collision footprint.
export function buildEastCustom(ctx,b,data){
  if(b.id==='87658326'){
    const y=b.ground||0,h=b.height;
    const main=b.points.filter(p=>!(p[0]<112.2&&p[1]>-110&&p[1]<-100));
    ctx.building({...b,points:main,roofMesh:null,roofBoundary:null,measuredRoofSurface:false},eastStyles[b.id]);
    sashBars(ctx,{...b,points:main},eastStyles[b.id]);
    eachEdge({points:main},e=>{
      for(const level of [4.1,8.2,h-.32])physicalBox(ctx,(e.a[0]+e.b[0])/2+e.nx*.04,y+level,(e.a[1]+e.b[1])/2+e.nz*.04,e.length+.03,.15,.16,'masonry','#8d8178',e.angle,0);
      physicalBox(ctx,(e.a[0]+e.b[0])/2+e.nx*.04,y+h+.04,(e.a[1]+e.b[1])/2+e.nz*.04,e.length+.05,.09,.20,'metal','#697074',e.angle,0);
    });
    const cx=110.4,cz=-106.1,angle=-1.09,w=5.0,d=7.3,top=h+.45;
    const T=(x,z,yy)=>[cx+Math.cos(angle)*x+Math.sin(angle)*z,y+yy,cz-Math.sin(angle)*x+Math.cos(angle)*z];
    // Clear, projecting stair enclosure with actual depth, slabs and diagonal
    // stair flights. Its rear brick wall remains several metres behind glass.
    for(const [a,c] of [[[-w/2,-d/2],[w/2,-d/2]],[[w/2,-d/2],[w/2,d/2]],[[w/2,d/2],[-w/2,d/2]],[[-w/2,d/2],[-w/2,-d/2]]]){
      const length=Math.hypot(c[0]-a[0],c[1]-a[1]);
      for(let i=0;i<3;i++)quad(ctx,[T(a[0],a[1],i*top/3+.1),T(c[0],c[1],i*top/3+.1),T(c[0],c[1],(i+1)*top/3-.1),T(a[0],a[1],(i+1)*top/3-.1)],'glass',i%2?'#9ab5c1':'#adc2cc',i>0?1:0);
      for(let k=0;k<=3;k++){const t=k/3;beam(ctx,T(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t,0),T(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t,top),.10,.13,'metal','#56676e');}
      for(let k=0;k<=3;k++)beam(ctx,T(a[0],a[1],k*top/3),T(c[0],c[1],k*top/3),.15,.16,'metal','#738084');
    }
    for(let k=0;k<3;k++){
      const p=T(0,0,k*top/3+.15);physicalBox(ctx,p[0],p[1],p[2],w-.1,.16,d-.1,'masonry','#a0a5a1',angle,0);
      beam(ctx,T(-1.2,-2.3,k*top/3+.4),T(1.2,2.3,(k+1)*top/3-.2),.85,.16,'metal','#647075');
    }
    const rise=2.8,verts=[T(-w/2,-d/2,top),T(0,-d/2,top+rise),T(w/2,-d/2,top),T(w/2,d/2,top),T(0,d/2,top+rise),T(-w/2,d/2,top)];
    for(const tri of [verts.slice(0,3),verts.slice(3,6)]){
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(tri.flat(),3));geo.computeVertexNormals();ctx.add(paint(geo,'#9db8c5',1),landmarkMaterials.glass);
    }
    quad(ctx,[T(-w/2,d/2,top),T(0,d/2,top+rise),T(0,-d/2,top+rise),T(-w/2,-d/2,top)],'metal','#586a72');
    quad(ctx,[T(0,-d/2,top+rise),T(0,d/2,top+rise),T(w/2,d/2,top),T(w/2,-d/2,top)],'metal','#586a72');
    for(const z of [-d/2,d/2])for(const side of [-1,1])beam(ctx,T(side*w/2,z,top),T(0,z,top+rise),.14,.14,'metal','#586a72');
    return true;
  }
  if(b.id!=='87658310')return false;
  const y=b.ground||0;
  const ring=b.points;
  // The first eight source vertices trace the projecting octagon; replace that
  // arc with a chord only for the ordinary low brick wings behind it.
  const main=ring.filter(p=>!(p[0]>-35.5&&p[0]<-21&&p[1]>-79&&p[1]<-66));
  // The photographed plaza wings are broad blank brick walls, not the
  // all-around office-window grid. Keep the existing inferred rear openings
  // unchanged and omit only the source-facing front runs.
  const rearOpenings=[],rearFrames=[];
  eachEdge({points:main},e=>{
    const mx=(e.a[0]+e.b[0])/2,mz=(e.a[1]+e.b[1])/2;
    const plazaFace=(mx<-39&&mz>-80)||(mx>-23&&mz>-105);
    if(plazaFace||e.length<=2.1)return;
    const style=eastStyles[b.id],count=Math.max(1,Math.floor(e.length/style.windowPeriod));
    for(let level=0;level*style.floorHeight+style.windowSill+style.windowHeight<8.55;level++)for(let col=0;col<count;col++){
      const t=(col+.5)/count,x=e.a[0]+(e.b[0]-e.a[0])*t,z=e.a[1]+(e.b[1]-e.a[1])*t;
      const width=Math.min(style.windowWidth,e.length/count-.6),bottom=level*style.floorHeight+style.windowSill,top=bottom+style.windowHeight;
      rearOpenings.push({x,z,width,bottom,top});rearFrames.push({x,z,width,bottom,top,e});
    }
  });
  ctx.building({...b,points:main,height:8.8,openings:rearOpenings,roofMesh:null,roofBoundary:null,measuredRoofSurface:false},eastStyles[b.id]);
  for(const o of rearFrames){
    const e=o.e;
    for(const side of [-1,1])physicalBox(ctx,o.x+e.dx*side*o.width/2-e.nx*.05,y+(o.bottom+o.top)/2,o.z+e.dz*side*o.width/2-e.nz*.05,.065,o.top-o.bottom+.09,.11,'metal','#cfd4ce',e.angle,0);
    for(const h of [o.bottom,(o.bottom+o.top)/2,o.top])physicalBox(ctx,o.x-e.nx*.04,y+h,o.z-e.nz*.04,o.width+.1,.065,.12,'metal','#cfd4ce',e.angle,0);
    physicalBox(ctx,o.x+e.nx*.1,y+o.bottom-.055,o.z+e.nz*.1,o.width+.22,.11,.36,'masonry','#d0c4aa',e.angle,0);
  }
  const oct=[[-23.16,-78.31],[-21.34,-72.49],[-24.46,-67.77],[-29.94,-66.61],[-34.8,-69.57],[-36.0,-75.0],[-32.7,-80.2],[-27.1,-81.4]];
  const cx=-28.6,cz=-73.65;
  prism(ctx,oct,y,.28,'masonry','#b6b0a0');
  for(let i=0;i<8;i++){
    const a=oct[i],c=oct[(i+1)%8],dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx),tx=dx/length,tz=dz/length;
    const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;
    const stone='#b9ae91',white='#d4d5ce';
    for(const s of [-1,1])physicalBox(ctx,mx+tx*s*(length/2-.36),y+5.7,mz+tz*s*(length/2-.36),.72,11.4,.64,'masonry',stone,angle,2);
    physicalBox(ctx,mx,y+11.1,mz,length,1.20,.65,'masonry',stone,angle,2);
    physicalBox(ctx,mx,y+.34,mz,length,.3,.7,'masonry',stone,angle,2);
    const inset=.16,nx=(mx-cx)/Math.hypot(mx-cx,mz-cz),nz=(mz-cz)/Math.hypot(mx-cx,mz-cz);
    const start=[a[0]+tx*.76-nx*inset,a[1]+tz*.76-nz*inset],end=[c[0]-tx*.76-nx*inset,c[1]-tz*.76-nz*inset];
    quad(ctx,[[start[0],y+.5,start[1]],[start[0],y+10.5,start[1]],[end[0],y+10.5,end[1]],[end[0],y+.5,end[1]]],'glass',i%2?'#a5bec7':'#b5c8d0',1);
    physicalBox(ctx,mx-nx*inset,y+5.5,mz-nz*inset,.065,10.1,.12,'metal',white,angle,0);
    for(const level of [.5,1.45,3.7,7.35,9.15,10.5])physicalBox(ctx,mx-nx*inset,y+level,mz-nz*inset,length-1.4,.065,.14,'metal',white,angle,0);
    physicalBox(ctx,mx,y+12.22,mz,length-.3,1.05,.10,'glass','#b9ccd1',angle,1);
    for(const s of [-1,1])physicalBox(ctx,mx+tx*s*(length/2-.20),y+12.22,mz+tz*s*(length/2-.20),.16,1.2,.20,'metal','#d0d1c9',angle,0);
    // Small projecting cap over every tall window is present in the close view.
    physicalBox(ctx,mx+nx*.30,y+10.7,mz+nz*.30,length-.25,.35,1.0,'metal','#767b7c',angle,0);
  }
  for(const h of [3.7,7.35])prism(ctx,oct,y+h,.17,'masonry','#b6b7af');
  prism(ctx,oct,y+12.88,.42,'metal','#727a7b');
  const top=oct.map(p=>[p[0],y+13.3,p[1]]),verts=[];
  for(let i=0;i<8;i++)verts.push(...top[(i+1)%8],...top[i],cx,y+14.25,cz);
  const roof=new THREE.BufferGeometry();roof.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));roof.computeVertexNormals();ctx.add(paint(roof,'#727a7b'),landmarkMaterials.metal);
  // White entry portals connecting the low brick wings and stone bay.
  for(const [x,z,angle] of [[-39,-69.4,-.15],[-20.3,-82.2,-.15]]){
    physicalBox(ctx,x,y+2.5,z,4.1,4.8,.12,'glass','#acbec8',angle,0);
    for(const s of [-1,1])physicalBox(ctx,x+s*2,y+2.5,z,.16,5,.26,'metal','#d4d5ce',angle,0);
    for(const h of [0,2.6,5])physicalBox(ctx,x,y+h,z,4.2,.15,.3,'metal','#d4d5ce',angle,0);
  }
  return true;
}

function archSurround(ctx,x,y,z,width,height,depth,angle,color='#d6d2c5',rise=width/2){
  const r=width/2,cy=height-rise,outer=new THREE.Shape();outer.moveTo(-r-.10,-.06);outer.lineTo(-r-.10,cy);outer.absellipse(0,cy,r+.10,rise+.10,Math.PI,0,true,0);outer.lineTo(r+.10,-.06);outer.closePath();
  const hole=new THREE.Path();hole.moveTo(-r,0);hole.lineTo(r,0);hole.lineTo(r,cy);hole.absellipse(0,cy,r,rise,0,Math.PI,false,0);hole.lineTo(-r,0);hole.closePath();outer.holes.push(hole);
  const geo=new THREE.ExtrudeGeometry(outer,{depth,bevelEnabled:false,curveSegments:10});geo.translate(0,0,-depth/2);geo.rotateY(angle);geo.translate(x,y,z);ctx.add(paint(geo,color),landmarkMaterials.masonry);
}

function clipPlane(points, nx, nz, offset, lower) {
  const output = [], direction = lower ? 1 : -1;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const da = (a[0] * nx + a[1] * nz - offset) * direction;
    const db = (b[0] * nx + b[1] * nz - offset) * direction;
    if (da <= 0) output.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      output.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return output;
}

// Photo-backed three-volume massing, clipped inside the supplied current ring.
// The 0.72 and 0.62 proportions are photo estimates, not LiDAR measurements.
// Parent builds each part with ground + baseOffset and the supplied body height.
function unityParts(b) {
  const ux = 0.9895, uz = 0.1445, vx = -uz, vz = ux;
  const us = b.points.map(p => p[0] * ux + p[1] * uz);
  const vs = b.points.map(p => p[0] * vx + p[1] * vz);
  const uMin = Math.min(...us), uMax = Math.max(...us);
  const vMin = Math.min(...vs), vMax = Math.max(...vs);
  const connectorEnd = uMin + (uMax - uMin) * 0.285;
  const northEnd = vMin + (vMax - vMin) * 0.40;
  const main = clipPlane(b.points, ux, uz, connectorEnd, false);
  const h = Number.isFinite(b.height) && b.height > 0 ? b.height : 19.2;
  return [
    { name: 'Upper-campus connector', points: clipPlane(b.points, ux, uz, connectorEnd, true), height: h * 0.38, baseOffset: h * 0.62 },
    { name: 'Lower north wing', points: clipPlane(main, vx, vz, northEnd, true), height: h * 0.72, baseOffset: 0 },
    { name: 'Main five-floor block', points: clipPlane(main, vx, vz, northEnd, false), height: h, baseOffset: 0 },
  ].filter(p => p.points.length >= 3);
}

// The context batches primitives globally, so hundreds of mullions still share draws.
function eachEdge(building, visit, minimum = 1.2) {
  const points = building.points;
  let signed = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    signed += a[0] * b[1] - b[0] * a[1];
  }
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (length < minimum) continue;
    const sign = signed > 0 ? 1 : -1;
    visit({ a, b, length, dx: dx / length, dz: dz / length,
      nx: sign * dz / length, nz: -sign * dx / length,
      angle: -Math.atan2(dz, dx) });
  }
}

function perimeterBand(ctx, b, y, height, material = 'trim', depth = 0.2) {
  eachEdge(b, e => ctx.box(
    (e.a[0] + e.b[0]) / 2 + e.nx * 0.09, y,
    (e.a[1] + e.b[1]) / 2 + e.nz * 0.09,
    e.length + 0.05, height, depth, material, e.angle,
  ));
}

function edgeGlazing(ctx, a, b, bottom, height, spacing = 2.5) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const length = Math.hypot(dx, dz), angle = -Math.atan2(dz, dx);
  ctx.box((a[0] + b[0]) / 2, bottom + height / 2, (a[1] + b[1]) / 2,
    length, height, 0.22, 'glass', angle);
  const bays = Math.max(1, Math.round(length / spacing));
  for (let i = 0; i <= bays; i++) {
    const t = i / bays;
    ctx.box(a[0] + dx * t, bottom + height / 2, a[1] + dz * t,
      0.13, height + 0.12, 0.34, 'dark', angle);
  }
  for (let y = bottom; y <= bottom + height + 0.1; y += 3.6) {
    ctx.box((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2,
      length, 0.17, 0.34, 'dark', angle);
  }
}

function portal(ctx, x, y, z, angle, width = 3.1, doorMaterial = 'glass') {
  ctx.box(x, y + 1.65, z, width, 3.3, 0.28, doorMaterial, angle);
  const dx = Math.cos(angle), dz = -Math.sin(angle);
  for (const side of [-1, 1]) ctx.box(x + side * (width / 2 + 0.18) * dx,
    y + 1.9, z + side * (width / 2 + 0.18) * dz, 0.32, 3.8, 0.45, 'trim', angle);
  ctx.box(x, y + 3.7, z, width + 0.7, 0.35, 0.45, 'trim', angle);
}

export function decorateEast(ctx, landmarks) {
  const byId = new Map(landmarks.map(b => [String(b.id), b]));
  const find = id => byId.get(id);
  const floor = b => Number.isFinite(b.ground) ? b.ground : 0;
  const heightOf = b => Number.isFinite(b.height) && b.height > 0 ? b.height : eastStyles[b.id].height;

  // Fuller: flat main roof; the pointed silhouette belongs to its glass stair bay.
  {
    const b = find('87658326');
    if (b) {
      const y = floor(b), h = heightOf(b);
      perimeterBand(ctx, b, y + h - 0.45, 0.3);
      perimeterBand(ctx, b, y + 4.1, 0.18);
      const x = b.x - 22.0, z = b.z + 6.0, angle = -1.09;
      const rise = Number.isFinite(b.roofHeight) && b.roofHeight > 0.8 ? Math.min(b.roofHeight, 4) : 2.8;
      ctx.box(x, y + h * 0.51, z, 4.8, h * 1.02, 6.8, 'glass', angle);
      if (!b.measuredRoofSurface) {
        ctx.roof(x, y + h * 1.02, z, 4.8, 6.8, rise, 'dark', angle);
        ctx.roof(x, y + h * 1.02, z, 4.9, 6.15, rise * 0.87, 'glass', angle);
      }
      for (let i = 1; i <= 3; i++) ctx.box(x, y + h * i / 3, z, 5.0, 0.22, 7.0, 'dark', angle);
    }
  }

  // Kaven's real C-shaped plan comes from OSM; limestone courses read at distance.
  {
    const b = find('87658345');
    if (b) {
      const y = floor(b), h = heightOf(b);
      sashBars(ctx,b,eastStyles[b.id]);
      perimeterBand(ctx, b, y + 0.55, 0.55, 'trim', 0.28);
      perimeterBand(ctx, b, y + h - 0.3, 0.42, 'trim', 0.34);
      perimeterBand(ctx, b, y + 4.05, 0.16);
      // Current official courtyard photo: stone pediment in the C-plan recess.
      const x = b.x + 3.7, z = b.z - 3.05, angle = -1.071;
      // The court portal is substantially taller than an ordinary doorway:
      // the reference shows its pediment reaching into the top window row.
      const T=(u,h,n=0)=>[x+Math.cos(angle)*u+Math.sin(angle)*n,y+h,z-Math.sin(angle)*u+Math.cos(angle)*n];
      let q=T(0,3.13,.04);physicalBox(ctx,q[0],q[1],q[2],3.05,4.9,.24,'metal','#35423b',angle,0);
      for(const u of [-1.9,1.9]){q=T(u,3.60,.12);physicalBox(ctx,q[0],q[1],q[2],.68,6.1,.70,'masonry','#d4cbb5',angle,0);}
      for(const [h,w,thick] of [[6.50,4.6,.42],[7.0,5.7,.30]]){q=T(0,h,.12);physicalBox(ctx,q[0],q[1],q[2],w,thick,.85,'masonry','#d4cbb5',angle,0);}
      for(const u of [-.98,0,.98]){q=T(u,3.13,.19);physicalBox(ctx,q[0],q[1],q[2],.07,4.9,.10,'metal','#c5c6b8',angle,0);}
      for(const h of [1.0,3.25,4.7]){q=T(0,h,.19);physicalBox(ctx,q[0],q[1],q[2],3.05,.065,.10,'metal','#c5c6b8',angle,0);}
      for(let i=0;i<4;i++){q=T(0,.08+i*.16,1.85-i*.36);physicalBox(ctx,q[0],q[1],q[2],4.1,.16,.72,'masonry','#b6b1a0',angle,0);}
      if (!b.measuredRoofSurface){
        const c=[180.7,-100.3],a=-.5,U=[Math.cos(a),Math.sin(a)],V=[-Math.sin(a),Math.cos(a)];
        const at=(u,v)=>[c[0]+u*U[0]+v*V[0],c[1]+u*U[1]+v*V[1]];
        for(const [u,v,w,d,rise] of [[-4.1,-1.1,17.6,46.8,b.roofHeight||3.03],[9.95,-16.7,10.5,15.5,2.5],[9.95,15.0,10.5,14.7,2.5]]){const p=at(u,v);hip(ctx,p[0],y+h,p[1],w,d,rise,-a);}
        const sh=new THREE.Shape();sh.moveTo(-2.9,0);sh.lineTo(2.9,0);sh.lineTo(0,1.8);sh.closePath();
        const pediment=new THREE.ExtrudeGeometry(sh,{depth:.6,bevelEnabled:false});pediment.translate(0,0,-.3);pediment.rotateY(angle);pediment.translate(x,y+7.15,z);ctx.add(paint(pediment,'#d4cbb5'),landmarkMaterials.masonry);
        const medallion=new THREE.CylinderGeometry(.35,.35,.10,20);medallion.rotateX(Math.PI/2);medallion.rotateY(angle);q=T(0,7.80,.36);medallion.translate(...q);ctx.add(paint(medallion,'#ece8d7'),landmarkMaterials.masonry);
        // The photographed top courtyard row is round-arched, with slender
        // pale surrounds; normal lower-floor windows stay rectangular.
        for(const v of [-7.0,-4.35,-1.70,.95,3.60,6.25]){const p=at(4.82,v);archSurround(ctx,p[0],y+8.95,p[1],1.25,2.55,.16,angle,'#dcd7c8');}
      }
    }
  }

  // Higgins: pitched hip roofs and the projecting brick front gable are major
  // parts of the actual silhouette, not optional decorative rooftop boxes.
  {
    const b = find('87658301');
    if (b) {
      const y = floor(b), h = heightOf(b);
      sashBars(ctx,b,eastStyles[b.id]);
      perimeterBand(ctx, b, y + h - 0.25, 0.4);
      perimeterBand(ctx, b, y + 0.5, 0.45);
      const a=.147,U=[Math.cos(a),Math.sin(a)],V=[-Math.sin(a),Math.cos(a)],c=[-18.5,-19.6];
      const at=(u,v,yy=0)=>[c[0]+u*U[0]+v*V[0],y+yy,c[1]+u*U[1]+v*V[1]];
      if(!b.measuredRoofSurface){
        for(const [u,v,w,d,rise] of [[-6.3,4.75,32.2,53.5,4.1],[6.3,-22.95,28,14.5,3.3],[15.0,22.9,10.4,14.4,2.6]]){const p=at(u,v,h);hip(ctx,p[0],p[1],p[2],w,d,rise,-a,'#656c65');}
        const tri=[at(-22.6,-2.5,h),at(-22.6,10.5,h),at(-22.6,4,h+4.1)];
        const face=new THREE.BufferGeometry();face.setAttribute('position',new THREE.Float32BufferAttribute(tri.flat(),3));face.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,13,0,6.5,4.1],2));face.computeVertexNormals();ctx.add(paint(face,'#9b5744',1),landmarkMaterials.masonry);
        quad(ctx,[at(-22.6,-2.5,h),at(-22.6,4,h+4.1),at(-6.3,4,h+4.1),at(-6.3,-2.5,h)],'metal','#656c65');
        quad(ctx,[at(-6.3,4,h+4.1),at(-22.6,4,h+4.1),at(-22.6,10.5,h),at(-6.3,10.5,h)],'metal','#656c65');
        const vent=at(-6.3,4,h+4.7);
        physicalBox(ctx,vent[0],vent[1],vent[2],2.25,1.4,3.0,'masonry','#955443',-a,1);
        const cap=at(-6.3,4,h+5.45);physicalBox(ctx,cap[0],cap[1],cap[2],2.5,.18,3.3,'masonry','#bab19b',-a,0);
        for(const u of [-.72,0,.72]){const p=at(-6.3+u,2.43,h+4.74);physicalBox(ctx,p[0],p[1],p[2],.12,1.0,.08,'metal','#3e4848',-a,0);}
        for(const v of [3.72,4.28]){const p=at(-22.75,v,h+1.65);physicalBox(ctx,p[0],p[1],p[2],.075,1.35,.32,'masonry','#d7d0ba',-a,0);}
      }
      const door=at(-22.7,4);
      portal(ctx,door[0],y,door[2],-1.718,2.8,'wood');
      const canopy=at(-23.0,4,4.0);physicalBox(ctx,canopy[0],canopy[1],canopy[2],1.5,.28,4.0,'masonry','#ccc4af',-a,0);
      // The modern stair bay sits at the south end of the west frontage.
      const left=at(-22.4,29.9),right=at(-17.7,29.9);
      quad(ctx,[[left[0],y+.3,left[2]],[right[0],y+.3,right[2]],[right[0],y+h+.4,right[2]],[left[0],y+h+.4,left[2]]],'glass','#9cb8c6',1);
      for(const u of [-22.4,-20.05,-17.7])beam(ctx,at(u,29.95,.2),at(u,29.95,h+.4),.11,.14,'metal','#68777c');
      for(let level=0;level<=h;level+=3.3)beam(ctx,at(-22.4,29.95,level),at(-17.7,29.95,level),.13,.16,'metal','#68777c');
    }
  }

  // Gordon: four-floor concrete library, finely divided curved perimeter.
  {
    const b = find('87658319');
    if (b) {
      const y = floor(b), h = heightOf(b);
      for (const level of [0.45, h * 0.25, h * 0.5, h * 0.75, h - 0.25]) {
        perimeterBand(ctx, b, y + level, level === 0.45 ? 0.6 : 0.32, 'trim', 0.35);
      }
      eachEdge(b, e => {
        const count = Math.max(1, Math.round(e.length / 3));
        for (let i = 1; i <= count; i++) {
          const t = i / (count + 1);
          ctx.box(e.a[0] + (e.b[0] - e.a[0]) * t + e.nx * 0.15,
            y + h / 2,
            e.a[1] + (e.b[1] - e.a[1]) * t + e.nz * 0.15,
            0.3, h - 0.7, 0.34, 'trim', e.angle);
        }
      }, 5);
      portal(ctx, 113.14, y, -20.5, -1.57, 4.2);
      ctx.box(111.6, y + 3.9, -20.5, 3.4, 0.35, 9.4, 'trim');
    }
  }

  // Unity: gray brick masses, narrow street glass spine, suspended west connector.
  {
    const b = find('988097287');
    if (b) {
      const y = floor(b), h = heightOf(b);
      for (const part of unityParts(b)) perimeterBand(ctx, { points: part.points }, y + part.baseOffset + part.height - 0.2, 0.35, 'dark', 0.3);
      // East end on Boynton Street: a narrow glass stair/entry seam, not curtain wall across the brick block.
      edgeGlazing(ctx, [188.31, 31.7], [187.52, 37.25], y + 0.35, h - 0.7, 2.6);
      edgeGlazing(ctx, [185.85, 37.15], [185.38, 40.40], y + h * 0.16, h * 0.66, 3.3);
      // The short upper-campus projection is glass/louvers with open space below.
      edgeGlazing(ctx, [110.08, 35.0], [127.32, 38.75], y + h * 0.63, h * 0.35, 2.8);
      const angle = -Math.atan2(3.75, 17.24);
      for (let i = 0; i < 8; i++) ctx.box(118.7, y + h * (0.66 + i * 0.042), 37.0, 17.6, 0.14, 0.45, 'trim', angle);
      ctx.box(187.3, y + 3.65, 34.3, 3.6, 0.25, 6.2, 'dark', -0.145);
      portal(ctx, 187.75, y, 33.4, -1.715, 4.0);
    }
  }

  // The former Power House is now the Leshin Global Project Center. The July
  // 2026 panorama supersedes the old plant photo: no tall stack, dark frames,
  // modern entrance canopies and the rear metal/glass volume remain visible.
  {
    const b = find('87658349');
    if (b) {
      const y = floor(b), h = heightOf(b);
      perimeterBand(ctx, b, y + h - 0.45, 0.35, 'trim', 0.3);
      // West-facing portal into the industrial building, exterior only.
      physicalBox(ctx,44.0,y+1.55,19.0,2.8,3.1,.16,'glass','#8ca9b6',-1.72,0);
      for(const side of [-1,1])physicalBox(ctx,44.0,y+1.55,19.0+side*1.4,.07,3.2,.22,'metal','#40545b',-1.72,0);
      // July 2026 Freeman panorama shows the current green-gray entrance
      // canopy, absent from the older location photo. Plan/dimensions are
      // photo estimates around the retained west entrance, not surveyed data.
      physicalBox(ctx,43.1,y+3.45,18.87,3.9,.20,1.8,'metal','#657b76',-1.72,0);
      for(const side of [-1,1]){
        const z=19+side*1.45;
        beam(ctx,[43.85,y+3.35,z],[42.3,y+3.35,z-.23],.15,.18,'metal','#40545b');
      }
      // South entrance occupies the middle of five source-visible bays. The
      // true wall aperture is prepared above; two leaves reach the sloping
      // grade, with a glazed transom behind the current canopy.
      const doorX=50.41,doorZ=32.545,doorAngle=-.157,tx=Math.cos(doorAngle),tz=-Math.sin(doorAngle),nx=-.156,nz=.988;
      const front=(u,yy,n=.08)=>[doorX+tx*u+nx*n,y+yy,doorZ+tz*u+nz*n];
      for(const u of [-1.175,0,1.175]){const p=front(u,1.06);physicalBox(ctx,...p,.065,2.725,.14,'metal','#40545b',doorAngle,0);}
      for(const yy of [-.27,2.425]){const p=front(0,yy);physicalBox(ctx,...p,2.42,.07,.14,'metal','#40545b',doorAngle,0);}
      for(const u of [-.17,.17]){const p=front(u,1.1,.18);physicalBox(ctx,...p,.035,.48,.06,'metal','#c0c8c5',doorAngle,0);}
      physicalBox(ctx,doorX+nx*.8,y+3.45,doorZ+nz*.8,4.4,.20,1.8,'metal','#657b76',doorAngle,0);
      for(const side of [-1,1]){const a=front(side*1.7,3.35,-.05),c=front(side*1.7,3.35,1.7);beam(ctx,a,c,.15,.18,'metal','#40545b');}
      // Raised rear stair/service volume: footprint and 2021 roof-height range
      // constrain the current metal/glass tower visible behind the hall.
      physicalBox(ctx,56.95,y+8.6,7.2,9.6,4.4,4.6,'metal','#647c8b',-.15,0);
      physicalBox(ctx,52.1,y+7.45,6.6,.05,7.9,3.6,'glass','#87a7bd',-.15,1);
      // Industrial hall: current broad dark-framed, segmental-arched openings.
      // The older pale-painted framing is no longer the finished condition.
      eachEdge(b,e=>{
        if(e.length<7)return;const bays=Math.max(1,Math.round(e.length/3.4));
        for(let i=0;i<bays;i++){
          const t=(i+.5)/bays,x=e.a[0]+(e.b[0]-e.a[0])*t+e.nx*.15,z=e.a[1]+(e.b[1]-e.a[1])*t+e.nz*.15;
          if(Math.hypot(x-50.41,z-32.545)<1.1)continue; // The current south door replaces this raised-sill window.
          archSurround(ctx,x,y+.75,z,1.65,4.4,.15,e.angle,'#8e5140',.18);
          physicalBox(ctx,x,y+2.9,z,.055,4.15,.18,'metal','#40545b',e.angle,0);
          for(const level of [1.8,2.7,3.6,4.5])physicalBox(ctx,x,y+level,z,1.52,.05,.18,'metal','#40545b',e.angle,0);
        }
      });
    }
  }

  // Rubin: the octagonal bay is stone with tall windows, not an all-glass cylinder.
  {
    const b = find('87658310');
    if (b) {
      const y = floor(b), h = heightOf(b);
      perimeterBand(ctx, b, y + h - 0.28, 0.4, 'stone', 0.28);
      const x = b.x + 9.26, z = b.z + 26.55, radius = 6.2;
      ctx.cylinder(x, y + h / 2, z, radius, radius, h, 'stone', 8);
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * 2 * i / 8 + Math.PI / 8;
        const bx = x + Math.cos(a) * (radius * 0.925), bz = z + Math.sin(a) * (radius * 0.925);
        ctx.box(bx, y + h * 0.40, bz, 3.35, h * 0.73, 0.24, 'glass', Math.PI / 2 - a);
        ctx.box(bx, y + h * 0.87, bz, 3.6, h * 0.075, 0.24, 'glass', Math.PI / 2 - a);
      }
      ctx.cylinder(x, y + h + 0.12, z, radius + 0.35, radius + 0.35, 0.45, 'dark', 8);
    }
  }
}

// Source-oriented eye-level review approaches. Relative elevations account for
// the surveyed slope (e.g. Fuller's camera ground is well above its lower base).
export const eastReview={
  '87658326':{name:'Fuller southwest glass stair',position:[110,9.47,-63],target:[132,7.8,-116]},
  '87658345':{name:'Kaven courtyard entrance',position:[211.4,1.2,-117.1],target:[184.8,7.0,-102.5]},
  '87658301':{name:'Higgins southwest front',position:[-80,2.2,0],target:[-20,9,-20]},
  '87658349':{name:'Power House southwest approach',position:[28,1.2,43],target:[52,3.4,18]},
  '87658310':{name:'Rubin south entry bay',position:[-40,5.2,-52],target:[-28.6,7.5,-73.65]},
};
