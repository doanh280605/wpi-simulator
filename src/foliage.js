import * as THREE from 'three';
export function createFoliage(scene,data,height,collision) {
  let seed=2047;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
  const trees=[];
  const authored=data.buildings.flatMap(b=>b.landscapeTrees||[]);
  const profiles=data.treeProfiles||data.trees.map(p=>({x:p[0],z:p[1],height:7,radius:2.4}));
  for(const p of profiles)if(!collision.blocked(p.x,p.z,.7)&&!authored.some(a=>Math.hypot(a.x-p.x,a.z-p.z)<4.5))trees.push([p.x,p.z,p.height,p.radius]);
  for(const p of authored)trees.push([p.x,p.z,p.height,p.radius,p.baseY,p.color]);
  const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.15,.28,1,8),new THREE.MeshLambertMaterial({color:'#63503c'}),trees.length);
  const leafShape=new THREE.SphereGeometry(1,10,8),position=leafShape.attributes.position;
  for(let i=0;i<position.count;i++){const x=position.getX(i),y=position.getY(i),z=position.getZ(i),k=.96+.06*Math.sin(x*11+z*7)*Math.cos(y*13+z*3);position.setXYZ(i,x*k,y*k,z*k);}leafShape.computeVertexNormals();
  const crown=new THREE.InstancedMesh(leafShape,new THREE.MeshLambertMaterial({color:'#ffffff'}),trees.length*3);
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),v=new THREE.Vector3(),s=new THREE.Vector3();
  const colors=['#b76b29','#ba832d','#a54d2c','#8e5834','#a79b40','#c18e31','#7c814b'];
  trees.forEach(([x,z,h,r,baseY,leafColor],i)=>{
    const y=baseY??height(x,z),trunkHeight=h*.65;q.identity();m.compose(v.set(x,y+trunkHeight/2,z),q,s.set(Math.max(.55,h/12),trunkHeight,Math.max(.55,h/12)));trunk.setMatrixAt(i,m);
    const color=new THREE.Color(leafColor||colors[Math.floor(random()*colors.length)]);
    for(let j=0;j<3;j++){
      // Yaw only: rotating a wide, shallow crown onto its side used to put
      // foliage through pedestrian paths and hide the whole Freeman approach.
      q.setFromEuler(new THREE.Euler(0,random()*Math.PI*2,0));
      const ry=Math.min(h*.30,r*1.2),size=.73+random()*.18;
      const cy=Math.max(y+(h>=5?2.5:h*.25)+ry,y+h-ry-(j===1?-.08:.05)*Math.min(r,h/3));
      m.compose(v.set(x+(j-1)*r*.48,cy,z+(j===1?-.22:.2)*r),q,s.set(r*size,ry,r*size));crown.setMatrixAt(i*3+j,m);crown.setColorAt(i*3+j,color.clone().multiplyScalar(.88+random()*.2));
    }
  });
  trunk.castShadow=true;crown.castShadow=true;crown.receiveShadow=true;trunk.name='Tree trunks';crown.name='Autumn canopy';scene.add(trunk,crown);
  const leafGeo=new THREE.PlaneGeometry(.17,.25),leaves=new THREE.InstancedMesh(leafGeo,new THREE.MeshLambertMaterial({color:'#bf7e36',side:THREE.DoubleSide}),1200);
  for(let i=0;i<1200;i++) {
    const [x,z,h,r]=trees[Math.floor(random()*trees.length)],lx=x+(random()-.5)*r*2.2,lz=z+(random()-.5)*r*2.2;
    q.setFromEuler(new THREE.Euler(-Math.PI/2,0,random()*6.28));m.compose(v.set(lx,height(lx,lz)+.065,lz),q,s.set(1+random(),1+random(),1));leaves.setMatrixAt(i,m);
  }
  scene.add(leaves);
  const drifting=new THREE.BufferGeometry(),pos=new Float32Array(85*3);
  for(let i=0;i<85;i++){pos[i*3]=(random()-.5)*60;pos[i*3+1]=random()*12;pos[i*3+2]=(random()-.5)*60;}
  drifting.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const motes=new THREE.Points(drifting,new THREE.PointsMaterial({color:'#d5a362',size:.10,transparent:true,opacity:.65,depthWrite:false}));scene.add(motes);
  return {count:trees.length, update(dt,player){motes.position.set(player.x,height(player.x,player.z),player.z);for(let i=0;i<85;i++){pos[i*3]+=.25*dt;pos[i*3+1]-=.28*dt;if(pos[i*3+1]<0)pos[i*3+1]=12;}drifting.attributes.position.needsUpdate=true;}};
}
