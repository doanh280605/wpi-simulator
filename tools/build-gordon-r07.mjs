// Isolated local full-campus export. Never rewrites root dist, data, Unity's
// frozen previews, hosting metadata or release files.
import {build} from 'esbuild';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {DATA_SCHEMA,validateDataPack} from '../src/data-pack.js';
const root=path.resolve(import.meta.dirname,'..');process.chdir(root);
const release=process.argv.includes('--release'),playable=process.argv.includes('--playable');
const out=process.env.GORDON_BUILD_OUT??(playable?'labs/gordon-playable':'labs/gordon-feedback-2026-12-14');await mkdir(out,{recursive:true});
const hash=s=>createHash('sha256').update(s).digest('hex'),inline=s=>s.replace(/<\/script/gi,'<\\/script');
const data={world:JSON.parse(await readFile('data/world.json')),terrain:JSON.parse(await readFile('data/terrain.json'))};
for(const d of Object.values(data)){d.schemaVersion=DATA_SCHEMA;delete d.packId;}
const id=hash(JSON.stringify(data)).slice(0,16);for(const d of Object.values(data))d.packId=id;
validateDataPack(data.world,data.terrain,{id});
const treeTextures={};for(const n of ['canopy-bark','canopy-boughs','canopy-distance'])treeTextures[n]='data:image/webp;base64,'+(await readFile('assets/trees/'+n+'.webp')).toString('base64');
const facadeTextures={};for(const [k,s]of Object.entries(JSON.parse(await readFile('data/facade-photo-sources.json'))))facadeTextures[k]='data:image/'+(s.file.endsWith('.png')?'png':'jpeg')+';base64,'+(await readFile('assets/facades/'+s.file)).toString('base64');
const masonry={...JSON.parse(await readFile('data/unity/masonry.json')),url:'data:image/png;base64,'+(await readFile('assets/facades/unity-masonry.png')).toString('base64')};
const css=await readFile('src/style.css','utf8'),peer=(await readFile('vendor/peerjs.min.js','utf8')).replace(/\/\/# sourceMappingURL=.*$/gm,''),qa=await readFile('tools/gordon-r07-review.js','utf8');
const baseHTML=(await readFile('index.html','utf8')).replace(/<script type="importmap">[\s\S]*?<\/script>/,'').replace(/<link rel="icon"[^>]+>/,'').replace(/<link rel="stylesheet" href="[^"]+">/,()=>`<style>${css}</style>`).replace('<script src="./vendor/peerjs.min.js" defer></script>',()=>`<script>${inline(peer)}</script>`);
const identities=[];
for(const before of (release||playable?[false]:[true,false])){
 const plugins=before?[{name:'gordon-before-only',setup(b){b.onLoad({filter:/src\/landmarks\/gordon-library\.js$/},async()=>({contents:await readFile('research/buildings/building-87658319/implementation-r07/gordon-library-before.js','utf8'),loader:'js'}));}}]:[];
 const result=await build({entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2022',minify:true,write:false,metafile:true,plugins,
  define:{__DATA_PACK__:JSON.stringify({id,schema:DATA_SCHEMA}),__TREE_TEXTURES__:JSON.stringify(treeTextures),__FACADE_TEXTURES__:JSON.stringify(facadeTextures),__UNITY_MASONRY__:JSON.stringify(masonry)},alias:{three:path.join(root,'vendor/three.module.js')}});
 const script=result.outputFiles[0].text,label=before?'before':'after';
 let html=baseHTML.replace('<title>WPI Simulator</title>','<title>Gordon Library · local preview</title>').replace('<script type="module" src="./src/main.js"></script>',()=>`<script>window.__CAMPUS_DATA__=${inline(JSON.stringify(data))};window.__GORDON_VARIANT__='${label}';window.__GORDON_ERRORS__=[];addEventListener('error',e=>__GORDON_ERRORS__.push(e.message));addEventListener('unhandledrejection',e=>__GORDON_ERRORS__.push(String(e.reason)));</script><script>${inline(script)}</script><script>${inline(qa)}</script>`);
 if(playable){
  html=html.replace('<script>'+inline(qa)+'</script>','');
  const start="window.__CAMPUS_START__='gordon';window.__CAMPUS_TEST_TIME__=new URLSearchParams(location.search).get('light')==='night'?'2026-10-16T01:30:00Z':'2026-10-15T16:00:00Z';";
  html=html.replace('window.__CAMPUS_DATA__=',start+'window.__CAMPUS_DATA__=');
 }
 const file=before?'baseline.html':'WPI-Simulator-Gordon.html';await writeFile(out+'/'+file,html);
 if(!before&&!playable)await writeFile(out+'/index.html',html);
 const sources={};for(const name of Object.keys(result.metafile.inputs).filter(n=>!n.startsWith('<')))sources[name]=hash(await readFile(name));
 for(const name of ['index.html','src/style.css','data/world.json','data/terrain.json','data/facade-photo-sources.json','vendor/peerjs.min.js','tools/gordon-r07-review.js',...Object.keys(treeTextures).map(n=>'assets/trees/'+n+'.webp'),...Object.values(JSON.parse(await readFile('data/facade-photo-sources.json'))).map(s=>'assets/facades/'+s.file),'assets/facades/unity-masonry.png'])sources[name]=hash(await readFile(name));
 identities.push({variant:label,file,htmlSHA256:hash(html),bundleSHA256:hash(script),bytes:Buffer.byteLength(html),packId:id,sources});
}
await writeFile(out+'/identity.json',JSON.stringify({scope:playable?'Gordon playable preview':release?'Gordon feedback release':'Local Gordon south continuation',revision:playable?9:release?Number(process.env.GORDON_RELEASE_REVISION??8):7,variants:identities},null,2)+'\n');
console.log(JSON.stringify(identities.map(({variant,file,htmlSHA256,bundleSHA256,bytes})=>({variant,file,htmlSHA256,bundleSHA256,bytes}))));
