import {EYE_HEIGHT,PLAYER_RADIUS} from './collision.js';

// Metres and seconds in the retained WPI frame. Vertical units are unchanged
// by the scene's horizontal projection adapter. Nominal flat-ground jump:
// h=v²/(2g)=0.767m; flight=2v/g=0.568s. Animation never changes these values.
export const MOTION=Object.freeze({walkSpeed:1.65,runSpeed:4.6,jumpImpulse:5.4,gravity:19,terminalSpeed:46,airAcceleration:7.5,airSpeed:4.6,maxStep:.5,landingMargin:.015,maxDt:.1,substep:1/120,stride:.24});

// Speeds are WPI playtest tuning; Harvard immediate input/sweep algorithms remain.
// Harvard ground-motion's body sweep → bounded step lift → down-sweep support
// sequence is retained. WPI adds jump velocity and bounded air acceleration;
// named Cambridge ground/room overrides are replaced by actual mesh support.
export function createFootMotion(T,collision){
  const eye=new T.Vector3(),start=new T.Vector3(),stepped=new T.Vector3(),delta=new T.Vector3(),velocity=new T.Vector3();
  let jumpHeld=false;
  const state={grounded:false,verticalVelocity:0,supportY:null,airborne:true,ceiling:false,wall:false};
  function reset(pos,onGround=false){eye.set(pos.x,pos.y+EYE_HEIGHT,pos.z);velocity.set(0,0,0);jumpHeld=false;state.grounded=onGround;state.airborne=!onGround;state.verticalVelocity=0;state.supportY=onGround?pos.y:null;}
  function sync(pos){pos.x=eye.x;pos.y=eye.y-EYE_HEIGHT;pos.z=eye.z;state.verticalVelocity=velocity.y;state.airborne=!state.grounded;state.supportY=state.grounded?pos.y:null;}
  function update(pos,dt,input={}){
    eye.set(pos.x,pos.y+EYE_HEIGHT,pos.z);
    const duration=Math.min(MOTION.maxDt,Math.max(0,dt)),steps=Math.max(1,Math.ceil(Math.max(duration/MOTION.substep,Math.hypot(velocity.x,velocity.z)*duration/MOTION.stride))),h=duration/steps;
    let forward=input.forward||0,side=input.side||0;const norm=Math.hypot(forward,side);if(norm>1){forward/=norm;side/=norm;}
    const yaw=input.yaw||0,speed=input.sprint?MOTION.runSpeed:MOTION.walkSpeed;
    const tx=(side*Math.cos(yaw)-forward*Math.sin(yaw))*speed,tz=(-forward*Math.cos(yaw)-side*Math.sin(yaw))*speed;
    state.wall=state.ceiling=false;
    // A reset/spawn must find an actual nearby support before a jump is legal.
    if(!state.grounded&&Math.abs(velocity.y)<1e-8){stepped.copy(eye);if(collision.sweepFootHeight(stepped,-MOTION.landingMargin*2).grounded){eye.copy(stepped);state.grounded=true;}}
    const jumping=!!input.jump&&!jumpHeld&&state.grounded;jumpHeld=!!input.jump;
    if(jumping){velocity.y=MOTION.jumpImpulse;state.grounded=false;}
    for(let i=0;i<steps;i++){
      const supported=state.grounded;
      // Harvard walk.js uses normalized, immediate ground displacement (no skating after release).
      if(supported){velocity.x=tx;velocity.z=tz;}
      else if(norm){
        const ax=tx-velocity.x,az=tz-velocity.z,d=Math.hypot(ax,az),change=Math.min(d,MOTION.airAcceleration*h);
        if(d){velocity.x+=ax/d*change;velocity.z+=az/d*change;}
      }
      const horizontal=Math.hypot(velocity.x,velocity.z);if(horizontal>MOTION.airSpeed){velocity.x*=MOTION.airSpeed/horizontal;velocity.z*=MOTION.airSpeed/horizontal;}
      const mx=velocity.x*h,mz=velocity.z*h;start.copy(eye);
      if(supported){
        const blocked=collision.moveOnFoot(eye,delta.set(mx,0,mz),true).wall;state.wall||=blocked;
        if(blocked&&(mx||mz)){
          stepped.copy(start);collision.sweepFootHeight(stepped,MOTION.maxStep);const lift=stepped.y-start.y;
          if(lift>MOTION.landingMargin){
            collision.moveOnFoot(stepped,delta.set(mx,0,mz));
            const landed=collision.sweepFootHeight(stepped,-lift-MOTION.landingMargin).grounded;
            if(landed&&(stepped.x-eye.x)*mx+(stepped.z-eye.z)*mz>1e-6){eye.copy(stepped);velocity.y=0;continue;}
          }
        }
        stepped.copy(eye);
        if(collision.sweepFootHeight(stepped,-MOTION.maxStep-MOTION.landingMargin).grounded){eye.copy(stepped);velocity.y=0;continue;}
        state.grounded=false;
      }
      // Exact constant-gravity displacement per substep gives frame-rate
      // independent free trajectories, while collision is still swept.
      const vy=velocity.y,dy=vy*h-.5*MOTION.gravity*h*h;velocity.y=Math.max(-MOTION.terminalSpeed,vy-MOTION.gravity*h);
      const hit=collision.move(eye,delta.set(supported?0:mx,dy,supported?0:mz),velocity,PLAYER_RADIUS-.035,false);
      state.ceiling||=hit.ceiling;state.wall||=hit.wall;
      if(hit.ceiling&&velocity.y>0)velocity.y=0;
      state.grounded=hit.grounded&&dy<=0;
      if(state.grounded)velocity.y=0;
    }
    sync(pos);return state;
  }
  return {state,velocity,update,reset};
}
