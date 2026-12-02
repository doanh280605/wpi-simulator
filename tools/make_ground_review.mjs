import {readFile,writeFile} from 'node:fs/promises';
// Local-only, same camera/lighting comparison against the published model pass.
const views=[['stratton',[8,17],[15,-23]],['north',[22,-82],[29,-115]],['court',[38,31],[43,-5]],['quad',[-148,21],[-111,-5]],['freeman',[43,-48],[60,-43]],['beech',[-53,47],[-33,26]],['fountain',[19,-42],[18,-58]]];
for(const version of ['before','after']){
 let html=await readFile(version==='before'?'labs/ground-baseline/Boynton-Hill.html':'Boynton-Hill.html','utf8');
 html=html.replace('<head>','<head><script>window.groundErrors=[];addEventListener("error",e=>groundErrors.push(e.message));const ce=console.error;console.error=(...a)=>{groundErrors.push(a.map(String).join(" "));ce(...a)};</script>');
 const panel=`<aside style="position:fixed;inset:0;background:#eee;color:#222;z-index:999;font:14px system-ui;overflow:auto"><header style="padding:14px"><strong>Ground ${version}</strong> <button id="capture-ground">Capture seven approaches</button> <span id="ground-status">Loading</span></header><div id="ground-gallery" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;padding:12px"></div></aside><script>
 const views=${JSON.stringify(views)},version='${version}';let d;const frame=()=>new Promise(requestAnimationFrame);
 const status=document.getElementById('ground-status');const poll=setInterval(()=>{if(window.campusDebug){clearInterval(poll);d=campusDebug;status.textContent='Ready';}},100);
 document.getElementById('capture-ground').onclick=async()=>{try{
  d.begin();d.world.setReferenceTime('2026-10-15T16:00:00Z');d.step(1);d.renderer.setPixelRatio(1.5);d.renderer.setSize(1200,800,false);d.camera.aspect=1.5;d.camera.updateProjectionMatrix();
  for(const [name,p,t]of views){status.textContent='Capturing '+name;d.setCamera(p[0],d.world.height(...p)+1.8,p[1],t[0],d.world.height(...t)+1.1,t[1]);await frame();const png=d.snapshot(),bench=d.bench(15),cadence=name==='stratton'?await d.measureFrames(60):{};await fetch('/review-capture',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'ground-'+version+'-'+name,png,camera:{position:d.camera.position.toArray(),target:t},bench,cadence,errors:groundErrors})});const el=document.createElement('figure');el.style.margin='0';el.innerHTML='<img style="width:100%" src="'+png+'"><figcaption>'+name+' · '+JSON.stringify(bench)+'</figcaption>';document.getElementById('ground-gallery').append(el);}
  status.textContent='Saved seven; errors '+JSON.stringify(groundErrors);
 }catch(e){status.textContent='FAIL '+e.stack;}};
 </script>`;
 await writeFile('labs/ground-'+version+'.html',html.replace('</body>',()=>panel+'</body>'));
}
console.log('Ground before/after comparison pages ready');
