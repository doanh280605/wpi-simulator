// Self-contained file:// QA: one local evidence download, no server required.
const bar=document.createElement('div');bar.style='position:fixed;top:12px;left:12px;background:#fff;color:#222;padding:10px;z-index:10000;font:16px system-ui';bar.textContent='Loading vegetation source views';document.body.append(bar);
const frame=()=>new Promise(requestAnimationFrame);
async function run(){
 const d=campusDebug;d.begin();d.closePanel();d.state.frozen=true;d.state.quality='high';d.localAvatar.root.visible=false;d.world.setReferenceTime('2026-10-15T16:00:00Z');d.step();
 const evidence={identity:window.__VEG_IDENTITY__,errors:window.__VEG_ERRORS__,views:[]};
 for(const c of window.__VEG_CAMERAS__){const [W,H]=c.sourceSize,[cx,cy]=c.principalPoint,f=c.focalPixels,n=d.camera.near;
  d.renderer.setPixelRatio(1);d.renderer.setSize(1200,Math.round(1200*H/W));d.world.foliage.update(0,{x:c.position[0],y:c.position[1],z:c.position[2]});
  d.camera.position.fromArray(c.position);d.camera.quaternion.fromArray(c.quaternion);d.camera.fov=c.fov;d.camera.aspect=W/H;
  d.camera.projectionMatrix.makePerspective(-cx/f*n,(W-cx)/f*n,cy/f*n,-(H-cy)/f*n,n,d.camera.far);d.camera.projectionMatrixInverse.copy(d.camera.projectionMatrix).invert();
  await frame();await frame();const png=d.snapshot(),cost=d.bench(12);
  evidence.views.push({source:c.sourceId,camera:c,png,cost,webglError:d.renderer.getContext().getError(),planting:d.world.unity.landscape.group.userData.plantingStats});
 }
 // A short actual body jump proves the packaged actor still jumps and lands.
 d.goto(118,24);d.state.frozen=true;d.world.footMotion.reset(d.player,false);d.step(8);const start=d.player.y;let peak=start,air=false;
 d.input('Space',true);for(let i=0;i<90;i++){d.step(1,1/60);peak=Math.max(peak,d.player.y);air||=d.world.footMotion.state.airborne;}d.input('Space',false);
 evidence.jump={airborne:air,height:peak-start,landed:d.world.footMotion.state.grounded};
 const a=document.createElement('a');a.download='wpi-unity-vegetation-evidence.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(evidence)],{type:'application/json'}));a.click();bar.textContent='Saved vegetation comparisons and jump evidence';
}
function ready(){if(!window.campusDebug)return setTimeout(ready,100);run().catch(e=>{bar.textContent=String(e);console.error(e);});}ready();
