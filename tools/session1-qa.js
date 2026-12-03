import {loadDataPack,validateDataPack} from '../src/data-pack.js';
import {lampNightFactor,MAX_LOCAL_LIGHTS} from '../src/campus-lamps.js';
import {surfaceHeight} from '../src/walking-surfaces.js';
import {inside} from '../src/physics.js';
import * as THREE from 'three';

const browser=navigator.userAgent.includes('Safari')&&!navigator.userAgent.includes('Chrome')?'safari':'brave';
const mode=location.protocol==='file:'?'standalone':'hosted';
const gameScript=[...document.scripts].find(s=>/\/assets\/campus-[a-f0-9]+\.js/.test(s.src));
const inlineScript=[...document.scripts].find(s=>!s.src&&s.textContent.length>500000&&!s.textContent.startsWith('window.__CAMPUS_DATA__='));
const scriptIdentity=(async()=>gameScript?{scriptURL:gameScript.src}:inlineScript?{inlineScriptSHA256:[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(inlineScript.textContent)))].map(v=>v.toString(16).padStart(2,'0')).join('')}:{scriptMissing:true})();
const ui=document.createElement('aside');ui.style='position:fixed;top:0;right:0;z-index:1000;padding:8px;background:#fff;color:#222;max-width:75vw;font:13px system-ui';ui.innerHTML='<button id="s1-visual">Capture ground and lighting</button> <button id="s1-game">Run gameplay and data gates</button> <button id="s1-network">Run live room</button> <span id="s1-status">Loading</span><pre id="s1-result" style="max-height:20vh;overflow:auto;white-space:pre-wrap"></pre>';document.body.append(ui);
const extra=document.createElement('div');extra.innerHTML='<button id="s1-buildings">Capture 21 approaches</button> <button id="s1-lines">OSM / paving / heights</button> <button id="s1-export">Export standalone report</button>';ui.append(extra);
ui.querySelector('#s1-export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...window.session1LastResult,png:undefined},null,2)],{type:'application/json'}));a.download='session1-'+browser+'-'+mode+'-report.json';a.click();};
const status=ui.querySelector('#s1-status'),result=ui.querySelector('#s1-result');
const wait=async fn=>{const deadline=performance.now()+45000;while(!fn()){if(performance.now()>deadline)throw Error('Timed out');await new Promise(r=>setTimeout(r,100));}};
let firstReadyMs=null;
const ready=async()=>{await wait(()=>window.campusDebug?.state.ready);firstReadyMs??=performance.now();return window.campusDebug;};ready().then(()=>status.textContent='Ready '+browser+' '+mode);
const save=async(name,d,details)=>{
 const png=d.snapshot(),item={name:'session1-'+browser+'-'+mode+'-'+name,png,userAgent:navigator.userAgent,pack:d.world.projectedData.packId,...await scriptIdentity,firstReadyMs,jsHeapBytes:performance.memory?.usedJSHeapSize,errors:window.sessionErrors,...details};
 if(location.protocol!=='file:'){const r=await fetch('/review-capture',{method:'POST',body:JSON.stringify(item)});if(!r.ok)throw Error('Capture save failed '+r.status);}
 else{window.session1LastResult=item;result.textContent=JSON.stringify({...item,png:'canvas captured'},null,2);}
};
const views=[['stratton',[8,17],[15,-23]],['north',[22,-82],[29,-115]],['court',[38,31],[43,-5]],['quad',[-148,21],[-111,-5]],['freeman',[43,-48],[60,-43]],['beech',[-53,47],[-33,26]],['fountain',[19,-42],[18,-58]],['library',[100,-65],[125,-70]],['unity',[95,55],[130,35]],['bikes',[24,95],[26,83]],['earle',[-5,70],[8,64]],['library-steps',[116,-76],[135,-90]]];
const times=[['noon','2026-10-15T16:00:00Z'],['afternoon','2026-10-15T20:30:00Z'],['dusk','2026-10-15T22:15:00Z'],['predawn','2026-10-15T09:00:00Z']];
ui.querySelector('#s1-lines').onclick=async()=>{
 const d=await ready();let overlay=d.scene.getObjectByName('QA ground overlay');
 if(overlay){overlay.visible=!overlay.visible;return;}
 overlay=new THREE.Group();overlay.name='QA ground overlay';
 const add=(points,color)=>{const geo=new THREE.BufferGeometry().setFromPoints(points.map(([x,z])=>new THREE.Vector3(x,d.world.height(x,z)+.15,z)));overlay.add(new THREE.Line(geo,new THREE.LineBasicMaterial({color,depthTest:false})));};
 for(const p of d.world.data.paths.filter(p=>p.outdoor))add(p.points,'#00ffff');
 const colours={concrete:'#fff',asphalt:'#aaa',brick:'#f65',pavers:'#ff0',grass:'#0f0',mulch:'#a63',gravel:'#f9c'};
 for(const s of d.world.data.groundSurfaces)for(const r of [s.ring,...s.holes])add([...r,r[0]],colours[s.material]);
 d.scene.add(overlay);status.textContent='QA: cyan OSM; material outlines; y='+d.world.height(d.player.x,d.player.z).toFixed(2)+' terrain='+d.world.terrainHeight(d.player.x,d.player.z).toFixed(2);
};
ui.querySelector('#s1-buildings').onclick=async()=>{try{
 const d=await ready();d.begin();d.world.setReferenceTime(times[0][1]);d.step();d.renderer.setPixelRatio(1.5);d.renderer.setSize(1200,800,false);d.camera.aspect=1.5;d.camera.updateProjectionMatrix();
 let count=0;for(const l of d.world.data.landmarks){const view=d.world.reviews[l.name]?.views?.[0];if(!view)throw Error('Missing camera '+l.name);const p=[...view.position],t=view.target;p[1]=Math.max(p[1],d.world.height(p[0],p[2])+1.8);d.goto(p[0],p[2]);d.setCamera(...p,...t);await new Promise(requestAnimationFrame);await save('building-'+l.priority,d,{landmark:l.name,camera:{...view,position:p},bench:d.bench(3)});status.textContent='Captured '+(++count)+' approaches';}
 }catch(e){status.textContent='FAIL '+e.message;}};
ui.querySelector('#s1-visual').onclick=async()=>{try{
 const d=await ready();d.begin();d.renderer.setPixelRatio(1.5);d.renderer.setSize(1200,800,false);d.camera.aspect=1.5;d.camera.updateProjectionMatrix();const records=[];
 for(const [time,date]of times){d.world.setReferenceTime(date);d.step();
  for(const [name,p,t]of views){status.textContent='Capturing '+time+' '+name;
   const length=Math.hypot(t[0]-p[0],t[1]-p[1]),px=p[0]+(t[0]-p[0])/length*5,pz=p[1]+(t[1]-p[1])/length*5;
   d.goto(px,pz);d.step();d.localAvatar.root.visible=true;d.setCamera(p[0],d.world.height(...p)+1.8,p[1],t[0],d.world.height(...t)+1.1,t[1]);
   await new Promise(requestAnimationFrame);const bench=d.bench(5),cadence=name==='stratton'?await d.measureFrames(120):{};
   const details={time,date,view:name,camera:{position:d.camera.position.toArray(),target:t},lighting:{solarAltitude:d.world.clock().altitude*180/Math.PI,lampFactor:d.world.lamps.factor,activeLights:d.world.lamps.activeCount,exposure:d.renderer.toneMappingExposure},bench,cadence,memory:d.renderer.info.memory};
   await save(time+'-'+name,d,details);records.push(details);
  }
 }
 // Same camera and people, with lamps disabled, isolates real illumination.
 d.world.setReferenceTime(times[3][1]);d.step();const near=d.world.lamps.points.find(p=>Math.hypot(p.x-8,p.z-17)<25)||d.world.lamps.points[0];const q=near.base.aim;
 d.goto(q[0],q[1]);d.step();d.localAvatar.root.visible=true;d.setCamera(q[0]-4,d.world.height(...q)+2,q[1]+5,q[0],d.world.height(...q)+1,q[1]);
 d.world.lamps.setEnabled(false);d.world.update(0,d.player,d.camera);await save('lamp-off-comparison',d,{});
 d.world.lamps.setEnabled(true);d.world.update(0,d.player,d.camera);await save('lamp-on-comparison',d,{activeLights:d.world.lamps.activeCount});
 status.textContent='Saved '+records.length+' views and lamp comparison; errors '+sessionErrors.length;result.textContent=JSON.stringify({browser,mode,records:records.length,errors:sessionErrors});
 }catch(e){status.textContent='FAIL '+e.message;result.textContent=e.stack;}};
ui.querySelector('#s1-game').onclick=async()=>{try{
 const d=await ready(),checks={};d.begin();d.state.frozen=false;d.world.setReferenceTime(null);d.step();
 checks.playOnly=document.querySelectorAll('#title-screen button').length===1;
 checks.clock=document.getElementById('campus-clock').textContent===new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'}).format(new Date());
 const scene=document.getElementById('scene'),look=d.look();scene.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:300,clientY:300,buttons:0}));scene.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:360,clientY:315,buttons:0}));checks.mouseLook=d.look().yaw!==look.yaw;
 document.getElementById('open-settings').click();const paused=d.look();scene.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:400,clientY:350,buttons:0}));checks.pausedInMenu=d.look().yaw===paused.yaw;d.closePanel();
 const bike=d.world.bikes[0];d.goto(bike.x+.5,bike.z+.5);d.step(20);d.interact();checks.mount=!!d.state.riding;d.step(20);d.interact();checks.park=!d.state.riding;
 const before={...d.player};window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));d.step(30);window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}));checks.walk=Math.hypot(d.player.x-before.x,d.player.z-before.z)>.1;
 checks.safeLandmarks=d.world.data.landmarks.every(l=>{const p=d.world.collision.safeSpot(l.x,l.z);return !d.world.collision.blocked(p.x,p.z);});
 document.getElementById('minimap-button').click();const search=document.getElementById('map-search');search.value='Unity';search.dispatchEvent(new Event('input'));checks.search=!!document.querySelector('#building-list button')?.textContent.includes('Unity');d.closePanel();
 const data=window.__CAMPUS_DATA__||{world:d.world.projectedData,terrain:await (await fetch('../dist/'+(await (await fetch('../dist/release.json')).json()).terrain)).json()};
 checks.validPack=!!validateDataPack(data.world,data.terrain,null);
 let rejected=0;for(const mutate of [w=>delete w.groundSurfaces,w=>w.schemaVersion=0,w=>w.packId='old']){const w=structuredClone(data.world);mutate(w);try{validateDataPack(w,data.terrain,null);}catch{rejected++;}}checks.invalidMapFails=rejected===3;
 const pack={id:data.world.packId,world:'./world-hashed.json',terrain:'./terrain-hashed.json'};let attempts=[];
 await loadDataPack(null,async(url,options)=>{attempts.push({url,cache:options.cache});const value=url===pack.world?structuredClone(data.world):data.terrain;if(options.cache!=='reload'&&url===pack.world)delete value.groundSurfaces;return {ok:true,json:async()=>value};},pack);checks.invalidResponseReloads=attempts.length===4&&attempts[2].cache==='reload';
 let failed=false;try{await loadDataPack(null,async()=>({ok:false}),pack);}catch{failed=true;}checks.failedDownloadVisible=failed;
 checks.lampCycle=lampNightFactor(10)===0&&lampNightFactor(-8)===1&&lampNightFactor(-1)>0&&lampNightFactor(-1)<1;
 checks.lightBudget=d.world.lamps.lights.length===MAX_LOCAL_LIGHTS&&d.world.lamps.lights.every(l=>!l.castShadow&&l.distance<=23);
 checks.bridge=d.world.data.groundSurfaces.filter(s=>s.support).every(s=>s.support.points.slice(1).every((b,i)=>{const a=s.support.points[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,y=Math.max(d.world.terrainHeight(x,z),surfaceHeight(s,x,z,d.world.terrainHeight))+.045;return Math.abs(d.world.height(x,z,y)-y)<.001;}));
 checks.sceneMigration=d.camera.parent===d.scene&&d.scene.scale.z>1.004;
 const report={checks,pass:Object.values(checks).every(Boolean),errors:sessionErrors,bench:d.bench(10),cadence:await d.measureFrames(120),resources:performance.getEntriesByType('resource').map(r=>({url:r.name,transferSize:r.transferSize,encodedBodySize:r.encodedBodySize}))};await save('game-gates',d,report);status.textContent=report.pass?'PASS gameplay and data gates':'FAIL gameplay gates';result.textContent=JSON.stringify(report,null,2);
 }catch(e){status.textContent='FAIL '+e.message;result.textContent=e.stack;}};
ui.querySelector('#s1-network').onclick=async()=>{const d=await ready(),events=[],host=new d.room.constructor(e=>events.push(e)),guest=new d.room.constructor(()=>{});host.channel?.close();guest.channel?.close();host.channel=guest.channel=null;status.textContent='Testing real WebRTC room';try{
 const code=crypto.randomUUID().slice(0,8);await host.open(code,true);await wait(()=>host.connected);await guest.open(code,false);await wait(()=>guest.connected&&host.connections.size===1);host.update({x:26,y:.25,z:83,rotation:0,name:'QA Host',color:'#923d3b'},performance.now());guest.update({x:28,y:1.25,z:83,rotation:0,name:'QA Guest',color:'#4d6470'},performance.now());guest.chat('QA Guest','Campus test');guest.wave();await wait(()=>host.states.get(guest.id)?.y===1.25&&events.some(e=>e.type==='chat')&&events.some(e=>e.type==='wave'));status.textContent='PASS real room/state/chat/wave';await save('network',d,{pass:true,transport:'WebRTC DataChannel; BroadcastChannel disabled',remoteY:host.states.get(guest.id)?.y});
 }catch(e){status.textContent='FAIL '+e.message;}finally{host.close();guest.close();host.channel?.close();guest.channel?.close();}};
