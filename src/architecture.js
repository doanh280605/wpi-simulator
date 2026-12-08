import * as THREE from 'three';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {landmarkMaterials,paint,box as detailBox,quad as detailQuad} from './landmarks/realism-kit.js';
import {photographicMasonry} from './landmarks/photo-materials.js';
const COLORS={brick:'#92533f',stone:'#a99980',trim:'#d6cbb2',slate:'#464e50',glass:'#4c6265',dark:'#343d3b',wood:'#6b4c35',copper:'#6a8175',red:'#a33035',concrete:'#a59d88',field:'#607b48',white:'#e6dcc0'};
export function architecture(scene) {
  const buckets=new Map(),matCache=new Map();
  const material=m=>{
    if(m?.isMaterial)return m;
    if(m==='glass')return landmarkMaterials.glass;
    if(!matCache.has(m))matCache.set(m,new THREE.MeshLambertMaterial({color:COLORS[m]||m}));
    return matCache.get(m);
  };
  function add(geo,mat,matrix) {
    if(matrix)geo.applyMatrix4(matrix);
    if(geo.index){const old=geo;geo=geo.toNonIndexed();old.dispose();}
    if(!geo.attributes.uv)geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
    if(!geo.attributes.color)geo.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3));
    if(!geo.attributes.aMasonry)geo.setAttribute('aMasonry',new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count),1));
    for(const key of Object.keys(geo.attributes))if(!['position','normal','uv','color','aMasonry'].includes(key))geo.deleteAttribute(key);
    if(!geo.attributes.normal)geo.computeVertexNormals();
    const m=material(mat);if(!buckets.has(m))buckets.set(m,[]);buckets.get(m).push(geo);
  }
  const matrix=(x,y,z,ry=0)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(1,1,1));
  function box(x,y,z,w,h,d,mat,ry=0){if(w<=0||h<=0||d<=0)return;add(new THREE.BoxGeometry(w,h,d),mat,matrix(x,y,z,ry));}
  function cylinder(x,y,z,rt,rb,h,mat,segments=8){add(new THREE.CylinderGeometry(rt,rb,h,segments),mat,matrix(x,y,z));}
  function sphere(x,y,z,r,mat){add(new THREE.IcosahedronGeometry(r,1),mat,matrix(x,y,z));}
  function roof(x,y,z,w,d,h,mat,ry=0){
    const shape=new THREE.Shape();shape.moveTo(-d/2,0);shape.lineTo(d/2,0);shape.lineTo(0,h);shape.closePath();
    const geo=new THREE.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false});
    geo.rotateY(Math.PI/2);geo.translate(-w/2,0,0);if(typeof mat==='string')add(paint(geo,COLORS[mat]||mat),landmarkMaterials.metal,matrix(x,y,z,ry));else add(geo,mat,matrix(x,y,z,ry));
  }
  function arch(x,y,z,w,h,d,mat,ry=0) {
    const radius=w/2,base=-h/2,cy=h/2-radius;
    const sh=new THREE.Shape();sh.moveTo(-radius-.2,base);sh.lineTo(-radius-.2,cy);sh.absarc(0,cy,radius+.2,Math.PI,0,true);sh.lineTo(radius+.2,base);sh.lineTo(radius-.2,base);sh.lineTo(radius-.2,cy);sh.absarc(0,cy,radius-.2,0,Math.PI,false);sh.lineTo(-radius+.2,base);sh.closePath();
    const geo=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:8});geo.translate(0,0,-d/2);add(geo,mat,matrix(x,y,z,ry));
  }
  function facade(style) {
    const key='facade'+JSON.stringify(style);
    if(matCache.has(key))return matCache.get(key);
    const m=new THREE.MeshStandardMaterial({color:style.wall||'#965746',roughness:.86,metalness:.015});
    m.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vFace;').replace('#include <uv_vertex>','#include <uv_vertex>\nvFace = uv;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFace;');
      const floor=(style.floorHeight||3.7).toFixed(3),period=((style.windowWidth||1.4)+1.7).toFixed(3);
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float fy=fract(vFace.y/${floor}); float fx=fract(vFace.x/${period});
        float win=step(.25,fx)*step(fx,.70)*step(.23,fy)*step(fy,.74)*step(1.8,vFace.y);
        float edge=step(.21,fx)*step(fx,.74)*step(.20,fy)*step(fy,.77)*step(1.8,vFace.y)*${style.noWindows?'0.0':'1.0'};
        float mortar=step(.955,fract(vFace.y/.075))*.065;
        diffuseColor.rgb*=1.0-mortar;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.55,.43),edge*.5);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.19,.20),win*${style.noWindows?'0.0':'1.0'});
        diffuseColor.rgb*=mix(.88,1.04,clamp(vFace.y/18.,0.,1.));`);
      s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.18,win*'+(style.noWindows?'0.':'1.')+');');
      s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.25,win*'+(style.noWindows?'0.':'1.')+');');
    };
    m.customProgramCacheKey=()=>key;matCache.set(key,m);return m;
  }
  function physicalWall(b,style,a,c,base){
    const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz);if(length<.08)return;
    const ux=dx/length,uz=dz/length,nx=uz,nz=-ux,angle=-Math.atan2(dz,dx),h=b.height;
    const at=(u,y,n=0)=>[a[0]+ux*u+nx*n,b.ground+y,a[1]+uz*u+nz*n];
    let openings=[];const authored=Array.isArray(b.openings);
    if(authored){
      for(const o of b.openings){const u=(o.x-a[0])*ux+(o.z-a[1])*uz,d=(o.x-a[0])*nx+(o.z-a[1])*nz;
        if(Math.abs(d)<.55&&u>-.15&&u<length+.15)openings.push([Math.max(.025,u-o.width/2),o.bottom,Math.min(length-.025,u+o.width/2),o.top]);}
    }else if(!style.noWindows&&length>2.1){
      const fh=style.floorHeight||3.7,ww=style.windowWidth||1.4,period=style.windowPeriod||ww+1.7,sill=style.windowSill??.85,wh=style.windowHeight||fh*.53;
      const bays=Math.max(1,Math.floor(length/period)),stride=length/bays;
      for(let floor=0;floor*fh+sill+wh<h-.25;floor++)for(let col=0;col<bays;col++){
        const mid=(col+.5)*stride,w=Math.min(ww,stride-.6);
        if(w>.4)openings.push([mid-w/2,floor*fh+sill,mid+w/2,floor*fh+sill+wh]);
      }
    }
    for(const o of b.extraOpenings||[]){
      const u=(o.x-a[0])*ux+(o.z-a[1])*uz,d=(o.x-a[0])*nx+(o.z-a[1])*nz;
      if(Math.abs(d)>.55||u<-.15||u>length+.15)continue;
      const hole=[Math.max(.025,u-o.width/2),o.bottom,Math.min(length-.025,u+o.width/2),o.top];
      openings=openings.filter(w=>w[2]<=hole[0]||w[0]>=hole[2]||w[3]<=hole[1]||w[1]>=hole[3]);openings.push(hole);
    }
    openings=openings.filter(o=>o[2]-o[0]>.15&&o[3]>o[1]&&o[1]>=base-b.ground&&o[3]<=h+.01);
    const xs=[0,length,...openings.flatMap(o=>[o[0],o[2]])].sort((a,b)=>a-b),ys=[base-b.ground,h,...openings.flatMap(o=>[o[1],o[3]])].sort((a,b)=>a-b);
    const xx=xs.filter((v,i)=>!i||v-xs[i-1]>.001),yy=ys.filter((v,i)=>!i||v-ys[i-1]>.001),verts=[],uv=[];
    for(let i=0;i<xx.length-1;i++)for(let j=0;j<yy.length-1;j++){
      const l=xx[i],r=xx[i+1],lo=yy[j],hi=yy[j+1],u=(l+r)/2,y=(lo+hi)/2;
      if(openings.some(o=>u>o[0]&&u<o[2]&&y>o[1]&&y<o[3]))continue;
      verts.push(...at(l,lo),...at(l,hi),...at(r,lo),...at(r,lo),...at(l,hi),...at(r,hi));uv.push(l,lo,l,hi,r,lo,r,lo,l,hi,r,hi);
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
    add(paint(geometry,style.wall||'#965746',style.masonryKind??1),style.photoMaterial?photographicMasonry(style.photoMaterial):landmarkMaterials.masonry);
    const api={add};
    for(const [l,lo,r,hi] of openings){
      // Four real reveals and a recessed pane; the wall behind it was removed.
      for(const corners of [[[l,lo],[l,hi]],[[r,hi],[r,lo]],[[l,hi],[r,hi]],[[r,lo],[l,lo]]]){
        const p=corners[0],q=corners[1];detailQuad(api,[at(p[0],p[1]),at(q[0],q[1]),at(q[0],q[1],-.28),at(p[0],p[1],-.28)],'masonry',style.trim||'#b4b0a3');
      }
      const back=at((l+r)/2,(lo+hi)/2,-.85);detailBox(api,...back,r-l,hi-lo,.03,'metal','#17242b',angle);
      detailQuad(api,[at(l+.025,lo+.025,-.16),at(l+.025,hi-.025,-.16),at(r-.025,hi-.025,-.16),at(r-.025,lo+.025,-.16)],'glass',style.glassColor||'#88a5b3');
      if(!authored){
        for(const u of [l,r]){const p=at(u,(lo+hi)/2,-.05);detailBox(api,...p,.065,hi-lo+.09,.11,'metal',style.frameColor||'#455056',angle);}
        for(const y of [lo,hi,(lo+hi)*.5]){const p=at((l+r)/2,y,-.04);detailBox(api,...p,r-l+.1,.065,.12,'metal',style.frameColor||'#455056',angle);}
        const p=at((l+r)/2,lo-.055,.1);detailBox(api,...p,r-l+.22,.11,.36,'masonry',style.trim||'#b4b0a3',angle);
      }
    }
  }
  function building(b,style={}) {
    if(!b.survey&&b.heightSource==='estimated')b.height=style.height||style.fallbackHeight||b.height;
    const parts=typeof style.parts==='function'?style.parts(b):style.parts;
    if(parts?.length&&!b.measuredRoofSurface){
      for(const part of parts){const offset=part.baseOffset||0;building({...b,...part,heightSource:'part',ground:b.ground+offset,minHeight:part.minHeight||0,survey:null},{...style,parts:null});}
      return;
    }
    const verts=[],uv=[],p=b.points,h=b.height,base=b.minHeight?b.ground+b.minHeight:Math.min(b.ground,b.foundationBottom??b.ground);
    const boundary=b.roofBoundary?.length?b.roofBoundary:p.map(v=>[v[0],v[1],h]);
    // Normalize ring winding so outward-facing walls survive backface culling.
    const signed=boundary.reduce((a,v,i)=>a+v[0]*boundary[(i+1)%boundary.length][1]-boundary[(i+1)%boundary.length][0]*v[1],0);
    const q=signed>0?boundary:boundary.slice().reverse();
    const physical=!!b.landmark&&!b.measuredRoofSurface;
    for(let i=0;i<q.length;i++) {
      const a=q[i],c=q[(i+1)%q.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]);
      if(physical){physicalWall(b,style,a,c,base);continue;}
      const ah=b.ground+a[2],ch=b.ground+c[2];
      const points=[[a[0],base,a[1]],[a[0],ah,a[1]],[c[0],base,c[1]],[c[0],base,c[1]],[a[0],ah,a[1]],[c[0],ch,c[1]]];
      verts.push(...points.flat());uv.push(0,0,0,ah-base,len,0,len,0,0,ah-base,len,ch-base);
    }
    if(verts.length){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();add(geo,facade(style));}
    if(b.roofMesh?.length){
      const top=new THREE.BufferGeometry(),v=new Float32Array(b.roofMesh);
      for(let i=1;i<v.length;i+=3)v[i]+=b.ground;
      top.setAttribute('position',new THREE.BufferAttribute(v,3));top.computeVertexNormals();add(top,style.roof||'slate');
    }else{
      const shape=new THREE.Shape(q.map(v=>new THREE.Vector2(v[0],-v[1]))),top=new THREE.ShapeGeometry(shape);top.rotateX(-Math.PI/2);top.translate(0,b.ground+h,0);if(physical)add(paint(top,COLORS[style.roof]||style.roof||COLORS.slate),landmarkMaterials.metal);else add(top,style.roof||'slate');
    }
    const xs=p.map(p=>p[0]),zs=p.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs),x=(Math.max(...xs)+Math.min(...xs))*.5,z=(Math.max(...zs)+Math.min(...zs))*.5;
    if(!b.measuredRoofSurface&&(style.roofKind==='gable'||(!b.landmark&&b.type!=='university'&&w<28&&d<28)))roof(x,b.ground+h,z,w+1,d+1,b.roofHeight||Math.min(w,d)*.3,style.roof||'slate',0);
  }
  function finish() {
    const group=new THREE.Group();group.name='Architecture';
    for(const [mat,geos] of buckets) {
      if(!geos.length)continue;
      const merged=mergeGeometries(geos,false);geos.forEach(g=>g.dispose());
      if(!merged)throw new Error('Unable to batch building geometry');
      merged.computeBoundingSphere();const mesh=new THREE.Mesh(merged,mat);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
    }
    scene.add(group);buckets.clear();return group;
  }
  return {add,box,roof,cylinder,sphere,arch,building,finish,material};
}
