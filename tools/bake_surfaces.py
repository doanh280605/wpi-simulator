"""One outdoor ground plan: projected OSM topology + separate authored edits.

Bridge decks retain their own level/support instead of being flattened into turf.
Incomplete non-campus relations are recorded, never guessed closed.
"""
from pathlib import Path
import sys,json,math
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tools/geolibs'))
from shapely.geometry import Polygon,LineString,box,mapping
from shapely.ops import unary_union
from shapely import make_valid,set_precision
from osm_topology import load,tags,provenance,assemble
w=json.loads((ROOT/'data/world.json').read_text());nodes,ways,relations=load(ROOT/'data/osm.xml',ROOT/'data/osm-campus-relation.xml')
e=json.loads((ROOT/'data/core-surface-overrides.json').read_text())
materials=['asphalt','concrete','pavers','brick','gravel','mulch','grass'];groups={k:[] for k in materials};raised=[]
stats={'indoorWaysExcluded':0,'closedAreasRecovered':0,'outdoorWays':0,'raisedWays':0,'relationsRecovered':0};ledger=[]
def valid(poly):return make_valid(poly).buffer(0)
def put(mat,poly):
 if not poly.is_empty:groups.setdefault(mat,[]).append(valid(poly))
def material(t,kind):
 s=t.get('surface','')
 if s in ['brick','bricks']:return 'brick'
 if s in ['paving_stones','sett','cobblestone','unhewn_cobblestone']:return 'pavers'
 if s in ['gravel','fine_gravel','compacted','dirt','earth','ground','unpaved','sand','wood']:return 'gravel'
 if s in ['asphalt','paved'] or kind not in ['footway','steps','path','cycleway','pedestrian','bridleway']:return 'asphalt'
 return 'concrete'
def rings(poly):
 out=[]
 parts=[poly] if poly.geom_type=='Polygon' else [p for p in poly.geoms if p.geom_type=='Polygon']
 for p in parts:
  if p.area<.12:continue
  ring=lambda a:[[round(x,3),round(y,3)] for x,y in list(a.coords)[:-1]]
  out.append({'ring':ring(p.exterior),'holes':[ring(i) for i in p.interiors if Polygon(i).area>.04]})
 return out
campus,missing=assemble(relations['12130031'],nodes,ways)
if missing or campus.is_empty:raise ValueError('Campus boundary incomplete: '+str(missing))
w['campusBoundary']={'relation':provenance(relations['12130031']),'polygons':rings(campus),'bufferMetres':100}
region=campus.buffer(100)
# Relations retain lawn islands and parking holes. Member outlines never become
# thick pseudo-paths. Source records distinguish imported topology from edits.
for id,rel in relations.items():
 t=tags(rel)
 if t.get('type')!='multipolygon':continue
 shape,missing=assemble(rel,nodes,ways)
 entry=provenance(rel);entry['missing']=missing
 if shape is not None and shape.intersects(region):
  entry['areaMetres2']=round(shape.area,2);stats['relationsRecovered']+=1
  kind=t.get('landuse',t.get('natural',t.get('amenity',t.get('leisure',''))))
  if kind=='parking':put('asphalt',shape)
  elif kind in ['grass','meadow','garden','wood']:put('mulch' if kind=='garden' else 'grass',shape)
  elif t.get('highway') in ['pedestrian','footway']:put(material(t,t['highway']),shape)
  # Keep the same relation geometry available to the base terrain/minimap.
  w['areas']=[a for a in w['areas'] if a['id']!='relation/'+id]
  for i,p in enumerate(rings(shape)):
   if kind in ['grass','meadow','garden','wood','parking']:w['areas'].append(dict(id='relation/'+id,type=kind,points=p['ring'],holes=p['holes'],source=entry))
 ledger.append(entry)
route_records=[];routeFootprints=[]
for path in w['paths']:
 way=ways.get(path['id']);t=tags(way) if way is not None else {};kind=path['type'];path['osm']=provenance(way) if way is not None else {}
 path['layer']=int(t.get('layer','0'));path['level']=t.get('level','0');path['bridge']=t.get('bridge','no');path['tunnel']=t.get('tunnel','no')
 if kind in ['corridor','construction','proposed'] or t.get('indoor') in ['yes','corridor','room']:
  stats['indoorWaysExcluded']+=1;path['outdoor']=False;continue
 path['outdoor']=True
 over=e.get('pathOverrides',{}).get(path['id'],{});
 if over.get('points'):
  path['sourcePoints']=[__import__('campus_crs').project(float(nodes[n.get('ref')].get('lat')),float(nodes[n.get('ref')].get('lon'))) for n in way.findall('nd')]
  path['points']=over['points'];path['geometrySource']=over['source']
 points=path['points'];mat=over.get('material',material(t,kind));width=over.get('width',path['width']);path['renderWidth']=width
 if len(points)<2:continue
 area=t.get('area')=='yes' and len(points)>3 and points[0]==points[-1]
 if area:shape=Polygon(points);stats['closedAreasRecovered']+=1
 else:shape=LineString(points).buffer(width/2,quad_segs=6,join_style='mitre',mitre_limit=2)
 if path['bridge']!='no':
  stats['raisedWays']+=1
  for ring in rings(shape):raised.append(dict(material=mat,**ring,layer=path['layer'],support=dict(id=path['id'],points=points,width=width,mode='landing-linear',offset=.08,source='OSM bridge/landing positions; 2021 DEM at landings. Deck elevations inferred, not surveyed')))
 else:put(mat,shape);routeFootprints.append(shape)
 stats['outdoorWays']+=1
 route_records.append(dict(id=path['id'],osm=path['osm'],width=width,widthSource='authored aerial/photo estimate' if over else 'OSM tag' if 'width'in t else 'unmeasured default',material=mat,layer=path['layer'],level=path['level'],bridge=path['bridge'],tunnel=path['tunnel']))
for a in w['areas']:
 if a['type']=='parking':put('asphalt',Polygon(a['points'],a.get('holes',[])))
# Landcover relations include walkways within a larger lawn/wood boundary.
# Explicit routes win over broad landcover; later traced lawn islands still
# have final priority. Otherwise a correct relation import erases real walks.
routes=unary_union(routeFootprints)
groups['grass']=[g.difference(routes) for g in groups['grass']]
# Unity's already-modelled west skybridge is above an outdoor approach. Carry
# its existing model split into ground clipping and collision, rather than
# treating the entire OSM roof footprint as a ground-level wall.
unity=next(b for b in w['buildings'] if b['id']=='988097287');sx_frame,sz_frame=w['coordinateSystem']['authoringScale']
def unity_part(keep_main):
 ring=unity['points'];out=[]
 def side(p):return ((p[0]/sx_frame-150)*.9895+(p[1]/sz_frame-30)*.1445+20.74)*(1 if keep_main else -1)
 for i,a in enumerate(ring):
  b=ring[(i+1)%len(ring)];da,db=side(a),side(b)
  if da>=0:out.append(a)
  if (da<0<db) or (db<0<da):
   t=da/(da-db);out.append([round(a[0]+(b[0]-a[0])*t,4),round(a[1]+(b[1]-a[1])*t,4)])
 return out
unity['collisionVolumes']=[dict(points=unity_part(True),minHeight=0),dict(points=unity_part(False),minHeight=12.7)]
unity['collisionSource']='Existing photo-authored Unity massing split: west skybridge base 12.7m above lower ground; estimated dimensions, same as rendered model'
floor_footprints=[]
for b in w['buildings']:
 for volume in b.get('collisionVolumes',[b]):
  if len(volume['points'])>=3 and not volume.get('minHeight'):floor_footprints.append(Polygon(volume['points']).buffer(.01))
buildings=unary_union(floor_footprints)
# Authored pavement boundaries override default ribbons in all material classes.
for item in e['surfaces']:
 shape=valid(Polygon(item['ring'],item.get('holes',[])))
 if item.get('replace',True):
  for k in groups:groups[k]=[g.difference(shape) for g in groups[k]]
 put(item['material'],shape)
occupied=Polygon();records=[]
for mat in reversed(materials):
 poly=valid(unary_union(groups[mat]).difference(buildings).difference(occupied));occupied=unary_union([occupied,poly])
 poly=set_precision(poly.simplify(.025,preserve_topology=True),.001)
 records.extend(dict(material=mat,layer=0,**r) for r in rings(poly))
records+=raised
w['groundSurfaces']=records;w['groundMarkings']=e.get('markings',[])
w['groundSource']={'source':'Projected OSM outdoor routes, assembled multipolygons, 2025 MassGIS orthophoto and viewed WPI 2026 panoramas; original vector edits','stats':stats,'manualFeatures':len(e['surfaces']),'limits':'Hidden edges and untagged widths remain estimates. Bridge landing elevations inferred from 2021 terrain. No image pixels in game.'}
w['entrances']=[provenance(n)|{'point':__import__('campus_crs').project(float(n.get('lat')),float(n.get('lon')))} for n in nodes.values() if 'entrance'in tags(n)]
(ROOT/'data/world.json').write_text(json.dumps(w,separators=(',',':')))
(ROOT/'research/session-1-evidence/ground-source-ledger.json').write_text(json.dumps(dict(campus=w['campusBoundary'],relations=ledger,routes=route_records,authoredSource='data/core-surface-overrides.json',sourceDates={'OSM':'2026-12-02 snapshot; per-feature versions/timestamps preserved','imagery':'MassGIS spring 2025','terrain':'USGS spring 2021; NAVD88','panoramas':'WPI July 2026 where original EXIF exists'}),indent=2))
print(json.dumps({'polygons':len(records),**stats,'manualFeatures':len(e['surfaces'])}))
