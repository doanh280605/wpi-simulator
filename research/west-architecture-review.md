# West-campus building evidence

Updated 2026-12-02 after actual image inspection. This replaces the first caption-based draft. No photos or third-party model files are imported into the game.

## Images actually viewed

The parent downloaded these public images; this agent viewed their pixels with `view_image`.

| Building | Source | Local reference |
| --- | --- | --- |
| Innovation Studio/Messenger | [Gensler project](https://www.gensler.com/projects/wpi-innovation-studio), exterior photos 01 and 02 | `/private/tmp/wpi-studio-01.jpg`, `/private/tmp/wpi-studio-02.jpg` |
| Sports & Recreation Center | [WPI Sports & Recreation](https://www.wpi.edu/student-experience/sports-recreation), official hero photo | `/private/tmp/wpi-rec.jpg` |
| Harrington Auditorium | [WPI Athletics facility](https://athletics.wpi.edu/facilities/harrington-auditorium/3), exterior dated 2024 | `/private/tmp/wpi-ref-harrington.jpg` |
| Bartlett Center | [WPI location page](https://www.wpi.edu/about/locations/bartlett-center), west/Quad-facing entrance | `/private/tmp/wpi-ref-bartlett.jpg` |
| Alden Memorial | [WPI location page](https://www.wpi.edu/about/locations/alden-memorial), Institute Road front | `/private/tmp/wpi-ref-alden.jpg` |
| Higgins House | [WPI location page](https://www.wpi.edu/about/locations/higgins-house), driveway front | `/private/tmp/wpi-ref-higgins-house.jpg` |
| Alumni Stadium | [WPI Athletics stadium page](https://athletics.wpi.edu/sports/2023/6/8/facilities-AlumniStadium-index.aspx), 2022 aerial | `/private/tmp/wpi-ref-stadium.jpg` |

Exact image URLs are retained in `labs/west-extra-urls.json`. Except the labelled 2024 Harrington and 2022 stadium images, photography dates have not been independently established. These are evidence for architecture, not proof of every 2026 exterior change.

## Corrections made to the initial implementation

- **Bartlett:** The actual west facade has two gable-fronted brick wings flanking a recessed central entrance. Replaced the incorrect single long north-south roof. Removed the invented continuous glazed west wall. Final roof geometry is supplied by the parent's measured roof surface; the manual twin-gable roofs are fallback only.
- **Harrington:** The 2024 photograph shows a shallow gable, tall central glazing and two brick ventilation towers with louver panels. Replaced the incorrect flat-roof treatment and disabled generic office windows. Tower positions follow the south footprint's two narrow projections. Both roof and tower profiles use the inherited measured eave/ridge range.
- **Alden:** The real entrance has a broad lower front gable and one stone portal containing double doors. Removed the invented tall entrance block and triple arches. Measured surfaces supply final roof massing; the manual front/main roofs and west side tower are fallback only.
- **Higgins House:** The photo confirms intersecting Tudor roof wings and a crenellated stone entry tower. Replaced two oversized roof blocks with four roof sections following the actual rotated outline. Moved the tower to the projecting north turret in the footprint. Removed unverified invented chimneys and an incorrectly placed entrance arch. Retained only the broad timber band seen on the west wing.
- **Innovation Studio/Messenger:** Gensler's two views establish a fully glazed exposed low pavilion and a three-story brick upper residence volume above the Studio. Extended the low pavilion's glazing to its actual east/south corners. No extra upper tower is added. Parent's shared geometry must render Messenger with a positive `minHeight` and avoid measuring the Studio's height from the overlapping upper residence roof.
- **Sports & Recreation Center:** The viewed Quad-facing photo confirms separated glazed end pavilions, a brick/window middle band and independent projecting roof edges. Updated the east facade placement accordingly. The longer diagonal field-facing glazing remains supported by official university renderings rather than the viewed east photograph. Its full interior/roof subvolume partition is deferred to measured data.
- **Stadium:** WPI's 2022 aerial shows green end zones inside a red running track. Removed the incorrect red end-zone plates. Preserved real field orientation and standard football markings. Spectator seating and press-box dimensions remain approximate; they are not a surveyed reconstruction.

## Measurement integration

`metrics()` consumes `landmark.height` as measured eave/base-extrusion height and `landmark.roofHeight` as the additional ridge range, including an explicit zero. Style heights are fallback inputs only. The parent must preserve measured heights in the shared building renderer, and copy `roofHeight`, `heightSource`, `parts`, and `measuredRoofSurface` from the building to its landmark.

Manual roofs and inferred rooftop tower massing are skipped when `measuredRoofSurface` is present. No manual footprint-part overrides are exported for the west landmarks: the parent's measured surfaces preserve the multiple roof heights. This prevents roof additions from doubling or flattening a measured roof surface.

The initial LiDAR aggregate for the Studio reported a 20.42m eave because Messenger overlaps its footprint. Parent was notified and is excluding the upper footprint from low-pavilion sampling, retaining the low-volume 10m cap and Messenger's raised base. Similar whole-building distributions can combine auditorium ridges, roof edges and ventilation towers; they should not be treated as one flat slab.

## Validation and limits

- `node --check src/landmarks/west.js` passed.
- Mock geometry generation passed finite-coordinate checks with the current measured heights and with a synthetic measured-roof fixture.
- No west style exports a manual `parts` override; measured roof surfaces remain authoritative.
- Verified no manual `roof()` calls are produced when a measured roof surface is supplied.
- No rendered ground-level before/after comparison or GPU measurement was performed by this agent. Parent owns those checks. Exact facade bays, individual roof planes and current subvolume heights remain data/review work; no broader visual tuning was added.
