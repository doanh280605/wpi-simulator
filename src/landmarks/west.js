import * as THREE from '../../vendor/three.module.js';
import {box as physicalBox,beam as physicalBeam,quad,prism,paint,landmarkMaterials} from './realism-kit.js';
// Photo-checked massing over real footprints. Dimensions are metres.
// Survey elevations constrain authored roof envelopes; raw laser-point triangles
// are retained as evidence instead of used as finished architectural surfaces.
// Source notes and unresolved dimensions: research/studio-visual-review.md.
export const westStyles = {
  '152166125': { wall: '#a19c87', roof: '#45494a', trim: '#c7c0a5', height: 6.92, roofKind: 'flat', floorHeight: 3.3, windowWidth: 1.1,windowHeight:1.8,windowPeriod:2.9,windowSill:.65,masonryKind:3 },
  '87658314': { wall: '#ad7762', roof: '#42494a', trim: '#d9d5bd', height: 7.6, roofKind: 'flat', floorHeight: 3.55, windowWidth: 1.35,windowHeight:2.1,windowPeriod:6.5,windowSill:.68 },
  '87658299': { wall: '#985646', roof: '#585851', trim: '#d0c5ad', height: 10, roofKind: 'flat', floorHeight: 4.5, windowWidth: 2.6, noWindows: true },
  '152166085': { wall: '#934c3e', roof: '#575d58', trim: '#c8c2af', height: 16, roofKind: 'flat', floorHeight: 4.5, windowWidth: 2.4 },
  '87658294': { wall: '#905543', roof: '#565a56', trim: '#c2b79e', height: 12.5, roofKind: 'flat', floorHeight: 5, windowWidth: 1.5, noWindows: true },
  '87658333': { wall: '#a26a55', roof: '#444b4a', trim: '#d0c9b8', height: 11.3, roofKind: 'flat', floorHeight: 4.1, windowWidth: 1.15,windowHeight:2.3,windowPeriod:3.5,windowSill:.7 },
};

// Point clouds establish roof elevation, not facade ownership or a mesh-ready
// surface. Keep the survey for audit, and author the recognizable roof planes.
export function prepareWestBuildings(buildings){
  const clean={
    '152166125':{height:6.92,roofHeight:4.25},
    '87658314':{height:7.6,roofHeight:5.0},
    '87658333':{height:11.3,roofHeight:7.2},
    '87658294':{height:7.1,roofHeight:6.3},
    '152166085':{height:14.8,roofHeight:0},
  };
  for(const b of buildings)if(clean[b.id]){
    Object.assign(b,clean[b.id]);delete b.roofMesh;delete b.roofBoundary;b.measuredRoofSurface=false;
    b.modelSource='Authored roof/massing checked against viewed WPI exterior photos; USGS survey retained as reference';
    b.roofTop=b.height+b.roofHeight;
    if(b.id==='152166085')b.roofTop=17.5;
  }
}

function clipLocal(points,axis,value,lower=true){
  const out=[],sign=lower?1:-1;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],da=(a[axis]-value)*sign,db=(b[axis]-value)*sign;
    if(da<=0)out.push(a);
    if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }
  return out;
}

function buildingFrame(b){
  const xs=b.points.map(p=>p[0]),zs=b.points.map(p=>p[1]);
  return {...b,x:(Math.min(...xs)+Math.max(...xs))*.5,z:(Math.min(...zs)+Math.max(...zs))*.5};
}

function bodyWalls(ctx,b,omit){
  const p=b.points,signed=p.reduce((s,a,i)=>s+a[0]*p[(i+1)%p.length][1]-p[(i+1)%p.length][0]*a[1],0),q=signed>0?p:p.slice().reverse();
  for(let i=0;i<q.length;i++){
    const a=q[i],c=q[(i+1)%q.length];if(omit?.(a,c))continue;
    quad(ctx,[[a[0],b.ground,a[1]],[a[0],b.ground+b.height,a[1]],[c[0],b.ground+b.height,c[1]],[c[0],b.ground,c[1]]],'masonry','#9b715d',1);
  }
}

// The two modern athletic buildings need actual facade openings and separate
// roof volumes; a glazed rectangle placed on a solid extrusion is insufficient.
export function buildWestCustom(ctx,b,data){
  if(b.id==='87658314'||b.id==='87658333'){
    const model=buildingFrame(b),f=frame(ctx,model),c=Math.cos(-.154),s=Math.sin(-.154),local=b.points.map(p=>[(p[0]-model.x)*c-(p[1]-model.z)*s,(p[0]-model.x)*s+(p[1]-model.z)*c]);
    let parts;
    if(b.id==='87658314'){
      parts=[{points:clipLocal(local,1,-5.3),height:b.height},{points:clipLocal(local,1,5.5,false),height:b.height}];
      const middle=clipLocal(clipLocal(local,1,-5.3,false),1,5.5),world=middle.map(p=>{const v=f.xyz(p[0],0,p[1]);return[v[0],v[2]];});
      for(const y of [0,3.55,b.height])prism(ctx,world,b.ground+y,.18,'masonry','#cdcbbd');
    }else parts=[{points:clipLocal(local,1,5.1),height:b.height},{points:clipLocal(local,1,5.1,false),height:b.height*.77}];
    for(const part of parts){
      if(part.points.length<3)continue;
      const world=part.points.map(p=>{const v=f.xyz(p[0],0,p[1]);return[v[0],v[2]];});
      ctx.building({...b,points:world,height:part.height,roofHeight:0,roofMesh:null,roofBoundary:null,measuredRoofSurface:false},{...westStyles[b.id],height:part.height,roofKind:'flat'});
    }
    return true;
  }
  if(b.id==='87658294'){
    const model=buildingFrame(b),c=Math.cos(-.154),s=Math.sin(-.154),toLocal=p=>[(p[0]-model.x)*c-(p[1]-model.z)*s,(p[0]-model.x)*s+(p[1]-model.z)*c];
    prism(ctx,b.points,b.ground-.12,.16,'masonry','#b5b5a9');
    bodyWalls(ctx,b,(a,c)=>{const aa=toLocal(a),cc=toLocal(c),u=(aa[0]+cc[0])/2,v=(aa[1]+cc[1])/2;return v>17&&u>-24&&u<17;});
    return true;
  }
  if(b.id!=='152166085')return false;
  const model=buildingFrame(b),f=frame(ctx,model),angle=-.154,c=Math.cos(angle),s=Math.sin(angle);
  const local=b.points.map(p=>[(p[0]-model.x)*c-(p[1]-model.z)*s,(p[0]-model.x)*s+(p[1]-model.z)*c]);
  const mid=clipLocal(clipLocal(local,1,-26.4,false),1,11.1),parts=[
    {name:'south pavilion',points:clipLocal(local,1,11.1,false),height:14.8},
    {name:'north wing',points:clipLocal(local,1,-26.4),height:14.0},
    {name:'middle brick connector',points:clipLocal(mid,0,29.7),height:11.4},
    {name:'middle return',points:clipLocal(clipLocal(mid,0,29.7,false),1,-8.1,false),height:11.4},
    {name:'glazed entrance tower',points:clipLocal(clipLocal(mid,0,29.7,false),1,-8.1),height:17.0},
  ].filter(p=>p.points.length>=3);
  function band(a,b,y,h,color,surface='masonry',kind=1){
    const du=b[0]-a[0],dv=b[1]-a[1];f.physicalBox((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(du,dv),h,.27,surface,color,-Math.atan2(dv,du),kind);
  }
  function glazing(a,b,lo,hi,spacing=1.4){
    if(hi<=lo)return;
    const du=b[0]-a[0],dv=b[1]-a[1],len=Math.hypot(du,dv),count=Math.max(1,Math.round(len/spacing));
    for(let n=0;n<count;n++){
      const aa=[a[0]+du*n/count,a[1]+dv*n/count],bb=[a[0]+du*(n+1)/count,a[1]+dv*(n+1)/count];
      const levels=lo<4.4&&hi>4.4?[lo,4.4,hi]:[lo,hi];
      for(let band=0;band<levels.length-1;band++){
        const low=levels[band],high=levels[band+1];
        f.panel([[aa[0],low,aa[1]],[aa[0],high,aa[1]],[bb[0],high,bb[1]],[bb[0],low,bb[1]]],'glass',n%4===0?'#9ab6ba':'#759da6',low>=4.4?1:0);
      }
    }
    for(let n=0;n<=count;n++)f.physicalBox(a[0]+du*n/count,(hi+lo)/2,a[1]+dv*n/count,.065,hi-lo,.11,'metal','#b6c6c4',-Math.atan2(dv,du));
    for(let y=lo;y<=hi+.01;y+=.95)band(a,b,y,.055,'#b7c8c6','metal',0);
  }
  for(const part of parts){
    const area=part.points.reduce((n,p,i)=>n+p[0]*part.points[(i+1)%part.points.length][1]-part.points[(i+1)%part.points.length][0]*p[1],0);
    const q=area>0?part.points:part.points.slice().reverse(),world=q.map(p=>{const v=f.xyz(p[0],0,p[1]);return[v[0],v[2]];});
    for(const y of [.08,4.65,part.height])prism(ctx,world,b.ground+y,.20,'masonry',y===part.height?'#aeb9b7':'#c7c7bb');
    for(let i=0;i<q.length;i++){
      const a=q[i],cc=q[(i+1)%q.length],du=cc[0]-a[0],dv=cc[1]-a[1],len=Math.hypot(du,dv);if(len<.05)continue;
      const u=(a[0]+cc[0])/2,v=(a[1]+cc[1])/2,nu=dv/len;
      const campus=u>28&&nu>.25,field=nu<-.32&&len>12;
      if(part.name==='glazed entrance tower'&&campus){glazing(a,cc,.35,16.1,1.18);band(a,cc,16.6,1.0,'#b8c4c0','metal',0);}
      else if(campus&&part.name==='middle brick connector'||campus&&part.name==='middle return'){
        glazing(a,cc,.4,4.3);glazing(a,cc,6.0,8.65);band(a,cc,5.15,1.7,'#ba886b');band(a,cc,10.05,2.8,'#ba886b');
        for(let t=0;t<=len;t+=4.4)f.physicalBox(a[0]+du*t/len,5.7,a[1]+dv*t/len,.65,11.4,.34,'masonry','#ba886b',-Math.atan2(dv,du),1);
      }else if(campus){
        glazing(a,cc,.4,4.4);glazing(a,cc,5.2,part.height-1.0);band(a,cc,4.8,.8,'#a66f54');band(a,cc,part.height-.5,1.0,'#bec9c5','metal',0);
        for(let t=0;t<=len;t+=6.5)f.physicalBox(a[0]+du*t/len,2.4,a[1]+dv*t/len,.55,4.7,.34,'masonry','#ae7e61',-Math.atan2(dv,du),1);
      }else if(field){
        glazing(a,cc,.4,4.3,2.8);glazing(a,cc,8.0,part.height-.7,2.8);band(a,cc,6.15,3.7,'#ad785b');band(a,cc,part.height-.35,.7,'#c4cbc2','metal',0);
      }else{
        f.panel([[a[0],0,a[1]],[a[0],part.height,a[1]],[cc[0],part.height,cc[1]],[cc[0],0,cc[1]]],'masonry','#ac7c60',1);
      }
    }
  }
  // Thin broad canopies are a defining part of both photographed glazed wings.
  f.physicalBox(33.8,15.02,24.0,5.7,.22,29.8,'metal','#c1cbc8');
  f.physicalBox(37.0,17.23,-18.5,18.0,.24,19.2,'metal','#c1cbc8');
  for(const [u,v,y] of [[-5,18,15.1],[10,-37,14.3],[-10,-6,11.7]])f.physicalBox(u,y+.9,v,5.5,1.8,4.4,'masonry','#c2c9bf');
  void data;
  return true;
}

function metrics(b, fallbackHeight, fallbackRoof = 0) {
  const h = Number.isFinite(b.height) && b.height > 0 ? b.height : fallbackHeight;
  const r = Number.isFinite(b.roofHeight) ? Math.max(0, b.roofHeight) : fallbackRoof;
  return { h, r, top: h + r, measuredRoof: Boolean(b.measuredRoofSurface) };
}

// A local coordinate frame keeps roofs, bays and facade strips aligned with campus.
function frame(ctx, b, angle = -0.154) {
  const c = Math.cos(angle), s = Math.sin(angle), g = b.ground || 0;
  const p = (x, z) => [b.x + x * c + z * s, b.z - x * s + z * c];
  const colors={brick:'#a57559',stone:'#aaa58f',trim:'#d1cbb7',slate:'#464e50',glass:'#91aeb9',dark:'#343d3b',wood:'#65523d',red:'#a33035',concrete:'#a59d88',field:'#587a45',white:'#e2e3d6'};
  const xyz=(x,y,z)=>{const [px,pz]=p(x,z);return[px,g+y,pz];};
  function triangle(points,color,surface='masonry',kind=0){
    const world=points.map(v=>xyz(...v)),geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(world.flat(),3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,Math.hypot(...world[1].map((v,i)=>v-world[0][i])),0,0,Math.hypot(...world[2].map((v,i)=>v-world[0][i]))],2));
    geo.computeVertexNormals();ctx.add(paint(geo,color,kind),landmarkMaterials[surface]);
  }
  return {
    xyz,triangle,
    strut(a,b,w,d,surface,color){physicalBeam(ctx,xyz(...a),xyz(...b),w,d,surface,color);},
    physicalBox(x,y,z,w,h,d,surface,color,turn=0,kind=0){const [px,pz]=p(x,z);physicalBox(ctx,px,g+y,pz,w,h,d,surface,color,angle+turn,kind);},
    panel(points,surface='glass',color='#93acb9',kind=0){quad(ctx,points.map(v=>xyz(...v)),surface,color,kind);},
    gable(x,y,z,w,d,r,roofColor='#454b4b',faceColor='#a26a55',turn=0,kind=1){
      const cc=Math.cos(turn),ss=Math.sin(turn),q=(u,h,v)=>[x+u*cc+v*ss,y+h,z-u*ss+v*cc];
      const a=q(-w/2,0,-d/2),b1=q(-w/2,0,d/2),c1=q(-w/2,r,0),a2=q(w/2,0,-d/2),b2=q(w/2,0,d/2),c2=q(w/2,r,0);
      quad(ctx,[a,c1,c2,a2].map(v=>xyz(...v)),'metal',roofColor);
      quad(ctx,[c1,b1,b2,c2].map(v=>xyz(...v)),'metal',roofColor);
      // Roof overhangs need an underside. Without it ground views see sky
      // through the few decimetres between a projected gable and the wall.
      quad(ctx,[a,a2,b2,b1].map(v=>xyz(...v)),'metal',roofColor);
      const faces=Array.isArray(faceColor)?faceColor:[faceColor,faceColor];
      if(faces[0])triangle([a,b1,c1],faces[0],'masonry',kind);
      if(faces[1])triangle([a2,c2,b2],faces[1],'masonry',kind);
    },
    box(x, y, z, w, h, d, material, turn = 0) {
      const [px, pz] = p(x, z);
      physicalBox(ctx,px,g+y,pz,w,h,d,material==='glass'?'glass':material==='dark'||material==='slate'?'metal':'masonry',colors[material]||material,angle+turn,material==='brick'?1:material==='stone'?2:0);
    },
    roof(x, y, z, w, d, h, material, turn = 0) {
      const [px, pz] = p(x, z);
      ctx.roof(px, g + y, pz, w, d, h, material, angle + turn);
    },
    arch(x, y, z, w, h, d, material, turn = 0) {
      const [px, pz] = p(x, z);
      ctx.arch(px, g + y, pz, w, h, d, material, angle + turn);
    },
    cylinder(x, y, z, rt, rb, h, material, segments = 8) {
      const [px, pz] = p(x, z);
      const geo=new THREE.CylinderGeometry(rt,rb,h,segments);geo.translate(px,g+y,pz);ctx.add(paint(geo,colors[material]||material),landmarkMaterials.metal);
    },
  };
}

function higginsHouse(ctx, b) {
  const f = frame(ctx, b, -0.542);
  const { h, r, top, measuredRoof } = metrics(b, 8.4, 4.5);
  if (!measuredRoof && r > .05) {
    // Four actual footprint wings replace the earlier two oversized roof blocks.
    f.gable(-.5,h,-6.8,21.7,8.3,r,'#424744','#c2b9a2',0,0);
    f.gable(2.1,h,6.3,20,10.9,r,'#424744','#c2b9a2',Math.PI/2,0);
    f.gable(-15.3,h,.8,13.1,8.2,r*.88,'#424744','#c2b9a2',0,0);
    f.gable(7.9,h,-15.5,13.5,9.5,r,'#424744','#a7a18a',Math.PI/2,0);
  }
  // The stone entry tower is at the north outline's projecting turret, not the
  // middle of the courtyard. Its top stays inside the inherited measured ridge.
  if (!measuredRoof && r > .4) {
    const tt = top - .35;
    const turret=[];
    for(let n=0;n<8;n++){const a=Math.PI/8+n*Math.PI/4,p=f.xyz(-5.1+Math.cos(a)*3.1,0,-10.1+Math.sin(a)*3.3);turret.push([p[0],p[2]]);}
    prism(ctx,turret,b.ground||0,tt,'masonry','#a8a28e',3);
    for(let n=0;n<8;n++){
      const a=n*Math.PI/4;
      f.physicalBox(-5.1+Math.cos(a)*3.0,tt+.16,-10.1+Math.sin(a)*3.2,1.10,.68,.58,'masonry','#c3bea8',-a+Math.PI/2);
    }
  }
  // Refreshed July31,2026 original shows BRICK between dark timbers on this
  // right-hand courtyard wing (local z=-3.1). It supersedes the earlier
  // pale-plaster interpretation; the other Tudor wing keeps its buff infill.
  // Infill follows the existing three physical window apertures, not a solid
  // sheet over glazing. Bay dimensions remain estimates constrained by that wall.
  const front=-3.22,lo=-21.49,hi=-11.25,stride=(hi-lo)/3,ww=1.1;
  const gaps=[lo];
  for(let n=0;n<3;n++){const mid=lo+(n+.5)*stride;gaps.push(mid-ww/2,mid+ww/2);}
  gaps.push(hi);
  for(let n=0;n<gaps.length-1;n+=2){const a=gaps[n],c=gaps[n+1];f.physicalBox((a+c)/2,5.11,front,c-a,3.62,.08,'masonry','#9a6c52',0,1);}
  f.physicalBox((lo+hi)/2,3.62,front,hi-lo,.64,.08,'masonry','#9a6c52',0,1);
  f.physicalBox((lo+hi)/2,6.34,front,hi-lo,1.17,.08,'masonry','#9a6c52',0,1);
  for(const y of [3.38,6.78])f.physicalBox((lo+hi)/2,y,front-.07,hi-lo,.20,.13,'masonry','#564c3d');
  for(let n=0;n<=3;n++)f.physicalBox(lo+n*stride,5.08,front-.07,.16,3.4,.13,'masonry','#564c3d');
  // Retain the previously reviewed rear band too; the two are distinct faces.
  f.box(-15.4, h * .64, 4.7, 12.4, .24, .18, 'wood');
  for (const x of [-20.7, -17.2, -13.7, -10.2]) f.box(x, h * .76, 4.7, .24, h * .25, .18, 'wood');
  for(const z of [-2.6,.8,4.2])f.physicalBox(-21.92,h+r*.32,z,.14,r*.65,.14,'masonry','#564c3d');
  f.strut([-21.94,h,-3.1],[-21.94,h+r*.83,.8],.16,.16,'masonry','#564c3d');
  f.strut([-21.94,h,4.7],[-21.94,h+r*.83,.8],.16,.16,'masonry','#564c3d');
  // Viewed courtyard close-up: stone turret, leaded window and a small gabled porch.
  f.physicalBox(-5.1,4.85,-13.45,1.5,2.1,.12,'metal','#576564');
  for(const xx of [-5.62,-5.1,-4.58])f.physicalBox(xx,4.85,-13.55,.055,2.1,.10,'masonry','#c3bea7');
  f.physicalBox(-5.1,4.85,-13.57,1.55,.07,.1,'masonry','#c3bea7');
  // July31,2026 original: the projecting porch gable and door are dark
  // weathered carved timber, not a pale stone pediment or shiny metal leaf.
  // Keep the reviewed porch/door envelope and threshold; fine carving is omitted.
  f.physicalBox(-5.1,1.25,-14.5,1.35,2.5,.2,'masonry','#6b514b',0,0);
  f.gable(-5.1,2.3,-14.9,3.6,3.5,1.9,'#3d4542','#6b514b',Math.PI/2,0);
  for(const x of [-16,-9,8]){
    f.physicalBox(x,h+r*.45,-6.5,.8,3.8,.8,'masonry','#875e4a',0,1);
    f.physicalBox(x,h+r*.45+1.9,-6.5,1.0,.22,1.0,'masonry','#b2aa91');
  }
}

function bartlett(ctx, b) {
  const f = frame(ctx, b);
  const { h, r, measuredRoof } = metrics(b, 8.4, 4.7);
  if (!measuredRoof && r > .05) {
    // WPI's front photograph shows twin WEST-facing gables flanking the entry.
    f.gable(0,h,-12.4,20.0,15.8,r,'#424b4d','#ad7762');
    f.gable(0,h,12.4,20.0,15.8,r,'#424b4d','#ad7762');
    f.gable(2,h,0,11,13.5,r*.72,'#424b4d','#ad7762',Math.PI/2);
  }
  f.panel([[-6.45,.2,-4.7],[-6.45,.2,4.7],[-6.45,3.5,4.7],[-6.45,3.5,-4.7]],'glass','#9fb3bc');
  f.panel([[-6.45,3.7,-4.7],[-6.45,3.7,4.7],[-6.45,7.25,4.7],[-6.45,7.25,-4.7]],'glass','#9fb3bc',1);
  // Five narrow upper connector modules and recessed entrance leaves are
  // visible in the WPI front photograph; the connector is not an empty void.
  for(const z of [-4.65,-2.8,-.95,.95,2.8,4.65])f.physicalBox(-6.57,5.45,z,.16,3.1,.11,'masonry','#d1cec1');
  for(const z of [-2.1,-.7,.7,2.1]){
    f.physicalBox(-6.61,1.45,z,.13,2.65,.065,'metal','#444e4e');
    f.physicalBox(-6.63,1.45,z+.12,.055,.65,.035,'metal','#bcc2b8');
  }
  f.physicalBox(-6.60,2.8,0,.15,.09,5.6,'metal','#444e4e');
  f.box(-8, h * .48, 0, 3.3, .38, 9.8, 'trim');
  for (const z of [-4.65, 4.65]) f.box(-9.4, h * .24, z, .45, h * .48, .45, 'trim');
  // White two-storey portico, glazed connector and broad entrance stair.
  f.physicalBox(-9.75,3.7,0,.3,.38,11.0,'masonry','#dedbd0');
  f.physicalBox(-9.75,7.25,0,.3,.38,11.0,'masonry','#dedbd0');
  for(const z of [-4.65,4.65])f.physicalBox(-9.75,3.8,z,.38,7.25,.38,'masonry','#dedbd0');
  for(const z of [-12.4,12.4]){
    f.physicalBox(-10.1,h+r*.54,z,.13,1.25,.32,'glass','#79919b');
  }
  for(let n=0;n<6;n++)f.physicalBox(-13.4+n*.46,-.8+n*.14,0,.54,.16,13.5,'masonry','#bebcae');
}

function harrington(ctx,b){
  const f=frame(ctx,b),{h,r}=metrics(b,7.1,6.3),ridge=h+r;
  // Broad clean gym roof. The front triangle remains glazing rather than an
  // opaque white gable hiding the curtain wall.
  f.gable(-3.8,h,-.3,46,72,r,'#bfc7c7',[null,'#a77662'],Math.PI/2);
  for(const x of [-21.2,13.4]){
    f.physicalBox(x,6.9,21.4,4.8,13.8,5.7,'masonry','#956956',0,1);
    f.physicalBox(x,9.0,24.31,3.7,8.2,.16,'metal','#3c4546');
    for(let y=5.1;y<13.1;y+=.18)f.physicalBox(x,y,24.43,3.7,.045,.16,'metal','#b5c0bd');
    f.physicalBox(x,2.45,24.35,3.7,4.5,.08,'glass','#8aa4af');
    for(const dx of [-1.6,0,1.6])f.physicalBox(x+dx,2.45,24.44,.08,4.5,.15,'masonry','#d6dcd7');
  }
  const left=-17.5,right=10.0,z=22.2,top=x=>h+r*(1-Math.abs(x+3.8)/36);
  for(let n=0;n<12;n++){
    const a=left+(right-left)*n/12,c=left+(right-left)*(n+1)/12;
    f.panel([[a,3.2,z],[c,3.2,z],[c,top(c)-.12,z],[a,top(a)-.12,z]],'glass',n%3===0?'#a2b6c1':'#8ca5b2',1);
  }
  for(let n=0;n<=12;n++){
    const x=left+(right-left)*n/12,t=top(x);f.physicalBox(x,(3.2+t)/2,z+.11,.10,t-3.2,.20,'masonry','#cfd6d1');
  }
  f.physicalBox(-3.75,7.0,z+.12,27.5,.13,.22,'masonry','#cfd6d1');
  f.physicalBox(-3.75,3.2,24.2,20.4,.35,4.4,'masonry','#dde0d6');
  for(let i=0;i<6;i++){
    const x=-11.2+i*3.0;f.physicalBox(x,1.38,26.4,2.85,2.65,.06,'glass','#92a9b1');
    for(const dx of [-1.39,0,1.39])f.physicalBox(x+dx,1.38,26.49,.09,2.8,.15,'masonry','#d2d6ca');
    f.physicalBox(x,2.72,26.49,2.85,.1,.15,'masonry','#d2d6ca');
    // Close the visible sky strip between the entrance leaves and canopy.
    // The WPI exterior shows a continuous glazed/white-framed door head here.
    f.physicalBox(x,2.89,26.4,2.85,.24,.06,'glass','#92a9b1');
    f.physicalBox(x,3.02,26.49,2.85,.10,.15,'masonry','#d2d6ca');
  }
  void ridge;
}

function alden(ctx,b){
  const f=frame(ctx,b),{h,r,top}=metrics(b,11.3,7.2),rearH=h*.77;
  // The main gable aligns with the north auditorium wall; the stone entry
  // projects 3m farther into the Quad, not the full roof volume.
  f.gable(.9,h,-9.0,28.4,22.6,r,'#444b48','#a26a55',Math.PI/2);
  f.gable(1.2,rearH,13.5,18.1,34.1,r*.78,'#444b48','#a26a55',Math.PI/2);
  // The Gothic main entrance faces NORTH into the Quad. The earlier model put
  // the entrance on the opposite, broad music-wing elevation.
  const z=-26.72;
  f.physicalBox(.8,3.25,z,12.7,6.5,.30,'masonry','#c8c3b2');
  f.physicalBox(.8,7.2,z-.03,7.2,6.5,.25,'masonry','#d5cfbe');
  const sh=new THREE.Shape();sh.moveTo(-4.2,0);sh.lineTo(-4.2,5.0);sh.quadraticCurveTo(-4.2,8.3,0,10.5);sh.quadraticCurveTo(4.2,8.3,4.2,5.0);sh.lineTo(4.2,0);sh.closePath();
  const hole=new THREE.Path();hole.moveTo(-3.72,.25);hole.lineTo(3.72,.25);hole.lineTo(3.72,4.9);hole.quadraticCurveTo(3.72,7.9,0,9.94);hole.quadraticCurveTo(-3.72,7.9,-3.72,4.9);hole.closePath();sh.holes.push(hole);
  const arch=new THREE.ExtrudeGeometry(sh,{depth:.25,bevelEnabled:false,curveSegments:12});arch.rotateY(-.154+Math.PI);const portal=f.xyz(.8,.3,z-.20);arch.translate(...portal);ctx.add(paint(arch,'#d9d3c0'),landmarkMaterials.masonry);
  for(const x of [-2.3,-1.25,-.2,.85,1.9,2.95,4.0])f.physicalBox(x,8.2,z-.33,.10,3.3,.12,'masonry','#b7b2a2');
  // North Quad grade is 3.17m above the low south survey datum. Doors at
  // body y=0 were completely buried in the preserved hillside.
  // Source front photo has solid brick flanks over a continuous stone base,
  // not the two large generic sash windows formerly visible beside the portal.
  // These two short north-facing returns stop at the projecting portal sides.
  for(const [a,c,zFace] of [[-9.84,-5.56,-23.34],[6.95,11.59,-23.44]]){
    f.physicalBox((a+c)/2,3.35,zFace,c-a,6.7,.14,'masonry','#c8c3b2');
    f.physicalBox((a+c)/2,(6.7+h)/2,zFace,c-a,h-6.7,.14,'masonry','#a26a55',0,1);
  }
  const entry=3.2;
  for(const x of [-.28,1.72])f.physicalBox(x,entry+1.55,z-.42,1.82,2.95,.14,'metal','#71553d');
  f.physicalBox(.72,entry+3.12,z-.45,4.0,.15,.18,'masonry','#ddd5c0');
  f.physicalBox(.72,entry+.03,z-.52,4.15,.12,.7,'masonry','#c8c1ae');
  for(const x of [-9.7,11.6]){
    f.physicalBox(x,6.5,-23.45,.75,13,.80,'masonry','#c9c4b2');
    f.physicalBox(x,13.12,-23.45,.96,.4,1.02,'masonry','#d5ceba');
  }
  const rose=new THREE.RingGeometry(.32,.47,12);rose.rotateY(-.154+Math.PI);rose.translate(...f.xyz(.8,13.6,-26.92));ctx.add(paint(rose,'#d5cfba'),landmarkMaterials.masonry);
  const tt=Math.min(top,h+r*.74);
  f.physicalBox(-13.1,tt/2,8.2,5.1,tt,5.1,'masonry','#9e6954',0,1);
  f.physicalBox(-13.1,tt-.2,8.2,5.5,.4,5.5,'masonry','#cfc8b4');
  for(const x of [-15.25,-13.1,-10.95])for(const z1 of [5.7,10.7])f.physicalBox(x,tt+.25,z1,.9,.75,.7,'masonry','#c9c3af');
}

function stadium(ctx, b) {
  const f = frame(ctx, b, -0.6025);
  // The OSM ring is the 110m x 57m playing surface, not an axis-aligned rectangle.
  f.box(0, 0.035, 0, 53.8, 0.06, 109.7, 'field');
  // WPI's 2022 aerial shows green end zones; the red surface is the outer track.
  for (const x of [-24.384, 24.384]) f.box(x, 0.13, 0, 0.14, 0.05, 109.7, 'white');
  for (let n = -5; n <= 5; n++) {
    const z = n * 9.144;
    f.box(0, 0.13, z, 48.768, 0.05, 0.13, 'white');
  }
  for (let n = -24; n <= 24; n++) {
    for (const x of [-6.2, 6.2]) f.box(x, 0.13, n * 1.8288, 0.65, 0.05, 0.09, 'white');
  }
  // The 2026 aerial shows yellow soccer markings over the white football grid.
  for(const x of [-26.1,26.1])f.physicalBox(x,.18,0,.095,.025,100.6,'masonry','#d8bd48');
  for(const z of [-50.3,0,50.3])f.physicalBox(0,.18,z,52.2,.025,.095,'masonry','#d8bd48');
  for(const end of [-1,1]){
    const line=end*(50.3-16.5);f.physicalBox(0,.18,line,40.3,.025,.095,'masonry','#d8bd48');
    for(const x of [-20.15,20.15])f.physicalBox(x,.18,end*(50.3-8.25),.095,.025,16.5,'masonry','#d8bd48');
  }
  const circle=new THREE.RingGeometry(9.10,9.20,64);circle.rotateX(-Math.PI/2);circle.translate(b.x,(b.ground||0)+.19,b.z);ctx.add(paint(circle,'#d8bd48'),landmarkMaterials.masonry);
  for (const end of [-1, 1]) {
    f.cylinder(0, 2, end * 54.8, 0.13, 0.13, 4, 'white');
    f.box(0, 4, end * 54.8, 5.6, 0.17, 0.17, 'white');
    for (const x of [-2.8, 2.8]) f.cylinder(x, 6.4, end * 54.8, 0.09, 0.09, 4.8, 'white');
  }
  // Three simple seating tiers and a press box outside the field boundary.
  for (let tier = 0; tier < 3; tier++) {
    f.box(-32.1 - tier * 1.5, 0.8 + tier * 0.9, 0, 1.3, 0.35, 52, 'white');
  }
  f.box(-36.3, 4.1, 0, 4, 3, 10, 'red');
  f.box(-33.95, 4.4, 0, 0.15, 1.4, 7.6, 'field');
}

export function decorateWest(ctx, landmarks) {
  const builders = {
    '152166125': higginsHouse,
    '87658314': bartlett,
    '87658315': stadium,
    '87658294': harrington,
    '87658333': alden,
  };
  for (const b of landmarks) builders[b.id]?.(ctx, b);
}

// Ground-level comparison cameras. Y values are relative to each building's
// ground datum; the parent review harness adds that datum before rendering.
export const westReview={
  '152166125':{name:'Higgins courtyard turret',position:[-52.6,2.2,-197.9],target:[-69.0,5.8,-171.5]},
  '87658314':{name:'Bartlett west portico',position:[-128.0,2.2,21.2],target:[-76.7,6.0,29.2]},
  '87658333':{name:'Alden north Gothic entrance',position:[-24.4,2.2,24.0],target:[-34.3,9.4,74.4]},
  '87658294':{name:'Harrington south glazing',position:[-148.1,2.2,6.7],target:[-142.2,7.2,-30.7]},
  '152166085':{name:'Recreation quad facade',position:[-96.2,2.2,2.3],target:[-184.0,8.2,-23.0]},
  '87658315':{name:'Alumni Stadium south end',position:[-360.0,2.2,68.2],target:[-311.8,1.0,-1.9]},
};
