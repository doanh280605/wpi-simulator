import * as THREE from '../../vendor/three.module.js';
import {prepareYardWalls} from '../../vendor/harvard/yard-survey-walls.js';

// Shared adapter: authored metric planes and explicit opening schedules feed
// the unchanged pinned face grouping, clipping, reveal and glazing algorithms.
// No inferred window fallback. Both sides retain the same aperture boundaries.
export function compileWallFace({id,a,b,bottom,top,normal,openings,thickness=.3,recess=.22,wall='wall',glass='glass',verticalOrigin=0,relief=null}){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),tx=dx/length,tz=dz/length;
  if(!(length>0&&top>bottom)||!Array.isArray(openings))throw Error('Invalid explicit face '+id);
  const batches=new Map();
  const tri=(material,tint,...values)=>{
    let batch=batches.get(material);if(!batch)batches.set(material,batch={p:[],uv:[]});
    for(const p of values.slice(0,3)){batch.p.push(...p);batch.uv.push((p[0]-a[0])*tx+(p[2]-a[1])*tz,p[1]-verticalOrigin);}
  };
  const B={tri,quad(material,tint,a,b,c,d){tri(material,tint,a,b,c);tri(material,tint,a,c,d);}};
  for(const back of [false,true]){
    const depth=back?-thickness:0,n=back?normal.map(v=>-v):normal;
    let corners=[[a[0]+normal[0]*depth,bottom,a[1]+normal[1]*depth],[b[0]+normal[0]*depth,bottom,b[1]+normal[1]*depth],[b[0]+normal[0]*depth,top,b[1]+normal[1]*depth],[a[0]+normal[0]*depth,top,a[1]+normal[1]*depth]];
    if((-dz*n[0]+dx*n[1])<0)corners=corners.reverse();
    const values=new Float32Array([corners[0],corners[1],corners[2],corners[0],corners[2],corners[3]].flat());
    const compiler=prepareYardWalls({id},values,(_building,face)=>({wall,uv:[1,1],openings:openings.map(h=>{
      if(!(h.w>0&&h.h>0&&Number.isFinite(h.x+h.y+h.w+h.h)))throw Error('Invalid aperture '+h.id);
      const center=[a[0]+tx*(h.x+h.w/2),h.y,a[1]+tz*(h.x+h.w/2)];
      return {id:h.id,u:face.local(center)[0],y:h.y,w:h.w,h:h.h,depth:recess,jamb:.035,sill:false,sash:false,glass,open:back};
    })}));
    for(let i=0;i<values.length;i+=9)if(!compiler(B,i))throw Error('Unclaimed wall triangle '+id);
  }
  if(relief){
    if(relief.type!=='alternating-brick-relief')throw Error('Unsupported shared relief profile');
    // A typed, source-bounded decoration of the same face/opening schedule.
    // Protruding brick cells leave every aperture clear; unknown faces receive
    // no relief unless an explicit observed profile is present in their data.
    const p=(x,y,d)=>[a[0]+tx*x+normal[0]*d,y,a[1]+tz*x+normal[1]*d];
    for(const [l,r]of relief.spans)for(let row=0,y=Math.max(bottom,relief.bottom);y<Math.min(top,relief.top);row++,y+=relief.course){
      for(let x=l+(row%2)*relief.pitch/2;x+relief.width<r;x+=relief.pitch){
        const head=Math.min(y+relief.brickHeight,relief.top,top),right=Math.min(x+relief.width,r);
        if(x<0||right>length||openings.some(h=>x<h.x+h.w+.025&&right>h.x-.025&&y<h.y+h.h+.025&&head>h.y-.025))continue;
        const A=p(x,y,0),B0=p(right,y,0),C=p(right,head,0),D=p(x,head,0),E=p(x,y,relief.depth),F=p(right,y,relief.depth),G=p(right,head,relief.depth),H=p(x,head,relief.depth);
        for(const q of [[E,F,G,H],[A,E,H,D],[F,B0,C,G],[D,H,G,C],[A,B0,F,E]])B.quad(wall,0xffffff,...q);
      }
    }
  }
  return [...batches].map(([material,batch])=>{
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.p,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(batch.uv,2));geometry.computeVertexNormals();
    geometry.userData={feature:id,openingIds:openings.map(h=>h.id),compiler:'pinned-harvard-wall/v1',explicitSchedule:true};
    return {geometry,material:material==='solid'?'frame':material};
  });
}
