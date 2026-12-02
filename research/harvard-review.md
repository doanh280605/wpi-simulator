# Harvard Simulator source review

Reviewed the public [repository](https://github.com/dev1niscool/harvard-simulator), its README, reference statistics tool, LiDAR acquisition notes, player/chase camera, and ground-motion code on 2026-12-02. This is a technical reference; WPI does not import Harvard's buildings, photographs, branding, character meshes, or source modules.

## Data acquisition

Harvard's [acquisition report](https://github.com/dev1niscool/harvard-simulator/blob/main/research/lidar-acquisition.md) uses the USGS spring-2021 Central/Eastern Massachusetts survey, served as Entwine Point Tiles. It includes ancestor and leaf octree nodes, clips to the playable bounds, and keeps classified laser returns. This same survey covers Worcester. WPI's independent downloader now extracts **14,035,575 actual returns** within its bounds from **398 compressed nodes**, including **1,845,452 class-6 building returns** and **7,633,364 ground returns**. Compressed originals remain in `data/raw/`; hashes and URLs are in `lidar-provenance.json`.

Harvard additionally uses Cambridge building/roof surveys. Cambridge geometry does not describe WPI. We cross-check WPI's OSM ground footprints against MassGIS structures and 2025 orthophotography. MassGIS roofprints can lean away from the base of a tall building. A May-2026 dataset release also does not mean every individual roofprint was surveyed in 2026: the feature source date is preserved in `data/building-audit.json`. Most WPI roofprints in that layer still originate in older imagery. They are independent evidence, not automatic replacements for OSM.

The published Harvard image totals describe its own collection, not a minimum quality threshold. WPI's first local collection contains **500 decoded photo files / 470 unique image hashes**, gathered from **49 public source pages**, plus **324 MassGIS 2025 aerial tiles**. The photo manifest distinguishes failed requests from successful files. The entire collection has now been visually reviewed: 41 numbered contact sheets cover all 470 distinct hashes, with useful architectural originals enlarged. All 500 files are accounted for in `full-image-audit.json`, including exact duplicates, re-encodings/crops, interiors, historical photographs and unrelated news images. A distinct hash does not imply a distinct architectural view. The landmark reports identify the sources used for actual modeling.

## Roof reconstruction

Harvard documents roof registration, cross-sections, and comparisons against actual returns. That validation is essential: building-class points also include facades and low returns under overhangs. The first WPI nearest-point median produced visible wall-to-roof artifacts and was rejected during daylight browser review. The upper-envelope repair was still too irregular for finished landmark architecture. The current landmark pass retains those raw measurements as evidence but replaces their visible roofs with clean, photo-checked planes, parapets, gables and towers. Ordinary surrounding buildings retain simplified measured roof meshes. This is authored architectural approximation constrained by survey data, not a surveyed model. Unity's finished 2022 massing is photo-derived because the 2021 scan predates completion. Studio's lower two-story volume is separated from Messenger's upper hall.

## Character and camera

Harvard's [player camera](https://github.com/dev1niscool/harvard-simulator/blob/main/src/player.js) shortens its boom against nearby geometry and checks near-plane edges as well as the centre. Its [ground motion](https://github.com/dev1niscool/harvard-simulator/blob/main/src/ground-motion.js) subdivides movement, handles half-metre steps, follows support surfaces, and falls when support disappears. Walking animation follows distance travelled; camera mode and character visibility are coordinated.

WPI already had distance-driven authored walk keys, subdivided movement and continuous pointer-locked mouse-look. This update adds independent acceleration/deceleration, frame-rate-independent turns, a camera collision radius along the full boom, a second collision check after camera smoothing, and a gentle running/cycling FOV transition. This prevents the smoothed camera from easing through walls. It also hides the local avatar when the boom is too short.

WPI still uses footprint collision and a terrain height field. Detailed stair treads, bridges, low lintels and interiors need surveyed collision volumes and support surfaces before implementing Harvard-style step/fall behavior. Adding those mechanics against guessed geometry would make movement less dependable. Detailed stair/bridge support collision and character modeling remain separate unfinished work.

## Time

The HUD follows Worcester's `America/New_York` time zone with daylight-saving changes handled by `Intl.DateTimeFormat`. Solar direction and day/night lighting use the real date and time with the [NOAA solar-position approximation](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). The local QA page can force October noon solely for architectural comparison; the deployed game always follows real time.

## Deeper facade and rendering review

Also read `window-depth.js`, `window-glazing.js`, `glazing-layouts.js`, `facade-clipping.js`, `buildings.js`, `yard-facade-depth.js`, `architectural-roofs.js`, `lidar-roof-forms.js`, `render-budget.js` and their corresponding research reports. These files explain a major quality difference: Harvard registers actual facade photographs, masks the glazing, cuts physical openings into walls, and places recessed reveals and interior proxies behind them. A large download count alone does not produce that result.

Applied independently at WPI:

- Real holes, recessed panes, sills and frames replace painted-on landmark windows. A raycast check verifies that the wall no longer blocks an authored opening.
- Studio, Unity and Gordon use separate hollow wall/glass volumes, photo-derived window layouts and entrance depth; other landmarks receive building-specific roof silhouettes, entrances and fenestration.
- Three shared physical materials provide metre-scale masonry coursing, blue glazing with a scene-captured environment reflection, and separate metal trim. Ground glazing and reflective upper glazing have different opacity. No downloaded reference photograph becomes a game texture.
- The survey terrain is preserved through the sloping Library/Unity approaches. Two invented median pads had created false trenches. Foundations extend down to the actual ground.
- OSM tree locations use canopy dimensions estimated from classified LiDAR. The unsupported extra random tree scatter was removed. Two small Gordon planter trees are explicitly photo-derived rather than mislabeled as survey positions.
- All 21 landmarks have local ground-level comparison captures, with actual camera coordinates and runtime error/triangle/draw records. Reframing and source-facing approaches replace misleading screenshots from inside neighboring buildings.

Not applied: Harvard's photographic facade atlases, aerial texture registration, image-based panorama maps, Blender surface fitting or detailed support-surface collision. Harvard validates selected fitted roofs against held-out laser returns; WPI has not reproduced that statistical validation and does not borrow its error figures. WPI's facade dimensions and materials remain approximations where images do not establish measurements. The visible result remains stylized, not photorealistic.


## Ground and paving study, December2 follow-up

Read Harvard's [environment.js](https://github.com/dev1niscool/harvard-simulator/blob/main/src/environment.js), [yard-arrival.js](https://github.com/dev1niscool/harvard-simulator/blob/main/src/yard-arrival.js), and [yard arrival report](https://github.com/dev1niscool/harvard-simulator/blob/main/research/yard-arrival.md), plus related streetscape/lawn modules. The useful distinction is source-specific ground polygons with holes and physical edge geometry, combined with repeating detail at real walking scale. Harvard uses municipal surface coverage where available, distinguishes paving/sidewalk/soil/lawn, excludes tunnels, and validates brick/curb treatments against ground photographs. Its photographic material studies remove lighting before repeating; they are not equivalent to pasting a shaded panorama across a road.

WPI independently applies polygon union/difference with preserved holes, filters40 indoor ways, recovers4 closed plaza areas, and adds28 documented aerial/photo-derived edits. Surface types and21 width/material overrides come from OSM,2025 MassGIS aerial checks and6 actually viewed WPI Canto panoramas. New independent procedural materials use real metric joints, fine grain, roughness and bump. Curbs follow exposed pavement boundaries; shared paved junctions stay flush. Terrain masking prevents grade-dependent grass bleed, and100m chunks limit the render cost. No Harvard source modules, photo atlases or other assets were copied. WPI does not claim Cambridge municipal data applies in Worcester. Unmeasured widths and northern paving transitions remain explicitly uncertain.
