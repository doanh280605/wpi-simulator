// WPI roots use their local terrain elevation, including negative display heights.
const inventoryTreeBase=record=>record.base??0;
// The inventory fixes each root in place. Only foliage outside the walking area
// uses an impostor; close trunks, branches and leaves never face the camera.
const TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const profiles={
  elm:       {fork:.41,spread:.89,bottom:.57,top:.94,bough:'broad',bark:0,leaders:6},
  compound:  {fork:.36,spread:1.00,bottom:.53,top:.91,bough:'fine',bark:0,leaders:6},
  oak:       {fork:.30,spread:.93,bottom:.49,top:.94,bough:'broad',bark:1,leaders:7},
  round:     {fork:.32,spread:.85,bottom:.46,top:.90,bough:'broad',bark:0,leaders:7},
  plane:     {fork:.31,spread:.92,bottom:.52,top:.95,bough:'broad',bark:2,leaders:6},
  small:     {fork:.24,spread:1.02,bottom:.40,top:.90,bough:'broad',bark:0,leaders:6},
  conifer:   {fork:.15,spread:.85,bottom:.22,top:.91,bough:'conifer',bark:0,leaders:11}
};
const kinds=Object.keys(profiles);
const profileCache=new Map();
function speciesProfile(species){
  if(profileCache.has(species))return profileCache.get(species);
  const type=/elm|zelkova/i.test(species)?'elm':
    /locust|coffeetree|ash\b|pagoda|yellowwood|kentucky|walnut/i.test(species)?'compound':
    /oak|chestnut|hickory/i.test(species)?'oak':
    /sycamore|planetree|plane tree/i.test(species)?'plane':
    /fir\b|pine|spruce|arborvitae|cypress|cedar|hemlock|juniper|larch/i.test(species)?'conifer':
    /cherry|dogwood|crab|apple genus|redbud|hawthorn|serviceberry|lilac|japanese maple|pear|magnolia/i.test(species)?'small':'round';
  profileCache.set(species,type);return type;
}
function seeded(seed){
  let n=seed>>>0;
  return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296};
}
function treeSeed(id,index){
  let n=2166136261;for(const ch of String(id||index))n=Math.imul(n^ch.charCodeAt(0),16777619);return n>>>0;
}
// The two former dogwoods fall inside Memorial Church's replacement ramp.
// Both 2025 ramp photographs in assets/references/yard-arrival show clear pavement.
export function presentTree(record){
  return record.id!=='H1545120'&&record.id!=='H1545121';
}
const gardenBeech='H1543914';
const beechRoot=[-258.3,-6.5];
export function trunkPoint(inventoryPoint,data){
  // Match the one main forked trunk in both Dunster St panoramas; the inventory
  // point is on the Smith side of the same approach, 4.5 metres away.
  return data.id===gardenBeech?beechRoot:inventoryPoint;
}
export function treeSize(data,index=0){
  const seed=treeSeed(data.id,index),rng=seeded(seed);
  const type=speciesProfile(data.species||''),small=type==='small',evergreen=type==='conifer';
  const dbh=Number(data.diameter)||0;
  const referenceHeight=small?6.4:evergreen?12.1:14.6;
  const inferredHeight=dbh?(small?3.8+.37*dbh:5.3+.48*dbh):referenceHeight*(.83+.37*rng());
  const measuredHeight=Number(data.height);
  const height=measuredHeight>0?measuredHeight:clamp(inferredHeight,2.15,37);
  const aspect=small?.43:evergreen?.24:type==='elm'?.49:.43;
  const measuredRadius=Number(data.radius);
  const radius=measuredRadius>0?measuredRadius:clamp(height*aspect*(.89+.22*rng()),.9,21);
  const estimatedRadius=data.id===gardenBeech?.16:clamp((height+(radius*1.9))*.0095,.045,.69);
  const trunkRadius=dbh>0?dbh*.0127:estimatedRadius;
  const variant=seed%2;
  return {type,height,radius,trunkRadius,variant,seed};
}

function streams(){return {p:[],uv:[],n:[],c:[],axis:[],indices:[]}}
function geometry(T,s){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(s.p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(s.n,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(s.uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(s.c,3));
  if(s.axis.length)g.setAttribute('stemAxis',new T.Float32BufferAttribute(s.axis,3));
  g.setIndex(s.indices);g.computeBoundingSphere();return g;
}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const unit=a=>scale(a,1/(Math.hypot(...a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sweep=(angle,radius,y)=>[Math.cos(angle)*radius,y,Math.sin(angle)*radius];
function tube(buffer,centers,radii,sides,bark,shade){
  const start=buffer.p.length/3;
  for(let i=0;i<centers.length;i++){
    const p=centers[i],t=unit(delta(centers[Math.min(centers.length-1,i+1)],centers[Math.max(0,i-1)]));
    const e=unit(cross(t,[0,0,1])),f=unit(cross(t,e));
    for(let j=0;j<=sides;j++){
      const u=j/sides,angle=TAU*u,n=add(scale(e,Math.cos(angle)),scale(f,Math.sin(angle)));
      const toe=i===0&&p[1]<.01?1+.16*Math.cos(angle*3):1;
      // Model coordinates spread horizontally over one crown radius and vertically over the whole height.
      const off=[n[0]*radii[i]*toe,n[1]*radii[i]*.43,n[2]*radii[i]*toe];
      buffer.p.push(...add(p,off));buffer.axis.push(...p);buffer.n.push(...n);
      buffer.uv.push((bark+.008+u*.984)/3,.015+.97*i/(centers.length-1));
      buffer.c.push(shade*1.03,shade,shade*.93);
      if(i&&j){
        const c=start+i*(sides+1)+j,a=c-sides-2;
        buffer.indices.push(a,c-sides-1,c,a,c,c-1);
      }
    }
  }
}
// An irregular spray curls through space. Its normals follow the enclosing
// crown, so a twig seen edge-on doesn't flash a bright planar facet.
function crownSpray(buffer,center,angle,reach,height,breadth,tilt,variant,tint,column){
  const base=buffer.p.length/3;
  const along=sweep(angle,reach,height),across=[-Math.sin(angle)*Math.cos(tilt),Math.sin(tilt)*.40,Math.cos(angle)*Math.cos(tilt)];
  for(let y=0;y<3;y++){
    const v=y/2;
    for(let x=0;x<3;x++){
      const u=x/2,ref=add(center,add(scale(along,v-.5),scale(across,(u-.5)*breadth)));
      ref[1]+=.018*(1-2*Math.abs(u-.5))-.012*(y===0||y===2);
      const n=unit([ref[0]*.74,clamp((ref[1]-.59)*2.15,-.32,.93),ref[2]*.74]);
      buffer.p.push(...ref);buffer.n.push(...n);
      buffer.uv.push((column+.004+.992*u)/3,(variant+.004+.992*v)/2);
      buffer.c.push(tint*1.01,tint,tint*.92);
      if(x&&y){const j=base+y*3+x;buffer.indices.push(j-4,j-3,j,j-4,j,j-1)}
    }
  }
}
function leafTuft(buffer,center,size,count,rng,column){
  // Each small leafy volume has mobile interleaved twigs at different depths.
  // The crown perimeter is defined by the sprays themselves.
  const phase=rng()*TAU;
  for(let i=0;i<count;i++){
    const angle=phase+(i+.12)*2.39996+(rng()-.5)*.65;
    const r=size*(.10+.66*Math.sqrt(rng())),lift=size*(rng()-.43)*.61;
    const at=add(center,sweep(angle,r,lift));
    const face=angle+rng()*1.8-.9;
    const length=size*(.65+.70*rng()),width=size*(.69+.70*rng());
    const tilt=(rng()-.5)*2.50,raise=size*(rng()-.44)*1.03;
    const brightness=(.74+.22*rng())*(.92+.20*at[1])*(1+.14*lift/size);
    crownSpray(buffer,at,face,length,raise,width,tilt,i%2,brightness,column);
  }
}
export function makeTreeForm(T,type,variant,compact=false,garden=false){
  const profile=profiles[type],p=profile,rng=seeded(kinds.indexOf(type)*3191+variant*1801+123);
  const wood=streams(),leaves=streams(),axis=.034,conifer=type==='conifer',elm=type==='elm';
  const fork=garden?.236:p.fork*(.90+.17*rng()),sway=conifer?.01:.052;
  const trunk=[[0,0,0],[0,.045,0],sweep(rng()*TAU,.012,.135),sweep(rng()*TAU,sway,fork),sweep(rng()*TAU,sway*1.65,fork+.19),sweep(rng()*TAU,sway*1.8,conifer?.96:.85)];
  tube(wood,trunk,[axis*1.73,axis*1.08,axis,axis*.84,axis*.55,axis*.09],9,p.bark,1.12);
  const column=p.bough==='fine'?1:p.bough==='conifer'?2:0;
  for(let i=0;i<p.leaders;i++){
    const level=(i+.25)/p.leaders,angle=i*2.39996+(rng()-.5)*.63;
    const reach=conifer?p.spread*(1-level)*1.08:p.spread*(.67+.27*rng())*(1-.25*level);
    const top=conifer?.26+.67*level:p.bottom+(p.top-p.bottom)*level+(rng()-.5)*.073;
    const startY=garden&&i===0?fork:conifer?.17+level*.66:fork+(.22*level)-.055*rng();
    const start=add(trunk[3],[.015*Math.cos(angle),startY-fork,.015*Math.sin(angle)]);
    const first=sweep(angle+.14,reach*(elm?.12:.27),startY+(top-startY)*.46);
    const knuckle=sweep(angle-.09,reach*.56,startY+(top-startY)*(elm?.86:.72));
    const tip=sweep(angle+.03,reach*.93,top);
    tube(wood,[start,first,knuckle,tip],[axis*(garden&&i===0?.86:conifer?.29:.65),axis*(garden&&i===0?.62:.42),axis*.21,axis*.038],5,p.bark,1.00);
    for(let j=0;j<3;j++){
      const side=j-1,rad=angle+side*(.42+.22*rng());
      const arm=sweep(rad,reach*(.67+.29*rng()),top+(.10*rng()-.018));
      const anchor=j===1?knuckle:first,mid=add(scale(anchor,.44),scale(arm,.56));mid[1]+=.024;
      tube(wood,[anchor,mid,arm],[axis*.23,axis*.12,axis*.024],4,p.bark,.92);
      const outward=sweep(rad,conifer?.09:.10+(rng()*.10),conifer?-.014:(rng()-.5)*.052);
      const end=add(arm,outward);
      leafTuft(leaves,end,conifer?.31:.29+.09*rng(),conifer?6:8,rng,column);
      if(j===1||conifer){
        const inner=add(scale(knuckle,.47),scale(arm,.53));
        leafTuft(leaves,inner,conifer?.20:.24+.06*rng(),4,rng,column);
      }
    }
  }
  // Inner forks support a rising canopy as well as the outer branch ends.
  for(let i=0;i<(conifer?4:18);i++){
    const angle=i*2.4+.6*rng(),rad=.15+.30*rng(),y=.56+.30*rng();
    const a=sweep(angle,rad*.47,y-.12),b=sweep(angle+.3,rad,y+.007);
    tube(wood,[a,b],[axis*.12,axis*.024],4,p.bark,.92);
    leafTuft(leaves,b,conifer?.16:.22+rng()*.09,4,rng,column);
  }
  // Upper leader: a higher, smaller set of sprays closes the gap above the forks.
  for(let i=0;i<(conifer?6:10);i++){
    const angle=i*2.4+.4*rng(),reach=conifer?.17:.25+.22*rng();
    const a=sweep(angle,.04,.79+rng()*.07),b=sweep(angle,reach,.94+.058*rng());
    tube(wood,[a,b],[axis*.13,axis*.02],4,p.bark,1);
    leafTuft(leaves,b,conifer?.17:.24,5,rng,column);
  }
  // Fit the generated form to the measured LiDAR envelope before instancing.
  // Otherwise the outer leaf sprays can add as much as half a crown radius.
  let extent=0,height=0;
  for(let i=0;i<leaves.p.length;i+=3){
    extent=Math.max(extent,Math.hypot(leaves.p[i],leaves.p[i+2]));
    height=Math.max(height,leaves.p[i+1]);
  }
  for(const points of [leaves.p,wood.p,wood.axis])for(let i=0;i<points.length;i+=3){
    points[i]/=extent;points[i+1]/=height;points[i+2]/=extent;
  }
  if(compact){
    // Retain the four corners and bent center of each bough on smaller GPUs.
    const reduced=streams();
    for(let i=0;i<leaves.p.length/3;i+=9){
      const base=reduced.p.length/3;
      for(const vertex of [i,i+2,i+8,i+6,i+4]){
        for(const key of ['p','n','c'])reduced[key].push(...leaves[key].slice(vertex*3,vertex*3+3));
        reduced.uv.push(...leaves.uv.slice(vertex*2,vertex*2+2));
      }
      reduced.indices.push(base,base+1,base+4,base+1,base+2,base+4,base+2,base+3,base+4,base+3,base,base+4);
    }
    return {wood:geometry(T,wood),leaves:geometry(T,reduced),stemRadius:axis/extent};
  }
  return {wood:geometry(T,wood),leaves:geometry(T,leaves),stemRadius:axis/extent};
}

export function canopyMaterials(T,barkMap,leafMap){
  const bark=new T.MeshLambertMaterial({map:barkMap,vertexColors:true});
  // Adjust thickness relative to the center line of every woody segment. This
  // keeps the stem diameter independent of the surveyed crown radius.
  bark.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 stemAxis; attribute float stemScale;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed=stemAxis+(transformed-stemAxis)*stemScale;');
  };
  const leaves=new T.MeshLambertMaterial({map:leafMap,vertexColors:true,side:T.DoubleSide,alphaTest:.36});
  // Backlit leaves transmit some skylight instead of turning black when seen from below.
  leaves.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      #if defined(DOUBLE_SIDED) && !defined(FLAT_SHADED)
        normal *= faceDirection;
      #endif`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight+=diffuseColor.rgb*vec3(.112,.15,.11);\n#include <opaque_fragment>');
  };
  return {bark,leaves};
}
function tintFor(T,type,rng,species){
  const roll=rng(),age=rng();const tint=new T.Color();
  if(type==='conifer')return tint.setRGB(.62+age*.13,.76+age*.13,.67+age*.11);
  const amber=/maple|sweetgum|ginkgo|honeylocust|cherry/i.test(species)&&roll<.16;
  if(amber)return tint.setRGB(1.68+age*.48,.78+age*.21,.26+age*.18);
  return tint.setRGB(.84+age*.14,.84+age*.13,.63+age*.16);
}
const tileKey=(x,z)=>x+','+z;
const ring=72;
function distantCamera(shader){
  shader.vertexShader='attribute vec2 crownCell;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
    '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv=(clamp(uv,vec2(.005),vec2(.995))+crownCell)/vec2(7.,4.);\n#endif');
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
    vec3 horizontalRight = vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]);
    horizontalRight /= max(.001,length(horizontalRight));
    vec4 treeCenter = modelMatrix * instanceMatrix[3];
    vec3 towardEye=normalize(cameraPosition-treeCenter.xyz);
    float overhead=smoothstep(.37,.85,towardEye.y);
    vec3 cameraUp=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    vec3 axisUp=mix(vec3(0.,1.,0.),cameraUp,overhead);
    float displayHeight=mix(instanceMatrix[1][1],instanceMatrix[0][0],overhead);
    vec3 offset = horizontalRight * position.x * instanceMatrix[0][0] + axisUp*position.y*displayHeight;
    #ifdef USE_MAP
      if(towardEye.y>.66) vMapUv.y+=.5;
    #endif
    vec4 mvPosition = viewMatrix * vec4(treeCenter.xyz+offset,1.);
    gl_Position=projectionMatrix*mvPosition;
  `);
}
export function addCanopy(T,group,world,texture,compact=false){
  const barkMap=texture('canopy-bark',false),leafMap=texture('canopy-boughs',false);
  for(const map of [barkMap,leafMap])map.anisotropy=4;
  const mats=canopyMaterials(T,barkMap,leafMap);
  const distantMap=texture('canopy-distance',false);
  const farMat=new T.MeshBasicMaterial({map:distantMap,alphaTest:.34,side:T.DoubleSide});
  farMat.onBeforeCompile=distantCamera;
  const forms=new Map(),farTiles=new Map(),grid=new Map(),data=[],previous=new Set();
  const dummy=new T.Object3D(),dead=new T.Matrix4().makeScale(0,0,0);
  const farPlane=new T.PlaneGeometry();const tileSize=180;
  const inventoryPoints=world.trees||[];
  for(let index=0;index<inventoryPoints.length;index++){
    const info=world.treeData?.[index]||{};
    if(!presentTree(info))continue;
    const [x,z]=trunkPoint(inventoryPoints[index],info),garden=info.id===gardenBeech;
    const dims=treeSize(info,index);
    const rng=seeded(dims.seed^129211),key=garden?'Kirkland garden beech':dims.type+'-'+dims.variant,angle=rng()*TAU;
    const base=inventoryTreeBase(info);
    const t={...dims,x,z,angle,key,base,rootContact:info.rootContact===true,tint:tintFor(T,dims.type,rng,info.species||'')};
    // Negative WPI elevations are ordinary hillside terrain, not Pusey purple.
    const tx=Math.floor(x/tileSize),tz=Math.floor(z/tileSize),fk=tileKey(tx,tz);
    if(!farTiles.has(fk))farTiles.set(fk,{cx:(tx+.5)*tileSize,cz:(tz+.5)*tileSize,trees:[]});
    const tile=farTiles.get(fk);t.tile=tile;t.slot=tile.trees.length;tile.trees.push(t);
    const nearKey=tileKey(Math.floor(x/ring),Math.floor(z/ring));
    if(!grid.has(nearKey))grid.set(nearKey,[]);grid.get(nearKey).push(t);
    if(!forms.has(key))forms.set(key,{type:t.type,variant:t.variant,garden,rows:[],meshes:null});
    data.push(t);
  }
  function distantMatrix(t){
    dummy.position.set(t.x-t.tile.cx,t.base+t.height*.5+.10,t.z-t.tile.cz);
    dummy.rotation.set(0,0,0);
    dummy.scale.set(t.radius*2.42,t.height*1.21,1);dummy.updateMatrix();return dummy.matrix;
  }
  for(const tile of farTiles.values()){
    const geom=farPlane.clone(),coords=new Float32Array(tile.trees.length*2);
    const mesh=new T.InstancedMesh(geom,farMat,tile.trees.length);tile.mesh=mesh;
    mesh.position.set(tile.cx,0,tile.cz);mesh.name='Distant WPI tree crowns';
    for(const t of tile.trees){
      mesh.setMatrixAt(t.slot,distantMatrix(t));mesh.setColorAt(t.slot,t.tint);
      coords[t.slot*2]=kinds.indexOf(t.type);coords[t.slot*2+1]=t.variant;
    }
    geom.setAttribute('crownCell',new T.InstancedBufferAttribute(coords,2));
    mesh.computeBoundingSphere();mesh.boundingSphere.radius+=20;group.add(mesh);
  }
  function prepare(form,count){
    if(!form.geometry)form.geometry=makeTreeForm(T,form.type,form.variant,compact,form.garden);
    if(form.meshes&&form.capacity>=count)return;
    if(form.meshes)for(const mesh of form.meshes){group.remove(mesh);mesh.dispose()}
    const capacity=Math.max(16,2**Math.ceil(Math.log2(count)));
    form.capacity=capacity;
    const stemScale=new T.InstancedBufferAttribute(new Float32Array(capacity),1);
    stemScale.setUsage(T.DynamicDrawUsage);form.geometry.wood.setAttribute('stemScale',stemScale);
    form.meshes=[[form.geometry.wood,mats.bark],[form.geometry.leaves,mats.leaves]].map(([geom,mat],i)=>{
      const m=new T.InstancedMesh(geom,mat,capacity);m.count=0;m.castShadow=true;m.receiveShadow=true;
      m.frustumCulled=false;m.name='Nearby '+form.type+(i?' foliage':' trunks and branches');
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(m);return m;
    });
  }
  let lastX=Infinity,lastY=Infinity,lastZ=Infinity,lastDusk=false,lastFast=false;
  function update(x,y,z,dusk,fast=false){
    const limit=fast?(compact?30:38):(compact?55:78);
    if(lastDusk!==dusk){
      farMat.color.setScalar(dusk?.46:1);lastDusk=dusk;
    }
    if(lastFast===fast&&Math.abs(lastX-x)<7&&Math.abs(lastZ-z)<7&&Math.abs(lastY-y)<6)return;
    lastFast=fast;
    lastX=x;lastY=y;lastZ=z;
    const showing=new Set(),radius=limit+9;
    for(const form of forms.values())form.rows.length=0;
    for(let gx=Math.floor((x-radius)/ring);gx<=Math.floor((x+radius)/ring);gx++){
      for(let gz=Math.floor((z-radius)/ring);gz<=Math.floor((z+radius)/ring);gz++){
        for(const t of grid.get(tileKey(gx,gz))||[]){
          const dy=Math.max(0,y-t.base-t.height);
          if((t.x-x)**2+(t.z-z)**2+dy*dy>(previous.has(t)?radius:limit)**2)continue;
          showing.add(t);forms.get(t.key).rows.push(t);
          if(!previous.has(t)){t.tile.mesh.setMatrixAt(t.slot,dead);t.tile.mesh.instanceMatrix.needsUpdate=true}
        }
      }
    }
    for(const t of previous)if(!showing.has(t)){
      t.tile.mesh.setMatrixAt(t.slot,distantMatrix(t));t.tile.mesh.instanceMatrix.needsUpdate=true;
    }
    previous.clear();for(const t of showing)previous.add(t);
    for(const form of forms.values()){
      if(!form.rows.length){if(form.meshes)for(const m of form.meshes)m.count=0;continue}
      prepare(form,form.rows.length);
      const [wood,leaf]=form.meshes,ratio=wood.geometry.attributes.stemScale;
      for(const [i,t] of form.rows.entries()){
        // Surveyed/placed contacts seat the lowest emitted wood vertex in soil.
        const woodGeometry=wood.geometry;
        if(!woodGeometry.boundingBox)woodGeometry.computeBoundingBox();
        const root=t.rootContact?-woodGeometry.boundingBox.min.y*t.height-.035:.09;
        dummy.position.set(t.x,t.base+root,t.z);dummy.scale.set(t.radius,t.height,t.radius);
        dummy.rotation.set(0,t.angle,0);dummy.updateMatrix();
        for(const m of form.meshes)m.setMatrixAt(i,dummy.matrix);
        leaf.setColorAt(i,t.tint);
        ratio.setX(i,t.trunkRadius/(t.radius*form.geometry.stemRadius));
      }
      ratio.needsUpdate=true;
      for(const m of form.meshes){m.count=form.rows.length;m.instanceMatrix.needsUpdate=true}
      leaf.instanceColor.needsUpdate=true;
    }
  }
  return {update,data};
}
