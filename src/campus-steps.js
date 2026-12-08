import * as THREE from 'three';
import {segmentDistance,inside} from './physics.js';
import {pavingIndex,clipToTriangle} from './paving-index.js';

// Preserve mapped flights, using OSM counts where supplied. Intermediate
// landings/riser dimensions remain estimates from the coarser 2021 DEM.
export function createCampusSteps(scene,data,terrain){
  const flights=[],positions=[],uvs=[],paving=pavingIndex(data);
  const vertex=p=>{positions.push(...p);uvs.push(p[0]/3,p[2]/3);};
  const quad=p=>{for(const i of [0,1,2,0,2,3])vertex(p[i]);};
  for(const path of data.paths.filter(p=>p.outdoor&&p.type==='steps')){
    const ps=path.points,total=ps.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-ps[i][0],p[1]-ps[i][1]),0),mapped=Number(path.osm?.tags?.step_count)||0;
    for(let i=1;i<ps.length;i++){
      const a=ps[i-1],b=ps[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),ha=terrain(...a),hb=terrain(...b);
      if(length<.3||Math.abs(hb-ha)<.12)continue;
      const count=mapped?Math.max(1,Math.round(mapped*length/total)):Math.max(1,Math.ceil(Math.abs(hb-ha)/.165)),width=path.renderWidth||path.width;
      const f={a,b,dx,dz,length,width,count,ha,hb,treads:[],source:mapped?'OSM count + 2021 terrain':'inferred treads + 2021 terrain'};flights.push(f);
      const point=(t,side)=>[a[0]+dx*t-dz/length*side*width/2,a[1]+dz*t+dx/length*side*width/2];
      for(let k=0;k<count;k++){
        const t0=k/count,t1=(k+1)/count,ring=[point(t0,-1),point(t0,1),point(t1,1),point(t1,-1)],xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),parts=[];
        for(const tri of paving.near(Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs))){const p=clipToTriangle(ring,tri);if(p.length>=3)parts.push(p);}
        if(!parts.length){f.treads.push(null);continue;}
        // A level tread must clear the highest actual terrain point beneath
        // its clipped footprint, including cross-slope, not just its centre.
        const y=Math.max(...parts.flat().map(p=>terrain(...p)))+.06,previous=f.treads[k-1]?.y??ha+.045;
        f.treads.push({y,parts});
        for(const poly of parts)for(let j=1;j<poly.length-1;j++)for(const p of [poly[0],poly[j],poly[j+1]])vertex([p[0],y,p[1]]);
        // Clip risers to the same footprint, avoiding white teeth on lawns.
        const start=ring[0],end=ring[1];
        for(const poly of parts){
          let low=Infinity,high=-Infinity;
          for(const p of poly){const t=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(length*length);if(Math.abs(t-t0)>1e-5)continue;const u=((p[0]-start[0])*(end[0]-start[0])+(p[1]-start[1])*(end[1]-start[1]))/(width*width);low=Math.min(low,u);high=Math.max(high,u);}
          if(high-low<1e-6)continue;
          const p=[start[0]+(end[0]-start[0])*low,start[1]+(end[1]-start[1])*low],q=[start[0]+(end[0]-start[0])*high,start[1]+(end[1]-start[1])*high];
          quad([[p[0],previous,p[1]],[q[0],previous,q[1]],[q[0],y,q[1]],[p[0],y,p[1]]]);
        }
      }
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.computeVertexNormals();
  const material=scene.getObjectByName('Paving · concrete')?.material||new THREE.MeshStandardMaterial({color:'#bab8ab',roughness:1});
  const mesh=new THREE.Mesh(geo,material);mesh.name='Mapped outdoor steps';mesh.receiveShadow=true;scene.add(mesh);
  return {flights,height(x,z,base){
    let y=base;
    for(const f of flights){const t=((x-f.a[0])*f.dx+(z-f.a[1])*f.dz)/(f.length*f.length);if(t< -1e-6||t>1+1e-6||segmentDistance(x,z,f.a,f.b)>f.width/2+1e-6)continue;const step=Math.max(0,Math.min(f.count-1,Math.floor(t*f.count))),indices=[step];if(step>0&&Math.abs(t*f.count-step)<1e-6)indices.push(step-1);for(const i of indices){const tread=f.treads[i];if(tread?.parts.some(p=>inside(x,z,p)||p.some((a,j)=>segmentDistance(x,z,a,p[(j+1)%p.length])<1e-6)))y=Math.max(y,tread.y);}}
    return y;
  }};
}
