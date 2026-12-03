"""One metre projection; source CRSs are explicit, heights remain NAVD88.

The runtime retains a legacy authoring subframe so every existing facade,
camera, tree, avatar and furniture placement is migrated by the same matrix.
"""
import math,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent/'geolibs'))
from pyproj import CRS,Transformer
LAT0,LON0=42.274,-71.808
CRS_TEXT='+proj=tmerc +lat_0=42.274 +lon_0=-71.808 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs'
CRS_LOCAL=CRS.from_proj4(CRS_TEXT)
FROM_WGS84=Transformer.from_crs(4326,CRS_LOCAL,always_xy=True)
TO_WGS84=Transformer.from_crs(CRS_LOCAL,4326,always_xy=True)
KX,KZ=111320*math.cos(math.radians(LAT0)),110574
SX=FROM_WGS84.transform(LON0+.00001,LAT0)[0]/(.00001*KX)
SZ=FROM_WGS84.transform(LON0,LAT0+.00001)[1]/(.00001*KZ)
def project(lat,lon):
 x,n=FROM_WGS84.transform(lon,lat);return [round(x,3),round(-n,3)]
def migrate(p):return [round(p[0]*SX,4),round(p[1]*SZ,4)]
def metadata():return dict(name='WPI local transverse Mercator',proj=CRS_TEXT,axes='x east, z south, y up',origin=[LAT0,LON0],vertical='NAVD88 metres, relative display zero',authoringScale=[SX,SZ],authoringFrame='Legacy campus subframe; all scene objects and camera share the migration matrix',datumLimit='OSM/orthophoto horizontal datum and capture uncertainty remain; no survey accuracy claim')
