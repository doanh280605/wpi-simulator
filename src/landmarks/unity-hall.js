import * as THREE from '../../vendor/three.module.js';
import L from './unity-layout.json' with {type:'json'};
import S from '../../data/unity/source-layout.json' with {type:'json'};
import {compileWallFace} from '../building-pipeline/compiler.js';
const U=L.u,V=L.v,O=L.origin;
export const unityLayout=L;
export const unityPoint=(u,v,y=0)=>[O[0]+U[0]*u+V[0]*v,y,O[1]+U[1]*u+V[1]*v];
const local=p=>[(p[0]-O[0])*U[0]+(p[1]-O[1])*U[1],(p[0]-O[0])*V[0]+(p[1]-O[1])*V[1]];
function clip(p,axis,value,less=true){const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=(a[axis]-value)*(less?1:-1),db=(b[axis]-value)*(less?1:-1);if(da<=0)out.push(a);if(da*db<0){const t=da/(da-db);out.push(a.map((v,j)=>v+(b[j]-v)*t));}}return out;}
const mat=(name,color)=>Object.assign(new THREE.MeshStandardMaterial({color,roughness:.82,metalness:0,side:THREE.FrontSide}),{name:'Unity plain / '+name});
export const unityPlainMaterials={wall:mat('warm charcoal-brown brick','#66564c'),unknown:mat('provisional masonry enclosure','#66564c'),glass:Object.assign(mat('blue reflective glazing','#7896a5'),{roughness:.16,metalness:.20}),frame:Object.assign(mat('silver aluminum','#c4c9c7'),{roughness:.31,metalness:.30}),roof:mat('roof plates','#7b8184'),screen:Object.assign(mat('aluminum louvers','#aeb8bb'),{roughness:.35,metalness:.5}),soffit:mat('dark source-observed connector underside','#504b43'),paving:mat('entry paving','#b0aea2'),siteConcrete:mat('warm concrete','#a9a596'),wood:mat('warm timber seats','#a95e30'),steel:mat('charcoal furniture frame','#3c4241'),mulch:mat('planting soil','#51422f'),canopyGlass:Object.assign(mat('canopy glass panels','#a3d1de'),{roughness:.12,metalness:.18,transparent:true,opacity:.43,depthWrite:false}),clear:Object.assign(mat('vestibule side glass','#90b7c7'),{transparent:true,opacity:.20,depthWrite:false})};
unityPlainMaterials.spandrel=mat('observed dark floor edge behind glazing','#46545b');

export function buildUnityHall(ctx,b,data,options={}){
 const GS=L.glazing?.vSouth??5.45,GN=L.glazing?.vNorth??1.7,GU=L.glazing?.upperFrontU??36.33;
 const low=b.unityLevels?.lower??L.levels.lowerNAVD88-169.00696547734486;
 const upper=b.unityLevels?.upper??L.levels.upperNAVD88-169.00696547734486;
 const roofLow=low+L.levels.lowRoofAboveLower,roofHigh=low+(options.mainRoofAboveLower??L.levels.highRoofAboveLower);
 const connectorHeight=options.connectorHeight??L.connector.primaryHeightEstimate;
 const roofBridge=upper+connectorHeight;
 const foundation=Math.min(b.foundationBottom??low-.5,low-.5),th=L.levels.wallThickness;
 const T=new THREE.Matrix4().makeRotationY(-Math.atan2(U[1],U[0]));T.setPosition(O[0],0,O[1]);
 const add=(g,s,id)=>{g.applyMatrix4(T);g.computeVertexNormals();g.userData.feature=id;ctx.add(g,unityPlainMaterials[s]);};
 function box(u,v,y,w,h,d,s='wall',id='',angle=0,wallUV=null){if(w<=0||h<=0||d<=0)return;const g=new THREE.BoxGeometry(w,h,d);g.rotateY(-angle);g.translate(u,y,v);
  if(wallUV){const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,{a,du,dv,normal}=wallUV;
   for(let i=0;i<p.count;i++){const x=p.getX(i)-a[0],z=p.getZ(i)-a[1],along=x*du+z*dv,depth=-(x*normal[0]+z*normal[1]),side=n.getX(i)*du+n.getZ(i)*dv;
    // One metre-space phase for the complete wall, including every split cell.
    // Reveal faces wrap the same course around their actual 0.30 m depth.
    uv.setXY(i,along+(Math.abs(side)>.5?Math.sign(side)*depth:0),p.getY(i)-low);
   }g.userData.metricUV={face:id,origin:a,axis:[du,dv],verticalOrigin:low,revealWrap:true};}
  add(g,s,id);}
 function quad(p,s,id,reverse=false){let q=reverse?p.slice().reverse():p;const a=q[0],arr=[];for(let i=1;i+1<q.length;i++)arr.push(...a,...q[i],...q[i+1]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));add(g,s,id);}
 function cap(p,y,s,id,down=false){if(p.length<3)return;const sh=new THREE.Shape(p.map(([u,v])=>new THREE.Vector2(u,-v))),g=new THREE.ShapeGeometry(sh);g.rotateX(-Math.PI/2);g.translate(0,y,0);if(down){const pos=g.attributes.position;let ix=g.index;if(ix)for(let i=0;i<ix.count;i+=3){const a=ix.getX(i);ix.setX(i,ix.getX(i+2));ix.setX(i+2,a);}else for(let i=0;i<pos.count;i+=3){const a=[pos.getX(i),pos.getY(i),pos.getZ(i)];pos.setXYZ(i,pos.getX(i+2),pos.getY(i+2),pos.getZ(i+2));pos.setXYZ(i+2,...a);}}add(g,s,id);}
 function panel(a,c,bottom,top,normal,holes=[],id='',surface='wall'){
  const profile=id==='M03-W-north'?L.westReturn.texturedPiers:id==='M01'?L.streetHigh.texturedPiers:null;
  const relief=profile?{...profile,bottom:profile.yAboveLower?low+profile.yAboveLower[0]:low+3,top:profile.yAboveLower?low+profile.yAboveLower[1]:top,spans:profile.vSpans?profile.vSpans.map(([l,r])=>[l+16.3,r+16.3]):holes.filter(h=>profile.openingColumnIds.includes(h.id)).map(h=>[h.x-profile.margin,h.x+h.w+profile.margin])}:null;
  for(const {geometry,material} of compileWallFace({relief,id,a,b:c,bottom,top,normal,openings:holes,thickness:th,recess:L.levels.windowRecess,wall:surface,glass:id==='E01-south-cheek'?'clear':'glass',verticalOrigin:low}))add(geometry,material,id);
  const dx=c[0]-a[0],dv=c[1]-a[1],len=Math.hypot(dx,dv),du=dx/len,dv1=dv/len,angle=Math.atan2(dv,dx);
  for(const h of holes)if(h.id==='W01'||h.id==='W02'){
   const u=a[0]+du*(h.x+h.w/2),v=a[1]+dv1*(h.x+h.w/2);
   for(const y of [8.9,12.8,16.7].map(y=>low+y).filter(y=>y>h.y+.2&&y<h.y+h.h-.2)){
    box(u-normal[0]*.16,v-normal[1]*.16,y,h.w,.24,.055,'spandrel',h.id+'-floor-edge',angle);
    box(u-normal[0]*.15,v-normal[1]*.15,y+.20,h.w,.065,.08,'frame',h.id+'-transom',angle);
   }
  }
 }
 function glass(a,c,y0,y1,normal,id,verticalAxes=[],horizontalAxes=[]){
  const dx=c[0]-a[0],dv=c[1]-a[1],len=Math.hypot(dx,dv),angle=Math.atan2(dv,dx);
  panel(a,c,y0,y1,normal,[{x:0,w:len,y:y0,h:y1-y0,id}],id);
  for(const t of verticalAxes)box(a[0]+dx*t,a[1]+dv*t,(y0+y1)/2,.07,y1-y0,.12,'frame',id,angle);
  for(const y of horizontalAxes){
   box((a[0]+c[0])/2,(a[1]+c[1])/2,y,len,.07,.12,'frame',id,angle);
   if(id==='G01-front'||id==='G01-south-return')box((a[0]+c[0])/2-normal[0]*.16,(a[1]+c[1])/2-normal[1]*.16,y-.17,len,.34,.05,'spandrel',id+'-observed-floor-edge',angle);
  }
 }
 const p=b.points.map(local),main=clip(p,0,-20.74,false),link=clip(p,0,-20.74);
 // Entire roof and base footprints retain original OSM vertices.
 cap(main,foundation,'wall','foundation');
 cap(clip(main,1,GN),roofHigh,'roof','R01-north-high');
 cap(clip(main,1,GN,false),roofLow,'roof','R01-south-low');
 cap(L.upperRoofPlanUV,roofBridge,'roof','R02-polygon-glass-roof');
 const high=L.streetHigh,lowFace=L.streetLow;
 panel(high.a,high.b,low+3,roofHigh,high.normal,high.openings.map(h=>({id:h.id,x:high.a[1]-h.v[1],w:h.v[1]-h.v[0],y:low+h.y[0],h:h.y[1]-h.y[0]})),'M01');
 // Sign pier is opaque; N13 shows the remaining NE base glazed around the corner.
 panel(high.a,[38.08,-3.0],foundation,low+3,high.normal,[],'M01-sign-pier');
 glass([38.08,-3.0],high.b,low,low+3,high.normal,'M01-NE-storefront',[.2,.4,.6,.8],[]);
 panel(lowFace.a,lowFace.b,low+3,roofLow,[1,0],lowFace.openings.map(h=>({id:h.id,x:lowFace.a[1]-h.v[1],w:h.v[1]-h.v[0],y:low+h.y[0],h:h.y[1]-h.y[0]})),'M02');
 glass(lowFace.a,lowFace.b,low,low+3,[1,0],'M02-storefront',[.2,.4,.6,.8],[low+.45]);
 // Source aerial roof polygon: east front, diagonal plan turn, long south edge.
 glass([GU,GS],[GU,GN],low+3,roofBridge,[1,0],'G01-front',[.33,.66],[low+5,low+8.9,low+12.8,low+16.7,low+20.3]);
 panel([38.115,GN],[GU,GN],foundation,roofHigh,[0,1],[],'M01-south-return');
 glass([31.884,7.057],[GU,GS],low+3,roofLow,[.34,.94],'G01-south-return',[.5],[low+8.9,low+12.8]);
 const k=[13.7,12.9],ws=L.upperRoofPlanUV.at(-1),split=-20.74,t=(split-ws[0])/(k[0]-ws[0]),join=[split,ws[1]+(k[1]-ws[1])*t];
 const moduleAxes=(a,c,spacing)=>{const n=Math.max(1,Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])/spacing));return Array.from({length:n-1},(_,i)=>(i+1)/n);};
 glass(join,k,roofLow,roofBridge,[0,1],'G02-long-south-edge',moduleAxes(join,k,1.5),[]);
 glass(k,[GU,GS],roofLow,roofBridge,[.31,.95],'G03-diagonal-plan-return',moduleAxes(k,[GU,GS],1.5),[]);
 if(roofBridge>roofHigh)panel([-20.74,GN],[GU,GN],roofHigh,roofBridge,[0,-1],[],'G04-north-upper-closure-estimated','unknown');
 if(roofBridge>roofHigh)panel([-20.74,-4.055],[-20.74,GN],roofHigh,roofBridge,[1,0],[],'G05-west-roof-step-closure-estimated','unknown');
 // The user selected the same regular window module on opposite long faces.
 // Keep each source opening's horizontal centre, head and ID; perspective-
 // distorted photo measurements remain intact in the source layout.
 const windowModule=L.integrationFeedback.westWindowGrid;
 const regularWindow=h=>{const center=(h.u[0]+h.u[1])/2;return {...h,u:[center-windowModule.width/2,center+windowModule.width/2],y:[h.y[1]-windowModule.height,h.y[1]]};};
 const southH=L.southSide.openings.map(regularWindow).map(h=>({id:h.id,x:h.u[0]+20.74,w:h.u[1]-h.u[0],y:low+h.y[0],h:h.y[1]-h.y[0]}));
 const band=L.southSide.glassBand,sideSill=L.southSide.sillNAVD88Estimate-L.levels.lowerNAVD88+low;
 southH.push({id:'G-S-full-height',x:band.u[0]+20.74,w:band.u[1]-band.u[0],y:sideSill,h:low+band.y[1]-sideSill});
 panel([-20.74,15.3],[31.884,15.3],foundation,roofLow,[0,1],southH,'M03-S','unknown');
 const sd=L.southSide.door,sdu=(sd.u[0]+sd.u[1])/2,sdw=sd.u[1]-sd.u[0],sdh=sd.y[1]-sd.y[0];
 for(const u of [sd.u[0],sdu,sd.u[1]])box(u,15.31,sideSill+sdh/2,.07,sdh,.10,'frame','E03-side-door');
 box(sdu,15.31,sideSill+sdh,sdw,.07,.10,'frame','E03-side-door');
 // Finished E03 apron unresolved: no invented metre-high step or route shift.
 for(const y of [low+8.6,low+12.8])box((band.u[0]+band.u[1])/2,15.31,y,band.u[1]-band.u[0],.08,.1,'frame','G-S-floor-bands');
 const northH=L.northSide.openings.map(h=>h.id==='GN01'?h:regularWindow(h)).map(h=>({id:h.id,x:h.u[0]+20.74,w:h.u[1]-h.u[0],y:low+h.y[0],h:h.y[1]-h.y[0]}));
 panel([-20.74,-16.33],[38.075,-16.33],low+3,roofHigh,[0,-1],northH,'M03-N','unknown');
 panel([-20.74,-16.33],[29,-16.33],foundation,low+3,[0,-1],[],'M03-N-base-unknown','unknown');
 glass([29,-16.33],[38.075,-16.33],low,low+3,[0,-1],'N-NE-storefront',[.2,.4,.6,.8],[]);
 const ng=L.northSide.openings.find(h=>h.id==='GN01');if(ng){const len=ng.u[1]-ng.u[0],yy=ng.y[1]-ng.y[0];for(const t of [.2,.4,.6,.8])box(ng.u[0]+len*t,-16.35,low+(ng.y[0]+ng.y[1])/2,.06,yy,.1,'frame','GN01-major-mullions');for(const t of [.25,.5,.75])box((ng.u[0]+ng.u[1])/2,-16.35,low+ng.y[0]+yy*t,len,.07,.1,'frame','GN01-major-floor-bands');}
 // Two partial construction-source return openings; no borrowed context bays.
 const under=L.belowBridge,underBottom=low+under.bottomAboveLower,underTop=upper+under.topRelativeUpper;
 const westH=[...S.westReturnOpenings.filter(h=>!L.integrationFeedback?.excludeConstructionOnlyBelowGrade?.includes(h.id)),...L.westReturn.south].map(h=>({id:h.id,x:h.v[0]-GN,w:h.v[1]-h.v[0],y:low+h.y[0],h:h.y[1]-h.y[0]}));
 const westNorth=L.westReturn.north.map(h=>({id:h.id,x:h.v[0]+16.3,w:h.v[1]-h.v[0],y:low+h.y[0],h:h.y[1]-h.y[0]}));
 westNorth.push({id:under.id+'-north',x:under.v[0]+16.3,w:GN-under.v[0],y:underBottom,h:underTop-underBottom});
 westH.splice(0,westH.length,...westH.filter(h=>h.x>=under.v[1]-GN));
 westH.push({id:under.id+'-south',x:0,w:under.v[1]-GN,y:underBottom,h:underTop-underBottom});
 panel([-20.74,-16.3],[-20.74,GN],foundation,roofHigh,[-1,0],westNorth,'M03-W-north','unknown');
 const roofScreen=L.westReturn.roofScreen;
 for(let v=roofScreen.v[0];v<=roofScreen.v[1];v+=roofScreen.pitch)box(-20.74+roofScreen.backset,v,roofHigh+roofScreen.height/2,roofScreen.depth,roofScreen.height,roofScreen.finWidth,'screen',roofScreen.id);
 for(const y of [roofHigh+.04,roofHigh+roofScreen.height-.04])box(-20.74+roofScreen.backset,(roofScreen.v[0]+roofScreen.v[1])/2,y,.1,.08,roofScreen.v[1]-roofScreen.v[0],'screen',roofScreen.id+'-rail');
 panel([-20.74,GN],[-20.74,15.3],foundation,roofLow,[-1,0],westH,'M03-W-south','unknown');
 const floorDivision=underBottom+(underTop-underBottom)*under.floorDivisionFraction;
 box(under.u-.04,(under.v[0]+under.v[1])/2,floorDivision,.12,.22,under.v[1]-under.v[0],'spandrel',under.id+'-single-floor-division');
 // Observed narrow curtain-wall mullions are distinct from the one floor band.
 for(let v=under.v[0]+1.5;v<under.v[1]-.1;v+=1.5)box(under.u-.04,v,(underBottom+underTop)/2,.10,underTop-underBottom,.055,'frame',under.id+'-mullion');
 glass([-20.74,GN],join,roofLow,roofBridge,[-1,0],'G02-west-upper',[.4,.8],[]);
 // Recess doors stay at the source corridor endpoint. Broad apron is a separate
 // estimated pavement extent; the OSM centerline and historic terrain stay exact.
 const door=local(b.unityLevels?.lowerDoor??[181.0909,37.6372]),dw=L.lowerRecess.width;
 const baseSouth=5.448;
 panel([door[0],baseSouth],[door[0],GN],low,low+3,[1,0],[{id:'E01-door',x:baseSouth-(door[1]+dw/2),w:dw,y:low,h:2.65}],'E01-rear');
 box(door[0]+.02,door[1],low+1.325,.07,2.65,.12,'frame','E01-door-leaves',Math.PI/2);
 box(door[0]+.02,door[1],low+2.2,dw,.07,.12,'frame','E01-door-transom',Math.PI/2);
 panel([door[0],GN],[36.335,GN],foundation,low+3,[0,-1],[],'E01-north-cheek');
 glass([door[0],baseSouth],[36.328,baseSouth],low,low+3,[0,1],'E01-south-cheek',[.5],[]);
 glass([31.884,7.057],[36.328,baseSouth],low,low+3,[.34,.94],'E01-storefront-return',[.5],[]);
 const recess=[[door[0],GN],[GU,GN],[GU,GS],[door[0],GS]];
 if(options.groundHeight){
  const fy=(u,v)=>{const p=unityPoint(u,v);return Math.max(low+.008,options.groundHeight(p[0],p[2])+.065);};
  for(let u=door[0]-.3;u<L.lowerRecess.apronUMax;u+=.4)for(let v=GN-.8;v<10;v+=.4){const r=Math.min(L.lowerRecess.apronUMax,u+.4),z=Math.min(10,v+.4);quad([[u,fy(u,v),v],[u,fy(u,z),z],[r,fy(r,z),z],[r,fy(r,v),v]],'paving','E01-native-apron');}
 }else cap(recess,low+.003,'paving','E01-apron');
 cap(recess,low+3,'roof','E01-soffit',true);
 // Suspended link: closed roof/floor and an actual downward visible underside.
 cap(link,upper,'roof','C01-floor');cap(link,upper-.22,'soffit','C05-underside',true);
 const upperLink=clip(L.upperRoofPlanUV,0,-20.74);
 for(let i=0;i<upperLink.length;i++){const a=upperLink[i],c=upperLink[(i+1)%upperLink.length];if(a[0]>-20.8&&c[0]>-20.8)continue;const dx=c[0]-a[0],dv=c[1]-a[1],len=Math.hypot(dx,dv),north=Math.abs(dv)<.15&&a[1]<-3.8;
  const isWest=Math.abs(dx)<.2&&(a[0]+c[0])/2<-42;
  const axes=north?[363,417,507,600,689,781,870,962,1054,1145,1235,1328,1398,1490,1586,1611].map(x=>L.connector.uMax-(x-363)/1248*(L.connector.uMax-L.connector.uMin)).map(u=>(u-a[0])/dx):isWest?L.westPavilion.mullionAxes.v.map(v=>(v-a[1])/dv):moduleAxes(a,c,1.35);
  glass(a,c,upper,roofBridge,[dv/len,-dx/len],'C01-glass',axes.filter(t=>t>.01&&t<.99),[upper+connectorHeight*.5]);}
 const C=L.connector;
 function louvers(u0,u1,v,y0,y1,id,west=false){for(let y=y0+.035;y<y1;y+=.105)west?box(v,(u0+u1)/2,y,.11,.055,u1-u0,'screen',id):box((u0+u1)/2,v,y,u1-u0,.055,.11,'screen',id);}
 for(const [af,zf]of C.screenHeightFractions)louvers(C.screenU[0],C.screenU[1],C.vNorth-.08,upper+af*connectorHeight,upper+zf*connectorHeight,'C02-C04');
 const screenBottom=C.screenHeightFractions[0][1],screenTop=C.screenHeightFractions[1][0];
 for(const [l,r]of [[C.screenU[0],C.middleClearU[0]],[C.middleClearU[1],C.screenU[1]]])louvers(l,r,C.vNorth-.08,upper+connectorHeight*screenBottom,upper+connectorHeight*screenTop,'C03-end-strips');
 // West entry, independent of the lower entrance.
 const upperDoor=local(b.unityLevels?.upperDoor??[108.3490,22.3351]);
 const wd=L.westPavilion.openingRects.find(h=>h.id==='WP-DOOR'),ww=wd.v[1]-wd.v[0],wh=wd.topFractionH*connectorHeight;
 glass([upperDoor[0]-.16,upperDoor[1]-ww/2],[upperDoor[0]-.16,upperDoor[1]+ww/2],upper,upper+wh,[-1,0],'E02-three-leaf-door',[1/3,2/3],[upper+wh*.88]);
 // Finished upper paving is supplied by the source-based site-object module.
 // Low west-entry screen, not the north-link screen mirrored onto this side.
 const wsc=L.westPavilion.openingRects.find(h=>h.id==='WP-SCREEN'),ws0=upper+wsc.bottomFractionH*connectorHeight,ws1=upper+wsc.topFractionH*connectorHeight;
 louvers(wsc.v[0],wsc.v[1],-42.52,ws0,ws1,'E02-low-screen',true);
 const K=L.canopy,cy=upper+connectorHeight+K.heightOffsetEstimate;
 for(const v of K.v)box((K.u[0]+K.u[1])/2,v,cy,K.u[1]-K.u[0],.25,.16,'frame','P01');
 for(const u of K.u)box(u,(K.v[0]+K.v[1])/2,cy,.16,.25,K.v[1]-K.v[0],'frame','P01');
 for(const v of [K.postV[0],0,K.postV[1]])box((K.u[0]+K.u[1])/2,v,cy-.05,K.u[1]-K.u[0],.18,.12,'frame','P01-major-joists');
 // Glass panes sit above the retained frame, as requested in the review.
 for(let u=K.u[0]+.12;u<K.u[1]-.1;u+=.28)box(u,(K.v[0]+K.v[1])/2,cy-.12,.035,.065,K.v[1]-K.v[0],'frame','P01-under-glass-members');
 const [pu,pv]=S.canopy.glassPanels,du=(K.u[1]-K.u[0])/pu,dv=(K.v[1]-K.v[0])/pv;
 for(let i=0;i<pu;i++)for(let j=0;j<pv;j++)box(K.u[0]+(i+.5)*du,K.v[0]+(j+.5)*dv,cy+.035,du-.035,.025,dv-.035,'canopyGlass','P01-glass-panel');
 for(const v of K.postV){const ph=cy-upper,g=new THREE.CylinderGeometry(K.postRadius,K.postRadius,ph,12);g.translate(K.postU,upper+ph/2,v);add(g,'frame','P01-post');}
 // A narrow abutment follows the prior separate vertical control. It never
 // fills the slope beneath the rest of the span.
 // Surrounding walls, furniture and guardrails are assembled separately.
 if(options.roofAlternative==='transverse-slope'){
  // Explicit hypothesis, never silently substituted for the primary preview.
  quad([[-20.74,roofHigh,1.7],[38.05,roofHigh,1.7],[31.88,roofLow+.5,15.3],[-20.74,roofLow+.5,15.3]],'roof','R01-alternative');
 }
 return {low,upper,roofLow,roofHigh,roofBridge,connectorHeight,mainRoofAboveLower:roofHigh-low,canopyOffsetEstimate:L.canopy.heightOffsetEstimate,southSill:sideSill,upperRoofPlanUV:L.upperRoofPlanUV,classification:L.status};
}
export const unityReview={target:[157,0,29],views:[{name:'Plain street proposal',position:[212,-14,40],target:[187,-3,34]},{name:'Plain upper entry',position:[90,3,20],target:[110,3,25]}]};
