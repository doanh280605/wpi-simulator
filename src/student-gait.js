// Foot targets in character metres. During stance, dz/ddistance = 1:
// a foot remains planted as the root advances toward -Z.
export function gaitFoot(phase,side,running){
  const p=((phase+(side==='L'?0:.5))%1+1)%1;
  const stride=1.25+(2.6-1.25)*running,stance=.62+(.32-.62)*running;
  const reach=stride*stance/2;
  if(p<stance)return {z:-reach+stride*p,lift:0,stance:true};
  const t=(p-stance)/(1-stance),ease=t*t*(3-2*t);
  return {z:reach*(1-2*ease),lift:(.105+.12*running)*Math.sin(Math.PI*t),stance:false};
}
