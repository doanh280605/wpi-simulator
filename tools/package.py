"""Package the tested static game and separately acquired public source data."""
from pathlib import Path
import zipfile
import sys

ROOT=Path(__file__).resolve().parents[1]
with zipfile.ZipFile(ROOT/'Boynton-Hill-Web.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as archive:
    for p in sorted((ROOT/'dist').rglob('*')):
        if p.is_file():archive.write(p,p.relative_to(ROOT/'dist'))

raw=ROOT/'data/raw'
if raw.exists() and '--game-only' not in sys.argv:
    with zipfile.ZipFile(ROOT/'WPI-Source-Data.zip','w',zipfile.ZIP_DEFLATED,compresslevel=1) as archive:
        for p in sorted(raw.rglob('*')):
            if p.is_file():archive.write(p,p.relative_to(ROOT),compress_type=zipfile.ZIP_STORED if p.suffix in ['.laz','.npz','.jpg'] else zipfile.ZIP_DEFLATED)
        for name in ['data/osm.xml','data/massgis-dem.tiff','data/massgis-buildings.geojson','data/building-audit.json','research/lidar-provenance.json','research/aerial-provenance.json','research/README.md']:
            p=ROOT/name
            if p.exists():archive.write(p,name)
for name in ['Boynton-Hill-Web.zip','WPI-Source-Data.zip']:
    p=ROOT/name
    if p.exists():print(name,p.stat().st_size,'bytes')
