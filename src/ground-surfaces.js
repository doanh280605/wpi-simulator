import * as THREE from 'three';
import {surfaceHeight} from './walking-surfaces.js';
import {prepareGroundPriority,clipGroundPriorityEdges} from './unity-shortcut.js';

// Original repeating material studies; reference photographs are never textures.
// UVs are metres in the campus coordinate frame, so joints retain a real scale.
const tiles={asphalt:2,concrete:3,pavers:1.6,brick:1.92,gravel:2,dirt:2,mulch:1.6,track:2,grass:2};
const palettes={asphalt:[89,92,91],concrete:[181,179,168],pavers:[139,134,121],brick:[154,91,69],gravel:[137,127,105],dirt:[119,94,65],mulch:[88,68,49],track:[153,78,65],grass:[111,126,71]};
let state=10103;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
export function surfaceMaterial(kind){
 const size=512,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const c=canvas.getContext('2d'),base=palettes[kind]||palettes.concrete;
 c.fillStyle='rgb('+base.join(',')+')';c.fillRect(0,0,size,size);
 const brick=kind==='brick'||kind==='pavers';
 if(brick){
  c.fillStyle=kind==='brick'?'#7f786a':'#77776c';c.fillRect(0,0,size,size);
  const w=64,h=32;
  if(kind==='pavers'){
   for(let y=-2;y<18;y++)for(let x=-2;x<18;x++){const k=((x-y)%4+4)%4;if(k!==0&&k!==3)continue;const v=(random()-.5)*24;c.fillStyle='rgb('+base.map(n=>Math.round(n+v)).join(',')+')';c.fillRect(x*32+1,y*32+1,k===0?62:30,k===0?30:62);}
  }else for(let row=0;row<16;row++)for(let col=-1;col<9;col++){
   const v=(random()-.5)*30+(random()<.12?-22:0),x=col*w+(row%2)*w/2,y=row*h;
   c.fillStyle='rgb('+base.map(n=>Math.round(n+v)).join(',')+')';c.fillRect(x+1.3,y+1.3,w-2.6,h-2.6);
  }
 }else if(kind==='concrete'){
  for(let y=0;y<size;y+=256)for(let x=0;x<size;x+=256){const v=(random()-.5)*8;c.fillStyle='rgb('+base.map(n=>Math.round(n+v)).join(',')+')';c.fillRect(x+1,y+1,254,254);}
  c.strokeStyle='#85857d';c.lineWidth=1.6;for(let i=0;i<=512;i+=256){c.beginPath();c.moveTo(i,0);c.lineTo(i,512);c.stroke();c.beginPath();c.moveTo(0,i);c.lineTo(512,i);c.stroke();}
 }
 const pixels=c.getImageData(0,0,size,size),bump=new Uint8Array(size*size*4);
 for(let i=0;i<pixels.data.length;i+=4){
  const n=(random()-.5)*(kind==='track'?18:kind==='asphalt'?27:kind==='grass'?30:kind==='dirt'?31:kind==='mulch'?40:13);
  for(let k=0;k<3;k++)pixels.data[i+k]=Math.max(0,Math.min(255,pixels.data[i+k]+n));
  const value=brick?(pixels.data[i]+pixels.data[i+1])*.40+45:128+n*2;
  bump[i]=bump[i+1]=bump[i+2]=Math.max(0,Math.min(255,value));bump[i+3]=255;
 }
 c.putImageData(pixels,0,0);
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;
 const relief=new THREE.DataTexture(bump,size,size,THREE.RGBAFormat);relief.wrapS=relief.wrapT=THREE.RepeatWrapping;relief.magFilter=THREE.LinearFilter;relief.minFilter=THREE.LinearMipmapLinearFilter;relief.generateMipmaps=true;relief.needsUpdate=true;
 return new THREE.MeshStandardMaterial({map,bumpMap:relief,bumpScale:brick?.009:kind==='track'?.003:kind==='asphalt'?.006:.004,roughness:kind==='grass'?1:.96,metalness:0});
}

export function surfaceTriangles(surface,maxEdge=3){
 if(surface.meshTriangles){
  const bytes=Uint8Array.from(atob(surface.meshTriangles),c=>c.charCodeAt(0)),values=new Float32Array(bytes.buffer),out=[],[sx,sz]=surface.meshScale||[1,1];
  if(values.length%6||!values.every(Number.isFinite))throw new Error('Campus paving geometry is invalid. Reload to download the current campus.');
  for(let i=0;i<values.length;i+=6)out.push([[values[i]/sx,values[i+1]/sz],[values[i+2]/sx,values[i+3]/sz],[values[i+4]/sx,values[i+5]/sz]]);
  return out;
 }
 // Quantisation can bring a closing point back onto its first point. Earcut's
 // duplicate-end removal must use the same flattened indexing as the faces.
 const rings=[surface.ring,...surface.holes].map(r=>r.filter((p,i)=>!i||p[0]!==r[i-1][0]||p[1]!==r[i-1][1]).slice());
 for(const r of rings)if(r.length>1&&r[0][0]===r.at(-1)[0]&&r[0][1]===r.at(-1)[1])r.pop();
 const points=rings.flat(),vectors=rings.map(r=>r.map(p=>new THREE.Vector2(p[0],-p[1])));
 const faces=THREE.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1)),out=[];
 function split(a,b,c,depth=0){
  const dist=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2;
  const limit=typeof maxEdge==='function'?maxEdge((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3):maxEdge;
  const d=[dist(a,b),dist(b,c),dist(c,a)],long=Math.max(...d);if(depth<22&&long>limit**2){const i=d.indexOf(long),v=[a,b,c],p=v[i],q=v[(i+1)%3],r=v[(i+2)%3],mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];split(p,mid,r,depth+1);split(mid,q,r,depth+1);}else out.push([a,b,c]);
 }
 for(const face of faces)split(...face.map(i=>points[i]));return out;
}

export function buildSurfaces(scene,data,height){
 const group=new THREE.Group();group.name='Campus paving';const batches=new Map(),priority=prepareGroundPriority(data,height);group.userData.groundPriority=priority.metadata;
 const bucket=(kind,x,z,s)=>{const key=kind+','+Math.floor(x/100)+','+Math.floor(z/100)+(s.support?','+s.support.id:'');if(!batches.has(key))batches.set(key,{kind,p:[],uv:[],surface:s});return batches.get(key);};
 const color={asphalt:'#85877f',concrete:'#b7b7ac',brick:'#9d6a51',pavers:'#99998b',gravel:'#aca28b',dirt:'#775e41',mulch:'#66523d',track:'#994e41',grass:'#839355'};
 const materials={};const getMaterial=kind=>materials[kind]||(materials[kind]=surfaceMaterial(kind));
 const angle=-.15;
 // Finished local grades need the paving triangles to sample the same curve.
 // Existing baked triangles and distant surfaces keep their original detail.
 function* refined(triangle,depth=0){
  const limit=height.pavingResolution?.(triangle)??Infinity,d=triangle.map((p,i)=>{const q=triangle[(i+1)%3];return (p[0]-q[0])**2+(p[1]-q[1])**2;});
  if(depth<18&&Math.max(...d)>limit*limit){const i=d.indexOf(Math.max(...d)),a=triangle[i],b=triangle[(i+1)%3],c=triangle[(i+2)%3],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];yield* refined([a,mid,c],depth+1);yield* refined([mid,b,c],depth+1);}else yield triangle;
 }
 for(const s of data.groundSurfaces||[]){
  for(const original of surfaceTriangles(s,(x,z)=>s.support?.mode==='navd88-profile'?.6:x> -230&&x<240&&z> -260&&z<170?4:12))for(const patch of priority.split(s,original))for(const triangle of refined(patch.triangle)){
   const kind=patch.material,tile=tiles[kind]||3,offset=kind==='grass'?.012:kind==='mulch'?.018:.045,b=bucket(kind,triangle.reduce((a,p)=>a+p[0]/3,0),triangle.reduce((a,p)=>a+p[1]/3,0),s);
   for(const [x,z] of triangle){b.p.push(x,surfaceHeight(s,x,z,height)+offset,z);const r=kind==='pavers'?Math.PI/4:0,c=Math.cos(angle+r),n=Math.sin(angle+r);b.uv.push((c*x+n*z)/tile,(-n*x+c*z)/tile);}
  }
 }
 for(const b of batches.values()){
  const h=(x,z)=>surfaceHeight(b.surface,x,z,height);
  const normals=[];for(let i=0;i<b.p.length;i+=3){const x=b.p[i],z=b.p[i+2],nx=h(x-.5,z)-h(x+.5,z),nz=h(x,z-.5)-h(x,z+.5),len=Math.hypot(nx,1,nz);normals.push(nx/len,1/len,nz/len);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  const mesh=new THREE.Mesh(geo,getMaterial(b.kind));mesh.receiveShadow=true;mesh.name='Paving · '+b.kind;group.add(mesh);
 }
 // Narrow edge profiles follow actual surface polygons, including curved lawns.
 // Test a point across each edge: shared paving junctions stay open and flush.
 const index=new Map(),cell=20;
 for(const s of data.groundSurfaces||[]){const xs=s.ring.map(p=>p[0]),zs=s.ring.map(p=>p[1]);for(let x=Math.floor(Math.min(...xs)/cell);x<=Math.floor(Math.max(...xs)/cell);x++)for(let z=Math.floor(Math.min(...zs)/cell);z<=Math.floor(Math.max(...zs)/cell);z++){const key=x+','+z;if(!index.has(key))index.set(key,[]);index.get(key).push(s);}}
 const inside=(x,z,r)=>{let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;};
 const paved=(x,z)=>(index.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]).some(s=>!['grass','mulch'].includes(s.material)&&inside(x,z,s.ring)&&!s.holes.some(r=>inside(x,z,r)));
 const edgePos=[],edgeColor=[];
 function quad(p,color){const c=new THREE.Color(color);for(const i of [0,1,2,0,2,3]){edgePos.push(...p[i]);edgeColor.push(c.r,c.g,c.b);}}
 for(const s of data.groundSurfaces||[]){
  if(s.support||!['asphalt','concrete','pavers','brick'].includes(s.material))continue;
  for(const ring of [s.ring,...s.holes])for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.05)continue;
   const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(mx< -210||mx>215||mz< -255||mz>145)continue;
   let nx=-dz/len,nz=dx/len;if(paved(mx+nx*.18,mz+nz*.18)){nx=-nx;nz=-nz;}if(paved(mx+nx*.18,mz+nz*.18))continue;
   const brick=s.material==='brick',top=brick?.07:s.material==='asphalt'?.15:.10,width=brick?.13:.17,steps=Math.ceil(len/2);
   for(let j=0;j<steps;j++){
    const point=(t,side,y)=>{const x=a[0]+dx*t+nx*side,z=a[1]+dz*t+nz*side;return[x,height(x,z)+y,z]};
    const t=j/steps,u=(j+1)/steps,shade=j%3===0?'#a6a69a':'#bdbdb1';
    quad([point(t,-width/2,top),point(t,width/2,top),point(u,width/2,top),point(u,-width/2,top)],brick?'#996c54':shade);
    quad([point(t,width/2,.006),point(u,width/2,.006),point(u,width/2,top),point(t,width/2,top)],brick?'#80593e':'#92978c');
   }
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(edgePos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(edgeColor,3));geo.computeVertexNormals();
 const curbs=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93,side:THREE.DoubleSide}));curbs.name='Paving and lawn edges';curbs.receiveShadow=true;group.add(curbs);
 clipGroundPriorityEdges(curbs,priority,height);
 // The current Beech panorama confirms this curb-side stripe. Geometry follows
 // its documented mapped lawn outline; paint width and offset are estimates.
 const roadIndex=new Map();
 for(const batch of batches.values())if(batch.kind==='asphalt')for(let i=0;i<batch.p.length;i+=9){
  const t=batch.p.slice(i,i+9),xs=[t[0],t[3],t[6]],zs=[t[2],t[5],t[8]];if(Math.min(...xs)>10||Math.max(...xs)<-70||Math.min(...zs)>70||Math.max(...zs)<10)continue;
  for(let x=Math.floor(Math.min(...xs)/10);x<=Math.floor(Math.max(...xs)/10);x++)for(let z=Math.floor(Math.min(...zs)/10);z<=Math.floor(Math.max(...zs)/10);z++){const key=x+','+z;if(!roadIndex.has(key))roadIndex.set(key,[]);roadIndex.get(key).push(t);}
 }
 const roadHeight=(x,z)=>{
  for(const t of roadIndex.get(Math.floor(x/10)+','+Math.floor(z/10))||[]){
   const den=(t[5]-t[8])*(t[0]-t[6])+(t[6]-t[3])*(t[2]-t[8]);if(Math.abs(den)<1e-8)continue;
   const a=((t[5]-t[8])*(x-t[6])+(t[6]-t[3])*(z-t[8]))/den,b=((t[8]-t[2])*(x-t[6])+(t[0]-t[6])*(z-t[8]))/den;
   if(a>=-1e-5&&b>=-1e-5&&a+b<=1.00001)return a*t[1]+b*t[4]+(1-a-b)*t[7];
  }return height(x,z)+.045;
 };
 const markings=[];
 for(const line of data.groundMarkings||[])for(let i=1;i<line.points.length;i++){
  const a=line.points[i-1],b=line.points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),steps=Math.ceil(len/1.5);if(!len)continue;
  const nx=-dz/len*line.width/2,nz=dx/len*line.width/2;
  const point=(t,s)=>{const x=a[0]+dx*t+nx*s,z=a[1]+dz*t+nz*s;return[x,roadHeight(x,z)+.012,z];};
  for(let j=0;j<steps;j++){const p=[point(j/steps,-1),point(j/steps,1),point((j+1)/steps,1),point((j+1)/steps,-1)];for(const k of [0,1,2,0,2,3])markings.push(...p[k]);}
 }
 if(markings.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(markings,3));g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#d9b24a',roughness:.95,side:THREE.DoubleSide}));m.name='Beech curb paint';m.receiveShadow=true;group.add(m);}
 // Octagonal fountain footprint is visible in the 2025 orthophoto. The 2009
 // approach photo establishes the low stone rim; exact current fittings and
 // perimeter seat-wall runs remain unmodelled.
 const fx=18.43,fz=-52.37,fy=height(fx,fz),rim=new THREE.MeshStandardMaterial({color:'#a7aaa0',roughness:.88});
 const basin=new THREE.Mesh(new THREE.CylinderGeometry(2.05,2.05,.15,8),rim);basin.position.set(fx,fy+.08,fz);basin.rotation.y=Math.PI/8;basin.receiveShadow=true;group.add(basin);
 const water=new THREE.Mesh(new THREE.CircleGeometry(1.87,8),new THREE.MeshStandardMaterial({color:'#758c84',roughness:.24,metalness:.15}));water.rotation.x=-Math.PI/2;water.rotation.z=Math.PI/8;water.position.set(fx,fy+.158,fz);group.add(water);
 scene.add(group);
 return {group,materials,color};
}
