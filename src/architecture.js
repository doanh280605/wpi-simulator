import * as THREE from 'three';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
const COLORS={brick:'#92533f',stone:'#a99980',trim:'#d6cbb2',slate:'#464e50',glass:'#4c6265',dark:'#343d3b',wood:'#6b4c35',copper:'#6a8175',red:'#a33035',concrete:'#a59d88',field:'#607b48',white:'#e6dcc0'};
export function architecture(scene) {
  const buckets=new Map(),matCache=new Map();
  const material=m=>{
    if(m?.isMaterial)return m;
    if(!matCache.has(m))matCache.set(m,new THREE.MeshLambertMaterial({color:COLORS[m]||m}));
    return matCache.get(m);
  };
  function add(geo,mat,matrix) {
    if(matrix)geo.applyMatrix4(matrix);
    if(geo.index){const old=geo;geo=geo.toNonIndexed();old.dispose();}
    if(!geo.attributes.uv)geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
    for(const key of Object.keys(geo.attributes))if(!['position','normal','uv'].includes(key))geo.deleteAttribute(key);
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
    geo.rotateY(Math.PI/2);geo.translate(-w/2,0,0);add(geo,mat,matrix(x,y,z,ry));
  }
  function arch(x,y,z,w,h,d,mat,ry=0) {
    const radius=w/2,base=-h/2,cy=h/2-radius;
    const sh=new THREE.Shape();sh.moveTo(-radius-.2,base);sh.lineTo(-radius-.2,cy);sh.absarc(0,cy,radius+.2,Math.PI,0,true);sh.lineTo(radius+.2,base);sh.lineTo(radius-.2,base);sh.lineTo(radius-.2,cy);sh.absarc(0,cy,radius-.2,0,Math.PI,false);sh.lineTo(-radius+.2,base);sh.closePath();
    const geo=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:8});geo.translate(0,0,-d/2);add(geo,mat,matrix(x,y,z,ry));
  }
  function facade(style) {
    const key='facade'+JSON.stringify(style);
    if(matCache.has(key))return matCache.get(key);
    const m=new THREE.MeshLambertMaterial({color:style.wall||'#965746'});
    m.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vFace;').replace('#include <uv_vertex>','#include <uv_vertex>\nvFace = uv;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFace;');
      const floor=(style.floorHeight||3.7).toFixed(3),period=((style.windowWidth||1.4)+1.7).toFixed(3);
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float fy=fract(vFace.y/${floor}); float fx=fract(vFace.x/${period});
        float win=step(.25,fx)*step(fx,.70)*step(.23,fy)*step(fy,.74)*step(1.8,vFace.y);
        float edge=step(.21,fx)*step(fx,.74)*step(.20,fy)*step(fy,.77)*step(1.8,vFace.y)*${style.noWindows?'0.0':'1.0'};
        float mortar=step(.955,fract(vFace.y/.32))*.065;
        diffuseColor.rgb*=1.0-mortar;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.55,.43),edge*.5);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.19,.20),win*${style.noWindows?'0.0':'1.0'});
        diffuseColor.rgb*=mix(.88,1.04,clamp(vFace.y/18.,0.,1.));`);
    };
    m.customProgramCacheKey=()=>key;matCache.set(key,m);return m;
  }
  function building(b,style={}) {
    if(!b.survey&&b.heightSource==='estimated')b.height=style.height||style.fallbackHeight||b.height;
    const parts=typeof style.parts==='function'?style.parts(b):style.parts;
    if(parts?.length&&!b.measuredRoofSurface){
      for(const part of parts){const offset=part.baseOffset||0;building({...b,...part,heightSource:'part',ground:b.ground+offset,minHeight:part.minHeight||0,survey:null},{...style,parts:null});}
      return;
    }
    const verts=[],uv=[],p=b.points,h=b.height,base=b.ground+(b.minHeight||0);
    const boundary=b.roofBoundary?.length?b.roofBoundary:p.map(v=>[v[0],v[1],h]);
    // Normalize ring winding so outward-facing walls survive backface culling.
    const signed=boundary.reduce((a,v,i)=>a+v[0]*boundary[(i+1)%boundary.length][1]-boundary[(i+1)%boundary.length][0]*v[1],0);
    const q=signed>0?boundary:boundary.slice().reverse();
    for(let i=0;i<q.length;i++) {
      const a=q[i],c=q[(i+1)%q.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]);
      const ah=b.ground+a[2],ch=b.ground+c[2];
      const points=[[a[0],base,a[1]],[a[0],ah,a[1]],[c[0],base,c[1]],[c[0],base,c[1]],[a[0],ah,a[1]],[c[0],ch,c[1]]];
      verts.push(...points.flat());uv.push(0,0,0,ah-base,len,0,len,0,0,ah-base,len,ch-base);
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();add(geo,facade(style));
    if(b.roofMesh?.length){
      const top=new THREE.BufferGeometry(),v=new Float32Array(b.roofMesh);
      for(let i=1;i<v.length;i+=3)v[i]+=b.ground;
      top.setAttribute('position',new THREE.BufferAttribute(v,3));top.computeVertexNormals();add(top,style.roof||'slate');
    }else{
      const shape=new THREE.Shape(q.map(v=>new THREE.Vector2(v[0],-v[1]))),top=new THREE.ShapeGeometry(shape);top.rotateX(-Math.PI/2);top.translate(0,b.ground+h,0);add(top,style.roof||'slate');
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
