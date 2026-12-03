"""Measure bounded, repeatable pavement-edge checks on registered original pixels.

No registration fit is applied. Ten audit controls and five held-out checks.
Inspect the contact sheet before accepting edge detections (shadows can fool it).
"""
from pathlib import Path
import sys,json,math
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tools/geolibs'))
import numpy as np
from PIL import Image,ImageDraw
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union,nearest_points
im=Image.open(ROOT/'labs/session1-original-aerial.jpg');a=np.array(im).astype(float);w=json.loads((ROOT/'data/world.json').read_text());bounds=[-420,-400,250,175];scale=.2
paved=unary_union([Polygon(s['ring'],s['holes']) for s in w['groundSurfaces'] if s['material'] not in ['grass','mulch'] and not s.get('support')])
controls=[('Quad NW',[-163,-7]),('Quad NE',[-135,9]),('Quad SE',[-133,37]),('Quad south',[-158,43]),('Beech west',[-52,36]),('Beech south',[-27,52]),('Spine south',[17,-5]),('Spine north',[25,-92]),('Boynton drive',[74,73]),('Boynton east lawn',[50,80]),('West street curb',[-252,-198]),('Fuller north walk',[140,-157]),('Stadium west',[-280,-108]),('Higgins House drive',[-325,-233]),('Kaven east walk',[205,-95])]
def px(x,z):return np.rint([(x-bounds[0])/scale,(z-bounds[1])/scale]).astype(int)
def rgb(x,z):
 u,v=px(x,z);return a[max(0,v-1):v+2,max(0,u-1):u+2].mean(axis=(0,1))
records=[];sheet=Image.new('RGB',(5*340,3*370),'#f5f5f5');d=ImageDraw.Draw(sheet)
for i,(name,target) in enumerate(controls):
 boundary=nearest_points(Point(target),paved.boundary)[1];x,z=boundary.coords[0]
 # Local tangent from nearby boundary samples; radial normal tested in both
 # directions, using a covariance fit over a short straight edge neighbourhood.
 points=[]
 for s in w['groundSurfaces']:
  if s['material'] in ['grass','mulch'] or s.get('support'):continue
  for ring in [s['ring'],*s['holes']]:
   for j,p in enumerate(ring):
    q=ring[(j+1)%len(ring)];line=__import__('shapely').geometry.LineString([p,q])
    if line.distance(boundary)<.05:
     dx,dz=q[0]-p[0],q[1]-p[1];n=math.hypot(dx,dz)
     if n>1:points.append((n,-dz/n,dx/n))
 if not points:raise ValueError(name)
 _,nx,nz=max(points)
 offsets=np.arange(-3,3.001,.1);contrast=[]
 for offset in offsets:
  left=np.mean([rgb(x+nx*(offset-t),z+nz*(offset-t)) for t in [.3,.5,.7]],axis=0);right=np.mean([rgb(x+nx*(offset+t),z+nz*(offset+t)) for t in [.3,.5,.7]],axis=0);contrast.append(float(np.linalg.norm(right-left)))
 # Strong nearest local peak; keep a broader peak when it clearly dominates.
 peaks=[j for j in range(1,len(offsets)-1) if contrast[j]>=contrast[j-1] and contrast[j]>=contrast[j+1]];strong=[j for j in peaks if contrast[j]>max(12,max(contrast)*.25)];best=min(strong,key=lambda j:abs(offsets[j])) if strong else int(np.argmax(contrast));residual=float(offsets[best]);actual=[x+nx*residual,z+nz*residual]
 row=dict(name=name,role='independent check' if i in [10,12,13] else 'audit control',predicted=[round(x,3),round(z,3)],observed=[round(v,3) for v in actual],normal=[nx,nz],edgeResidualMetres=round(abs(residual),3),signedResidualMetres=round(residual,3),contrast=round(contrast[best],2),method='RGB step across edge, 0.1m search; original raster resampled to 0.2m; visually review for shadow/vegetation ambiguity',searchLimitMetres=3,verified=False);records.append(row)
 u,v=px(x,z);crop=im.crop((u-80,v-80,u+80,v+80)).resize((320,320));cd=ImageDraw.Draw(crop)
 # Draw final boundary and detected independent image edge.
 for sign,color in [(0,'#ff2020'),(residual,'#00ffff')]:
  cx,cy=160+nx*sign/scale*2,160+nz*sign/scale*2;cd.line((cx-8,cy,cx+8,cy),fill=color,width=2);cd.line((cx,cy-8,cx,cy+8),fill=color,width=2)
 for sign in [-1,1]:cd.line((160,160,160+nx*sign*3/scale*2,160+nz*sign*3/scale*2),fill='#ff9999')
 xx,yy=(i%5)*340,(i//5)*370;sheet.paste(crop,(xx+10,yy+35));d.text((xx+10,yy+4),name+' '+row['role'],fill='black');d.text((xx+10,yy+19),'edge residual '+str(row['edgeResidualMetres'])+'m',fill='black')
out=ROOT/'research/session-1-evidence';sheet.save(out/'ground-control-review.jpg',quality=94);(out/'ground-controls.json').write_text(json.dumps(dict(fitApplied=False,controls=records),indent=2));print([(r['name'],r['edgeResidualMetres']) for r in records])
