// Group the contiguous planes from Cambridge's triangular survey. Cornices,
// dormers, setback wings and opposing faces stay separate even on the same lot.
import {carve,cross} from './facade-clipping.js'

const vertexKey=p=>p.map(v=>Math.round(v*100)).join('/')
export function collectYardFaces(building,values){
  const faces=[],byVertex=new Map()
  for(let j=0;j<values.length;j+=9){
    const pts=[0,3,6].map(k=>[values[j+k],values[j+k+1],values[j+k+2]])
    const [a,b,c]=pts, dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2]
    const x=dy*ez-dz*ey,z=dx*ey-dy*ex,len=Math.hypot(x,z)
    if(len<.0001||Math.abs(dz*ex-dx*ez)>.055*len)continue
    const nx=x/len,nz=z/len, keys=pts.map(vertexKey)
    const adjacent=new Set(keys.flatMap(k=>byVertex.get(k)||[]))
    let f=null
    for(let g of adjacent){
      while(g.parent)g=g.parent
      if(g.nx*nx+g.nz*nz<.99993||pts.some(p=>Math.abs((p[0]-g.base[0])*g.nx+(p[2]-g.base[2])*g.nz)>.045))continue
      if(!f)f=g
      else if(g!==f){g.parent=f;f.parts.push(...g.parts);g.parts=[]}
    }
    if(!f){f={base:a,nx,nz,parts:[]};faces.push(f)}
    f.parts.push({j,pts})
    for(const k of keys){let refs=byVertex.get(k);if(!refs)byVertex.set(k,refs=[]);if(!refs.includes(f))refs.push(f)}
  }
  return faces.filter(f=>!f.parent).map(f=>{
    const {nx,nz,base}=f,tx=nz,tz=-nx
    let l=Infinity,r=-Infinity,bottom=Infinity,top=-Infinity
    for(const {pts} of f.parts)for(const p of pts){
      const u=(p[0]-base[0])*tx+(p[2]-base[2])*tz
      l=Math.min(l,u);r=Math.max(r,u);bottom=Math.min(bottom,p[1]);top=Math.max(top,p[1])
    }
    const x=base[0]+(l+r)*.5*tx,z=base[2]+(l+r)*.5*tz
    const local=([px,y,pz])=>[(px-x)*tx+(pz-z)*tz,y,(px-x)*nx+(pz-z)*nz]
    const parts=f.parts.map(({j,pts})=>({j,tri:pts.map(local)}))
    const contains=(u,y)=>parts.some(({tri})=>{
      const p=[u,y],sign=Math.sign(cross(...tri))
      return tri.every((a,k)=>sign*cross(a,tri[(k+1)%3],p)>=-.0001)
    })
    return {x,z,nx,nz,tx,tz,len:r-l,bottom,top,parts,contains,local,
      at:(u,y,d=0)=>[x+tx*u+nx*d,y,z+tz*u+nz*d]}
  })
}

const rect=(l,b,r,t)=>[[l,b],[r,b],[r,t],[l,t]]
const bbox=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),
  Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]
const overlaps=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
function openingOutline(l,b,r,t,rise,oval){
  if(oval)return Array.from({length:20},(_,i)=>{
    const a=i*Math.PI/10
    return [(l+r+(r-l)*Math.cos(a))*.5,(b+t+(t-b)*Math.sin(a))*.5]
  })
  if(!rise)return rect(l,b,r,t)
  const outline=[[l,b],[r,b]]
  const radius=(r-l)/2,center=(l+r)/2
  for(let i=0;i<=12;i++){
    const angle=i*Math.PI/12
    outline.push([center+radius*Math.cos(angle),t-rise+rise*Math.sin(angle)])
  }
  return outline
}
function surface(B,f,material,tint,poly,d,uv){
  if(poly.length<3)return
  for(let i=1;i+1<poly.length;i++){
    const tri=[poly[0],poly[i],poly[i+1]]
    if(Math.abs(cross(...tri))<1e-7)continue
    B.tri(material,tint,...tri.map(p=>f.at(p[0],p[1],(p[2]||0)+d)),...tri.map(uv))
  }
}
const blank=()=>[0,0]
function boundary(poly,outline,emit){
  for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length]
    if(Math.hypot(b[0]-a[0],b[1]-a[1])<.0001)continue
    for(let k=0;k<outline.length;k++){
      const p=outline[k],q=outline[(k+1)%outline.length]
      if(Math.abs(cross(p,q,a))<.00002&&Math.abs(cross(p,q,b))<.00002){emit(a,b,k);break}
    }
  }
}
function prepareOpening(o){
  const l=o.u-o.w/2,r=o.u+o.w/2,b=o.y,t=b+o.h
  const rise=Math.min(o.arch||0,o.h*.91)
  return {...o,bounds:[l,b,r,t],outline:openingOutline(l,b,r,t,rise,o.oval)}
}
function drawOpening(B,f,o,cut){
  if(o.open)return
  const [l,b,r,t]=o.bounds,depth=Math.abs(o.depth??.21)
  const trim=o.trim??0xd8d0b8, jamb=Math.min(o.jamb??.052,o.h*.1,o.w*.10)
  const inset=p=>[l+jamb+(p[0]-l)*(o.w-2*jamb)/o.w,b+jamb+(p[1]-b)*(o.h-2*jamb)/o.h,p[2]]
  const pane=cut.map(inset),at=(p,d)=>f.at(p[0],p[1],p[2]+d)
  const uv=p=>[(p[0]-l-jamb)/(o.w-2*jamb),(p[1]-b-jamb)/(o.h-2*jamb)]
  const glass=o.glass||(o.door?'door':'street-retail-glass')
  const material=!o.door&&o.reflect!==false&&B.yardPane?B.yardPane(f,o,glass):glass
  surface(B,f,material,o.glassTint??0xffffff,pane,-depth,uv)
  const rims=()=>boundary(cut,o.outline,(p,q,k)=>{
    const a=inset(p),b=inset(q),lip=!o.oval&&k===0&&(o.sill??!o.door)?.085:.028
    B.quad('solid',trim,at(p,0),at(q,0),at(q,lip),at(p,lip))
    B.quad('solid',trim,at(p,lip),at(q,lip),at(b,lip),at(a,lip))
    B.quad('solid',o.reveal??trim,at(a,lip),at(b,lip),at(b,-depth),at(a,-depth))
  })
  if(B.yardTrim&&!o.door){
    B.yardTrim('near',rims)
    // Close the same perimeter all the way back to the same pane. A single
    // beveled return replaces only the subpixel projecting edges at distance.
    B.yardTrim('far',()=>boundary(cut,o.outline,(p,q)=>{
      B.quad('solid',o.reveal??trim,at(p,0),at(q,0),at(inset(q),-depth),at(inset(p),-depth))
    }))
  }else rims()
  if(o.sash===false||o.door)return
  const rail=(l,b,r,t)=>surface(B,f,'solid',o.sashTint??trim,carve(pane,rect(l,b,r,t)),-depth+.024,blank)
  const cols=o.cols??2,rows=o.rows??2,bar=o.bar??.024
  for(let i=1;i<cols;i++){const x=l+o.w*i/cols;rail(x-bar/2,b,x+bar/2,t)}
  for(let i=1;i<rows;i++){const y=b+o.h*i/rows;rail(l,y-bar/2,r,y+bar/2)}
}

// Associate each accepted wall with its original triangle indices. Only paint
// when that triangle reaches the wall pass, preserving existing porch removals.
export function prepareYardWalls(building,values,describe){
  const faces=new Map()
  for(const f of collectYardFaces(building,values)){
    const style=describe(building,f)
    if(!style)continue
    const openings=(style.openings||[]).filter(o=>o.w>0&&o.h>0).map(prepareOpening)
    const info={f,style,openings,decorated:false}
    for(const {j,tri} of f.parts)faces.set(j,{tri,info})
  }
  function drawTriangle(B,info,tri){
    const {f,style,openings}=info
    if(!info.decorated){info.decorated=true;style.decorate?.(B,f)}
    const bounds=bbox(tri),uv=style.uv||[5,4]
    const paint=poly=>surface(B,f,style.wall||'brick',style.tint??0xffffff,poly,0,p=>[p[0]/uv[0],p[1]/uv[1]])
    let pieces=[{poly:tri,bounds}]
    for(const o of openings){
      if(!overlaps(o.bounds,bounds))continue
      const cut=carve(tri,o.outline)
      if(cut.length<3)continue
      drawOpening(B,f,o,cut)
      const next=[]
      for(const part of pieces){
        if(!overlaps(o.bounds,part.bounds)){next.push(part);continue}
        const remainder=[]
        const removed=carve(part.poly,o.outline,remainder)
        if(removed.length<3){next.push(part);continue}
        for(const poly of remainder)next.push({poly,bounds:bbox(poly)})
      }
      pieces=next
    }
    for(const {poly} of pieces)paint(poly)
  }
  return (B,index,retained)=>{
    const face=faces.get(index)
    if(!face)return false
    const paint=()=>{
      if(!retained)drawTriangle(B,face.info,face.tri)
      else for(const polygon of retained){
        const points=polygon.map(face.info.f.local)
        for(let i=1;i+1<points.length;i++)drawTriangle(B,face.info,[points[0],points[i],points[i+1]])
      }
    }
    if(B.yardFace)B.yardFace(face.info.f,paint)
    else paint()
    return true
  }
}
