"""Authored supplemental lighting, with observed fixture family, not a survey."""
from pathlib import Path
import json,sys,math
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tools/geolibs'))
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union,nearest_points
w=json.loads((ROOT/'data/world.json').read_text());e=json.loads((ROOT/'data/core-surface-overrides.json').read_text())
paved=unary_union([Polygon(s['ring'],s['holes']) for s in w['groundSurfaces'] if s['material'] not in ['grass','mulch'] and not s.get('support')])
buildings=unary_union([Polygon(b['points']) for b in w['buildings']]);walk=['footway','path','pedestrian','steps','cycleway']
selected=[]
for p in w['paths']:
 if not p.get('outdoor') or (p['type'] not in walk and not (p['type']=='service' and p['id'] in e['pathOverrides'])) or p.get('bridge')!='no':continue
 line=LineString(p['points']);x,z=line.centroid.coords[0]
 if p['id'] in e['pathOverrides'] or (90<x<205 and -175<z<75) or (-220<x<-160 and -230<z<95):selected.append(p)
lamps=[]
def add(q,zone,source):
 edge=nearest_points(q,paved.boundary)[1];dx,dz=edge.x-q.x,edge.y-q.y;length=math.hypot(dx,dz)
 if length<.1:return
 dx/=length;dz/=length
 # A bike or entrance anchor often sits on grass beside paving. Reverse its
 # normal so the base stays on grass and the head points over the walk.
 if not paved.contains(q):dx=-dx;dz=-dz;aim=Point(edge.x-dx*1.1,edge.y-dz*1.1)
 else:aim=q
 for distance in [.9,1.3,1.9,2.7]:
  base=Point(edge.x+dx*distance,edge.y+dz*distance)
  if paved.distance(base)>=.65 and buildings.distance(base)>.65:
   if any(Point(l['x'],l['z']).distance(base)<12 for l in lamps):return
   lamps.append(dict(id='campus-lamp-'+str(len(lamps)+1),x=round(base.x,3),z=round(base.y,3),aim=[round(aim.x,3),round(aim.y,3)],height=3.8,zone=zone,placement='authored estimate',source=source,clearanceMetres=round(paved.distance(base),3)));return
# Place required entrances/bikes before supplemental route samples.
anchors=[(23,86,'Boynton bikes'),(43,81,'Boynton front walk'),(63,82,'Boynton entrance'),(86,79,'Boynton east walk'),(8,67,'Earle east landing'),(-9,65,'Earle west landing'),(-101,51,'Quad bikes'),(-60,-141,'west bikes'),(-185,44,'Studio bikes'),(115,-67,'Library bikes'),(38,31,'Boynton court'),(-53,47,'Beech loop'),(76,24,'Washburn entrance')]
for x,z,zone in anchors:
 sx,sz=w['coordinateSystem']['authoringScale'];add(Point(x*sx,z*sz),zone,'Supplemental entrance/bike-area placement; authored estimate; exact paving-edge clearance checked')
for p in selected:
 line=LineString(p['points']);n=max(1,math.ceil(line.length/19))
 for i in range(n):add(line.interpolate((i+.5)/n,normalized=True),'route/'+p['id'],'Supplemental route lighting; OSM route and final pavement edge. Gooseneck dark metal/downward shade observed in July 2026 Stratton and Earle panoramas. Position not surveyed.')
w['lamps']=lamps;w['lampSource']={'fixture':'Dark metal curved arm and downward bell shade; observed in WPI Stratton/Earle 2026 panoramas','positions':'All authored supplemental estimates beside final paving, not surveyed fixture coordinates','colour':'Warm white, approximate 2700K','policy':'At most six nearby non-shadowing real lights; shared distant emissive bulbs and ground pools; solar dusk fade'}
(ROOT/'data/world.json').write_text(json.dumps(w,separators=(',',':')))
(ROOT/'data/campus-lamps.json').write_text(json.dumps(dict(coordinateSystem=w['coordinateSystem'],source=w['lampSource'],lamps=lamps),indent=2))
print('Authored lamps',len(lamps),'minimum pavement clearance',min(l['clearanceMetres'] for l in lamps))
