import * as THREE from 'three';
import masonry from '../data/unity/masonry.json' with {type:'json'};

export function batchUnityMeshes(group,upper){
 const batches=new Map();let original=0;
 for(const mesh of [...group.children]){
  original++;if(mesh.material.transparent)continue;
  mesh.geometry.computeBoundingBox();
  const zone=mesh.material.isMeshPhysicalMaterial&&mesh.geometry.boundingBox.min.y>=upper-.1?'upper':'main';
  const key=mesh.material.uuid+':'+zone;
  if(!batches.has(key))batches.set(key,[]);batches.get(key).push(mesh);
 }
 for(const meshes of batches.values()){
  const positions=[],normals=[],uvs=[],indices=[],features=[];let offset=0;
  for(const mesh of meshes){const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
   for(const v of p.array)positions.push(v);for(const v of n.array)normals.push(v);
   if(uv)for(const v of uv.array)uvs.push(v);else for(let i=0;i<p.count;i++)uvs.push(0,0);
   const start=indices.length;for(let i=0;i<(g.index?.count??p.count);i++)indices.push(offset+(g.index?g.index.getX(i):i));
   features.push({id:g.userData.feature,start,count:indices.length-start,openingIds:g.userData.openingIds,compiler:g.userData.compiler});offset+=p.count;
   group.remove(mesh);g.dispose();
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.userData.features=features;
  const mesh=new THREE.Mesh(g,meshes[0].material);mesh.castShadow=meshes[0].castShadow;mesh.receiveShadow=meshes[0].receiveShadow;group.add(mesh);
 }
 return {originalMeshes:original,renderedMeshes:group.children.length,method:'Concatenate unchanged vertex attributes and offset indices by material/reflection zone; preserve transparent-pane sorting'};
}

// Prepared from a material-only WPI crop by the independent research session.
// Hardware repeat and metric geometry UVs preserve phase across wall cells.
export function prepareUnityFinish(materials,renderer){
 const source=typeof __UNITY_MASONRY__==='undefined'?{...masonry,url:'./assets/facades/unity-masonry.png'}:__UNITY_MASONRY__;
 const loader=new THREE.TextureLoader();
 const ready=new Promise((resolve,reject)=>{
  const map=loader.load(source.url,()=>resolve(map),undefined,reject);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(1/source.metres[0],1/source.metres[1]);
  map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  for(const mat of [materials.wall,materials.unknown]){
   const base=new THREE.Color('#706b64'),mean=source.meanLinear;
   mat.color.setRGB(base.r/mean[0],base.g/mean[1],base.b/mean[2]);mat.map=map;mat.bumpMap=map;mat.bumpScale=.003;
   mat.roughness=.9;mat.metalness=0;mat.needsUpdate=true;
   mat.userData.finish={...source,url:undefined,uv:'wall-local metres; phase shared by split cells and wrapped reveals',bumpScale:.003};
  }
 });
 materials.glass=new THREE.MeshPhysicalMaterial({name:'Unity / blue-gray reflective glazing',color:'#263c4b',roughness:.065,metalness:0,clearcoat:1,clearcoatRoughness:.045,envMapIntensity:4.0});
 materials.frame.color.set('#c6cecf');materials.frame.roughness=.26;materials.frame.metalness=.65;
 materials.screen.color.set('#b2bdc1');materials.screen.roughness=.30;materials.screen.metalness=.65;
 return {ready,source};
}

