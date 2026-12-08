// A chase camera follows the collision-tested eye position. The boom shortens near masonry.
export function createPlayer(T,scene,eye,collision){
  const avatar=new T.Group(),body=new T.Group();avatar.add(body);avatar.name='Explorer';scene.add(avatar);
  const cloth=new T.MeshStandardMaterial({color:'#8e3043',roughness:.9});
  const skin=new T.MeshStandardMaterial({color:'#b97e58',roughness:.8});
  const hair=new T.MeshStandardMaterial({color:'#3d302c'});
  const denim=new T.MeshStandardMaterial({color:'#374658',roughness:.96});
  const shoe=new T.MeshStandardMaterial({color:'#e1d6c3'}),pack=new T.MeshStandardMaterial({color:'#65715a'});
  function shape(parent,geometry,mat,x,y,z){const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);m.castShadow=false;parent.add(m);return m}
  const ball=new T.SphereGeometry(1,14,10);
  function oval(parent,mat,x,y,z,a,b,c){const m=shape(parent,ball,mat,x,y,z);m.scale.set(a,b,c);return m}
  oval(body,cloth,0,1.11,0,.232,.335,.14);oval(body,skin,0,1.59,-.018,.136,.171,.133);
  oval(body,hair,0,1.684,.002,.142,.102,.14);oval(body,skin,0,1.57,-.143,.031,.04,.029);
  oval(body,cloth,0,1.41,.045,.164,.09,.13);oval(body,pack,0,1.14,.132,.18,.23,.102);
  const zip=new T.MeshStandardMaterial({color:'#b5ac89',roughness:.66});
  oval(body,pack,0,1.04,.202,.138,.077,.041);oval(body,zip,0,1.085,.223,.127,.004,.018);
  oval(body,denim,0,.86,0,.19,.098,.107);
  for(const side of [-1,1]){oval(body,skin,side*.131,1.591,-.009,.022,.043,.026);oval(body,hair,side*.053,1.614,-.133,.015,.011,.009)}
  const legs=[],arms=[];
  for(const sign of [-1,1]){
    oval(body,pack,sign*.145,1.28,-.09,.027,.141,.032);
    const leg=new T.Group();leg.position.set(sign*.101,.88,0);body.add(leg);legs.push(leg);
    oval(leg,denim,0,-.345,0,.089,.379,.097);oval(leg,shoe,0,-.767,-.04,.088,.066,.14);oval(leg,shoe,0,-.814,-.047,.089,.021,.14);
    const arm=new T.Group();arm.position.set(sign*.231,1.33,0);body.add(arm);arms.push(arm);
    oval(arm,cloth,sign*.023,-.215,.005,.076,.255,.084);oval(arm,skin,sign*.036,-.454,-.008,.052,.087,.061);
  }
  const shadowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
    vertexShader:'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 p;void main(){float a=max(0.,1.-4.*dot(p,p));gl_FragColor=vec4(.15,.10,.07,a*a*.34);}'});
  const shadow=shape(avatar,new T.PlaneGeometry(.84,.63),shadowMat,0,.11,0);shadow.rotation.x=-Math.PI/2;
  const labelMaterial=new T.SpriteMaterial({transparent:true,depthWrite:false,toneMapped:false});
  const label=new T.Sprite(labelMaterial);label.position.y=2.02;avatar.add(label);
  const labelCanvas=document.createElement('canvas');labelCanvas.width=512;labelCanvas.height=84;
  const labelTexture=new T.CanvasTexture(labelCanvas);labelTexture.colorSpace=T.SRGBColorSpace;labelMaterial.map=labelTexture;
  const chase=new T.PerspectiveCamera(),target=new T.Vector3(),boom=new T.Vector3(),direction=new T.Vector3();
  const up=new T.Vector3(0,1,0),rayOrigin=new T.Vector3(),right=new T.Vector3();let tag='',third=false,gait=0,last=null;
  function setProfile(profile){
    third=profile.camera==='third';cloth.color.set(profile.coat);skin.color.set(profile.skin);hair.color.set(profile.hair);denim.color.set(profile.pants);
    if(tag!==profile.tag){tag=profile.tag;const ctx=labelCanvas.getContext('2d');ctx.clearRect(0,0,512,84);ctx.font='600 42px system-ui';const w=Math.min(505,ctx.measureText(tag).width+42);ctx.fillStyle='#252222dc';ctx.beginPath();ctx.roundRect((512-w)/2,7,w,68,30);ctx.fill();ctx.fillStyle='#fff7e6';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(tag,256,41,467);labelTexture.needsUpdate=true}
    label.scale.set(1.72,.282,1);avatar.visible=third;
  }
  function getCamera(mode,t){
    if(!third){avatar.visible=false;last=null;return eye}
    eye.updateMatrixWorld();eye.getWorldDirection(direction);target.copy(eye.position);target.y-=.16;
    const dx=last?eye.position.x-last.x:0,dz=last?eye.position.z-last.z:0,travel=Math.hypot(dx,dz);
    if(travel<4)gait+=travel*4.5;
    const stride=travel>.001&&travel<4?Math.sin(gait)*(mode==='run'?.72:.52):0;
    for(let i=0;i<2;i++){const phase=i?1:-1;legs[i].rotation.x=phase*stride;arms[i].rotation.x=mode==='web'&&i===0?-1.95:-phase*stride*.8}
    avatar.position.copy(eye.position);avatar.position.y-=1.76;
    shadow.visible=mode==='walk'||mode==='run';avatar.rotation.y=eye.rotation.y;body.rotation.x=mode==='fly'?-.18:0;
    last={x:eye.position.x,z:eye.position.z};
    boom.copy(direction).multiplyScalar(-4.15).addScaledVector(up,.91);
    const length=boom.length();boom.normalize();
    // Check the edges of the near plane as well as its center when following a wall.
    right.crossVectors(boom,up).normalize();let allowed=length;
    for(const [side,height] of [[0,0],[-.18,0],[.18,0],[0,.13],[0,-.13]]){
      rayOrigin.copy(target).addScaledVector(right,side);rayOrigin.y+=height;
      const hit=collision.raycast(rayOrigin,boom,allowed+.22);
      if(hit)allowed=Math.min(allowed,Math.max(.04,hit.distance-.22));
    }
    avatar.visible=allowed>1.0;
    chase.position.copy(target).addScaledVector(boom,allowed);chase.position.y=Math.max(.35,chase.position.y);
    chase.lookAt(target.addScaledVector(direction,9));chase.fov=eye.fov;chase.aspect=eye.aspect;chase.near=eye.near;chase.far=eye.far;chase.updateProjectionMatrix();
    return chase;
  }
  let from=null,to=null,arrived=0;
  function remoteTarget(p,t){
    if(to&&to.x===p.x&&to.y===p.y&&to.z===p.z&&to.heading===p.heading&&to.mode===p.mode)return false;
    const previous=to&&Math.hypot(to.x-p.x,to.z-p.z,to.y-p.y)<35;
    from=previous?{x:avatar.position.x,y:avatar.position.y+1.76,z:avatar.position.z,heading:-avatar.rotation.y*180/Math.PI}:p;
    to=p;arrived=t;return true;
  }
  function interpolate(t){
    if(!to||!from)return false;
    const a=Math.min(1,(t-arrived)/220),ang=(to.heading-from.heading+540)%360-180;
    remote({...to,x:from.x+(to.x-from.x)*a,y:from.y+(to.y-from.y)*a,z:from.z+(to.z-from.z)*a,heading:from.heading+ang*a});
    if(a>=1)from=null;return true;
  }
  function remote(p){
    const distance=last?Math.hypot(p.x-last.x,p.z-last.z):0;if(distance<6)gait+=distance*4.5;
    const stride=distance>.018&&distance<6?Math.sin(gait)*.55:0;
    legs[0].rotation.x=stride;legs[1].rotation.x=-stride;arms[0].rotation.x=p.mode==='web'?-1.9:-stride;arms[1].rotation.x=stride;
    avatar.position.set(p.x,p.y-1.76,p.z);avatar.rotation.y=-p.heading*Math.PI/180;avatar.visible=true;shadow.visible=p.mode==='walk'||p.mode==='run';last={x:p.x,z:p.z};
  }
  function dispose(){scene.remove(avatar);const geometry=new Set(),materials=new Set();avatar.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)materials.add(o.material)});for(const g of geometry)g.dispose();for(const m of materials)m.dispose();labelTexture.dispose()}
  return {setProfile,getCamera,remoteTarget,interpolate,dispose,animateRemote:remote,root:avatar,body,legs,arms,materials:{cloth,skin,hair,denim,shoe,pack}};
}
