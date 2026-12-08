import * as THREE from 'three';
import {surfaceHeight} from './walking-surfaces.js';

export function buildBridgeEdges(scene,data,height){
  const p=[],barriers=[];
  const box=new THREE.BoxGeometry(1,1,1),up=new THREE.Vector3(0,1,0),dummy=new THREE.Object3D();
  function beam(a,b,width){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),direction=end.clone().sub(start);
    dummy.position.copy(start).add(end).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(up,direction.clone().normalize());dummy.scale.set(width,direction.length(),width);dummy.updateMatrix();
    const geo=box.clone().applyMatrix4(dummy.matrix).toNonIndexed();p.push(...geo.attributes.position.array);geo.dispose();
  }
  for(const s of data.groundSurfaces.filter(s=>s.support&&s.support.rails!==false)){
    const points=s.support.points;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
      for(const side of [-1,1]){
        const edge=t=>{const x=a[0]+dx*t+nx*side*s.support.width/2,z=a[1]+dz*t+nz*side*s.support.width/2;return [x,surfaceHeight(s,x,z,height)+.045,z];};
        const start=edge(0),end=edge(1);barriers.push({a:[start[0],start[2]],b:[end[0],end[2]],bottom:Math.min(start[1],end[1])-.15,top:Math.max(start[1],end[1])+1.05});
        for(const rise of [.25,1.02])beam([start[0],start[1]+rise,start[2]],[end[0],end[1]+rise,end[2]],.055);
        const n=Math.ceil(len/.8);for(let j=0;j<=n;j++){const q=edge(j/n);beam(q,[q[0],q[1]+1.05,q[2]],j===0||j===n?.08:.028);}
        // A shallow fascia makes the crossing read as a deck above the road.
        beam([start[0],start[1]-.10,start[2]],[end[0],end[1]-.10,end[2]],.17);
      }
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:'#38403c',roughness:.8,metalness:.3}));mesh.name='Bridge deck edges and railings';scene.add(mesh);box.dispose();return barriers;
}
