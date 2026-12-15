import * as THREE from 'three';
import {createWorld} from './world.js';
import {avatar,bicycle,placeBicycle,prepareStudent} from './player.js';
import {paintMap,EXTENT} from './terrain.js';
import {CampusRoom} from './network.js';
import {createMouseLook} from './mouse-look.js';

const $=id=>document.getElementById(id);
const canvas=$('scene'),scene=new THREE.Scene();
const state={playing:false,ready:false,walked:0,riding:null,bikeTransition:null,waypoint:null,quality:'auto',sensitivity:.0025,sound:false};
let saved={};try{saved=JSON.parse(localStorage.getItem('boynton-hill-profile')||'{}');}catch{}
const profile={name:typeof saved.name==='string'?saved.name.slice(0,24):'Visitor',color:saved.color||'#923d3b',skin:saved.skin||'#c2916e'};
const localUnityStart=window.__CAMPUS_START__==='unity'||(location.protocol==='file:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')&&new URLSearchParams(location.search).get('start')==='unity';
const gordonStart=window.__CAMPUS_START__==='gordon'||new URLSearchParams(location.search).get('start')==='gordon';
const SPAWN=gordonStart?{x:107,z:-27}:localUnityStart?{x:100,z:17}:{x:26,z:83};
let jumpPending=false;
const keys=new Set(),player={...SPAWN,rotation:0},camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.15,1800);
scene.add(camera); // Camera shares the complete authored-to-projected migration.
let renderer,world,localAvatar,mapImage,miniCtx,nearestBike,closestLandmark,lastPlace=0,lastFrame=performance.now(),elapsed=0,lookYaw=.2,lookPitch=.19,cameraDistance=4.6,toastTimer,frameTimes=[],nearestPerson,wavePending=false;
const remotes=new Map(),remoteBikes=new Map();
const flat=new THREE.Vector3(),target=new THREE.Vector3(),desired=new THREE.Vector3();
const velocity={x:0,z:0},cameraAnchor=new THREE.Vector3(),smoothTarget=new THREE.Vector3();let cameraTracking=false;
if(localUnityStart)lookYaw=-1.5;
if(gordonStart)lookYaw=-Math.PI/2;
let panelType='',audioContext=null,windGain=null;
let pendingRoom=location.hash.startsWith('#room=')?location.hash.slice(6):'';
const mouseLook=createMouseLook(canvas,{
  playing:()=>state.playing,
  dialog:$('panel'),
  clearInput:()=>{keys.clear();jumpPending=false;velocity.x=velocity.z=0;},
  onState:mode=>{
    document.body.classList.toggle('mouse-captured',mode==='captured');
    $('resume-capture').hidden=!state.playing||mode!=='awaiting-capture';
  },
  onMove:(dx,dy)=>{lookYaw-=dx*state.sensitivity;lookPitch=THREE.MathUtils.clamp(lookPitch+dy*state.sensitivity,-.15,.9);},
  onPause:settingsPanel,
  onResume:()=>closePanel({capturePointer:true}),
});

function fatal(message){$('fatal-message').textContent=message;$('fatal').hidden=false;}
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200);}
function saveProfile(){try{localStorage.setItem('boynton-hill-profile',JSON.stringify(profile));}catch{}}
function progress(n,text){$('loading-bar').style.width=n+'%';$('loading-progress').setAttribute('aria-valuenow',String(n));$('loading-text').textContent=text;return new Promise(resolve=>{let done=false;const finish=()=>{if(!done){done=true;resolve();}};requestAnimationFrame(()=>requestAnimationFrame(finish));setTimeout(finish,document.hidden?0:100);});}
const loadTimer=setTimeout(()=>{if(!state.ready)$('loading-text').textContent='Still shaping the hill. The first visit takes a moment…';},12000);
function escapeHTML(s){const el=document.createElement('span');el.textContent=s;return el.innerHTML;}
function closePanel({capturePointer=false}={}){if($('panel').open)$('panel').close();panelType='';document.body.classList.remove('panel-open');keys.clear();mouseLook.reset();mouseLook.sync();if(capturePointer)mouseLook.capture();}
function openPanel(type,markup){keys.clear();jumpPending=false;panelType=type;$('panel').dataset.panel=type;$('panel-kicker').textContent=({settings:'Settings',map:'Campus map',friends:'Friends',customize:'Character',credits:'Credits'})[type]||type;$('panel-content').innerHTML=markup;document.body.classList.add('panel-open');if(!$('panel').open)$('panel').showModal();mouseLook.release();}
function begin({capturePointer=false}={}){if(!state.ready)return;closePanel();state.playing=true;document.body.classList.add('playing');$('title-screen').hidden=true;$('hud').hidden=false;const p=world.collision.safeSpot(SPAWN.x,SPAWN.z);player.x=p.x;player.z=p.z;localAvatar.root.position.set(p.x,world.height(p.x,p.z),p.z);player.y=localAvatar.root.position.y;world.footMotion.reset(player,false);jumpPending=false;lookYaw=gordonStart?-Math.PI/2:localUnityStart?-1.5:-.65;lookPitch=.12;localAvatar.root.visible=true;mouseLook.sync();if(capturePointer)mouseLook.capture();if(pendingRoom){room.open(pendingRoom,false);pendingRoom='';}}

const room=new CampusRoom(event=>{
  if(event.type==='status'||event.type==='error'){
    const label=$('room-status');if(label)label.textContent=event.text;
    if(event.room&&$('current-code'))$('current-code').textContent=event.room;
    if(event.type==='error')toast(event.text);
  }
  if(event.type==='player'&&world){
    const p=event.player;
    let remote=remotes.get(p.id);
    if(!remote){const model=avatar(p.color,p.skin);scene.add(model.root);const label=document.createElement('div');label.className='player-name';$('player-labels').append(label);remote={model,label,target:p,lastX:p.x,lastZ:p.z,wave:false};model.root.position.set(p.x,Number.isFinite(p.y)?p.y:world.height(p.x,p.z),p.z);remotes.set(p.id,remote);}
    remote.model.setColor(p.color);if(/^#[0-9a-f]{6}$/i.test(p.skin))remote.model.setSkin(p.skin);remote.target=p;remote.label.textContent=p.name;
  }
  if(event.type==='leave'){const r=remotes.get(event.id);if(r){scene.remove(r.model.root);r.model.dispose();r.label.remove();remotes.delete(event.id);}const b=remoteBikes.get(event.id);if(b){scene.remove(b);remoteBikes.delete(event.id);}}
  if(event.type==='reset'){for(const r of remotes.values()){scene.remove(r.model.root);r.model.dispose();r.label.remove();}remotes.clear();for(const b of remoteBikes.values())scene.remove(b);remoteBikes.clear();}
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
  $('save-look').onclick=()=>{saveProfile();if(state.playing)closePanel({capturePointer:true});else begin({capturePointer:true});};
}
function settingsPanel(){
  openPanel('settings',`<div class="settings-tabs" role="tablist" aria-label="Settings sections"><button role="tab" aria-selected="true" aria-controls="settings-controls" id="tab-controls">Controls</button><button role="tab" aria-selected="false" aria-controls="settings-display" id="tab-display">Display</button><button role="tab" aria-selected="false" aria-controls="settings-online" id="tab-online">Online</button></div><section id="settings-controls" role="tabpanel" aria-labelledby="tab-controls"><h2 class="settings-section-title">Movement</h2><div class="control-row"><span>Forward</span><kbd>W</kbd></div><div class="control-row"><span>Back</span><kbd>S</kbd></div><div class="control-row"><span>Left</span><kbd>A</kbd></div><div class="control-row"><span>Right</span><kbd>D</kbd></div><div class="control-row"><span>Sprint</span><kbd>Shift</kbd></div><div class="control-row"><span>Jump / steer in air</span><kbd>Space / WASD</kbd></div><h2 class="settings-section-title">Bike</h2><div class="control-row"><span>Get on / off</span><kbd>E</kbd></div><h2 class="settings-section-title">Camera</h2><div class="control-row"><span>Look around</span><kbd>Mouse</kbd></div><div class="control-row"><span>Zoom</span><kbd>Scroll</kbd></div><h2 class="settings-section-title">World</h2><div class="control-row"><span>Open map</span><kbd>M</kbd></div><div class="control-row"><span>Wave</span><kbd>Q</kbd></div><div class="control-row"><span>Friends & chat</span><kbd>P</kbd></div></section><section id="settings-display" role="tabpanel" aria-labelledby="tab-display" hidden><div class="field"><label for="quality">Picture quality</label><select id="quality"><option value="auto">Auto</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div><div class="field"><label for="look-speed">Look sensitivity</label><input id="look-speed" type="range" min="1" max="7" step=".5" value="${state.sensitivity*1000}"></div><button class="panel-action alt" id="sound-toggle">Ambient sound: ${state.sound?'On':'Off'}</button></section><section id="settings-online" role="tabpanel" aria-labelledby="tab-online" hidden><button class="panel-action alt" id="settings-friends">Friends & chat</button><p class="small-note">${room.active?'Room '+escapeHTML(room.room):'Exploring solo'}</p></section><div class="settings-actions"><button class="panel-action" id="resume">Resume</button><button class="panel-action alt" id="return-title">Main menu</button><button class="text-button" id="edit-look">Character</button><button class="text-button" id="settings-credits">Credits</button></div>`);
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
      const button=document.createElement('button'),name=document.createElement('span'),distance=document.createElement('small');name.textContent=b.name;distance.textContent=Math.round(Math.hypot(b.x-player.x,b.z-player.z))+' m';button.append(name,distance);button.onclick=()=>{state.waypoint=b;closePanel({capturePointer:true});toast(b.name+' marked on your map.');};list.append(button);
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
  if(state.bikeTransition)return;
  if(state.riding){const bike=state.riding,ground=world.height(player.x,player.z,player.y);let p=null,best=Infinity;
    for(const r of [1.15,1.4,1.65])for(let i=0;i<24;i++){const a=player.rotation+i*Math.PI/12,x=player.x+Math.cos(a)*r,z=player.z-Math.sin(a)*r,y=world.height(x,z,ground),dy=Math.abs(y-ground);if(dy>.35||world.collision.blocked(x,z,.48,y))continue;const score=dy*10+r+.12*Math.abs(Math.sin(i*Math.PI/12));if(score<best){best=score;p={x,z};}}
    if(!p){toast('Move to a clearer spot to park.');return;}
    bike.x=player.x;bike.z=player.z;placeBicycle(bike.mesh,bike.x,bike.z,player.rotation,world.height,ground);bike.mesh.visible=true;bike.occupied=false;state.riding=null;state.bikeTransition={remaining:.6,from:{x:player.x,z:player.z},to:p};toast('Bicycle parked.');return;}
  if(nearestBike&&!world.footMotion.state.grounded){toast('Land before getting on a bicycle.');return;}
  if(nearestBike){jumpPending=false;state.riding=nearestBike;nearestBike.occupied=true;nearestBike.mesh.visible=false;state.bikeTransition={remaining:.6,from:{x:player.x,z:player.z},to:{x:nearestBike.x,z:nearestBike.z}};return;}
  if(nearestPerson){wavePending=true;room.wave();toast('You waved to '+nearestPerson.target.name+'.');}
}
const rideModel=bicycle();rideModel.visible=false;rideModel.userData.transient=true;scene.add(rideModel);
function update(dt,time){
  elapsed+=dt;let moved=0;
  if(!Number.isFinite(player.y)){player.y=world.height(player.x,player.z);world.footMotion.reset(player,false);}
  if(state.bikeTransition&&mouseLook.mode()==='captured'){
    const t=state.bikeTransition;t.remaining=Math.max(0,t.remaining-dt);const f=1-t.remaining/.6,e=f*f*(3-2*f);velocity.x=velocity.z=0;
    world.collision.move(player,t.from.x+(t.to.x-t.from.x)*e-player.x,t.from.z+(t.to.z-t.from.z)*e-player.z);
    player.y=world.height(player.x,player.z,player.y);world.footMotion.reset(player,false);jumpPending=false;
    if(t.remaining===0)state.bikeTransition=null;
  }else if(mouseLook.mode()==='captured'){
    let forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    let side=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    const norm=Math.hypot(side,forward),sprint=keys.has('ShiftLeft')||keys.has('ShiftRight');
    if(norm){side/=norm;forward/=norm;}
    const ox=player.x,oz=player.z;
    if(state.riding){
      const tx=(side*Math.cos(lookYaw)-forward*Math.sin(lookYaw))*9,tz=(-forward*Math.cos(lookYaw)-side*Math.sin(lookYaw))*9;
      const blend=1-Math.exp(-dt*(norm?10:18));velocity.x+=(tx-velocity.x)*blend;velocity.z+=(tz-velocity.z)*blend;
      world.collision.move(player,velocity.x*dt,velocity.z*dt);player.y=world.height(player.x,player.z,player.y);world.footMotion.reset(player,false);
    }else world.footMotion.update(player,dt,{forward,side,yaw:lookYaw,sprint,jump:jumpPending||keys.has('Space')});
    jumpPending=false;moved=Math.hypot(player.x-ox,player.z-oz);state.walked+=moved;
    if(moved>.0001){const angle=Math.atan2(ox-player.x,oz-player.z);player.rotation+=Math.atan2(Math.sin(angle-player.rotation),Math.cos(angle-player.rotation))*(1-Math.exp(-dt*12));}
  }else {velocity.x=velocity.z=0;jumpPending=false;}
  localAvatar.root.position.set(player.x,player.y,player.z);localAvatar.root.rotation.y=player.rotation;
  localAvatar.update(dt,moved,!!state.riding,wavePending,world.footHeight,{airborne:!state.riding&&world.footMotion.state.airborne,verticalVelocity:world.footMotion.state.verticalVelocity});wavePending=false;
  rideModel.visible=state.playing&&!!state.riding;if(state.riding)placeBicycle(rideModel,player.x,player.z,player.rotation,world.height,player.y);
  if(state.riding)rideModel.userData.animate(localAvatar.root.userData.motion.phase,localAvatar.root.userData.motion.speed*dt);
  const head=localAvatar.root.position.y+1.55;
  if(state.playing){
    const ahead=1.2;
    target.set(player.x-Math.sin(lookYaw)*ahead,head-.15,player.z-Math.cos(lookYaw)*ahead);
    target.y=Math.max(target.y,world.height(target.x,target.z,player.y)+1.15);
    let distance=cameraDistance+(state.riding?2:0);const horizontal=distance*Math.cos(lookPitch);
    desired.set(player.x+Math.sin(lookYaw)*horizontal,head+Math.sin(lookPitch)*distance+.40,player.z+Math.cos(lookYaw)*horizontal);
    cameraAnchor.set(player.x,head-.12,player.z);
    const cameraRadius=Math.max(.22,camera.near*Math.tan(camera.fov*Math.PI/360)*Math.hypot(1,camera.aspect)+.06);
    const clear=world.collision.cameraFraction(cameraAnchor,desired,cameraRadius);desired.lerpVectors(cameraAnchor,desired,clear);
    desired.y=Math.max(desired.y,world.height(desired.x,desired.z,player.y)+.35);camera.position.lerp(desired,1-Math.exp(-dt*9));
    camera.position.y=Math.max(camera.position.y,world.height(camera.position.x,camera.position.z,player.y)+.30);
    const safe=world.collision.cameraFraction(cameraAnchor,camera.position,cameraRadius);if(safe<1)camera.position.lerpVectors(cameraAnchor,camera.position,safe);
    localAvatar.root.visible=camera.position.distanceTo(cameraAnchor)>1;
    const fov=state.riding?60:(keys.has('ShiftLeft')||keys.has('ShiftRight'))?60:55;
    camera.fov=THREE.MathUtils.damp(camera.fov,fov,5,dt);camera.updateProjectionMatrix();if(!cameraTracking)smoothTarget.copy(target);smoothTarget.lerp(target,1-Math.exp(-dt*14));cameraTracking=true;camera.lookAt(smoothTarget);
  }else{
    cameraTracking=false;
    const t=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.sin(elapsed*.035);
    if(gordonStart){const y=world.height(107,-27);camera.position.set(94,y+5,-30);camera.lookAt(114,y+4.8,-27);}
    else {camera.position.set(-3+t*9,world.height(0,110)+14,126+t*2);camera.lookAt(58,world.height(53,57)+12,56);}
  }
  world.update(dt,player,camera);
  for(const [id,r] of remotes){
    const p=r.target,root=r.model.root,ox=root.position.x,oz=root.position.z;
    root.position.x=THREE.MathUtils.damp(root.position.x,p.x,12,dt);root.position.z=THREE.MathUtils.damp(root.position.z,p.z,12,dt);root.position.y=Number.isFinite(p.y)?THREE.MathUtils.damp(root.position.y,p.y,12,dt):world.height(root.position.x,root.position.z,root.position.y);root.rotation.y+=Math.atan2(Math.sin(p.rotation-root.rotation.y),Math.cos(p.rotation-root.rotation.y))*(1-Math.exp(-12*dt));
    r.model.update(dt,Math.hypot(root.position.x-ox,root.position.z-oz),!!p.riding,r.wave,world.footHeight,{airborne:!!p.airborne,verticalVelocity:p.verticalVelocity||0});r.wave=false;
    if(p.riding){let b=remoteBikes.get(id);if(!b){b=bicycle(p.color);remoteBikes.set(id,b);scene.add(b);}b.visible=true;b.position.copy(root.position);b.rotation.y=root.rotation.y;b.userData.animate(r.model.root.userData.motion.phase,r.model.root.userData.motion.speed*dt);}else if(remoteBikes.has(id))remoteBikes.get(id).visible=false;
    flat.copy(root.position);flat.y+=2.4;flat.applyMatrix4(scene.matrixWorld).project(camera);r.label.style.left=((flat.x+1)*innerWidth/2)+'px';r.label.style.top=((-flat.y+1)*innerHeight/2)+'px';r.label.hidden=!state.playing||flat.z>1||flat.z<0||Math.abs(flat.x)>1||Math.abs(flat.y)>1;
  }
  room.update({x:player.x,y:localAvatar.root.position.y,z:player.z,rotation:player.rotation,name:profile.name,color:profile.color,skin:profile.skin,motion:localAvatar.root.userData.motion.mode,airborne:!state.riding&&world.footMotion.state.airborne,verticalVelocity:world.footMotion.state.verticalVelocity,riding:!!state.riding},time);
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
  if(isInput())return;
  if($('panel').open)return;
  if(!e.repeat&&state.ready){if(e.code==='KeyM')mapPanel();if(e.code==='KeyP')friendsPanel();}
  if(mouseLook.mode()!=='captured')return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if(e.repeat||!state.ready)return;
  keys.add(e.code);
  if(e.code==='Space'&&state.playing&&!state.riding&&!state.bikeTransition)jumpPending=true;
  if(e.code==='KeyE'&&state.playing)interact();
  if(e.code==='KeyQ'&&state.playing){wavePending=true;room.wave();}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
canvas.addEventListener('wheel',e=>{if(mouseLook.mode()!=='captured')return;e.preventDefault();cameraDistance=THREE.MathUtils.clamp(cameraDistance+e.deltaY*.006,2.5,11);},{passive:false});
window.addEventListener('resize',resize);window.addEventListener('beforeunload',()=>room.close());
$('close-panel').onclick=()=>closePanel({capturePointer:true});
$('resume-capture').onclick=()=>mouseLook.capture();
$('play').onclick=()=>begin({capturePointer:true});
$('minimap-button').onclick=mapPanel;$('open-settings').onclick=settingsPanel;
function creditsPanel(){openPanel('credits',`<h2 class="panel-title">A place we know.</h2><p class="panel-intro">An independent, unofficial interpretation of Worcester Polytechnic Institute. Not affiliated with or endorsed by WPI.</p><p class="small-note">Map geometry © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL. Terrain: USGS 3DEP, public domain. Campus layout checked against WPI’s official campus directory. Buildings are stylized; unmeasured heights and architectural details are estimates. Exterior exploration only.</p><p class="small-note">Three.js 0.180.0 and PeerJS 1.5.5, MIT licenses. Original procedural models, tree meshes and authored character poses. Unity masonry uses a prepared material crop from WPI Canto photography; source credit: Worcester Polytechnic Institute. No third-party map tiles or building models are used.</p><p class="small-note">Multiplayer uses PeerJS’s public signaling service. Movement, display name, avatar color, waves and chat are sent to room participants. Room data is not saved by this site.</p><div class="button-row"><button class="panel-action" id="credits-close">Back to campus</button></div>`);}
$('panel-content').addEventListener('click',e=>{if(e.target.id==='credits-close')closePanel({capturePointer:true});});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fatal('The graphics connection was interrupted. Reload to return to campus.');});
window.addEventListener('error',e=>{if(!state.ready)fatal(e.message||'The campus could not open. Please reload.');});

async function init(){
  try {
    if(!document.createElement('canvas').getContext('webgl2'))throw new Error('This experience needs WebGL 2. Try a current desktop browser with graphics acceleration enabled.');
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
    await prepareStudent();world=await createWorld(scene,progress,renderer);localAvatar=avatar(profile.color,profile.skin);localAvatar.root.visible=false;scene.add(localAvatar.root);
    const spawn=world.collision.safeSpot(SPAWN.x,SPAWN.z);player.x=spawn.x;player.z=spawn.z;player.y=world.height(spawn.x,spawn.z);world.footMotion.reset(player,false);
    if((localUnityStart||gordonStart)&&window.__CAMPUS_TEST_TIME__)world.setReferenceTime(window.__CAMPUS_TEST_TIME__);
    world.update(0,player,camera);world.prepareReflections(renderer);
    mapImage=paintMap(world.data,1536,true);miniCtx=$('minimap').getContext('2d');await progress(100,'Ready');
    state.ready=true;clearTimeout(loadTimer);update(1/60,performance.now());renderer.render(scene,camera);
    document.body.classList.remove('loading');$('loading-screen').hidden=true;$('title-screen').hidden=false;$('play').disabled=false;requestAnimationFrame(renderFrame);
    // Explicit QA handles: deterministic player placement, camera snapshots and GPU timings.
    if(location.hostname==='127.0.0.1'||location.hostname==='localhost'||location.protocol==='file:')window.campusDebug={
      state,player,world,scene,renderer,camera,room,localAvatar,remotes,begin,interact,closePanel,
      setLook(yaw,pitch=.12){lookYaw=yaw;lookPitch=pitch;cameraTracking=false;},
      inputState(){return {keys:[...keys],jumpPending};},
      input(code,down){if(down&&code==='Space'&&!keys.has(code)&&!state.riding&&!state.bikeTransition)jumpPending=true;down?keys.add(code):keys.delete(code);},
      look(){return {yaw:lookYaw,pitch:lookPitch,locked:document.pointerLockElement===canvas};},
      goto(x,z){const p=world.collision.safeSpot(x,z,world.height(x,z,player.y));player.x=p.x;player.z=p.z;player.y=world.height(p.x,p.z);localAvatar.root.position.set(p.x,player.y,p.z);world.footMotion.reset(player,false);keys.clear();jumpPending=false;update(1/60,performance.now());updateHUD();renderer.render(scene,camera);},
      aim(x,y,z){camera.lookAt(x,y,z);renderer.render(scene,camera);},
      setCamera(x,y,z,tx,ty,tz){state.frozen=true;camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);renderer.render(scene,camera);},
      step(n=1,dt=1/60){this._time=Math.max(this._time||0,performance.now());for(let i=0;i<n;i++){this._time+=dt*1000;update(dt,this._time);renderer.render(scene,camera);}},
      snapshot(){renderer.render(scene,camera);return canvas.toDataURL('image/png');},
      groundContact(){const p=localAvatar.root.position,ray=new THREE.Raycaster(new THREE.Vector3(p.x*scene.scale.x,p.y+.3,p.z*scene.scale.z),new THREE.Vector3(0,-1,0),0,.7);scene.updateMatrixWorld(true);const targets=scene.children.filter(o=>o.name==='Terrain'||o.name==='Campus paving'||o.name==='Mapped outdoor steps');targets.push(...world.unity.site.group.children.filter(o=>o.name.startsWith('PV0')),...world.unity.group.children.filter(o=>o.material.name.includes('entry paving')));const hit=ray.intersectObjects(targets,true)[0];return hit?{footY:p.y,groundY:hit.point.y,residual:p.y-hit.point.y}:null;},
      soleContacts(){
        scene.updateMatrixWorld(true);const ray=new THREE.Raycaster(),contacts=[];
        const targets=scene.children.filter(o=>['Terrain','Campus paving','Mapped outdoor steps'].includes(o.name));targets.push(...world.unity.site.group.children.filter(o=>o.name.startsWith('PV0')));
        localAvatar.root.traverse(o=>{if(!o.userData.contactSole)return;const p=o.geometry.attributes.position;let min=Infinity,misses=0;
          for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);ray.set(new THREE.Vector3(v.x,v.y+.35,v.z),new THREE.Vector3(0,-1,0));ray.far=1.5;const hit=ray.intersectObjects(targets,true)[0];if(hit)min=Math.min(min,v.y-hit.point.y);else misses++;}
          contacts.push({leg:o.parent.name,stance:o.userData.stance,minResidual:min,misses});
        });return contacts;
      },
      placeBike(bike,x,z,yaw=player.rotation){bike.x=x;bike.z=z;placeBicycle(bike.mesh,x,z,yaw,world.height,player.y);},
      bikeContacts(bike){scene.updateMatrixWorld(true);const targets=scene.children.filter(o=>o.name==='Terrain'||o.name==='Campus paving'||o.name==='Mapped outdoor steps');targets.push(...world.unity.site.group.children.filter(o=>o.name.startsWith('PV0')),...world.unity.group.children.filter(o=>o.material.name.includes('entry paving')));return bike.mesh.userData.wheels.map(w=>{const p=w.getWorldPosition(new THREE.Vector3()),ray=new THREE.Raycaster(new THREE.Vector3(p.x,p.y+.4,p.z),new THREE.Vector3(0,-1,0),0,1.5),hit=ray.intersectObjects(targets,true)[0];return {hub:p.toArray(),rimY:p.y-.495,groundY:hit?.point.y,residual:hit?p.y-.495-hit.point.y:null};});},
      bench(n=40){const gl=renderer.getContext();for(let i=0;i<5;i++)renderer.render(scene,camera);gl.finish();const start=performance.now();for(let i=0;i<n;i++)renderer.render(scene,camera);gl.finish();return {ms:(performance.now()-start)/n,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,webglError:gl.getError(),pixelRatio:renderer.getPixelRatio()};},
      async measureFrames(n=90){const samples=[];let previous=await new Promise(requestAnimationFrame);for(let i=0;i<n;i++){const time=await new Promise(requestAnimationFrame);samples.push(time-previous);previous=time;}samples.sort((a,b)=>a-b);return {meanFrameMs:samples.reduce((a,b)=>a+b)/n,p95FrameMs:samples[Math.floor(n*.95)],visible:!document.hidden};},
      status(){return {ready:state.ready,playing:state.playing,position:{x:player.x,y:player.y,z:player.z},movement:{...world.footMotion.state},collisionTriangles:world.bodyCollision.triangleCount,landmarks:world.data.landmarks.length,buildings:world.data.buildings.length,terrain:world.terrainSource};}
    };
    document.documentElement.dataset.ready='true';
  } catch(e){clearTimeout(loadTimer);fatal(e.message);console.error(e);}
}
init();
