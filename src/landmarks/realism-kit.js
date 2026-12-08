import * as THREE from '../../vendor/three.module.js';

// Three shared physical material batches for the photo-based landmarks.
// Colours are per vertex; UVs are metres, not a stretched 0–1 image per facade.
let seed=40927;
const grain=new Uint8Array(128*128*4);
for(let i=0;i<grain.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=238+(seed>>>27);grain[i]=grain[i+1]=grain[i+2]=Math.min(255,v);grain[i+3]=255;}
const texture=new THREE.DataTexture(grain,128,128,THREE.RGBAFormat);
texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
const masonry=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,map:texture,bumpMap:texture,bumpScale:.012,roughness:.9,metalness:.015});
masonry.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aMasonry; varying float vMasonry; varying vec2 vMetricUV;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMasonry=aMasonry;vMetricUV=uv;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vMasonry; varying vec2 vMetricUV;');
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float granite=step(2.5,vMasonry),block=step(1.5,vMasonry)*(1.-granite);
    float course=mix(.075,.12,block),width=mix(.24,.40,block);
    float row=floor(vMetricUV.y/course);
    vec2 cell=vec2(fract(vMetricUV.x/width+mod(row,2.)*.5),fract(vMetricUV.y/course));
    vec2 aa=max(fwidth(vMetricUV/vec2(width,course)),vec2(.001));
    vec2 inset=smoothstep(vec2(.018,.055),vec2(.018,.055)+aa,cell)*(1.-smoothstep(vec2(.982,.945)-aa,vec2(.982,.945),cell));
    float mortar=(1.-inset.x*inset.y)*step(.5,vMasonry)*(1.-granite);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.40,.36),mortar*.27);
    vec2 stoneUV=vec2(vMetricUV.x/.72+mod(floor(vMetricUV.y/.32),3.)*.31,vMetricUV.y/.32);
    vec2 stoneCell=fract(stoneUV),stoneAA=max(fwidth(stoneUV),vec2(.001));
    vec2 stoneInset=smoothstep(vec2(.009,.018),vec2(.009,.018)+stoneAA,stoneCell)*(1.-smoothstep(vec2(.991,.982)-stoneAA,vec2(.991,.982),stoneCell));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.29,.28),granite*(1.-stoneInset.x*stoneInset.y)*.28);
  `);
};
masonry.customProgramCacheKey=()=> 'wpi-photo-masonry-v1';
const glass=new THREE.MeshPhysicalMaterial({color:'#c7e3f4',vertexColors:true,metalness:.48,roughness:.085,transparent:true,opacity:.90,depthWrite:false,envMapIntensity:1.8,clearcoat:1,clearcoatRoughness:.09,side:THREE.DoubleSide});
glass.forceSinglePass=true;
glass.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aMasonry;varying float vGlassCover;').replace('#include <uv_vertex>','#include <uv_vertex>\nvGlassCover=aMasonry;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vGlassCover;');
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=mix(.70,1.,clamp(vGlassCover,0.,1.));');
};
glass.customProgramCacheKey=()=> 'wpi-reflective-glass-v2';
const metal=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,metalness:.45,roughness:.44,envMapIntensity:.5});
export const landmarkMaterials={masonry,glass,metal};

export function paint(geometry,color='#ffffff',kind=0){
  const n=geometry.attributes.position.count,c=new THREE.Color(color),colors=new Float32Array(n*3);
  for(let i=0;i<n;i++)c.toArray(colors,i*3);
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geometry.setAttribute('aMasonry',new THREE.Float32BufferAttribute(new Float32Array(n).fill(kind),1));
  return geometry;
}
export function box(ctx,x,y,z,w,h,d,surface='masonry',color='#ffffff',ry=0,kind=0){
  if(w<=0||h<=0||d<=0)return;
  const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv;
  // BoxGeometry has four vertices per face. Keep real brick dimensions.
  for(let i=0;i<uv.count;i++){const face=Math.floor(i/4),u=face<2?d:face<4?w:w,v=face<2?h:face<4?d:h;uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v);}
  paint(g,color,kind);g.rotateY(ry);g.translate(x,y,z);ctx.add(g,typeof surface==='string'?landmarkMaterials[surface]:surface);
}
export function quad(ctx,points,surface='masonry',color='#ffffff',kind=0){
  const p=[...points[0],...points[1],...points[2],...points[0],...points[2],...points[3]];
  const w=Math.hypot(...points[1].map((v,i)=>v-points[0][i])),h=Math.hypot(...points[3].map((v,i)=>v-points[0][i]));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,w,0,w,h,0,0,w,h,0,h],2));g.computeVertexNormals();ctx.add(paint(g,color,kind),typeof surface==='string'?landmarkMaterials[surface]:surface);
}
export function beam(ctx,a,b,width,depth,surface='metal',color='#252c30'){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),mid=start.clone().add(end).multiplyScalar(.5),delta=end.sub(start);
  const g=new THREE.BoxGeometry(width,delta.length(),depth);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...mid.toArray());ctx.add(paint(g,color),landmarkMaterials[surface]);
}
export function prism(ctx,points,base,height,surface='masonry',color='#b5b1a7',kind=0){
  const signed=points.reduce((sum,p,i)=>sum+p[0]*points[(i+1)%points.length][1]-points[(i+1)%points.length][0]*p[1],0);
  const q=signed>0?points:points.slice().reverse(),v=[],uv=[];
  for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);v.push(a[0],base,a[1],a[0],base+height,a[1],b[0],base,b[1],b[0],base,b[1],a[0],base+height,a[1],b[0],base+height,b[1]);uv.push(0,0,0,height,l,0,l,0,0,height,l,height);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();ctx.add(paint(g,color,kind),typeof surface==='string'?landmarkMaterials[surface]:surface);
  const sh=new THREE.Shape(q.map(p=>new THREE.Vector2(p[0],-p[1]))),cap=new THREE.ShapeGeometry(sh);cap.rotateX(-Math.PI/2);cap.translate(0,base+height,0);ctx.add(paint(cap,color,kind),typeof surface==='string'?landmarkMaterials[surface]:surface);
}
