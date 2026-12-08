import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const context=new Proxy({measureText:()=>({width:80})},{get:(o,p)=>p in o?o[p]:()=>{}});
globalThis.document={createElement:()=>({width:512,height:84,getContext:()=>context})};
const result=await build({stdin:{contents:"export {student} from './src/harvard-student.js';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,alias:{three:process.cwd()+'/vendor/three.module.js'}});
const {student}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const a=student('#923d3b','#c2916e'),b=student('#46594d','#71472f');
assert.notEqual(a.bones.ThighL,b.bones.ThighL);
const material=(model,name)=>{let m;model.root.traverse(o=>{if(o.material?.name===name)m=o.material;});return m;};
assert.notEqual(material(a,'Skin'),material(b,'Skin'));assert.equal(material(b,'Skin').color.getHexString(),'71472f');
for(let i=0;i<90;i++)a.update(1/60,1.65/60,false,false,()=>0);
assert(a.root.userData.motion.weights.walk>.99);
const phase=a.root.userData.motion.phase;for(let i=0;i<90;i++)a.update(1/60,0,false,false,()=>0);
assert.equal(a.root.userData.motion.phase,phase);assert(a.root.userData.motion.weights.idle>.99);
for(let i=0;i<1200;i++){
 a.update(1/60,3/60,true,false,()=>0);
 for(const c of a.root.userData.motion.contacts){assert(c.leg.error<1e-6,'Bicycle leg must reach pedal without stretching');assert(c.arm.error<1e-6,'Bicycle arm must reach grip without stretching');}
 a.root.updateMatrixWorld(true);a.root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
}
assert(a.root.userData.motion.weights.bicycle>.999);
for(let i=0;i<90;i++)a.update(1/60,0,false,false,()=>0);assert(a.root.userData.motion.rideBlend<.001);
a.update(1/60,0,false,true,()=>0);assert.equal(a.root.userData.motion.weights.wave,1);
const canopy=await readFile('vendor/harvard/canopy.js','utf8');assert(!canopy.includes('if(base<0)t.tint'),'WPI valleys must not trigger Cambridge purple trees');
const main=await readFile('src/main.js','utf8');assert(main.includes('createMouseLook'));assert(!(await readFile('index.html','utf8')).includes('title-landscape'));
a.dispose();b.dispose();console.log('PASS Harvard visual adapters: independent outfits/skin, distance gait, finite poses, 1200 bicycle contact frames, transitions, waves, WPI cursor look and original layout.');
