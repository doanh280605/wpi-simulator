"""OSM tree positions with survey-derived canopy dimensions, no invented trees."""
from pathlib import Path
import json,sys,math
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tools/geolibs'))
import numpy as np
from PIL import Image
from campus_crs import CRS_LOCAL,TO_WGS84
from pyproj import Transformer
w=json.loads((ROOT/'data/world.json').read_text());points=np.load(ROOT/'data/raw/campus-lidar.npz')['points'];points=points[points[:,3]==5]
kx=111320*math.cos(math.radians(42.274));kz=110574
east,north=Transformer.from_crs(3857,CRS_LOCAL,always_xy=True).transform(points[:,0],points[:,1]);points[:,0]=east;points[:,1]=-north
im=Image.open(ROOT/'data/massgis-dem.tiff');grid=np.array(im);sx,sy,_=im.tag_v2[33550];tx,ty=im.tag_v2[33922][3:5]
def ground(x,z):
 lon,lat=TO_WGS84.transform(x,-z);u=int(np.clip((lon-tx)/sx,0,im.width-1));v=int(np.clip((ty-lat)/sy,0,im.height-1));return float(grid[v,u])
profiles=[]
for x,z in w['trees']:
 mask=(np.abs(points[:,0]-x)<6)&(np.abs(points[:,1]-z)<6);near=points[mask];d=(near[:,0]-x)**2+(near[:,1]-z)**2;base=ground(x,z);near=near[(d<36)&(near[:,2]>base+2.5)&(near[:,2]<base+30)]
 if len(near)>25:
  h=float(np.percentile(near[:,2],95))-base;upper=near[near[:,2]>base+h*.5];r=float(np.percentile(np.hypot(upper[:,0]-x,upper[:,1]-z),65));source='2021 USGS vegetation returns around OSM trunk'
 else:h=6.;r=2.;source='OSM trunk; conservative unsurveyed canopy fallback'
 profiles.append(dict(x=x,z=z,height=round(max(3.5,min(22,h)),1),radius=round(max(1.2,min(4.8,r)),1),source=source))
w['treeProfiles']=profiles;w['treeSource']='OSM mapped trunks with 2021 USGS canopy dimensions; no random campus-tree scatter'
(ROOT/'data/world.json').write_text(json.dumps(w,separators=(',',':')));print('Mapped trees:',len(profiles),'survey sized:',sum(p['source'].startswith('2021') for p in profiles))
