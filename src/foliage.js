import * as THREE from 'three';
import {addCanopy,treeSize} from '../vendor/harvard/canopy.js';
import {addCanopy as addUnityCanopy,treeSize as localTreeSize} from './unity-canopy.js';

// Harvard branch/leaf rendering placed from WPI's actual tree inventory.
export function createFoliage(scene,data,height,collision,localTrees=[]){
 const authored=data.buildings.flatMap(b=>b.landscapeTrees||[]),trees=[];
 const profiles=data.treeProfiles||data.trees.map(([x,z])=>({x,z,height:7,radius:2.4}));
 for(const p of profiles)if(!collision.blocked(p.x,p.z,.7)&&!authored.some(a=>Math.hypot(a.x-p.x,a.z-p.z)<4.5))trees.push(p);
 trees.push(...authored);
 const world={trees:trees.map(p=>[p.x,p.z]),treeData:trees.map((p,i)=>({...p,id:p.id??'WPI-'+i,rootContact:p.baseY!==undefined,base:p.baseY??height(p.x,p.z)}))};
 const group=new THREE.Group();group.name='WPI trees';scene.add(group);
 const textures=new Map(),loader=new THREE.TextureLoader(),loads=[];
 const texture=name=>{
  if(!textures.has(name)){const urls=typeof __TREE_TEXTURES__==='undefined'?{}:__TREE_TEXTURES__;let map;loads.push(new Promise((resolve,reject)=>{map=loader.load(urls[name]||'./assets/trees/'+name+'.webp',resolve,undefined,reject);}));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;textures.set(name,map);}return textures.get(name);
 };
 const canopy=addCanopy(THREE,group,world,texture,false);
 const additions=[...new Map(localTrees.map(p=>[p.id,p])).values()];
 const local=additions.length?addUnityCanopy(THREE,group,{trees:additions.map(p=>[p.x,p.z]),treeData:additions.map(p=>({...p,base:p.baseY??height(p.x,p.z)}))},texture,false):null;
 // Fixed physical trunks use the same WPI records/radius estimator as the
 // visible canopy. LOD instance slots move; collision must not follow slots.
 // This is the pinned Harvard trunk proxy algorithm with WPI base heights.
 const trunkGeometry=new THREE.CylinderGeometry(.78,1,1,8,1),trunkMaterial=new THREE.MeshBasicMaterial();
 for(const [i,p]of [...world.treeData,...additions.map(p=>({...p,base:p.baseY??height(p.x,p.z),local:true}))].entries()){
  const tree=(p.local?localTreeSize:treeSize)(p,i),h=Math.max(1.3,Math.min(7.2,tree.height*.43)),trunk=new THREE.Mesh(trunkGeometry,trunkMaterial);
  trunk.position.set(p.x,p.base+h/2,p.z);trunk.scale.set(tree.trunkRadius,h,tree.trunkRadius);trunk.visible=false;trunk.name=p.id+' trunk proxy';
  trunk.userData={playerSolid:true,featureId:p.id,collisionProxy:{kind:'tree-trunk',radius:tree.trunkRadius,height:h,source:'same WPI treeSize/render record; pinned tapered-cylinder proxy'}};group.add(trunk);
 }
 group.userData.inventory={baselineSourceCount:profiles.length,baselineRenderedCount:trees.length,localAdditions:additions.map(p=>p.id),baselineRelocations:0};
 return {count:trees.length+additions.length,group,data:canopy.data,localData:local?.data||[],ready:Promise.all(loads),update(dt,player){const y=player.y??height(player.x,player.z)+1.8,dusk=scene.userData.dusk===true;canopy.update(player.x,y,player.z,dusk,false);local?.update(player.x,y,player.z,dusk,false);}};
}
