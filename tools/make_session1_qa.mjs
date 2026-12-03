import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {build} from 'esbuild';
import path from 'node:path';
const script=(await build({entryPoints:['tools/session1-qa.js'],bundle:true,format:'iife',write:false,alias:{three:path.resolve('vendor/three.module.js')}})).outputFiles[0].text;
const inject=s=>s.replace('<head>','<head><script>window.sessionErrors=[];addEventListener("error",e=>sessionErrors.push(e.message));addEventListener("unhandledrejection",e=>sessionErrors.push(String(e.reason)));const originalConsoleError=console.error;console.error=(...a)=>{sessionErrors.push(a.map(String).join(" "));originalConsoleError(...a)};</script>').replace('</body>',()=>'<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script></body>');
await writeFile('labs/session1-standalone.html',inject(await readFile('Boynton-Hill.html','utf8')));
{const source=await readFile('Boynton-Hill.html','utf8'),start=source.indexOf('window.__CAMPUS_DATA__=')+'window.__CAMPUS_DATA__='.length,end=source.indexOf(';</script>',start),broken=JSON.parse(source.slice(start,end));delete broken.world.groundSurfaces;await writeFile('labs/session1-invalid-pack.html',source.slice(0,start)+JSON.stringify(broken)+source.slice(end));}
await writeFile('labs/session1-hosted.html',inject((await readFile('dist/index.html','utf8')).replace('<head>','<head><base href="../dist/">')));
await mkdir('labs/session1-upgrade',{recursive:true});
let old=await readFile('labs/ground-baseline/Boynton-Hill.html','utf8');
const scripts=[...old.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const data=JSON.parse(scripts.find(s=>s.startsWith('window.__CAMPUS_DATA__=')).slice('window.__CAMPUS_DATA__='.length,-1));
for(const kind of ['world','terrain'])await writeFile('labs/session1-upgrade/'+kind+'.json',JSON.stringify(data[kind]));
const oldScript=scripts.at(-1);await writeFile('labs/session1-upgrade/old.js',oldScript);
old=old.replace(/<script>window.__CAMPUS_DATA__=[\s\S]*?<\/script>/,'').replace('<script>'+oldScript+'</script>','<script src="./old.js" defer></script>');
await writeFile('labs/session1-upgrade/old-index.html',old);
await writeFile('labs/session1-upgrade.html',`<!doctype html><html><head><meta charset="utf-8"><title>Session 1 HTTP cache upgrade</title></head><body style="margin:0;background:#eee;font:14px system-ui"><button id="run">Run actual HTTP-cache upgrade</button> <span id="status">Ready</span><iframe style="width:100%;height:86vh;border:0" id="game"></iframe><pre id="result"></pre><script>
const status=document.getElementById('status'),frame=document.getElementById('game'),browser=navigator.userAgent.includes('Safari')&&!navigator.userAgent.includes('Chrome')?'safari':'brave',url='/session1/'+browser+'-warm/app/';
const wait=async fn=>{const deadline=performance.now()+45000;while(!fn()){if(performance.now()>deadline)throw Error('Timed out');await new Promise(r=>setTimeout(r,100));}};
async function stage(value){await fetch('/qa-stage',{method:'POST',body:JSON.stringify({browser:browser+'-warm',stage:value})});}
const load=async()=>{await new Promise(resolve=>{frame.onload=resolve;frame.src=url+'?navigation='+Date.now();});await wait(()=>frame.contentWindow?.campusDebug?.state.ready);return frame.contentWindow.campusDebug;};
document.getElementById('run').onclick=async()=>{const report={browser,userAgent:navigator.userAgent};try{
 status.textContent='Warming previous release and map';await stage('old');let d=await load();report.previous={paths:d.world.data.paths.length,surfaces:d.world.data.groundSurfaces?.length||0,ready:d.state.ready};
 // A second fetch of the stable URL MUST come from the HTTP cache. Resource
 // Timing's transferSize=0 and no corresponding server request prove warming.
 const oldURL=new URL('data/world.json',new URL(url,location.href)).href;
 frame.contentWindow.performance.clearResourceTimings();const warm=await (await frame.contentWindow.fetch(oldURL)).json();await new Promise(frame.contentWindow.requestAnimationFrame);const timing=frame.contentWindow.performance.getEntriesByName(oldURL).at(-1);report.cachedOldMap={transferSize:timing?.transferSize,encodedBodySize:timing?.encodedBodySize,surfaces:warm.groundSurfaces?.length||0};
 status.textContent='Upgrading entry and JavaScript with cache retained';frame.src='about:blank';await stage('new');d=await load();report.upgraded={ready:d.state.ready,pack:d.world.projectedData.packId,schema:d.world.projectedData.schemaVersion,surfaces:d.world.data.groundSurfaces.length,requests:frame.contentWindow.performance.getEntriesByType('resource').map(r=>({url:r.name,transferSize:r.transferSize}))};
 report.pass=report.cachedOldMap.transferSize===0&&report.previous.surfaces===0&&report.upgraded.surfaces>300;
 d.begin();d.world.setReferenceTime('2026-10-15T16:00:00Z');d.goto(8,17);d.step();d.setCamera(8,d.world.height(8,17)+1.8,17,15,d.world.height(15,-23)+1.1,-23);
 for(const [name,p,t]of [['stratton',[8,17],[15,-23]],['north',[22,-82],[29,-115]],['court',[38,31],[43,-5]],['quad',[-148,21],[-111,-5]],['freeman',[43,-48],[60,-43]],['beech',[-53,47],[-33,26]],['fountain',[19,-42],[18,-58]]]){d.goto(...p);d.setCamera(p[0],d.world.height(...p)+1.8,p[1],t[0],d.world.height(...t)+1.1,t[1]);d.localAvatar.root.visible=false;await fetch('/review-capture',{method:'POST',body:JSON.stringify({name:'session1-'+browser+'-http-upgrade-'+name,png:d.snapshot(),report})});}status.textContent=report.pass?'PASS: old cache retained; new paving loaded':'FAIL';document.getElementById('result').textContent=JSON.stringify(report,null,2);
 }catch(e){status.textContent='FAIL '+e.message;document.getElementById('result').textContent=e.stack;}};
</script></body></html>`);
console.log('Session 1 hosted, standalone and real HTTP-cache upgrade fixtures ready');
