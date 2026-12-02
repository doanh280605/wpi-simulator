# West-campus architecture evidence and limits

Updated 2026-12-02. This replaces the previous pass's measured-mesh/fallback description. The current implementation uses photo-authored architectural surfaces constrained by the OSM footprint and survey elevation range. It keeps raw survey data for reference; it does not display raw laser triangles as finished roofs.

## Actual image review

All seven west contact sheets were viewed. Every assigned image ID is individually classified in `west-image-review.json`: 77 unique images, including 36 useful/current-use references, 3 historic, 20 interior and 18 irrelevant. “Use/current” describes use as a present-building reference, not a verified 2026 photography date. Other schools' thumbnails, portraits, sports action crops and promotional covers were excluded from architectural evidence.

Full-size exterior views inspected include:

| Building | Local image ID/file | Visible evidence |
| --- | --- | --- |
| Studio/Messenger | Gensler 24, 25, 46; user's supplied image | Glazed low pavilion, full-height stair corner, brick upper L, dark spandrels, exposed cantilever. |
| Higgins House | 70, 211; general 62 (`0f6e0b2c721455cd.jpg`) | Crenellated octagonal stone turret, steep Tudor roof wings, small entry porch, tall chimneys. |
| Bartlett | 65 (`dfab786bdcab8df1.jpg`), general 320/321 | Twin brick gables, white two-storey portico, recessed glazed connector and entrance stairs. |
| Alden | 63 (`11cd10a699cf9a64.jpg`) | North Quad Gothic entrance, paired timber doors, stone base/blind tracery, small round gable detail. |
| Recreation | 59 (`1a2aca6a90f6b6dd.jpg`), 75 | Glazed end pavilions, lower brick connector, projecting entrance glazing, broad thin canopies. |
| Harrington | 13 (`a44a9ef12fd83f86.jpeg`) | Broad roof, tall central glazing, twin brick/louver shafts, framed lower entrance leaves. |
| Stadium | 373 (`c9f3a66d0b9428c0.jpg`) | Current-use aerial field layout, yellow soccer lines over white football grid. |

The two general photos 320/321 are Bartlett, not Alden; this was corrected after viewing pixels. Complete Studio source filenames, interior-image limits and URLs are recorded in `studio-visual-review.md` and `photo-manifest.json`. No source photograph, aerial tile or external building model is imported into the game.

## Implemented architecture

`prepareWestBuildings` clears raw roof meshes/boundaries at runtime for Higgins House, Bartlett, Alden, Harrington and Recreation. It preserves survey records and sets clean photo-supported roof envelopes. `buildWestCustom` replaces the generic body for Bartlett, Alden, Harrington and Recreation. `decorateWest` still runs for all west landmarks, supplying their roof faces and entrance features; the old Studio and Recreation box decorators are removed.

- **Studio/Messenger:** separately authored in `innovation-studio.js`, replacing both overlapping extrusions. The glass pavilion remains open behind the facade. The upper L includes three residence floors, a real cantilever/soffit, recessed bedroom panes and full-height glazed stair. Floor plates are inset behind continuous dark spandrels; the corner brick return is wider; ceramic frit is fine matte geometry. Upper glass carries the shared shader's stronger reflective-cover flag.
- **Higgins House:** steep intersecting roof planes, masonry gable ends, an octagonal stone turret, crenellations, small gabled porch, grouped chimneys and restrained Tudor braces. Stone coursing and ornament remain simplified.
- **Bartlett:** two brick wings flank the recessed glazed centre, with white two-storey columns/beams, five framed upper connector modules, entrance leaves and broad treads. Generic office grids and the invented continuous glass west wall are gone.
- **Alden:** the main Gothic entrance faces north into the Quad. The high north auditorium and lower broad south music wing have separate bodies. The portal has a pointed surround, blind tracery, paired timber doors and small round gable detail. The west tower remains simplified.
- **Harrington:** actual front openings replace opaque walls behind glazing. The broad roof has a glazed front triangle, twin tall louver shafts, white framing and lower entrance leaves. Rear/side evidence is thinner.
- **Recreation:** the measured footprint is partitioned into two glazed pavilions, a lower brick connector and taller entrance tower. Actual glass openings, interior slab depth and broad thin canopies replace a monolithic block with painted-on glass.
- **Stadium:** corrected 48.768m football sidelines within the wider turf apron, yellow soccer boundaries/centre circle/penalty areas and preserved field orientation. Goat graphics, exact seating, track furniture and press-box detail remain unfinished.

## Dimensions and remaining uncertainty

The parent retains raw LiDAR records, but sampled point triangles are not authoritative architectural surfaces. Runtime eave/rise pairs are Higgins 6.92/4.25m, Bartlett 7.6/5m, Alden 11.3/7.2m and Harrington 7.1/6.3m. Recreation uses photo-supported subvolumes of 11.4m, 14–14.8m and 17m. These are clean modeling envelopes within the survey range, not individually surveyed facade/roof levels.

OSM rings constrain position, orientation and overall ground outline. Individual bays, frit, roof subdivisions, stair depth, trim and ornament are photo estimates. Source publication/capture dates are not uniformly established. Limited rear-elevation evidence, simplified stone pattern, illustrative non-enterable interiors and unresolved exact details prevent a claim of complete or photorealistic reconstruction.

## Verification

Syntax and `npm run check` pass after the final changes. All authored positions passed a finite-coordinate check. The shared renderer now batches the former separate roof cap into physical metal; current Alden and Higgins fixtures use 3 material batches. Current Studio geometry is 17,616 triangles / 3 batches; Higgins 8,521 / 3; Bartlett 3,753 / 3; Alden 12,171 / 3; Harrington 1,920 / 3; Recreation 7,973 / 3; Stadium 1,880 / 2. Final parent integration owns full-scene counts and GPU timings.

Full ground renders 11, 14, 15, 17, 18, 19 and 20 were viewed alongside relevant photos. Parent confirmed those were stale bundle captures and is recapturing the current meshes with corrected framing, so those screenshots are not final visual acceptance. Current mesh raycasts confirm Alden's timber doors are in front of the stone backing and its north brick gable is present; Higgins's west gable is present. Final photo/render comparison and performance measurements belong to the parent review.


## Current capture correction

A second full-size review of current captures 11, 14, 15, 17, 18, 19 and 20 found two real placement issues. The first Studio review camera looked through Higgins Laboratories; it is now on the unobstructed southeast plaza at `(-47.5,-1.2)`, checked against all mapped building polygons. The narrower plaza requires this closer photograph-like approach instead of pushing the camera behind the neighboring building.

Alden's missing doors were not a material failure: the low south survey ground datum is 3.17m below the actual north Quad terrain. The 2.95m doors had been fully buried. Their threshold is now 3.2m above the building datum, with the stone base extended and blind-tracery divisions shortened above the doors. The north gable ends at the main auditorium wall rather than at the projecting entry. All west gable overhangs have explicit underside soffits, closing visible sky slits between projected end faces and walls.

Current Bartlett, Stadium, Recreation and Harrington renders showed no additional clear structural placement defect requiring a new geometry change. Large foliage crowns obscure parts of Recreation/Harrington; the parent uses an explicit lab-only foliage toggle for facade inspection. This does not imply those source buildings or their obscured surfaces were verified from that single render. Final recapture after these fixes remains the parent's acceptance step. `npm run check` passes the complete architecture finite-value and recessed-window raycast checks, in addition to source syntax and data checks.


## Final targeted recapture

Viewed the final foliage-hidden current renders `15-innovation-studio-0-day.png` and `20-alden-memorial-0-day.png` at full size. Studio now has an unobstructed southeast view: the two curtain planes, broad brick corner, upper residence L and exposed cantilever/soffit read clearly. Alden's doors are visible at Quad grade and the north gable meets the main wall without the earlier sky gap. No additional major placement defect was identified in these two captures. Glass reflectance, stone ornament, facade bays and landscaping remain simplified; this acceptance is for recognizable photo-guided geometry, not photorealism or exact architectural survey.
