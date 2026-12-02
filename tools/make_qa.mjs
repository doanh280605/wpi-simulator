import {readFile,writeFile} from 'node:fs/promises';
let html=await readFile('Boynton-Hill.html','utf8');
html=html.replace('<title>WPI Simulator</title>','<title>WPI Simulator checks</title>');
html=html.replace('<head>',`<head><script>
window.qaErrors=[];window.qaLoading=[];
window.addEventListener('error',e=>window.qaErrors.push(e.message));const ce=console.error;console.error=(...a)=>{qaErrors.push(a.map(String).join(' '));ce(...a);};
const loadingObserver=new MutationObserver(()=>{const loader=document.getElementById('loading-screen'),bar=document.getElementById('loading-progress');if(!loader||!bar)return;if(loader.hidden){loadingObserver.disconnect();return;}const value=Number(bar.getAttribute('aria-valuenow'));if(!qaLoading.some(r=>r.value===value))qaLoading.push({value,title:loader.querySelector('h1')?.textContent,titleHidden:document.getElementById('title-screen').hidden,hudHidden:document.getElementById('hud').hidden});});
loadingObserver.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-valuenow','hidden']});
</script>`);
const qa=`<aside id="qa-controls" style="position:fixed;left:10px;top:95px;z-index:100;background:#231f1de8;color:#fff0d6;padding:14px;font:13px monospace;max-width:700px"><div id="qa-report">Waiting for render…</div><button id="qa-test">Run game checks</button><button id="qa-web">Test WebRTC</button><button id="qa-day">Daylight review</button><button id="qa-landmark">Next landmark</button><button id="qa-hide">Hide QA</button></aside><script>
const wait=setInterval(async()=>{const d=window.campusDebug;if(!d)return;clearInterval(wait);const m=d.bench(30),frames=await d.measureFrames(60);document.getElementById('qa-report').textContent=JSON.stringify({...d.status(),...m,...frames,loading:window.qaLoading,errors:window.qaErrors});},1000);
document.addEventListener('pointerlockchange',()=>{const report=document.getElementById('qa-report');if(report)report.textContent='Pointer lock: '+(document.pointerLockElement===document.getElementById('scene'))+'; settings open: '+document.getElementById('panel').open+'; errors: '+JSON.stringify(window.qaErrors);});
document.getElementById('qa-hide').onclick=()=>document.getElementById('qa-controls').remove();
let reviewIndex=0;
document.getElementById('qa-day').onclick=()=>{const d=window.campusDebug;if(!d)return;d.world.setReferenceTime('2026-10-15T16:00:00Z');d.step(1);document.getElementById('qa-report').textContent='Reference lighting: October noon; production follows Worcester real time.';};
document.getElementById('qa-landmark').onclick=()=>{const d=window.campusDebug;if(!d)return;const l=d.world.data.landmarks[reviewIndex++%21],p=d.world.collision.safeSpot(l.x,l.z+l.depth/2+25);d.goto(p.x,p.z);d.setCamera(p.x,d.world.height(p.x,p.z)+2.2,p.z,l.x,l.ground+Math.min(12,l.height*.55),l.z);document.getElementById('qa-report').textContent=l.name+'; '+l.heightSource+'; roof surface: '+!!l.measuredRoofSurface+'; errors: '+JSON.stringify(window.qaErrors);};
document.getElementById('qa-test').onclick=()=>{
 const d=window.campusDebug;const checks=[];
 checks.push('menu-play-only:'+(document.querySelectorAll('#title-screen button').length===1&&document.querySelector('#title-screen button').textContent==='Play'));
 checks.push('WPI-loader:'+window.qaLoading.every(p=>p.title==='WPI Simulator'&&p.titleHidden&&p.hudHidden));
 checks.push('WPI-menu:'+(document.querySelector('#title-screen h1').textContent==='WPI Simulator'));
 d.begin();d.step(5);checks.push('walk-start:'+d.state.playing);
 checks.push('Worcester-clock:'+(document.getElementById('campus-clock').textContent===new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'}).format(new Date())));
 const scene=document.getElementById('scene'),before=d.look();scene.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:300,clientY:300,buttons:0}));scene.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:360,clientY:315,buttons:0}));checks.push('look-without-click:'+(d.look().yaw!==before.yaw));
 const mm=document.getElementById('minimap-button'),r=mm.getBoundingClientRect();checks.push('top-left-circle:'+(r.top<30&&r.left<30&&Math.abs(r.width-r.height)<1&&getComputedStyle(mm).borderRadius==='50%'));
 checks.push('hud-clean:'+(!document.querySelector('.masthead,.control-hints,.toolbar,#interaction,#travel-distance')));
 document.getElementById('open-settings').click();const paused=d.look();scene.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:420,clientY:340,buttons:0}));checks.push('menu-pauses-look:'+(d.look().yaw===paused.yaw));d.closePanel();
 const bike=d.world.bikes[0];d.goto(bike.x+.5,bike.z+.5);d.step(20);d.interact();checks.push('mount:'+!!d.state.riding);d.step(10);d.interact();checks.push('park:'+!d.state.riding);
 let safe=0;for(const b of d.world.data.landmarks){const p=d.world.collision.safeSpot(b.x,b.z);if(!d.world.collision.blocked(p.x,p.z))safe++;}checks.push('safe-landmarks:'+safe);
 d.begin();d.state.frozen=false;document.getElementById('qa-report').textContent=JSON.stringify({checks,errors:window.qaErrors,...d.bench(30)});
};
document.getElementById('qa-web').onclick=async()=>{
 const d=window.campusDebug,report=document.getElementById('qa-report'),events=[];
 const host=new d.room.constructor(e=>events.push(e)),guest=new d.room.constructor(()=>{}),code=crypto.randomUUID().slice(0,8);
 const waitFor=async fn=>{const deadline=performance.now()+14000;while(!fn()){if(performance.now()>deadline)throw Error('Connection timed out');await new Promise(r=>setTimeout(r,100));}};
 report.textContent='Testing live room, avatar state, chat and wave…';
 try {
  await host.open(code,true);await waitFor(()=>host.connected);await guest.open(code,false);await waitFor(()=>guest.connected);
  host.update({x:26,z:83,rotation:0,name:'QA Host',color:'#923d3b'},performance.now());
  guest.update({x:28,z:83,rotation:0,name:'QA Guest',color:'#4d6470'},performance.now());
  guest.chat('QA Guest','Campus test');guest.wave();
  await waitFor(()=>host.states.has(guest.id)&&events.some(e=>e.type==='chat')&&events.some(e=>e.type==='wave'));
  report.textContent='WebRTC PASS: real room joined, avatar state received, chat received, wave received';
 } catch(e){report.textContent='WebRTC FAIL: '+e.message;}finally{host.close();guest.close();host.channel?.close();guest.channel?.close();}
};
</script>`;
html=html.replace('</body>',()=>qa+'</body>');await writeFile('labs/qa.html',html);console.log('labs/qa.html ready');
