import * as THREE from 'three';
import {segmentDistance} from './physics.js';
export function createFoliage(scene,data,height,collision) {
  let seed=2047;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
  const trees=[];
  for(const p of data.trees)if(!collision.blocked(...p,1.2))trees.push([p[0],p[1],.8+random()*.55]);
  const paths=data.paths.filter(p=>['footway','path','pedestrian','residential','service'].includes(p.type));
  let attempts=0;
  while(trees.length<850&&attempts++<9000) {
    const x=-425+random()*800,z=-470+random()*740;
    if(collision.blocked(x,z,4))continue;
    let near=false;
    for(const p of paths){for(let i=1;i<p.points.length;i++)if(segmentDistance(x,z,p.points[i-1],p.points[i])<p.width/2+3){near=true;break;}if(near)break;}
    if(near)continue;
    trees.push([x,z,.65+random()*.9]);
  }
  const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.24,.45,5.3,5),new THREE.MeshLambertMaterial({color:'#675744'}),trees.length);
  const crown=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({color:'#ffffff',flatShading:true}),trees.length*3);
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),v=new THREE.Vector3(),s=new THREE.Vector3();
  const colors=['#b76b29','#ba832d','#a54d2c','#8e5834','#a79b40','#c18e31','#7c814b'];
  trees.forEach(([x,z,k],i)=>{
    const y=height(x,z);m.compose(v.set(x,y+2.65*k,z),q,s.set(k,k,k));trunk.setMatrixAt(i,m);
    const color=new THREE.Color(colors[Math.floor(random()*colors.length)]);
    for(let j=0;j<3;j++){
      q.setFromEuler(new THREE.Euler(random(),random(),random()));
      m.compose(v.set(x+(j-1)*1.6*k,y+(6.2+j*.7)*k,z+(j===1?-1:1)*k),q,s.set((3.4+random())*k,(3.5+random())*k,(3.3+random())*k));crown.setMatrixAt(i*3+j,m);crown.setColorAt(i*3+j,color.clone().multiplyScalar(.85+random()*.25));
    }
  });
  trunk.castShadow=true;crown.castShadow=true;crown.receiveShadow=true;trunk.name='Tree trunks';crown.name='Autumn canopy';scene.add(trunk,crown);
  const leafGeo=new THREE.PlaneGeometry(.17,.25),leaves=new THREE.InstancedMesh(leafGeo,new THREE.MeshLambertMaterial({color:'#bf7e36',side:THREE.DoubleSide}),1200);
  for(let i=0;i<1200;i++) {
    const [x,z,k]=trees[Math.floor(random()*trees.length)],lx=x+(random()-.5)*12*k,lz=z+(random()-.5)*12*k;
    q.setFromEuler(new THREE.Euler(-Math.PI/2,0,random()*6.28));m.compose(v.set(lx,height(lx,lz)+.065,lz),q,s.set(1+random(),1+random(),1));leaves.setMatrixAt(i,m);
  }
  scene.add(leaves);
  const drifting=new THREE.BufferGeometry(),pos=new Float32Array(85*3);
  for(let i=0;i<85;i++){pos[i*3]=(random()-.5)*60;pos[i*3+1]=random()*12;pos[i*3+2]=(random()-.5)*60;}
  drifting.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const motes=new THREE.Points(drifting,new THREE.PointsMaterial({color:'#d5a362',size:.10,transparent:true,opacity:.65,depthWrite:false}));scene.add(motes);
  return {count:trees.length, update(dt,player){motes.position.set(player.x,height(player.x,player.z),player.z);for(let i=0;i<85;i++){pos[i*3]+=.25*dt;pos[i*3+1]-=.28*dt;if(pos[i*3+1]<0)pos[i*3+1]=12;}drifting.attributes.position.needsUpdate=true;}};
}
