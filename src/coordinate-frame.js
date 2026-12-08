// Public data is projected metres. Existing model authors work in one retained
// subframe; the complete scene AND camera carry its matrix, never just the map.
export function authoringPack(projected){
  const {world,terrain}=structuredClone(projected),[sx,sz]=world.coordinateSystem?.authoringScale||[1,1];
  const ring=r=>r.map(p=>[p[0]/sx,p[1]/sz]);
  for(const b of [...world.buildings,...world.landmarks]){
    for(const key of ['points','originalPoints'])if(b[key])b[key]=ring(b[key]);
    if('x'in b){b.x/=sx;b.z/=sz;}
    if('width'in b)b.width/=sx;if('depth'in b)b.depth/=sz;
    if(b.roofMesh)for(let i=0;i<b.roofMesh.length;i+=3){b.roofMesh[i]/=sx;b.roofMesh[i+2]/=sz;}
    if(b.roofBoundary)b.roofBoundary=b.roofBoundary.map(p=>[p[0]/sx,p[1]/sz,p[2]]);
    if(b.collisionVolumes)for(const v of b.collisionVolumes)v.points=ring(v.points);
  }
  for(const p of [...world.paths,...world.areas]){p.points=ring(p.points);if(p.holes)p.holes=p.holes.map(ring);}
  world.trees=ring(world.trees);
  for(const p of world.treeProfiles||[]){p.x/=sx;p.z/=sz;}
  for(const s of world.groundSurfaces){s.ring=ring(s.ring);s.holes=s.holes.map(ring);if(s.meshTriangles)s.meshScale=[sx,sz];if(s.support?.points)s.support.points=ring(s.support.points);}
  if(world.terrainProfileCuts)world.terrainProfileCuts.meshScale=[sx,sz];
  for(const s of world.groundMarkings||[])s.points=ring(s.points);
  for(const p of world.lamps||[]){p.x/=sx;p.z/=sz;p.aim=ring([p.aim])[0];}
  terrain.bounds=terrain.bounds.map((v,i)=>v/(i%2?sz:sx));
  return {world,terrain,scale:[sx,sz]};
}
