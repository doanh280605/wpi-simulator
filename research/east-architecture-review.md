# East and central landmark research

Research date: 2026-12-02. Scope: Fuller, Kaven, Higgins Laboratories, Gordon Library, Unity Hall, Power House, Rubin Campus Center.

## Evidence limits

The first pass used descriptions only. In this correction pass I actually rendered and inspected nine downloaded reference images with `view_image`: Fuller, Gensler Unity street view, Gensler Unity upper-campus connector, Higgins Laboratories entrance, Rubin Campus Center, Power House, Kaven during renovation, Kaven courtyard, and Gordon Library. The files are `/private/tmp/wpi-ref-<name>.jpg`; the exact primary URLs are also recorded in `labs/east-extra-urls.json`. The official location-page photos include archival 2016 images: being linked from a current page does not establish the photo's capture date or prove there have been no later changes. Parent supplies the newer footprint/LiDAR evidence. No reference image or third-party model is imported into the shipped game. Entry coordinates, roof-tower placement, floor ratios and ornamental dimensions remain estimates. Parent must complete screenshot/photo comparisons and frame-time measurements after integration.

## Fuller Laboratories — OSM 87658326

- [WPI official location](https://www.wpi.edu/about/locations/fuller-laboratories) confirms a 1990 computer science/computing facility. Its official page includes an exterior image identified as “WPI Fuller Lab”.
- Viewed official photo: `https://www.wpi.edu/sites/default/files/styles/1x_500x300/public/2016/07/28/Fuller%20Labs-locations-500x300.jpg?itok=xMNRrHXc`. It shows a flat-roof brick main volume with three visible rows of rectangular windows and a projecting glass stair bay whose narrow gabled cap rises above the main parapet.
- Correction: retain the flat main roof; add the small pointed glass stair-tower silhouette instead of pitching the entire footprint. Removed unverified rooftop equipment. Main height consumes runtime `b.height`; cap rise consumes `b.roofHeight` where supplied, with a documented 2.8 m fallback. Exact tower position/proportions remain approximate.

## Kaven Hall — OSM 87658345

- [WPI official location](https://www.wpi.edu/about/locations/kaven-hall) explicitly describes 1954 construction, brick facades, limestone trim, and a C-shaped plan. This is the source for the material treatment.
- [WPI renovation photo/article lead](https://www.wpi.edu/news/announcements/qa-carrick-eggleston-professor-and-department-head-civil-and-environmental): official photo URL `https://www.wpi.edu/sites/default/files/2021/08/12/Kaven%20Hall%201.jpg`.
- Viewed both the renovation photo and the unobstructed official courtyard photo: `https://www.wpi.edu/sites/default/files/styles/1x_500x300/public/2016/07/28/Kaven%20Hall-locations-500x300.jpg?itok=ywQt0l06`. The courtyard photo shows the C-shaped recess, flat/coped roof edge, pale stone pilasters, upper arched windows and a central stone pediment over the entrance.
- Correction: keep the flat main roof and move the entrance surround from the incorrectly assumed outside west facade to the C-plan courtyard wall; add its simple triangular pediment. **Do not rely on search captions claiming nineteenth-century origins**, which conflict with WPI's 1954 date. Portal scale/placement remain approximate; upper arched window detail is deferred.

## Higgins Laboratories — OSM 87658301

- [WPI official location](https://www.wpi.edu/about/locations/higgins-laboratories) confirms three stories, 1942 construction and 1994 expansion.
- [WPI ME Lab Open House](https://www.wpi.edu/news/me-lab-open-house) includes exterior entrance photograph `https://www.wpi.edu/sites/default/files/inline-image/News/Daily-Herd/Higgins_laboratories.jpg`. Search metadata describes a glass/brick entrance and shallow metal canopy.
- Viewed the official entrance close-up: it confirms reflective glass, red brick, pale stone window surrounds and a shallow projecting sign/canopy. Three-story massing remains based on the official description because the close-up does not establish the whole roofline. Glazing height now follows runtime building height. Exact entrance span remains approximate.

## George C. Gordon Library — OSM 87658319

- [WPI official location](https://www.wpi.edu/about/locations/george-c-gordon-library) confirms four floors, 1967 completion, and hillside siting. This corrects the baked type-default 8.4 m height to an estimated four-floor 14.8 m.
- [Artist's daytime reference](https://www.lightpaintings.com/daylight-2), image lead `https://images.squarespace-cdn.com/content/v1/54b99cfae4b060f2e97c737c/1424989258852-AOJHQWIQRGQJDQRE44IJ/WPI-daylight-1.jpg`, describes the concrete entrance and narrow vertical windows. Artwork is not copied.
- Viewed the official location-page photo: `https://www.wpi.edu/sites/default/files/styles/1x_500x300/public/2016/07/28/Gordon%20Library-locations-500x300.jpg?itok=Uh_6E1G5`. It shows a flat brick-coped roof over pale concrete, a broad solid entrance panel, narrow vertical window groups and recessed glazed doors. Retain flat main mass and runtime height. Fine facade pattern, broad panel placement and hillside level transitions remain simplified; no additional detail expansion in this correction pass.

## Unity Hall — OSM 988097287

- [WPI official location](https://www.wpi.edu/about/locations/unity-hall) confirms connection between Boynton Street and upper campus.
- [WPI announcement and photo set](https://www.wpi.edu/news/wpi-s-new-academic-and-student-services-building-be-known-unity-hall) provides official image leads: `https://www.wpi.edu/sites/default/files/2022/01/06/sign1.jpg`, `https://www.wpi.edu/sites/default/files/2022/01/06/sign2.jpg`, `https://www.wpi.edu/sites/default/files/2022/01/06/photo8.jpg`, `https://www.wpi.edu/sites/default/files/2022/01/06/new-building-back_resize.jpg`.
- [Architect Gensler project](https://www.gensler.com/projects/wpi-unity-hall) provides the two photos actually viewed: `https://static2.gensler.com/uploads/image/80254/03_WPIUnityHall_2000px_1674489290.jpg` and `https://static1.gensler.com/uploads/image/80253/02_WPIUnityHall_2000px_1674489232.jpg`.
- Street view shows predominantly warm gray brick, a lower north wing, taller five-floor main block, and a narrow full-height glass stair/entrance spine. The upper-campus view shows a suspended glazed/louvered connector over sloping ground. This contradicts the previous overly broad curtain-wall treatment.
- Correction: `eastStyles['988097287'].parts(b)` partitions the supplied footprint into three nonoverlapping polygons: north wing, main block and upper-campus connector. It returns `{name,points,height,baseOffset}`; main block uses runtime `b.height`, lower wing uses 0.72 of it, and connector occupies the upper 0.38 of it. The two ratios are **photo estimates**, not measured heights. Remove the long all-glass south facade and replace it with the narrow street glass spine and short elevated west connector treatment. Parent must support `baseOffset` when building the parts. No invented outside-footprint building extrusion is introduced.

## Power House — OSM 87658349

- [WPI official location](https://www.wpi.edu/about/locations/power-house) confirms 1895 completion and heat/cooling function. Photo lead: `https://www.wpi.edu/sites/default/files/styles/1x_500x300/public/2016/04/29/power-plant.jpg?itok=5CQF6O9g`.
- [WPI 2012 sustainability report, printed page 15](https://web.wpi.edu/Images/CMS/Sustainability/2012-campus-sustainability-report.pdf) and [2013 report, printed page 12](https://www.wpi.edu/sites/default/files/inline-image/Offices/Sustainability/2013_Sustainability_Report.pdf) identify ground-level photos of the red brick industrial building and tall cylindrical brick smokestack. This is authoritative evidence that the chimney belongs here.
- Viewed official photo: it confirms the low flat-roof brick industrial body, tall vertical windows, round-arched doorway and a chimney behind it. Retain the simple body and chimney. Chimney now accepts `b.chimneyHeight` when supplied; the 34 m fallback remains **estimated** and must not be reported as a measurement. Roof cornice now follows runtime body height. No measured stack diameter or exact ground position was found.

## Rubin Campus Center — OSM 87658310

- [WPI official location](https://www.wpi.edu/about/locations/rubin-campus-center) confirms three floors and 2001 completion.
- [WPI Dean of Students](https://www.wpi.edu/offices/dean-students) provides photo lead `https://www.wpi.edu/sites/default/files/2024-09/Rubin-Campus-Center.jpg`; image-search metadata describes the faceted stone/glass facade with brick wings.
- Viewed the official 2024 image: the octagonal tower is predominantly light stone with tall framed windows and a narrow clerestory below a projecting dark flat cap, flanked by red-brick wings. It is not an all-glass octagon.
- Correction: replace the full-glass octagonal treatment with an eight-sided stone body, narrower tall window panels, clerestory windows and a dark cap. Remove the incorrectly assumed doorway in the center of this bay; the visible entrances flank it. Height follows runtime `b.height`; exact octagon proportions remain estimated from the OSM bay and photo.

## Implementation budget and checks

`src/landmarks/east.js` uses only the parent's primitive batching API. Every decorator consumes finite runtime `b.height` before its style fallback. Decorative roof wedges are skipped when `b.measuredRoofSurface` is true so they do not duplicate the parent's measured roof mesh. Finite-coordinate, positive-dimension and material-count checks pass with altered runtime heights. Decoration estimates are 532–2,136 triangles per landmark with at most three decoration materials. Unity's clipped polygon areas sum to the original footprint area within 0.001 square metres (three parts 366.5, 727.6, 1,028.5 square metres on the original OSM ring); shared boundary edges overlap but interiors do not. `node --check src/landmarks/east.js` passes. No browser/frame-time or final visual-match claim is made here.
