# Revision06 wall-stop review

Implemented locally only. No deployment, GitHub publication or other-building edits.

R37's obstruction was **SR01-retaining-core**, material `retainingStone` (`#74766f`, ashlar shader). Its nominal path ran UV `[-47.3,16.15] → [-20.74,17.5020]`, world XZ `[100.8630,39.1456] → [126.9487,44.3213]`. Before-edit rays hit that mesh; all nine source hashes in the shipped revision05 receipt matched. The associated PV04 deck/backing and inherited far-end closure reinforced the screen. [Cause receipt](cause-before.json).

`data/unity/site-object-layout.json::wallStop` is the sole extent rule. The shared compiler stops the wall centerline at UV `[-37.08,16.6703]`, world XZ `[110.9005,41.1372]`; the cap's outside bound is U=-36.8. These are **estimated implementation bounds**, not photo measurements. The retained run is about 10.23m instead of 26.59m in the inherited authoring frame. The same rule trims SR01/core/cap/guard/local joint, PV04 paving/deck/support/backing and collision. Grade triangles are cut at the backing bounds, preventing interpolated fill from leaking into protected air. Planting consumes the compiled court mask.

The separate concrete T01 footprint and library continuation remain. Its former independently guessed `T01-return` collider was replaced with records from the emitted concrete segments. Four table groups retain their positions and supports. Window schedules, two glass floors/one division, actor code, road vectors, source terrain and other buildings retain their pre-task hashes. [Preservation receipt](preservation.json), [focused patch](focused.patch).

| Algorithm | Pinned implementation / WPI adapter | Evidence |
|---|---|---|
| Half-plane clipping | Harvard `81f8db0`, `facade-clipping.js::split/carve`, unchanged kernel; shared `site-bounds.js` binds site extents and splits grade triangles | Triangle/prism checks; source planes and interpolated coordinates preserved |
| Triangle collision / SAT | Existing shared WPI `collision.js` adapter; transformed indexed/instanced triangles, continuous sweeps and sliding retained | 48-triangle common-fixture parity against pinned upstream; route traces |
| Support / jumping | Existing `motion.js`; bounded sweeps/steps/gravity; WPI air acceleration unchanged | 15/60/144fps jump, steering, wall, ceiling, step and landing fixtures |
| Photo cameras | Existing WPI perspective/least-squares method; R38 edge picks, estimated 60° lens; R39 image-only transfer of R31 camera | Fit controls separate from held-out wall/air/glass samples; R38 maximum fit residual 2.19px, conditional on estimated anchors |
| Protected air | New reusable WPI acceptance extension; no claimed Harvard equivalent | 371,094 triangles and invisible proxies: zero unsupported-air violations; injected screen/collider both rejected |

`node tools/check-unity-review06.mjs` passed: both R38 lower-floor rays first hit glass; three pure-air samples have no opaque hits, and one photographed slope/wall sample retains its real support; six direct aperture rays; 90 backing samples; eight bidirectional upper/lower/underpass traces (underpass at 15/60fps). Existing jumping fixtures passed, with their output redirected into this directory to preserve historical receipts. `node tools/build-unity-world.mjs --review06` passed. Both final source-facing browser captures report WebGL error 0. Browser work was limited to the comparison views.

[Review page](review.html), [R38 comparison](R38-comparison.png), [R39 comparison](R39-comparison.png), [editable plan/section](plan-section.svg), [validation](validation.json), [jumping](jumping-fixtures.json), [camera/capture identity](browser-capture-identity.json).

Final local bundle SHA-256: `042f8108d7381d0967e20088ee6d24d0d5eecdc8ed4d7493184d690518b7c95c`. [Complete source/artifact hashes](hashes.json). Playable local artifact: `labs/unity-world-r06/WPI-Simulator-Unity-Daylight.html`.

Remaining unknowns: surveyed endpoint XYZ, buried toes, lens calibration and finished metric grades. The overlays expose inherited registration differences; neither source-facing camera establishes metric accuracy. R31/R39 are the same exposure, not independent evidence. The section slope is schematic. This bounded correction does not finish Unity's likeness review or the campus-wide pipeline. User review and release remain separate.
