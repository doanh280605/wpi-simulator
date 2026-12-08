// Clip convex polygons in elevation coordinates, retaining interpolated depth.
export const cross = (a, b, p) => (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
function split(polygon, a, b) {
  const inside=[],outside=[]
  let prev=polygon.at(-1),before=cross(a,b,prev)
  for(const cur of polygon){
    const after=cross(a,b,cur)
    if((before>0&&after<0)||(before<0&&after>0)){
      const t=before/(before-after),intersection=prev.map((v,i)=>v+(cur[i]-v)*t)
      inside.push(intersection);outside.push(intersection)
    }
    if(after>=0)inside.push(cur)
    if(after<=0)outside.push(cur)
    prev=cur;before=after
  }
  return [inside,outside]
}
export function carve(polygon, outline, remainder) {
  let core=polygon
  for(let i=0;i<outline.length&&core.length>=3;i++){
    const [inside,outside]=split(core,outline[i],outline[(i+1)%outline.length])
    if(remainder&&outside.length>=3)remainder.push(outside)
    core=inside
  }
  return core
}
