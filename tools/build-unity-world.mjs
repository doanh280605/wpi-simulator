// Local full-campus build. Does not rewrite source data or existing exports.
import {build} from 'esbuild';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {DATA_SCHEMA,validateDataPack} from '../src/data-pack.js';
const root=path.resolve(import.meta.dirname,'..');process.chdir(root);
const revision=6;
const out=process.argv.includes('--vegetation')?'labs/unity-vegetation-r06':'labs/unity-world-r0'+revision;await mkdir(out,{recursive:true});
const hash=s=>createHash('sha256').update(s).digest('hex'),inline=s=>s.replace(/<\/script/gi,'<\\/script');
const data={world:JSON.parse(await readFile('data/world.json')),terrain:JSON.parse(await readFile('data/terrain.json'))};
for(const d of Object.values(data)){d.schemaVersion=DATA_SCHEMA;delete d.packId;}
const id=hash(JSON.stringify(data)).slice(0,16);for(const d of Object.values(data))d.packId=id;
validateDataPack(data.world,data.terrain,{id});
const treeTextures={};for(const n of ['canopy-bark','canopy-boughs','canopy-distance'])treeTextures[n]='data:image/webp;base64,'+(await readFile('assets/trees/'+n+'.webp')).toString('base64');
const facadeTextures={};for(const [k,s]of Object.entries(JSON.parse(await readFile('data/facade-photo-sources.json'))))facadeTextures[k]='data:image/'+(s.file.endsWith('.png')?'png':'jpeg')+';base64,'+(await readFile('assets/facades/'+s.file)).toString('base64');
const masonry={...JSON.parse(await readFile('data/unity/masonry.json')),url:'data:image/png;base64,'+(await readFile('assets/facades/unity-masonry.png')).toString('base64')};
const result=await build({entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2022',minify:true,write:false,define:{__DATA_PACK__:JSON.stringify({id,schema:DATA_SCHEMA}),__TREE_TEXTURES__:JSON.stringify(treeTextures),__FACADE_TEXTURES__:JSON.stringify(facadeTextures),__UNITY_MASONRY__:JSON.stringify(masonry)},alias:{three:path.join(root,'vendor/three.module.js')}});
const script=result.outputFiles[0].text,css=await readFile('src/style.css','utf8'),peer=(await readFile('vendor/peerjs.min.js','utf8')).replace(/\/\/# sourceMappingURL=.*$/gm,'');
let html=(await readFile('index.html','utf8')).replace(/<script type="importmap">[\s\S]*?<\/script>/,'').replace(/<link rel="icon"[^>]+>/,'').replace(/<link rel="stylesheet" href="[^"]+">/,()=>`<style>${css}</style>`).replace('<script src="./vendor/peerjs.min.js" defer></script>',()=>`<script>${inline(peer)}</script>`).replace('<script type="module" src="./src/main.js"></script>',()=>`<script>window.__CAMPUS_START__='unity';window.__CAMPUS_DATA__=${inline(JSON.stringify(data))};</script><script>${inline(script)}</script>`);
await writeFile(out+'/WPI-Simulator-Unity.html',html);await writeFile(out+'/world-bundle.js',script);
const daylight=html.replace('<title>WPI Simulator</title>','<title>WPI Simulator · Unity daylight test</title>').replace("window.__CAMPUS_START__='unity';","window.__CAMPUS_START__='unity';window.__CAMPUS_TEST_TIME__='2026-10-15T16:00:00Z';");
await writeFile(out+'/WPI-Simulator-Unity-Daylight.html',daylight);
const qa=await readFile('tools/unity-review05-qa.js','utf8'),prelude='<script>window.__WORLD_ERRORS__=[];addEventListener("error",e=>window.__WORLD_ERRORS__.push(e.message));addEventListener("unhandledrejection",e=>window.__WORLD_ERRORS__.push(String(e.reason)));for(const key of ["error","warn"]){const fn=console[key];console[key]=(...a)=>{window.__WORLD_ERRORS__.push(key+": "+a.join(" "));fn.apply(console,a);};}</script>';
await writeFile(out+'/qa.html',html.replace('<head>','<head>'+prelude)+`<script>${inline(qa)}</script>`);
const sources=['src/main.js','src/world.js','src/building-pipeline/collision.js','src/building-pipeline/motion.js','src/building-pipeline/compiler.js','src/landmarks/unity-hall.js','src/landmarks/unity-layout.json','src/unity-site-objects.js','src/unity-landscape.js','src/unity-canopy.js','src/vegetation.js','src/foliage.js','src/unity-world.js','src/building-pipeline/site-bounds.js','data/unity/site-object-layout.json','data/unity/planting-layout.json','data/unity/review0'+revision+'-contract.json'];
const sourceSHA256={};for(const file of sources)sourceSHA256[file]=hash(await readFile(file));
const identity={label:'Local full campus / Unity revision0'+revision+' / jumping',packId:id,bundleSHA256:hash(script),htmlSHA256:hash(html),daylightHTMLSHA256:hash(daylight),bytes:Buffer.byteLength(html),sourceSHA256,scope:'Local validation only; no release authorization; estimated levels and hidden-face limits retained'};
await writeFile(out+'/identity.json',JSON.stringify(identity,null,2)+'\n');console.log(JSON.stringify(identity));
