# Studio/Messenger and west-campus visual review

This pass rebuilds architecture from viewed pixels. The first prototype's full-footprint opaque extrusions, generic facade grids, and raw point-sampled roof meshes were not adequate for these landmarks. No source photograph, map tile, or external building model is imported into the game.

## Images actually viewed

Viewed the user's supplied Studio photograph and these eight Gensler originals at full image size with `view_image`:

| Image ID | Local file | Evidence |
| --- | --- | --- |
| 24 | `photos/884e7d0309a79180.jpg` | West/corner exterior: full-height stair glazing, brick residence above a transparent base, charcoal roof fascia. |
| 25 | `photos/dd815ddd8bc2d60d.jpg` | Southeast exterior matching the user's example: two curtain planes, fine frit, black mullions, upper cantilever. |
| 26 | `photos/3360941bbd3183a7.jpg` | Maker-space columns, tall perimeter windows and exposed ceiling. |
| 27 | `photos/5ceb4936589c1381.jpg` | Study room, thin mullions, wood slat room dividers and internal floor depth. |
| 43 | `photos/fd652d81e054d605.jpg` | Atrium/grand stair proves that the front glass pavilion cannot be filled by an opaque body or full intermediate slab. |
| 44 | `photos/1039378f0485a4e1.jpg` | Interior teaching-lab volume; not used as exterior evidence. |
| 45 | `photos/339dec196801cb27.jpg` | Maker-space structural columns and exposed roof silhouettes. |
| 46 | `photos/505d703efa6ea044.jpg` | End-on exterior: clear lower glazing band, fine vertical frit, and visible residence soffit/cantilever. |

Primary source: [Gensler, WPI Innovation Studio](https://www.gensler.com/projects/wpi-innovation-studio). Original URLs and hashes remain in `photo-manifest.json`.

All seven sheets `contact-sheets/west-01.jpg` through `west-07.jpg` were viewed. Every assigned image ID has an individual classification and observation in `west-image-review.json`: **77 unique image IDs; 36 use/current, 3 historic, 20 interior, 18 irrelevant**. The irrelevant records include other universities' project thumbnails, promotional covers, portraits and sports-action crops; they are not counted as architectural proof. Resized and differently encoded versions are identified in the observations.

Additional full-size architecture views inspected: Alden image 63 (`11cd10a699cf9a64.jpg`), Bartlett 65 (`dfab786bdcab8df1.jpg`), Higgins House 70 (`219627e1f466e610.jpg`) and 211 (`5d04415fdc47b9b0.jpg`), Recreation 59 (`1a2aca6a90f6b6dd.jpg`) and 75 (`fcdc77c4034de597.jpg`), Harrington 13 (`a44a9ef12fd83f86.jpeg`), and Stadium 373 (`c9f3a66d0b9428c0.jpg`). Parent-assigned general image 62 (`0f6e0b2c721455cd.jpg`) was also viewed for the stone turret/Tudor join.

General images 320/321 (`fd6b04d26bb9f7c6.png` and `822bdd646ea5d073.webp`) were viewed and correctly identified as **Bartlett**, not Alden. Their twin brick gables and white central glazed portico are unmistakable. The parent was notified so source-page context is not mistaken for a building identity.

## Studio/Messenger reconstruction

`innovation-studio.js` replaces **both** old Studio `87658299` and Messenger `977042892` bodies. The lower glass volume is not placed over an opaque extrusion.

The orthogonal local frame is centred on campus position `(-70,-40)`, with `u=(cos a,sin a)`, `v=(-sin a,cos a)` and `a=atan2(.148,.989)`. Actual OSM rings establish:

- Studio approximately `u=[-21.6,21.8]`, `v=[-19.7,20.7]`.
- Messenger west wing `u=[-21.6,-8.2]`, `v=[-19.7,20.6]`.
- Messenger north wing `u=[-8.2,25.2]`, `v=[-19.7,-6.2]`.
- The north wing therefore projects about **3.4 metres** beyond the east glass face. This is a real cantilever, not a ground-level brick tower.

The rebuilt model includes separate floor/roof slabs, three brick residence floors with dark vertical spandrel channels, recessed bedroom glazing, the full-height glazed corner stair, two open curtain-wall faces, fine charcoal mullions, the clear lower band, restrained vertical frit, interior structural/floor silhouettes and the exposed cantilever soffit. The front atrium is left open. Only three shared physical material batches are used: masonry, glass and metal.

The 10m lower-volume height comes from the explicit OSM value and is supported by the photos. The clean 20.5m residence wall top follows the dominant survey roof/wall level and the photographed three upper floors. The former 24.4m whole-roof percentile is not blindly extruded across the residence. Individual bay widths, corner stair depth, frit spacing, mullion dimensions and interior silhouettes are photo estimates. They are not surveyed or claimed to be exact. The visible interiors are illustrative and remain non-enterable.

## Other west landmarks

- **Higgins House:** clears the raw roof mesh, authors steep intersecting roof planes, restores an octagonal stone turret/crenellations, a small steep porch, grouped chimneys and Tudor timber braces. Its irregular stone colour/coursing remains simplified.
- **Bartlett:** two brick gable wings flank an actually open/recessed glazed centre. Physical window cuts use restrained bay spacing; white two-storey columns/beam and entrance treads follow the photographs. The roof-end faces are brick, not slate triangles.
- **Alden:** the Gothic entrance is moved to the **north Quad elevation**; the previous decorator placed it on the broad rear music wing. The high north auditorium and lower wider south volume are separate bodies. Added a pointed stone surround/blind tracery, paired timber doors, the small round gable detail and lower west tower. Ornament is simplified.
- **Harrington:** omits the opaque front wall behind the glazing. The clean broad roof has a glazed central front triangle, twin tall brick/louver shafts, white structural framing and lower glazed entrance leaves. Rear/side facade evidence is thinner than the full frontal image.
- **Sports & Recreation:** partitions the measured footprint into glazed pavilions, a lower brick connector and taller entrance tower. Actual openings, floor depth, broad thin metal canopies and field-facing glazed bands replace glass panels laid over a monolithic block. Subvolume heights of 11.4m/14–14.8m/17m are photo-supported proportions checked against the survey range, not individually surveyed levels.
- **Alumni Stadium:** current 2026 aerial evidence adds yellow soccer boundaries/centre circle/penalty areas over the white football grid. Football sideline width is corrected to 48.768m within the wider turf apron. The centre goat mark and exact seating/track furniture remain unfinished rather than invented as detailed surveyed features.

`prepareWestBuildings` changes runtime modeling fields only and keeps the raw survey data. `buildWestCustom` must be called for every building before generic extrusion; it handles Bartlett, Alden, Harrington and Recreation. Old Studio/Rec decorators are removed to prevent duplicate glass/volumes.

## Validation and ground-render comparison

Syntax and `npm run check` pass. All generated attribute values were checked for finite values. Current complete-building fixture counts are Studio **17,616 triangles / 3 batches**, Higgins **8,521 / 3**, Bartlett **3,753 / 3**, Alden **12,171 / 3**, Harrington **1,920 / 3**, Recreation **7,973 / 3**, Stadium **1,880 / 2**. The shared renderer now batches its flat roof cap into the physical metal material. The parent owns the final full-scene count and timings.

Ground comparison cameras are exported as `studioReview` and `westReview`. This agent viewed the full source photograph beside `labs/review-captures/15-innovation-studio-0-day.png`, then viewed the full ground renders for Higgins House (11), Bartlett (14), Stadium (17), Recreation (18), Harrington (19), and Alden (20). The parent confirmed these were stale bundle captures; apparent missing gable ends and Alden doors in those images therefore were not treated as current-model defects. Parent is recapturing after rebuilding and correcting camera distance.

The Studio comparison identified four specific changes:

- Upper curtain glazing and residence panes now carry the shared glass shader's reflective-cover flag; lower entrance glazing remains clearer. The earlier near-transparent green glazing exposed all rear window grids and overwhelmed the front facade.
- Intermediate Messenger floor slabs stop behind the exterior skin, removing pale horizontal stripes across the photograph's continuous dark spandrel channels.
- The long inner residence face now ends in a broad 2.7m brick return beside the stair corner, rather than an implausibly narrow terminal strip. This width is estimated from the exterior photo, not measured.
- Fine frit is 7mm matte pale ceramic geometry instead of thicker reflective metal strips. The exact manufactured frit spacing is not resolved at this model budget.

Bartlett's upper connector now has five framed modules and entrance leaf divisions; the source's white beams are retained. Recreation upper glazing and Harrington's upper curtain wall use the reflective-cover flag, while ground panes stay clearer. No building proportions were changed solely because a review camera cropped the scene. A numerical raycast of the current Alden mesh confirmed the timber doors sit in front of the stone backing and the north brick gable face is present; Higgins's west gable face is likewise present. This checks visibility/order, not visual fidelity.

`npm run check` passed after these revisions. The parent owns final integrated screenshot review and GPU timings. Source dates, exact individual facade modules, ornament, material roughness, interior fixtures, and some lesser-photographed rear elevations remain uncertain. These are recognizable photo-guided meshes, not a photogrammetric or photorealistic reconstruction.


## Current capture correction

A second full-size review of current captures 11, 14, 15, 17, 18, 19 and 20 found two real placement issues. The first Studio review camera looked through Higgins Laboratories; it is now on the unobstructed southeast plaza at `(-47.5,-1.2)`, checked against all mapped building polygons. The narrower plaza requires this closer photograph-like approach instead of pushing the camera behind the neighboring building.

Alden's missing doors were not a material failure: the low south survey ground datum is 3.17m below the actual north Quad terrain. The 2.95m doors had been fully buried. Their threshold is now 3.2m above the building datum, with the stone base extended and blind-tracery divisions shortened above the doors. The north gable ends at the main auditorium wall rather than at the projecting entry. All west gable overhangs have explicit underside soffits, closing visible sky slits between projected end faces and walls.

Current Bartlett, Stadium, Recreation and Harrington renders showed no additional clear structural placement defect requiring a new geometry change. Large foliage crowns obscure parts of Recreation/Harrington; the parent uses an explicit lab-only foliage toggle for facade inspection. This does not imply those source buildings or their obscured surfaces were verified from that single render. Final recapture after these fixes remains the parent's acceptance step. `npm run check` passes the complete architecture finite-value and recessed-window raycast checks, in addition to source syntax and data checks.


## Final targeted recapture

Viewed the final foliage-hidden current renders `15-innovation-studio-0-day.png` and `20-alden-memorial-0-day.png` at full size. Studio now has an unobstructed southeast view: the two curtain planes, broad brick corner, upper residence L and exposed cantilever/soffit read clearly. Alden's doors are visible at Quad grade and the north gable meets the main wall without the earlier sky gap. No additional major placement defect was identified in these two captures. Glass reflectance, stone ornament, facade bays and landscaping remain simplified; this acceptance is for recognizable photo-guided geometry, not photorealism or exact architectural survey.
