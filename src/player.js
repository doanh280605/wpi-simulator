import * as THREE from 'three';
const mat=c=>new THREE.MeshLambertMaterial({color:c,flatShading:true});
function mesh(g,m,x,y,z,parent){const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.castShadow=true;parent.add(a);return a;}
export {student as avatar,prepareStudent} from './harvard-student.js';
// Both tire rims share the walking support, including a sloping hillside.
export function placeBicycle(root,x,z,yaw,height,previousY=null){
  let pitch=0,a=0,b=0;
  const sample=()=>{const offset=.48*Math.sin(pitch),span=.72*Math.cos(pitch),sx=Math.sin(yaw),sz=Math.cos(yaw);a=height(x+sx*(offset-span),z+sz*(offset-span),previousY);b=height(x+sx*(offset+span),z+sz*(offset+span),previousY);};
  for(let i=0;i<8;i++){sample();pitch=THREE.MathUtils.clamp(-Math.atan2(b-a,1.44*Math.cos(pitch)),-.65,.65);}
  sample();root.rotation.set(pitch,yaw,0,'YXZ');root.position.set(x,(a+b)/2+.495-.48*Math.cos(pitch),z);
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
  const A=[0,.48,.72],B=[0,1.04,.24],C=[0,.58,-.08],D=[0,1.08,-.40],E=[0,.48,-.72];
  [[A,B],[B,C],[C,A],[B,D],[D,C],[D,E]].forEach(e=>bar(...e));
  bar(B,[0,1.12,.24],.025,metal);bar(D,[0,1.30,-.28],.028,metal);bar([-.25,1.30,-.28],[.25,1.30,-.28],.03,metal);
  mesh(new THREE.BoxGeometry(.34,.07,.23),metal,0,1.13,.24,root);
  bar([-.115,.58,-.08],[.115,.58,-.08],.025,metal);
  const pedals=[];
  for(const side of [-1,1]){const pedal=mesh(new THREE.BoxGeometry(.14,.025,.09),metal,side*.115,.58,-.08,root);pedals.push(pedal);}
  root.userData.wheels=wheels;
  root.userData.animate=(phase,distance)=>{for(const w of wheels)w.rotation.x-=distance/.43;for(let i=0;i<2;i++){const q=phase*Math.PI*2+i*Math.PI;pedals[i].position.set(i===0?-.115:.115,.58+.13*Math.cos(q),-.08+.13*Math.sin(q));}};
  return root;
}
