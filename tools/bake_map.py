"""Bake public OSM XML into small local-metre game geometry. No runtime API calls."""
import json, math, pathlib, xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[1]
LAT0, LON0 = 42.274, -71.808
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110574

def proj(lat, lon):
    return [round((lon-LON0)*KX, 2), round(-(lat-LAT0)*KZ, 2)]

def area(p):
    return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:]+p[:1])))*.5

def number(s, fallback):
    try: return float(str(s).split()[0])
    except (ValueError,TypeError): return fallback

r=ET.parse(ROOT/'data/osm.xml').getroot()
nodes={n.get('id'):proj(float(n.get('lat')), float(n.get('lon'))) for n in r.findall('node')}
buildings=[]; paths=[]; areas=[]; trees=[]
for w in r.findall('way'):
    t={x.get('k'):x.get('v') for x in w.findall('tag')}
    p=[nodes[n.get('ref')] for n in w.findall('nd') if n.get('ref') in nodes]
    if len(p)<2: continue
    if 'building' in t:
        if p[0]==p[-1]: p.pop()
        if len(p)<3 or area(p)<12 or t['building'] in ['roof','construction']: continue
        h=number(t.get('height'), number(t.get('building:levels'), 3 if t['building'] in ['university','college','dormitory'] else 2)*3.6+1.2)
        buildings.append(dict(id=w.get('id'), name=t.get('name',''), points=p,height=h,type=t['building'],roof=t.get('roof:shape',''),heightSource='OSM height' if 'height' in t else 'OSM levels' if 'building:levels' in t else 'estimated'))
    elif 'highway' in t:
        kind=t['highway']
        if kind in ['motorway','motorway_link']:continue
        widths={'footway':2.1,'path':1.8,'pedestrian':5.5,'steps':2.3,'service':4.5,'residential':8,'tertiary':10,'secondary':12,'primary':14,'cycleway':2.8}
        paths.append(dict(id=w.get('id'),points=p,type=kind,width=number(t.get('width'),widths.get(kind,3)),name=t.get('name',''),surface=t.get('surface','')))
    elif any(k in t for k in ['landuse','leisure','natural','amenity']):
        kind=t.get('leisure',t.get('landuse',t.get('natural',t.get('amenity',''))))
        if len(p)>3 and kind in ['grass','meadow','forest','recreation_ground','park','garden','pitch','track','stadium','wood','water','parking']:
            areas.append(dict(id=w.get('id'),points=p,type=kind,name=t.get('name',''),sport=t.get('sport','')))
for n in r.findall('node'):
    t={x.get('k'):x.get('v') for x in n.findall('tag')}
    if t.get('natural')=='tree':trees.append(nodes[n.get('id')])
ids=['87658341','87658289','981021226','87658306','87658350','87658344','87658298','87658326','87658345','87658301','152166125','87658319','988097287','87658314','87658299','87658349','87658315','152166085','87658294','87658333','87658310']
names=['Boynton Hall','Washburn Shops / Stoddard Laboratories','Salisbury Laboratories','Atwater Kent Laboratories','Stratton Hall','Olin Hall','Goddard Hall','Fuller Laboratories','Kaven Hall','Higgins Laboratories','Higgins House','George C. Gordon Library','Unity Hall','Bartlett Center','Innovation Studio','Power House','Alumni Stadium','Sports & Recreation Center','Harrington Auditorium','Alden Memorial','Rubin Campus Center']
landmarks=[]
for i,(id,name) in enumerate(zip(ids,names)):
    b=next((b for b in buildings if b['id']==id),None)
    if b is None:b=next((b for b in areas if b['id']==id),None)
    assert b is not None,(id,name)
    p=b['points']; xs=[p[0] for p in p];zs=[p[1] for p in p]
    b['landmark']=i+1
    landmarks.append(dict(id=id,name=name,priority=i+1,x=round((min(xs)+max(xs))*.5,2),z=round((min(zs)+max(zs))*.5,2),width=round(max(xs)-min(xs),2),depth=round(max(zs)-min(zs),2),height=b.get('height',0),points=p))
world=dict(origin=[LAT0,LON0],bounds=[42.271,-71.814,42.2795,-71.802],buildings=buildings,paths=paths,areas=areas,trees=trees,landmarks=landmarks,source='© OpenStreetMap contributors, ODbL; downloaded 2026-12-02')
(ROOT/'data/world.json').write_text(json.dumps(world,separators=(',',':')))
print(json.dumps({'buildings':len(buildings),'paths':len(paths),'areas':len(areas),'trees':len(trees),'landmarks':landmarks},indent=2))
