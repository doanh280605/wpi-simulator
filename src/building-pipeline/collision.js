// Adapted from pinned Harvard 81f8db01f4eb1f39ddeecdf0e5ee0c2ffb70c6d1/src/collision.js.
// SAT, sweeps, sliding, overlaps and ray-cell traversal are retained.
// WPI adapter: explicit roots/roles, inverse scene frame, no Cambridge tree inventory.
// A 1.94 m high player sweeps against the actual rendered triangles. On foot
// the shoulders have 3.5 cm of give when brushing a jamb or a bench corner.
export const EYE_HEIGHT=1.76;
export const PLAYER_RADIUS=.32;
const walkingRadius=PLAYER_RADIUS-.035,halfHeight=.97,eyeOffset=EYE_HEIGHT-halfHeight;
const minWalkingNormalY=Math.cos(65*Math.PI/180);
const cellSize=8,skin=.002,epsilon=1e-8;
const key=(x,z)=>(x+4096)*8192+z+4096;

export function createCampusCollision(T,scene,world,ground=()=>-Infinity,options={}){
  const cells=new Map(),sources=[],identity=new T.Matrix4();
  const matrix=new T.Matrix4(),instance=new T.Matrix4();
  const roots=options.roots??scene.children,triA=new T.Vector3(),triB=new T.Vector3(),triC=new T.Vector3();
  let triangleCount=0;
  function register(geometry,transform,webAnchor=true,owner=null){
    const position=geometry?.getAttribute('position');
    if(!position)return;
    const adapted=options.frameInverse?new T.Matrix4().multiplyMatrices(options.frameInverse,transform):transform;
    const points=adapted.equals(identity)?position:position.clone().applyMatrix4(adapted);
    const index=geometry.index,first=triangleCount,source=sources.length;
    const start=geometry.drawRange?.start??0;
    const end=Math.min(index?.count??points.count,start+(geometry.drawRange?.count??Infinity));
    const record={points,index,start,first,webAnchor,owner};sources.push(record);
    for(let n=start;n+2<end;n+=3){
      const id=triangleCount++;
      triA.fromBufferAttribute(points,index?index.getX(n):n);
      triB.fromBufferAttribute(points,index?index.getX(n+1):n+1);
      triC.fromBufferAttribute(points,index?index.getX(n+2):n+2);
      const x0=Math.floor(Math.min(triA.x,triB.x,triC.x)/cellSize),x1=Math.floor(Math.max(triA.x,triB.x,triC.x)/cellSize);
      const z0=Math.floor(Math.min(triA.z,triB.z,triC.z)/cellSize),z1=Math.floor(Math.max(triA.z,triB.z,triC.z)/cellSize);
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
        const k=key(x,z);let ids=cells.get(k);
        if(!ids){ids=[];cells.set(k,ids)}
        ids.push(id);
      }
    }
    record.end=triangleCount;record.source=source;
  }
  const registeredSolids=new Set();
  function registerMesh(obj,webAnchor){
    const owner={mesh:obj.name,feature:obj.userData.featureId??obj.geometry?.userData.feature,features:obj.geometry?.userData.features,proxy:obj.userData.collisionProxy??null};
    if(obj.userData.playerSolid)registeredSolids.add(obj);
    if(!obj.isInstancedMesh){register(obj.userData.collisionGeometry??obj.geometry,obj.matrixWorld,webAnchor,owner);return}
    for(let i=0;i<obj.count;i++){
      obj.getMatrixAt(i,instance);matrix.multiplyMatrices(obj.matrixWorld,instance);
      register(obj.geometry,matrix,webAnchor,{...owner,instance:i});
    }
  }
  for(const root of roots){
    root.updateMatrixWorld(true);
    root.traverseVisible(obj=>{
      if(obj.isMesh&&!obj.userData.noPlayerCollision)registerMesh(obj,true);
    });
  }
  // A gate, low wall or ramp may have a simpler invisible physical mesh.
  scene.traverse(obj=>{
    if(!obj.isMesh||!obj.userData.playerSolid||obj.userData.noPlayerCollision||registeredSolids.has(obj))return;
    obj.updateWorldMatrix(true,false);registerMesh(obj,false);
  });
  const owners=new Uint32Array(triangleCount),seen=new Uint32Array(triangleCount);
  for(const record of sources)owners.fill(record.source,record.first,record.end);
  for(const [k,ids] of cells)cells.set(k,Uint32Array.from(ids));
  let stamp=0;
  function read(id){
    const {points,index,start,first}=sources[owners[id]],n=start+(id-first)*3;
    triA.fromBufferAttribute(points,index?index.getX(n):n);
    triB.fromBufferAttribute(points,index?index.getX(n+1):n+1);
    triC.fromBufferAttribute(points,index?index.getX(n+2):n+2);
  }
  function beginVisit(){if(++stamp===0xffffffff){seen.fill(0);stamp=1}}
  function visit(minX,maxX,minZ,maxZ,action){
    beginVisit();
    for(let x=Math.floor(minX/cellSize);x<=Math.floor(maxX/cellSize);x++)for(let z=Math.floor(minZ/cellSize);z<=Math.floor(maxZ/cellSize);z++){
      const ids=cells.get(key(x,z));if(!ids)continue;
      for(const id of ids){if(seen[id]===stamp)continue;seen[id]=stamp;read(id);if(action()===false)return}
    }
  }

  // Continuous separating-axis test for a translating box against a two-sided
  // triangle. The face normal and the nine edge/box cross axes also catch
  // corner impacts that a ray from the centre would miss.
  const center=new T.Vector3(),movement=new T.Vector3(),normal=new T.Vector3();
  let entry,exit,nx,ny,nz,overlap,ox,oy,oz,stationary,radius;
  function axis(x,y,z){
    const len2=x*x+y*y+z*z;if(len2<1e-15)return true;
    const p=(triA.x-center.x)*x+(triA.y-center.y)*y+(triA.z-center.z)*z;
    const q=(triB.x-center.x)*x+(triB.y-center.y)*y+(triB.z-center.z)*z;
    const r=(triC.x-center.x)*x+(triC.y-center.y)*y+(triC.z-center.z)*z;
    const h=radius*(Math.abs(x)+Math.abs(z))+halfHeight*Math.abs(y);
    const lo=Math.min(p,q,r)-h,hi=Math.max(p,q,r)+h;
    const v=movement.x*x+movement.y*y+movement.z*z;
    if(Math.abs(v)<epsilon){
      if(lo>=-epsilon||hi<=epsilon)return false;
    }else{
      const near=v>0?lo/v:hi/v,far=v>0?hi/v:lo/v;
      if(near>entry){entry=near;const k=v>0?-1:1;nx=x*k;ny=y*k;nz=z*k}
      exit=Math.min(exit,far);
      if(entry>exit+epsilon||exit< -epsilon||entry>1+epsilon)return false;
    }
    // Handle initial overlaps (for example a surveyed spawn next to trim)
    // by permitting escape and blocking only deeper motion.
    if(lo<=0&&hi>=0){
      const k=hi< -lo?1:-1,depth=Math.min(hi,-lo)/Math.sqrt(len2);
      if(depth<overlap){overlap=depth;ox=x*k;oy=y*k;oz=z*k}
    }
    return true;
  }
  function edgeAxes(x,y,z){return axis(0,z,-y)&&axis(-z,0,x)&&axis(y,-x,0)}
  function intersects(){
    entry=-Infinity;exit=1;overlap=Infinity;
    if(!axis(1,0,0)||!axis(0,1,0)||!axis(0,0,1))return false;
    const ax=triB.x-triA.x,ay=triB.y-triA.y,az=triB.z-triA.z;
    const bx=triC.x-triB.x,by=triC.y-triB.y,bz=triC.z-triB.z;
    const fx=ay*bz-az*by,fy=az*bx-ax*bz,fz=ax*by-ay*bx;
    if(fx*fx+fy*fy+fz*fz<1e-12||!axis(fx,fy,fz)||!edgeAxes(ax,ay,az)||!edgeAxes(bx,by,bz)||!edgeAxes(-ax-bx,-ay-by,-az-bz))return false;
    if(stationary)return overlap>skin;
    if(entry< -epsilon){nx=ox;ny=oy;nz=oz;entry=0}
    return exit>=0&&entry<=1&&movement.x*nx+movement.y*ny+movement.z*nz< -epsilon;
  }
  const remaining=new T.Vector3();
  const hits={grounded:false,ceiling:false,wall:false};
  const [west,north,east,south]=world.meta.bounds;
  function move(pos,delta,velocity,bodyRadius=PLAYER_RADIUS,followSlope=false,stopAtContact=false){
    radius=bodyRadius;remaining.copy(delta);hits.grounded=hits.ceiling=hits.wall=false;
    const supportY=bodyRadius===walkingRadius?minWalkingNormalY:.57;
    for(let pass=0;pass<5&&remaining.lengthSq()>1e-13;pass++){
      center.copy(pos);center.y-=eyeOffset;movement.copy(remaining);stationary=false;
      let best=Infinity;
      visit(Math.min(pos.x,pos.x+remaining.x)-radius,Math.max(pos.x,pos.x+remaining.x)+radius,
        Math.min(pos.z,pos.z+remaining.z)-radius,Math.max(pos.z,pos.z+remaining.z)+radius,()=>{
          if(intersects()&&entry<best){best=entry;normal.set(nx,ny,nz).normalize()}
        });
      if(!Number.isFinite(best)){pos.add(remaining);break}
      const approach=-remaining.dot(normal);
      const travel=Math.max(0,best-skin/Math.max(approach,epsilon));
      pos.addScaledVector(remaining,travel);
      remaining.multiplyScalar(1-travel);
      const inward=Math.max(0,-remaining.dot(normal));
      if(velocity)velocity.addScaledVector(normal,Math.max(0,-velocity.dot(normal)));
      if(normal.y>=supportY){
        hits.grounded=true;
        if(delta.y<0&&delta.x===0&&delta.z===0)break;
      }else if(normal.y<-.57)hits.ceiling=true;else hits.wall=true;
      if(stopAtContact)break;
      if(followSlope&&normal.y>=supportY){
        // Keep the requested stride along the map and rise with the tread.
        remaining.y+=inward/normal.y;
      }else if(followSlope&&normal.y>0){
        // A steep face can deflect a walking player sideways along the wall.
        const horizontal=normal.x*normal.x+normal.z*normal.z;
        const push=Math.max(0,-remaining.x*normal.x-remaining.z*normal.z)/horizontal;
        remaining.x+=normal.x*push;remaining.z+=normal.z*push;
      }else remaining.addScaledVector(normal,inward);
    }
    const x=T.MathUtils.clamp(pos.x,west+1,east-1),z=T.MathUtils.clamp(pos.z,north+1,south-1);
    if(velocity){if(x!==pos.x)velocity.x=0;if(z!==pos.z)velocity.z=0}
    pos.x=x;pos.z=z;
    const floor=ground(x,z)+EYE_HEIGHT;
    if(pos.y<=floor+.00001){pos.y=floor;hits.grounded=true;if(velocity&&velocity.y<0)velocity.y=0}
    return hits;
  }
  function moveOnFoot(pos,delta,followSlope=false){return move(pos,delta,null,walkingRadius,followSlope)}
  const vertical=new T.Vector3();
  function sweepFootHeight(pos,dy){return move(pos,vertical.set(0,dy,0),null,walkingRadius,false,true)}
  function clear(pos,onFoot=false){
    radius=onFoot?walkingRadius:PLAYER_RADIUS;let result=true;center.copy(pos);center.y-=eyeOffset;movement.set(0,0,0);stationary=true;
    visit(pos.x-radius,pos.x+radius,pos.z-radius,pos.z+radius,()=>{if(intersects()){result=false;return false}});
    return result;
  }
  const ray=new T.Ray(),point=new T.Vector3();
  function raycast(origin,direction,range,near=.001){
    ray.set(origin,direction);
    let best=range,found=null,webAnchor=false;
    let x=Math.floor(origin.x/cellSize),z=Math.floor(origin.z/cellSize);
    const sx=Math.sign(direction.x),sz=Math.sign(direction.z);
    const stepX=sx?cellSize/Math.abs(direction.x):Infinity,stepZ=sz?cellSize/Math.abs(direction.z):Infinity;
    let nextX=sx?((x+(sx>0?1:0))*cellSize-origin.x)/direction.x:Infinity;
    let nextZ=sz?((z+(sz>0?1:0))*cellSize-origin.z)/direction.z:Infinity;
    beginVisit();
    // Visit only the cells actually crossed by this ray. Long diagonal web
    // shots otherwise examine every facade inside their bounding rectangle.
    for(;;){
      const ids=cells.get(key(x,z));
      if(ids)for(const id of ids){
        if(seen[id]===stamp)continue;seen[id]=stamp;read(id);
        if(!ray.intersectTriangle(triA,triB,triC,false,point))continue;
        const distance=point.distanceTo(origin);if(distance<near||distance>=best)continue;
        best=distance;webAnchor=sources[owners[id]].webAnchor;if(!found)found=point.clone();else found.copy(point);
      }
      const next=Math.min(nextX,nextZ);if(next>=best)break;
      if(nextX===next){x+=sx;nextX+=stepX}
      if(nextZ===next){z+=sz;nextZ+=stepZ}
    }
    return found?{point:found,distance:best,webAnchor}:null;
  }
  return {move,moveOnFoot,sweepFootHeight,clear,raycast,triangleCount,sourceManifest:sources.map(({first,end,owner})=>({first,end,owner}))};
}
