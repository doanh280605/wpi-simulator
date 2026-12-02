# Unity Hall visual reconstruction

This builder reconstructs the finished building from actual photographs, independently of the construction-stage 2021 LiDAR mesh. It replaces the generic body, painted windows and old overlapping glass decoration for OSM `988097287`.

## Images actually viewed

1. User attachment `codex-clipboard-juImdT.png`: oblique street view; gray masonry, irregular narrow vertical windows, central glass seam and inclined upper glazing band.
2. Gensler `03_WPIUnityHall_2000px_1674489290.jpg` (`research/photos/32313818985e2faa.jpg`, also `/private/tmp/wpi-ref-unity.jpg`): full-height street glass spine, lower left mass, taller right block, continuous glazed ground storey, recessed blue panes and thin gray frames. This controls the main elevation.
3. Gensler `02_WPIUnityHall_2000px_1674489232.jpg` (`979493de9aecf380.jpg`): suspended two-level bridge, dense horizontal louvers and gold-toned soffit; open grade beneath.
4. Gensler `01_WPIUnityHall_2000px_1674489176.jpg` (`76eca2c063e21df4.jpg`): upper-campus glass pavilion, thin overhanging slatted canopy and slender gray posts.
5. WPI `new academic building.jpg` (`53e8e1f82052d164.jpg`): upper-campus exterior glass, canopy projection and the retaining-wall relationship.
6. MassGIS spring-2025 ortho crop (`/private/tmp/unity-aerial-crop.jpg`, generated from the acquired tiles): exact current plan; lower north roof, deeper south body, clipped southeast steps, and narrow western connector.
7. Gensler `04_WPIUnityHall_2000px_1674489334.jpg` (`d556e2c33057c462.jpg`): interior reference only; full-height room glazing and light floor/column construction behind it.
8. Gensler `05_WPIUnityHall_2000px_1674489383.jpg` (`a83ba17b975d3c5f.jpg`): interior reference only; floor slabs, structure and window-frame proportions.
9. Gensler `06_WPIUnityHall_2000px_1674489429.jpg` (`1cebdd454a720ef6.jpg`): interior reference only; pale concrete/white column surfaces visible through glazed ground rooms.
10. Gensler `07_WPIUnityHall_2000px_1674489475.jpg` (`e4841eaafd9836cc.jpg`): interior reference only; no furniture imported or modeled from this view.
11. Gensler `08_WPIUnityHall_2000px_1674575248.jpg` (`595404043024d2ee.jpg`): interior reference only; confirms the hillside beside lower rooms, no detailed interior reproduction.

All Gensler originals and source-page context are recorded in `photo-manifest.json`; their rights remain with their publishers. The images are reference-only. No facade photograph or Harvard model is used as a game asset.

## Geometry and material changes

- The full-height base extrusion is removed. Actual window holes, 16 cm recessed panes, inner dark room backing, four-sided frames and sill returns replace painted green rectangles.
- A lower south volume and taller north volume follow the current OSM plan. The full-height narrow street glass spine is physically hollow, with interior floor slabs visible through reflective glazing.
- Masonry uses gray brick/block material at metre-scale UVs, small relief patches and expansion seams. It is not colored brown by the ordinary-building shader.
- A long sloping rooftop monitor replaces the generic flat roof. Street-side steps remain in the actual footprint.
- The west connector has two glazed levels, real horizontal louvers, an exposed soffit and a slatted canopy, with open space below.
- Three shared PBR material batches are used through `realism-kit.js`; all colors are vertex attributes.

## Measurements versus estimates

Plan coordinates come from the current OSM footprint and were checked against the 2025 aerial. Building rotation is approximately 8.3 degrees clockwise from east. Street base follows the ground reference in the data. Main roof levels (14.7 m south wing, 20.8 m north body, 21.0 m monitor) and bridge floor (12.7 m) are photo-supported estimates, not newly surveyed heights. Individual room dimensions, window repeat positions, relief-brick patterns and visible interior slabs are simplified. The construction-stage LiDAR does not validate the finished roof.

The parent performs browser comparisons from the exported street, southeast and upper-campus cameras, checks lighting at more than one time, and measures integrated performance. No FPS claim is made by source geometry checks alone.

## Integrated capture review

Actually viewed both versions of `labs/review-captures/13-unity-hall-0-day.png`. The initial camera was underneath the canopy looking almost straight up. The replacement street camera is at a plausible ground-level approach, but large foreground foliage hides most of the facade and a thin vertical campus-object surface crosses the frame. This does not establish whether the full street elevation matches the photo. The parent is preparing a foliage-hidden architectural QA capture and the exported southeast view; production foliage stays present. No massing was changed to compensate for camera obstructions.

The visible upper panes were initially too clear, so the upper curtain-wall cells and punched panes now use the parent's higher-reflection glass flag; lower entrances retain clearer glazing. Unity's own geometry has finite vertices, 19,717 triangles and three shared material objects. Integrated visual acceptance, movement checks and measured frame time remain the parent's responsibility.

The foliage-hidden replacement was subsequently viewed. It exposed a real orientation error: the original model placed the high volume on the south/left and the low volume north/right. Looking west from Boynton Street, the reference clearly has low south/left and high north/right. The slab levels, street walls, long elevations and roof slope have now been corrected accordingly. The high north body is approximately 20.8 m and low south wing14.7 m; these are photo estimates. An internal dark circulation core, set3.6 m behind the street panes, stops unrelated campus buildings showing through the otherwise hollow glass spine. The final corrected foliage-hidden street capture was actually viewed: low south/left and high north/right now match the reference orientation, and the internal core improves the spine's opacity. A narrow red vertical scene object still crosses open sky outside the building; it is not caused by seeing through Unity's glass. Exact rear openings, gray-material appearance under the shared lighting and fine detail remain simplified.
