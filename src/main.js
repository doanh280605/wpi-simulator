import * as THREE from 'three';
import {createWorld} from './world.js';
import {avatar,bicycle} from './player.js';
import {paintMap,EXTENT} from './terrain.js';
import {CampusRoom} from './network.js';
import {createMouseLook} from './mouse-look.js';

const $=id=>document.getElementById(id);
const canvas=$('scene'),scene=new THREE.Scene();
const state={playing:false,ready:false,walked:0,riding:null,waypoint:null,quality:'auto',sensitivity:.0035,sound:false};
let saved={};try{saved=JSON.parse(localStorage.getItem('boynton-hill-profile')||'{}');}catch{}
const profile={name:typeof saved.name==='string'?saved.name.slice(0,24):'Visitor',color:saved.color||'#923d3b',skin:saved.skin||'#c2916e'};
const SPAWN={x:26,z:83};
const keys=new Set(),player={...SPAWN,rotation:0},camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.15,1800);
scene.add(camera); // Camera shares the complete authored-to-projected migration.
let renderer,world,localAvatar,mapImage,miniCtx,nearestBike,closestLandmark,lastPlace=0,lastFrame=performance.now(),elapsed=0,lookYaw=.2,lookPitch=.19,cameraDistance=6.0,toastTimer,frameTimes=[],nearestPerson,wavePending=false;
const remotes=new Map(),remoteBikes=new Map();
const flat=new THREE.Vector3(),target=new THREE.Vector3(),desired=new THREE.Vector3();
const velocity={x:0,z:0},cameraAnchor=new THREE.Vector3();
let panelType='',audioContext=null,windGain=null;
let pendingRoom=location.hash.startsWith('#room=')?location.hash.slice(6):'';
const mouseLook=createMouseLook(canvas,{
  enabled:()=>state.playing&&!$('panel').open,
  onMove:(dx,dy)=>{lookYaw-=dx*state.sensitivity;lookPitch=THREE.MathUtils.clamp(lookPitch+dy*state.sensitivity,-.15,.9);},
  onUnlock:()=>{if(state.playing&&!$('panel').open)settingsPanel();},
});

function fatal(message){$('fatal-message').textContent=message;$('fatal').hidden=false;}
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200);}
function saveProfile(){try{localStorage.setItem('boynton-hill-profile',JSON.stringify(profile));}catch{}}
function progress(n,text){$('loading-bar').style.width=n+'%';$('loading-progress').setAttribute('aria-valuenow',String(n));$('loading-text').textContent=text;return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));}
const loadTimer=setTimeout(()=>{if(!state.ready)$('loading-text').textContent='Still shaping the hill. The first visit takes a moment…';},12000);
function escapeHTML(s){const el=document.createElement('span');el.textContent=s;return el.innerHTML;}
function closePanel({capturePointer=false}={}){if($('panel').open)$('panel').close();panelType='';document.body.classList.remove('panel-open');keys.clear();mouseLook.reset();if(capturePointer)mouseLook.capture();}
function openPanel(type,markup){keys.clear();panelType=type;$('panel').dataset.panel=type;$('panel-kicker').textContent=({settings:'Settings',map:'Campus map',friends:'Friends',customize:'Character',credits:'Credits'})[type]||type;$('panel-content').innerHTML=markup;document.body.classList.add('panel-open');if(!$('panel').open)$('panel').showModal();mouseLook.release();}
function begin({capturePointer=false}={}){if(!state.ready)return;closePanel();state.playing=true;document.body.classList.add('playing');$('title-screen').hidden=true;$('hud').hidden=false;const p=world.collision.safeSpot(SPAWN.x,SPAWN.z);player.x=p.x;player.z=p.z;lookYaw=-.65;lookPitch=.12;localAvatar.root.visible=true;if(capturePointer)mouseLook.capture();if(pendingRoom){room.open(pendingRoom,false);pendingRoom='';}}

const room=new CampusRoom(event=>{
  if(event.type==='status'||event.type==='error'){
    const label=$('room-status');if(label)label.textContent=event.text;
    if(event.room&&$('current-code'))$('current-code').textContent=event.room;
    if(event.type==='error')toast(event.text);
  }
  if(event.type==='player'&&world){
    const p=event.player;
    let remote=remotes.get(p.id);
    if(!remote){const model=avatar(p.color);scene.add(model.root);const label=document.createElement('div');label.className='player-name';$('player-labels').append(label);remote={model,label,target:p,lastX:p.x,lastZ:p.z,wave:false};model.root.position.set(p.x,Number.isFinite(p.y)?p.y:world.height(p.x,p.z),p.z);remotes.set(p.id,remote);}
    remote.target=p;remote.label.textContent=p.name;
  }
  if(event.type==='leave'){const r=remotes.get(event.id);if(r){scene.remove(r.model.root);r.label.remove();remotes.delete(event.id);}const b=remoteBikes.get(event.id);if(b){scene.remove(b);remoteBikes.delete(event.id);}}
  if(event.type==='reset'){for(const r of remotes.values()){scene.remove(r.model.root);r.label.remove();}remotes.clear();for(const b of remoteBikes.values())scene.remove(b);remoteBikes.clear();}
  if(event.type==='wave'){const r=remotes.get(event.id);if(r)r.wave=true;}
  if(event.type==='chat'){
    const line=document.createElement('div');line.className='chat-line';line.textContent=event.name+': '+event.text;$('chat-log').append(line);while($('chat-log').children.length>4)$('chat-log').firstElementChild.remove();setTimeout(()=>line.remove(),15000);
    if($('room-messages')){const entry=document.createElement('p');entry.className='chat-entry';entry.textContent=event.name+': '+event.text;$('room-messages').append(entry);}
  }
});

function friendsPanel(){
  openPanel('friends',`<h2 class="panel-title">Better with company.</h2><p class="panel-intro">Invite a friend to wander the Hill with you. The host keeps their tab open.</p><div class="panel-content-row"><div><div class="field"><label for="visitor-name">Your name</label><input id="visitor-name" maxlength="24" value="${escapeHTML(profile.name)}" autocomplete="off"></div><button class="panel-action" id="create-room">Create a room</button><p class="room-code" id="current-code">${escapeHTML(room.room||'')}</p><p class="small-note" id="room-status">${room.active?'Room '+escapeHTML(room.room):'You are exploring solo.'}</p><div class="button-row"><button class="panel-action alt" id="copy-invite">Copy invite link</button><button class="panel-action alt" id="leave-room">Leave room</button></div></div><div><div class="field"><label for="room-input">Have a room code?</label><input id="room-input" maxlength="12" placeholder="Enter room code" autocomplete="off"></div><button class="panel-action alt" id="join-room">Join a friend</button><div class="rule"></div><p class="small-note">Up to 8 visitors. Peer-to-peer connections may be unavailable on restricted networks. Solo exploration always works.</p></div></div><div class="rule"></div><form id="chat-form" class="button-row"><input id="chat-input" maxlength="180" placeholder="Say something to the room…" aria-label="Message" style="flex:1"><button class="panel-action" type="submit">Send</button></form><div id="room-messages"></div>`);
  $('visitor-name').onchange=e=>{profile.name=e.target.value.trim().slice(0,24)||'Visitor';saveProfile();};
  $('create-room').onclick=()=>room.open('',true);
  $('join-room').onclick=()=>{const code=$('room-input').value.trim();if(!code)return toast('Enter the room code your friend shared.');room.open(code,false);};
  $('leave-room').onclick=()=>{room.close();$('current-code').textContent='';$('room-status').textContent='You are exploring solo.';};
  $('copy-invite').onclick=async()=>{if(!room.active)return toast('Create a room first.');const url=new URL(location.href);url.searchParams.delete('qa');url.hash='room='+room.room;try{await navigator.clipboard.writeText(url.href);toast('Invite link copied.');}catch{$('room-status').textContent=url.href;}};
  $('chat-form').onsubmit=e=>{e.preventDefault();const text=$('chat-input').value.trim();if(!room.active)return toast('Create or join a room first.');if(text){room.chat(profile.name,text);$('chat-input').value='';}};
}
function customizePanel(){
  const tops=['#923d3b','#4d6470','#8a7049','#46594d','#c4b9a0'],skins=['#edc5a1','#c2916e','#9d6a49','#71472f'];
  const swatches=(list,current,type)=>list.map((c,i)=>`<button class="swatch ${current===c?'selected':''}" style="background:${c}" data-${type}="${c}" aria-label="${type} color ${i+1}" aria-pressed="${current===c}"></button>`).join('');
  openPanel('customize',`<h2 class="panel-title">Make yourself at home.</h2><p class="panel-intro">A familiar face for an afternoon on campus.</p><div class="field"><label for="custom-name">Your name</label><input id="custom-name" maxlength="24" value="${escapeHTML(profile.name)}"></div><p class="field-label">Your sweater</p><div class="swatches">${swatches(tops,profile.color,'top')}</div><div class="rule"></div><p class="field-label">Skin tone</p><div class="swatches">${swatches(skins,profile.skin,'skin')}</div><div class="rule"></div><button class="panel-action" id="save-look">Ready to wander</button>`);
  document.querySelectorAll('[data-top]').forEach(b=>b.onclick=()=>{profile.color=b.dataset.top;localAvatar.setColor(profile.color);customizePanel();});
  document.querySelectorAll('[data-skin]').forEach(b=>b.onclick=()=>{profile.skin=b.dataset.skin;localAvatar.setSkin(profile.skin);customizePanel();});
  $('custom-name').oninput=e=>profile.name=e.target.value.slice(0,24)||'Visitor';
  $('save-look').onclick=()=>{saveProfile();closePanel();if(!state.playing)begin();};
}
function settingsPanel(){
  openPanel('settings',`<div class="settings-tabs" role="tablist" aria-label="Settings sections"><button role="tab" aria-selected="true" aria-controls="settings-controls" id="tab-controls">Controls</button><button role="tab" aria-selected="false" aria-controls="settings-display" id="tab-display">Display</button><button role="tab" aria-selected="false" aria-controls="settings-online" id="tab-online">Online</button></div><section id="settings-controls" role="tabpanel" aria-labelledby="tab-controls"><h2 class="settings-section-title">Movement</h2><div class="control-row"><span>Forward</span><kbd>W</kbd></div><div class="control-row"><span>Back</span><kbd>S</kbd></div><div class="control-row"><span>Left</span><kbd>A</kbd></div><div class="control-row"><span>Right</span><kbd>D</kbd></div><div class="control-row"><span>Sprint</span><kbd>Shift</kbd></div><h2 class="settings-section-title">Bike</h2><div class="control-row"><span>Get on / off</span><kbd>E</kbd></div><h2 class="settings-section-title">Camera</h2><div class="control-row"><span>Look around</span><kbd>Mouse</kbd></div><div class="control-row"><span>Zoom</span><kbd>Scroll</kbd></div><h2 class="settings-section-title">World</h2><div class="control-row"><span>Open map</span><kbd>M</kbd></div><div class="control-row"><span>Wave</span><kbd>Q</kbd></div><div class="control-row"><span>Friends & chat</span><kbd>P</kbd></div></section><section id="settings-display" role="tabpanel" aria-labelledby="tab-display" hidden><div class="field"><label for="quality">Picture quality</label><select id="quality"><option value="auto">Auto</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div><div class="field"><label for="look-speed">Look sensitivity</label><input id="look-speed" type="range" min="1" max="7" step=".5" value="${state.sensitivity*1000}"></div><button class="panel-action alt" id="sound-toggle">Ambient sound: ${state.sound?'On':'Off'}</button></section><section id="settings-online" role="tabpanel" aria-labelledby="tab-online" hidden><button class="panel-action alt" id="settings-friends">Friends & chat</button><p class="small-note">${room.active?'Room '+escapeHTML(room.room):'Exploring solo'}</p></section><div class="settings-actions"><button class="panel-action" id="resume">Resume</button><button class="panel-action alt" id="return-title">Main menu</button><button class="text-button" id="edit-look">Character</button><button class="text-button" id="settings-credits">Credits</button></div>`);
  for(const section of ['controls','display','online'])$('tab-'+section).onclick=()=>{for(const name of ['controls','display','online']){$('tab-'+name).setAttribute('aria-selected',String(name===section));$('settings-'+name).hidden=name!==section;}};
  $('quality').value=state.quality;$('quality').onchange=e=>setQuality(e.target.value);
  $('look-speed').oninput=e=>state.sensitivity=Number(e.target.value)/1000;
  $('sound-toggle').onclick=()=>{toggleSound();$('sound-toggle').textContent='Ambient sound: '+(state.sound?'On':'Off');};
  $('resume').onclick=()=>state.playing?closePanel({capturePointer:true}):begin({capturePointer:true});$('edit-look').onclick=customizePanel;$('settings-friends').onclick=friendsPanel;$('settings-credits').onclick=creditsPanel;
  $('return-title').onclick=()=>{state.playing=false;closePanel();mouseLook.release();document.body.classList.remove('playing');$('title-screen').hidden=false;$('hud').hidden=true;localAvatar.root.visible=false;};
}
function setQuality(q){state.quality=q;const r={low:.8,medium:1.25,high:Math.min(devicePixelRatio,2),auto:Math.min(devicePixelRatio,1.5)}[q];renderer.setPixelRatio(r);renderer.shadowMap.enabled=q!=='low';resize();}
function toggleSound(){
  state.sound=!state.sound;
  if(!audioContext){audioContext=new AudioContext();const buffer=audioContext.createBuffer(1,audioContext.sampleRate*3,audioContext.sampleRate),data=buffer.getChannelData(0);let v=0;for(let i=0;i<data.length;i++){v=(v+.02*(Math.random()*2-1))/1.02;data[i]=v*2.5;}const noise=audioContext.createBufferSource();noise.buffer=buffer;noise.loop=true;const filter=audioContext.createBiquadFilter();filter.type='lowpass';filter.frequency.value=500;windGain=audioContext.createGain();windGain.gain.value=0;noise.connect(filter).connect(windGain).connect(audioContext.destination);noise.start();}
  audioContext.resume();windGain.gain.setTargetAtTime(state.sound?.16:0,audioContext.currentTime,.7);
}
function mapPanel(){
  openPanel('map',`<h2 class="panel-title">Find your familiar.</h2><p class="panel-intro">Choose a place to mark it. Take the long way if you like.</p><div class="map-layout"><div class="fullmap-wrap"><canvas id="fullmap" width="880" height="880" aria-label="WPI campus map showing your location and buildings"></canvas><div class="map-legend">Red buildings: campus landmarks · Light dot: you</div></div><div><div class="field"><label for="map-search">Find a building</label><input id="map-search" placeholder="Boynton, Library, Unity…" autocomplete="off"></div><div class="building-list" id="building-list"></div></div></div>`);
  function list(query=''){
    const list=$('building-list');list.replaceChildren();
    for(const b of world.data.landmarks.filter(b=>b.name.toLowerCase().includes(query.toLowerCase()))){
      const button=document.createElement('button'),name=document.createElement('span'),distance=document.createElement('small');name.textContent=b.name;distance.textContent=Math.round(Math.hypot(b.x-player.x,b.z-player.z))+' m';button.append(name,distance);button.onclick=()=>{state.waypoint=b;closePanel();toast(b.name+' marked on your map.');};list.append(button);
    }
    if(!list.children.length){const p=document.createElement('p');p.className='small-note';p.textContent='No buildings match. Try another name.';list.append(p);}
  }
  list();$('map-search').oninput=e=>list(e.target.value);drawFullMap();
}
function drawFullMap(){
  const c=$('fullmap');if(!c)return;const g=c.getContext('2d'),s=c.width;g.drawImage(mapImage,0,0,s,s);
  const px=x=>(x-EXTENT[0])/(EXTENT[2]-EXTENT[0])*s,pz=z=>(z-EXTENT[1])/(EXTENT[3]-EXTENT[1])*s;
  for(const l of world.data.landmarks){g.fillStyle='#693e35';g.beginPath();g.arc(px(l.x),pz(l.z),12,0,Math.PI*2);g.fill();g.fillStyle='#f3e5cb';g.font='15px Georgia';g.textAlign='center';g.fillText(String(l.priority),px(l.x),pz(l.z)+5);}
  g.fillStyle='#fcf0d1';g.strokeStyle='#5b3b32';g.lineWidth=3;g.beginPath();g.arc(px(player.x),pz(player.z),9,0,Math.PI*2);g.fill();g.stroke();
}
function drawMinimap(){
  const g=miniCtx,s=$('minimap').width,scale=1.35;
  const mx=(player.x-EXTENT[0])/(EXTENT[2]-EXTENT[0])*mapImage.width,mz=(player.z-EXTENT[1])/(EXTENT[3]-EXTENT[1])*mapImage.height;
  g.fillStyle='#b4b399';g.fillRect(0,0,s,s);const crop=s/scale;g.drawImage(mapImage,mx-crop/2,mz-crop/2,crop,crop,0,0,s,s);
  const factor=scale*mapImage.width/(EXTENT[2]-EXTENT[0]);
  if(state.waypoint){const dx=(state.waypoint.x-player.x)*factor,dz=(state.waypoint.z-player.z)*factor;g.strokeStyle='#803c38';g.lineWidth=3;g.setLineDash([5,6]);g.beginPath();g.moveTo(s/2,s/2);g.lineTo(s/2+dx,s/2+dz);g.stroke();g.setLineDash([]);g.fillStyle='#853d37';g.beginPath();g.arc(s/2+dx,s/2+dz,6,0,6.283);g.fill();}
  for(const r of remotes.values()){g.fillStyle='#485f64';g.beginPath();g.arc(s/2+(r.target.x-player.x)*factor,s/2+(r.target.z-player.z)*factor,5,0,6.283);g.fill();}
  g.save();g.translate(s/2,s/2);g.rotate(-player.rotation);g.fillStyle='#fff3d6';g.strokeStyle='#5b3732';g.lineWidth=2;g.beginPath();g.moveTo(0,-11);g.lineTo(7,8);g.lineTo(0,4);g.lineTo(-7,8);g.closePath();g.fill();g.stroke();g.restore();
}
function interact(){
  if(state.riding){const bike=state.riding,p=world.collision.safeSpot(player.x+1.2,player.z);bike.x=player.x;bike.z=player.z;bike.mesh.position.set(bike.x,world.height(bike.x,bike.z),bike.z);bike.mesh.visible=true;bike.occupied=false;state.riding=null;player.x=p.x;player.z=p.z;toast('Bicycle parked.');return;}
  if(nearestBike){state.riding=nearestBike;nearestBike.occupied=true;nearestBike.mesh.visible=false;return;}
  if(nearestPerson){wavePending=true;room.wave();toast('You waved to '+nearestPerson.target.name+'.');}
}
const rideModel=bicycle();rideModel.visible=false;scene.add(rideModel);
function update(dt,time){
  elapsed+=dt;
  if(state.playing&&!$('panel').open){
    player.y=localAvatar.root.position.y;
    let forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    let side=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    const norm=Math.hypot(side,forward);let moved=0;
    const speed=state.riding?9.0:keys.has('ShiftLeft')||keys.has('ShiftRight')?4.6:2.65;
    if(norm){side/=norm;forward/=norm;}
    const tx=(side*Math.cos(lookYaw)-forward*Math.sin(lookYaw))*speed,tz=(-forward*Math.cos(lookYaw)-side*Math.sin(lookYaw))*speed;
    const blend=1-Math.exp(-dt*(norm?10:18));velocity.x+=(tx-velocity.x)*blend;velocity.z+=(tz-velocity.z)*blend;
    const dx=velocity.x*dt,dz=velocity.z*dt,ox=player.x,oz=player.z;
    world.collision.move(player,dx,dz);moved=Math.hypot(player.x-ox,player.z-oz);state.walked+=moved;
    if(moved>.0001){const angle=Math.atan2(-dx,-dz);player.rotation+=Math.atan2(Math.sin(angle-player.rotation),Math.cos(angle-player.rotation))*(1-Math.exp(-dt*12));}
    localAvatar.update(dt,moved,!!state.riding,wavePending);wavePending=false;
  }else {velocity.x=velocity.z=0;localAvatar.update(dt,0,false,false);}
  localAvatar.root.position.set(player.x,world.height(player.x,player.z,localAvatar.root.position.y),player.z);localAvatar.root.rotation.y=player.rotation;
  rideModel.visible=state.playing&&!!state.riding;rideModel.position.copy(localAvatar.root.position);rideModel.rotation.y=player.rotation;
  if(state.riding)for(const w of rideModel.userData.wheels)w.rotation.x+=dt*3;
  const head=localAvatar.root.position.y+1.55;
  if(state.playing){
    const ahead=2.5;
    target.set(player.x-Math.sin(lookYaw)*ahead,head+.65,player.z-Math.cos(lookYaw)*ahead);
    target.y=Math.max(target.y,world.height(target.x,target.z)+1.8);
    let distance=cameraDistance+(state.riding?2:0);const horizontal=distance*Math.cos(lookPitch);
    desired.set(player.x+Math.sin(lookYaw)*horizontal,head+Math.sin(lookPitch)*distance+.7,player.z+Math.cos(lookYaw)*horizontal);
    cameraAnchor.set(player.x,head+.35,player.z);
    const clear=world.collision.cameraFraction(cameraAnchor,desired);desired.lerpVectors(cameraAnchor,desired,clear);
    desired.y=Math.max(desired.y,world.height(desired.x,desired.z)+.35);camera.position.lerp(desired,1-Math.exp(-dt*9));
    const safe=world.collision.cameraFraction(cameraAnchor,camera.position);if(safe<1)camera.position.lerpVectors(cameraAnchor,camera.position,safe);
    localAvatar.root.visible=camera.position.distanceTo(cameraAnchor)>1;
    const fov=state.riding?60:(keys.has('ShiftLeft')||keys.has('ShiftRight'))?60:55;
    camera.fov=THREE.MathUtils.damp(camera.fov,fov,5,dt);camera.updateProjectionMatrix();camera.lookAt(target);
  }else{
    const t=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.sin(elapsed*.035);
    camera.position.set(-3+t*9,world.height(0,110)+14,126+t*2);camera.lookAt(58,world.height(53,57)+12,56);
  }
  world.update(dt,player,camera);
  for(const [id,r] of remotes){
    const p=r.target,root=r.model.root,ox=root.position.x,oz=root.position.z;
    root.position.x=THREE.MathUtils.damp(root.position.x,p.x,12,dt);root.position.z=THREE.MathUtils.damp(root.position.z,p.z,12,dt);root.position.y=Number.isFinite(p.y)?THREE.MathUtils.damp(root.position.y,p.y,12,dt):world.height(root.position.x,root.position.z,root.position.y);root.rotation.y=p.rotation;
    r.model.update(dt,Math.hypot(root.position.x-ox,root.position.z-oz),!!p.riding,r.wave);r.wave=false;
    if(p.riding){let b=remoteBikes.get(id);if(!b){b=bicycle(p.color);remoteBikes.set(id,b);scene.add(b);}b.visible=true;b.position.copy(root.position);b.rotation.y=root.rotation.y;}else if(remoteBikes.has(id))remoteBikes.get(id).visible=false;
    flat.copy(root.position);flat.y+=2.4;flat.applyMatrix4(scene.matrixWorld).project(camera);r.label.style.left=((flat.x+1)*innerWidth/2)+'px';r.label.style.top=((-flat.y+1)*innerHeight/2)+'px';r.label.hidden=!state.playing||flat.z>1||flat.z<0||Math.abs(flat.x)>1||Math.abs(flat.y)>1;
  }
  room.update({x:player.x,y:localAvatar.root.position.y,z:player.z,rotation:player.rotation,name:profile.name,color:profile.color,riding:!!state.riding},time);
  if(time-lastPlace>220){lastPlace=time;updateHUD();}
}
function updateHUD(){
  let distance=Infinity;
  for(const l of world.data.landmarks){const d=Math.hypot(l.x-player.x,l.z-player.z);if(d<distance){distance=d;closestLandmark=l;}}
  $('place-name').textContent=closestLandmark&&distance<110?closestLandmark.name:'Campus';
  if(player.x< -90&&player.x> -175&&player.z>-5&&player.z<65)$('place-name').textContent='The Quad';
  nearestBike=null;let bd=3.3;for(const b of world.bikes){const d=Math.hypot(b.x-player.x,b.z-player.z);if(!b.occupied&&d<bd){bd=d;nearestBike=b;}}
  nearestPerson=null;for(const r of remotes.values())if(Math.hypot(r.target.x-player.x,r.target.z-player.z)<5){nearestPerson=r;break;}
  if(state.waypoint){const d=Math.round(Math.hypot(state.waypoint.x-player.x,state.waypoint.z-player.z));$('waypoint-text').textContent=state.waypoint.name+' · '+d+' m';}else $('waypoint-text').textContent='';
  drawMinimap();if(panelType==='map')drawFullMap();
}
function renderFrame(time){const dt=Math.min(.05,Math.max(.001,(time-lastFrame)/1000));lastFrame=time;if(state.ready){if(!state.frozen)update(dt,time);renderer.render(scene,camera);if(state.playing&&!document.hidden&&!$('panel').open){frameTimes.push(dt*1000);if(frameTimes.length>120){const avg=frameTimes.reduce((a,b)=>a+b)/frameTimes.length;if(state.quality==='auto'&&avg>23&&renderer.getPixelRatio()>.8){renderer.setPixelRatio(Math.max(.8,renderer.getPixelRatio()-.15));resize();}frameTimes=[];}}}requestAnimationFrame(renderFrame);}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
function isInput(){return ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName);}
window.addEventListener('keydown',e=>{
  if(e.code==='Escape'){keys.clear();if($('panel').open){e.preventDefault();closePanel({capturePointer:true});}else if(state.playing&&!document.pointerLockElement)settingsPanel();return;}
  if(isInput())return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if($('panel').open)return;
  keys.add(e.code);if(e.repeat||!state.ready)return;
  if(e.code==='KeyM')mapPanel();if(e.code==='KeyP')friendsPanel();
  if(e.code==='KeyE'&&state.playing)interact();
  if(e.code==='KeyQ'&&state.playing){wavePending=true;room.wave();}
  if(e.code==='KeyF'&&state.playing)mouseLook.capture();
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
canvas.addEventListener('wheel',e=>{if(!state.playing)return;e.preventDefault();cameraDistance=THREE.MathUtils.clamp(cameraDistance+e.deltaY*.006,2.5,11);},{passive:false});
window.addEventListener('resize',resize);window.addEventListener('beforeunload',()=>room.close());
$('close-panel').onclick=()=>closePanel({capturePointer:true});$('panel').addEventListener('cancel',e=>{e.preventDefault();closePanel({capturePointer:true});});
$('play').onclick=()=>begin({capturePointer:true});
$('minimap-button').onclick=mapPanel;$('open-settings').onclick=settingsPanel;
function creditsPanel(){openPanel('credits',`<h2 class="panel-title">A place we know.</h2><p class="panel-intro">An independent, unofficial interpretation of Worcester Polytechnic Institute. Not affiliated with or endorsed by WPI.</p><p class="small-note">Map geometry © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL. Terrain: USGS 3DEP, public domain. Campus layout checked against WPI’s official campus directory. Buildings are stylized; unmeasured heights and architectural details are estimates. Exterior exploration only.</p><p class="small-note">Three.js 0.180.0 and PeerJS 1.5.5, MIT licenses. Original procedural models, tree meshes and authored character poses. No third-party photographs, map tiles, or models are used in the scene.</p><p class="small-note">Multiplayer uses PeerJS’s public signaling service. Movement, display name, avatar color, waves and chat are sent to room participants. Room data is not saved by this site.</p><div class="button-row"><button class="panel-action" id="credits-close">Back to campus</button></div>`);}
$('panel-content').addEventListener('click',e=>{if(e.target.id==='credits-close')closePanel();});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fatal('The graphics connection was interrupted. Reload to return to campus.');});
window.addEventListener('error',e=>{if(!state.ready)fatal(e.message||'The campus could not open. Please reload.');});

async function init(){
  try {
    if(!document.createElement('canvas').getContext('webgl2'))throw new Error('This experience needs WebGL 2. Try a current desktop browser with graphics acceleration enabled.');
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
    world=await createWorld(scene,progress);localAvatar=avatar(profile.color,profile.skin);localAvatar.root.visible=false;scene.add(localAvatar.root);
    const spawn=world.collision.safeSpot(SPAWN.x,SPAWN.z);player.x=spawn.x;player.z=spawn.z;
    world.update(0,player,camera);world.prepareReflections(renderer);
    mapImage=paintMap(world.data,1536,true);miniCtx=$('minimap').getContext('2d');await progress(100,'Ready');
    state.ready=true;clearTimeout(loadTimer);update(1/60,performance.now());renderer.render(scene,camera);
    document.body.classList.remove('loading');$('loading-screen').hidden=true;$('title-screen').hidden=false;$('play').disabled=false;requestAnimationFrame(renderFrame);
    // Explicit QA handles: deterministic player placement, camera snapshots and GPU timings.
    if(location.hostname==='127.0.0.1'||location.hostname==='localhost'||location.protocol==='file:')window.campusDebug={
      state,player,world,scene,renderer,camera,room,localAvatar,begin,interact,closePanel,
      look(){return {yaw:lookYaw,pitch:lookPitch,locked:document.pointerLockElement===canvas};},
      goto(x,z){const p=world.collision.safeSpot(x,z);player.x=p.x;player.z=p.z;localAvatar.root.position.y=world.height(p.x,p.z);update(1/60,performance.now());updateHUD();renderer.render(scene,camera);},
      aim(x,y,z){camera.lookAt(x,y,z);renderer.render(scene,camera);},
      setCamera(x,y,z,tx,ty,tz){state.frozen=true;camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);renderer.render(scene,camera);},
      step(n=1){for(let i=0;i<n;i++){update(1/60,performance.now()+i*16.67);renderer.render(scene,camera);}},
      snapshot(){renderer.render(scene,camera);return canvas.toDataURL('image/png');},
      bench(n=40){const gl=renderer.getContext();for(let i=0;i<5;i++)renderer.render(scene,camera);gl.finish();const start=performance.now();for(let i=0;i<n;i++)renderer.render(scene,camera);gl.finish();return {ms:(performance.now()-start)/n,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,webglError:gl.getError(),pixelRatio:renderer.getPixelRatio()};},
      async measureFrames(n=90){const samples=[];let previous=await new Promise(requestAnimationFrame);for(let i=0;i<n;i++){const time=await new Promise(requestAnimationFrame);samples.push(time-previous);previous=time;}samples.sort((a,b)=>a-b);return {meanFrameMs:samples.reduce((a,b)=>a+b)/n,p95FrameMs:samples[Math.floor(n*.95)],visible:!document.hidden};},
      status(){return {ready:state.ready,playing:state.playing,position:{x:player.x,z:player.z},landmarks:world.data.landmarks.length,buildings:world.data.buildings.length,terrain:world.terrainSource};}
    };
    document.documentElement.dataset.ready='true';
  } catch(e){clearTimeout(loadTimer);fatal(e.message);console.error(e);}
}
init();
