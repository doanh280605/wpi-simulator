import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {validateDataPack,loadDataPack} from '../src/data-pack.js';
import {authoringPack} from '../src/coordinate-frame.js';
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,16);
const pack=JSON.parse(await readFile('dist/release.json','utf8'));
const worldBytes=await readFile('dist/'+pack.world),terrainBytes=await readFile('dist/'+pack.terrain);
assert(pack.world.includes(hash(worldBytes)));assert(pack.terrain.includes(hash(terrainBytes)));
const world=JSON.parse(worldBytes),terrain=JSON.parse(terrainBytes);validateDataPack(world,terrain,pack);
for(const key of ['groundSurfaces','schemaVersion','packId']){const invalid=structuredClone(world);delete invalid[key];assert.throws(()=>validateDataPack(invalid,terrain,pack));}
assert.throws(()=>validateDataPack(world,{...terrain,packId:'old'},pack));
const requests=[];const cached={...world};delete cached.groundSurfaces;
await loadDataPack(null,async(url,options)=>{requests.push({url,...options});return {ok:true,json:async()=>url===pack.world?(options.cache==='reload'?world:cached):terrain};},pack);
assert.equal(requests.length,4);assert(requests.slice(2).every(r=>r.cache==='reload'));
await assert.rejects(()=>loadDataPack(null,async()=>({ok:false}),pack));
const script=await readFile('dist/'+pack.script);assert(pack.script.includes(hash(script)));assert(script.includes(Buffer.from(pack.world)));assert(!script.includes(Buffer.from('fetch("./data/world.json")')));
const html=await readFile('Boynton-Hill.html','utf8');assert(html.includes('window.__CAMPUS_DATA__='));assert(html.includes(JSON.stringify(pack.id)));assert(!html.includes('src="./assets/campus-'));
const sub=authoringPack({world,terrain}),[sx,sz]=world.coordinateSystem.authoringScale;
for(let i=0;i<world.buildings.length;i++)for(let j=0;j<world.buildings[i].points.length;j++){
 const p=world.buildings[i].points[j],q=sub.world.buildings[i].points[j];assert(Math.hypot(p[0]-q[0]*sx,p[1]-q[1]*sz)<1e-8);
}
assert(world.lamps.length>30&&world.lamps.every(l=>l.placement==='authored estimate'&&l.clearanceMetres>=.65));
const files=await readdir('dist',{recursive:true});assert(files.every(f=>!/(research|labs|tools|\.env|\.jp2|\.jpg|\.xml)/.test(f)));
assert(!files.includes('data/world.json')&&!files.includes('data/terrain.json'));
console.log('PASS: exact hashed release/data contract, rejected invalid packs, reload recovery, standalone embedding, complete coordinate roundtrip, lamp clearance and deployment exclusions. Pack '+pack.id);
