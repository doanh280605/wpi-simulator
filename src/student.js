import * as THREE from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {clone} from '../vendor/SkeletonUtils.js';
import {gaitFoot} from './student-gait.js';
let template;
export async function prepareStudent(){
  if(template)return;
  const loader=new GLTFLoader();
  if(typeof __STUDENT_GLB__!=='undefined'){
    const raw=atob(__STUDENT_GLB__),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
    template=await loader.parseAsync(bytes.buffer,'');
  }else template=await loader.loadAsync('./assets/character/student.glb');
}
const damp=THREE.MathUtils.damp;
export function student(color,skin){
  if(!template)throw Error('Student asset is not prepared');
  const root=new THREE.Group(),body=clone(template.scene);root.add(body);
  const materials=new Map(),bones={};
  body.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){o.castShadow=true;o.frustumCulled=false;const original=o.material;if(!materials.has(original.name))materials.set(original.name,original.clone());o.material=materials.get(original.name);}});
  const mixer=new THREE.AnimationMixer(body),clips=template.animations.map(c=>c.clone());
  const waveClip=clips.find(c=>c.name==='wave');
  waveClip.tracks=waveClip.tracks.filter(t=>/UpperArmR|ForearmR|HandR/.test(t.name));
  const reference=new THREE.AnimationClip('neutral',1,waveClip.tracks.map(t=>new THREE.QuaternionKeyframeTrack(t.name,[0,1],[0,0,0,1,0,0,0,1])));
  THREE.AnimationUtils.makeClipAdditive(waveClip,0,reference);
  const actions=Object.fromEntries(clips.map(c=>[c.name,mixer.clipAction(c).play().setEffectiveWeight(0)]));
  let phase=0,speed=0,wave=0,ride=0,previousRotation=0,turn=0;
  const weights={idle:1,walk:0,run:0,turn:0,wave:0,bicycle:0,mount:0,dismount:0};
  const local=new THREE.Vector3(),world=new THREE.Vector3();
  function leg(side,targetY,targetZ){
    const thigh=bones['Thigh'+side],shin=bones['Shin'+side],foot=bones['Foot'+side];
    const dy=targetY-.94,dz=targetZ,len1=.43,len2=.42,d=Math.min(.849,Math.max(.15,Math.hypot(dy,dz)));
    const alpha=Math.atan2(-dz,-dy),bend=Math.acos(THREE.MathUtils.clamp((len1*len1+d*d-len2*len2)/(2*len1*d),-1,1));
    thigh.rotation.set(alpha+bend,0,0);shin.rotation.set(-(Math.PI-Math.acos(THREE.MathUtils.clamp((len1*len1+len2*len2-d*d)/(2*len1*len2),-1,1))),0,0);
    foot.rotation.set(-thigh.rotation.x-shin.rotation.x,0,0);
  }
  function armContact(side,target){
    const upper=bones['UpperArm'+side],lower=bones['Forearm'+side],hand=bones['Hand'+side];
    root.updateMatrixWorld(true);
    const a=upper.getWorldPosition(new THREE.Vector3()),t=root.localToWorld(new THREE.Vector3(...target));
    const direction=t.clone().sub(a),l1=lower.position.length(),l2=hand.position.length(),distance=Math.min(l1+l2-.001,direction.length());direction.normalize();
    const along=(l1*l1-l2*l2+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,l1*l1-along*along));
    const pole=new THREE.Vector3(side==='L'?-1:1,-.5,.1).transformDirection(root.matrixWorld);pole.addScaledVector(direction,-pole.dot(direction)).normalize();
    const elbow=a.clone().addScaledVector(direction,along).addScaledVector(pole,height);
    const inverse=upper.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    upper.quaternion.setFromUnitVectors(lower.position.clone().normalize(),elbow.sub(a).applyQuaternion(inverse).normalize());
    root.updateMatrixWorld(true);
    const forearmDirection=t.sub(lower.getWorldPosition(new THREE.Vector3())).applyQuaternion(lower.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
    lower.quaternion.setFromUnitVectors(hand.position.clone().normalize(),forearmDirection);
    hand.rotation.set(0,0,0);
  }
  function update(dt,distance,riding=false,waving=false,support=null){
    if(waving)wave=2;wave=Math.max(0,wave-dt);
    const actual=distance/Math.max(dt,.001);speed=damp(speed,actual,16,dt);
    const delta=Math.atan2(Math.sin(root.rotation.y-previousRotation),Math.cos(root.rotation.y-previousRotation));previousRotation=root.rotation.y;turn=damp(turn,Math.min(1,Math.abs(delta)/Math.max(dt,.001)/3),10,dt);
    ride=damp(ride,riding?1:0,12,dt);
    const running=THREE.MathUtils.smoothstep(speed,2.9,4.1),moving=THREE.MathUtils.smoothstep(speed,.03,.30)*(1-ride),wavingWeight=wave>0?Math.min(1,wave*5):0;
    const target={idle:(1-moving)*(1-ride),walk:moving*(1-running),run:moving*running,turn:(1-moving)*turn*.3*(1-ride),wave:wavingWeight*(1-ride),bicycle:ride>.98&&riding?ride:0,mount:riding&&ride<=.98?ride:0,dismount:!riding&&ride>.001?ride:0};
    const sum=Object.entries(target).reduce((a,[k,v])=>a+(k==='wave'?0:v),0)||1;
    for(const [name,a]of Object.entries(actions)){weights[name]=damp(weights[name],(target[name]||0)/(name==='wave'?1:sum),14,dt);a.setEffectiveWeight(weights[name]);a.paused=true;}
    phase+=distance/(riding?5.5:1.25+running*1.35);
    actions.idle.time=(actions.idle.time+dt)%3;actions.turn.time=(actions.turn.time+dt)%1;actions.wave.time=2-wave;
    actions.mount.time=ride*.6;actions.dismount.time=(1-ride)*.6;actions.bicycle.time=phase%1;
    actions.walk.time=phase%1;actions.run.time=(phase%1)*.7;mixer.update(0);bones.Hips.position.set(0,.94,0);
    const feet=['L','R'].map(side=>gaitFoot(phase,side,running));
    const moveBlend=THREE.MathUtils.smoothstep(speed,.02,.35);
    const groundTargets=feet.map((f,i)=>{
      const x=i===0?-.115:.115,z=f.z*moveBlend;
      const c=Math.cos(root.rotation.y),s=Math.sin(root.rotation.y);
      const wx=root.position.x+c*x+s*z,wz=root.position.z-s*x+c*z;
      const h=support?support(wx,wz,root.position.y)-root.position.y:0;
      const gradient=support?(support(wx+s*.1,wz+c*.1,root.position.y)-support(wx-s*.1,wz-c*.1,root.position.y))/.2:0;
      return {y:h+.09+f.lift*moveBlend,z,pitch:-Math.atan(gradient),stance:f.stance};
    });
    // Lower hips only enough for two non-stretching legs to reach support.
    const hipY=Math.min(-.01,...groundTargets.map(t=>t.y+Math.sqrt(Math.max(.1,.845**2-t.z**2))-.94));
    body.position.set(0,hipY*(1-ride)+.21*ride,.24*ride);
    bones.Spine.rotation.x=(actions.idle.time?Math.sin(actions.idle.time*Math.PI*2/3)*.006:0)*(1-ride)-.30*ride;
    bones.Chest.rotation.x=-.20*ride;
    for(let i=0;i<2;i++){
      const side=i===0?'L':'R',q=phase*Math.PI*2+i*Math.PI,t=groundTargets[i];
      const ankleY=THREE.MathUtils.lerp(t.y,.67+.13*Math.cos(q),ride);
      const ankleZ=THREE.MathUtils.lerp(t.z,-.035+.13*Math.sin(q),ride);
      leg(side,ankleY-body.position.y,ankleZ-body.position.z);
      bones['Foot'+side].rotation.x+=t.pitch*(1-ride);
      if(ride>.001){
        root.updateMatrixWorld(true);const hand=bones['Hand'+side].getWorldPosition(world);root.worldToLocal(hand);
        armContact(side,[THREE.MathUtils.lerp(hand.x,side==='L'?-.25:.25,ride),THREE.MathUtils.lerp(hand.y,1.30,ride),THREE.MathUtils.lerp(hand.z,-.28,ride)]);
      }
    }
    root.userData.motion={speed,weights:{...weights},phase,riding,rideBlend:ride,mode:ride>.98&&riding?'bicycle':ride>.001?(riding?'mount':'dismount'):speed<.1?'idle':running>.5?'run':'walk',feet:groundTargets};
  }
  const api={root,update,bones,mixer,setColor(c){materials.get('Sweater').color.set(c);},setSkin(c){materials.get('Skin').color.set(c);},dispose(){mixer.stopAllAction();const skeletons=new Set();body.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton);});for(const s of skeletons)s.dispose();for(const m of materials.values())m.dispose();}};
  api.setColor(color||'#923d3b');api.setSkin(skin||'#c2916e');update(0,0);return api;
}
