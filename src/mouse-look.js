// Continuous mouse-look. Pointer lock starts from Play; normal mouse movement is
// also supported when a browser does not grant lock. Neither mode needs dragging.
export function createMouseLook(canvas,{enabled,onMove,onUnlock}) {
  let lastX=null,lastY=null,wasLocked=false;
  const reset=()=>{lastX=null;lastY=null;};
  window.addEventListener('mousemove',event=>{
    const locked=document.pointerLockElement===canvas;
    if(!enabled()||(!locked&&event.target!==canvas)){reset();return;}
    if(locked)onMove(event.movementX,event.movementY);
    else if(lastX!==null)onMove(event.clientX-lastX,event.clientY-lastY);
    lastX=event.clientX;lastY=event.clientY;
  },{passive:true});
  canvas.addEventListener('mouseleave',reset);
  window.addEventListener('blur',reset);
  document.addEventListener('pointerlockchange',()=>{
    const locked=document.pointerLockElement===canvas;
    document.body.classList.toggle('mouse-captured',locked);reset();
    const released=wasLocked&&!locked;wasLocked=locked;
    if(released)onUnlock?.();
  });
  return {
    reset,
    capture(){
      reset();
      if(!enabled()||document.pointerLockElement===canvas||!canvas.requestPointerLock)return;
      try {canvas.requestPointerLock()?.catch(()=>reset());}catch{reset();}
    },
    release(){reset();if(document.pointerLockElement===canvas)document.exitPointerLock?.();},
  };
}
