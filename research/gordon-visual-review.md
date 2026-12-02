# Gordon Library: photo-based rebuild

Status: source and geometry checks complete; parent owns the in-browser matched-view review. This file does not claim final visual acceptance.

## Pixels actually inspected

1. User-provided front photograph, `codex-clipboard-NmcBk1.png`, and matching WPI location photo `/private/tmp/wpi-ref-gordon.jpg`. These are the same composition, not independent viewpoints. They show the broad pale blank precast field, deeply recessed glass entrance, tall side fins, thin brick parapet, planters and plaza.
2. [WPI archival construction photograph](https://web.wpi.edu/academics/library/history/gordon40/Image8_1.html), locally `/private/tmp/gordon-gallery-8.jpg`: viewed. Confirms hillside, lower levels, precast ribs and retaining walls. Construction-stage finishes are not current evidence.
3. [WPI 1967 dedication photograph](https://web.wpi.edu/academics/library/history/gordon40/Image9_1.html), `gordon-gallery-9.jpg`: viewed and excluded from geometry evidence because it shows people at the ceremony.
4. [WPI archival south facade](https://web.wpi.edu/academics/library/history/gordon40/Image10_1.html), `gordon-gallery-10.jpg`: viewed. Shows lower-street elevation, glazing behind long precast fins, opaque corners and a relatively plain base below the fin bank.
5. [WPI archival north facade](https://web.wpi.edu/academics/library/history/gordon40/Image11_1.html), `gordon-gallery-11.jpg`: viewed. Confirms blank frieze above shaded loggia, panel seams and tall side slots. Historic geographic labels are preserved; model placement additionally uses OSM and terrain.
6. [WPI archival entrance](https://web.wpi.edu/academics/library/history/gordon40/Image12_1.html), `gordon-gallery-12.jpg`: viewed. Shows setback upper clerestory above the main brick parapet and low brick planters. Current photo wins where finishes differ.
7. [WPI second-floor entrance plan](https://www.wpi.edu/sites/default/files/2022/08/18/Map_2_web.png), `/private/tmp/gordon-floorplan.png`: viewed. Confirms bowed long faces and central entry. The [current floor-plan page](https://www.wpi.edu/library/use-library-spaces/floor-plans) identifies the second floor as the entrance level.
8. Actual classified-return roof-height plot `/private/tmp/gordon-roofheights.png`: generated and viewed from the downloaded WPI data. This is measured evidence, not a photograph. It shows raised setback plateaus above the broad approximately 17.5 m roof.

## Main corrections

- **Grade and massing:** the former median pad put the entrance about 8.5 m below the Quad. DEM at local `(110,-20)` is 169 m NAVD88, against 160.48 m footprint reference. The new loggia/forecourt sit at `building.ground + 8.52 m`; the lower street retains lower floors. The body follows the actual bowed footprint. Roof plateaus become clean stepped volumes rather than a jagged triangle envelope.
- **Facade identity:** front blank pale precast field with panel seams, flanked by tall fin/slot banks, replaces the universal window grid. Lobby glass sits 2.48 m behind the soffit, with separate door frames/pulls, visible slabs and interior core.
- **Material and depth:** pale rough masonry, reflective glass, narrow frames, thin brick parapet and low planters use three shared physical material batches. No opaque full-body wall hides all the glass. Reference photographs are not pasted onto the model.

## Measurements and uncertainty

OSM outline, 2021 roof distributions and DEM provide dimensional references. Main roof is approximately 17.46 m above the building reference. Raised roof-volume positions/heights follow actual return plateaus, simplified into clean geometry. Clerestory spacing/current finishing, fin spacing, panel sizes, recess depth, door spacing, planters and forecourt dimensions remain inferred proportions. The 2026 interior renovation is outside this exterior-only model. Letter carving and Knapp's light installation are not invented as guessed decoration.

## Checks

`buildGordonLibrary` emits approximately 10,500 triangles through exactly three shared physical materials in the local geometry check. All positions are finite and syntax passes. `gordonReview.views` supplies matched front, whole front, downhill and street views with heights relative to building ground. Parent must compare these from ground level, inspect shadows/materials and measure frames before publishing.


## First rendered comparison and follow-up

Actually opened `labs/review-captures/12-george-c-gordon-library-0-day.png`. The blank frieze/recessed entrance reads correctly, but a large randomized front tree covered the main entry, the pane colors were green, and framing cropped the flanking fin banks. Shared camera/blue-glass fixes belong to parent. This model now supplies exactly two small maroon landscape trees at the observed brick planters (4.5m height/1.4m crown radius are estimates from current photo), so a random tree need not cover the entrance. The precast joints were lightened and changed to four rows, matching the faint panel grid in the source more closely. The first frame is not a final visual acceptance; the corrected matched-angle capture remains required.


## Corrected render inspection

The fresh second Gordon12 daylight PNG was opened. Its upper-frame black window backs came from the camera standing inside neighboring Washburn, not from the library facade. Both front review positions are now moved into footprint-clear Quad sightlines: northwest `(95,-50)` and southwest `(98,-12)`. The two maroon planter trees are present; additional randomized trees still obstructed the entrance in that frame. Parent controls foliage for the final inspection and the production survey-tree filtering. Final matched-angle acceptance remains pending the recapture.
