"""Bake outdoor paving polygons; preserve OSM tags and photograph-based edits.

Photos remain references. Runtime receives only original vector geometry.
"""
from pathlib import Path
import sys,json,math,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tools/geolibs'))
from shapely.geometry import Polygon,LineString,box
from shapely.ops import unary_union
from shapely import make_valid,set_precision
w=json.loads((ROOT/'data/world.json').read_text());raw=ET.parse(ROOT/'data/osm.xml').getroot()
tags={v.get('id'):{t.get('k'):t.get('v') for t in v.findall('tag')} for v in raw.findall('way')}
p=ROOT/'data/core-surface-overrides.json';edits=json.loads(p.read_text()) if p.exists() else {'surfaces':[],'pathOverrides':{}}
materials=['asphalt','concrete','pavers','brick','gravel','mulch','grass'];groups={k:[] for k in materials};stats={'indoorWaysExcluded':0,'closedAreasRecovered':0,'outdoorWays':0}
def valid(poly):
 return make_valid(poly).buffer(0)
def put(mat,poly):
 if not poly.is_empty:groups.setdefault(mat,[]).append(valid(poly))
def material(t,kind):
 s=t.get('surface','')
 if s in ['brick','bricks']:return 'brick'
 if s in ['paving_stones','sett','cobblestone','unhewn_cobblestone']:return 'pavers'
 if s in ['gravel','fine_gravel','compacted','dirt','earth','ground','unpaved','sand']:return 'gravel'
 if s in ['asphalt','paved'] or kind not in ['footway','steps','path','cycleway','pedestrian','bridleway']:return 'asphalt'
 return 'concrete'
for path in w['paths']:
 t=tags.get(path['id'],{});kind=path['type'];level=t.get('level','0')
 if kind in ['corridor','construction','proposed'] or t.get('indoor') in ['yes','corridor','room'] or t.get('tunnel')=='yes' or level not in ['0','0;1','']:
  stats['indoorWaysExcluded']+=1;continue
 points=path['points'];over=edits.get('pathOverrides',{}).get(path['id'],{});mat=over.get('material',material(t,kind));width=over.get('width',path['width'])
 if len(points)<2:continue
 if t.get('area')=='yes' and len(points)>3 and points[0]==points[-1]:
  shape=Polygon(points);stats['closedAreasRecovered']+=1
 else:shape=LineString(points).buffer(width/2,quad_segs=6,join_style='mitre',mitre_limit=2)
 put(mat,shape);stats['outdoorWays']+=1
for area in w['areas']:
 if area['type']=='parking':put('asphalt',Polygon(area['points']))
buildings=unary_union([Polygon(b['points']).buffer(.01) for b in w['buildings'] if len(b['points'])>=3])
# Source-specific edits replace every underlying type in their footprint.
for item in edits.get('surfaces',[]):
 shape=valid(Polygon(item['ring'],item.get('holes',[])))
 if item.get('replace',True):
  for k in groups:groups[k]=[g.difference(shape) for g in groups[k]]
 put(item['material'],shape)
# Remove overlapping materials and building interiors once, offline.
occupied=Polygon();records=[]
for mat in reversed(materials):
 poly=valid(unary_union(groups[mat]).difference(buildings).difference(occupied));occupied=unary_union([occupied,poly])
 # Topology-preserving quantisation, rather than rounding each point across a
 # narrow neck independently (which can create self-crossing earcut contours).
 poly=set_precision(poly.simplify(.025,preserve_topology=True),.001)
 parts=[poly] if poly.geom_type=='Polygon' else [p for p in poly.geoms if p.geom_type=='Polygon']
 for polygon in parts:
  if polygon.area<.12:continue
  ring=lambda a:[[round(x,3),round(y,3)] for x,y in list(a.coords)[:-1]]
  records.append({'material':mat,'ring':ring(polygon.exterior),'holes':[ring(i) for i in polygon.interiors if Polygon(i).area>.04]})
w['groundSurfaces']=records;w['groundMarkings']=edits.get('markings',[]);w['groundSource']={'source':'OSM outdoor surface tags/area topology, 2025 MassGIS orthophoto and viewed WPI 2026 panoramas; original vector edits','stats':stats,'manualFeatures':len(edits.get('surfaces',[])),'limits':'Unmeasured widths use OSM defaults or documented photo estimates; no panorama pixels in game'}
(ROOT/'data/world.json').write_text(json.dumps(w,separators=(',',':')))
print(json.dumps({'polygons':len(records),'vertices':sum(len(s['ring'])+sum(map(len,s['holes'])) for s in records),**stats,'manualFeatures':len(edits.get('surfaces',[]))}))
