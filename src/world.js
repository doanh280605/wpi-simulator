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
import * as historicModels from './landmarks/historic.js';
import * as eastModels from './landmarks/east.js';
import * as westModels from './landmarks/west.js';
import {buildInnovationStudio,studioReview} from './landmarks/innovation-studio.js';
import {buildUnityHall,unityReview} from './landmarks/unity-hall.js';
import {buildGordonLibrary,gordonReview} from './landmarks/gordon-library.js';
import {loadDataPack} from './data-pack.js';
import {authoringPack} from './coordinate-frame.js';
import {makeWalkingHeight} from './walking-surfaces.js';
import {createCampusLamps} from './campus-lamps.js';
import {buildBridgeEdges} from './bridge-surfaces.js';
import {createCampusSteps} from './campus-steps.js';

export async function createWorld(scene,progress) {
  await progress(18,'Loading map');
  const projected=await loadDataPack(window.__CAMPUS_DATA__);
  const {world:data,terrain,scale}=authoringPack(projected);
  scene.scale.set(scale[0],1,scale[1]);
  const height=makeTerrainHeight(terrain,data.buildings);
  const walkingHeight=makeWalkingHeight(data,height);
  historicModels.prepareHistoricBuildings?.(data.buildings);eastModels.prepareEastBuildings?.(data.buildings);westModels.prepareWestBuildings?.(data.buildings);
  await progress(34,'Loading terrain');
  buildGround(scene,data,height);
  const steps=createCampusSteps(scene,data,height);
  const supportHeight=(x,z,previousY=null)=>steps.height(x,z,walkingHeight(x,z,previousY));
  const styles={...historicStyles,...eastStyles,...westStyles};
  const context=architecture(scene);
  const photoModels={'87658299':buildInnovationStudio,'988097287':buildUnityHall,'87658319':buildGordonLibrary};
  const replaced=new Set([...Object.keys(photoModels),'977042892']);
  for(const b of data.buildings) {
    if(photoModels[b.id]){photoModels[b.id](context,b,data);continue;}
    if(replaced.has(b.id))continue;
    if(westModels.buildWestCustom?.(context,b,data)||eastModels.buildEastCustom?.(context,b,data)){replaced.add(b.id);continue;}
    const ordinary={wall:b.type==='dormitory'?'#8d5141':b.type==='house'||b.type==='residential'?'#a39b83':'#9a7960',roof:'#515653'};
    context.building(b,styles[b.id]||ordinary);
  }
  for(const l of data.landmarks){const b=data.buildings.find(b=>b.id===l.id);l.ground=b?b.ground:height(l.x,l.z);if(b)for(const k of ['height','roofHeight','roofTop','heightSource','measuredRoofSurface','survey','towerHeight','towerRoofHeight','modelSource'])if(b[k]!==undefined)l[k]=b[k];}
  await progress(52,'Loading buildings');
  const ordinaryLandmarks=data.landmarks.filter(l=>!replaced.has(l.id));
  decorateHistoric(context,ordinaryLandmarks);decorateEast(context,ordinaryLandmarks);decorateWest(context,data.landmarks);
  // Campus furniture follows real pedestrian areas; small objects use shared materials.
  for(const [x,z,ry] of [[-116,35,0],[-150,10,0],[-115,-35,Math.PI/2],[6,93,0],[-43,-151,.1],[-83,-112,1.5]]){
    const y=height(x,z);context.box(x,y+.48,z,2,.12,.55,'wood',ry);context.box(x,y+.88,z+.2,2,.6,.10,'wood',ry);
    context.box(x-.7,y+.25,z,.09,.5,.4,'dark',ry);context.box(x+.7,y+.25,z,.09,.5,.4,'dark',ry);
  }
  const architectureGroup=context.finish();
  const collision=createCollision(data.buildings,EXTENT,buildBridgeEdges(scene,data,height));
  await progress(68,'Loading trees');
  const foliage=createFoliage(scene,data,height,collision);
  const lamps=createCampusLamps(scene,data,height);
  const bikes=[];
  for(const [x,z,angle] of [[23,86,.6],[26,87,.6],[-101,51,1.4],[-98,52,1.4],[-60,-141,0],[-185,44,1.4],[115,-67,0]]){
    const p=collision.safeSpot(x,z),mesh=bicycle();mesh.position.set(p.x,supportHeight(p.x,p.z),p.z);mesh.rotation.y=angle;scene.add(mesh);bikes.push({mesh,x:p.x,z:p.z,occupied:false});
  }
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color('#7fadb9')},bottom:{value:new THREE.Color('#e4dac2')}},vertexShader:'varying vec3 vPos; void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 top;uniform vec3 bottom;varying vec3 vPos;void main(){float t=smoothstep(-.06,.65,normalize(vPos).y);gl_FragColor=vec4(mix(bottom,top,t),1.);#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  // Put shader includes on their own lines for every supported WebGL compiler.
  sky.material.fragmentShader=sky.material.fragmentShader.replace(';#include',';\n#include');scene.add(sky);
  scene.fog=new THREE.Fog('#dfd4be',170,730);
  const ambient=new THREE.HemisphereLight('#dfe8ee','#84817a',1.1);scene.add(ambient);
  const sun=new THREE.DirectionalLight('#fff2e3',2.15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=sun.shadow.camera.bottom=-70;sun.shadow.camera.right=sun.shadow.camera.top=70;sun.shadow.camera.near=1;sun.shadow.camera.far=260;sun.shadow.normalBias=.04;sun.shadow.bias=-.00012;sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target);
  // Wayfinding stays in the map. The old rotating, floating school plaques
  // were invented scenery and obscured the actual building entrances.
  const dayTop=new THREE.Color('#8eb8d6'),nightTop=new THREE.Color('#0c1834'),dayHorizon=new THREE.Color('#dbe4e3'),nightHorizon=new THREE.Color('#26334e');
  let clock=campusTime(),lastClock=0,referenceTime=null,envRenderer=null,reflectionDirty=true,reflectionTime=0,environment=null;
  function prepareReflections(renderer){
    envRenderer=renderer;
    const target=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
    const capture=new THREE.CubeCamera(.5,1000,target);capture.position.set(-115,height(-115,5)+3,5);
    scene.environment=null;capture.update(renderer,scene);
    const generator=new THREE.PMREMGenerator(renderer),next=generator.fromCubemap(target.texture);
    scene.environment=next.texture;environment?.dispose();environment=next;
    generator.dispose();target.dispose();reflectionDirty=false;reflectionTime=Date.now();
  }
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
      ambient.intensity=THREE.MathUtils.lerp(.90,1.35,daylight);
      ambient.color.set(daylight>.5?'#dfe8ee':'#9cadcf');
      ambient.groundColor.set(daylight>.5?'#84817a':'#55596c');
      sun.intensity=2.15*THREE.MathUtils.smoothstep(degrees,-1,25);
      sun.color.set(degrees<12?'#ffd1a0':'#fff2e3');
      sun.castShadow=degrees>0;
      const el=document.getElementById('campus-clock');if(el){el.textContent=clock.label;el.dateTime=clock.iso;el.title='Worcester, Massachusetts · Eastern Time';}
    }
    const x=Math.round(p.x*4)/4,z=Math.round(p.z*4)/4,y=height(x,z);
    lamps.update(dt,p,clock.altitude*180/Math.PI);
    sun.position.set(x+clock.direction[0]*180,y+clock.direction[1]*180,z+clock.direction[2]*180);sun.target.position.set(x,y,z);
    if(envRenderer&&(reflectionDirty||now-reflectionTime>600000))prepareReflections(envRenderer);
  }
  await progress(90,'Preparing scene');
  const reviews={'Innovation Studio':studioReview,'Unity Hall':unityReview,'George C. Gordon Library':gordonReview};
  for(const group of [historicModels.historicReview,eastModels.eastReview,westModels.westReview])for(const [id,view] of Object.entries(group||{})){const l=data.landmarks.find(l=>l.id===id);if(l)reviews[l.name]={views:[view]};}
  return {data,projectedData:projected.world,height:supportHeight,terrainHeight:height,steps,collision,bikes,update,sun,lamps,architectureGroup,foliage,prepareReflections,reviews,terrainSource:terrain.source,clock:()=>clock,setReferenceTime(value=null){referenceTime=value===null?null:new Date(value).getTime();lastClock=0;reflectionDirty=true;}};
}
