import {quad} from '../landmarks/realism-kit.js';

// Emit retaining faces down to the same finished soil that supports the site.
export function backSiteEdge(ctx,a,b,soil,material,color,kind=0){
  const bottom=([x,y,z])=>[x,Math.min(y-.15,soil(x,z)-.10),z];
  const count=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.55);
  const at=i=>a.map((v,j)=>v+(b[j]-v)*i/count);
  for(let i=0;i<count;i++){
    const l=at(i),r=at(i+1);
    quad(ctx,[bottom(l),bottom(r),r,l],material,color,kind);
  }
}
