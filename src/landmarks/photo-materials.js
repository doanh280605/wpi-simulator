import * as THREE from '../../vendor/three.module.js';
import sources from '../../data/facade-photo-sources.json' with {type:'json'};

// Photograph sampling is confined to a documented material patch. All openings,
// facade dimensions and campus identities continue to come from the WPI model.
const cache=new Map(),loads=[];
export async function preparePhotoMaterials(){await Promise.all(loads);}
export function photographicMasonry(key){
 if(cache.has(key))return cache.get(key);
 const source=sources[key];if(!source)throw Error('Missing WPI facade source '+key);
 const urls=typeof __FACADE_TEXTURES__==='undefined'?{}:__FACADE_TEXTURES__;let map;
 if(typeof document==='undefined')map=new THREE.Texture();
 else loads.push(new Promise((resolve,reject)=>{map=new THREE.TextureLoader().load(urls[key]||'./assets/facades/'+source.file,resolve,undefined,reject);}));
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
 // Prepared field tiles use hardware repeat so derivatives remain continuous
 // across tile boundaries. Existing photographic rectangles retain their path.
 if(source.seamless)map.wrapS=map.wrapT=THREE.RepeatWrapping;
 const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,map,bumpMap:map,bumpScale:source.bumpScale??.014,roughness:.9,metalness:.015});
 material.name='WPI photographic masonry · '+source.building;
 material.userData.source=source;
 const [w,h]=source.imageSize,[x0,y0,x1,y1]=source.rect;
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{wpiPhotoRect:{value:new THREE.Vector4(x0/w,1-y1/h,(x1-x0)/w,(y1-y0)/h)},wpiPhotoMetres:{value:new THREE.Vector2(...source.metres)},wpiPhotoMean:{value:new THREE.Vector3(...source.meanLinear)},wpiPhotoKind:{value:source.kind}});
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float aMasonry;varying float vWpiKind;varying vec2 vWpiMetres;').replace('#include <uv_vertex>','#include <uv_vertex>\nvWpiKind=aMasonry;vWpiMetres=uv;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
   uniform vec4 wpiPhotoRect;uniform vec2 wpiPhotoMetres;uniform vec3 wpiPhotoMean;uniform float wpiPhotoKind;
   varying float vWpiKind;varying vec2 vWpiMetres;
   vec2 wpiPhotoUV(vec2 metric){return ${source.seamless?'metric/wpiPhotoMetres':'wpiPhotoRect.xy+fract(metric/wpiPhotoMetres)*wpiPhotoRect.zw'};}
   float wpiPhotoMask(){return 1.-step(.1,abs(vWpiKind-wpiPhotoKind));}
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
   vec3 photo=texture2D(map,wpiPhotoUV(vWpiMetres)).rgb;
   diffuseColor.rgb*=mix(vec3(1.),clamp(photo/max(wpiPhotoMean,vec3(.015)),vec3(.25),vec3(2.4)),wpiPhotoMask());
   #endif`);
  const bump=THREE.ShaderChunk.bumpmap_pars_fragment.replace(/texture2D\(\s*bumpMap,\s*([^)]*)\)/g,(_m,uv)=>'texture2D( bumpMap, wpiPhotoUV('+uv+') )').replace('return vec2( dBx, dBy );','return vec2( dBx, dBy )*wpiPhotoMask();');
  shader.fragmentShader=shader.fragmentShader.replace('#include <bumpmap_pars_fragment>',bump);
 };
 material.customProgramCacheKey=()=> 'wpi-photo-patch-v2-'+key;cache.set(key,material);return material;
}
