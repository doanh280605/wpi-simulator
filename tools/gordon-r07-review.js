// Review controls for this local artifact only; normal runtime/UI is preserved.
(()=>{
 const views=[
  {id:'quad',label:'Library entrance',p:[94,5,-30],t:[114,5,-27]},
  {id:'south',label:'South facade',p:[132,4.2,31],t:[127,4.8,0]},
  {id:'south-oblique',label:'South corner',p:[104,6,17],t:[128,4,-3]},
 ];
 const bar=document.createElement('div');bar.style.cssText='position:fixed;left:16px;top:16px;z-index:10000;display:flex;gap:8px;padding:10px;background:#f6f3ed;color:#242d2c;border-radius:5px;font:15px Arial;align-items:center';
 document.body.append(bar);const title=document.createElement('strong');title.textContent='Gordon Library';bar.append(title);let d,clear=true;
 const trees=show=>{const group=d.scene.getObjectByName('WPI trees');if(group)group.visible=show;d.renderer.render(d.scene,d.camera);};
 const show=v=>{d.world.setReferenceTime('2026-10-15T16:00:00Z');d.step(1);d.setCamera(...v.p,...v.t);};
 for(const v of views){const button=document.createElement('button');button.textContent=v.label;button.onclick=()=>show(v);bar.append(button);}
 const toggle=document.createElement('button');toggle.textContent='Show trees';toggle.onclick=()=>{clear=!clear;trees(!clear);toggle.textContent=clear?'Show trees':'Clear facade';};bar.append(toggle);
 const walk=document.createElement('button');walk.textContent='Walk around';walk.onclick=()=>{trees(true);d.state.frozen=false;d.goto(107,-27);d.setLook(1.5,.12);};bar.append(walk);
 const state=document.createElement('span');state.textContent='Loading Gordon';bar.append(state);
 async function ready(){
  if(!window.campusDebug?.state.ready){setTimeout(ready,150);return;}
  d=campusDebug;d.begin();d.state.quality='high';d.state.frozen=true;d.goto(107,-27);
  d.renderer.setPixelRatio(1);d.renderer.setSize(1200,900);d.camera.aspect=4/3;d.camera.updateProjectionMatrix();
  show(views[0]);trees(false);state.textContent='Your visual review';
  // The user owns visual review. No automatic captures, benchmarks or QA run,
  // including when an old ?qa=1 link is opened.
 }
 ready();
})();
