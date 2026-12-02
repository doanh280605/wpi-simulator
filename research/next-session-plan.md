# Next session: visible paths, brighter lighting, accurate mapping and a real character

Research date: 2026-12-02. Planning only: no simulator code, baked geometry, hosting configuration or production deployment changed during this research turn. Implementation starts in the next session.

Baseline: repository commit `ed0b328`; game code `95a7ddc`; live JavaScript `assets/campus-1ebcb45e3b.js`. Keep desktop controls, existing friend rooms, bikes, exterior-only buildings, autumn art direction, real Worcester clock and free static hosting.

## Findings that change the implementation order

### 1. A versioning defect can produce the exact all-green symptom

- `tools/build.mjs` hashes JavaScript/CSS, but exports map and terrain under stable `data/world.json` and `data/terrain.json` names.
- Its generated `/data/*` header permits a 24-hour cache. A read of the public world response confirmed `Cache-Control: public,max-age=86400`.
- `src/world.js` fetches those stable URLs without checking a schema/build version.
- The previous published standalone in `labs/ground-baseline/Boynton-Hill.html` has 1,137 paths but **no `groundSurfaces`**. The current served map has 344 ground surfaces.
- New `src/terrain.js` intentionally no longer paints the old path ribbons into the terrain. New `src/ground-surfaces.js` silently iterates an empty array if `groundSurfaces` is absent.
- Therefore a returning browser can combine new JavaScript with old map data and render terrain without paving. This is a concrete failure path and a strong explanation of the user's report; the user's individual browser cache has not been inspected, so its exact cause is not yet proven.
- Earlier checks covered fresh data and fixed-noon comparisons, but missed the cache-warmed upgrade and nighttime readability cases. Repair and reproduce this before spending effort on new pavement textures.

### 2. Route positions, pavement outlines, materials and elevation are separate problems

The current OSM snapshot already contains the university relation and dotted walking routes. Within the core test bounds x[-210,215], z[-255,145], 404 mapped walking ways exist; 229 lack a surface tag, and only eight have a width tag. Width tags themselves are not proof of surveyed measurements. Many widths are generic defaults, not measured paving boundaries.

`tools/bake_map.py` only processes standalone ways/nodes. It does not assemble the 29 relations in the raw extract, including multipolygon outer/inner rings. `tools/bake_surfaces.py` also needs explicit bridge/layer/level handling rather than flattening or broadly excluding multilevel routes. The original 28 corrections cover selected strips/plazas/courts, not a complete surveyed landscape.

The degree-to-metre approximation also deserves correction: at WPI, 0.001 degree latitude is about111.079m, while the current conversion assumes110.574m. That is about3.18m scale difference over700m north/south. This does not establish the error of every building; several sources currently share the same approximation. A migration must include every authored coordinate, not only the OSM importer.

### 3. The world is dark partly because real-time solar lighting is active

`src/world.js` takes hemisphere intensity down to0.42 and direct sun to zero at night. `src/main.js` uses ACES exposure0.95. The previous production check occurred before dawn in Worcester. Clock correctness and display brightness can be preserved independently.

Harvard's `src/walk.js` uses a higher daylight hemisphere level and intentionally readable night illumination, with separate clock/solar logic. Its numerical values are reference points, not settings to paste unchanged into WPI's differently coloured materials.

### 4. Harvard's character is not a skinned human model

Actually read current Harvard `src/player.js`: torso/head/hair/backpack are scaled spheres; arms and legs are straight group segments; stride is distance-driven. There is no skinned body, elbow/knee articulation or imported humanoid rig in that implementation. Its useful lessons are silhouette/proportions, clothing separation, contact shadow, distance-driven motion, remote interpolation and near-plane camera collision. Simply changing our boxes to spheres would not meet the user's request.

WPI currently uses box meshes, straight limbs and four rotation tracks in `src/player.js`. A better result requires a continuous human mesh, skeleton and blended motion. Blender is already installed at `/Applications/Blender.app`.

## Source strategy: which evidence answers which question

| Source | Verified availability/freshness | Use | Limit |
| --- | --- | --- | --- |
| [OSM WPI relation12130031](https://www.openstreetmap.org/relation/12130031) and [API0.6](https://wiki.openstreetmap.org/wiki/API_v0.6) | Present in the existing extract as university multipolygon, six outer member ways; cached version8 dated2025-11-11 | Campus boundary, IDs, history, feature tags and route connectivity | Boundary members do not automatically contain every building/path inside; not photography or measured paving widths |
| [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API) | Official docs distinguish read-only queries from the main editing API | One offline spatial extraction of the boundary plus surroundings, with referenced nodes/relations and original tags | Public services can throttle; direct relation request returned429 during this research. Back off/cache; never depend on it while playing |
| [MassGIS2025 aerials](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery) and [tile index](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery-index) | Spring2025,15cm resolution in Worcester, published2026; original JP2 downloads available. Already have324 cached web tiles | Pavement edges, lawn islands, curbs/road alignment, roofs and planting footprints | Tree canopy/shadows obscure edges; roofs can lean away from ground footprint. Publication year is not capture year |
| [USGS/MassGIS LiDAR](https://www.mass.gov/info-details/massgis-data-lidar-terrain-data) | Official USGS catalog query over WPI returned16 overlapping records;2021 was the newest acquisition among them, with older2013/2015 surveys also present. Existing local collection contains14,035,575 returns | Heights, slopes, ground elevations, older roofs/tree dimensions | Cannot establish2022+ construction, facade colours/windows or current paving finish; native terrain product is0.5m while the game is more coarsely resampled |
| [WPI Canto panoramas](https://wpi.canto.com/v/dam/album/K109T) |72 album items observed; six originals already downloaded/viewed. Original EXIF: Quad2026-07-22; Stratton/Freeman/Beech2026-07-24. Gompei/Earle copies lack original EXIF | Current paving materials, entrances, curb/planter details, facade changes, public-approach reference views | No GPS in inspected files. Remaining72 items have not all been reviewed. Not every item is an exterior. Single panoramas do not recover accurate3D depth |
| [WPI current campus directory](https://www.wpi.edu/sites/default/files/2026-08/WPI_CampusDirectory_2026_Print.pdf) and [official visit/tour](https://www.wpi.edu/visit) | Current university sources | Names, circulation cross-checks, building/entrance identification, additional official views | Illustrated map is not a survey and tour capture dates must be checked |
| Architects/project pages, including [Gensler's Studio/Messenger project](https://www.gensler.com/projects/wpi-innovation-studio) | Official project images and descriptions | Massing, glazing rhythm, overhangs, materials; obtain actual published plans/elevations where available | Design renderings may differ from completed construction; no assumption that private BIM/CAD is public |
| [Worcester pavement program](https://www.worcesterma.gov/mobility/projects-engineering/pavement-management) and [city GIS](https://opendata.worcesterma.gov/) | City explicitly publishes a Pavement Photos map layer using its road survey | Perimeter roads, sidewalks, curb ramps and dated street views | Exact WPI coverage/capture dates not yet verified; city roads do not imply coverage of private campus paths |
| [Mapillary](https://help.mapillary.com/hc/en-us/articles/360004740291-Mapillary-for-Organizations-the-complete-guide) | Official docs support bounding-box and capture-date metadata queries | Optional dated ground imagery if there is useful coverage | WPI coverage not verified; API access should not become a game dependency |

The useful combination is **OSM route graph + aerial pavement boundaries + LiDAR elevations + current WPI facade/ground photographs**. No single source supplies all four.

Do not make Google imagery extraction the default dataset. Google's [Map Tiles policies](https://developers.google.com/maps/documentation/tile/policies) do not offer an unrestricted offline export or model-extraction pipeline; [usage/billing](https://developers.google.com/maps/documentation/tile/usage-and-billing) is a separate service dependency. Keep the requested free static/offline-compatible approach. Do not substitute new-looking AI imagery for measurement evidence.

## Ordered execution plan

### Phase1 — Repair loading/version consistency and prove path visibility

Files: `tools/build.mjs`, `src/world.js`, `src/terrain.js`, focused QA tooling.

1. Reproduce old map data with the current renderer, then reproduce a browser upgrade after warming the previous version's cache.
2. Content-hash both JSON filenames and embed the matching URLs/schema/build identifier in the same release. Treat the JS/data pack as one versioned artifact.
3. Validate required pavement fields at startup; an unsupported data version must refresh/reload the correct pack or report a clear loading failure, never silently produce grass-only ground.
4. Preserve working standalone loading, including embedded data. Test hosted and double-click builds.
5. Add local debug views for OSM centre lines, final paved polygons, material classes and terrain/paving heights. These are QA tools, not extra player HUD.
6. Check depth/winding, terrain masking, grass priority, culling, loading failures and reflective material tint. Cache mismatch is a strong candidate, not permission to ignore other visibility defects.

Exit evidence: cold cache and warmed old-cache upgrades both show all seven reviewed paths in Safari and Brave; missing/invalid data cannot silently succeed. No user cache-clearing instruction is required.

### Phase2 — Make real-time lighting comfortably readable

Files: `src/world.js`, `src/main.js`; existing Display settings only if a user brightness setting is useful.

1. Keep Worcester time/DST and solar direction. Raise indirect illumination/night floor and calibrate exposure modestly.
2. Start by comparing exposure around1.1–1.2 against0.95, then tune against actual screenshots. These are experiment ranges, not predetermined final values.
3. Preserve warm brick, neutral concrete/asphalt, recognizable grass and shadow depth. Do not fix darkness by bleaching every material.
4. Add campus lamps in this phase, as explicitly requested after the research. Use understated dark metal posts and warm-white lanterns, grounded beside walks and entrances. Match visible real lamp positions/designs using WPI panoramas where possible; record supplemental placements as authored lighting, not surveyed fixtures.
5. Lamps must visibly illuminate paving and the nearby character, not merely have glowing bulbs. Switch on around dusk and off in daylight. Use distance-limited nearby lights and inexpensive distant glow/light pools; avoid dozens of shadow-casting point lights or an unnecessary postprocessing rewrite. Keep campus nights recognizable while making main routes continuously readable.
6. Verify the Quad, Boynton/Washburn court, academic spine, Beech loop, Library/Unity approaches and bike areas at night. Check lamp bases do not obstruct the walkable path.
7. Review the same pedestrian cameras at noon, late afternoon, dusk and pre-dawn. Use reference-time controls locally without changing production's clock.

Exit evidence: pavements and the character remain readable at night, with visible warm lamp illumination along main routes; no blown-out noon facades; clean HUD and pointer-lock behavior retained.

### Phase3 — Build one registered, authoritative campus ground plan

Files: acquisition/bake tools, original geodata, new source/coverage ledger and versioned derived data. Keep artist-authored corrections separate from imported records.

1. Use relation12130031 to define the campus region, then query all relevant features spatially with a surrounding buffer. Include footways, pedestrian areas, steps, ramps, service roads, sidewalks/crossings, building parts, multipolygon lawns/planting, entrances, bridges and tunnels. Preserve IDs, versions, timestamps and all relevant tags.
2. Read OSM polylines as route centre lines. Dotted map styling is not physical dotted pavement. Assemble outer/inner relation rings and closed paved areas; do not render an area as a thick outline.
3. Establish one proper projected metre system, respecting each source CRS/datum. The2021 original survey uses NAD83(2011)/UTM19N, EPSG6348, with NAVD88 heights; the public EPT edition uses Web Mercator horizontal coordinates. Read imagery metadata rather than guessing its CRS.
4. Migrate every authored building/detail/surface/tree/camera coordinate consistently. Do not reproject only base geometry and leave the hand-authored models behind. Add control-point checks before/after migration.
5. Acquire only original2025 JP2 tiles intersecting campus. Compare10–20 clear ground control features—paving corners, road junctions and visible curb endpoints—and reserve independent check points. Avoid using displaced roof corners to align the ground.
6. Trace visible pavement boundaries as polygons. Give actual polygon boundaries precedence over width buffers; retain route graph connectivity. Record uncertain widths where vegetation/shadows hide an edge.
7. Build the ground in zones: Boynton/Stratton/Washburn/Power; academic spine/fountain/Freeman; Quad/Bartlett/Studio; Unity/Library/Fuller; west/sports/Higgins House. Validate each in2D before detailing its3D finish.
8. Elevate paved surfaces consistently with the terrain and any real bridge/landing support. Preserve hillside grades, steps and curb cuts. Update player support queries to agree with the rendered surface; do not flatten the hill or draw bridges down on the road.
9. Derive the minimap from the exact same final geometry. No separate guessed path map.

Exit evidence: registered aerial/vector overlays and residual measurements; connected walk graph; preserved holes/lawn islands; no paving through buildings or lost below turf. Aim for pavement-edge agreement within about0.5–1m where clearly visible, but report actual residuals/uncertainty rather than claiming survey accuracy everywhere.

### Phase4 — Complete a current exterior reference matrix for all21 landmarks

1. Inventory all relevant exterior Canto/tour views and official university/architect photographs. Review actual pixels and original capture metadata; separate capture date, upload date and renovation date.
2. For each landmark, cover main approach, another visible side, entrance, roof/massing and adjoining ground. Five genuinely useful views are more valuable than twenty duplicate image files. Record missing rear/obscured coverage explicitly.
3. Compare OSM base footprints,2025 aerial roof outlines and2021 height evidence. Mark later construction/renovations explicitly. Never let an older scan overwrite a newer completed facade.
4. Use2026 ground views to resolve surface transitions, planter shapes, trees, stairs, handrails and doors. Freeman's aggregate fields/planter walls and Earle's bridge support are still incomplete.
5. Reconstruct silhouette, proportions and important facade rhythm before fine masonry. Register source-facing camera views and retain before/after comparisons.
6. If a significant current feature has no suitable public view or dimensions, label it estimated and isolate the gap; inspect city/public tour coverage before considering an optional new campus photo survey. Do not make the user's photographs a prerequisite for all other work.

Exit evidence:21-building reference matrix with viewed sources, dates, model changes and remaining uncertainty. No claim of complete facade accuracy based only on download counts.

### Phase5 — Replace the block avatar with a properly skinned student

Primary recommendation: original Blender mesh/rig with a natural student silhouette; retain the campus's restrained stylized art direction. No change of rendering engine.

1. Make a smooth continuous body with credible head/neck, shoulders, torso/hips, articulated elbows/knees, hands and shaped shoes. Add ordinary autumn clothing, hair and a backpack; no straight cuboid limbs or disconnected body blocks.
2. Establish proportions and the front/side/back silhouette before texturing. Produce neutral-light turntable views and a short animation study before treating the model as ready.
3. Rig and skin it to a humanoid skeleton. Use original geometry and authored animation by default. The [Quaternius animation library](https://quaternius.com/packs/universalanimationlibrary.html) is a documented CC0 motion candidate to evaluate if it saves work; inspect the actual free subset and included license first. Its [base character pack](https://quaternius.com/packs/universalbasecharacters) is a comparison/alternative, not a selected asset: free and paid content differ, and a superhero body is not the desired campus student.
4. Export a compact GLB with mesh, skin weights, materials and named clips. [Three.js SkinnedMesh](https://threejs.org/docs/pages/SkinnedMesh.html), [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) and [AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html) already support the required pipeline. Vendor addons matching the existing Three0.180.0 rather than silently upgrading the renderer.
5. Blend idle, walk, run, turn, wave, bike mount/ride/dismount. Synchronize in-place stride with actual collision-tested speed; avoid applying motion twice. Use knee/elbow deformation, weight transfer and limited slope-aware foot/hip correction to prevent skating and buried feet.
6. Preserve clothing/skin customization and friend avatar presentation. Give each animated avatar its own skeleton/mixer, interpolate remote state, and send compact motion modes rather than every bone over the network.
7. Tune the existing chase camera against the new model: shoulder/framing, look sensitivity, frame-rate-independent smoothing, camera radius/near-plane collision and hide/fade when the boom is too short. Do not add uncontrolled bobbing.
8. Initial targets: roughly8–15k triangles for the nearby character, few material batches and a small texture atlas, simpler remote LOD if needed. Treat these as budgets verified in the complete scene, not guarantees. Keep loading static/offline-compatible and embed required model bytes in the standalone export.

Exit evidence: front/side/back views, idle/walk/run/turn/wave/bike clips, no visible limb seams, no foot skating on reviewed slopes, stable camera beside walls, local/remote avatars and customization working.

### Phase6 — Verify the real delivery path and publish once the checks pass

1. Test Safari and Brave, both fresh loads and previous-version browser upgrades. Check real-time and deterministic reference-time scenes.
2. Revisit at least the seven ground comparison cameras plus all21 building approaches after coordinate/model changes.
3. Inspect actual pavement visibility, junctions, curbs, footsteps, bridges and night contrast. Geometry tests alone do not establish visual correctness.
4. Measure visible frame cadence, p95, draw calls, triangles, memory/load behavior and runtime/WebGL errors. Aim to preserve roughly60fps on the current desktop; profile regressions rather than reducing correctness blindly.
5. Verify walking/collision, bike mount/park, mouse lock/Escape/settings, minimap/search, friend state/chat/wave and the real Worcester clock.
6. Package only the game and allowed authored/open assets; keep raw reference photographs and QA tools out. Publish the same tested versioned artifact, verify its content hashes and hosted data contract, and retain release evidence.

## Next session's first concrete deliverables

1. Reproduced and repaired cache/data mismatch, with returning-browser path visibility demonstrated.
2. Readable real-time lighting compared at four times of day.
3. An aerial-registered ground-plan audit and explicit error/coverage report before further campus detail.
4. A human-mesh turntable/animation prototype and verified integration path; finish integration after its silhouette and movement meet the above criteria.

These are ordered milestones, not a promise to complete every21-building refinement in one pass. The data/visibility failure should be resolved before judging the paving artwork, and mapping registration should be established before adding more architectural detail.

## Research limits and handoff

- Official OSM full-relation API returned429 in this research turn; no repeated polling or edits were attempted. Relation semantics above come from the already downloaded OSM extract; refresh politely next session.
- City pavement-photo and Mapillary coverage on private campus walks remains unverified. Do not describe them as acquired reference data.
- The Canto album's72 items have not all been reviewed. Six originals were viewed previously; four now have original2026 EXIF dates independently distinguished from upload/export dates.
- No newer USGS acquisition was found in the16 returned WPI catalog records. This is a bounded catalog check, not a claim that no newer private scan exists.
- Harvard's current repository metadata reports no repository license. Study its methods and write WPI-specific implementations; do not import its code/atlases/meshes as if licensed assets.
- Existing campus modeling guidance calls for original models and reference-only photographs. Original student geometry is the default; an external mesh would need a deliberate documented change to that asset policy, not a silent substitution.
- Repository changes in this turn are limited to this planning document. No build, push or deployment was performed.
