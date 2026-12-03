"""Bake USGS 3DEP float GeoTIFF to an offline bilinear elevation grid."""
import json, pathlib, math
from PIL import Image
from campus_crs import metadata

root=pathlib.Path(__file__).resolve().parents[1]
im=Image.open(root/'data/exportImage.tiff')
values=[round(float(v),2) for v in im.getdata()]
assert all(math.isfinite(v) and 0<v<500 for v in values)
kx=111320*math.cos(math.radians(42.274));kz=110574
terrain={'width':im.width,'height':im.height,'bounds':[(-71.814+71.808)*kx,-(42.2795-42.274)*kz,(-71.802+71.808)*kx,-(42.271-42.274)*kz],'values':values,'source':'USGS 3DEP Elevation, public domain; 160×128 bilinear export, 2026-12-02','url':'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer'}
terrain['coordinateSystem']=metadata();sx,sz=metadata()['authoringScale'];terrain['bounds']=[v*(sz if i%2 else sx) for i,v in enumerate(terrain['bounds'])]
(root/'data/terrain.json').write_text(json.dumps(terrain,separators=(',',':')))
print(f'USGS 3DEP {im.width}×{im.height}: {min(values):.1f}–{max(values):.1f} metres')
