import {readFile,writeFile} from 'node:fs/promises';
let html=await readFile('Boynton-Hill.html','utf8');
html=html.replace('<head>','<head><script>window.qaErrors=[];window.addEventListener("error",e=>window.qaErrors.push(e.message));const ce=console.error;console.error=(...a)=>{qaErrors.push(a.map(String).join(" "));ce(...a);};</script>');
const qa=`<aside id="qa-controls" style="position:fixed;left:10px;top:95px;z-index:100;background:#231f1de8;color:#fff0d6;padding:14px;font:13px monospace;max-width:700px"><div id="qa-report">Waiting for render…</div><button id="qa-test">Run game checks</button><button id="qa-web">Test WebRTC</button><button id="qa-hide">Hide QA</button></aside><script>
const wait=setInterval(async()=>{const d=window.campusDebug;if(!d)return;clearInterval(wait);const m=d.bench(30),frames=await d.measureFrames(60);document.getElementById('qa-report').textContent=JSON.stringify({...d.status(),...m,...frames,errors:window.qaErrors});},1000);
document.getElementById('qa-hide').onclick=()=>document.getElementById('qa-controls').remove();
document.getElementById('qa-test').onclick=()=>{
 const d=window.campusDebug;const checks=[];d.begin();d.step(5);checks.push('walk-start:'+d.state.playing);
 const bike=d.world.bikes[0];d.goto(bike.x+.5,bike.z+.5);d.step(20);d.interact();checks.push('mount:'+!!d.state.riding);d.step(10);d.interact();checks.push('park:'+!d.state.riding);
 let safe=0;for(const b of d.world.data.landmarks){const p=d.world.collision.safeSpot(b.x,b.z);if(!d.world.collision.blocked(p.x,p.z))safe++;}checks.push('safe-landmarks:'+safe);
 d.goto(26,83);d.state.frozen=false;document.getElementById('qa-report').textContent=JSON.stringify({checks,errors:window.qaErrors,...d.bench(30)});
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
