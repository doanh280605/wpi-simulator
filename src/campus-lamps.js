import * as THREE from 'three';
import {pavingIndex} from './paving-index.js';

export const MAX_LOCAL_LIGHTS=6,LIGHT_DISTANCE=23;
export const lampNightFactor=altitude=>1-THREE.MathUtils.smoothstep(altitude,-4,1);

export function createCampusLamps(scene,data,height){
  const entries=data.lamps||[],group=new THREE.Group();group.name='Campus lamps';scene.add(group);
  const dark=new THREE.MeshStandardMaterial({color:'#293130',roughness:.78,metalness:.48});
  const bulb=new THREE.MeshStandardMaterial({color:'#fff1d5',emissive:'#ffc782',emissiveIntensity:0,roughness:.55});
  const dummy=new THREE.Object3D();
  const poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.055,.085,1,8),dark,entries.length);
  const bases=new THREE.InstancedMesh(new THREE.CylinderGeometry(.14,.17,.18,8),dark,entries.length);
  const arms=new THREE.InstancedMesh(new THREE.TorusGeometry(.37,.045,5,12,Math.PI),dark,entries.length);
  const shades=new THREE.InstancedMesh(new THREE.ConeGeometry(.26,.23,12,1,true),dark,entries.length);
  const bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.13,8,6),bulb,entries.length);
  for(const mesh of [poles,bases,arms,shades,bulbs]){mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh);}
  const points=[];
  function instance(mesh,i,x,y,z,sx=1,sy=1,sz=1,ry=0){dummy.position.set(x,y,z);dummy.rotation.set(0,ry,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
  entries.forEach((p,i)=>{
    const y=height(p.x,p.z),yaw=Math.atan2(p.aim[1]-p.z,p.aim[0]-p.x),dx=Math.cos(yaw),dz=Math.sin(yaw),bx=p.x+dx*.74,bz=p.z+dz*.74;
    instance(poles,i,p.x,y+p.height/2,p.z,1,p.height,1);
    instance(bases,i,p.x,y+.09,p.z);
    instance(arms,i,p.x+dx*.37,y+p.height,p.z+dz*.37,1,1,1,-yaw);
    instance(shades,i,bx,y+p.height-.16,bz);
    instance(bulbs,i,bx,y+p.height-.27,bz,1,.65,1);
    points.push({x:bx,y:y+p.height-.32,z:bz,base:p});
  });
  // All distant pools share one draw. Tessellate to terrain, clip to the exact
  // final pavement, and add a little warm light without lifting grass islands.
  const paving=pavingIndex(data);
  const p=[],uv=[];
  for(const lamp of points){
    const cx=lamp.base.aim[0],cz=lamp.base.aim[1],radius=6;
    for(const triangle of paving.near(cx-radius,cz-radius,cx+radius,cz+radius))for(const [px,pz]of triangle){p.push(px,height(px,pz)+.068,pz);uv.push((px-cx)/radius,(pz-cz)/radius);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const pools=new THREE.Mesh(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{strength:{value:0}},vertexShader:'varying vec2 poolUV;void main(){poolUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 poolUV;uniform float strength;void main(){float falloff=pow(max(0.,1.-length(poolUV)),2.);gl_FragColor=vec4(vec3(1.,.61,.25),falloff*strength);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  pools.name='Distant warm pavement pools';group.add(pools);
  // Fixed light count avoids shader recompilation at dusk or when crossing a
  // light's boundary. No point-light shadow maps or scene-wide light searches.
  const lights=Array.from({length:MAX_LOCAL_LIGHTS},()=>{const l=new THREE.PointLight('#ffd3a0',0,LIGHT_DISTANCE,2);l.castShadow=false;scene.add(l);return l;});
  let factor=0,enabled=true,lastSelection=-Infinity,lastX=Infinity,lastZ=Infinity,selected=[];
  return {group,lights,points,get factor(){return factor;},get activeCount(){return lights.filter(l=>l.intensity>0).length;},setEnabled(value){enabled=value;},
    update(dt,player,solarDegrees){
      factor=enabled?lampNightFactor(solarDegrees):0;bulb.emissiveIntensity=factor*2.2;pools.material.uniforms.strength.value=factor*.18;pools.visible=factor>0;
      const now=performance.now();
      if(now-lastSelection>180||Math.hypot(player.x-lastX,player.z-lastZ)>2||!selected.length){lastSelection=now;lastX=player.x;lastZ=player.z;selected=points.map(p=>({p,d:Math.hypot(p.x-player.x,p.z-player.z)})).sort((a,b)=>a.d-b.d).slice(0,MAX_LOCAL_LIGHTS);}
      for(let i=0;i<lights.length;i++){
        const candidate=selected[i],light=lights[i];if(!candidate){light.intensity=0;continue;}
        const {p,d}=candidate;light.position.set(p.x,p.y,p.z);
        light.intensity=95*factor*(1-THREE.MathUtils.smoothstep(d,16,29));
      }
    }
  };
}
