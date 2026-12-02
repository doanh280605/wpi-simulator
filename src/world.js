import * as THREE from 'three';
import {architecture} from './architecture.js';
import {makeTerrainHeight,buildGround,EXTENT} from './terrain.js';
import {createCollision} from './physics.js';
import {createFoliage} from './foliage.js';
import {bicycle} from './player.js';
import {historicStyles,decorateHistoric} from './landmarks/historic.js';
import {eastStyles,decorateEast} from './landmarks/east.js';
import {westStyles,decorateWest} from './landmarks/west.js';
import {campusTime} from './campus-time.js';

export async function createWorld(scene,progress) {
  await progress(18,'Loading map');
  let data,terrain;
  if(window.__CAMPUS_DATA__){data=window.__CAMPUS_DATA__.world;terrain=window.__CAMPUS_DATA__.terrain;}
  else {
    const [mapResponse,terrainResponse]=await Promise.all([fetch('./data/world.json'),fetch('./data/terrain.json')]);
    if(!mapResponse.ok)throw new Error('The campus map could not load. Please reload.');
    data=await mapResponse.json();terrain=terrainResponse.ok?await terrainResponse.json():null;
  }
  const height=makeTerrainHeight(terrain,data.buildings);
  await progress(34,'Loading terrain');
  buildGround(scene,data,height);
  const styles={...historicStyles,...eastStyles,...westStyles};
  const context=architecture(scene);
  for(const b of data.buildings) {
    const ordinary={wall:b.type==='dormitory'?'#8d5141':b.type==='house'||b.type==='residential'?'#a39b83':'#9a7960',roof:'#515653'};
    context.building(b,styles[b.id]||ordinary);
  }
  for(const l of data.landmarks){const b=data.buildings.find(b=>b.id===l.id);l.ground=b?b.ground:height(l.x,l.z);if(b)for(const k of ['height','roofHeight','roofTop','heightSource','measuredRoofSurface','survey'])if(b[k]!==undefined)l[k]=b[k];}
  await progress(52,'Loading buildings');
  decorateHistoric(context,data.landmarks);decorateEast(context,data.landmarks);decorateWest(context,data.landmarks);
  // Campus furniture follows real pedestrian areas; small objects use shared materials.
  for(const [x,z,ry] of [[-116,35,0],[-150,10,0],[-115,-35,Math.PI/2],[6,93,0],[-43,-151,.1],[-83,-112,1.5]]){
    const y=height(x,z);context.box(x,y+.48,z,2,.12,.55,'wood',ry);context.box(x,y+.88,z+.2,2,.6,.10,'wood',ry);
    context.box(x-.7,y+.25,z,.09,.5,.4,'dark',ry);context.box(x+.7,y+.25,z,.09,.5,.4,'dark',ry);
  }
  const architectureGroup=context.finish();
  const collision=createCollision(data.buildings,EXTENT);
  await progress(68,'Loading trees');
  const foliage=createFoliage(scene,data,height,collision);
  const bikes=[];
  for(const [x,z,angle] of [[23,86,.6],[26,87,.6],[-101,51,1.4],[-98,52,1.4],[-60,-141,0],[-185,44,1.4],[115,-67,0]]){
    const p=collision.safeSpot(x,z),mesh=bicycle();mesh.position.set(p.x,height(p.x,p.z),p.z);mesh.rotation.y=angle;scene.add(mesh);bikes.push({mesh,x:p.x,z:p.z,occupied:false});
  }
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color('#7fadb9')},bottom:{value:new THREE.Color('#e4dac2')}},vertexShader:'varying vec3 vPos; void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 top;uniform vec3 bottom;varying vec3 vPos;void main(){float t=smoothstep(-.06,.65,normalize(vPos).y);gl_FragColor=vec4(mix(bottom,top,t),1.);#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  // Put shader includes on their own lines for every supported WebGL compiler.
  sky.material.fragmentShader=sky.material.fragmentShader.replace(';#include',';\n#include');scene.add(sky);
  scene.fog=new THREE.Fog('#dfd4be',170,730);
  const ambient=new THREE.HemisphereLight('#ecedda','#6f734f',1.4);scene.add(ambient);
  const sun=new THREE.DirectionalLight('#ffe5b7',2.15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=sun.shadow.camera.bottom=-70;sun.shadow.camera.right=sun.shadow.camera.top=70;sun.shadow.camera.near=1;sun.shadow.camera.far=260;sun.shadow.normalBias=.04;sun.shadow.bias=-.00012;sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target);
  const signs=[];
  for(const l of data.landmarks) {
    const p=collision.safeSpot(l.x,l.z+l.depth/2+3.5),c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
    g.fillStyle='#632c30';g.fillRect(0,0,512,128);g.fillStyle='#eee3cc';g.font='22px Georgia';g.fillText('WORCESTER POLYTECHNIC INSTITUTE',20,32);g.font='29px Georgia';
    const n=l.name.replace('George C. ','').replace(' / Stoddard Laboratories','');g.fillText(n,20,83,470);
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2.5,.625),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));mesh.position.set(p.x,height(p.x,p.z)+1.45,p.z);scene.add(mesh);signs.push(mesh);
  }
  const dayTop=new THREE.Color('#7fadb9'),nightTop=new THREE.Color('#0c1834'),dayHorizon=new THREE.Color('#e4dac2'),nightHorizon=new THREE.Color('#26334e');
  let clock=campusTime(),lastClock=0,referenceTime=null;
  function update(dt,p,camera) {
    foliage.update(dt,p);sky.position.copy(camera.position);
    const now=Date.now();
    if(now-lastClock>=1000){
      lastClock=now;clock=campusTime(new Date(referenceTime??now));
      const degrees=clock.altitude*180/Math.PI;
      const daylight=THREE.MathUtils.smoothstep(degrees,-8,12);
      sky.material.uniforms.top.value.copy(nightTop).lerp(dayTop,daylight);
      sky.material.uniforms.bottom.value.copy(nightHorizon).lerp(dayHorizon,daylight);
      scene.fog.color.copy(sky.material.uniforms.bottom.value);
      ambient.intensity=THREE.MathUtils.lerp(.42,1.4,daylight);
      ambient.color.set(daylight>.5?'#ecedda':'#9cadcf');
      ambient.groundColor.set(daylight>.5?'#6f734f':'#55596c');
      sun.intensity=2.15*THREE.MathUtils.smoothstep(degrees,-1,25);
      sun.color.set(degrees<12?'#ffd1a0':'#ffe5b7');
      sun.castShadow=degrees>0;
      const el=document.getElementById('campus-clock');if(el){el.textContent=clock.label;el.dateTime=clock.iso;el.title='Worcester, Massachusetts · Eastern Time';}
    }
    const x=Math.round(p.x*4)/4,z=Math.round(p.z*4)/4,y=height(x,z);
    sun.position.set(x+clock.direction[0]*180,y+clock.direction[1]*180,z+clock.direction[2]*180);sun.target.position.set(x,y,z);
    for(const sign of signs)sign.rotation.y=Math.atan2(camera.position.x-sign.position.x,camera.position.z-sign.position.z);
  }
  await progress(90,'Preparing scene');
  return {data,height,collision,bikes,update,sun,architectureGroup,foliage,terrainSource:terrain?.source||'Approximate terrain',clock:()=>clock,setReferenceTime(value=null){referenceTime=value===null?null:new Date(value).getTime();lastClock=0;}};
}
