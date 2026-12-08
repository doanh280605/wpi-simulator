import * as THREE from 'three';
import {buildSurfaces,surfaceMaterial} from './ground-surfaces.js';
import {TERRAIN_SEGMENTS,TERRAIN_EXTENT} from './ground-grid.js';
export const EXTENT=TERRAIN_EXTENT;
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
  const zero=raw(-110,25);
  for(const b of buildings) {
    const hh=b.points.map(p=>raw(...p)-zero).sort((a,b)=>a-b);
    b.ground=Number.isFinite(b.groundElevation)?b.groundElevation-zero:hh[Math.floor(hh.length/2)];
    b.foundationBottom=Math.min(b.ground,...hh)-.25;
  }
  for(const b of buildings)if(b.baseBuilding){const base=buildings.find(a=>a.id===b.baseBuilding);if(base)b.ground=base.ground;}
  // Preserve the surveyed hillside. A single median pad used to carve false
  // trenches at Unity's bridge and the Library's second-floor Quad entrance.
  const height=(x,z)=>{
    // Match PlaneGeometry's a/b/d, b/c/d diagonals exactly. People, paving,
    // light pools and the visible ground now agree between grid vertices.
    const [x0,z0,x1,z1]=EXTENT,n=TERRAIN_SEGMENTS,u=THREE.MathUtils.clamp((x-x0)/(x1-x0)*n,0,n-.000001),v=THREE.MathUtils.clamp((z-z0)/(z1-z0)*n,0,n-.000001),ix=Math.floor(u),iz=Math.floor(v),fx=u-ix,fz=v-iz;
    const ax=x0+ix/n*(x1-x0),az=z0+iz/n*(z1-z0),bx=ax+(x1-x0)/n,bz=az+(z1-z0)/n;
    const a=raw(ax,az),b=raw(ax,bz),d=raw(bx,az),c=raw(bx,bz);
    return (fx+fz<=1?a+(b-a)*fz+(d-a)*fx:c+(b-c)*(1-fx)+(d-c)*(1-fz))-zero;
  };
  // Explicit deck/ramp profiles retain NAVD88 survey elevations. Rendering,
  // walking and rails subtract the same display datum exactly once.
  height.datum=zero;
  return height;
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
    g.fillRect(rand()*size,rand()*size,1+rand()*2,1+rand()*3);
  }
  g.globalAlpha=1;
  function poly(p){g.beginPath();p.forEach((p,i)=>i?g.lineTo(px(p[0]),pz(p[1])):g.moveTo(px(p[0]),pz(p[1])));g.closePath();}
  for(const a of data.areas) {
    g.fillStyle=({parking:forMap?'#9e9e96':'#6e7068',water:'#7eaaa4',pitch:'#667c4b',track:'#994e41',wood:'#647444',forest:'#647444',grass:forMap?'#c0bd9f':'#929259',garden:'#8b874e',park:forMap?'#bfc2a3':'#7a874d'})[a.type]||'#828450';
    poly(a.points);for(const hole of a.holes||[]){g.moveTo(px(hole[0][0]),pz(hole[0][1]));for(const p of hole)g.lineTo(px(p[0]),pz(p[1]));g.closePath();}g.fill('evenodd');
  }
  if(forMap&&!data.groundSurfaces)for(const p of data.paths) {
    if(p.type==='corridor')continue;
    if(!p.points.length)continue;
    const walk=['footway','path','pedestrian','steps','cycleway'].includes(p.type);
    g.lineCap=g.lineJoin='round';g.lineWidth=(p.width+(walk?.5:1.5))/(maxx-minx)*size;
    g.strokeStyle=walk?'#b9ae8e':'#b5b29e';g.beginPath();p.points.forEach((p,i)=>i?g.lineTo(px(p[0]),pz(p[1])):g.moveTo(px(p[0]),pz(p[1])));g.stroke();
    g.lineWidth=p.width/(maxx-minx)*size;g.strokeStyle=p.surface==='brick'?'#a56a52':p.surface==='paving_stones'?'#aaa498':walk?(p.surface==='asphalt'?'#989485':'#c6bc9e'):'#71766f';g.stroke();
  }
  // The terrain stays continuous beneath the aligned paving mesh. The map
  // paints the exact final polygons; no separate inferred route ribbons.
  if(forMap)for(const s of data.groundSurfaces||[]){
    g.fillStyle=({asphalt:'#71766f',concrete:'#d0cbb9',pavers:'#aaa498',brick:'#a56a52',gravel:'#b8ad93',mulch:'#79684e',track:'#994e41',grass:'#b4b995'})[s.material];
    g.beginPath();for(const r of [s.ring,...s.holes]){r.forEach((p,i)=>i?g.lineTo(px(p[0]),pz(p[1])):g.moveTo(px(p[0]),pz(p[1])));g.closePath();}g.fill('evenodd');
  }
  if(forMap)for(const b of data.buildings){poly(b.points);g.fillStyle=b.landmark?'#75473e':'#969185';g.fill();g.lineWidth=1;g.strokeStyle='#c9bca3';g.stroke();}
  return c;
}
export function makeGroundGeometry(data,height) {
  const [x0,z0,x1,z1]=EXTENT;
  const geo=new THREE.PlaneGeometry(x1-x0,z1-z0,TERRAIN_SEGMENTS,TERRAIN_SEGMENTS);geo.rotateX(-Math.PI/2);geo.translate((x0+x1)/2,0,(z0+z1)/2);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,height.soilHeight?.(pos.getX(i),pos.getZ(i))??height(pos.getX(i),pos.getZ(i))-.05);
  if(data.terrainProfileCuts){
    const cuts=data.terrainProfileCuts,removed=new Set(cuts.removedGridTriangles),oldIndex=geo.index.array;
    const bytes=Uint8Array.from(atob(cuts.replacementTriangles),c=>c.charCodeAt(0)),xz=new Float32Array(bytes.buffer),[sx,sz]=cuts.meshScale||[1,1];
    const positions=new Float32Array(pos.array.length+xz.length/2*3),uvs=new Float32Array(geo.attributes.uv.array.length+xz.length);
    positions.set(pos.array);uvs.set(geo.attributes.uv.array);const indices=[];
    for(let i=0;i<oldIndex.length;i+=3)if(!removed.has(i/3))indices.push(oldIndex[i],oldIndex[i+1],oldIndex[i+2]);
    for(let i=0;i<xz.length;i+=2){
      const x=xz[i]/sx,z=xz[i+1]/sz,v=pos.count+i/2;
      positions.set([x,height.soilHeight?.(x,z)??height(x,z)-.05,z],v*3);uvs.set([(x-x0)/(x1-x0),1-(z-z0)/(z1-z0)],v*2);indices.push(v);
    }
    geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.BufferAttribute(uvs,2));geo.setIndex(indices);
    // The patch adds vertices. Reallocate normals to the complete new vertex
    // count; retaining PlaneGeometry's smaller buffer invalidates the draw.
    geo.deleteAttribute('normal');
  }
  geo.computeVertexNormals();
  return geo;
}
export function buildGround(scene,data,height,options={}) {
  const [x0,z0,x1,z1]=EXTENT,source=makeGroundGeometry(data,height),geo=options.geometry?options.geometry(source):source;
  if(geo!==source)source.dispose();
  const texture=new THREE.CanvasTexture(paintMap(data,4096));texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const mat=new THREE.MeshStandardMaterial({map:texture,roughness:1});
  const grain=surfaceMaterial('grass').map;
  // Survey meshes and paving triangulations have different diagonals. Mask the
  // soil below vector paving so it cannot protrude through roads on a grade.
  const maskCanvas=document.createElement('canvas');maskCanvas.width=maskCanvas.height=4096;const mg=maskCanvas.getContext('2d');mg.fillStyle='#000';mg.fillRect(0,0,4096,4096);mg.fillStyle='#fff';
  for(const s of data.groundSurfaces){if(s.support||s.material==='grass')continue;mg.beginPath();for(const ring of [s.ring,...s.holes]){ring.forEach(([x,z],i)=>{const px=(x-x0)/(x1-x0)*4096,pz=(z-z0)/(z1-z0)*4096;i?mg.lineTo(px,pz):mg.moveTo(px,pz);});mg.closePath();}mg.fill('evenodd');}
  const pavingMask=new THREE.CanvasTexture(maskCanvas);pavingMask.minFilter=pavingMask.magFilter=THREE.LinearFilter;pavingMask.generateMipmaps=false;
  mat.onBeforeCompile=s=>{
    s.uniforms.groundGrain={value:grain};
    s.uniforms.groundPavingMask={value:pavingMask};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 groundXZ;').replace('#include <uv_vertex>','#include <uv_vertex>\ngroundXZ=position.xz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D groundGrain;uniform sampler2D groundPavingMask;varying vec2 groundXZ;');
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat grainValue=dot(texture2D(groundGrain,groundXZ/2.).rgb,vec3(.2,.7,.1))/.18;diffuseColor.rgb*=mix(clamp(grainValue,.78,1.22),1.,step(.5,texture2D(groundPavingMask,vMapUv).r));');
  };
  const mesh=new THREE.Mesh(geo,mat);mesh.receiveShadow=true;mesh.name='Terrain';scene.add(mesh);
  buildSurfaces(scene,data,height);
  return mesh;
}
