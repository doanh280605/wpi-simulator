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
 const d=window.campusDebug,report=document.getElementById('qa-report'),host=new Peer(),guest=new Peer();let done=false;
 report.textContent='Connecting two real WebRTC peers…';const timeout=setTimeout(()=>{if(!done){report.textContent='WebRTC test timed out';host.destroy();guest.destroy();}},22000);
 host.on('error',e=>report.textContent='Host error: '+e.type);guest.on('error',e=>report.textContent='Guest error: '+e.type);
 host.on('connection',c=>c.on('data',data=>{if(data==='campus-test')c.send('campus-received');}));
 await Promise.all([new Promise(r=>host.on('open',r)),new Promise(r=>guest.on('open',r))]);
 const conn=guest.connect(host.id,{reliable:true});conn.on('open',()=>conn.send('campus-test'));conn.on('data',data=>{done=true;clearTimeout(timeout);report.textContent='WebRTC '+(data==='campus-received'?'PASS: live peer round-trip':'FAIL');host.destroy();guest.destroy();});
};
</script>`;
html=html.replace('</body>',()=>qa+'</body>');await writeFile('labs/qa.html',html);console.log('labs/qa.html ready');
