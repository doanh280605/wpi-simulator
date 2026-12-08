# WPI Simulator

An unofficial desktop WPI campus simulator in autumn. Walk and ride bikes around 21 named campus landmarks, with real OpenStreetMap footprints, paths, and USGS terrain. Invite friends into a small WebRTC room, wave, and chat. Buildings are exterior-only.

## Play

Open **Boynton-Hill.html** in a current desktop browser. This single file includes the game, map and terrain; it needs no local server or installation. Multiplayer additionally needs an internet connection. Use the standalone file itself when sharing the game locally.

- WASD or arrow keys: walk
- Shift: sprint
- Move the mouse: look around; scroll: adjust camera distance
- Play captures the mouse automatically; Escape opens settings and releases it
- E near a bike: ride; E while riding: park
- Q: wave
- M: map and building search
- P: friend rooms and text chat, also available under Settings → Online

The loading screen shows WPI Simulator over a blue-to-lavender gradient with a progress line. When loading finishes, the live campus view shows the title and Play. During play the HUD contains the circular upper-left minimap, current place, live Worcester clock, settings button and required map attribution. Controls live inside Settings; no movement guide or interaction hints cover the scene.

## Hosting

Live site: https://wpisimulator.netlify.app/ . Unity daylight inspection: https://wpisimulator.netlify.app/unity-daylight.html . Hosting is managed in the user's claimed Netlify project. The December 8 release contains Unity revision06’s short wall stop and Harvard-based vegetation adaptation. Exact publication status and artifact identity are recorded in HOSTING.json.

Project dashboard: https://app.netlify.com/projects/wpisimulator/overview . Use its file-upload control to publish future static ZIPs to this same site. Existing open browser tabs need a refresh to load a new release.

**Boynton-Hill-Web.zip** contains the complete static deployment. Upload that ZIP or the contents of `dist/` to a static host. No server, database, paid API key, or build service is required for the hosted game. Friends share the room invite after opening the same hosted version. Keep the host's tab open. Restrictive NAT/firewall configurations can prevent direct peer connections; the interface reports failure without blocking solo play.

`.openai/hosting.json` retains the allocated, unpublished Sites identity from initial setup. The original Sites source synchronization was blocked by the session's network policy; active hosting uses the existing Netlify project. Deployment details are recorded in HOSTING.json.

## Develop

```sh
npm install
npm run dev
```

Local address: http://127.0.0.1:4173 . The server adds no-cache headers. Three.js 0.180.0 and PeerJS 1.5.5 are locally vendored; esbuild 0.28.2 is the only build dependency.

```sh
npm run check
npm run build
node tools/check-release.mjs
node tools/make_session1_qa.mjs
python3 tools/package.py --game-only
```

`npm run check` validates paving polygon holes, upward winding, finite tessellation and the ground triangle budget. It also builds every architectural model, checks finite geometry, raycasts an actual recessed wall opening, and verifies complete reference-review coverage.

The build produces content-hashed static assets and a validated schema-3 data pack, plus the self-contained playable HTML. Entry pages and release metadata revalidate; hashed assets/data are immutable. An incomplete or mismatched map reloads once, then displays an error. The static ZIP compresses the pack; the host handles HTTP compression. `labs/session1-hosted.html`, `labs/session1-standalone.html` and `labs/session1-upgrade.html` are local-only browser QA harnesses, excluded from deployment. They check real game initialization, mounting/parking, safe landmark approaches, frame cadence, console errors, and live room state/chat/wave exchange.

Map and measurement scripts bake OSM XML, the MassGIS DEM, and classified USGS survey returns to `data/world.json` and `data/terrain.json`. See `research/README.md` for reproducible acquisition commands. Runtime never calls map or elevation APIs. Source data is a 2026-12-02 snapshot. Reacquire raw source inputs before rebaking if they are absent.

Ground rebake order: `python3 tools/bake_surfaces.py`, `python3 tools/bake_lamps.py`, `python3 tools/bake_ground_mesh.py`, then build/check/package. Shared terrain-grid triangles keep paving, walking support, stairs and light pools aligned. Do not skip the mesh bake: schema 3 requires it. All authored scene content shares the projected coordinate transform. See [Session 1 handoff](research/session-1-handoff.md) for verification and source uncertainty.

## Data and credits

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Data API bbox: `-71.814,42.271,-71.802,42.2795`. Derived geometry is in `data/world.json`.
- [USGS/MassGIS LiDAR](https://www.mass.gov/info-details/massgis-data-lidar-terrain-data): 14,035,575 local returns from the spring-2021 survey; 480×456 bare-earth elevation grid, measured roof surfaces and explicit construction exclusions.
- [MassGIS 2025 imagery](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery): 324 local aerial tiles plus four original 15 cm EPSG:6348 JP2 tiles for registered pavement-edge checks.
- [Reference library](research/README.md): 500 reviewed image files / 470 distinct image hashes, [complete visual audit](research/visual-audit.md), source provenance, and the requested [Harvard source review](research/harvard-review.md).
- [WPI Canto panoramas](https://wpi.canto.com/v/dam/album/K109T): six additional originals actually viewed for current paving, curbs and entrance references; [sourced ground review](research/ground-reference-review.md) and [before/after comparisons](research/ground-review-sheet.jpg).
- [WPI campus directory](https://www.wpi.edu/sites/default/files/2026-08/WPI_CampusDirectory_2026_Print.pdf) for campus layout and real building names.
- [Boynton Hall photo reference](https://150.wpi.edu/files/2014/10/inlogo-boynton-3-640x480.jpg), viewed for architecture only; no photograph is imported into the game.
- Three.js and PeerJS: MIT licenses included in `vendor/` and the static export.
- Original low-poly models, tree geometry and authored walk keyframes. Original character pose data is provided under CC0.

The source repository is https://github.com/doanh280605/wpi-simulator .

This is a stylized prototype, not a surveyed architectural reconstruction or an official WPI product. Measured roofs and OSM geometry are distinguished from photo-derived massing and simplified architectural details. See `DESIGN.md` and `QA.md`.


Historical Unity hosted update, 2026-12-04: that deployment used `research/unity-hosted-2026-12-03/Unity-Hall-Hosted.zip`. The current tested archive is `research/unity-hosted-2026-12-08/Unity-Hall-WallStop-Vegetation.zip`; see its [deployment receipt](research/unity-hosted-2026-12-08/deployment-receipt.json). It includes a real-clock main page and explicit daylight test page, both starting beside Unity. See `HOSTING.json` and `research/unity-hosted-2026-12-03/HANDOFF.md` for identity, tests and source gaps.

## Unity revision06 vegetation review

Source comparisons, Harvard algorithm mapping and uncertainty: [review](research/unity-vegetation-2026-12-07/REVIEW.md). Build with `node tools/build-unity-world.mjs --vegetation`; run `node tools/check-unity-vegetation.mjs` for the focused geometry/root/glass checks. Jump with Space; jumping and air strafing remain enabled.
