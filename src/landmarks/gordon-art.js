import * as THREE from 'three';

const INSCRIPTION='THE GEORGE C. GORDON LIBRARY';
const HUES=['#156dff','#12cbd4','#55d044','#ffcc39','#ff741f','#ed3b65','#b270f6'];
// Picks in the rectified panel, in image order from its upper left.
// Day picks trace the descending glass groups. Night picks trace the same
// artwork's bright foci and the principal streaks to the panel edges.
const daytime=[
  [[.35,.05],[.015,.64]],[[.32,.19],[.07,.56]],[[.28,.27],[.08,.62]],
  [[.23,.29],[.23,.4]],[[.19,.30],[.045,.58]],[[.19,.30],[.245,.60]],
  [[.58,.18],[.53,.32]],[[.65,.22],[.59,.36]],[[.65,.24],[.79,.54]],
  [[.70,.31],[.68,.39]],[[.74,.38],[.83,.56]],[[.84,.48],[.91,.49]],
  [[.79,.54],[.74,.61]],[[.88,.50],[.84,.65]]
];
const night=[
  {focus:[.327,.16],tips:[[.02,1],[.04,.75],[.12,1],[.31,1],[.59,1],[.73,.83],[.66,.39],[.58,.31],[.62,.20],[.43,.025],[.34,0],[.23,0],[.11,0],[.035,0]]},
  {focus:[.653,.25],tips:[[.31,.41],[.47,.48],[.41,.06],[.58,0],[.64,0],[.71,0],[.79,0],[.85,0],[1,.48],[1,.57],[1,.70],[.78,.95],[.60,1],[.48,.78]]},
  {focus:[.767,.42],tips:[[.58,.58],[.45,1],[.64,.90],[.81,.74],[.98,.71],[1,.62],[.94,.30],[.86,0],[.77,0]]}
];

function panelTexture(glowing){
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=660;
  const c=canvas.getContext('2d');
  const streak=(a,b,width,color,alpha)=>{
    const [x,y]=a,[u,v]=b,dx=u-x,dy=v-y,d=Math.hypot(dx,dy),nx=-dy/d*width,ny=dx/d*width;
    const gradient=c.createLinearGradient(x,y,u,v);
    gradient.addColorStop(0,color);gradient.addColorStop(.65,color);gradient.addColorStop(1,color+'03');
    c.globalAlpha=alpha;c.fillStyle=gradient;c.beginPath();
    c.moveTo(x-nx*.12,y-ny*.12);c.lineTo(x+nx*.12,y+ny*.12);
    c.lineTo(u+nx,v+ny);c.lineTo(u-nx,v-ny);c.closePath();c.fill();
  };
  c.save();c.scale(canvas.width,canvas.height);
  if(glowing){
    c.globalCompositeOperation='lighter';
    for(const [group,{focus,tips}] of night.entries()){
      for(const [i,tip] of tips.entries()){
        const hue=HUES[(i+group*2)%HUES.length];
        streak(focus,tip,.014+(i%3)*.004,hue,.24);
        streak(focus,tip,.006+(i%3)*.002,hue,.92);
        streak(focus,[tip[0]-.027,tip[1]-.012],.003,HUES[(i+2)%HUES.length],.76);
      }
      const glow=c.createRadialGradient(...focus,.002,...focus,.064);
      glow.addColorStop(0,'#fff7de');glow.addColorStop(.24,'#bfe9ffc0');glow.addColorStop(1,'#8fd6ff00');
      c.globalAlpha=1;c.fillStyle=glow;c.fillRect(focus[0]-.07,focus[1]-.07,.14,.14);
    }
  }else{
    for(const [i,[a,b]] of daytime.entries()){
      const hue=HUES[i%HUES.length];
      streak(a,b,.008,hue,.55);
      streak(a,[b[0]-.02,b[1]+.027],.004,HUES[(i+2)%HUES.length],.32);
      const size=.01+(i%3)*.005;
      c.globalAlpha=.9;c.fillStyle=hue;c.beginPath();
      c.moveTo(a[0]-size,a[1]+size);c.lineTo(a[0]-size/3,a[1]-size);
      c.lineTo(a[0]+size,a[1]-size/3);c.lineTo(a[0]+size*.45,a[1]+size*.8);c.fill();
    }
  }
  c.restore();
  if(!glowing){
    c.globalAlpha=1;c.font='56px Arial, sans-serif';c.textBaseline='middle';
    const letters=[...INSCRIPTION],metrics=letters.map(ch=>c.measureText(ch).width);
    const gap=(canvas.width*.952-metrics.reduce((a,b)=>a+b,0))/(letters.length-1);
    let x=canvas.width*.024;
    for(const [i,ch] of letters.entries()){
      c.lineWidth=5;c.strokeStyle='#d5cdb3';c.strokeText(ch,x+.9,canvas.height*.685+1.7);
      c.fillStyle='#50504a';c.fillText(ch,x,canvas.height*.685);
      x+=metrics[i]+gap;
    }
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  return texture;
}

export function buildGordonArtwork(group,front,{middle,bottom,top}){
  const half=11.2776/2,start=middle-half,end=middle+half;
  const sections=[start,...front.breaks.filter(s=>s>start&&s<end),end];
  const geometry=new THREE.BufferGeometry(),positions=[],uv=[];
  const panelPoint=(s,y)=>front.surfacePoint(s,y,.196);
  for(let i=1;i<sections.length;i++){
    const [a,b]=[sections[i-1],sections[i]];
    for(const [s,y] of [[a,bottom],[b,bottom],[b,top],[a,bottom],[b,top],[a,top]]){
      positions.push(...panelPoint(s,y));uv.push((s-start)/(end-start),(y-bottom)/(top-bottom));
    }
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const day=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({map:panelTexture(false),transparent:true,depthWrite:false,roughness:.7,polygonOffset:true,polygonOffsetFactor:-1}));
  day.name=INSCRIPTION;
  const night=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:panelTexture(true),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-2}));
  day.renderOrder=1;night.renderOrder=2;
  night.name='Stories from Light / nighttime projection';
  group.add(day,night);
  const lights=[-.19,.19].map(side=>{
    const light=new THREE.PointLight('#ffe2b3',0,6,2);
    light.position.fromArray(front.surfacePoint(middle+side*(end-start),bottom-.31,-.65));
    group.add(light);
    return light;
  });
  return {day,night,lights,update(degrees){
    const darkness=1-THREE.MathUtils.smoothstep(degrees,-7,3);
    night.visible=darkness>0;night.material.opacity=darkness*.94;
    for(const light of lights)light.intensity=darkness*28;
  }};
}
