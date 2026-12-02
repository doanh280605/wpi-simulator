import {build} from 'esbuild';
import {readFile,writeFile,mkdir,cp,readdir,rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
process.chdir(root);
await rm('dist',{recursive:true,force:true});
await mkdir('dist/assets',{recursive:true});
const result=await build({entryPoints:['src/main.js'],bundle:true,format:'iife',target:['es2022'],minify:true,write:false,alias:{three:path.join(root,'vendor/three.module.js')},legalComments:'inline'});
const script=result.outputFiles[0].text;
const css=await readFile('src/style.css','utf8');
const peer=(await readFile('vendor/peerjs.min.js','utf8')).replace(/\/\/# sourceMappingURL=.*$/gm,'');
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,10);
const jsName=`assets/campus-${hash(script)}.js`,cssName=`assets/campus-${hash(css)}.css`,peerName=`assets/friends-${hash(peer)}.js`;
await writeFile('dist/'+jsName,script);await writeFile('dist/'+cssName,css);await writeFile('dist/'+peerName,peer);
let html=await readFile('index.html','utf8');
html=html.replace(/<script type="importmap">[\s\S]*?<\/script>/,'').replace('./src/style.css','./'+cssName).replace('./vendor/peerjs.min.js','./'+peerName).replace('<script type="module" src="./src/main.js"></script>',`<script src="./${jsName}" defer></script>`);
await writeFile('dist/index.html',html);
await mkdir('dist/data',{recursive:true});
for(const f of ['world.json','terrain.json']){const d=await readFile('data/'+f);await writeFile('dist/data/'+f,d);await writeFile('dist/data/'+f+'.gz',gzipSync(d,{level:9}));}
await cp('assets/favicon.svg','dist/assets/favicon.svg');
await mkdir('dist/licenses',{recursive:true});
for(const f of ['THREE-LICENSE.txt','PEERJS-LICENSE.txt'])await cp('vendor/'+f,'dist/licenses/'+f);
await writeFile('dist/_headers','/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/data/*\n  Cache-Control: public, max-age=86400\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
const manifest=JSON.parse(await readFile('.openai/hosting.json','utf8'));if(!manifest.project_id||manifest.static?.directory!=='dist')throw new Error('Hosting manifest is incomplete');
const files=await readdir('dist',{recursive:true});
if(files.some(f=>f.includes('labs')||f.includes('tools')||f.includes('.env')||f.endsWith('.map')||f.endsWith('.tgz')))throw new Error('Local tooling leaked into the export');
// Standalone is the same source bundle with offline map data. It works by double-click.
const data={world:JSON.parse(await readFile('data/world.json','utf8')),terrain:JSON.parse(await readFile('data/terrain.json','utf8'))};
let standalone=html.replace(/<link rel="stylesheet" href="[^"]+">/,`<style>${css}</style>`).replace(/<link rel="icon"[^>]+>/,'');
const inline=s=>s.replace(/<\/script/gi,'<\\/script');
standalone=standalone.replace(new RegExp(`<script src="\\./${peerName.replaceAll('.','\\.')}" defer><\\/script>`),()=>`<script>${inline(peer)}</script>`).replace(new RegExp(`<script src="\\./${jsName.replaceAll('.','\\.')}" defer><\\/script>`),()=>`<script>window.__CAMPUS_DATA__=${inline(JSON.stringify(data))};</script><script>${inline(script)}</script>`);
await writeFile('Boynton-Hill.html',standalone);
console.log(JSON.stringify({files:files.length,bundleBytes:script.length,compressedBundleBytes:gzipSync(script).length,standaloneBytes:standalone.length,landmarks:data.world.landmarks.length}));
