import * as THREE from 'three';
import {inside} from './physics.js';
export const EXTENT=[-500,-610,500,350];
export function makeTerrainHeight(data,buildings) {
  const grid=data?.values,nx=data?.width,nz=data?.height;
  const bounds=data?.bounds||EXTENT;
  function raw(x,z) {
    if(!grid) return 1.5*Math.sin((x+100)/160)+3.5*Math.cos(z/180)-Math.max(0,x-65)*.075;
    const u=THREE.MathUtils.clamp((x-bounds[0])/(bounds[2]-bounds[0])*(nx-1),0,nx-1.001);
    const v=THREE.MathUtils.clamp((z-bounds[1])/(bounds[3]-bounds[1])*(nz-1),0,nz-1.001);
    const ix=Math.floor(u),iz=Math.floor(v),fx=u-ix,fz=v-iz;
    return THREE.MathUtils.lerp(THREE.MathUtils.lerp(grid[iz*nx+ix],grid[iz*nx+ix+1],fx),THREE.MathUtils.lerp(grid[(iz+1)*nx+ix],grid[(iz+1)*nx+ix+1],fx),fz);
  }
  const zero=raw(-110,25),pads=[];
  for(const b of buildings) {
    const xs=b.points.map(p=>p[0]),zs=b.points.map(p=>p[1]);
    const box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
    const hh=b.points.map(p=>raw(...p)-zero).sort((a,b)=>a-b);
    b.ground=Number.isFinite(b.groundElevation)?b.groundElevation-zero:hh[Math.floor(hh.length/2)];pads.push({box,b});
  }
  for(const b of buildings)if(b.baseBuilding){const base=buildings.find(a=>a.id===b.baseBuilding);if(base)b.ground=base.ground;}
  const cells=new Map();
  for(const pad of pads)for(let x=Math.floor((pad.box[0]-4)/30);x<=Math.floor((pad.box[2]+4)/30);x++)for(let z=Math.floor((pad.box[1]-4)/30);z<=Math.floor((pad.box[3]+4)/30);z++){const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(pad);}
  return function height(x,z) {
    let h=raw(x,z)-zero;
    for(const {box,b} of cells.get(Math.floor(x/30)+','+Math.floor(z/30))||[]) {
      if(x<box[0]-4||x>box[2]+4||z<box[1]-4||z>box[3]+4)continue;
      if(inside(x,z,b.points))return b.ground;
      let d=Infinity;
      for(let i=0;i<b.points.length;i++) {
        const a=b.points[i],c=b.points[(i+1)%b.points.length],dx=c[0]-a[0],dz=c[1]-a[1];
        const t=THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
        d=Math.min(d,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));
      }
      if(d<4){const t=THREE.MathUtils.smoothstep(d,.8,4);h=THREE.MathUtils.lerp(b.ground,h,t);}
    }
    return h;
  };
}
export function paintMap(data,size=2048,forMap=false) {
  const c=document.createElement('canvas');c.width=c.height=size;
  const g=c.getContext('2d');const [minx,minz,maxx,maxz]=EXTENT;
  const px=x=>(x-minx)/(maxx-minx)*size,pz=z=>(z-minz)/(maxz-minz)*size;
  g.fillStyle=forMap?'#b4b399':'#7b814e';g.fillRect(0,0,size,size);
  let seed=137;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
  if(!forMap)for(let i=0;i<38000;i++){
    g.fillStyle=['#9a9560','#8b8f58','#727b49','#b09c63'][i%4];g.globalAlpha=.09+rand()*.14;
    g.fillRect(rand()*size,rand()*size,2+rand()*35,2+rand()*25);
  }
  g.globalAlpha=1;
  function poly(p){g.beginPath();p.forEach((p,i)=>i?g.lineTo(px(p[0]),pz(p[1])):g.moveTo(px(p[0]),pz(p[1])));g.closePath();}
  for(const a of data.areas) {
    g.fillStyle=({parking:forMap?'#9e9e96':'#6e7068',water:'#7eaaa4',pitch:'#667c4b',track:'#a3684e',wood:'#647444',forest:'#647444',grass:forMap?'#c0bd9f':'#929259',garden:'#8b874e',park:forMap?'#bfc2a3':'#7a874d'})[a.type]||'#828450';
    poly(a.points);g.fill();
  }
  for(const p of data.paths) {
    if(!p.points.length)continue;
    const walk=['footway','path','pedestrian','steps','cycleway'].includes(p.type);
    g.lineCap=g.lineJoin='round';g.lineWidth=(p.width+(walk?.5:1.5))/(maxx-minx)*size;
    g.strokeStyle=walk?'#b9ae8e':'#b5b29e';g.beginPath();p.points.forEach((p,i)=>i?g.lineTo(px(p[0]),pz(p[1])):g.moveTo(px(p[0]),pz(p[1])));g.stroke();
    g.lineWidth=p.width/(maxx-minx)*size;g.strokeStyle=walk?(p.surface==='asphalt'?'#989485':'#c6bc9e'):'#71766f';g.stroke();
  }
  if(forMap)for(const b of data.buildings){poly(b.points);g.fillStyle=b.landmark?'#75473e':'#969185';g.fill();g.lineWidth=1;g.strokeStyle='#c9bca3';g.stroke();}
  return c;
}
export function buildGround(scene,data,height) {
  const [x0,z0,x1,z1]=EXTENT;
  const geo=new THREE.PlaneGeometry(x1-x0,z1-z0,255,255);geo.rotateX(-Math.PI/2);geo.translate((x0+x1)/2,0,(z0+z1)/2);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,height(pos.getX(i),pos.getZ(i))-.05);
  geo.computeVertexNormals();
  const texture=new THREE.CanvasTexture(paintMap(data));texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:texture}));mesh.receiveShadow=true;mesh.name='Terrain';scene.add(mesh);
  return mesh;
}
