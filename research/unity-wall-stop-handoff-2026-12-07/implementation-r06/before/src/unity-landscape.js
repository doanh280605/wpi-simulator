import * as THREE from 'three';
import P from '../data/unity/planting-layout.json' with {type:'json'};
import S from '../data/unity/site-object-layout.json' with {type:'json'};
import {unityPoint} from './landmarks/unity-hall.js';
import {segmentDistance} from './physics.js';

// Finished-photo plant masses. The original terrain, routes and tree inventory
// remain intact; only the narrow upper beds use the finished terrace datum.
const TAU=Math.PI*2;
function random(seed){let n=seed;const next=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};next.state=()=>n;return next;}
function inside(x,z,ring){let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
const colors=['#567348','#778447','#9a9657','#bca66b','#657545'].map(c=>new THREE.Color(c));
function geometry(p,c){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g;}
function triangle(p,c,a,b,d,tint){p.push(...a,...b,...d);for(let i=0;i<3;i++)c.push(tint.r,tint.g,tint.b);}
function grassForm(){
 const p=[],c=[],rng=random(72081);
 for(let i=0;i<13;i++){
  const a=i*2.39996,h=.40+rng()*.43,r=.045+rng()*.13,lean=.22+rng()*.27,w=.012+rng()*.018;
  const points=[];for(let j=0;j<4;j++){const t=j/3,rad=r*t+lean*t*t;points.push([Math.cos(a)*rad,h*t,Math.sin(a)*rad]);}
  const tint=colors[i%colors.length];
  for(let j=0;j<3;j++){const b=points[j],d=points[j+1],w0=w*(1-j/3),w1=w*(1-(j+1)/3),sx=Math.sin(a),sz=-Math.cos(a),l=[b[0]-sx*w0,b[1],b[2]-sz*w0],r0=[b[0]+sx*w0,b[1],b[2]+sz*w0],l1=[d[0]-sx*w1,d[1],d[2]-sz*w1],r1=[d[0]+sx*w1,d[1],d[2]+sz*w1];triangle(p,c,l,r0,r1,tint);triangle(p,c,l,r1,l1,tint);}
 }
 return geometry(p,c);
}
function shrubForm(autumn=false){
 const p=[],c=[],wood=[],wc=[],rng=random(autumn?9021:5341),up=new THREE.Vector3(0,1,0),stemColor=new THREE.Color('#625136');
 function stem(a,b,r){const aa=new THREE.Vector3(...a),bb=new THREE.Vector3(...b),len=aa.distanceTo(bb),g=new THREE.CylinderGeometry(r*.4,r,len,5,1);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,bb.clone().sub(aa).normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());const a1=g.toNonIndexed().attributes.position.array;wood.push(...a1);for(let i=0;i<a1.length/3;i++)wc.push(stemColor.r,stemColor.g,stemColor.b);g.dispose();}
 const palette=(autumn?['#9f3c26','#bb5b2d','#cd833a','#c29e46','#6b793c']:['#344c2e','#4d6637','#66783f','#8a8846','#a0894d']).map(v=>new THREE.Color(v));
 for(let i=0;i<8;i++){
  const ang=i*2.39996,height=.50+rng()*.48,end=[Math.cos(ang)*(.25+rng()*.33),height,Math.sin(ang)*(.25+rng()*.33)];stem([0,0,0],end,.014);
  for(let j=0;j<22;j++){
   const t=.27+rng()*.73,a=ang+rng()*TAU,rr=.08+rng()*.20,center=[end[0]*t+Math.cos(a)*rr,end[1]*t+(rng()-.3)*.16,end[2]*t+Math.sin(a)*rr],len=.075+rng()*.065,w=len*(.33+rng()*.2),tilt=rng()*.8-.4;
   const along=[Math.cos(a)*len,tilt*len,Math.sin(a)*len],across=[-Math.sin(a)*w,w*.36,Math.cos(a)*w],v=(s,t)=>center.map((q,k)=>q+along[k]*s+across[k]*t),tint=palette[Math.floor(rng()*palette.length)];
   const b=v(-1,0),l=v(-.3,-1),tip=v(1,0),r=v(-.3,1),mid=v(0,0);mid[1]+=.015;triangle(p,c,b,l,mid,tint);triangle(p,c,l,tip,mid,tint);triangle(p,c,tip,r,mid,tint);triangle(p,c,r,b,mid,tint);
  }
 }
 return {leaf:geometry(p,c),wood:geometry(wood,wc)};
}
export function createUnityLandscape(scene,height,upper,paths=[]){
 const group=new THREE.Group();group.name='Unity source-based planting';scene.add(group);
 let rng=random(891151);const grass=[],shrubs=[],beds=[],stats=[];
 const base=(bed,u,v)=>{const p=unityPoint(u,v);let soil=upper-.11;
  if(bed.id==='PB01'&&bed.wallEdge){let distance=Infinity;for(let i=1;i<bed.wallEdge.length;i++){const a=bed.wallEdge[i-1],b=bed.wallEdge[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((u-a[0])*dx+(v-a[1])*dz)/(dx*dx+dz*dz)));distance=Math.min(distance,Math.hypot(u-a[0]-t*dx,v-a[1]-t*dz));}soil=upper-.25+.14*Math.min(1,distance/.55);}
  return bed.elevation==='upper-bed'?Math.max(height(p[0],p[2]),soil):height(p[0],p[2]);};
 const sideRoutes=paths.filter(p=>p.id==='1019764629');
 const onSideRoute=(u,v)=>{const [x,,z]=unityPoint(u,v);return sideRoutes.some(p=>p.points.some((a,i)=>i>0&&segmentDistance(x,z,p.points[i-1],a)<(p.width||2.1)/2+.15));};
 const valid=(bed,u,v)=>inside(u,v,bed.polygon)&&!inside(u,v,P.clearPaving)&&!(bed.id==='PB04'&&(sideRoutes.length?onSideRoute(u,v):u>9.5&&u<18.2));
 const newPaving=S.paving.filter(s=>s.id==='PV03'||s.id==='PV04'),onNewPaving=(u,v)=>newPaving.some(s=>inside(u,v,s.ring));
 for(const bed of P.beds){
  // Lock independent bed streams to the pre-correction states. Expanding PB01
  // must not reshuffle any existing PB02/PB03/PB04 specimen.
  rng=random(({PB01:891151,PB02:3409504033,PB03:289877275,PB04:278580215})[bed.id]);
  const seedStart=rng.state();
  const us=bed.polygon.map(p=>p[0]),vs=bed.polygon.map(p=>p[1]),minU=Math.min(...us),maxU=Math.max(...us),minV=Math.min(...vs),maxV=Math.max(...vs),p=[],c=[],tint=new THREE.Color(bed.id==='PB03'?'#514a32':'#514333'),step=bed.id==='PB01'?.085:.37;
  // Fine terrain-conforming cells keep the mulch underneath every grass tuft.
  for(let u=minU;u<maxU;u+=step)for(let v=minV;v<maxV;v+=step){const corners=[[u,v],[Math.min(u+step,maxU),v],[Math.min(u+step,maxU),Math.min(v+step,maxV)],[u,Math.min(v+step,maxV)]];if(!corners.every(([x,z])=>valid(bed,x,z)&&!onNewPaving(x,z)))continue;const q=corners.map(([x,z])=>unityPoint(x,z,base(bed,x,z)+.025));triangle(p,c,q[0],q[2],q[1],tint);triangle(p,c,q[0],q[3],q[2],tint);}
  if(p.length){const mesh=new THREE.Mesh(geometry(p,c),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));mesh.name=bed.id+' photo-traced mulch';mesh.receiveShadow=true;group.add(mesh);beds.push(mesh);}
  let ng=0,ns=0;
  // Consume each original random stream before masking new paving, preserving
  // the position and appearance of every plant outside the new terraces.
  for(let u=minU;u<maxU;u+=bed.grassSpacing)for(let v=minV;v<maxV;v+=bed.grassSpacing){const x=u+(rng()-.5)*bed.grassSpacing*.72,z=v+(rng()-.5)*bed.grassSpacing*.72;if(!valid(bed,x,z))continue;const row={u:x,v:z,y:base(bed,x,z)+.03,scale:(bed.id==='PB03'?.30:.36)+rng()*.22,angle:rng()*TAU};if(onNewPaving(x,z))continue;grass.push(row);ng++;}
  if(bed.shrubSpacing)for(let u=minU+.4;u<maxU-.25;u+=bed.shrubSpacing)for(let v=minV+.4;v<maxV-.25;v+=bed.shrubSpacing){const x=u+(rng()-.5)*.34,z=v+(rng()-.5)*.34;if(!valid(bed,x,z))continue;if(bed.id==='PB01'&&rng()<.60)continue;if(bed.id==='PB04'&&rng()<.34)continue;const row={u:x,v:z,y:base(bed,x,z)+.025,scale:bed.shrubHeight*(.8+rng()*.35),angle:rng()*TAU,autumn:bed.id==='PB04'&&rng()<.48};if(onNewPaving(x,z))continue;shrubs.push(row);ns++;}
  stats.push({id:bed.id,seedStart,grassTufts:ng,shrubs:ns});
 }
 const dummy=new THREE.Object3D(),plantMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.92});
 function instances(geo,rows,name){if(!rows.length)return;const mesh=new THREE.InstancedMesh(geo,plantMat,rows.length);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;for(const [i,p]of rows.entries()){dummy.position.fromArray(unityPoint(p.u,p.v,p.y));dummy.scale.setScalar(p.scale);dummy.rotation.set(0,p.angle,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.computeBoundingSphere();group.add(mesh);}
 instances(grassForm(),grass,'Sedge matrix / individual curved blades');
 for(const autumn of [false,true]){const rows=shrubs.filter(p=>p.autumn===autumn),forms=shrubForm(autumn);instances(forms.leaf,rows,autumn?'South russet shrub leaves':'Evergreen low shrub leaves');instances(forms.wood,rows,'Low shrub branching stems');}
 // Source climbers are sparse sprays on the concrete, never a solid green curtain.
 const vineP=[],vineC=[],vineColor=new THREE.Color('#4c6435');let vineLeaves=0;
 for(const v of P.climbers.v){const root=unityPoint(P.climbers.u,v),bottom=height(root[0],root[2]),max=Math.min(upper-.35,bottom+2.2+rng()*1.6);for(let y=bottom+.12;y<max;y+=.11){const stemV=v+Math.sin(y*2+v)*.17;for(const side of [-1,1]){const spread=.08+(y-bottom)*.12*rng(),vv=stemV+side*spread,q=unityPoint(P.climbers.u+.015,vv,y),sz=.055+rng()*.03;triangle(vineP,vineC,[q[0],q[1]-sz,q[2]],[q[0]+.018,q[1]+sz,q[2]-sz],[q[0]+.025,q[1]+sz*.45,q[2]+sz],vineColor);vineLeaves++;}}}
 const vines=new THREE.Mesh(geometry(vineP,vineC),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));vines.name='VC01 sparse retaining-wall climbers';group.add(vines);
 group.userData.plantingStats={beds:stats,grassTufts:grass.length,shrubs:shrubs.length,vineLeaves,clearOriginalPaths:sideRoutes.map(p=>p.id),pathPlantingSetbackMetres:.15};
 return {group,shrubCount:shrubs.length,groundcoverCount:grass.length,beds:stats,classification:'Source-local estimated planting; original inventory retained'};
}
