// A release owns both files. Never combine an old stable-URL map with new code.
import {TERRAIN_SEGMENTS} from './ground-grid.js';
export const DATA_SCHEMA=3;
export const DATA_PACK=typeof __DATA_PACK__==='undefined'?null:__DATA_PACK__;

export function validateDataPack(world,terrain,expected=DATA_PACK){
  const fail=detail=>{throw new Error('Campus data is incomplete or from another release ('+detail+'). Reload to download the current campus.');};
  if(world?.schemaVersion!==DATA_SCHEMA||terrain?.schemaVersion!==DATA_SCHEMA)fail('version');
  if(!world.packId||world.packId!==terrain.packId||(expected&&world.packId!==expected.id))fail('map/terrain mismatch');
  for(const key of ['buildings','paths','areas','landmarks','groundSurfaces'])if(!Array.isArray(world[key])||!world[key].length)fail(key);
  if(!world.groundSurfaces.some(s=>['concrete','brick','pavers'].includes(s.material)))fail('paving');
  if(world.groundMeshSource?.terrainSegments!==TERRAIN_SEGMENTS)fail('paving grid');
  if(world.groundSurfaces.some(s=>!s.support&&(typeof s.meshTriangles!=='string'||!s.meshTriangles.length||s.meshTriangles.length%4)))fail('terrain-aligned paving');
  for(const s of world.groundSurfaces)if(!Array.isArray(s.ring)||s.ring.length<3||!Array.isArray(s.holes)||[s.ring,...s.holes].some(r=>r.some(p=>p.length!==2||!p.every(Number.isFinite))))fail('pavement geometry');
  for(const s of world.groundSurfaces)if(s.support){
    const p=s.support;
    if(!Array.isArray(p.points)||p.points.length<2||p.points.some(v=>v.length!==2||!v.every(Number.isFinite))||!Number.isFinite(p.width)||p.width<=0)fail('connection geometry');
    if(p.mode==='navd88-profile'&&(!Array.isArray(p.elevations)||p.elevations.length!==p.points.length||!p.elevations.every(Number.isFinite)))fail('connection elevations');
  }
  if(world.terrainProfileCuts){
    const c=world.terrainProfileCuts;
    if(c.terrainSegments!==TERRAIN_SEGMENTS||!Array.isArray(c.removedGridTriangles)||c.removedGridTriangles.some(i=>!Number.isInteger(i)||i<0||i>=TERRAIN_SEGMENTS*TERRAIN_SEGMENTS*2)||typeof c.replacementTriangles!=='string'||c.replacementTriangles.length%4)fail('terrain connection cuts');
  }
  if(!Number.isInteger(terrain.width)||!Number.isInteger(terrain.height)||terrain.width<2||terrain.height<2||terrain.values?.length!==terrain.width*terrain.height||!terrain.values.every(Number.isFinite))fail('elevation');
  if(terrain.bounds?.length!==4||!terrain.bounds.every(Number.isFinite))fail('elevation bounds');
  return {world,terrain};
}

export async function loadDataPack(embedded,fetcher=fetch,pack=DATA_PACK){
  if(embedded)return validateDataPack(embedded.world,embedded.terrain,pack);
  const urls=pack?[pack.world,pack.terrain]:['./data/world.json','./data/terrain.json'];
  // Retry an invalid response through the browser's reload path once. A broken
  // deployment then fails visibly instead of silently substituting bare grass.
  for(let attempt=0;attempt<2;attempt++){
    try{
      const responses=await Promise.all(urls.map(url=>fetcher(url,{cache:attempt?'reload':'default'})));
      if(responses.some(r=>!r.ok))throw new Error('The campus data could not download. Reload to try again.');
      const [world,terrain]=await Promise.all(responses.map(r=>r.json()));
      return validateDataPack(world,terrain,pack);
    }catch(error){if(attempt)throw error;}
  }
}
