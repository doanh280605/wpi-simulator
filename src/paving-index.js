import {surfaceTriangles} from './ground-surfaces.js';
const cache=new WeakMap();
export function pavingIndex(data){
  if(cache.has(data))return cache.get(data);
  const cells=new Map();
  for(const s of data.groundSurfaces)if(!s.support&&!['grass','mulch'].includes(s.material))for(const tri of surfaceTriangles(s)){
    const x=tri.reduce((n,p)=>n+p[0]/3,0),z=tri.reduce((n,p)=>n+p[1]/3,0),key=Math.floor(x/10)+','+Math.floor(z/10);
    if(!cells.has(key))cells.set(key,[]);cells.get(key).push(...tri.flat());
  }
  for(const [key,values]of cells)cells.set(key,new Float32Array(values));
  const index={*near(x0,z0,x1,z1){
    for(let x=Math.floor((x0-4)/10);x<=Math.floor((x1+4)/10);x++)for(let z=Math.floor((z0-4)/10);z<=Math.floor((z1+4)/10);z++){
      const values=cells.get(x+','+z)||[];
      for(let i=0;i<values.length;i+=6){
        const xs=[values[i],values[i+2],values[i+4]],zs=[values[i+1],values[i+3],values[i+5]];
        if(Math.min(...xs)>x1||Math.max(...xs)<x0||Math.min(...zs)>z1||Math.max(...zs)<z0)continue;
        yield [[xs[0],zs[0]],[xs[1],zs[1]],[xs[2],zs[2]]];
      }
    }
  }};cache.set(data,index);return index;
}
export function clipToTriangle(polygon,triangle){
  let out=polygon;
  for(let i=0;i<3;i++){
    const a=triangle[i],b=triangle[(i+1)%3],side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),input=out;out=[];
    for(let j=0;j<input.length;j++){
      const p=input[j],q=input[(j+1)%input.length],dp=side(p),dq=side(q);
      if(dp<=1e-7)out.push(p);
      if((dp<0&&dq>0)||(dp>0&&dq<0)){const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
    }
    if(!out.length)break;
  }return out;
}
