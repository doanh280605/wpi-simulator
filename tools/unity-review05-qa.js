// Local app instrumentation, saved only to the loopback evidence endpoint.
const qaBar=document.createElement('div');qaBar.style='position:fixed;bottom:10px;left:10px;z-index:10000;background:#fff;color:#222;padding:8px;font:14px Arial;display:flex;gap:8px';
qaBar.innerHTML='<button id="r05-run" disabled>Run revision05 acceptance</button><select id="r05-view"><option value="">Choose review view</option></select><button id="r05-capture">Save current view</button><span id="r05-status">Loading campus</span>';document.body.append(qaBar);
const qs=s=>document.querySelector(s),status=qs('#r05-status'),out=[],uv=(u,v)=>[150+.9895*u-.1445*v,30+.1445*u+.9895*v];
const views=[
 {name:'return-west',position:[115,0,18],target:[130,-1.5,21]},
 {name:'underbridge-glass',position:[118,-1,18],target:[131,-3.4,27]},
 {name:'stone-wall-court',position:[96,4,51],target:[119,1.3,40]},
 {name:'upper-entry',position:[96,3.2,23],target:[111,3.2,25]},
 {name:'library-wall',position:[95,5,-7],target:[109,1,3]},
 {name:'shortcut',position:[136,8,69],target:[116,-3,48]},
 {name:'street',position:[212,-13,40],target:[182,-5,34]}
];
for(const p of views){const option=document.createElement('option');option.value=p.name;option.textContent=p.name;qs('#r05-view').append(option);}
const frame=()=>new Promise(requestAnimationFrame);
const save=value=>fetch('/__review05_evidence',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)}).then(r=>{if(!r.ok)throw Error('Evidence save '+r.status);});
function check(ok,message){if(!ok)throw Error(message);}
async function capture(name,extra={}){const d=campusDebug;await save({name,png:d.snapshot(),player:{...d.player},movement:{...d.world.footMotion.state},camera:{position:d.camera.position.toArray(),quaternion:d.camera.quaternion.toArray(),fov:d.camera.fov,aspect:d.camera.aspect},render:{calls:d.renderer.info.render.calls,triangles:d.renderer.info.render.triangles,webglError:d.renderer.getContext().getError()},...extra});}
function show(view){const d=campusDebug;d.state.frozen=true;d.localAvatar.root.visible=false;d.camera.fov=55;d.camera.aspect=4/3;d.camera.updateProjectionMatrix();d.world.foliage.update(0,{x:view.position[0],y:view.position[1],z:view.position[2]});d.setCamera(...view.position,...view.target);}
qs('#r05-view').onchange=()=>{const view=views.find(v=>v.name===qs('#r05-view').value);if(view)show(view);};
qs('#r05-capture').onclick=()=>capture(qs('#r05-view').value||'manual-view');
function key(code,down=true,repeat=false){window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true,repeat}));}
function place(x,z){const d=campusDebug;d.closePanel();d.state.riding=null;d.state.bikeTransition=null;d.goto(x,z);d.state.frozen=true;d.localAvatar.root.visible=true;d.step(8);}
function sample(){const d=campusDebug;return {position:{...d.player},motion:{...d.world.footMotion.state},velocity:d.world.footMotion.velocity.toArray(),avatarY:d.localAvatar.root.position.y,cameraY:d.camera.position.y,contact:d.groundContact(),pose:d.room.local};}
async function jumpTrace(name,fps,input=[],steer=null){
 const d=campusDebug;place(118,24);d.setLook(0,.12);for(const k of input)key(k);d.step(Math.ceil(fps*.25),1/fps);
 const before=sample(),samples=[];key('Space');let sawAir=false,peak=before.position.y;
 for(let i=0;i<Math.ceil(fps*1.2);i++){
  if(steer&&i===Math.ceil(fps*.15))key(steer);
  d.step(1,1/fps);const s=sample();sawAir||=s.motion.airborne;peak=Math.max(peak,s.position.y);samples.push(s);
  check(Math.abs(s.position.y-s.avatarY)<1e-8,'Avatar pulled off authoritative Y');
  if(i===Math.ceil(fps*.25))await capture(name+'-airborne',{before,sample:s});
  if(i%10===0)await frame();
 }
 key('Space',false);for(const k of input)key(k,false);if(steer)key(steer,false);d.step(12,1/fps);
 check(sawAir,name+' did not jump');check(d.world.footMotion.state.grounded,name+' did not land');const feet=d.soleContacts();check(feet.every(f=>f.misses===0&&(!f.stance||f.minResidual>=-.012&&f.minResidual<.02)),name+' visible soles lost contact '+JSON.stringify(feet));
 out.push({name,fps,before,peakHeight:peak-before.position.y,samples,visibleFeet:feet,after:sample()});await capture(name+'-landed');
}
async function walk(name,points,fps=60){
 const d=campusDebug;place(...points[0]);const samples=[];
 for(const target of points.slice(1)){
  let count=0,stale=0,last=Infinity;
  while(Math.hypot(target[0]-d.player.x,target[1]-d.player.z)>.12&&count++<fps*50){
   const dx=target[0]-d.player.x,dz=target[1]-d.player.z,dist=Math.hypot(dx,dz);d.setLook(Math.atan2(-dx,-dz),.12);key('KeyW');d.step(1,1/fps);
   stale=dist>=last-.00001?stale+1:0;last=dist;if(count%10===0)samples.push(sample());if(stale>fps*2)throw Error(name+' blocked at '+JSON.stringify(d.player));if(count%45===0)await frame();
  }
  check(Math.hypot(target[0]-d.player.x,target[1]-d.player.z)<.2,name+' failed to arrive');
 }
 key('KeyW',false);d.step(12);out.push({name,fps,samples,after:sample()});await capture(name);
}
let running=false;
qs('#r05-run').onclick=async()=>{
 if(running)return;running=true;qs('#r05-run').disabled=true;out.length=0;const start=performance.now();
 try{
  const d=campusDebug;d.closePanel();d.state.frozen=true;d.world.setReferenceTime('2026-10-15T16:00:00Z');d.step();
  for(const view of views){status.textContent='View '+view.name;show(view);await frame();await capture('day-'+view.name);}
  const camera=await fetch('/research/unity-handoff-2026-12-04/implementation-r05/R29-camera.json').then(r=>r.json());
  d.camera.position.fromArray(camera.position);d.camera.quaternion.fromArray(camera.quaternion);d.camera.fov=camera.fov;d.camera.aspect=camera.aspect;d.camera.updateProjectionMatrix();await capture('R29-matched-camera',{sourceCamera:camera});
  for(const fps of [15,60])for(const [name,keys,steer] of [['standing',[],null],['running',['KeyW','ShiftLeft'],null],['backward',['KeyS'],null],['diagonal',['KeyW','KeyD'],null],['air-strafe',[],'KeyA']]){status.textContent=name+' jump '+fps;await jumpTrace(name+'-'+fps,fps,keys,steer);}
  status.textContent='Input resets';place(118,24);key('Space');d.step(5);window.dispatchEvent(new Event('blur'));check(d.inputState().keys.length===0&&!d.inputState().jumpPending,'Blur input not cleared');d.step(60);
  key('KeyW');key('Space');key('KeyM');check(d.inputState().keys.length===0&&!d.inputState().jumpPending,'Panel input not cleared');d.closePanel();d.goto(118,24);check(d.world.footMotion.velocity.length()<.1,'Teleport velocity not reset');out.push({name:'focus-panel-teleport-reset',pass:true});
  status.textContent='Underpass routes';await walk('underpass-forward',[[118,18],[118,37]],15);await walk('underpass-reverse',[[118,37],[118,18]],60);
  for(const id of ['1019764625','1020328368']){
   const points=d.world.data.paths.find(p=>p.id===id).points.map(p=>[...p]),a=points[0],b=points[1],len=Math.hypot(b[0]-a[0],b[1]-a[1]);points[0]=[a[0]+(b[0]-a[0])*.8/len,a[1]+(b[1]-a[1])*.8/len];status.textContent='Entrance '+id;await walk('entry-'+id,points);await walk('entry-'+id+'-reverse',points.toReversed());
  }
  status.textContent='Bicycle';place(118,24);const bike=d.world.bikes[0],saved={x:bike.x,z:bike.z,position:bike.mesh.position.clone(),rotation:bike.mesh.quaternion.clone()};d.placeBike(bike,d.player.x+.8,d.player.z);d.step(15);key('KeyE');d.step(40);check(!!d.state.riding,'Bike did not mount');const mountedY=d.player.y;key('Space');d.step(12);check(!!d.state.riding&&Math.abs(d.player.y-mountedY)<.01,'Mounted jump changed bike state');key('Space',false);key('KeyE',false);key('KeyE');d.step(40);check(!d.state.riding,'Bike did not dismount');const wheels=d.bikeContacts(bike);check(wheels.every(w=>w.residual!==null&&Math.abs(w.residual)<.02),'Bike wheels lost ground contact');out.push({name:'bike-contact',wheels,pass:true});await capture('bike-contact');bike.x=saved.x;bike.z=saved.z;bike.mesh.position.copy(saved.position);bike.mesh.quaternion.copy(saved.rotation);key('KeyE',false);
  status.textContent='Local multiplayer Y';place(118,24);const events=[],peer=new d.room.constructor(e=>events.push(e));d.room.room=peer.room='R05-LOCAL-FIXTURE';d.room.active=peer.active=true;key('Space');d.step(15);await frame();await frame();const received=events.findLast(e=>e.type==='player');check(received&&Math.abs(received.player.y-d.room.local.y)<.15,'Local multiplayer lost airborne Y');out.push({name:'active-local-multiplayer-y',received:received.player,local:d.room.local,pass:true});key('Space',false);peer.close();peer.channel?.close();d.room.close();d.step(60);
  status.textContent='Scene cost';show(views[0]);const cost=d.bench(20),cadence=await d.measureFrames(45);d.state.frozen=false;const activeCadence=await d.measureFrames(45);d.state.frozen=true;out.push({name:'complete-scene-cost',cost,cadence,activeCadence});
  const errors=window.__WORLD_ERRORS__||[];check(errors.length===0,'Browser errors: '+errors.join('; '));
  await save({name:'acceptance',pass:true,elapsedMs:performance.now()-start,tests:out,errors,identity:await fetch('/labs/unity-world-r05/identity.json').then(r=>r.json())});status.textContent='Passed; evidence saved';show(views[0]);
 }catch(error){out.push({error:String(error),stack:error.stack});await save({name:'acceptance',pass:false,tests:out,errors:window.__WORLD_ERRORS__||[]});status.textContent=String(error);}
 finally{running=false;qs('#r05-run').disabled=false;}
};
function ready(){if(!window.campusDebug)return setTimeout(ready,100);const d=campusDebug;d.begin();d.state.frozen=true;d.state.quality='high';d.renderer.setPixelRatio(1);d.renderer.setSize(1200,900);d.camera.aspect=4/3;d.camera.updateProjectionMatrix();qs('#r05-run').disabled=false;status.textContent='Ready for revision05 acceptance';show(views[0]);}
ready();
