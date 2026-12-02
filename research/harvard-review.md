# Harvard Simulator source review

Reviewed the public [repository](https://github.com/dev1niscool/harvard-simulator), its README, reference statistics tool, LiDAR acquisition notes, player/chase camera, and ground-motion code on 2026-12-02. This is a technical reference; WPI does not import Harvard's buildings, photographs, branding, character meshes, or source modules.

## Data acquisition

Harvard's [acquisition report](https://github.com/dev1niscool/harvard-simulator/blob/main/research/lidar-acquisition.md) uses the USGS spring-2021 Central/Eastern Massachusetts survey, served as Entwine Point Tiles. It includes ancestor and leaf octree nodes, clips to the playable bounds, and keeps classified laser returns. This same survey covers Worcester. WPI's independent downloader now extracts **14,035,575 actual returns** within its bounds from **398 compressed nodes**, including **1,845,452 class-6 building returns** and **7,633,364 ground returns**. Compressed originals remain in `data/raw/`; hashes and URLs are in `lidar-provenance.json`.

Harvard additionally uses Cambridge building/roof surveys. Cambridge geometry does not describe WPI. We cross-check WPI's OSM ground footprints against MassGIS structures and 2025 orthophotography. MassGIS roofprints can lean away from the base of a tall building. A May-2026 dataset release also does not mean every individual roofprint was surveyed in 2026: the feature source date is preserved in `data/building-audit.json`. Most WPI roofprints in that layer still originate in older imagery. They are independent evidence, not automatic replacements for OSM.

The published Harvard image totals describe its own collection, not a minimum quality threshold. WPI's first local collection contains **500 decoded photo files / 470 unique image hashes**, gathered from **49 public source pages**, plus **324 MassGIS 2025 aerial tiles**. The photo manifest distinguishes failed requests from successful files. These are reference candidates, not 470 photos individually reviewed for architectural accuracy. The landmark reports record which photos were actually viewed.

## Roof reconstruction

Harvard documents roof registration, cross-sections, and comparisons against actual returns. That validation is essential: building-class points also include facades and low returns under overhangs. The first WPI nearest-point median produced visible wall-to-roof artifacts and was rejected during daylight browser review. WPI now derives the local upper roof envelope and keeps raw measurements separate from the small game mesh. Roof geometry remains a simplified reconstruction, not a surveyed architectural model. Unity's finished 2022 massing is photo-derived because the 2021 scan predates completion. Studio's lower two-story volume is separated from Messenger's upper hall.

## Character and camera

Harvard's [player camera](https://github.com/dev1niscool/harvard-simulator/blob/main/src/player.js) shortens its boom against nearby geometry and checks near-plane edges as well as the centre. Its [ground motion](https://github.com/dev1niscool/harvard-simulator/blob/main/src/ground-motion.js) subdivides movement, handles half-metre steps, follows support surfaces, and falls when support disappears. Walking animation follows distance travelled; camera mode and character visibility are coordinated.

WPI already had distance-driven authored walk keys, subdivided movement and continuous pointer-locked mouse-look. This update adds independent acceleration/deceleration, frame-rate-independent turns, a camera collision radius along the full boom, a second collision check after camera smoothing, and a gentle running/cycling FOV transition. This prevents the smoothed camera from easing through walls. It also hides the local avatar when the boom is too short.

WPI still uses footprint collision and a terrain height field. Detailed stair treads, bridges, low lintels and interiors need surveyed collision volumes and support surfaces before implementing Harvard-style step/fall behavior. Adding those mechanics against guessed geometry would make movement less dependable. Detailed character modeling, facade work and tuning remain the next phase after this source audit.

## Time

The HUD follows Worcester's `America/New_York` time zone with daylight-saving changes handled by `Intl.DateTimeFormat`. Solar direction and day/night lighting use the real date and time with the [NOAA solar-position approximation](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). The local QA page can force October noon solely for architectural comparison; the deployed game always follows real time.
