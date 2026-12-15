// Bounded local review harness. Uses production builders and the production
// Harvard collision adapter; only canvas/texture I/O is stubbed in Node.
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
export async function reviewScene({before=false}={}){
 const root=path.resolve(import.meta.dirname,'..');
 const frozen=new Set(['src/unity-site-objects.js','src/unity-world.js','src/unity-landscape.js','src/building-pipeline/contract.js','data/unity/site-object-layout.json','data/unity/review05-contract.json']);
 const plugins=before?[{name:'frozen-revision05',setup(b){b.onLoad({filter:/\.(js|json)$/},async args=>{const relative=path.relative(root,args.path);if(!frozen.has(relative))return;return {contents:await readFile(root+'/research/unity-wall-stop-handoff-2026-12-07/implementation-r06/before/'+relative,'utf8'),loader:relative.endsWith('.json')?'json':'js'};});}}]:[];
 const bundle=await build({stdin:{contents:`export {makeTerrainHeight,makeGroundGeometry,EXTENT} from './src/terrain.js';
 export {authoringPack} from './src/coordinate-frame.js';
 export {prepareUnitySite,makeUnityWalkingHeight} from './src/landmarks/unity-site.js';
 export {makeWalkingHeight} from './src/walking-surfaces.js';
 export {buildSurfaces} from './src/ground-surfaces.js';
 export {createUnityWorld} from './src/unity-world.js';
 export {createUnityPaving} from './src/unity-paving.js';
 export {createCampusSteps} from './src/campus-steps.js';
 export {unityPoint,unityLayout} from './src/landmarks/unity-hall.js';
 export {createCampusCollision,EYE_HEIGHT} from './src/building-pipeline/collision.js';
 export {buildGordonLibrary} from './src/landmarks/gordon-library.js';
 export {createFoliage} from './src/foliage.js';
 export {campusTime} from './src/campus-time.js';
 export {createFootMotion} from './src/building-pipeline/motion.js';
 export * as THREE from 'three';`,resolveDir:root},bundle:true,format:'esm',platform:'node',write:false,plugins,alias:{three:path.join(root,'vendor/three.module.js')}});
 const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
 globalThis.document={createElement(){const canvas={width:512,height:512};canvas.getContext=()=>new Proxy({},{get(o,k){if(k==='createLinearGradient'||k==='createRadialGradient')return()=>({addColorStop(){}});if(k==='measureText')return()=>({width:32});if(k==='getImageData')return(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)});return()=>{};}});return canvas;}};
 m.THREE.TextureLoader.prototype.load=function(url,onLoad){const texture=new m.THREE.Texture();queueMicrotask(()=>onLoad?.(texture));return texture;};
 const projected={world:JSON.parse(await readFile(root+'/data/world.json')),terrain:JSON.parse(await readFile(root+'/data/terrain.json'))};
 const {world:data,terrain,scale}=m.authoringPack(projected),native=m.makeTerrainHeight(terrain,data.buildings),levels=m.prepareUnitySite(data,native),scene=new m.THREE.Scene();
 const unity=m.createUnityWorld(scene,data,native,levels,{capabilities:{getMaxAnisotropy:()=>8}}),surfaces=m.buildSurfaces(scene,data,unity.height);
 const soil=new m.THREE.Mesh(unity.groundGeometry(m.makeGroundGeometry(data,unity.height)),new m.THREE.MeshBasicMaterial());soil.name='Terrain';scene.add(soil);
 m.createUnityPaving(scene,data,unity.height,unity);const steps=m.createCampusSteps(scene,data,unity.height);scene.updateMatrixWorld(true);
 const collision=m.createCampusCollision(m.THREE,scene,{meta:{bounds:m.EXTENT}},()=>-Infinity,{roots:[unity.group,unity.site.group,soil,surfaces.group,scene.getObjectByName('Mapped outdoor steps')]});
 const base=m.makeWalkingHeight(data,unity.height),height=unity.walking(m.makeUnityWalkingHeight(data,unity.height,(x,z,y)=>steps.height(x,z,base(x,z,y))));
 return {...m,data,scale,native,levels,scene,unity,surfaces,soil,steps,collision,height};
}
