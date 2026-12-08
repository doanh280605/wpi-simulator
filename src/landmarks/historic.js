import {BufferGeometry,Float32BufferAttribute,Shape,Path,ShapeGeometry,ExtrudeGeometry,CylinderGeometry} from '../../vendor/three.module.js';
import {box as physicalBox,paint,landmarkMaterials} from './realism-kit.js';
import {photographicMasonry} from './photo-materials.js';
// Footprint bases and measured eave heights belong to the data pipeline.
// Roof/addition shapes below follow the viewed WPI references; missing dimensions remain estimates.
export const historicStyles = {
  '87658341': {photoMaterial:'boynton-stone',wall:'#a6a59a',roof:'#454849',trim:'#d4cfc0',masonryKind:3,fallbackHeight:11.6,roofKind:'flat',floorHeight:4.0,windowWidth:1.35,noWindows:true},
  '87658289': {wall:'#984e3c',roof:'#424747',trim:'#d9cdb5',frameColor:'#d8d8cc',fallbackHeight:10.3,roofKind:'flat',floorHeight:3.5,windowWidth:1.35,windowHeight:2.35,windowSill:.65,parts:washburnParts},
  '981021226': {wall:'#8d4a38',roof:'#4b4a45',trim:'#c8b89c',fallbackHeight:14.8,roofKind:'flat',floorHeight:4.5,windowWidth:1.4},
  '87658306': {wall:'#994e3a',roof:'#4a4a45',trim:'#d4c5ac',fallbackHeight:12.7,roofKind:'flat',floorHeight:4.2,windowWidth:1.55},
  '87658350': {wall:'#98533f',roof:'#494944',trim:'#cbbb9c',fallbackHeight:14.3,roofKind:'flat',floorHeight:3.6,windowWidth:1.4},
  '87658344': {wall:'#945b46',roof:'#50514b',trim:'#d6d1c2',frameColor:'#e2e1d8',fallbackHeight:11.9,roofKind:'flat',floorHeight:3.6,windowWidth:1.15,windowHeight:2.2,windowSill:.7,windowPeriod:2.9},
  '87658298': {wall:'#855440',roof:'#55544d',trim:'#c6bba5',fallbackHeight:15.6,roofKind:'flat',floorHeight:3.8,windowWidth:1.15,noWindows:true},
};

const A = -0.145;
const HALF_PI = Math.PI * .5;
const heightOf=b=>Number.isFinite(b.height)&&b.height>0?b.height:historicStyles[b.id].fallbackHeight;
const riseOf=(b,fallback)=>Number.isFinite(b.roofHeight)&&b.roofHeight>=0?b.roofHeight:fallback;
const surfaces={stone:['masonry','#aea99a',0],trim:['masonry','#d1cabc',0],brick:['masonry','#97543f',1],slate:['metal','#42494e',0],dark:['metal','#273337',0],glass:['glass','#7696a0',0],wood:['masonry','#67513d',0]};
function surface(name){return surfaces[name]||['metal',name,0];}

function slicePolygon(points,axis,limit,keepLower){
  const out=[],direction=keepLower?1:-1;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],da=(a[axis]-limit)*direction,db=(b[axis]-limit)*direction;
    if(da<=0)out.push(a);
    if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }
  return out;
}
function washburnParts(b){
  const f=frame(b),west=slicePolygon(f.ring,0,2.4,true),east=slicePolygon(f.ring,0,2.4,false);
  return [{points:west.map(p=>f.point(...p)),height:13.8},{points:east.map(p=>f.point(...p)),height:9.94}].filter(p=>p.points.length>=3);
}

// Raw upper-envelope triangles are survey evidence, not architectural walls.
// These clean forms follow inspected exterior photographs. Stored survey records
// remain intact so estimates can be checked against their measured reference.
export function prepareHistoricBuildings(buildings){
  const ids=new Set(Object.keys(historicStyles));
  for(const b of buildings){
    if(!ids.has(String(b.id)))continue;
    const xs=b.points.map(p=>p[0]),zs=b.points.map(p=>p[1]);b.x=(Math.min(...xs)+Math.max(...xs))/2;b.z=(Math.min(...zs)+Math.max(...zs))/2;
    delete b.roofMesh;delete b.roofBoundary;b.measuredRoofSurface=false;
    b.modelSource='Photo-authored clean roof/body; USGS 2021 survey retained as dimensional reference; facade proportions estimated';
    if(b.id==='87658341'){
      b.height=11.4;b.roofHeight=6.2;b.towerHeight=18.3;b.towerRoofHeight=6.4;b.roofTop=26.3;
      const f=frame(b),level=b.height/11.6,open=[];
      for(const side of [-1,1])for(let i=0;i<10;i++){
        const u=-20+i*4.4;if(side>0&&u>13&&u<20.4)continue;
        const v=facadeHit(f,u,side);if(v===null)continue;
        for(const cy of [3.65,7.95]){if(side>0&&u< -8.09&&cy===7.95)continue;const [x,z]=f.point(u,v);open.push({x,z,width:1.35,bottom:(cy-1.525)*level,top:(cy+1.525)*level});}
      }
      for(const side of [-1,1])for(const v of [-5.5,-1.3,2.9]){
        const u=facadeHit(f,v,side,0);if(u===null)continue;
        for(const cy of [3.65,7.95]){const [x,z]=f.point(u,v);open.push({x,z,width:1.35,bottom:(cy-1.5)*level,top:(cy+1.5)*level});}
      }
      for(const [u,v,width,bottom,top] of [[16.75,10.35,3.4,.45,5.35],[15.95,10.35,1.2,9.1,11.38],[17.55,10.35,1.2,9.1,11.38],[-4.5,9.65,2.1,.35,3.8]]){const [x,z]=f.point(u,v);open.push({x,z,width,bottom,top});}
      // The photographed west FRONT cross-gable has two long Gothic lancets.
      // Cut the body below the eave; the matching granite gable has the upper holes.
      for(const u of [-18.36,-12.36]){const [x,z]=f.point(u,9.11);open.push({x,z,width:1.85,bottom:6.35,top:b.height});}
      b.openings=open;
    }else if(b.id==='87658289'){
      b.height=9.94;b.roofHeight=4.58;b.roofTop=29.8;b.towerHeight=20.8;
    }else if(b.id==='87658344'){
      b.height=11.96;b.roofHeight=2.6;b.roofTop=14.56;
      const f=frame(b),v=facadeHit(f,0,1),[x,z]=f.point(0,v);
      // South plaza is about 169m; the footprint datum is 166m.
      b.extraOpenings=[{x,z,width:2.2,bottom:3.05,top:7.05}];
      // Five upper sashes and four flanking lower sashes on the photographed short end.
      // Keep the downhill basement's existing openings and surrounding walls intact.
      for(const u of [-4.2,-2.1,0,2.1,4.2]){const [x,z]=f.point(u,v);b.extraOpenings.push({x,z,width:1.10,bottom:8.1,top:10.3});}
      for(const u of [-4.2,-2.1,2.1,4.2]){const [x,z]=f.point(u,v);b.extraOpenings.push({x,z,width:1.10,bottom:4.4,top:6.6});}
    }else{
      b.roofHeight=0;b.roofTop=b.height+.55;
      if(b.id==='87658306'){
        const f=frame(b,-.499),v=facadeHit(f,3,1),open=[];
        for(let i=0;i<b.points.length;i++){
          const a=b.points[i],c=b.points[(i+1)%b.points.length],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
          const middle=[(a[0]+c[0])/2,(a[1]+c[1])/2],local=f.ring[i],next=f.ring[(i+1)%f.ring.length],mu=(local[0]+next[0])/2,mv=(local[1]+next[1])/2;
          if(len<2.5||mv>25.5||(mu<-19&&mu>-21&&mv>19))continue;
          const n=Math.max(1,Math.floor(len/3.3));
          for(let j=0;j<n;j++)for(let floor=0;floor<3;floor++)open.push({x:a[0]+dx*(j+.5)/n,z:a[1]+dz*(j+.5)/n,width:Math.min(1.55,len/n-.6),bottom:.8+floor*4.2,top:3.3+floor*4.2});
        }
        if(v!==null){
          const [x,z]=f.point(3,v);open.push({x,z,width:4.8,bottom:b.height*.045,top:b.height*.815});
          for(const u of [-9.5,13.8]){const [x,z]=f.point(u,v);open.push({x,z,width:3.9,bottom:b.height*.42,top:b.height*.73});open.push({x,z,width:3.9,bottom:.75,top:4.6});}
        }
        if(v!==null){const [x,z]=f.point(-.3,v);open.push({x,z,width:29,bottom:b.height*.87-.4,top:b.height*.87+.4});}
        const [x,z]=f.point(-20.03,22.85);open.push({x,z,width:6.8,bottom:b.height*.01,top:b.height*.97});b.openings=open;
      }
      if(b.id==='981021226'){
        const f=frame(b),u=facadeHit(f,-.8,-1,0);if(u!==null){const [x,z]=f.point(u,-.8);b.extraOpenings=[{x,z,width:3.6,bottom:.45,top:5.55}];}
      }
      if(b.id==='87658298'){
        b.openings=[];
        for(const e of goddardBays(b))for(let row=0;row<3;row++)b.openings.push({x:e.x,z:e.z,width:1.15,bottom:1.15+row*3.8,top:3.65+row*3.8});
      }
    }
  }
}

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
  geometry.computeVertexNormals();const [type,color,kind]=surface(mat);ctx.add(paint(geometry,color,kind),landmarkMaterials[type]);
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
  disk(r,.05,'trim');disk(r*.86,.08,'dark');
  // Simple noon hands; the body and roofing receive the detail budget in this pass.
  const hand=(width,length)=>{
    const p=[[-width/2,0],[width/2,0],[width/2,length],[-width/2,length]].map(([x,t])=>[u+x,y+t*up,v+t*back+.11]);
    localMesh(ctx,f,p,[[0,1,2],[0,2,3]],'trim');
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
  const [x,z]=f.point(u,v),[type,color,kind]=surface(mat);physicalBox(ctx,x,f.g+y,z,w,h,d,type,color,f.angle,kind);
}
function localRoof(ctx,f,u,y,v,w,d,h,mat='slate',turn=0) {
  if(f.measuredRoofSurface||h<=.04)return;
  const c=Math.cos(turn),s=Math.sin(turn),points=[[-w/2,0,-d/2],[-w/2,0,d/2],[-w/2,h,0],[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,0]].map(([x,yy,z])=>[u+x*c+z*s,y+yy,v-x*s+z*c]);
  localMesh(ctx,f,points,[[0,1,2],[3,5,4],[0,3,4],[0,4,1],[1,4,5],[1,5,2],[0,2,5],[0,5,3]],mat);
}
function localArch(ctx,f,u,y,v,w,h,d,mat='trim',turn=0) {
  const radius=w/2,base=-h/2,cy=h/2-radius,sh=new Shape();
  sh.moveTo(-radius-.2,base);sh.lineTo(-radius-.2,cy);sh.absarc(0,cy,radius+.2,Math.PI,0,true);sh.lineTo(radius+.2,base);sh.lineTo(radius-.2,base);sh.lineTo(radius-.2,cy);sh.absarc(0,cy,radius-.2,0,Math.PI,false);sh.lineTo(-radius+.2,base);sh.closePath();
  const g=new ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelSegments:1,bevelSize:.025,bevelThickness:.025,curveSegments:10});g.translate(0,0,-d/2);g.rotateY(f.angle+turn);const [x,z]=f.point(u,v);g.translate(x,f.g+y,z);const [type,color,kind]=surface(mat);ctx.add(paint(g,color,kind),landmarkMaterials[type]);
}
function glazedArch(ctx,f,u,y,v,w,h,turn=0) {
  // Fill the actual arched opening, not its bounding rectangle. The plate sits behind
  // the projecting surround and safely in front of the footprint wall.
  const radius=w/2,inner=Math.max(.1,radius-.195),spring=h/2-radius;
  const [x,z]=f.point(u,v),ry=f.angle+turn,sh=new Shape();
  sh.moveTo(-inner,-h/2+.07);sh.lineTo(inner,-h/2+.07);sh.lineTo(inner,spring);sh.absarc(0,spring,inner,0,Math.PI,false);sh.closePath();
  const g=new ExtrudeGeometry(sh,{depth:.035,bevelEnabled:false,curveSegments:12});g.translate(0,0,-.025);g.rotateY(ry);g.translate(x,f.g+y,z);ctx.add(paint(g,'#698d9c'),landmarkMaterials.glass);
  physicalBox(ctx,x,f.g+y-.16,z,.065,h-.25,.065,'masonry','#d6d3c8',ry);
  localArch(ctx,f,u,y,v,w,h,.24,'trim',turn);
}
function bandEdges(ctx,b,y,thickness=.22,mat='trim') {
  const p=b.points,g=Number.isFinite(b.ground)?b.ground:0;
  for(let i=0;i<p.length;i++) {
    const a=p[i],c=p[(i+1)%p.length],dx=c[0]-a[0],dz=c[1]-a[1];
    const length=Math.hypot(dx,dz);if(length<.8)continue;
    const [type,color,kind]=surface(mat);physicalBox(ctx,(a[0]+c[0])*.5,g+y,(a[1]+c[1])*.5,length+.12,thickness,.35,type,color,-Math.atan2(dz,dx),kind);
  }
}
function entranceSteps(ctx,f,u,v,width=5) {
  // Low plinths stay within 75 cm of the ground; they are scenery, not a new collision wall.
  for(let i=0;i<3;i++)localBox(ctx,f,u,.10+i*.14,v-i*.43,width,.20+i*.28,1.5-i*.35,'stone');
}
function pointedDormer(ctx,f,u,base,v,rise){
  // A Gothic stone gable has one tall pointed opening, not a rectangular box
  // crowned by an all-stone pyramid. The slate side roof sits behind it.
  const height=rise*.9,shoulder=rise*.56,w=3.3,openingW=1.68;
  const outer=new Shape();outer.moveTo(-w/2,0);outer.lineTo(w/2,0);outer.lineTo(w/2,shoulder);outer.lineTo(0,height);outer.lineTo(-w/2,shoulder);outer.closePath();
  const hole=new Path();hole.moveTo(-openingW/2,.35);hole.lineTo(openingW/2,.35);hole.lineTo(openingW/2,height-1.55);hole.quadraticCurveTo(openingW*.42,height-1.02,0,height-.43);hole.quadraticCurveTo(-openingW*.42,height-1.02,-openingW/2,height-1.55);hole.closePath();outer.holes.push(hole);
  const [x,z]=f.point(u,v),wall=new ExtrudeGeometry(outer,{depth:.24,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:1,curveSegments:10});wall.rotateY(f.angle);wall.translate(x,f.g+base,z);ctx.add(paint(wall,'#aaa99d',3),landmarkMaterials.masonry);
  const pane=new Shape();pane.moveTo(-openingW/2,.35);pane.lineTo(openingW/2,.35);pane.lineTo(openingW/2,height-1.55);pane.quadraticCurveTo(openingW*.42,height-1.02,0,height-.43);pane.quadraticCurveTo(-openingW*.42,height-1.02,-openingW/2,height-1.55);pane.closePath();
  const glass=new ExtrudeGeometry(pane,{depth:.025,bevelEnabled:false,curveSegments:10});glass.translate(0,0,-.06);glass.rotateY(f.angle);glass.translate(x,f.g+base,z);ctx.add(paint(glass,'#7897a4'),landmarkMaterials.glass);
  localBox(ctx,f,u,base+height*.45,v-.02,.065,height*.78,.08,'trim');
  localBox(ctx,f,u,base+height*.44,v-.01,openingW,.055,.08,'trim');
}

// Original WPI winter photograph clearly exposes this one elevation: two tall
// pointed lancets with an oculus above. Do not mirror them onto unseen rear faces.
function boyntonWestFront(ctx,f,eave,rise){
  const center=-15.36,front=9.16,bottom=6.25,top=eave+rise*.90,width=14.55;
  const arch=(object,du,lo,hi,w)=>{const r=w/2,spring=hi-1.12;object.moveTo(du-r,lo);object.lineTo(du+r,lo);object.lineTo(du+r,spring);object.quadraticCurveTo(du+r*.83,hi-.42,du,hi);object.quadraticCurveTo(du-r*.83,hi-.42,du-r,spring);object.closePath();return object;};
  const outline=new Shape();outline.moveTo(-width/2,bottom);outline.lineTo(width/2,bottom);outline.lineTo(width/2,eave);outline.lineTo(0,top);outline.lineTo(-width/2,eave);outline.closePath();
  const openingTop=eave+3.25,oculusY=eave+4.40;
  for(const du of [-3,3])outline.holes.push(arch(new Path(),du,6.35,openingTop,1.85));
  const roundHole=new Path();roundHole.absarc(0,oculusY,.44,0,Math.PI*2,true);outline.holes.push(roundHole);
  const place=(geometry,v)=>{geometry.rotateY(f.angle);const [x,z]=f.point(center,v);geometry.translate(x,f.g,z);return geometry;};
  const wall=new ExtrudeGeometry(outline,{depth:.20,bevelEnabled:false,curveSegments:16});
  ctx.add(paint(place(wall,front),'#a6a59a',3),photographicMasonry('boynton-stone'));
  for(const du of [-3,3]){
    const pane=new Shape();arch(pane,du,6.35,openingTop,1.85);
    ctx.add(paint(place(new ShapeGeometry(pane),front-.045),'#708b95'),landmarkMaterials.glass);
    const frame=new Shape();arch(frame,du,6.24,openingTop+.13,2.11);frame.holes.push(arch(new Path(),du,6.35,openingTop,1.85));
    ctx.add(paint(place(new ExtrudeGeometry(frame,{depth:.12,bevelEnabled:false,curveSegments:16}),front+.16),'#d4cfc0'),landmarkMaterials.masonry);
    // Thin pale sash divisions follow the tall, continuous source openings.
    localBox(ctx,f,center+du,(6.35+openingTop)/2,front+.15,.055,openingTop-6.35,.07,'trim');
    for(const y of [7.35,9.10,10.85,12.60])localBox(ctx,f,center+du,y,front+.15,1.85,.055,.07,'trim');
  }
  const ring=new Shape();ring.absarc(0,oculusY,.56,0,Math.PI*2,false);const hole=new Path();hole.absarc(0,oculusY,.44,0,Math.PI*2,true);ring.holes.push(hole);
  ctx.add(paint(place(new ExtrudeGeometry(ring,{depth:.10,bevelEnabled:false,curveSegments:20}),front+.15),'#d4cfc0'),landmarkMaterials.masonry);
  const glass=new Shape();glass.absarc(0,oculusY,.44,0,Math.PI*2,false);
  ctx.add(paint(place(new ShapeGeometry(glass),front-.035),'#54747f'),landmarkMaterials.glass);
}

function boynton(ctx,b) {
  const f=frame(b),h=f.h,rise=riseOf(b,6.2),level=h/11.6;
  // Viewed front/rear photos show the long steep gable plus the broad west cross-gable.
  localRoof(ctx,f,-.5,h,-.25,45.7,20.5,rise);
  // Align the west roof with its actual 14.55m-wide footprint wing; retain eave/rise.
  localRoof(ctx,f,-15.36,h,-.3,18.7,14.9,rise*.90,'slate',HALF_PI);
  boyntonWestFront(ctx,f,h,rise);
  if(!b.measuredRoofSurface)localBox(ctx,f,-.5,h-.2,-.8,46.3,.35,19.9,'stone');
  for(const side of [-1,1]) {
    for(let i=0;i<10;i++) {
      const u=-20+i*4.4;
      if(side>0 && u>13 && u<20.4)continue;
      const v=facadeHit(f,u,side);
      if(v===null)continue;
      // The viewed lower two storeys have rectangular sashes; the Gothic arch is at roof level.
      for(const y of [3.65,7.95]) {
        if(side>0&&u< -8.09&&y===7.95)continue;
        localBox(ctx,f,u,y*level,v,1.35,3.05*level,.13,'glass');
        localBox(ctx,f,u,(y-1.64)*level,v,1.8,.18,.42,'stone');
        for(const du of [-.64,.64])localBox(ctx,f,u+du,y*level,v+.06*side,.075,3.05*level,.12,'trim');
        localBox(ctx,f,u,y*level,v+.07*side,1.30,.06,.12,'trim');
        for(const dy of [-1.48,1.48])localBox(ctx,f,u,(y+dy)*level,v+.07*side,1.40,.08,.12,'trim');
      }
    }
  }
  for(const side of [-1,1])for(const v of [-5.5,-1.3,2.9]) {
    const u=facadeHit(f,v,side,0);if(u===null)continue;
    const [x,z]=f.point(u,v);
    for(const y of [3.65,7.95]){
      physicalBox(ctx,x,f.g+y*level,z,.13,3.0*level,1.35,'glass','#7898a2',f.angle);
      for(const dv of [-.64,.64])localBox(ctx,f,u,y*level,v+dv,.15,3.0*level,.075,'trim');
    }
  }
  // The point-cloud surface owns all roof/dormer/tower massing when supplied.
  // Attaching a clock to the measured tower face is deferred with the detail pass.
  if(b.measuredRoofSurface)return;
  // Front gabled stone dormers and rear small pale dormers differ in the actual photographs.
  for(const u of [-12,-5,2,8]) {
    const v=7.25;
    localRoof(ctx,f,u,h+rise*.56,v,3.5,3.55,rise*.34,'slate',HALF_PI);
    pointedDormer(ctx,f,u,h,v+1.55,rise);
  }
  for(const u of [-16,-9,-2,5,12]) {
    localBox(ctx,f,u,h+rise*.24,-7.2,2.2,rise*.48,2.7,'trim');
    localRoof(ctx,f,u,h+rise*.48,-7.2,2.5,3.1,rise*.16,'slate',HALF_PI);
    localBox(ctx,f,u,h+rise*.24,-8.7,1.25,Math.max(1.3,rise*.37),.13,'glass');
  }
  // Granite tower supports a steep square slate roof; its clock sits in that roof face.
  const towerU=16.75,towerV=7.35;
  const towerBody=Number.isFinite(b.towerHeight)?b.towerHeight:h*1.77;
  const towerRise=Number.isFinite(b.towerRoofHeight)?b.towerRoofHeight:7.5;
  const front=towerV+2.8,rear=towerV-2.8,lower=h+.01,windowBottom=towerBody-4.4,windowTop=towerBody-.9;
  // The upper tower has open window bays, not stone boxes with glass pasted on.
  for(const v of [front,rear]){
    if(v===front){for(const [du,width] of [[-2.45,1.9],[0,.35],[2.45,1.9]])localBox(ctx,f,towerU+du,(lower+windowBottom)/2,v,width,windowBottom-lower,.42,'stone');}
    else localBox(ctx,f,towerU,(lower+windowBottom)/2,v,6.8,windowBottom-lower,.42,'stone');
    localBox(ctx,f,towerU,(windowTop+towerBody)/2,v,6.8,towerBody-windowTop,.42,'stone');
    for(const [du,width] of (v===front?[[-2.925,.95],[-1.4,.5],[0,.5],[1.4,.5],[2.925,.95]]:[[-2.85,1.1],[-.875,.65],[.875,.65],[2.85,1.1]]))localBox(ctx,f,towerU+du,(windowBottom+windowTop)/2,v,width,windowTop-windowBottom,.42,'stone');
  }
  for(const u of [towerU-3.2,towerU+3.2]){
    localBox(ctx,f,u,(lower+towerBody)/2,towerV,.42,towerBody-lower,5.5,'stone');
  }
  for(const y of [h*.35,h-.1,towerBody-.15])localBox(ctx,f,towerU,y,towerV,7.2,.28,6.0,'trim');
  glazedArch(ctx,f,towerU,2.9,front+.13,3.4,4.9);
  for(const du of [-.8,.8])glazedArch(ctx,f,towerU+du,11.5,front+.13,1.2,4.8);
  // The viewed clock-tower facade has FOUR upper lancets, not three.
  for(const du of [-2.1,-.7,.7,2.1])glazedArch(ctx,f,towerU+du,(windowBottom+windowTop)/2,front+.13,.90,3.5);
  mansard(ctx,f,towerU,towerBody,towerV,7.7,6.4,towerRise,2.9);
  // The source clock-tower roof has restrained reddish slate courses.
  for(const fraction of [.45,.66])mansard(ctx,f,towerU,towerBody+towerRise*fraction,towerV,7.72-5.8*fraction,6.42-5.8*fraction,towerRise*.035,2.9*.035,'#956b61');
  // The actual dial is black with pale hands, in a granite pointed pediment.
  // It is not a white clock painted midway up the slate roof.
  localMesh(ctx,f,[[towerU-3.12,towerBody-.05,front+.13],[towerU+3.12,towerBody-.05,front+.13],[towerU,towerBody+3.0,front+.13]],[[0,1,2]],'stone');
  roofClock(ctx,f,towerU,towerBody+1.25,front+.18,1.08,0);
  localBox(ctx,f,towerU,towerBody+towerRise+1.0,towerV,.10,2.0,.10,'dark');
  for(const u of [-20,-10,5])localBox(ctx,f,u,h+rise*.92,-1.2,1.15,2.2,1.65,'stone');
  entranceSteps(ctx,f,towerU,towerV+4.4,5.4);
  // The long-face entrance has a dark timber Gothic porch, separate from tower.
  const porchU=-4.5,porchV=10.65;
  for(const du of [-1.35,1.35])localBox(ctx,f,porchU+du,1.95,porchV+.8,.18,3.6,.2,'wood');
  localBox(ctx,f,porchU,3.66,porchV+.8,3.05,.22,.22,'wood');
  localRoof(ctx,f,porchU,3.7,porchV,2.8,3.5,1.35,'wood',HALF_PI);
  localBox(ctx,f,porchU,2.0,9.66,1.85,3.3,.12,'wood');
  for(const du of [-.45,.45])localBox(ctx,f,porchU+du,2.1,9.76,.72,2.6,.035,'glass');
  entranceSteps(ctx,f,porchU,12.2,3.2);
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
    physicalBox(ctx,x,f.g+h+rise*.43,z,.13,Math.max(1.4,rise*.60),1.15,'glass','#7896a0',f.angle);
  }
  // Viewed Two Towers photo: square brick base, steep slate roof, WHITE open
  // cupola with slender posts, and the arm/hammer vane. Never a red octagonal drum.
  const u=17.0,v=8.3,[tx,tz]=f.point(u,v);
  const cupola=Number.isFinite(b.towerHeight)?b.towerHeight:20.8,roofBase=14.2;
  // The square brick tower rises continuously from the main east-wing eave.
  // A short 12.4–14.2m cap left a visible floating gap above the 9.94m eave.
  localBox(ctx,f,u,(h+roofBase)/2,v,6.6,roofBase-h,6.6,'brick');
  localBox(ctx,f,u,roofBase-.12,v,7.1,.26,7.1,'trim');
  mansard(ctx,f,u,roofBase,v,7.2,7.2,cupola-roofBase,2.4);
  const cylinder=(cy,rt,rb,height,mat)=>{const geo=new CylinderGeometry(rt,rb,height,8),[type,color,kind]=surface(mat);geo.rotateY(f.angle);geo.translate(tx,f.g+cy,tz);ctx.add(paint(geo,color,kind),landmarkMaterials[type]);};
  cylinder(cupola+.16,1.8,1.8,.32,'trim');
  cylinder(cupola+1.9,1.49,1.49,3.15,'glass');
  for(let j=0;j<8;j++){const a=j*Math.PI/4;localBox(ctx,f,u+Math.sin(a)*1.61,cupola+1.9,v+Math.cos(a)*1.61,.17,3.2,.17,'trim');}
  cylinder(cupola+3.64,1.9,1.9,.3,'trim');
  cylinder(cupola+4.94,.12,2.05,2.3,'slate');
  localBox(ctx,f,u,cupola+7.0,v,.10,2.2,.10,'dark');
  localBox(ctx,f,u+.65,cupola+7.55,v,1.6,.15,.15,'wood');
  localBox(ctx,f,u+1.3,cupola+7.85,v,.18,.65,.18,'wood');
  localBox(ctx,f,u+1.35,cupola+8.30,v,.68,.25,.26,'wood');
  localBox(ctx,f,u,roofBase+1.8,v+3.1,1.0,2.6,.18,'trim');
  localBox(ctx,f,u,roofBase+1.9,v+3.22,.63,2.0,.10,'glass');
}

function salisbury(ctx,b) {
  const h=heightOf(b);
  // The actual whole-building WPI photograph shows a flat parapet on both wings.
  // The previous pitched roofs and invented dormers were unsupported and are removed.
  bandEdges(ctx,b,2.0,.45,'stone');
  bandEdges(ctx,b,h*.74,.19,'trim');
  bandEdges(ctx,b,h-.12,.42,'brick');
  const f=frame(b),u=facadeHit(f,-.8,-1,0);
  if(u!==null){
    // The viewed entrance has a broad rectangular ashlar surround around its arch,
    // not only a thin pale arch line applied directly to red brick.
    for(const dv of [-2.35,2.35])localBox(ctx,f,u-.04,3.25,-.8+dv,.28,6.5,1.1,'stone');
    localBox(ctx,f,u-.04,6.32,-.8,.28,.66,5.8,'stone');
    glazedArch(ctx,f,u-.02,3.0,-.8,3.6,5.1,HALF_PI);
  }
}

// Fit an arched silhouette into a real rectangular wall cutout. Brick corner
// masks and recessed jambs make a deep opening rather than a pale glazed plaque.
function atwaterArch(ctx,f,u,bottom,top,v,width,recess=false){
  const r=width/2,spring=top-r,depth=recess?1.0:.22;
  const arc=[];for(let i=0;i<=16;i++){const x=-r+width*i/16;arc.push([u+x,spring+Math.sqrt(Math.max(0,r*r-x*x)),v]);}
  const points=[],faces=[];
  for(let i=0;i<arc.length-1;i++){
    const a=arc[i],b=arc[i+1],n=points.length;
    points.push(a,b,[b[0],top,v],[a[0],top,v]);faces.push([n,n+1,n+2],[n,n+2,n+3]);
  }
  localMesh(ctx,f,points,faces,'brick');
  const sh=new Shape();sh.moveTo(-r,bottom);sh.lineTo(r,bottom);sh.lineTo(r,spring);sh.absarc(0,spring,r,0,Math.PI,false);sh.closePath();
  const geo=new ExtrudeGeometry(sh,{depth:.025,bevelEnabled:false,curveSegments:16});geo.rotateY(f.angle);const [x,z]=f.point(u,v-depth);geo.translate(x,f.g,z);const [type,color,kind]=surface(recess?'dark':'glass');ctx.add(paint(geo,color,kind),landmarkMaterials[type]);
  // The shared wall supplies a pane at -0.16m for each rectangular cutout.
  // An opaque dark inner portal plane at -0.10m covers that generic pane and
  // reads as the source's deep shaded passage, with actual brick arch reveals.
  if(recess){
    const shade=new Shape();shade.moveTo(-r,bottom);shade.lineTo(r,bottom);shade.lineTo(r,spring);shade.absarc(0,spring,r,0,Math.PI,false);shade.closePath();
    const g=new ExtrudeGeometry(shade,{depth:.02,bevelEnabled:false,curveSegments:16});g.rotateY(f.angle);const [sx,sz]=f.point(u,v-.10);g.translate(sx,f.g,sz);ctx.add(paint(g,'#172126'),landmarkMaterials.metal);
  }
  for(const du of [-r,r])localBox(ctx,f,u+du,(bottom+spring)/2,v-depth/2,.13,spring-bottom,depth,'brick');
  for(let i=0;i<arc.length-1;i++){
    const a=arc[i],b=arc[i+1];localMesh(ctx,f,[a,b,[b[0],b[1],v-depth],[a[0],a[1],v-depth]],[[0,1,2],[0,2,3]],'brick');
  }
  if(!recess){
    localBox(ctx,f,u,(bottom+spring)/2,v-.03,.075,spring-bottom,.11,'trim');
    localBox(ctx,f,u,spring-.18,v-.02,width,.075,.11,'trim');
  }
}
function atwaterKent(ctx,b) {
  const f=frame(b,-.499),h=f.h;
  bandEdges(ctx,b,1.0,.5,'stone');bandEdges(ctx,b,h-.12,.3,'brick');
  const front=facadeHit(f,3,1);
  if(front!==null) {
    // Viewed WPI photographs: central open/shaded tall arch, TWO flanking
    // arched windows and rectangular glazing below, narrow clerestory above.
    atwaterArch(ctx,f,3,h*.045,h*.815,front,4.8,true);
    for(const u of [-9.5,13.8]){
      atwaterArch(ctx,f,u,h*.42,h*.73,front,3.9);
      localBox(ctx,f,u,2.675,front-.03,3.9,3.85,.035,'glass');
      for(const du of [-1.25,0,1.25])localBox(ctx,f,u+du,2.675,front+.01,.07,3.85,.12,'trim');
    }
    localBox(ctx,f,-.3,h*.87,front,29,.8,.14,'glass');
    for(let i=0;i<15;i++)localBox(ctx,f,-14.8+i*29/14,h*.87,front+.09,.065,.82,.10,'trim');
  }
  const side=-20.03;
  localBox(ctx,f,side,h*.49,22.85,.16,h*.96,6.8,'glass');
  for(const v of [19.55,21.15,22.85,24.55,26.15])localBox(ctx,f,side-.05,h*.49,v,.22,h*.98,.14,'dark');
  for(const y of [h*.28,h*.55,h*.79])localBox(ctx,f,side-.05,y,22.85,.22,.14,6.8,'dark');
  // Older-wing roof elevations require separate measured parts; no inferred new mass.
}

function stratton(ctx,b) {
  const f=frame(b),h=f.h;
  bandEdges(ctx,b,2.35,.42,'stone');bandEdges(ctx,b,h-.15,.4,'brick');
  // July 24 2026 Canto panorama supersedes the older orange-copper image:
  // pale standing-seam tower behind a projecting TWO-level glass entry bay.
  const u=-6.2,v=-18.25,linkHeight=h+.8,metal='#b8b6ae';
  localBox(ctx,f,u,linkHeight/2,v,4.5,linkHeight,7.25,metal);
  for(const vv of [-21.25,-20.25,-19.25,-18.25,-17.25,-16.25,-15.25])localBox(ctx,f,-8.48,linkHeight*.65,vv,.05,linkHeight*.68,.045,'#9f9f99');
  // The main building's 1.0m median datum is almost a metre above this
  // entrance. Current authored-frame paving support sampled across the west
  // threshold is 0.076–0.113m; July 2026 reference shows a flush entry, no podium.
  // Tie only this projecting bay to the highest sampled support plus 2mm.
  const entryFloor=.115,entryBase=entryFloor-f.g;
  localBox(ctx,f,-9.25,entryBase+4.8,v,1.9,9.6,7.25,metal);
  for(const [cy,height] of [[1.8375,3.625],[6.45,3.9]]){
    localBox(ctx,f,-10.23,entryBase+cy,v,.08,height,6.65,'glass');
    for(let i=0;i<7;i++)localBox(ctx,f,-10.30,entryBase+cy,v-3.3+i*1.1,.10,height,.065,'dark');
  }
  for(const y of [.04,3.68,4.49,8.43,9.55])localBox(ctx,f,-10.30,entryBase+y,v,.10,y===.04?.08:.12,7.25,'dark');
  // The low neighboring connection keeps its existing ground interface.
  localBox(ctx,f,u,h*.45,-22.9,4.5,h*.90,2.1,metal);
  localBox(ctx,f,u,h*.39,-24.03,3.9,h*.66,.16,'glass');
}

function footprintHip(ctx,f,height,rise){
  // Follow the actual chamfered Olin footprint instead of a rectangular roof
  // projecting unsupported wings beyond its short-end walls.
  const ring=f.ring,points=[],faces=[];
  for(const [u,v] of ring)points.push([u*1.025,height-.04,v*1.006]);
  for(const [u,v] of ring)points.push([u*.08,height+rise,v*.86]);
  const n=ring.length,signed=ring.reduce((sum,p,i)=>sum+p[0]*ring[(i+1)%n][1]-ring[(i+1)%n][0]*p[1],0);
  for(let i=0;i<n;i++){const j=(i+1)%n;const pair=[[i,j,n+j],[i,n+j,n+i]];faces.push(...(signed>0?pair.map(t=>t.slice().reverse()):pair));}
  localMesh(ctx,f,points,faces,'slate');
  const cap=new Shape();ring.forEach(([u,v],i)=>i?cap.lineTo(u*.08,-v*.86):cap.moveTo(u*.08,-v*.86));cap.closePath();
  const geo=new ShapeGeometry(cap);geo.rotateX(-HALF_PI);geo.rotateY(f.angle);const [x,z]=f.point(0,0);geo.translate(x,f.g+height+rise,z);ctx.add(paint(geo,'#42494e'),landmarkMaterials.metal);
}
function olin(ctx,b) {
  const f=frame(b),h=f.h,rise=riseOf(b,3.3);
  // Actual WPI image: Georgian brick hall, pitched roof and a central brick pediment.
  // Remove the invented modern canopy, full-height pale piers and roof plant box.
  footprintHip(ctx,f,h,rise);
  const entryV=4.5,front=facadeHit(f,entryV,-1,0);
  if(front!==null) {
    glazedArch(ctx,f,front-.2,2.8,entryV,3.0,4.3,HALF_PI);
  }
  // The whole-width triangular brick pediment is on the SHORT south facade;
  // the long west entrance has a small rounded stone doorhead instead.
  const south=facadeHit(f,0,1);
  localRoof(ctx,f,-.2,h-.08,south,.22,11.4,rise,'brick',HALF_PI);
  localBox(ctx,f,-.2,h-.05,south+.12,11.65,.22,.5,'trim');
  // The photographed main entrance is on this short end, at the upper plaza
  // grade, not at the low datum beside the downhill basement.
  const entry=3.05;
  for(const u of [-1.5,1.5])localBox(ctx,f,u,entry+1.94,south+.12,.42,3.88,.42,'trim');
  localBox(ctx,f,0,entry+4.02,south+.15,3.55,.30,.52,'trim');
  localBox(ctx,f,0,entry+2.0,south-.03,2.2,3.92,.035,'glass');
  localBox(ctx,f,0,entry+2.15,south+.08,2.2,.12,.14,'trim');
  const cap=new Shape();cap.moveTo(-1.8,0);cap.lineTo(1.8,0);cap.quadraticCurveTo(1.2,.85,0,.85);cap.quadraticCurveTo(-1.2,.85,-1.8,0);cap.closePath();
  const capMesh=new ExtrudeGeometry(cap,{depth:.28,bevelEnabled:false,curveSegments:12});capMesh.rotateY(f.angle);const [ex,ez]=f.point(0,south+.17);capMesh.translate(ex,f.g+entry+4.12,ez);ctx.add(paint(capMesh,'#d6d1c2'),landmarkMaterials.masonry);
  // Small round attic window in the brick pediment, with pale radial bars.
  for(const [radius,depth,color,kind] of [[.43,.10,'#dedcd0','masonry'],[.32,.12,'#708f9a','glass']]){
    const ring=new CylinderGeometry(radius,radius,.035,20);ring.rotateX(Math.PI/2);ring.rotateY(f.angle);const [x,z]=f.point(0,south+depth);ring.translate(x,f.g+h+.9,z);ctx.add(paint(ring,color),landmarkMaterials[kind]);
  }
  localBox(ctx,f,0,h+.9,south+.15,.64,.055,.08,'trim');localBox(ctx,f,0,h+.9,south+.15,.055,.64,.08,'trim');
  bandEdges(ctx,b,h-.1,.32,'trim');
}

function goddard(ctx,b) {
  const h=heightOf(b);
  // Viewed parking-side facade has wide blank brick planes with a FEW narrow
  // vertically stacked window strips, not a regular grid across every wall.
  bandEdges(ctx,b,h-.12,.42);
  const g=Number.isFinite(b.ground)?b.ground:0;
  for(const e of goddardBays(b)){
    for(let row=0;row<3;row++){
      const cy=g+2.4+row*3.8;
      physicalBox(ctx,e.x-e.nx*.14,cy,e.z-e.nz*.14,1.13,2.45,.035,'glass','#70919a',e.angle);
      for(const side of [-1,1])physicalBox(ctx,e.x+e.dx*side*.64+e.nx*.06,cy,e.z+e.dz*side*.64+e.nz*.06,.16,2.72,.27,'masonry','#cbc9ba',e.angle);
      for(const dy of [-1.31,1.31])physicalBox(ctx,e.x+e.nx*.06,cy+dy,e.z+e.nz*.06,1.44,.15,.27,'masonry','#cbc9ba',e.angle);
      physicalBox(ctx,e.x,cy,e.z,1.13,.05,.09,'metal','#9da9aa',e.angle);
    }
  }
}
function goddardBays(b){
  const p=b.points,result=[];
  for(let i=0;i<p.length;i++) {
    const a=p[i],e=p[(i+1)%p.length],dx=e[0]-a[0],dz=e[1]-a[1],len=Math.hypot(dx,dz);
    if(len<14)continue;
    for(const t of len<18?[.5]:[.23,.77])result.push({x:a[0]+dx*t,z:a[1]+dz*t,dx:dx/len,dz:dz/len,nx:dz/len,nz:-dx/len,angle:-Math.atan2(dz,dx)});
  }
  return result;
}

const decorators={
  '87658341':boynton,'87658289':washburn,'981021226':salisbury,
  '87658306':atwaterKent,'87658350':stratton,'87658344':olin,'87658298':goddard,
};

export function decorateHistoric(ctx,landmarks) {
  for(const b of landmarks)decorators[b.id]?.(ctx,b);
}

// Source-facing ground-level approaches, not arbitrary points near each sign.
// Y values are relative to building.ground; negative values are valid downhill.
export const historicReview={
  '87658341':{name:'Boynton lawn front and clock tower',position:[48,-1.3,111],target:[53.5,12.8,60]},
  '87658289':{name:'Washburn east mansard and cupola approach',position:[99,2.1,53],target:[78,13,15]},
  '981021226':{name:'Salisbury west courtyard and arched portal',position:[23,.7,-75],target:[53,8.2,-73]},
  '87658306':{name:'Atwater Kent south arch and west glazing',position:[39,6.49,-102],target:[75,9.3,-119]},
  '87658350':{name:'Stratton northwest copper and glass connection',position:[6,.7,-41],target:[25,8.5,-4]},
  '87658344':{name:'Olin south Georgian pediment',position:[1,4.7,-53],target:[1,7.8,-79]},
  '87658298':{name:'Goddard west parking-side sparse window stacks',position:[-44,-1.3,-215],target:[-7,8.3,-201]},
};
