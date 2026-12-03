# Session 1 verification — 2026-12-02

Current release: schema **3**, pack **27b979fa51efb58c**, script **campus-cdebb27a7265ab92.js**. This section supersedes the earlier ground-rendering limits below. Native Safari 26.4 and Brave 156 passed hosted cold-load, actual retained-old-HTTP-cache upgrade, embedded file standalone, gameplay/data-validation, bikes, collision, mouse look, Worcester clock/DST and live WebRTC state/chat/wave checks. BroadcastChannel was disabled for network tests; optional remote height 1.25 arrived correctly. Invalid embedded packs visibly fail instead of showing grass. All 162 final-artifact records and image hashes are in [browser evidence](research/session-1-evidence/browser-verification.json).

Visually reviewed 48 ground/lighting images and 21 landmark approaches per browser, plus seven upgraded approaches and matched lamp-off/on comparisons. Seven required ground views show continuous paving in both browsers; Library/Unity, bridge, stairs and bike approaches were also captured. Local reference overlays and 15 ground controls were reviewed: largest sampled edge residual 0.8 m, approximate measurement uncertainty ±0.4 m, datum transformation advertised absolute accuracy 2 m. This is not a campuswide survey claim.

The final visible Stratton samples at DPR 1.5 / 1800×1200 averaged **8.33–8.47 ms** in Brave (p95 9.3 ms) and **16.57–17.13 ms** in Safari (p95 18 ms), across noon/afternoon/dusk/pre-dawn. Day/night: 193/194 draws, 924,991/934,265 triangles. No captured console/runtime errors; WebGL error 0. All 117 authored lamp placements have at least 0.65 m paving clearance; at most six 23 m non-shadow point lights operate. Lamps are off in daylight and fade on at dusk; matched images demonstrate real paving/person illumination.

`npm run check`, build and `node tools/check-release.mjs` pass. Checks include 1,602 paving/terrain height samples, actual stair mesh raycasts versus walking support, bridge/deck separation, Unity lower-passage collision, projected-frame round trips, schema recovery/failure and hashed deployment files. Paving uses 197,512 triangles. Remaining inferred widths/hidden edges, 2021 DEM limitations, authored lamp positions and Session 2 character/building work are documented in [the handoff](research/session-1-handoff.md).

Published the existing tested ZIP to the existing Netlify project at **17:38 Pacific on December 2**, deploy `6b10c82ae8f96e43aacf395d`. No rebuild or new project. All nine non-HTML public files match the frozen SHA-256 values exactly. `/` and `/index.html` contain only one additional 326-byte Netlify hosting comment; removing exactly that comment restores the tested HTML byte-for-byte. Raw/normalized hashes and all eleven responses’ cache/content/security headers are recorded in [public verification](research/session-1-evidence/public-verification.json). Entry HTML/release metadata revalidate; assets/data are immutable. All thirteen frozen local artifacts remain unchanged.

Final public smoke checks passed in native Brave 156 and Safari 26.4: rendered Play-only menu, native pointer capture, visible W-key walking/camera/minimap movement, Escape releasing capture and opening Settings, then return to the main menu. Safari requires two Escapes while its pointer-lock banner is present. Live Worcester clocks read 8:41/8:53 PM; warm lamp illumination and continuous paving were visible. Safari’s initially occluded window required a fresh window/fullscreen activation before live rendering; that tool delay is not a load-time measurement. These smoke checks supplement the full packaged verification above; they do not claim a new public full-suite run. Deployment details are in HOSTING.json and the handoff.

---

## Ground surfaces verification —2026-12-02

Published to the existing Netlify production site at01:53Pacific, deploy `6b0fea8ad07cae1d8f7cf6d0`. The public page and JavaScript match the local build byte-for-byte; hosted data contains344 surfaces/28 edits. In Brave, Play entered actual pointer lock, the live Worcester clock showed04:54AM Eastern, keyboard walking was exercised, and Escape opened settings. GitHub release `ground-surfaces-2026-12-02` contains the static ZIP, standalone and comparison sheet.

Rebuilt paving from outdoor OSM topology and current photo/aerial checks:344 valid polygons,28 documented edits,21 path overrides and one sourced Beech curb stripe.40 indoor ways are excluded and4 closed pedestrian areas are filled as polygons. Quantisation preserves topology. Tests verify area/holes, upward winding, finite coordinates and the actual runtime tessellation budget:252,984 ground triangles. Full architecture, collision, solar clock/DST and500-file reference coverage checks pass.

Reviewed seven walking-height views against the published visual-audit build at identical cameras and October-noon QA lighting. Actual renders/errors/cameras are recorded in `research/ground-render-review.json`; `research/ground-review-sheet.jpg` shows the comparisons. Canto originals were decoded and viewed rather than accepted from filenames. Current Stratton gray herringbone/brick margins supersede the old2017 south-spine inference. Northern transition remains uncertain.

Fixed false grass patches protruding through sloped paving, flat triangular shading, missing asphalt coverage at the Beech curb, and yellow paint sinking into road triangles. Paving has100m culling batches, shared physical materials, metric joints/grain, and source-following edge profiles. Survey heights and building models are retained. Small crowns now rotate only around their vertical axis to keep pedestrian clearance.

Visible desktop Safari at DPR1.5,1800×1200 comparison canvas: the final Stratton view remains approximately60Hz, with p9518ms. Views draw roughly860k–915k triangles with no recorded console/runtime errors and WebGL error0. A separate final live-time title sample averaged17.12ms/p9524ms at939,439 triangles/265 calls. These are observations on this computer, not cross-device guarantees.

The final QA game checks pass: Play-only menu, loader sequencing, walk start, real Worcester clock, click-free mouse look, circular top-left minimap, clean HUD, paused look in menus, bike mount/park and21 safe outside landmark positions. Production keeps real date/time. Detailed bridge support/stairs, Freeman aggregate-field layout/planter walls and exact fountain seat walls remain unfinished; widths without measurements are documented estimates.

# Current verification — full architectural image review, 2026-12-02

All 500 downloaded files / 470 distinct image hashes have visual review records. All 41 contact sheets were actually viewed, useful originals enlarged, and duplicates/interiors/historical/unrelated images classified. See `research/visual-audit.md` and `research/full-image-audit.json`. All 21 final packaged models were captured without runtime or WebGL errors. Their camera/render records and model inspection sheet are in `research/render-review.json` and `research/model-review-sheet.jpg`. All primary cameras are verified outside footprints. All 21 landmarks were revisited; source coverage and unsurveyed dimensions remain explicit.

The integrated model replaces jagged landmark laser meshes with photo-authored roof forms, physical window apertures and building-specific entrances. Studio/Messenger, Unity and Gordon have dedicated hollow wall/glass builders. Survey terrain is preserved through the sloping Library/Unity approaches; mapped trees use survey-sized canopies instead of random extra scatter. Reference photos are excluded from Git and deployment.

`npm run check` passes syntax, finite/winding geometry, movement/camera collision, Worcester DST/solar checks, every safe landmark approach, complete image-review coverage and a raycast through a real recessed window opening. All models are built together in the geometry check.

Fresh Safari browser QA passed loading stages 0/18/34/52/68/90/100 with WPI Simulator title, Play-only menu, live Worcester clock, no-button mouse-look, circular upper-left minimap, clean HUD, menu pause, mounting/parking and 21 safe landmark approaches. Captured runtime/console errors: none. WebGL error: 0.

At the visible title scene, DPR 1.5: 682,184 triangles / 110 draws; 60 requestAnimationFrame intervals averaged **16.85 ms**, p95 **18 ms**. This is display cadence on this computer, not a minimum-system guarantee. The driver-synchronized render batch measured 0.23 ms; it is not substituted for frame cadence. Gameplay QA observed 683,360 triangles / 154 draws with foliage visible. Architectural inspection captures can explicitly hide foliage to expose the facade; this diagnostic setting does not ship.

Current limits: stylized authored architecture, uneven exterior-photo coverage, inferred hidden elevations and fine details, ordinary surrounding buildings more procedural, 2021 LiDAR predates Unity/new renovations. No photorealistic or surveyed-accuracy claim. Multiplayer code is unchanged from its previous real WebRTC verification. No interiors or mobile controls.

Production published to the existing Netlify site under deploy `6b0fdeb9e61ba0218c2b3169` at 01:02 Pacific on December 2. Opened the public site in Brave, observed the revised Boynton roof/dormers and Play-only menu, clicked Play and confirmed native pointer capture, the Worcester 4:03 AM clock, keyboard movement and Escape opening Settings. Returned to the main menu.

---

# Earlier verification history (superseded geometry and source limits)

# Verification

## Interface revision: loading, HUD and mouse-look

Validated the revised standalone in Safari and the initial menu in Brave. The real browser QA harness passed: Play-only main menu, unbranded loader, clean HUD, circular upper-left minimap, mouse-look from mousemove events with `buttons: 0` and no mousedown, look paused while settings are open, bike mounting/parking, and safe approaches to all 21 landmarks. No captured console/runtime errors; WebGL error 0.

The loading observer recorded actual stages 0, 18, 34, 52, 68, 90 and 100. At every stage, the main menu and gameplay HUD stayed hidden and loading content contained no school/site name. The normal standalone menu was visually checked without the QA overlay: one centered Play button over the existing scene, plus required map attribution.

Native Play-button click in Safari confirmed `document.pointerLockElement === canvas`, with no errors. Releasing pointer lock opened the settings panel. Safari uses the first Escape to dismiss its pointer-lock banner and the second Escape to release the pointer. A separate input check also verified normal continuous movement when pointer lock is denied, first-event reset after focus changes, and no camera movement while a menu is open.

These changes cover the interface and input handling. Campus models, terrain, foliage and scene lighting were preserved. Static archive and standalone were regenerated from the revised source.

Published the revised static ZIP to the user's existing claimed Netlify project. Netlify confirmed the new production deployment `6b0fc410a0d143ddbd3cf9e2`, published at 11:09 PM Pacific on December 1. Opened the public site in Brave, verified the Play-only main menu, then clicked Play and observed the circular upper-left minimap, settings button, absence of the old HUD/hints, and the browser's active pointer-lock confirmation.

## Initial prototype verification

Validated 2026-12-02 in desktop Brave on the local computer, using the actual rendered standalone build. The live Netlify build was subsequently opened, its assets and data loaded, and keyboard walking exercised.

## Passed

- 21 unique requested landmarks, 447 surrounding building footprints, 1,137 path/road ways, 251 mapped trees plus procedural autumn foliage.
- USGS 3DEP grid: 160×128 finite elevations, 148.5–201.7 m before re-zeroing.
- All JavaScript modules pass syntax checks; map geometry and landmark decoration parameters are finite.
- Collision test blocks movement through a building even when a large movement is requested. Every requested landmark has an accessible outside approach.
- Browser boot: no captured runtime/console errors; `gl.getError() === 0`.
- Actual keyboard walking advances position and distance; bike mount and park both pass in the game.
- Map opens; searching “Unity” filters to Unity Hall; selecting it marks the destination and updates the minimap.
- Real PeerJS peer round-trip succeeds. The game's actual CampusRoom class also passes host/join, remote avatar state, text message and wave exchange between two live WebRTC peers.
- Deployed title scene renders from the hosted JSON and hashed JavaScript/CSS assets. Walking on the live site updates distance.
- Build excludes `labs/`, development tools, environment files, raw dependency archives and source maps. Static ZIP: 493,487 bytes at final game build.

## Rendering observation

At the title/spawn scene, 1.5 rendering pixel ratio, local visible Brave window: 404,010 triangles and 150 draw calls. A 60-frame visible requestAnimationFrame sample averaged **8.345 ms**, p95 **9 ms**. This is display cadence on this computer, not a general minimum-system guarantee. A separate `gl.finish()` render-batch measurement returned 0.37 ms/frame; it is a lower-level driver timing, not substituted for visible frame cadence.

The revised Boynton facade was visually compared with WPI's actual ground-level reference image. Three observed issues were corrected: buried window glazing, false shader window borders, and the square clock. New geometry uses actual footprint edge intersections and a round clock face. The walking camera was adjusted to show the campus rather than point down into the hill.

## Limits

- All 21 landmarks exist as exterior geometry, but twenty have only source/footprint-driven initial massing and architectural reference research; they have not each received the full five-photo, matched-camera architectural review. Boynton is the most reviewed landmark. No photorealistic accuracy claim.
- Heights without explicit map tags are estimates. Roof and facade details are simplified. Trees without map points are aesthetic scattering.
- Elevation grid spacing is roughly 6–7 metres, with bilinear interpolation and flat foundation pads. It is not a 2-metre LiDAR terrain reconstruction.
- Multiplayer was tested on one computer/network. Cross-network NAT/firewall reliability and room-host departure handling need broader user testing. No TURN relay is provisioned. No phone testing or touch controls, as requested.
- No building interiors. No official WPI affiliation. No campus-map directory submission was made.
- Terminal networking and socket binding are blocked by the session sandbox. The automatic permission review rejected elevated Git access. Consequently a terminal-served/headless boot run and Sites source push were unavailable; native browser QA and a Netlify Drop upload were used.
- The initial Netlify Drop upload was temporary. The user subsequently claimed the project; the current interface revision is published to that same public Netlify site.

## Source, clock and geometry revision — 2026-12-02

Acquired all 398 intersecting USGS EPT source nodes and clipped 14,035,575 actual returns to the campus bounds, including 1,845,452 class-6 building points. Saved 324 MassGIS 2025 orthophoto tiles and 500 successfully decoded reference-image files (470 distinct SHA-256 hashes); failed requests remain visible in the manifest. Downloading a reference is not a claim it was individually reviewed. Photos stay local, outside Git/static export.

The game now uses 378 simplified measured roof surfaces and 402 derived building height records. Unity is excluded from 2021 roof reconstruction because that survey predates its finished massing. Studio/Messenger have separate lower and elevated upper volumes. MassGIS roofprints are comparison data; feature source dates are preserved and no old roofprint is silently labeled 2025.

`npm run check` passes roof finite-value/winding checks, stacked-volume checks, collision and camera-boom checks, Worcester DST and day/night solar checks, all source syntax and all 21 safe landmark approaches. Safari local browser checks pass WPI title/loading stages, Play-only menu, real Worcester clock, continuous no-button mouse-look, circle minimap, settings pause and bike mounting/parking, with no runtime errors and WebGL error 0. Visible frame cadence was approximately 17.37 ms, p95 18 ms, at DPR 1.5; the title view rendered 470,894 triangles in 149 draws.

Daylight review caught facade returns pulling the first roof-mesh attempt down into walls. That version was rejected. The sampler now uses a local upper envelope; the repaired Boynton silhouette was re-opened from ground level. Roofs remain simplified; this is not a claim of finished photo-real architecture or a full visual sign-off for every facade. Character/camera changes add acceleration, stable turning, boom-radius collision and post-smoothing correction without importing Harvard code. Harvard source findings and next modeling requirements are in `research/harvard-review.md`.

Production verified in Brave at https://lambent-faloodeh-5885de.netlify.app/ after Netlify deploy `6b0fcd40557ce4226132d721` published Dec 1, 2026 at 23:48 Pacific. Observed WPI title + sole Play button, automatic pointer capture on Play, Worcester 2:48 AM clock, and Escape opening Settings/releasing capture. Returned to Main menu. Source is pushed to `doanh280605/wpi-simulator`; the GitHub release has the standalone, static ZIP and 225,023,090-byte public source-data archive. Photo originals remain in the local research library.
