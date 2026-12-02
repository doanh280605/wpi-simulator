# Core ground reference review

Updated2026-12-02. Own output: `data/core-surface-overrides.json`,28 surfaces,21 path overrides and one optional yellow edge marking. Parent owns rendering, grading, current tour acquisition and final in-browser comparison. No buildings were edited.

## Actual pixels reviewed

- User `eTLs9F.png`, September2009 StreetView: narrow dark asphalt service court, pale curb, parking/no-parking markings, planting bed edge and the now-obsolete Stratton external fire escape. The stair is excluded from present-day geometry.
- User `obmSCa.png`, October2017 StreetView: sloped asphalt drive with yellow edge lines, narrow pale sidewalk, trees and black metal railing. Supports keeping vehicle surfaces asphalt; its perspective does not establish a new road route or surveyed width.
- User `EJ62Lc.png`, October2017 StreetView: academic pedestrian spine, pale scored central slabs, thin muted paver bands, aggregate-like shoulders, granite curb edges, mulch and separate grass islands. A universal brick or uniformly beige path would be wrong.
- User `0mFYaO.png`, September2009 StreetView: octagonal fountain in a broader small-paver plaza, low pale stone seat/perimeter walls and branching academic walks. Exact current wall runs are not inferred from the complete plaza outline.
- WPI Canto `quad-2026.jpg`16384x8192: actual overview and large ground crop inspected; red/brown running-bond memorial brick, soldier margins, worn pale variation, brick branches and central circle.
- WPI Canto `gompei-2026.jpg`15000x7500: overview and large ground crop inspected; curved brick apron immediately outside the Bartlett/Gompei entrance, planted edge and grass.
- WPI Canto `earle-bridge-2026.jpg`15000x7500: overview and large ground crop inspected; pale bridge deck, dark asphalt below, granite curb, narrow sidewalk and black iron bridge rails. Deck/road grading belongs to parent.
- `labs/ground-aerial.jpg`,2025 MassGIS orthophoto: full image plus three gridded close crops and a generated surface-trace overlay inspected. Core coordinates were checked against existing exact OSM paths, closed plaza rings and grass islands.

## Applied surface decisions

The Quad arms are widened from generic2.1m to approximately3.1–3.6m using visible aerial edge widths, and retain red brick rather than academic concrete. The central circle uses closed OSM977042899. Gompei receives a curved brick apron; its facade-adjacent boundary is partly obscured.

CURRENT2026 correction: the photographed Stratton/south spine is approximately5.4m wide gray herringbone pavers with muted red/brown brick margins. The earlier full-length concrete interpretation from2017 was wrong for that south segment.1218105650 and the south portion of152166611 are corrected to pavers, with approximately0.48m brick margins near the outer edges. North of the fountain retains a lower-confidence concrete/paver-band interpretation; the exact present-day finish transition is not established. All widths/offsets are inferred from aerial and photographed proportions, not surveyed. Narrow granite curb footprints are represented using the schema's pale concrete material family; the renderer should use pale stone treatment. Curbs stop at the fountain plaza. Door and minor crossing curb cuts remain approximate.

The fountain plaza is a traced broader paver polygon around an octagonal central hole, centre approximately[18.43,-52.37], basin radius approximately2.05m.2009 establishes the paving family; current orthophoto establishes its location/extent, with some tree/shadow uncertainty. Low stone walls require separate precise current validation; an entire extruded wall around the polygon would be wrong. Freeman Plaza follows its exact closed OSM ring.

The narrow Stratton/Power House court and Boynton north parking apron stay dark asphalt. The shadowed apron edge is approximate; overlay inspection confirms the intended rings fall between the buildings rather than on lawns. No parking stripe, obsolete stair or new drive route is invented. The mapped15.2m service-road width for9601815 is reduced to approximately7.2m using aerial/bridge evidence; other drive widths remain5.4–5.8m, and Earle Bridge is approximately3.2m. These widths include photographic inference and need player-eye review.

## Precision and integration limits

Image transform is the parent's2025 crop, approximately x[-200,230],z[-245,140]m,1947x1755pixels. Pixel scale is roughly0.22m; labels, shadows, tree canopy, roof parallax and hand tracing limit practical boundary accuracy more than that. Source confidence numbers describe agreement, not geodetic error bars. OSM centreline ribbons and their widths are explicitly distinguished from directly traced apron/plaza edges in each record.

Existing closed pedestrian polygons must not also render as thick loop polylines. New surfaces should mask/replace original patches in their footprints; the main concrete field, paver bands, grass islands and curb strips must avoid coplanar fighting. Do not turn grass islands into pavement or extrude a curb across the fountain.

JSON shape/finite-coordinate/nonzero-area validation passed. Aerial overlays were generated and actually viewed. The parent inspected all seven rendered approaches and compared them against the previous published build at identical cameras. Grass-through-paving, flat triangle shading and paint sinking into the road were corrected; all captures have no recorded browser/WebGL errors. Detailed Earle Bridge clearance/support collision is still unfinished; this pass does not claim exact current construction-detail accuracy.


## Additional current panoramas reviewed

Actually opened overview pixels and large original-pixel ground crops for `research/canto/stratton-2026.jpg`, `freeman-2026.jpg` and `beech-2026.jpg`, all16384x8192. Stratton unequivocally shows gray herringbone paving and warm brick margins beside the new entrance; that overrides the earlier south-spine material inference. Freeman shows pale slab concrete, aggregate fields and muted narrow paver bands, along with steps/planters; no fountain appears in that frame. Beech shows black asphalt with a yellow stripe following the grass-island curb, not a yellow road centreline.

The new optional `markings` array traces the Beech island stripe using existing OSM87658284's rounded lawn outline, checked against the2025 aerial. The0.42m outward offset and0.12m line width are photographic estimates. Exact paint chips, parking striping and the opposite drive-edge stripe are not fabricated.


## Integrated rendering pass

The parent added a28th asphalt coverage polygon around the exact Beech lawn outline after the walking-height comparison showed default-width OSM ribbons stopping before the actual curb. Its6.3m exterior coverage is an aerial/photo estimate. Existing mapped concrete sidewalks keep precedence. The yellow stripe is projected onto the actual road triangles so it stays visible on a grade.

The renderer now uses original metre-scale repeating asphalt, scored concrete, gray herringbone pavers and red brick studies, roughness/bump detail, and narrow curb profiles. Indoor corridors are excluded, closed plazas are filled once, and vector paving masks the terrain below it to stop grass clipping. Terrain-gradient normals remove false dark triangular facets. Paving is partitioned into100m culling batches; finer core/far tessellation stays below253k triangles. Small-tree crowns keep their vertical axis so wide canopies no longer rotate sideways into the walks.

Actual final evidence: [seven-view comparison](ground-review-sheet.jpg), [camera/error/performance records](ground-render-review.json), [six Canto originals and stable source IDs](canto-manifest.json). Current production time is untouched; fixed October-noon lighting is limited to local comparison pages.

Freeman's exposed-aggregate fields, detailed planter walls, stairs, Earle Bridge support surfaces and exact fountain seat-wall runs remain simplified. The current pass establishes surface families, main outlines and pavement/lawn separation, not a surveyed reconstruction. Buildings were preserved; the new panoramas also provide useful current facade/entrance evidence for a later architectural refinement.
