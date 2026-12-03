# Session 1 handoff — 2026-12-02

Session 1 implements phases 1–3 of `next-session-plan.md`. The release fixes old-map cache failures, keeps mapped paths continuously visible, aligns projected ground geometry, brightens indirect lighting and adds dusk-controlled warm campus lamps. Existing exterior architecture and block character remain for Session 2.

## Release and publication

- Existing production project: https://lambent-faloodeh-5885de.netlify.app/
- Data schema 3; pack `27b979fa51efb58c`.
- Script `assets/campus-cdebb27a7265ab92.js`; world `data/world-93de7f9314ea7b67.json`; terrain `data/terrain-4b6d08131363b835.json`.
- Source commit `bafb61e2f3e34f28e3cf11863b72c17b7e3c50c4` is pushed to `main`.
- Standalone/static release: https://github.com/doanh280605/wpi-simulator/releases/tag/session-1-2026-12-02
- `session-1-evidence/tested-artifact.json` freezes all exact file hashes, standalone and static ZIP. GitHub reports matching asset digests. Netlify deploy `6b10c82ae8f96e43aacf395d` is published; final public verification is recorded below and in `session-1-evidence/public-verification.json`.

## What changed

Content-hashed world/terrain URLs and a shared pack ID replace stable map URLs. Schema validation rejects missing paving, incompatible packs and absent terrain-grid meshes. Failed/invalid responses retry with cache reload once, then show a clear loading error. The standalone embeds the same validated data and script. Entry/release metadata revalidates; hashed assets/data are immutable.

The old-script/old-map grass-only failure was reproduced visibly. Both native browsers then warmed an actual old HTTP map (1,137 paths, zero surfaces, transferSize 0), retained that cache, and successfully upgraded to the new 364-surface pack. Seven upgraded approaches per browser were captured and reviewed.

World data now uses a WGS84 local transverse Mercator frame, east/south metres centered at 42.274, -71.808. All authored models, trees, props, people and cameras share a common retained authoring-frame scene transform. Maximum affine residual over full bounds is 0.047 m; NAVD88 heights remain intact. Do not apply the coordinate scale a second time.

OSM relation 12130031 was acquired complete. Multipolygon chains, holes, outdoor/indoor routes, level/bridge/tunnel tags and entrances retain source identities. There are 1,098 outdoor routes of 1,137 total, 39 indoor exclusions, 364 final ground polygons and 29 authored edits. Broad landcover yields to explicit outdoor routes. Original aerials corrected the Kaven/Salisbury sidewalk and Fuller landing; endpoint connectivity remains intact.

Paving is clipped against the exact rendered 383-segment terrain grid and serialized as per-surface mesh triangles. This removes grass penetration, sky cracks and mismatched bilinear interpolation. Terrain stays continuous beneath it; the minimap paints final polygons. Ground/deck paving totals 197,512 triangles. Two elevated landing-supported decks have rails; Unity's existing elevated west volume keeps its lower approach open. Eighty stair flights clip flat treads/risers to actual pavement. Walking support, bikes, avatar height and nearby lamp pools share these computed surfaces. Optional network `y` preserves remote height on multilevel routes while accepting legacy packets.

Exposure is 1.12; indirect night/day lighting is modestly brighter. Real Worcester time, DST and solar direction remain. All 117 lamp positions are explicitly authored estimates. The dark curved-arm/downward-shade family was observed in July 2026 Stratton/Earle panoramas. Bases have at least 0.701 m measured clearance from final paving. Six fixed non-shadow point lights, each with a 23 m range, illuminate nearby surfaces and characters; shared distant bulbs/paving pools reduce cost. Fade is off above +1° solar altitude and fully on below -4°.

## Verification and evidence

`npm run check`, `npm run build`, `node tools/check-release.mjs` and game packaging pass. Checks cover finite/winding/holes/area, all 21 safe landmarks, architecture and recessed-window raycasts, collision/camera, DST/solar, 1,602 paving/terrain samples within 3 mm, actual rendered stair heights versus walking support, bridge separation, lamp clearance, version validation/retry and release hashes.

`session-1-evidence/browser-verification.json` contains 162 records tied to the final script. Actual Safari 26.4 and Brave 156 checks include hosted fresh loads, retained old cache, standalone file gates, bikes/walking/menu pause/mouse look/search, and real PeerJS WebRTC state/chat/wave with BroadcastChannel disabled. Both received remote y=1.25. Both visibly rejected incomplete embedded data. Standalone data resource requests are empty.

Each browser captured 12 approaches at noon, afternoon, dusk and pre-dawn, all 21 model inspection approaches, seven cache-upgrade approaches and matched lamp-off/on images. Contact sheets were visually inspected. The matched lamp images show actual light reaching paving, clothes and skin. Inspection cameras are raised above current support when necessary; a near-camera avatar fragment can appear in the building inspection harness and is not a paving hole.

At 1800×1200 / DPR 1.5, 120 visible Stratton frames averaged 8.33–8.47 ms in Brave (p95 9.3 ms) and 16.57–17.13 ms in Safari (p95 18 ms). Day/night draws 193/194; triangles 924,991/934,265. No captured runtime/console/WebGL errors. First-ready polling measured 2.49/2.86 s hosted, 1.59/1.91 s standalone (Brave/Safari, about 100 ms resolution). Brave's approximate JS heap during capture was 248–444 MB including screenshots; Safari provides no corresponding metric. These are observations on this desktop.

Four original 15 cm MassGIS JP2s and metadata established EPSG:6348 registration. Five zone overlays and 15 visually reviewed ground controls are recorded. Largest sampled local edge residual is 0.8 m, measurement uncertainty approximately ±0.4 m; three untouched points provide checks without fitting. The datum operation advertises 2 m absolute accuracy. These local samples do not establish surveyed accuracy everywhere.

## Remaining uncertainty

- Spring 2025 imagery is dated March 18–April 23 statewide; exact per-tile flight dates were not supplied. Terrain/roof survey is spring 2021, predating Unity and renovations. Current WPI panoramas are age-qualified separately.
- Hidden edges, default route widths and minor unsampled boundaries remain inferred. Lamp placement is supplemental design, not a fixture inventory.
- Individual risers/intermediate landings and deck elevations use source counts where available plus coarse DEM/landing inference. They are coherent walking surfaces, not surveyed stair reconstruction.
- Existing facades retain simplified/uncertain dimensions. Character geometry and camera/framing improvements belong to Session 2. No interiors or mobile controls were added. Direct WebRTC across restrictive NAT may still fail without TURN.

## Session 2 instructions

Read this file, `next-session-plan.md`, `DESIGN.md`, `QA.md`, `HOSTING.json` and existing visual audit before edits. Follow phases 4–5 and the Session 2 goal. Preserve schema 3, hashed loading, projected/authoring-frame contract, terrain-aligned paving, stairs/deck support, optional network height, real solar time and lamp budgets. Attach the original skinned character to the existing local/remote support heights; blend using collision-tested speed. Compare performance and render the same night views before publishing.

Rebake in this order only when ground inputs change:

```sh
python3 tools/bake_surfaces.py
python3 tools/bake_lamps.py
python3 tools/bake_ground_mesh.py
npm run check
npm run build
node tools/check-release.mjs
node tools/make_session1_qa.mjs
python3 tools/package.py --game-only
```

Do not reacquire/rebake all survey or building sources unnecessarily. `python3 tools/audit_ground_plan.py --reuse` reuses the registered mosaic. Do not overwrite visually reviewed control flags without repeating that review. Native QA buttons exercise actual packaged code; `python3 tools/collect_session1_evidence.py` freezes only matching final-script captures. Keep raw photos, JP2s, QA harnesses and tools out of the deployment. Publish the tested ZIP to the existing Netlify project.

## Completed publication and public verification

Published the unchanged tested `Boynton-Hill-Web.zip` through the existing Netlify project’s overview file control on December 2, 2026 at **17:38 America/Los_Angeles**. Netlify reported Currently published Production, deploy **`6b10c82ae8f96e43aacf395d`**, five new files uploaded. No rebuild or new project was used. The exact source remains `bafb61e2f3e34f28e3cf11863b72c17b7e3c50c4`; the deployment metadata commit follows it.

All thirteen frozen local artifacts, including the ZIP and standalone, still match `tested-artifact.json`. All nine non-HTML public files match their frozen bytes/SHA-256 exactly. The two HTML entry paths (`/` and `/index.html`) differ solely by one **326-byte Netlify-inserted non-rendered hosting comment**. Removing exactly that observed comment restores the tested HTML bytes and hash. Raw response HTML is retained as `session-1-evidence/public-index-response.json`; raw/normalized hashes, sizes, response dates/request IDs and cache/content/security headers for all eleven public responses are recorded in `session-1-evidence/public-verification.json`. HTML and release metadata use `no-cache`; asset/data responses use one-year immutable caching; licenses retain Netlify’s default revalidation. `_headers` is deployment configuration rather than a served artifact; every configured rule was checked on the public responses.

Native Brave 156 and Safari 26.4 public smoke checks passed: Play-only menu, native pointer capture, visible W-key movement with changing camera/minimap, Escape release/Settings, rendered night paving and warm lamp illumination, and return to the main menu. Worcester clocks read 8:41 PM and 8:53 PM respectively. Safari’s pointer-lock banner requires one Escape to dismiss it, then a second to release capture/open Settings. Initial Safari window visibility/tool issues were resolved by a fresh window and temporary fullscreen activation; final checks completed in normal window mode. Those tool delays are not load-time measurements. The public smoke checks supplement, rather than repeat, the full packaged browser/cache/visual/WebRTC coverage above.

HOSTING.json, QA.md and this handoff now describe the published Session 1 release. Session 1 publication is complete; Session 2 remains separately scoped above.
