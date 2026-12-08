import * as THREE from 'three';
import {makeShrubForm,canopyMaterials} from './unity-canopy.js';

// One shared renderer for source-qualified shrub records. Geometry is fixed in
// world space, alpha-tested curved sprays use the existing Harvard atlas, and
// bark thickness is independent of each plant's crown spread.
export function createShrubInstances(group,rows){
 const loader=new THREE.TextureLoader(),loads=[];
 const texture=name=>{let map;loads.push(new Promise((resolve,reject)=>{const urls=typeof __TREE_TEXTURES__==='undefined'?{}:__TREE_TEXTURES__;map=loader.load(urls[name]||'./assets/trees/'+name+'.webp',resolve,undefined,reject);}));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;};
 const materials=canopyMaterials(THREE,texture('canopy-bark'),texture('canopy-boughs')),dummy=new THREE.Object3D();
 for(const habit of ['evergreen','deciduous'])for(let variant=0;variant<3;variant++){
  const plants=rows.filter(p=>p.habit===habit&&p.variant===variant);if(!plants.length)continue;
  const form=makeShrubForm(THREE,{habit,variant});form.wood.setAttribute('stemScale',new THREE.InstancedBufferAttribute(new Float32Array(plants.length).fill(1),1));
  for(const [geometry,material,role]of [[form.wood,materials.bark,'branches'],[form.leaves,materials.leaves,'leaf sprays']]){
   const mesh=new THREE.InstancedMesh(geometry,material,plants.length);mesh.name=`Photo shrubs / ${habit} / ${variant} / ${role}`;mesh.castShadow=mesh.receiveShadow=true;
   mesh.userData={vegetation:true,sourceRecords:plants.map(p=>p.id),habit,role,noPlayerCollision:true};
   for(const [i,p]of plants.entries()){dummy.position.fromArray(p.position);dummy.rotation.set(0,p.angle,0);dummy.scale.set(p.radius,p.height,p.radius);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(role==='branches'?'#9c9385':p.color));}
   mesh.computeBoundingSphere();group.add(mesh);
  }
 }
 return {ready:Promise.all(loads),records:rows};
}
