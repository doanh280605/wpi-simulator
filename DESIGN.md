# Boynton Hill

An unofficial desktop campus walk for Worcester Polytechnic Institute, Worcester, Massachusetts.

## User direction

> it should look old, respectable, color shoudl be like in fall because that is when it looks the best, have brown red ish color for the bilding of the school, chill mood, and mid noon lighting

Interpretation: respectful New England architecture, russet brick (#8d4939), brown stone (#a18d73), slate (#444b4b), ivory trim (#d6c8ac), maple red (#a84629), ochre (#ca8b28), muted lawn (#707b45), and a pale blue midday sky. Boynton retains its actual granite facade instead of being inaccurately painted red. Soft atmospheric distance, warm sunlight and restrained movement. No copied Stanford identity or assets.

## Place

Origin at 42.274000, -71.808000; metres east +x, south +z. OSM data bounds: south 42.271000, west -71.814000, north 42.279500, east -71.802000. Include the main campus, Higgins House, stadium and recreation facilities. Gateway Park is outside the initial boundary. Bounds presented to user for optional adjustment.

## Landmarks, in user priority order

1. Boynton Hall
2. Washburn Shops / Stoddard Laboratories
3. Salisbury Laboratories
4. Atwater Kent Laboratories
5. Stratton Hall
6. Olin Hall
7. Goddard Hall
8. Fuller Laboratories
9. Kaven Hall
10. Higgins Laboratories
11. Higgins House
12. George C. Gordon Library
13. Unity Hall
14. Bartlett Center
15. Innovation Studio
16. Power House
17. Alumni Stadium
18. Sports & Recreation Center
19. Harrington Auditorium
20. Alden Memorial
21. Rubin Campus Center

## Play

Walk, sprint, ride and park bicycles, see building names and a campus map, customize an avatar, invite real players into a WebRTC room, wave and send short text messages. Solo works without signaling services. Buildings remain exterior-only. No tradition supplied; no invented campus ritual. Multiplayer uses PeerJS's free signaling service; direct connections depend on the peers' networks, with truthful failure messages and no simulated online users.

## Delivery

Desktop keyboard and mouse first; no phone controls in this version. Free static hosting: Sites was allocated owner-private, but outbound Git access was blocked. The user claimed the Netlify project; its public deployment is recorded in HOSTING.json. Plain ES modules, pinned locally vendored Three.js 0.180.0 and PeerJS 1.5.5. A hashed static export, portable to other static hosts. No subscription or purchased service.

## Interface revision

User requested a plain unbranded gradient loading screen and progress bar, a live scene with Play as its sole menu button, a circular minimap in the upper-left corner, removal of the branded header/control hints, and continuous mouse-look without dragging. This earlier interface request is superseded below for title and real-time lighting. Controls are accessible in a compact settings panel; entering Play requests pointer lock and normal mouse movement works if lock is unavailable.

## Data and verification

OSM API geometry downloaded 2026-12-02, ODbL, credited visibly. Heights without measurements are estimates, documented in metadata. Terrain is sourced from USGS 3DEP if available; any fallback is explicitly marked as approximate. Photos are reference-only, never imported into the game. QA and limitations are recorded in QA.md.

## Current source and time revision

The user restored the name **WPI Simulator** on the loader and Play screen. Keep Play as the sole menu button and retain the clean circular-minimap game HUD. The clock now follows actual Worcester time (`America/New_York`, including DST), with the sun and sky following the actual date/time. This supersedes fixed noon lighting; autumn foliage remains the chosen art direction.

Prioritize current building correctness and source collection before facade detail/tuning. Use local USGS LiDAR, 2025 MassGIS aerial imagery, OSM and university/architect photos. Review Harvard Simulator as a technical reference for acquisition, movement and camera behavior. Preserve source dates and confidence, and do not treat old LiDAR as evidence for later construction. Push source and reproducible acquisition tools to the user-created `doanh280605/wpi-simulator` repository.
