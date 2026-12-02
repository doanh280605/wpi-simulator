# Boynton Hill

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

The loading screen is an unbranded blue-to-lavender gradient with a progress line. When loading finishes, the live campus view shows only Play. During play the HUD contains the circular upper-left minimap, current place, noon clock, settings button and required map attribution. Controls live inside Settings; no movement guide or interaction hints cover the scene.

## Hosting

The tested preview is https://lambent-faloodeh-5885de.netlify.app/ . Until claimed, Netlify protects it with the password shown on the Drop page and expires it one hour after publication.

Claim page: https://app.netlify.com/drop/lambent-faloodeh-5885de/claim . The owner must log in or create a Netlify account and accept its terms themselves. Netlify offers a free plan. The game files remain available locally after the preview expires.

**Boynton-Hill-Web.zip** contains the complete static deployment. Upload that ZIP or the contents of `dist/` to a static host. No server, database, paid API key, or build service is required for the hosted game. Friends share the room invite after opening the same hosted version. Keep the host's tab open. Restrictive NAT/firewall configurations can prevent direct peer connections; the interface reports failure without blocking solo play.

`.openai/hosting.json` retains the allocated, unpublished Sites identity. Sites source synchronization could not run because this session blocks outbound Git networking and elevated permissions; the working preview uses Netlify Drop instead. Never treat the unused Sites expected URL as a deployed site.

## Develop

```sh
npm install
npm run dev
```

Local address: http://127.0.0.1:4173 . The server adds no-cache headers. Three.js 0.180.0 and PeerJS 1.5.5 are locally vendored; esbuild 0.28.2 is the only build dependency.

```sh
npm run check
npm run build
node tools/make_qa.mjs
```

The build produces hashed static assets, a compressed data copy, and the self-contained playable HTML. `labs/qa.html` is a local-only browser QA harness, excluded from deployment. It checks real game initialization, mounting/parking, safe landmark approaches, frame cadence, console errors, and live room state/chat/wave exchange.

Map and elevation scripts bake source inputs from `data/osm.xml` and `data/exportImage.tiff` to `data/world.json` and `data/terrain.json`. Runtime never calls map or elevation APIs. Source data is a 2026-12-02 snapshot. Reacquire raw source inputs before rebaking if they are absent.

## Data and credits

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Data API bbox: `-71.814,42.271,-71.802,42.2795`. Derived geometry is in `data/world.json`.
- [USGS 3DEP](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer), public domain. Offline 160×128 float elevation export, bilinear sampling and level building pads.
- [WPI campus directory](https://www.wpi.edu/sites/default/files/2026-08/WPI_CampusDirectory_2026_Print.pdf) for campus layout and real building names.
- [Boynton Hall photo reference](https://150.wpi.edu/files/2014/10/inlogo-boynton-3-640x480.jpg), viewed for architecture only; no photograph is imported into the game.
- Three.js and PeerJS: MIT licenses included in `vendor/` and the static export.
- Original low-poly models, tree geometry and authored walk keyframes. Original character pose data is provided under CC0.

This is a stylized prototype, not a surveyed architectural reconstruction or an official WPI product. Measured OSM geometry is distinguished from estimated building heights and simplified architectural details. See `DESIGN.md` and `QA.md`.
