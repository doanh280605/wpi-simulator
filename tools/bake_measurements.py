"""Derive conservative wall/eave heights from actual classified survey returns.

Retains OSM ground footprints: MassGIS roofprints have building-lean displacement
and are not automatically interchangeable with ground footprints. The source-age
audit is saved for each landmark. Unity's spring-2021 construction is excluded.
"""
import json, math, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools/geolibs'))
import numpy as np
from PIL import Image,ImageDraw
from shapely.geometry import Polygon,shape,Point,MultiPoint
from shapely.ops import transform,triangulate
from shapely import contains_xy
from campus_crs import CRS_LOCAL,TO_WGS84,FROM_WGS84,metadata
from pyproj import Transformer

KX=111320*math.cos(math.radians(42.274));KZ=110574
im=Image.open(ROOT/'data/massgis-dem.tiff')
dem=np.array(im);sx,sy,_=im.tag_v2[33550];tx,ty=im.tag_v2[33922][3:5]
def ground(x,z):
    lon,lat=TO_WGS84.transform(np.asarray(x),-np.asarray(z))
    u=np.clip((lon-tx)/sx-.5,0,im.width-1.001)
    v=np.clip((ty-lat)/sy-.5,0,im.height-1.001)
    ix=u.astype(int);iz=v.astype(int);fx=u-ix;fz=v-iz
    return ((dem[iz,ix]*(1-fx)+dem[iz,ix+1]*fx)*(1-fz)
      +(dem[iz+1,ix]*(1-fx)+dem[iz+1,ix+1]*fx)*fz)

# Resample with matching pixel-centre bounds; never assume the requested ArcGIS
# bbox survived its automatic aspect-ratio adjustment.
small=im.resize((480,456),Image.Resampling.BILINEAR)
dx=sx*im.width/small.width;dy=sy*im.height/small.height
terrain=dict(width=small.width,height=small.height,
 bounds=[(tx+dx/2+71.808)*KX,-(ty-dy/2-42.274)*KZ,
 (tx+sx*im.width-dx/2+71.808)*KX,-(ty-sy*im.height+dy/2-42.274)*KZ],
 values=[round(float(v),2) for v in np.array(small).ravel()],
 source='USGS / MassGIS 2021 Central-Eastern Massachusetts QL1 LiDAR bare-earth DEM; 480×456 offline resample',
 url='https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/LiDAR/ELEVATION_LIDAR_INT_2013to2021/ImageServer')
# Retain the common authoring subframe for the regular DEM resample. Its maximum
# affine departure from the exact campus projection is recorded in the audit.
terrain['coordinateSystem']=metadata()
sx_frame,sz_frame=metadata()['authoringScale'];terrain['bounds']=[v*(sz_frame if i%2 else sx_frame) for i,v in enumerate(terrain['bounds'])]
(ROOT/'data/terrain.json').write_text(json.dumps(terrain,separators=(',',':')))

w=json.loads((ROOT/'data/world.json').read_text())
cloud=np.load(ROOT/'data/raw/campus-lidar.npz')['points']
total=len(cloud);classes={str(int(c)):int(n) for c,n in zip(*np.unique(cloud[:,3],return_counts=True))}
a=cloud[cloud[:,3]==6];del cloud
east,north=Transformer.from_crs(3857,CRS_LOCAL,always_xy=True).transform(a[:,0],a[:,1]);a[:,0]=east;a[:,1]=-north
cells={}
for i,(x,z) in enumerate(np.floor(a[:,:2]/30).astype(int)):
    cells.setdefault((x,z),[]).append(i)
cells={k:np.asarray(v) for k,v in cells.items()}
features=json.loads((ROOT/'data/massgis-buildings.geojson').read_text())['features']
def project_geo(x,y):
 east,north=FROM_WGS84.transform(x,y);return east,-np.asarray(north)
polys=[transform(project_geo,shape(f['geometry'])) for f in features]
rows=[];measured=0;meshes=0
# These roof types were checked against official exterior photographs. Roof-level
# statistics on a complex building are not interpreted as a giant pitched roof.
flat={'981021226','87658298','87658344','87658306','87658301','87658326','87658345','87658319','87658310','87658349','152166085','87658350'}
messenger=next(b for b in w['buildings'] if b['id']=='977042892')
messenger_poly=Polygon(messenger['points'])
def roof_surface(poly,points,base):
    """Small measured surface for the game; full raw survey stays on workstation."""
    if len(points)<40 or len(points)/poly.area<1.5:return None
    x0,z0,x1,z1=poly.bounds
    boundary=[]
    for i,p in enumerate(poly.exterior.coords[:-1]):
        q=poly.exterior.coords[i+1];n=max(1,math.ceil(math.dist(p,q)/2))
        boundary.extend([(round(p[0]+(q[0]-p[0])*j/n,2),round(p[1]+(q[1]-p[1])*j/n,2)) for j in range(n)])
    coords=boundary+[(round(x,2),round(z,2)) for x in np.arange(x0+1,x1,2) for z in np.arange(z0+1,z1,2) if poly.contains(Point(x,z))]
    heights={};missing=0
    for x,z in coords:
        dd=(points[:,0]-x)**2+(points[:,1]-z)**2
        k=min(32,len(dd)-1);nearest=np.argpartition(dd,k)[:k]
        # Class 6 includes vertical walls and returns below overhangs. A median
        # of the nearest points tears the roof down into those walls. Sample
        # the local upper envelope, then interpolate only this roof surface.
        local=points[dd<2.6**2,2]
        if len(local)<8:local=points[nearest,2]
        if np.min(dd)>16:missing+=1
        heights[(x,z)]=round(float(np.percentile(local,92))-base,2)
    if missing/max(1,len(coords))>.12:return None
    verts=[]
    for tri in triangulate(MultiPoint(coords)):
        if not poly.buffer(.015).covers(tri):continue
        xyz=list(tri.exterior.coords)[:3]
        # x,z polygon positive winding has a downward normal in a y-up world.
        for x,z in reversed(xyz):verts.extend([x,heights[(x,z)],z])
    return dict(roofMesh=verts,roofBoundary=[[x,z,heights[(x,z)]] for x,z in boundary],measuredRoofSurface=True)
for b in w['buildings']:
    poly=Polygon(b['points']).buffer(0);x0,z0,x1,z1=poly.bounds
    ids=[cells[(x,z)] for x in range(math.floor(x0/30),math.floor(x1/30)+1)
      for z in range(math.floor(z0/30),math.floor(z1/30)+1) if (x,z) in cells]
    if not ids:continue
    points=a[np.concatenate(ids)];points=points[contains_xy(poly,points[:,0],points[:,1])]
    if b['id']=='87658299':
        # Studio occupies the two-story plinth below Messenger. The upper hall's
        # roof cannot be used as the height of the lower glass pavilion.
        points=points[~contains_xy(messenger_poly.buffer(.5),points[:,0],points[:,1])]
    edge=np.array([[p.x,p.y] for p in [poly.exterior.interpolate(d) for d in np.arange(0,poly.length,2)]])
    base=float(np.median(ground(edge[:,0],edge[:,1])))
    b['groundElevation']=round(base,2)
    stats=None
    if len(points)>=40:
        p05,p15,p50,p90,p98=np.percentile(points[:,2],[5,15,50,90,98])
        # Roof-edge samples reduce the bias toward a pitched ridge; low annexes
        # remain a limit of a single eave value and are recorded in the audit.
        inner=poly.buffer(-1.5)
        border=points[~contains_xy(inner,points[:,0],points[:,1])]
        eave=float(np.percentile(border[:,2],40)) if len(border)>30 else float(p15)
        if p90-p15<1.8:eave=float(p50)
        if b['id'] in flat:eave=float(p50)
        eave=max(base+2.5,min(eave,float(p90)))
        roof=float(p98)
        stats=dict(count=len(points),ground=round(base,2),eave=round(eave,2),
          p05=round(float(p05),2),median=round(float(p50),2),p90=round(float(p90),2),roof=round(roof,2))
        if b['id']!='988097287' and 2.5<eave-base<50:
            b['height']=round(eave-base,2);b['roofHeight']=round(max(0,float(p90)-eave),2)
            b['roofTop']=round(roof-base,2)
            b['heightSource']='USGS 2021 classified building returns; derived roof levels'
            b['survey']=stats;measured+=1
            surface=roof_surface(poly,points,base)
            if surface:b.update(surface);meshes+=1
    if b['id']=='87658299':
        b['height']=10;b['roofHeight']=0;b['roofTop']=10
        # The exposed glass plinth is flat; its covered roof is hidden by the
        # separately measured upper hall, rather than stretched up to its ridge.
        b.pop('roofMesh',None);b.pop('roofBoundary',None);b['measuredRoofSurface']=False
        b['heightSource']='OSM explicit 10m lower plinth; verified Gensler exterior photos'
    if b['id']=='977042892':b['minHeight']=10;b['baseBuilding']='87658299'
    if b.get('landmark'):
        scores=[poly.intersection(q).area/poly.union(q).area if poly.intersects(q) else 0 for q in polys]
        i=int(np.argmax(scores));f=features[i]['properties']
        rows.append(dict(id=b['id'],name=b['name'],survey=stats,height=b['height'],roofHeight=b.get('roofHeight'),heightSource=b['heightSource'],
          massgisStructure=f['STRUCT_ID'],massgisSourceDate=f['SOURCEDATE'],footprintIoU=round(scores[i],3),
          note='2021 scan predates finished Unity Hall; height remains photo-based' if b['id']=='988097287' else 'OSM ground footprint retained; MassGIS roofprint is independent comparison'))
    l=next((l for l in w['landmarks'] if l['id']==b['id']),None)
    if l:
        for k in ['height','roofHeight','roofTop','heightSource','survey','measuredRoofSurface']:
            if k in b:l[k]=b[k]
w['measurements']=dict(source='USGS MA_CentralEastern_1_2021',acquisition='spring 2021',totalReturns=total,classificationCounts=classes,measuredBuildings=sum(b['heightSource'].startswith('USGS') for b in w['buildings']),
 measuredRoofMeshes=sum(bool(b.get('roofMesh')) for b in w['buildings']),aerialSource='MassGIS spring 2025 imagery',roofprintRelease='MassGIS 2026-05-22; feature source dates vary')
(ROOT/'data/world.json').write_text(json.dumps(w,separators=(',',':')))
(ROOT/'data/building-audit.json').write_text(json.dumps(dict(summary=w['measurements'],landmarks=rows),indent=2))
for r in rows:print(r['name'],r['height'],r['roofHeight'],r['survey'])
print('Measured',measured,'buildings;',total,'returns')
