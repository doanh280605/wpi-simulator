import * as THREE from 'three';
const mat=c=>new THREE.MeshLambertMaterial({color:c,flatShading:true});
function mesh(g,m,x,y,z,parent){const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.castShadow=true;parent.add(a);return a;}
export function avatar(color='#923d3b',skin='#c2916e') {
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const shirt=mat(color),pants=mat('#3c4648'),face=mat(skin),hair=mat('#49362d'),shoe=mat('#ded4bc');
  mesh(new THREE.BoxGeometry(.52,.64,.30),shirt,0,1.04,0,body);
  mesh(new THREE.BoxGeometry(.44,.16,.32),shirt,0,.72,0,body);
  mesh(new THREE.BoxGeometry(.33,.38,.32),face,0,1.56,0,body);
  mesh(new THREE.BoxGeometry(.35,.15,.34),hair,0,1.76,.015,body);
  mesh(new THREE.BoxGeometry(.35,.24,.10),hair,0,1.63,.15,body);
  const limbs={};
  for(const [side,x] of [['L',-.17],['R',.17]]){
    const leg=new THREE.Group();leg.position.set(x,.72,0);leg.name='leg'+side;body.add(leg);limbs['leg'+side]=leg;
    mesh(new THREE.BoxGeometry(.19,.59,.20),pants,0,-.28,0,leg);mesh(new THREE.BoxGeometry(.2,.13,.34),shoe,0,-.6,-.055,leg);
    const arm=new THREE.Group();arm.position.set(side==='L'?-.35:.35,1.3,0);arm.name='arm'+side;body.add(arm);limbs['arm'+side]=arm;
    mesh(new THREE.BoxGeometry(.17,.47,.20),shirt,0,-.21,0,arm);mesh(new THREE.BoxGeometry(.15,.14,.16),face,0,-.49,0,arm);
  }
  // Original authored pose keys: stance, contact, passing and contact. CC0.
  const times=[0,.18,.36,.54,.72];
  const tracks=[new THREE.NumberKeyframeTrack('legL.rotation[x]',times,[-.48,0,.48,0,-.48]),new THREE.NumberKeyframeTrack('legR.rotation[x]',times,[.48,0,-.48,0,.48]),new THREE.NumberKeyframeTrack('armL.rotation[x]',times,[.35,0,-.35,0,.35]),new THREE.NumberKeyframeTrack('armR.rotation[x]',times,[-.35,0,.35,0,-.35])];
  const mixer=new THREE.AnimationMixer(body),action=mixer.clipAction(new THREE.AnimationClip('walk',.72,tracks));action.play();
  let phase=0,wave=0;
  function update(dt,distance,riding=false,waving=false) {
    if(waving)wave=2;
    wave=Math.max(0,wave-dt);
    if(distance>.0001&&!riding){phase+=distance/1.8*.72;mixer.setTime(phase);}
    else {for(const a of Object.values(limbs))a.rotation.x=THREE.MathUtils.damp(a.rotation.x,0,12,dt);}
    body.position.y=riding?.32:0;
    if(riding){limbs.armL.rotation.x=-.95;limbs.armR.rotation.x=-.95;limbs.legL.rotation.x=-.9;limbs.legR.rotation.x=-.45;}
    if(wave>0){limbs.armR.rotation.z=-2.55;limbs.armR.rotation.x=Math.sin(wave*15)*.2;}else limbs.armR.rotation.z=0;
  }
  return {root,update,setColor(c){shirt.color.set(c);},setSkin(c){face.color.set(c);}};
}
export function bicycle(color='#883e35') {
  const root=new THREE.Group(),metal=mat('#393f3c'),frame=mat(color),tire=mat('#303734'),rim=mat('#b8b59e');
  const wheels=[];
  for(const z of [-.72,.72]) {
    const wheel=new THREE.Group();wheel.position.set(0,.48,z);root.add(wheel);wheels.push(wheel);
    const t=mesh(new THREE.TorusGeometry(.43,.065,6,16),tire,0,0,0,wheel);t.rotation.y=Math.PI/2;
    const ring=mesh(new THREE.TorusGeometry(.36,.014,3,16),rim,0,0,0,wheel);ring.rotation.y=Math.PI/2;
    for(let j=0;j<8;j++){const a=j*Math.PI/4;const spoke=mesh(new THREE.BoxGeometry(.018,.75,.012),rim,0,0,0,wheel);spoke.rotation.x=a;}
  }
  const bar=(a,b,r=.04,m=frame)=>{const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),mid=va.clone().add(vb).multiplyScalar(.5);const item=mesh(new THREE.CylinderGeometry(r,r,va.distanceTo(vb),6),m,...mid.toArray(),root);item.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vb.sub(va).normalize());};
  const A=[0,.48,.72],B=[0,1.12,.29],C=[0,.45,-.08],D=[0,1.08,-.53],E=[0,.48,-.72];
  [[A,B],[B,C],[C,A],[B,D],[D,C],[D,E]].forEach(e=>bar(...e));
  bar(B,[0,1.29,.34],.025,metal);bar(D,[0,1.36,-.65],.028,metal);bar([-.3,1.36,-.65],[.3,1.36,-.65],.03,metal);
  mesh(new THREE.BoxGeometry(.34,.07,.23),metal,0,1.3,.34,root);
  bar([-.18,.45,-.08],[.18,.45,-.08],.025,metal);
  root.userData.wheels=wheels;return root;
}
