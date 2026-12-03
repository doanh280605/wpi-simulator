"""Migrate the complete existing pack once, including all authored overlays.

Do not run only bake_map over a modelled world: that discards measured roofs.
Imported nodes are projected exactly; legacy authored geometry uses one affine
subframe whose deviation from the exact projection is recorded in the audit.
"""
from pathlib import Path
import json,xml.etree.ElementTree as ET,math
from campus_crs import *
ROOT=Path(__file__).resolve().parents[1]
w=json.loads((ROOT/'data/world.json').read_text())
if w.get('coordinateSystem'):raise SystemExit('Already migrated; refusing to migrate twice')
t=json.loads((ROOT/'data/terrain.json').read_text())
for collection in ['buildings','landmarks']:
 for b in w[collection]:
  for key in ['points','originalPoints']:
   if key in b:b[key]=list(map(migrate,b[key]))
  if 'x' in b:b['x'],b['z']=migrate([b['x'],b['z']])
  for key,scale in [('width',SX),('depth',SZ)]:
   if key in b:b[key]*=scale
  if b.get('roofMesh'):
   a=b['roofMesh']
   for i in range(0,len(a),3):a[i]=round(a[i]*SX,3);a[i+2]=round(a[i+2]*SZ,3)
   for i in range(0,len(a),9):
    up=(a[i+5]-a[i+2])*(a[i+6]-a[i])-(a[i+3]-a[i])*(a[i+8]-a[i+2])
    if up<0:a[i+3:i+9]=a[i+6:i+9]+a[i+3:i+6]
  if b.get('roofBoundary'):b['roofBoundary']=[[*migrate(p[:2]),p[2]] for p in b['roofBoundary']]
for key in ['paths','areas']:
 for item in w[key]:item['points']=list(map(migrate,item['points']))
w['trees']=list(map(migrate,w['trees']))
for tree in w.get('treeProfiles',[]):tree['x'],tree['z']=migrate([tree['x'],tree['z']])
for s in w['groundSurfaces']:s['ring']=list(map(migrate,s['ring']));s['holes']=[list(map(migrate,r)) for r in s['holes']]
for s in w.get('groundMarkings',[]):s['points']=list(map(migrate,s['points']))
e=json.loads((ROOT/'data/core-surface-overrides.json').read_text())
for s in e['surfaces']:s['ring']=list(map(migrate,s['ring']));s['holes']=[list(map(migrate,r)) for r in s.get('holes',[])]
for s in e.get('markings',[]):s['points']=list(map(migrate,s['points']))
e['coordinateSystem']=metadata();w['coordinateSystem']=metadata();t['coordinateSystem']=metadata()
t['bounds']=[t['bounds'][0]*SX,t['bounds'][1]*SZ,t['bounds'][2]*SX,t['bounds'][3]*SZ]
# Exact OSM reprojection for route graph and ordinary footprints. Custom-model
# footprints keep their authored frame to match the complete facade migration.
r=ET.parse(ROOT/'data/osm.xml').getroot();nodes={n.get('id'):project(float(n.get('lat')),float(n.get('lon'))) for n in r.findall('node')}
ways={a.get('id'):a for a in r.findall('way')}
for item in w['paths']+w['areas']:
 a=ways.get(item['id'])
 if a is not None:item['points']=[nodes[n.get('ref')] for n in a.findall('nd') if n.get('ref') in nodes]
for name,value in [('world',w),('terrain',t),('core-surface-overrides',e)]:
 (ROOT/f'data/{name}.json').write_text(json.dumps(value,separators=(',',':')))
residuals=[]
for lat in [42.271,42.274,42.2795]:
 for lon in [-71.814,-71.808,-71.802]:
  old=[(lon-LON0)*KX,-(lat-LAT0)*KZ];aff=migrate(old);exact=project(lat,lon)
  residuals.append(dict(lat=lat,lon=lon,projected=exact,affine=aff,residualMetres=math.dist(aff,exact)))
(ROOT/'research/session-1-evidence/coordinate-migration.json').write_text(json.dumps(dict(crs=metadata(),controls=residuals,maxAffineResidualMetres=max(p['residualMetres'] for p in residuals),coverage='Entire existing data pack, terrain grid, authored surface source; runtime scene matrix includes all facade details, vegetation, furniture, camera and people; no y scaling'),indent=2))
print('Scale',SX,SZ,'max affine residual',max(p['residualMetres'] for p in residuals))
