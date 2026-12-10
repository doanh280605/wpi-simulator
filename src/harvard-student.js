import * as THREE from 'three';
import {createPlayer} from '../vendor/harvard/player.js';
import {gaitFoot} from './student-gait.js';

export async function prepareStudent(){}
// Original Harvard silhouette/walk, connected to WPI customization and interactions.
export function student(color='#923d3b',skin='#c2916e'){
 const holder=new THREE.Group(),model=createPlayer(THREE,holder,new THREE.PerspectiveCamera(),null),root=model.root;
 holder.remove(root);root.children.find(o=>o.isSprite).visible=false;
 const {body,legs,arms,materials}=model;
 legs.forEach((leg,i)=>{leg.name=i?'Right walking leg':'Left walking leg';leg.children.at(-1).userData.contactSole=true;});
 const footPoint=new THREE.Vector3(),parentInverse=new THREE.Matrix4();
 materials.cloth.name='Sweater';materials.skin.name='Skin';materials.denim.name='Trousers';
 let phase=0,speed=0,ride=0,wave=0,previousRotation=0;
 const bike=new THREE.Group();bike.name='Articulated bicycle limbs';root.add(bike);
 const up=new THREE.Vector3(0,1,0);
 const limb=(radius,l1,l2,material,tipMaterial)=>{
  const upper=new THREE.Mesh(new THREE.CapsuleGeometry(radius,l1-2*radius,4,10),material),lower=new THREE.Mesh(new THREE.CapsuleGeometry(radius*.84,l2-2*radius*.84,4,10),material),tip=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),tipMaterial);
  bike.add(upper,lower,tip);return {upper,lower,tip,l1,l2};
 };
 const bikeLegs=[-1,1].map(()=>limb(.079,.43,.40,materials.denim,materials.shoe)),bikeArms=[-1,1].map(()=>limb(.060,.27,.26,materials.cloth,materials.skin));
 const solve=(limb,start,target,pole)=>{
  const direction=target.clone().sub(start),distance=direction.length();direction.normalize();
  const d=THREE.MathUtils.clamp(distance,.01,limb.l1+limb.l2-.0001),along=(limb.l1**2-limb.l2**2+d*d)/(2*d),bend=Math.sqrt(Math.max(0,limb.l1**2-along**2));
  const normal=pole.clone().addScaledVector(direction,-pole.dot(direction)).normalize(),joint=start.clone().addScaledVector(direction,along).addScaledVector(normal,bend);
  for(const [mesh,a,b]of [[limb.upper,start,joint],[limb.lower,joint,target]]){mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());}
  limb.tip.position.copy(target);return {joint:joint.toArray(),target:target.toArray(),error:Math.abs(distance-d)};
 };
 function update(dt,distance,riding=false,waving=false,support=null,pose={}){
  if(waving)wave=2;wave=Math.max(0,wave-dt);speed=THREE.MathUtils.damp(speed,distance/Math.max(dt,.001),16,dt);ride=THREE.MathUtils.damp(ride,riding?1:0,12,dt);
  const running=THREE.MathUtils.smoothstep(speed,2.9,4.1),moving=distance>1e-6&&distance<4?1:0,turn=Math.abs(Math.atan2(Math.sin(root.rotation.y-previousRotation),Math.cos(root.rotation.y-previousRotation)));previousRotation=root.rotation.y;
  // Harvard player.js: gait radians advance by actual travel * 4.5.
  phase+=riding?distance/5.5:(distance<4?distance*4.5/(Math.PI*2):0);
  const position=root.position.clone(),angle=root.rotation.y,visible=root.visible;
  model.animateRemote({x:position.x,y:position.y+1.76,z:position.z,heading:-angle*180/Math.PI,mode:running>.5?'run':'walk'});
  root.visible=visible;
  const stride=(pose.airborne?0:1)*Math.sin(phase*Math.PI*2)*THREE.MathUtils.lerp(.52,.72,running)*moving;
  for(let i=0;i<2;i++){const sign=i===0?-1:1;legs[i].rotation.x=sign*stride;arms[i].rotation.x=-sign*stride*.8;}
  root.children.find(o=>o.isSprite).visible=false;
  body.position.set(0,ride*(1.18-.88*Math.cos(.28)),ride*(.24+.88*Math.sin(.28)));body.rotation.x=-.28*ride;
  const contacts=[];bike.visible=ride>.001;
  for(let i=0;i<2;i++){
   const sign=i===0?-1:1;legs[i].visible=arms[i].visible=ride<=.001;
   if(ride>.001){
    const q=phase*Math.PI*2+i*Math.PI,pedalY=.58+.13*Math.cos(q),pedalZ=-.08+.13*Math.sin(q);
    const hip=new THREE.Vector3(sign*.101,.88,0).applyEuler(body.rotation).add(body.position),ankle=new THREE.Vector3(sign*.101,.125,-.015).lerp(new THREE.Vector3(sign*.115,pedalY+.12,pedalZ+.03),ride);
    const leg=solve(bikeLegs[i],hip,ankle,new THREE.Vector3(0,.1,-1));bikeLegs[i].tip.scale.set(.088,.066,.14);bikeLegs[i].tip.position.y-=.041;bikeLegs[i].tip.position.z-=.05;
    const shoulder=new THREE.Vector3(sign*.231,1.33,0).applyEuler(body.rotation).add(body.position),hand=new THREE.Vector3(sign*.267,.876,-.008).lerp(new THREE.Vector3(sign*.25,1.30,-.28),ride);
    const arm=solve(bikeArms[i],shoulder,hand,new THREE.Vector3(sign*.7,-1,.1));bikeArms[i].tip.scale.set(.052,.087,.061);contacts.push({leg,arm,pedal:[sign*.115,pedalY,pedalZ]});
   }
  }
  if(wave>0&&ride<.01){arms[1].rotation.x=-2.6;arms[1].rotation.z=-.25+Math.sin(wave*12)*.18;}else for(const a of arms)a.rotation.z=0;
  if(pose.airborne&&ride<.01){legs[0].rotation.x=.16;legs[1].rotation.x=-.12;arms[0].rotation.x=arms[1].rotation.x=-.15;}
  const feet=[];
  // Ground-only placement changes limb reach, never authoritative root Y.
  // Airborne avatars retain the exact network/physics pose without sampling
  // terrain beneath them. The primitive leg stays connected at its hip.
  for(const leg of legs)leg.scale.y=1;
  if(!pose.airborne&&ride<.001&&typeof support==='function'){
   root.parent?.updateWorldMatrix(true,false);parentInverse.copy(root.parent?.matrixWorld??new THREE.Matrix4()).invert();
   for(let i=0;i<legs.length;i++){
    const leg=legs[i],sole=leg.children.at(-1),stance=speed<.1||gaitFoot(phase,i===0?'L':'R',running).stance;
    root.updateMatrixWorld(true);sole.getWorldPosition(footPoint).applyMatrix4(parentInverse);
    const x=footPoint.x,z=footPoint.z,base=support(x,z,position.y),dx=(support(x+.1,z,position.y)-support(x-.1,z,position.y))/.2,dz=(support(x,z+.1,position.y)-support(x,z-.1,position.y))/.2;
    let residual=0;
    for(let attempt=0;attempt<3;attempt++){
     root.updateMatrixWorld(true);residual=Infinity;
     const vertices=sole.geometry.attributes.position;
     for(let j=0;j<vertices.count;j++){
      footPoint.fromBufferAttribute(vertices,j).applyMatrix4(sole.matrixWorld).applyMatrix4(parentInverse);
      residual=Math.min(residual,footPoint.y-(base+dx*(footPoint.x-x)+dz*(footPoint.z-z)));
     }
     if(!stance&&residual>=.002)break;
     const change=(residual-.003)/Math.max(.4,.814*Math.cos(leg.rotation.x));
     leg.scale.y=THREE.MathUtils.clamp(leg.scale.y+change,.7,1.5);
    }
    sole.userData.stance=stance;feet.push({side:i?'R':'L',stance,scaleY:leg.scale.y,residual});
   }
  }
  for(const child of root.children)if(child.isMesh&&child.geometry.type==='PlaneGeometry'&&child.material.isShaderMaterial){child.visible=!pose.airborne;if(child.visible&&typeof support==='function')child.position.y=support(position.x,position.z,position.y)-position.y+.015;}
  const weights={idle:(1-moving)*(1-ride),walk:moving*(1-running)*(1-ride),run:moving*running*(1-ride),turn:Math.min(1,turn*10)*(1-ride),wave:wave?1:0,bicycle:ride,mount:riding&&ride<.98?ride:0,dismount:!riding&&ride>.001?ride:0};
  root.userData.motion={speed,phase,weights,riding,rideBlend:ride,airborne:!!pose.airborne,verticalVelocity:pose.verticalVelocity||0,feet,mode:pose.airborne?'jump':ride>.98&&riding?'bicycle':ride>.001?(riding?'mount':'dismount'):speed<.1?'idle':running>.5?'run':'walk',contacts};
 }
 const api={root,update,bones:{ThighL:bikeLegs[0].upper,ThighR:bikeLegs[1].upper},setColor(c){materials.cloth.color.set(c);},setSkin(c){materials.skin.color.set(c);},dispose(){model.dispose();}};
 api.setColor(color);api.setSkin(skin);update(0,0);return api;
}
