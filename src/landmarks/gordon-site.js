import {box,quad,beam} from './realism-kit.js';
import {backSiteEdge} from '../building-pipeline/site-support.js';
import {inside} from '../physics.js';
import {surfaceHeight} from '../walking-surfaces.js';
import site from '../../data/gordon/site-feedback.json' with {type:'json'};

export function buildGordonSite(ctx,data,height,{front,blankStart,blankEnd,entry}){
  const soil=height.soilHeight??height, {court,planters,entryBenches,northRail,northTrees}=site;
  const paved=data.groundSurfaces.filter(s=>s.material!=='grass'&&s.material!=='mulch'&&
    s.ring.some(([x,z])=>x>95&&x<140&&z>-90&&z<8));
  const covering=(x,z)=>paved.find(s=>inside(x,z,s.ring)&&!s.holes.some(r=>inside(x,z,r)));
  const surface=(x,z,s=covering(x,z))=>s?surfaceHeight(s,x,z,height)+(s.material==='asphalt'?.032:.045):soil(x,z);
  const extent=[blankStart-court.stationMargin,blankEnd+court.stationMargin];
  const count=Math.ceil((extent[1]-extent[0])/.32);
  const rows=Array.from({length:count+1},(_,i)=>{
    const p=front.at(extent[0]+(extent[1]-extent[0])*i/count);
    const at=(n,y)=>[p.x+p.nx*n,y,p.z+p.nz*n];
    // Terminate at the library side of existing pavement. Blend to its grade
    // at the last bearing line, leaving the marked road and footway intact.
    let n=1.4;
    const hit=n=>{const [x,,z]=at(n,0);return covering(x,z);};
    while(n<court.maxReach&&!hit(n))n+=.12;
    const s=hit(n);
    if(s){
      let a=n-.12,b=n;
      for(let j=0;j<7;j++){const m=(a+b)/2;if(hit(m))b=m;else a=m;}
      n=b+.025;
    }
    const [x,,z]=at(n,0),contact=surface(x,z,s)+.008;
    return [at(-court.lobbyDepth,entry),at(0,entry),at(n,contact)];
  });
  const pavement='#bdb9aa';
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    for(let j=1;j<a.length;j++)quad(ctx,[a[j-1],a[j],b[j],b[j-1]],'masonry',pavement);
    backSiteEdge(ctx,a[2],b[2],soil,'masonry',pavement);
  }
  for(const [row,reverse] of [[rows[0],false],[rows.at(-1),true]]){
    for(let j=1;j<row.length;j++){
      const segment=[row[j-1],row[j]];
      backSiteEdge(ctx,...(reverse?segment.reverse():segment),soil,'masonry',pavement);
    }
  }

  const trees=[];
  for(const [i,s] of [blankStart-planters.outsidePanel,blankEnd+planters.outsidePanel].entries()){
    const p=front.at(s),x=p.x+p.nx*planters.outset,z=p.z+p.nz*planters.outset;
    const at=(u,v,y)=>[x+p.dx*u+p.nx*v,y,z+p.dz*u+p.nz*v];
    const w=planters.width/2,d=planters.depth/2;
    const corners=[[-w,-d],[w,-d],[w,d],[-w,d]];
    const top=Math.max(...corners.map(([u,v])=>{const [a,,b]=at(u,v,0);return surface(a,b);}),surface(x,z))+planters.rimHeight;
    const rim=corners.map(([u,v])=>at(u,v,top));
    for(let j=0;j<4;j++)backSiteEdge(ctx,rim[(j+1)%4],rim[j],soil,'masonry','#944c37',1);
    for(const side of [-1,1]){
      box(ctx,...at(0,side*d,top+.015),2*w+.17,.13,.19,'masonry','#c9c7b6',p.angle);
      box(ctx,...at(side*w,0,top+.015),.19,.13,2*d-.19,'masonry','#c9c7b6',p.angle);
    }
    const soilY=top-.065;
    quad(ctx,corners.slice().reverse().map(([u,v])=>at(u,v,soilY)),'masonry','#464b37');
    trees.push({id:'G-P'+(i+1),x,z,baseY:soilY,height:4.5,radius:1.4,species:'crabapple',source:'artist-daylight.jpg'});
  }

  // Timber seats sit on the level covered apron behind the brick planters.
  const benches=entryBenches.map(({id,edge,inset,outset,length})=>{
    const station=edge==='north'?blankStart+inset:blankEnd-inset;
    const p=front.at(station);
    const piece=(u,n,y,w,h,d,material,color)=>{
      box(ctx,p.x+p.dx*u+p.nx*(outset+n),entry+y,p.z+p.dz*u+p.nz*(outset+n),w,h,d,material,color,p.angle);
    };
    for(const side of [-1,1]){
      const u=side*(length/2-.18);
      piece(u,0,.21,.065,.44,.42,'metal','#34302b');
      piece(u,-.20,.46,.065,.46,.065,'metal','#34302b');
    }
    for(const n of [-.15,-.05,.05,.15])piece(0,n,.455,length,.045,.086,'masonry','#835331');
    for(const y of [.62,.73,.84])piece(0,-.22,y,length,.082,.044,'masonry','#835331');
    return {id,station,outset};
  });

  let previous;
  for(let i=1;i<northRail.edge.length;i++){
    const a=northRail.edge[i-1],b=northRail.edge[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/northRail.maxPostSpacing);
    for(let j=i===1?0:1;j<=n;j++){
      const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n,base=soil(x,z);
      const tip=[x,base+northRail.height,z];
      beam(ctx,[x,base-.13,z],tip,.043,.043,'metal','#191d1e');
      if(previous)beam(ctx,previous,tip,.048,.048,'metal','#191d1e');
      previous=tip;
    }
  }
  const mapped=data.treeProfiles??data.trees.map(([x,z])=>({x,z}));
  trees.push(...northTrees.filter(p=>!mapped.some(t=>Math.hypot(t.x-p.x,t.z-p.z)<4.5)).map(p=>({...p,baseY:soil(p.x,p.z)})));
  return {trees,rows,benches};
}
