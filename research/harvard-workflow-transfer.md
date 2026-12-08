# Harvard workflow import and WPI input assessment

Checked December 2, 2026 Pacific. This audit follows the user's request to import the entire Harvard project and identify what can improve WPI. It supersedes the earlier selective-method review for the adoption decision.

## What is actually imported and tested

The complete tracked Harvard snapshot is available at `labs/upstream/harvard-simulator`, pinned to **`81f8db01f4eb1f39ddeecdf0e5ee0c2ffb70c6d1`**. It contains **3,511 files / 292,894,263 bytes**, including **135 source modules, 110 tools, research evidence, source photos, derived assets, vendored dependencies and the Blender study**. Git history is shallow; no tracked snapshot files were omitted. The existing `labs/` ignore rule keeps this local reference out of WPI Git/static exports.

[The import receipt](harvard-workflow-import.json) records every file's SHA-256 and the source-module import graph. The checkout was clean after inspection. All **41 commands in upstream `npm test` passed** on its own Harvard data; [the complete output](harvard-transfer-evidence/upstream-npm-test.log) is retained. These are Node regressions, not a new browser, Blender or visual sign-off, and they do not validate WPI.

One unmodified upstream stage has already been exercised on WPI: `tools/lidar-acquire.py:extract` read the **398 existing original LAZ files**, each hash-checked against WPI provenance. It recovered **14,035,575 returns**, preserving return numbers and withheld/overlap flags discarded by WPI's simplified four-column cache. Counts, classifications and elevations agree with that cache; elevation differences are below 0.1 mm. The recovered flags mark **19,924 withheld returns**; 1,748,640 building-class observations are first returns. These counts alone do not measure model accuracy.

The point timestamps identify **March 21, 2021 UTC** for this crop. The output is local at `labs/upstream/wpi-lidar-audit/campus.npz`; [the extraction receipt](harvard-transfer-evidence/wpi-upstream-lidar-extract.json) records its hash and validation. It uses the upstream extractor's local coordinate convention with a WPI origin, **not WPI's projected runtime frame**. Do not substitute it into the game without a coordinate adapter.

No Harvard module has been wired into WPI runtime, no WPI map/terrain has been rebaked by this audit, and no deployment has been made. Existing concurrent Session 2 source/character work is outside this audit and must be preserved.

## Why reuse the workflow, and why copying all runtime files is insufficient

The useful proven structure is **acquire → register → fit → compare independent measurements → render/collide with that same fitted geometry → compare with real photographs**. WPI previously used acquisition and rendering ideas but did not reproduce that complete chain.

Harvard also has inputs WPI does not currently have: Cambridge municipal 3D building triangles, measured pavement polygons, building identifiers and separate source base elevations. `tools/geo_export.py` reads Cambridge's buildings, roads, sidewalks, private walkways, plazas and bridges. Its location, layer names and IDs are embedded in the tools.

Some Harvard assumptions would actively regress WPI if copied unchanged. `src/environment.js:178–191` lays the general terrain imagery on a flat plane and ordinary pavement at palette heights. Special locations then have explicit support-height overrides. WPI needs its hillside plus correctly reconstructed decks, ramps, landings and retaining structures. `ground-motion.js` directly imports Harvard-specific porch, passage, lightwell and ramp modules; it is not an independent universal terrain solver.

The upstream tests reduce implementation risk within their tested conditions. They do not prove every algorithm is appropriate for a different campus, nor that copying a Cambridge model produces WPI geometry.

## Transfer matrix

| Stage | Exact upstream reference | Use at WPI | Required WPI work/input |
| --- | --- | --- | --- |
| Source layers and provenance | `tools/geo_export.py`, `geo_mesh.py`, `geo_landscape.py`; `research/geodata.md` | Preserve source IDs, separate ground outlines from roof meshes, retain source bases/dates | Inventory Worcester/WPI equivalents; the current OSM width buffers are not measured pavement polygons. Never import Cambridge coordinates/assets as WPI. |
| Full point-cloud acquisition | `tools/lidar-acquire.py` | Already ran its unmodified extractor on existing WPI LAZ files; preserve quality/return metadata | Convert its cache into WPI's common projected frame before fitting. Original files are sufficient; no duplicate full acquisition needed. |
| Vertical/horizontal registration and independent checks | `tools/lidar-roof-audit.py`; `research/lidar-roofs.md` | Raycast actual modeled triangles against qualified source returns; one median per occupied cell; spatially separate fitting/check blocks | WPI model triangles with source/base provenance, correct datum handling, independent residuals. Harvard's fitted translations and error figures cannot be reused. |
| Roof reconstruction | `tools/lidar-roof-forms.py`, `lidar-roof-ridges.py`, `src/lidar-roof-forms.js`, `architectural-roofs.js` | Fit supported planes/ridges, retain pre-fit baseline, accept only independently improving fits | WPI-specific reviewed roof candidates and current photographs; 2021 data cannot measure newer construction. Avoid blanket replacement of measured forms by guessed clean roofs. |
| Aerial-to-roof registration | `tools/lidar-roof-registration.py`, `roof-photography.py`, `src/roof-registration.js` | Register image edges to fitted geometry; handle building lean and reserve independent edge samples | WPI roof crop/world transforms and qualified roof edges. Existing original 15 cm JP2s are useful. Do not paste Harvard atlas offsets. |
| Photo-driven exterior geometry | `tools/street_fronts.py`, `street_opening_readings.py`, `street_openings.py`; `src/window-depth.js`, `window-glazing.js`, `facade-clipping.js`, `yard-facade-depth.js` | Rectify and register actual elevations, annotate opening schedules, cut corresponding physical apertures/reveals | WPI photo-to-facade correspondences and enough visible elevations. Harvard's opening schedules/inscriptions/building-specific code are data, not universal defaults. Preserve photo rights/source records. |
| Pavement, ramps and bridge levels | `src/environment.js`, `carpenter-ramp.js`, `memorial-west-porch.js`, `passages.js`; `tools/check-yard-arrival.mjs` | Use documented actual outlines and explicit support surfaces; test approaches in both directions | Trace WPI pavement boundaries; establish ramp top/bottom/landings and bridge deck/underpass elevations independently. A terrain-draped ribbon is insufficient. |
| Physical motion and camera | `src/collision.js`, `ground-motion.js`, `player.js`; `tools/check-ground-climbs.mjs` | Swept body/headroom checks, supported steps, falling, slope approach regressions and camera collision | Adapter to actual WPI mesh/support data, bikes/network heights, current character work and hillside. Keep existing controls unless explicitly changed. |
| Modeling and matched visual evidence | `tools/blender-lidar.py`, `blender-photo-details.mjs`, `roof-comparison-plate.py`; `research/harvard-lidar-blender.md` | Inspect source/model/laser overlays through matching cameras; keep editable comparison scenes | WPI scene export, named source-facing cameras and before/after comparisons. A Blender inspection file is not itself an accuracy measurement. |
| Loading and performance | `src/render-budget.js`, `yard-detail-distance.js`; `tools/check-render-budget.mjs`, `check-yard-detail-distance.mjs` | Nearby detail, measurable batch/triangle budgets, stable quality restoration | Measure the complete WPI scene. Preserve its hashed schema/pack loading and old-cache recovery; copying Harvard's deployment pipeline would not preserve those contracts. |

Repository source and assets do not all share the third-party vendor licenses. GitHub reports `license: null`, there is no root LICENSE/COPYING, and vendor licenses are present separately. The imported reference preserves them. Local inspection/execution is not a claim that all program code or source-photo pixels may be redistributed in WPI; establish the relevant reuse permission before bundling them into a public release.

## Is the existing WPI data enough?

**Enough for a substantially more accurate, recognizable reconstruction and to begin the full registration/fitting workflow. Not enough to claim accurate present-day geometry for every facade, ramp, landing and bridge without filling specific gaps.**

[The source inventory](harvard-transfer-evidence/wpi-source-coverage.json) checks files against the existing review ledger; it is not a new review of every image.

| Input | What exists locally | What it establishes / misses |
| --- | --- | --- |
| Original airborne survey | 398 original LAZ nodes; 14.0 million cropped returns, including 7.63 million ground and 1.85 million building-class returns; March 21, 2021 | Useful ground grades and roof constraints with coverage-aware fitting. Airborne returns do not establish all facade openings, undersides or post-2021 changes. Raw files retain quality fields needed by the Harvard audit. |
| Elevation raster | 480 × 456 bare-earth grid, about 2.06 × 2.78 m projected sample spacing | Broad hillside only. Bare-earth smoothing does not reconstruct an elevated bridge or narrow ramp/retaining wall. Increasing tessellation alone cannot restore missing measurements. |
| Aerials | Four original 2025 15 cm JP2 tiles plus metadata/registered overlays; 324 older downloaded mosaic tiles | Strong visible ground/roof outlines. Tree/shadow occlusion, roof lean and lack of vertical/underside information remain. |
| Ordinary photo collection | 500 files / 470 distinct reviewed image records | Only 166 fall in potentially relevant exterior/current/detail/context/landscape categories. The rest include 149 interiors, 89 irrelevant, 44 historic, 20 unclear and 2 outside scope. Even relevant images are not automatically full, calibrated facade coverage. |
| Per-building exterior coverage | Prior ledger has 3 current records for Fuller, Gordon Library, Goddard, Kaven and Power House; 4 for Higgins Labs and Stratton; Alden has 3 use/current records | Useful starting references, not complete multi-side/roof/entrance/ground coverage. Source crop, camera, date and hidden elevations need explicit per-facade records. |
| Current panoramas | Six downloaded original WPI panoramas; album previously reported 72 items | Valuable current surfaces/approaches; only six are acquired here. Do not claim the other album items have been inspected or that one panorama provides measured 3D depth. |
| Current multilevel ground | No independently measured Earle deck profile or complete present-day ramp/landing network in current derived data | Fit usable original returns and cross-sections, then use post-renovation views/plans for gaps. Do not infer the bridge from bare-earth endpoint heights alone. |

An original-return probe in a rectangle around Earle Bridge found 8,866 observations, including ground, vegetation and 270 unclassified returns, but no class-17 bridge-deck points. That does **not** prove no deck returns exist; unclassified points may include them. It does mean the existing cache does not hand us an already classified bridge deck. A fitted and independently checked section is required before claiming its real height.

## A concrete freshness gap: Boynton / Stratton

The [2023 WPI access notice](https://www.wpi.edu/news/announcements/stratton-hall-renovation-and-pedestrian-access) explicitly describes the Boynton/West Street concrete ramp and a temporary Earle Bridge accessible ramp during construction. The [archived pedestrian plan](pages/stratton-pedestrian-access-plan-2023.pdf) is historical construction evidence, not a current surface plan.

WPI's [June 2024 renovation report](https://www.wpi.edu/news/renderings-reality-stratton-hall-renovation-nearly-complete-facilities-dept-enters-busy-summer) says the ramp down Boynton's banking would be restored to its original configuration and the rear second-floor Stratton entrance near Power House would include a ramp. The 2024–2025 sustainability report subsequently describes reopened Stratton with an added accessibility ramp and elevator. **The March 2021 scan predates that work.** Those publications establish what changed, not the as-built dimensions/heights; current original views or plans must supply those.

[Source links and acquisition receipts](harvard-transfer-evidence/source-links.json) preserve the dates and limits. Worcester's official GIS page links its open-data portal, but this bounded search did not establish a Cambridge-equivalent public 3D WPI model/pavement package. That is an unfilled input, not proof no such data exists.

## Adoption order

1. Keep the pinned full upstream reference and its passing baseline. Separate reusable calculations from Harvard-specific IDs, coordinates, source photos and authored geometry; preserve their attribution/permissions.
2. Use the recovered full-quality WPI survey cache, projected source frames and actual rendered triangles for a registered, held-out geometry audit. Measure roof/ground error and coverage before accepting a replacement.
3. Resolve the connected Boynton–Earle–Alden and Boynton–Stratton–Higgins ground network first: correct plan outlines, deck/ramp/landing elevations, retaining structures and connected entrances. Establish independent real-world targets; do not stop at agreement between our own meshes.
4. Rebuild building massing, roof and facade schedules from registered WPI references, using the same upstream process across all 21 landmarks. Record missing views explicitly and acquire targeted public/official references before filling them with guesses. User photographs are not a prerequisite to use the sources already available.
5. Adopt swept collision/support and near-detail/performance machinery after the geometry contract is correct. Validate in actual public-approach cameras against the source photographs, then test gameplay and delivery. Runtime stability is a separate gate from likeness.

The import and extraction are completed groundwork. The full reconstruction, facade fitting, support-surface replacement and runtime integration are **not yet implemented or claimed complete**.
