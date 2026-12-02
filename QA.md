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
