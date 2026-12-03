"""Register original 2025 EPSG:6348 JP2 imagery to the campus metre frame.

Reference-only outputs; no aerial pixels enter dist or the game. Independent
check points are measured in this mosaic, never fitted with roof corners.
"""
from pathlib import Path
import sys,json,math,hashlib,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tools/geolibs'))
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from pyproj import Transformer
from campus_crs import CRS_LOCAL,metadata
Image.MAX_IMAGE_PIXELS=110_000_000
w=json.loads((ROOT/'data/world.json').read_text());out=ROOT/'research/session-1-evidence';out.mkdir(exist_ok=True)
bounds=[-420,-400,250,175];pixel=.2;nx=round((bounds[2]-bounds[0])/pixel);nz=round((bounds[3]-bounds[1])/pixel)
if '--reuse' in sys.argv:
 im=Image.open(ROOT/'labs/session1-original-aerial.jpg');meta=json.loads((out/'aerial-registration.json').read_text())
else:
 transform=Transformer.from_crs(CRS_LOCAL,6348,always_xy=True);image=np.zeros((nz,nx,3),dtype=np.uint8);coverage=np.zeros((nz,nx),dtype=bool);sources=[]
 for path in sorted((ROOT/'data/raw/ortho-2025-original').glob('*.jp2')):
  root=ET.parse(str(path)+'.aux.xml').getroot();ns={'g':'http://www.opengis.net/gml'};lower=list(map(float,root.find('.//g:lowerCorner',ns).text.split()));upper=list(map(float,root.find('.//g:upperCorner',ns).text.split()));crs=root.find('.//g:Envelope',ns).get('srsName');assert crs.endswith('6348')
  im=Image.open(path).convert('RGB');data=np.asarray(im);sx=(upper[0]-lower[0])/im.width;sy=(upper[1]-lower[1])/im.height
  for row in range(0,nz,80):
   xx,zz=np.meshgrid(bounds[0]+(np.arange(nx)+.5)*pixel,bounds[1]+(np.arange(row,min(row+80,nz))+.5)*pixel);east,north=transform.transform(xx,-zz);u=(east-lower[0])/sx-.5;v=(upper[1]-north)/sy-.5;valid=(u>=0)&(u<im.width-1)&(v>=0)&(v<im.height-1);ii=np.clip(np.rint(u).astype(int),0,im.width-1);jj=np.clip(np.rint(v).astype(int),0,im.height-1);image[row:row+len(xx)][valid]=data[jj[valid],ii[valid]];coverage[row:row+len(xx)]|=valid
  sources.append(dict(file=path.name,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),bytes=path.stat().st_size,crs=crs,bounds=[*lower,*upper],pixelMetres=[sx,sy],capture='spring 2025, statewide March 18–April 23; per-tile exact day not supplied'))
  del data,im
 im=Image.fromarray(image);im.save(ROOT/'labs/session1-original-aerial.jpg',quality=95)
 meta=dict(coordinateSystem=metadata(),sourceCRS='EPSG:6348 from each original GMLJP2 envelope',projectionOperation=transform.description,projectionAccuracyMetres=transform.accuracy,outputBounds=bounds,pixelMetres=pixel,coverageFraction=float(coverage.mean()),sources=sources)
 (out/'aerial-registration.json').write_text(json.dumps(meta,indent=2))
def px(p):return ((p[0]-bounds[0])/pixel,(p[1]-bounds[1])/pixel)
# Separate layers keep routes, surveyed building evidence and final polygons
# distinguishable; thin outlines do not conceal the measured pavement edges.
overlay=im.copy();d=ImageDraw.Draw(overlay)
colors={'asphalt':'#84baf0','concrete':'#fff1a0','pavers':'#ff74ec','brick':'#ff8555','gravel':'#fcbfa0','grass':'#78ff84','mulch':'#997454'}
for s in w['groundSurfaces']:
 for ring in [s['ring'],*s['holes']]:d.line([px(p) for p in [*ring,ring[0]]],fill=colors[s['material']],width=2)
for p in w['paths']:
 if p.get('outdoor') and p['type'] in ['footway','path','pedestrian','steps']:d.line([px(q) for q in p['points']],fill='#00e0ff',width=1)
for b in w['buildings']:
 d.line([px(p) for p in [*b['points'],b['points'][0]]],fill='#bdbdbd',width=1)
for x in range(-420,251,20):
 for z in range(-400,176,20):
  a,b=px([x,z]);d.line([(a-3,b),(a+3,b)],fill='white');d.line([(a,b-3),(a,b+3)],fill='white');d.text((a+4,b+2),str(x)+','+str(z),fill='white',stroke_width=1,stroke_fill='black')
overlay.save(out/'aerial-vector-overlay.jpg',quality=93)
for name,box in [('historic',[-20,-80,115,110]),('spine',[-15,-165,90,25]),('quad',[-205,-75,-65,95]),('library-unity',[65,-180,215,105]),('west',[-380,-310,-165,60])]:
 crop=(*px(box[:2]),*px(box[2:]));overlay.crop(crop).save(out/('alignment-'+name+'.jpg'),quality=94);im.crop(crop).save(ROOT/'labs'/('session1-aerial-'+name+'.jpg'),quality=95)
print('Registered original JP2; coverage',meta['coverageFraction'],'output',nx,nz)
