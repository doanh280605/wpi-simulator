// The browser owns capture. This controller owns Escape and pause transitions.
export function createMouseLook(canvas,{playing,dialog,onMove,onPause,onResume,onState,clearInput},doc=document,win=window) {
  let captured=doc.pointerLockElement===canvas,request=null,skipMotion=true;
  let escapeHeld=false,nativeUnlockUntil=-Infinity;
  const menuOpen=()=>dialog.open;
  dialog.addEventListener('cancel',e=>e.preventDefault());
  const locked=()=>doc.pointerLockElement===canvas;
  const mode=()=>menuOpen()?'paused-menu':playing()&&captured&&locked()?'captured':'awaiting-capture';
  const sync=()=>onState(mode());
  const reset=()=>{skipMotion=true;};
  function release(){
    reset();
    clearInput();
    request=null;
    if(locked()){captured=false;doc.exitPointerLock?.();}
    sync();
  }
  function capture(){
    sync();
    if(!playing()||menuOpen()||locked()||request||!canvas.requestPointerLock)return;
    reset();
    const attempt={};
    request=attempt;
    const rejected=()=>{if(request===attempt){request=null;sync();}};
    try{canvas.requestPointerLock()?.catch(rejected);}catch{rejected();}
  }
  canvas.addEventListener('click',capture);
  win.addEventListener('mousemove',e=>{
    if(mode()!=='captured')return;
    if(skipMotion){skipMotion=false;return;}
    const {movementX:x,movementY:y}=e;
    if(Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x,y)<=300)onMove(x,y);
  },{passive:true});
  doc.addEventListener('pointerlockerror',()=>{request=null;sync();});
  doc.addEventListener('pointerlockchange',e=>{
    const wasCaptured=captured,requested=request!==null;
    captured=locked();
    request=null;
    reset();
    if(captured&&(!requested||!playing()||menuOpen())){release();return;}
    if(wasCaptured&&!captured){
      clearInput();
      if(playing()&&!menuOpen()){
        // Native Escape can unlock before its keydown arrives, or consume it.
        nativeUnlockUntil=e.timeStamp+100;
        onPause();
      }
    }
    sync();
  });
  win.addEventListener('keydown',e=>{
    if(e.code!=='Escape'||(!playing()&&!menuOpen()))return;
    e.preventDefault();
    if(e.repeat||escapeHeld)return;
    escapeHeld=true;
    if(e.timeStamp<=nativeUnlockUntil){nativeUnlockUntil=-Infinity;return;}
    if(menuOpen())onResume();
    else onPause();
  },true);
  win.addEventListener('keyup',e=>{
    if(e.code==='Escape'){escapeHeld=false;nativeUnlockUntil=-Infinity;}
  });
  win.addEventListener('blur',()=>{
    escapeHeld=false;
    nativeUnlockUntil=-Infinity;
    if(playing()&&!menuOpen())onPause();
    else release();
  });
  win.addEventListener('focus',reset);
  return {capture,release,reset,sync,mode};
}
