import {inside,segmentDistance} from './physics.js';

export function surfaceHeight(s,x,z,terrain){
  if(!s.support)return terrain(x,z);
  const points=s.support.points;let nearest=Infinity,y=terrain(x,z);
  const measured=s.support.mode==='navd88-profile';
  if(measured&&(!Number.isFinite(terrain.datum)||s.support.elevations?.length!==points.length))throw new Error('Campus connection elevation data is incomplete. Reload the current campus.');
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    const d=segmentDistance(x,z,a,b);
    if(d<nearest){
      nearest=d;
      y=(measured?s.support.elevations[i-1]*(1-t)+s.support.elevations[i]*t-terrain.datum:terrain(...a)*(1-t)+terrain(...b)*t)+(s.support.offset||0);
    }
  }
  return (s.material==='grass'||s.material==='mulch')&&terrain.cutWeight?.(x,z)>0?Math.min(y,terrain(x,z)):y;
}

export function makeWalkingHeight(data,terrain){
  const raised=data.groundSurfaces.filter(s=>s.support);
  return (x,z,previousY=null)=>{
    const base=terrain(x,z);let y=base+.045;
    for(const s of raised)if(inside(x,z,s.ring)&&!s.holes.some(r=>inside(x,z,r))){
      const deck=surfaceHeight(s,x,z,terrain)+.045;
      // Enter the deck at its landing. A walker underneath keeps the lower
      // road rather than teleporting onto a crossing at a different level.
      if(previousY===null||Math.abs(previousY-deck)<.55)y=s.support.kind==='ramp'?deck:Math.max(y,deck);
    }
    return y;
  };
}
