import {box,quad,beam,prism} from './realism-kit.js';

// Photo reconstruction of the completed 2022 building. 2021 LiDAR was captured
// during construction, so it supplies site evidence, not the finished roofline.
const ORIGIN=[150,30],U=[.9895,.1445],V=[-.1445,.9895];
const GRAY='#777777',LIGHT='#a8a9a6',FRAME='#777f83',DARK='#2d363a';
const GLASS=['#a9c9d9','#92b7cb','#9bbccf','#b4ccd6'];
const point=(u,v,y=0)=>[ORIGIN[0]+U[0]*u+V[0]*v,y,ORIGIN[1]+U[1]*u+V[1]*v];
const local=p=>[(p[0]-150)*U[0]+(p[1]-30)*U[1],(p[0]-150)*V[0]+(p[1]-30)*V[1]];
const worldRing=p=>p.map(([u,v])=>{const a=point(u,v);return [a[0],a[2]];});
function clip(points,axis,value,less=true){
  const out=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],da=(a[axis]-value)*(less?1:-1),db=(b[axis]-value)*(less?1:-1);
    if(da<=0)out.push(a);
    if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }
  return out;
}

export function buildUnityHall(ctx,b,data){
  const g=b.ground||0,p=b.points.map(local),main=clip(p,0,-20.74,false);
  const north=clip(main,1,-4.1),south=clip(main,1,-4.1,false);
  const bridge=clip(p,0,-20.74);
  // All elevations are metres above the lower street base. The west entrance
  // sits on the hillside at upper-campus level, not down at the street floor.
  const lowTop=14.7,highTop=20.8,bridgeBase=12.7,roofPeak=21.0;
  function B(u,v,y,w,h,d,surface='masonry',color=GRAY,angle=0,kind=1){
    const q=point(u,v,g+y);box(ctx,q[0],q[1],q[2],w,h,d,surface,color,-Math.atan2(U[1],U[0])-angle,kind);
  }
  function Q(points,surface,color,kind=0){quad(ctx,points.map(([u,v,y])=>point(u,v,g+y)),surface,color,kind);}
  function P(points,y,h,surface='masonry',color='#a2a29b',kind=0){if(points.length>=3)prism(ctx,worldRing(points),g+y,h,surface,color,kind);}
  function curtain(a,c,bottom,top,{bays=2,rows=1,normal=[0,0],recess=0}={}){
    const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz),angle=Math.atan2(dz,dx);
    for(let ix=0;ix<bays;ix++)for(let iy=0;iy<rows;iy++){
      const t0=(ix+.01)/bays,t1=(ix+.99)/bays,y0=bottom+(iy+.01)*(top-bottom)/rows,y1=bottom+(iy+.99)*(top-bottom)/rows;
      const left=[a[0]+dx*t0+normal[0]*recess,a[1]+dz*t0+normal[1]*recess],right=[a[0]+dx*t1+normal[0]*recess,a[1]+dz*t1+normal[1]*recess];
      Q([[...left,y0],[...left,y1],[...right,y1],[...right,y0]],'glass',GLASS[(ix+iy*3)%GLASS.length],y0>3.5?1:0);
    }
    for(let i=0;i<=bays;i++)B(a[0]+dx*i/bays,a[1]+dz*i/bays,(top+bottom)/2,.065,top-bottom+.10,.15,'metal',FRAME,angle,0);
    for(let i=0;i<=rows;i++)B((a[0]+c[0])/2,(a[1]+c[1])/2,bottom+(top-bottom)*i/rows,length+.06,.055,.16,'metal',FRAME,angle,0);
  }
  function window(a,dir,n,start,width,bottom,height,phase){
    const u=a[0]+dir[0]*(start+width/2),v=a[1]+dir[1]*(start+width/2),angle=Math.atan2(dir[1],dir[0]);
    // Real openings: side returns are the neighbouring masonry panels. The
    // backing is inside the room, the blue pane 16cm behind the wall face.
    B(u-n[0]*.72,v-n[1]*.72,bottom+height/2,width+.06,height+.06,.05,'metal','#343c40',angle,0);
    B(u-n[0]*.16,v-n[1]*.16,bottom+height/2,width-.07,height-.07,.045,'glass',GLASS[phase%4],angle,bottom>3.5?1:0);
    for(const x of [-1,1])B(u+dir[0]*x*(width/2-.025),v+dir[1]*x*(width/2-.025),bottom+height/2,.055,height+.045,.25,'metal',FRAME,angle,0);
    for(const y of [bottom, bottom+height])B(u,v,y,width+.08,.06,.28,'metal',FRAME,angle,0);
    if(height>3.2)for(let y=bottom+3.65;y<bottom+height-.4;y+=3.65)B(u-n[0]*.10,v-n[1]*.10,y,width,.055,.14,'metal',FRAME,angle,0);
    B(u+n[0]*.05,v+n[1]*.05,bottom-.08,width+.18,.085,.38,'metal','#929799',angle,0);
  }
  function punched(a,c,bottom,top,{bays=8,levels=4,normal=[0,1],phase=0}={}){
    const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz),dir=[dx/length,dz/length],angle=Math.atan2(dz,dx),pitch=length/bays;
    if(length<1.5){B((a[0]+c[0])/2,(a[1]+c[1])/2,(bottom+top)/2,length,top-bottom,.32,'masonry',GRAY,angle);return;}
    const holes=[];
    const cell=(left,right,y0,y1)=>{
      const p0=[a[0]+dir[0]*left,a[1]+dir[1]*left,y0],p1=[a[0]+dir[0]*left,a[1]+dir[1]*left,y1];
      const p2=[a[0]+dir[0]*right,a[1]+dir[1]*right,y1],p3=[a[0]+dir[0]*right,a[1]+dir[1]*right,y0];
      const winding=dir[1]*normal[0]-dir[0]*normal[1];
      Q(winding>0?[p3,p0,p1,p2]:[p0,p3,p2,p1],'masonry',GRAY,1);
    };
    for(let col=0;col<bays;col++){
      const w=Math.min(1.32,pitch*.37)*(col%4===1?.72:1);
      // Tall two-storey slots interrupt the regular small classroom windows.
      const tall=(col+phase)%5===2;
      for(let row=0;row<levels;row++){
        if(tall&&row===2)continue;
        const h=tall&&row===1?6.05:2.22;
        const y=bottom+.63+row*(top-bottom)/levels;
        if(y+h>top-.3)continue;
        holes.push({x:(col+.5)*pitch-w/2,w,y,h,phase:col+row+phase});
      }
    }
    const cuts=[0,length,...holes.flatMap(h=>[h.x,h.x+h.w])].sort((a,b)=>a-b);
    for(let i=0;i<cuts.length-1;i++){
      const left=cuts[i],right=cuts[i+1];if(right-left<.001)continue;
      const middle=(left+right)/2,open=holes.filter(h=>middle>h.x-.001&&middle<h.x+h.w+.001).sort((a,b)=>a.y-b.y);
      let y=bottom;
      for(const h of [...open,{y:top,h:0}]){
        if(h.y>y+.01)cell(left,right,y,h.y);
        y=Math.max(y,h.y+h.h);
      }
    }
    for(const h of holes)window(a,dir,normal,h.x,h.w,h.y,h.h,h.phase);
    B((a[0]+c[0])/2,(a[1]+c[1])/2,top+.10,length+.05,.20,.43,'metal','#686d70',angle,0);
    // Long expansion joints subdivide the gray masonry into architectural bays.
    for(let i=3;i<bays;i+=4){const t=i/bays;B(a[0]+dx*t+normal[0]*.17,a[1]+dz*t+normal[1]*.17,(top+bottom)/2,.022,top-bottom,.012,'metal','#454a4d',angle,0);}
  }

  // Slabs make the curtain-wall volumes physically hollow and establish the
  // visible floor lines. There is deliberately no solid full-height extrusion.
  for(const y of [0,3.45,7.2,10.95,14.7,18.45,highTop])P(north,y,.19,'masonry',y===highTop?'#868b8c':'#b6b7b0');
  for(const y of [0,3.45,7.2,10.95,14.7])P(south,y,.19,'masonry',y===14.7?'#8b9090':'#b6b7b0');
  // Looking west from Boynton Street, south is on the left: the actual
  // low-left / high-right photograph therefore means low south, high north.
  punched([-20.74,-16.3],[38.05,-16.3],3.45,highTop,{bays:15,levels:4,normal:[0,-1],phase:1});
  punched([-20.74,15.3],[31.88,15.3],3.45,lowTop,{bays:14,levels:3,normal:[0,1],phase:2});
  punched([-20.74,-16.3],[-20.74,-4.1],3.45,highTop,{bays:3,levels:4,normal:[-1,0],phase:3});
  punched([-20.74,10.3],[-20.74,15.3],3.45,lowTop,{bays:2,levels:3,normal:[-1,0],phase:1});
  // The face above the lower wing is set back, rather than a single tall slab.
  curtain([-20.74,-4.1],[37.95,-4.1],lowTop+.18,roofPeak,{bays:24,rows:2});
  // Street frontage: low gray wing, full-height glazed entry/stair seam, tall
  // right-hand mass and the genuine notches in the measured footprint.
  punched([38.05,-16.3],[38.05,-7.4],3.45,highTop,{bays:3,levels:4,normal:[1,0],phase:1});
  curtain([38.05,-7.4],[38.05,-1.55],.15,roofPeak,{bays:3,rows:10});
  punched([38.05,-1.55],[38.05,1.7],3.45,lowTop,{bays:1,levels:3,normal:[1,0],phase:0});
  punched([38.05,1.7],[36.33,1.7],3.45,lowTop,{bays:1,levels:3,normal:[0,1],phase:2});
  punched([36.33,1.7],[36.33,5.45],3.45,lowTop,{bays:1,levels:3,normal:[1,0],phase:0});
  punched([36.33,5.45],[31.88,7.06],3.45,lowTop,{bays:1,levels:3,normal:[.35,.94],phase:1});
  punched([31.88,7.06],[31.88,15.3],3.45,lowTop,{bays:2,levels:3,normal:[1,0],phase:2});
  // An internal circulation core several metres behind the street glass.
  // It prevents viewing unrelated campus buildings through the entire shell.
  B(34.4,-4.5,11.2,1.0,16.2,4.9,'masonry','#3d4d55',0,0);

  // Transparent ground storey with substantial inset columns and actual doors.
  curtain([-20.74,-16.3],[38.05,-16.3],.18,3.40,{bays:23,rows:1});
  curtain([-20.74,15.3],[31.88,15.3],.18,3.40,{bays:21,rows:1});
  curtain([38.05,-16.3],[38.05,-7.4],.18,3.40,{bays:4,rows:1});
  curtain([31.88,7.06],[31.88,15.3],.18,3.40,{bays:4,rows:1});
  for(const u of [-17,-9,-1,7,15,23,30])for(const v of [-13.7,12.5])B(u,v,1.65,.42,3.3,.42,'masonry','#babbb3',0,0);
  curtain([38.17,-6.0],[38.17,-2.9],.1,2.95,{bays:2,rows:1});
  B(38.8,-4.5,3.1,1.7,.17,6.6,'metal','#6e7579',0,0);
  for(let i=0;i<4;i++)B(40.15+i*.58,-4.5,.14-i*.10,1.16,.20+i*.02,6.9,'masonry','#b1b2a9',0,0);

  // The roof monitor is an inclined glass band, not a generic gable or flat lid.
  // The north edge reaches the high mass; the south edge meets the low wing.
  curtain([-20.74,15.3],[31.88,15.3],lowTop,lowTop+.55,{bays:25,rows:1});
  Q([[38.05,-4.1,roofPeak],[-20.74,-4.1,roofPeak],[-20.74,15.3,lowTop+.55],[31.88,15.3,lowTop+.55]],'metal','#7a8287');
  Q([[38.05,-4.1,lowTop],[31.88,15.3,lowTop],[31.88,15.3,lowTop+.55],[38.05,-4.1,roofPeak]],'glass','#a2c1d1',1);
  beam(ctx,point(38.05,-4.1,g+roofPeak),point(31.88,15.3,g+lowTop+.55),.055,.09,'metal',FRAME);
  for(let u=-20.74;u<31.88;u+=2.18)beam(ctx,point(u,-4.1,g+roofPeak+.05),point(u,15.3,g+lowTop+.60),.045,.07,'metal','#abb1b1');

  // West connector: two glazed levels, gold-toned soffit, clear space beneath.
  P(bridge,bridgeBase,.22,'metal','#9d8c63');P(bridge,16.0,.16,'masonry','#b7b9b3');P(bridge,19.45,.18,'metal','#818a8d');
  curtain([-42.35,-4.1],[-20.74,-4.1],bridgeBase+.22,19.45,{bays:9,rows:2});
  curtain([-42.35,10.3],[-20.74,11.65],bridgeBase+.22,19.45,{bays:9,rows:2});
  curtain([-42.35,-4.1],[-42.35,10.3],bridgeBase+.22,19.45,{bays:6,rows:2});
  // Photographed horizontal brise-soleil wraps the two exposed bridge edges.
  for(let i=0;i<29;i++){
    const y=bridgeBase+.2+i*.235;
    B(-31.55,10.85,y,21.7,.055,.38,'metal','#a6adb0',Math.atan2(1.35,21.61),0);
    B(-42.58,3.05,y,14.5,.055,.38,'metal','#a6adb0',Math.PI/2,0);
  }
  for(let u=-41;u<-20.74;u+=3.1)B(u,10.85,16.2,.075,6.7,.52,'metal','#899296',0,0);
  // A real thin louvered canopy shelters the upper-campus approach.
  B(-37.2,12.3,19.9,11.4,.28,6.0,'metal','#8a9397',0,0);
  for(let u=-42.6;u<-31.5;u+=.40)B(u,12.3,19.96,.055,.12,6.0,'metal','#bbc0bd',0,0);
  for(const u of [-41.8,-32.6])B(u,14.4,16.2,.18,7.2,.18,'metal','#a7adad',0,0);

  // Surface relief in the photographed screen-brick panels is small, repeated
  // geometry, rather than a uniform gray wall with arbitrary square windows.
  for(const [u,v,n] of [[38.22,-12.9,14],[31.99,12.2,17]])for(let row=0;row<n;row++)for(let col=0;col<6;col++){
    B(u,v+(col-2.5)*.22,1.0+row*.13,.08,.075,.14,'masonry',row%2?'#858481':'#92908a',0,1);
  }

  // Legible metal letters on the street-side masonry, built as strokes.
  const glyphs={U:[[0,1,0,0],[0,0,1,0],[1,0,1,1]],N:[[0,0,0,1],[0,1,1,0],[1,0,1,1]],I:[[.5,0,.5,1],[.15,0,.85,0],[.15,1,.85,1]],T:[[0,1,1,1],[.5,1,.5,0]],Y:[[0,1,.5,.5],[1,1,.5,.5],[.5,.5,.5,0]],H:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],A:[[0,0,.5,1],[.5,1,1,0],[.2,.4,.8,.4]],L:[[0,1,0,0],[0,0,1,0]]};
  let cursor=8.5;
  for(const char of 'UNITY HALL'){
    if(char===' '){cursor+=.18;continue;}
    for(const [x0,y0,x1,y1] of glyphs[char])beam(ctx,point(32.08,cursor+x0*.23,g+2.55+y0*.40),point(32.08,cursor+x1*.23,g+2.55+y1*.40),.035,.035,'metal','#e6e6df');
    cursor+=.32;
  }
}

export const unityReview={
  target:[157,10,29],
  views:[
    {name:'Street glass spine',position:[212,2.1,25],target:[187,11,28]},
    {name:'Southeast corner',position:[219,2.1,84],target:[157,11,33]},
    {name:'Upper-campus bridge',position:[83,18,54],target:[117,16.4,35]},
  ],
};
