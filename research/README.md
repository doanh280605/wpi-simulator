# WPI source library

- `photo-manifest.json`: 500 successful image downloads, 470 distinct hashes, source/context URLs, dimensions and failed requests.
- `photos/`: local reference photographs, about 81 MB. These remain on the modeling workstation and are excluded from Git and the game build.
- `visual-audit.md`: complete 21-landmark findings, model inspection sheet and remaining reference limits.
- `full-image-audit.json`: actual visual classification of every successfully downloaded image, including duplicates and exclusions. `*-image-review.json` retains per-reviewer observations.
- `*-visual-review.md`: photo-based changes, observed render issues and unresolved facade coverage.
- `index.html`: searchable local photo browser. Open it after acquiring photographs.
- `aerial-provenance.json`: 324 spring-2025 MassGIS orthophoto tile URLs and checksums. Originals are in `data/raw/`.
- `lidar-provenance.json`: 398 USGS EPT node hashes; 14,035,575 clipped campus laser returns. Originals and the clipped point table are in `data/raw/`.
- `../data/building-audit.json`: landmark roof-height statistics, ground reference, source ages, footprint comparison and explicit exclusions.
- `*-architecture-review.md`: actual photo viewing and model changes, including unverified estimates.
- `canto-manifest.json`: six additional original WPI2026 panoramas actually downloaded and viewed, source IDs, hashes, dates and observations. Local `canto/` pixels remain excluded from Git/builds.
- `ground-reference-review.md`, `ground-render-review.json`, `ground-review-sheet.jpg`: sourced paving decisions and seven same-camera comparisons.
- `harvard-review.md`: the requested source-code study and which techniques apply to WPI.

Acquisition bounds are west −71.814, south 42.271, east −71.802, north 42.2795. This covers WPI's main campus and all 21 requested landmarks. Harvard's source files describe Cambridge and are not substituted for Worcester.

## Reproduce

Use Python 3 with NumPy, Pillow, laspy, lazrs, pyproj, shapely and certifi. They can be installed into the local ignored `tools/geolibs` directory:

```sh
python3 -m pip install --target tools/geolibs numpy Pillow laspy lazrs pyproj shapely certifi
python3 tools/acquire_geodata.py sources
python3 tools/acquire_geodata.py lidar
python3 tools/acquire_geodata.py aerial
python3 tools/collect_references.py
python3 tools/bake_map.py
python3 tools/bake_measurements.py
python3 tools/bake_trees.py
python3 tools/bake_surfaces.py
npm run check
node tools/check-architecture.mjs
npm run build
```

Acquisition commands reuse existing source files. Start with an empty cache when deliberately requesting a newer snapshot; keep old provenance for comparisons. Source dates differ by layer and feature. A current download is not proof of a current survey.

Raw USGS point clouds, MassGIS imagery/DEM and OSM inputs are packaged separately from the small static game. University and architect photos are reference-only, retain their publishers' rights, and are not distributed as game textures or in the source-data archive.


To repeat the paving review, download the previous `visual-audit-2026-12-02` release's `Boynton-Hill.html` into `labs/ground-baseline/`, then run `node tools/make_ground_review.mjs` and `python3 tools/review_server.py`. Open `http://127.0.0.1:4173/labs/ground-before.html` and `ground-after.html`, then use each page's capture button. These local-only pages use the same seven pedestrian cameras and fixed reference lighting. They save actual canvas PNGs and runtime records, never ship in the game, and do not alter production time.
