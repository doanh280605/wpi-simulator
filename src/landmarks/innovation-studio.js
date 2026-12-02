import {box,quad,prism} from './realism-kit.js';

// Photo-built exterior, replacing both the Studio extrusion and the overlapping
// Messenger extrusion. Coordinates follow their measured OSM rings in metres.
const ORIGIN=[-70,-40],ANGLE=Math.atan2(.148,.989),C=Math.cos(ANGLE),S=Math.sin(ANGLE);
const BRICK='#b77e59',FRAME='#29343a',SPANDREL='#514c45',SLAB='#c5c4b9';
const P=(u,v,y)=>[ORIGIN[0]+u*C-v*S,y,ORIGIN[1]+u*S+v*C];

function local(ctx,ground){
  function block(u,y,v,w,h,d,surface,color,turn=0,kind=0){
    const p=P(u,v,ground+y);box(ctx,p[0],p[1],p[2],w,h,d,surface,color,-ANGLE+turn,kind);
  }
  function pane(a,b,bottom,top,color='#91adba',reflective=0){
    quad(ctx,[P(a[0],a[1],ground+bottom),P(a[0],a[1],ground+top),P(b[0],b[1],ground+top),P(b[0],b[1],ground+bottom)],'glass',color,reflective);
  }
  function strip(a,b,y,h,d,color=FRAME,surface='metal',kind=0){
    const du=b[0]-a[0],dv=b[1]-a[1];
    block((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(du,dv),h,d,surface,color,-Math.atan2(dv,du),kind);
  }
  return {block,pane,strip};
}

// Ring edges run clockwise when viewed on the campus map. Their right-hand
// normal points out of the building and sets the actual window recess depth.
function edge(a,b){
  const du=b[0]-a[0],dv=b[1]-a[1],length=Math.hypot(du,dv);
  return {length,du:du/length,dv:dv/length,nu:dv/length,nv:-du/length,
    at(t,n=0){return[a[0]+du*t+dv/length*n,a[1]+dv*t-du/length*n];}};
}

function curtain(f,a,b,bottom,top,{bay=1.5,frit=false,levels=[3.05,6.7,8.1],doors=[]}={}){
  const e=edge(a,b),n=Math.ceil(e.length/bay),bands=[bottom,...levels.filter(y=>y>bottom+.1&&y<top-.1),top];
  const glass=['#8da9b4','#98b3bf','#8faab7','#a4bcc6','#8ca7b3'];
  for(let i=0;i<n;i++){
    const pa=e.at(i/n,.025),pb=e.at((i+1)/n,.025);
    for(let j=0;j<bands.length-1;j++)f.pane(pa,pb,bands[j]+.025,bands[j+1]-.025,glass[(i*3+j)%glass.length],bands[j]>=3.04?1:0);
    if(frit){
      // Fine ceramic frit above the clear entrance-level band. No image decal.
      for(let k=1;k<=5;k++){
        const p=e.at((i+k/6)/n,.047),lo=Math.max(3.1,bottom),h=top-lo;
        f.block(p[0],lo+h/2,p[1],.007,h,.004,'masonry','#bfd2db',-Math.atan2(e.dv,e.du));
      }
    }
  }
  for(let i=0;i<=n;i++){
    const p=e.at(i/n,.065);f.block(p[0],(bottom+top)/2,p[1],.065,top-bottom,.115,'metal',FRAME,-Math.atan2(e.dv,e.du));
  }
  for(const y of bands){const pa=e.at(0,.075),pb=e.at(1,.075);f.strip(pa,pb,y,.065,.14);}
  // At entrance pairs, narrow aluminium leaves sit inside the curtain module.
  for(const d of doors){
    const center=e.at(d/e.length,.10),t=d/e.length,hw=.95/e.length;
    const l=e.at(t-hw,.11),r=e.at(t+hw,.11);f.strip(l,r,2.65,.085,.16);
    for(const off of [-.95,0,.95]){
      const p=e.at((d+off)/e.length,.13);f.block(p[0],1.33,p[1],.06,2.65,.18,'metal',FRAME,-Math.atan2(e.dv,e.du));
    }
    for(const off of [-.18,.18]){
      const p=e.at((d+off)/e.length,.22);f.block(p[0],1.2,p[1],.035,.7,.035,'metal','#b8bfc0');
    }
    void center;
  }
}

function residenceWall(f,a,b,base,top,{endPier=.18}={}){
  const full=edge(a,b),extra=Math.max(0,endPier-.18),finish=full.at(1-extra/full.length),e=edge(a,finish),length=e.length,body=top-base;
  const count=Math.max(2,Math.round(length/3.65)),bay=length/count,pier=Math.min(1.18,bay*.34),win=bay-pier;
  for(let i=0;i<count;i++){
    const brick=e.at((i*bay+pier/2)/length),column=e.at((i*bay+pier+win/2)/length,-.12);
    f.block(brick[0],base+body/2,brick[1],pier,body,.34,'masonry',BRICK,-Math.atan2(e.dv,e.du),1);
    // Dark bedroom cavity is behind, rather than coplanar with the glass.
    const back=e.at((i*bay+pier+win/2)/length,-.75);
    f.block(back[0],base+body/2,back[1],win,body,.07,'metal','#273237',-Math.atan2(e.dv,e.du));
    const fh=body/3;
    for(let floor=0;floor<3;floor++){
      const y=base+floor*fh,wh=1.6,sill=.76,wx=(i*bay+pier+win/2)/length;
      const lower=e.at(wx,-.10);
      f.block(lower[0],y+sill/2,lower[1],win,sill,.16,'metal',SPANDREL,-Math.atan2(e.dv,e.du));
      const upperH=fh-sill-wh;
      f.block(lower[0],y+sill+wh+upperH/2,lower[1],win,upperH,.16,'metal',SPANDREL,-Math.atan2(e.dv,e.du));
      const aa=e.at((i*bay+pier+.04)/length,-.04),bb=e.at(((i+1)*bay-.04)/length,-.04);
      f.pane(aa,bb,y+sill,y+sill+wh,((i+floor)%4===0)?'#aec4cd':'#91abb8',1);
      for(const yy of [y+sill,y+sill+wh,y+sill+.48])f.strip(aa,bb,yy,.052,.10,'#48545a');
      const pc=e.at(wx,.015);f.block(pc[0],y+sill+wh/2,pc[1],.045,wh,.09,'metal','#47545a',-Math.atan2(e.dv,e.du));
    }
  }
  const last=full.at(1-endPier/(2*full.length));f.block(last[0],base+body/2,last[1],endPier,body,.34,'masonry',BRICK,-Math.atan2(e.dv,e.du),1);
  const ca=e.at(0,.07),cb=full.at(1,.07);f.strip(ca,cb,top+.13,.24,.22,'#323c40');
  f.strip(ca,cb,base+.04,.10,.22,'#6b6255');
}

export function buildInnovationStudio(ctx,b,data){
  const ground=b.ground||0,f=local(ctx,ground),messenger=data.buildings.find(v=>v.id==='977042892');
  const top=20.5,base=10.02;
  // Thin slabs and genuine shell openings; there is no solid extrusion behind
  // the transparent lower pavilion or the recessed residence windows.
  prism(ctx,b.points,ground-.18,.24,'masonry','#b8b7aa');
  prism(ctx,b.points,ground+9.74,.28,'metal','#414b50');
  if(messenger){
    for(const y of [9.95,20.42])prism(ctx,messenger.points,ground+y,.22,'masonry',y>20?'#555b59':'#8a8273');
    // The photograph has uninterrupted dark spandrel channels, not pale slab
    // stripes on the outside. Intermediate floor plates stop behind the skin.
    for(const y of [13.47,16.98]){
      f.block(-14.90,y,0.45,12.9,.22,39.8,'masonry',SLAB);
      f.block(8.25,y,-13.0,33.4,.22,12.8,'masonry',SLAB);
    }
  }

  // Exposed Studio south and east sides—the two planes in the user's photograph.
  curtain(f,[-8.2,20.66],[21.8,20.66],.22,9.82,{frit:true,doors:[2.2]});
  curtain(f,[21.8,20.66],[21.8,-6.2],.22,9.82,{frit:true,doors:[23.6]});
  // The west residence sits on a glazed two-story base, not brick down to grade.
  curtain(f,[-21.6,13.0],[-21.6,-19.7],.22,9.82,{bay:1.55,levels:[4.1,6.2,8.2]});
  curtain(f,[-21.6,-19.7],[21.8,-19.7],.22,9.82,{bay:1.55,levels:[4.1,6.2,8.2]});
  curtain(f,[21.8,-19.7],[21.8,-6.2],.22,9.82,{bay:1.55,levels:[4.1,6.2,8.2]});
  curtain(f,[-18.25,20.62],[-8.2,20.62],.22,9.82,{bay:1.4,levels:[4.1,6.2,8.2],doors:[8.2]});

  // Three upper floors form the exact measured L, including the north-east
  // 3.4-metre cantilever beyond the glass plinth's east edge.
  residenceWall(f,[-21.6,-19.7],[25.2,-19.7],base,top);
  residenceWall(f,[25.2,-19.7],[25.2,-6.2],base,top);
  residenceWall(f,[25.2,-6.2],[-8.2,-6.2],base,top);
  // The south end has the broad full-height brick return seen beside the stair
  // tower, before the repeated dark spandrel/window bays begin.
  residenceWall(f,[-8.2,-6.2],[-8.2,20.62],base,top,{endPier:2.7});
  residenceWall(f,[-8.2,20.62],[-18.25,20.62],base,top);
  residenceWall(f,[-21.6,13.0],[-21.6,-19.7],base,top);
  // Full-height glazed stair corner at the south end of Messenger, visible in
  // both Gensler exterior photographs, capped with a flat charcoal fascia.
  curtain(f,[-21.6,20.62],[-18.25,20.62],.22,19.65,{bay:1.12,levels:[3.1,6.3,9.7,13.1,16.5]});
  curtain(f,[-21.6,13.0],[-21.6,20.62],.22,19.65,{bay:1.26,levels:[3.1,6.3,9.7,13.1,16.5]});
  f.block(-19.92,20.02,20.61,3.5,.92,.22,'metal','#404a4e');

  // Bronze-toned soffit panels under the cantilever; this underside is an
  // important visible void, not a second ground-to-roof brick tower.
  f.block(23.5,9.95,-12.95,3.4,.16,13.5,'masonry','#b5a18a');
  for(let v=-18.5;v<-6.2;v+=1.35)f.block(23.5,9.85,v,3.4,.025,.025,'metal','#736957');

  // Mezzanine and structural supports are exterior-visible silhouettes only.
  // The front double-height volume remains open instead of a bright full slab.
  f.block(-15,4.25,0,12.5,.22,38,'masonry',SLAB);
  f.block(5.8,4.25,-12.6,28.8,.22,12.5,'masonry',SLAB);
  for(const u of [-17.5,-9.3,1.6,12.0])for(const v of [-14.2,-3.5,15.0]){
    if(u>-.1&&v===15.0)continue;
    f.block(u,4.95,v,.30,9.6,.30,'metal','#5b6261');
  }
  // A recessed rear wall, tables and timber room partitions give the glazing
  // depth. They do not turn the unbuilt interiors into an enterable space.
  f.block(-7.4,2.1,-12,18.5,3.8,.22,'masonry','#c6b49a');
  for(let u=-3.7;u<12;u+=4.6){
    f.block(u,.92,10.2,2.7,.12,1.1,'masonry','#bba184');
    for(const du of [-1.0,1.0])f.block(u+du,.46,10.2,.08,.86,.7,'metal','#3d4548');
  }
  for(let u=-5;u<16;u+=3.2)f.block(u,8.98,15.1,.22,.18,9.2,'metal','#6d7575');
  // Low concrete plinth and the offset charcoal entrance marker.
  f.block(6.8,.13,20.68,30.3,.26,.28,'metal','#495459');
  f.block(21.8,.13,7.2,.28,.26,27.3,'metal','#495459');
  f.block(-7.3,2.32,20.79,1.45,4.45,.24,'metal','#4f5a5e');
  return {trianglesBudget:20000,source:'Gensler Studio exterior 01/02/08; WPI/OSM measured rings',ground};
}

export const studioReview={
  target:[-65.0,9.8,-34.0],
  views:[
    {name:'User photo south-east plaza',position:[-47.5,2.2,-1.2],target:[-69.5,10.3,-40.0]},
    {name:'Gensler west stair corner',position:[-137.5,2.2,11.0],target:[-75.0,10.5,-38.0]},
    {name:'Curtain wall corner detail',position:[-44.5,2.2,-7.9],target:[-62.0,5.8,-24.0]},
  ],
};
