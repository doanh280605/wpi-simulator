"""Acquire public source measurements; never runs in the shipped game.

Python dependencies: laspy, lazrs, pyproj, shapely, numpy, Pillow.
Uses the USGS Entwine point-cloud archive and MassGIS 2025 imagery.
"""
import concurrent.futures as cf
import hashlib,json, math, pathlib, ssl, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'tools/geolibs'))
import certifi
import numpy as np
import laspy
from pyproj import Transformer
from PIL import Image

CTX = ssl.create_default_context(cafile=certifi.where())
CACHE = ROOT/'data/raw'; CACHE.mkdir(exist_ok=True)
BASE = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MA_CentralEastern_1_2021'
BOUNDS = [-71.814,42.271,-71.802,42.2795]

def fetch(url, dest):
    dest=pathlib.Path(dest)
    if not dest.exists():
        with urllib.request.urlopen(url, context=CTX, timeout=90) as r:
            dest.write_bytes(r.read())
    return dest

def photos():
    refs=json.loads((ROOT/'labs/reference-urls.json').read_text())
    def one(item):
        key,url=item
        try:
            p=fetch(url, pathlib.Path('/private/tmp')/('wpi-ref-'+key+'.jpg'))
            with Image.open(p) as im: size=im.size
            return key,str(p),size
        except Exception as e:return key,str(e)
    for row in cf.ThreadPoolExecutor(8).map(one,refs.items()):print(row,flush=True)

def lidar():
    ept=json.loads(fetch(BASE+'/ept.json', CACHE/'ept.json').read_text())
    lo=np.array(ept['bounds'][:3]);span=np.array(ept['bounds'][3:])-lo
    trans=Transformer.from_crs(4326,3857,always_xy=True)
    x0,y0=trans.transform(BOUNDS[0],BOUNDS[1]);x1,y1=trans.transform(BOUNDS[2],BOUNDS[3])
    querylo=np.array([x0,y0,100]);queryhi=np.array([x1,y1,310])
    def intersects(key):
        d,x,y,z=map(int,key.split('-'));b=lo+span*np.array([x,y,z])/2**d
        return bool(np.all(b<=queryhi) and np.all(b+span/2**d>=querylo))
    pending=['0-0-0-0'];keys=set();counts={}
    while pending:
        batch=pending;pending=[]
        def hierarchy(k):
            return json.loads(fetch(BASE+'/ept-hierarchy/'+k+'.json',CACHE/('hierarchy-'+k+'.json')).read_text())
        for h in cf.ThreadPoolExecutor(8).map(hierarchy,batch):
            for k,n in h.items():
                if not intersects(k):continue
                if n==-1:pending.append(k)
                elif n>0:keys.add(k);counts[k]=n
    print('Intersecting point-cloud nodes:',len(keys),flush=True)
    def points(k):
        p=fetch(BASE+'/ept-data/'+k+'.laz',CACHE/(k+'.laz'))
        a=laspy.read(p);x=np.array(a.x);y=np.array(a.y);z=np.array(a.z)
        assert len(a.points)==counts[k],f'Truncated point-cloud node {k}'
        mask=(x>=x0)&(x<=x1)&(y>=y0)&(y<=y1)&(z>=100)&(z<=310)
        return np.column_stack([x[mask],y[mask],z[mask],np.asarray(a.classification)[mask]])
    arrays=[]
    with cf.ThreadPoolExecutor(8) as pool:
        for i,a in enumerate(pool.map(points,sorted(keys))):
            arrays.append(a)
            if i%25==0:print('Read',i+1,'/',len(keys),flush=True)
    a=np.concatenate(arrays)
    np.savez_compressed(CACHE/'campus-lidar.npz',points=a)
    provenance=dict(source=BASE,boundsWGS84=BOUNDS,totalReturns=len(a),nodes=[])
    for k in sorted(keys):
        p=CACHE/(k+'.laz');provenance['nodes'].append(dict(key=k,returns=counts[k],bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest()))
    (ROOT/'research').mkdir(exist_ok=True)
    (ROOT/'research/lidar-provenance.json').write_text(json.dumps(provenance,indent=2))
    print('Points:',len(a),'classes:',np.unique(a[:,3],return_counts=True),flush=True)

def aerial():
    z=19
    def tile(lon,lat):
        return int((lon+180)/360*2**z),int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z)
    x0,y0=tile(BOUNDS[0],BOUNDS[3]);x1,y1=tile(BOUNDS[2],BOUNDS[1])
    base='https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Aerial_Imagery_2025/MapServer/tile'
    tiles=[(x,y) for y in range(y0,y1+1) for x in range(x0,x1+1)]
    def one(t):
        x,y=t;return x,y,fetch(f'{base}/{z}/{y}/{x}',CACHE/f'ortho-2025-{z}-{y}-{x}.jpg')
    im=Image.new('RGB',((x1-x0+1)*256,(y1-y0+1)*256))
    for x,y,p in cf.ThreadPoolExecutor(8).map(one,tiles):im.paste(Image.open(p),((x-x0)*256,(y-y0)*256))
    im.save(ROOT/'labs/aerial-2025.jpg')
    # Exact world-pixel transform accompanies the image for reproducible tracing.
    (ROOT/'labs/aerial-2025.json').write_text(json.dumps(dict(zoom=z,x=x0,y=y0,tileSize=256,source=base)))
    print('Saved aerial reference',im.size,flush=True)

def sources():
    urls={
      'osm.xml':'https://api.openstreetmap.org/api/0.6/map?bbox=-71.814,42.271,-71.802,42.2795',
      'massgis-buildings.geojson':'https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/Building_Structures/FeatureServer/0/query?f=geojson&where=1%3D1&geometry=-71.814%2C42.271%2C-71.802%2C42.2795&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&outFields=*&returnGeometry=true',
      'massgis-dem.tiff':'https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/LiDAR/ELEVATION_LIDAR_INT_2013to2021/ImageServer/exportImage?bbox=-71.814,42.271,-71.802,42.2795&bboxSR=4326&imageSR=4326&size=800,760&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image'
    }
    for name,url in urls.items():print(fetch(url,ROOT/'data'/name),flush=True)

if __name__=='__main__':globals()[sys.argv[1]]()
