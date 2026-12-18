import {box,prism,quad} from './realism-kit.js';
import {buildGordonSouth} from './gordon-south.js';
import {buildGordonSite} from './gordon-site.js';
import {buildGordonArtwork} from './gordon-art.js';

// Gordon is embedded in the hillside. The Quad reaches the SECOND floor;
// a median-footprint pad is not the main entrance elevation.
export const GORDON_ENTRY_OFFSET=8.52;
const CONCRETE='#d0cdbc',FINS='#dedbce',BRICK='#944c37',FRAME='#242e31';

function chainTools(points,normalSign=1){
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
  const total=lengths.reduce((a,b)=>a+b,0);
  function at(distance){
    let s=Math.max(0,Math.min(total-1e-7,distance));
    for(let i=0;i<lengths.length;i++){
      const length=lengths[i];
      if(s<=length||i===lengths.length-1){
        const a=points[i],b=points[i+1],t=s/length,dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
        return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,dx,dz,nx:-dz*normalSign,nz:dx*normalSign,angle:-Math.atan2(dz,dx)};
      }
      s-=length;
    }
  }
  const breaks=lengths.map((_,i)=>lengths.slice(0,i+1).reduce((a,b)=>a+b,0)).slice(0,-1);
  function surfacePoint(s,y,offset){
    const p=at(s),joint=breaks.find(station=>Math.abs(station-s)<1e-6);
    if(joint===undefined)return [p.x+p.nx*offset,y,p.z+p.nz*offset];
    const a=at(joint-.001),b=at(joint+.001),scale=offset/(1+a.nx*b.nx+a.nz*b.nz);
    return [p.x+(a.nx+b.nx)*scale,y,p.z+(a.nz+b.nz)*scale];
  }
  return {total,at,breaks,surfacePoint};
}

export function buildGordonLibrary(ctx,b,data,height,artGroup){
  const y=b.ground,entry=y+GORDON_ENTRY_OFFSET,top=y+17.46;
  // Use the real bowed ground outline. The long west front runs from the
  // northwest corner around the curve to the southwest corner.
  const points=b.points,front=chainTools([points[0],...points.slice(20).reverse()]);
  const L=front.total,blankStart=L*.235,blankEnd=L*.765;
  const span=blankEnd-blankStart;
  const frontBox=(s,cy,w,h,d,surface,color,offset=0,kind=0)=>{
    const p=front.at(s);box(ctx,p.x+p.nx*offset,cy,p.z+p.nz*offset,w,h,d,surface,color,p.angle,kind);
  };
  function strip(s0,s1,bottom,height,depth,surface,color,offset=0,kind=0,step=1.1){
    const n=Math.max(1,Math.ceil((s1-s0)/step));
    for(let i=0;i<n;i++){
      const a=s0+(s1-s0)*i/n,c=s0+(s1-s0)*(i+1)/n;
      frontBox((a+c)/2,bottom+height/2,c-a+.018,height,depth,surface,color,offset,kind);
    }
  }

  // Actual floor slabs and a small interior core establish depth behind glass.
  // There is no solid exterior extrusion hiding behind every glazed panel.
  // Keep retained slab/base edges behind the new south wall, instead of
  // coplanar with its outer brick skin. No terrain/support polygon is moved.
  const slabPoints=points.map((p,i)=>i>=14&&i<=20?[p[0]+.05,p[1]-.34]:p);
  for(const level of [.15,4.37,8.52,12.83,17.25])prism(ctx,slabPoints,y+level-(level===GORDON_ENTRY_OFFSET?.19:0),.19,'masonry',level===17.25?'#a4a59c':'#b9b9ab');
  prism(ctx,slabPoints,y+.2,3.55,'masonry','#b9b8ab');
  const cx=130.3,cz=-25.1;
  const core=points.map(p=>[cx+(p[0]-cx)*.47,cz+(p[1]-cz)*.61]);
  prism(ctx,core,y+.3,16.6,'masonry','#85867f');

  // The remaining three sides: smooth pale precast fins, recessed dark glazing,
  // exposed floor edges, and a thin brick parapet. Each bay is actual geometry.
  // North/east retain their existing context model. The reviewed south bank
  // is compiled separately from its explicit r07 input, with no duplicate
  // generic glass plane or inherited fin row across it.
  const other=points.slice(0,15);
  for(let i=0;i<other.length-1;i++){
    const a=other[i],c=other[i+1],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),ry=-Math.atan2(dz,dx),nx=dz/len,nz=-dx/len;
    const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2;
    box(ctx,x-nx*.45,y+10.53,z-nz*.45,len+.02,13.25,.035,'glass','#7296a0',ry);
    for(const level of [4.32,8.52,12.83]){
      box(ctx,x-nx*.22,y+level,z-nz*.22,len+.04,.21,.75,'masonry','#c5c4b7',ry);
      box(ctx,x-nx*.42,y+level+.11,z-nz*.42,len+.03,.055,.07,'metal',FRAME,ry);
    }
    box(ctx,x,top+.12,z,len+.05,.46,.55,'masonry',BRICK,ry,1);
    box(ctx,x+nx*.04,top+.39,z+nz*.04,len+.1,.11,.69,'metal','#8d9085',ry);
  }
  const outer=chainTools(other,-1),oldOuter=chainTools(points.slice(0,21),-1),finCount=Math.round(oldOuter.total/1.9);
  for(let j=0;j<=finCount;j++){
    const station=oldOuter.total*j/finCount;if(station>outer.total)continue;
    const p=oldOuter.at(station);
    box(ctx,p.x+p.nx*.16,y+10.54,p.z+p.nz*.16,.32,13.32,1.02,'masonry',FINS,p.angle);
  }
  for(const s of [1.4,27.3,82.5,oldOuter.total-1.4].filter(s=>s<=outer.total)){
    const p=outer.at(s);box(ctx,p.x,y+8.75,p.z,2.8,17.15,.65,'masonry',CONCRETE,p.angle);
  }
  buildGordonSouth(ctx,b);

  // Main Quad face: its broad blank wall is the library's defining feature.
  // Recess the glass lobby 2.5 metres behind the precast field and soffit.
  const friezeBase=entry+3.28,friezeTop=top-.06;
  const stations=[blankStart,...front.breaks.filter(s=>s>blankStart&&s<blankEnd),blankEnd];
  const panel=(s,y,offset=.195)=>front.surfacePoint(s,y,offset);
  for(let i=1;i<stations.length;i++){
    const [a,c]=[stations[i-1],stations[i]];
    quad(ctx,[panel(a,friezeBase),panel(c,friezeBase),panel(c,friezeTop),panel(a,friezeTop)],'masonry',CONCRETE);
  }
  for(const [s,side] of [[blankStart,-1],[blankEnd,1]]){
    const edge=[panel(s,friezeBase),panel(s,friezeTop),panel(s,friezeTop,-.39),panel(s,friezeBase,-.39)];
    quad(ctx,side<0?edge:edge.reverse(),'masonry',CONCRETE);
  }
  strip(blankStart,blankEnd,entry+3.12,.2,3.2,'masonry','#c9c7b8',-1.15);
  strip(blankStart-.22,blankEnd+.22,friezeBase-.12,.2,.79,'masonry','#e1ddcf',.02);
  const nPanels=9;
  for(let i=1;i<nPanels;i++)frontBox(blankStart+span*i/nPanels,(friezeBase+friezeTop)/2,.012,friezeTop-friezeBase,.012,'masonry','#bcbbae',.194);
  for(let row=1;row<4;row++)strip(blankStart,blankEnd,friezeBase+(friezeTop-friezeBase)*row/4,.012,.012,'masonry','#bcbbae',.199);

  const lobbyDepth=-2.48,wingDepth=-.44,threshold=entry+.12,soffit=entry+3.18;
  const lobbyBays=Math.round(span/1.35);
  function facadeBand(start,end,bottom,head,depth,surface,color){
    const breaks=[start,...front.breaks.filter(s=>s>start&&s<end),end];
    for(let i=1;i<breaks.length;i++){
      const [a,b]=[breaks[i-1],breaks[i]];
      quad(ctx,[panel(a,bottom,depth),panel(b,bottom,depth),panel(b,head,depth),panel(a,head,depth)],surface,color);
    }
  }
  // Both ends of the recessed storefront turn back to the flanking fin bank.
  // These masonry jambs are visible and indexed with the same triangles.
  const base=b.foundationBottom??y-.25;
  facadeBand(blankStart,blankEnd,base,threshold,lobbyDepth,'masonry','#a4a296');
  for(const s of [blankStart,blankEnd]){
    frontBox(s,(base+soffit)/2,.27,soffit-base,wingDepth-lobbyDepth+.18,'masonry','#c9c5b6',(lobbyDepth+wingDepth)/2);
  }
  for(let j=0;j<lobbyBays;j++){
    const a=blankStart+span*j/lobbyBays,c=blankStart+span*(j+1)/lobbyBays;
    facadeBand(a,c,threshold,soffit,lobbyDepth,'glass',j%4===0?'#4d6a70':'#72939a');
  }
  for(let j=0;j<=lobbyBays;j++)frontBox(blankStart+span*j/lobbyBays,entry+1.65,.066,3.16,.12,'metal',FRAME,-2.44);
  for(const level of [.16,2.48,3.18])strip(blankStart,blankEnd,entry+level,.065,.12,'metal',FRAME,-2.43);
  for(const s of [blankStart+.15,blankEnd-.15])frontBox(s,entry+1.58,.42,3.2,.68,'masonry','#d6d1c2',-.13);
  // Four door leaves occupy the centre, with separate shallow frames and pulls.
  const middle=(blankStart+blankEnd)/2;
  for(const side of [-1,1]){
    const s=middle+side*1.02;
    for(const edge of [-.92,0,.92])frontBox(s+edge,entry+1.32,.07,2.5,.15,'metal','#222e31',-2.33);
    frontBox(s,entry+2.57,1.98,.1,.15,'metal','#263539',-2.33);
    for(const pull of [-.21,.21])frontBox(s+pull,entry+1.2,.035,.62,.13,'metal','#b9c5c1',-2.22);
  }

  // Tall narrow slot/fins flank the blank field. Their glazing is genuinely
  // behind the projecting precast rather than painted across a complete wall.
  for(const [s0,s1] of [[0,blankStart],[blankEnd,L]]){
    const n=Math.max(3,Math.round((s1-s0)/1.65));
    for(let j=0;j<n;j++){
      const a=s0+(s1-s0)*j/n,c=s0+(s1-s0)*(j+1)/n;
      facadeBand(a,c,y+3.90,y+17.30,wingDepth,'glass','#5e8591');
    }
    for(let j=0;j<=n;j++)frontBox(s0+(s1-s0)*j/n,y+10.6,.33,13.4,1.13,'masonry',FINS,.13);
    for(const level of [4.34,8.52])strip(s0,s1,y+level,.2,.7,'masonry','#c3c2b5',-.16);
  }
  strip(0,L,top-.12,.48,.55,'masonry',BRICK,0,1);
  strip(0,L,top+.36,.11,.69,'metal','#909184',.03);

  // Clean setback upper roof volumes: their positions/heights are supported by
  // classified roof-return plateaus. Historic entrance photo12 also shows the
  // clerestory above the front parapet. This is not an inflated surface envelope.
  for(const [x,z,w,d,h] of [[125.5,-35.7,12.9,16.1,4.0],[136,-30.8,8.6,10.1,3.3],[130.5,-12.1,6.1,5.6,2.9]]){
    const base=top+.12;
    box(ctx,x,base+.47,z,w,.94,d,'masonry','#b8b9ad');
    box(ctx,x,base+h-.10,z,w+.2,.2,d+.2,'metal','#777f7c');
    for(const side of [-1,1]){
      box(ctx,x,base+(h+.95)/2,z+side*(d/2-.15),w-.35,h-1.12,.045,'glass','#4c6873');
      for(let j=0;j<=Math.round(w/1.9);j++)box(ctx,x-w/2+w*j/Math.round(w/1.9),base+(h+.95)/2,z+side*d/2,.22,h-1.1,.3,'masonry','#d3d1c4');
      box(ctx,x+side*(w/2-.15),base+(h+.95)/2,z,.045,h-1.12,d-.35,'glass','#526f79');
      for(let j=0;j<=Math.round(d/1.9);j++)box(ctx,x+side*w/2,base+(h+.95)/2,z-d/2+d*j/Math.round(d/1.9),.3,h-1.1,.22,'masonry','#d3d1c4');
    }
  }

  b.visualModel='gordon-r07-south-continuation';
  b.visualHeight=21.65;
  if(!height)return;
  const site=buildGordonSite(ctx,data,height,{front,blankStart,blankEnd,entry});
  b.landscapeTrees=site.trees;
  const art=buildGordonArtwork(artGroup,front,{middle,bottom:friezeBase,top:friezeTop});
  return {site,art,front,entry,middle};
}

export const gordonReview={
  target:[114,13.1,-24],
  entryOffset:GORDON_ENTRY_OFFSET,
  views:[
    {name:'Quad entrance — photo angle',position:[95,10.2,-50],target:[114.0,13.2,-24.5]},
    {name:'Quad front, oblique facade',position:[98,11.3,-12],target:[115,12.6,-29]},
    {name:'South downhill facade',position:[134,3.0,28],target:[131,9.3,-14]},
    {name:'Boynton Street elevation',position:[178,1.8,-24],target:[144,9.5,-24]},
  ]
};
