"""Clip paving to the exact displayed terrain triangles, retaining polygon holes.

Shared diagonals prevent hillsides poking through paving, exposed sky cracks,
and floating pools. Compact float32 triangle bytes stay offline/static.
"""
from pathlib import Path
import sys,json,base64,re
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tools/geolibs'))
import numpy as np
import shapely
from shapely.geometry import Polygon,box
w=json.loads((ROOT/'data/world.json').read_text());sx,sz=w['coordinateSystem']['authoringScale'];grid=(ROOT/'src/ground-grid.js').read_text();segments=int(re.search(r'TERRAIN_SEGMENTS=(\d+)',grid)[1]);extent=json.loads(re.search(r'TERRAIN_EXTENT=(\[[^;]+\])',grid)[1])
xs=np.linspace(extent[0]*sx,extent[2]*sx,segments+1);zs=np.linspace(extent[1]*sz,extent[3]*sz,segments+1)
x,z=np.meshgrid(xs[:-1],zs[:-1]);dx=xs[1]-xs[0];dz=zs[1]-zs[0]
a=np.stack([x,z],axis=-1).reshape(-1,2);b=a+[0,dz];c=a+[dx,dz];d=a+[dx,0]
coords=np.concatenate([np.stack([a,b,d],axis=1),np.stack([b,c,d],axis=1)])
cells=shapely.polygons(coords);tree=shapely.STRtree(cells);total=0
for s in w['groundSurfaces']:
 s.pop('meshTriangles',None)
 if s.get('support'):continue
 poly=Polygon(s['ring'],s['holes']);ids=tree.query(poly,predicate='intersects');parts=shapely.intersection(cells[ids],poly);triangles=[]
 for index,part in zip(ids,parts):
  if part.is_empty or part.area<1e-8:continue
  if abs(part.area-cells[index].area)<1e-8:triangles.append(coords[index]);continue
  for t in shapely.constrained_delaunay_triangles(part).geoms:
   p=np.asarray(t.exterior.coords)[:3]
   ab,ac=p[1]-p[0],p[2]-p[0];signed=ab[0]*ac[1]-ab[1]*ac[0]
   if signed>0:p=p[::-1]
   triangles.append(p)
 # Preserve acquired buffer geometry outside the playable terrain rectangle.
 # It does not participate in walking or the in-bounds shared-grid contract.
 remainder=poly.difference(box(xs[0],zs[0],xs[-1],zs[-1]))
 for t in shapely.constrained_delaunay_triangles(remainder).geoms:
  p=np.asarray(t.exterior.coords)[:3];ab,ac=p[1]-p[0],p[2]-p[0]
  if ab[0]*ac[1]-ab[1]*ac[0]>0:p=p[::-1]
  triangles.append(p)
 values=np.asarray(triangles,dtype='<f4')
 for t in values:
  ab,ac=t[1]-t[0],t[2]-t[0]
  if ab[0]*ac[1]-ab[1]*ac[0]>0:t[[1,2]]=t[[2,1]]
 area=sum(Polygon(t).area for t in values)
 if abs(area-poly.area)>max(.015,poly.area*1e-5):raise ValueError('Mesh lost area/holes: '+str((area,poly.area)))
 s['meshTriangles']=base64.b64encode(values.tobytes()).decode();total+=len(values)
w['groundMeshSource']={'terrainSegments':segments,'triangles':total,'frame':'Projected metre data; terrain authoring subframe uses the same scaled grid','method':'Exact polygon / terrain-triangle intersection; constrained triangulation preserves lawn holes'}
(ROOT/'data/world.json').write_text(json.dumps(w,separators=(',',':')));print('Shared terrain/paving mesh:',total,'triangles')
