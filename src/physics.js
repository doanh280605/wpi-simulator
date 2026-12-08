export function inside(x,z,p) {
  let yes=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const a=p[i],b=p[j];
    if((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) yes=!yes;
  }
  return yes;
}
export function segmentDistance(x,z,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
  const t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)):0;
  return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
export function createCollision(buildings,bounds,barriers=[]) {
  buildings=buildings.flatMap(b=>b.collisionVolumes?b.collisionVolumes.map(v=>({...b,...v})):b);
  const cells=new Map(),size=24;
  for(const b of buildings) {
    const xs=b.points.map(p=>p[0]),zs=b.points.map(p=>p[1]);
    b.box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
    for(let x=Math.floor((b.box[0]-1)/size);x<=Math.floor((b.box[2]+1)/size);x++)
      for(let z=Math.floor((b.box[1]-1)/size);z<=Math.floor((b.box[3]+1)/size);z++) {
        const k=x+','+z;if(!cells.has(k)) cells.set(k,[]);cells.get(k).push(b);
      }
  }
  function blocked(x,z,r=.46,y=null) {
    if(x<bounds[0]+2||x>bounds[2]-2||z<bounds[1]+2||z>bounds[3]-2) return true;
    if(y!==null)for(const edge of barriers)if(y>=edge.bottom-.25&&y<edge.top&&segmentDistance(x,z,edge.a,edge.b)<r+.04)return true;
    const bs=cells.get(Math.floor(x/size)+','+Math.floor(z/size))||[];
    for(const b of bs) {
      if(y!==null && (y>b.ground+(b.maxHeight??((b.roofTop||b.height)+1)) || y<b.ground+(b.minHeight||0)-.1)) continue;
      const p=b.points;
      if(inside(x,z,p))return true;
      if(r>0)for(let i=0;i<p.length;i++)if(segmentDistance(x,z,p[i],p[(i+1)%p.length])<r)return true;
    }
    return false;
  }
  function move(p,dx,dz) {
    // A grade transition can place feet inside a low wall. Recover to the
    // nearest clear edge so an overlap cannot trap a player indefinitely.
    if(blocked(p.x,p.z,.44,p.y??null)){
      let best=null;
      for(let r=.12;r<=1.56&&!best;r+=.12)for(let a=0;a<Math.PI*2;a+=Math.PI/12){const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;if(!blocked(x,z,.47,p.y??null)){best={x,z};break;}}
      if(best){p.x=best.x;p.z=best.z;}
    }
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.32));
    for(let i=0;i<steps;i++) {
      if(!blocked(p.x+dx/steps,p.z,.46,p.y??null))p.x+=dx/steps;
      if(!blocked(p.x,p.z+dz/steps,.46,p.y??null))p.z+=dz/steps;
    }
  }
  function safeSpot(x,z,y=null) {
    if(!blocked(x,z,.9,y))return {x,z};
    for(let r=2;r<80;r+=2)for(let a=0;a<6.28;a+=.35){const nx=x+Math.cos(a)*r,nz=z+Math.sin(a)*r;if(!blocked(nx,nz,.9,y))return{x:nx,z:nz};}
    return {x:-122,z:44};
  }
  function cameraFraction(start,end,radius=.22){
    const distance=Math.hypot(end.x-start.x,end.y-start.y,end.z-start.z);
    const steps=Math.max(1,Math.ceil(distance/.12));
    for(let i=1;i<=steps;i++){
      const t=i/steps;
      if(blocked(start.x+(end.x-start.x)*t,start.z+(end.z-start.z)*t,radius,start.y+(end.y-start.y)*t))return Math.max(0,(i-2)/steps);
    }
    return 1;
  }
  return {blocked,move,safeSpot,cameraFraction};
}
