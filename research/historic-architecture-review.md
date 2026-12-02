# Historic landmark evidence and model status

Updated 2026-12-02. Current priority: correct plan, massing, roof shape and current additions. Detail and cosmetic tuning are deferred. The parent owns current MassGIS footprints, classified-point roof meshes, browser screenshots and final integration QA.

## Photos actually viewed

The parent downloaded these public WPI source images, and this agent inspected their bitmaps with `view_image`. They are references only, excluded from the shipped game.

| Landmark | Local bitmap | Source |
| --- | --- | --- |
| Boynton front | `/private/tmp/wpi-ref-boynton-3.jpg` | https://150.wpi.edu/files/2014/10/inlogo-boynton-3-640x480.jpg |
| Boynton rear | `/private/tmp/wpi-ref-boynton-6.jpg` | https://150.wpi.edu/files/2014/10/inlogo-boynton-6-640x480.jpg |
| Washburn facade | `/private/tmp/wpi-ref-washburn-4.jpg` | https://150.wpi.edu/files/2014/10/inlogo-washburn-4-640x480.jpg |
| Washburn entry | `/private/tmp/wpi-ref-washburn-8.jpg` | https://150.wpi.edu/files/2014/10/inlogo-washburn-8-640x480.jpg |
| Atwater Kent entry and glass side | `/private/tmp/wpi-ref-atwater-kent.jpg` | https://150.wpi.edu/files/2014/10/inlogo-atwater-kent-2-640x480.jpg |
| Stratton link under construction, 2024 | `/private/tmp/wpi-ref-stratton.jpg` | https://www.wpi.edu/sites/default/files/2024-06/Stratton_renov_sp24_mjb_03_0.jpg |
| Stratton completed link, 2025 | `/private/tmp/wpi-ref-stratton-2025.jpg` | https://www.wpi.edu/sites/default/files/2025-10/UA_04_Stratton.png |
| Salisbury entry | `/private/tmp/wpi-ref-salisbury.jpg` | https://www.wpi.edu/sites/default/files/2024-01/ETerm.png |
| Salisbury full wings | `/private/tmp/wpi-ref-salisbury-wide.jpg` | https://www.wpi.edu/sites/default/files/styles/1x_500x300/public/2019/09/24/Salisbury%20Labs%201.jpg?itok=XCl_1u0M |
| Olin facade and pediment | `/private/tmp/wpi-ref-olin.jpg` | https://www.wpi.edu/sites/default/files/styles/1x_500x300/public/2019/09/24/Olin%20Hall.jpg?itok=7ANVC55y |

Goddard's Wikimedia bitmap returned 403 and was **not viewed**. Its official image was resolved to https://www.wpi.edu/sites/default/files/styles/1x_500x300/public/2019/09/24/Goddard%20Hall.jpg?itok=KZEU_Utu and sent to the parent downloader. Earlier web-image captions were treated as discovery leads, not direct visual evidence. This is not yet the skill's complete 5–10-photo set for every landmark.

## Evidence-backed corrections

### Boynton Hall — 87658341

The actual front and rear differ. The two lower storeys have rectangular sashes; Gothic windows belong to the roof-level stone gables. Rear dormers are small and pale rather than the front's taller stone gables. The round clock is in the steep slate tower roof face, not a square plaque on a vertical granite wall. The warm granite color remains distinct from the brick campus halls.

The fallback model now separates front/rear dormer forms, uses rectangular body glazing, and places a compact circular clock in the tower roof plane. Main facade glazing intersects the actual footprint edges instead of a bounding-box approximation. When a measured roof surface exists, all fallback dormers, tower masses and clock attachment are skipped so they cannot double the measured silhouette; accurately attaching a clock is deferred.

### Washburn Shops / Stoddard Laboratories — 87658289

The facade bitmap clearly shows two brick storeys under a steep slate mansard with a flat upper deck, plus an adjoining lower flat-roofed part. The earlier stacked box and shallow gable was the wrong silhouette. It is replaced by a real 10-triangle roof frustum over the long main block; the west extension is no longer buried under an invented giant gable. Measured roof surfaces suppress all manual roof and tower masses. The supplied photos do not show the entire tower, so its fallback dimensions remain estimates.

The [official location history](https://www.wpi.edu/about/locations/washburn-shops) confirms brick, the Stoddard north wing and arm-and-hammer weathervane; the [official architectural history](https://150.wpi.edu/explore/index.html) explains its relation to Boynton's tower.

### Salisbury Laboratories — 981021226

The wide official photograph shows flat parapets over both main wings. The prior pitched roofs and invented dormers were unsupported and are removed. The real irregular footprint and measured building data now control its body. The portal and restrained facade bands remain.

The point-cloud edge estimator initially returned an approximately 8m eave and 13m roof rise, inconsistent with the photographed flat multi-storey walls. This was reported to the parent; the parent is replacing a single edge statistic with a measured roof surface and median height for photo-supported flat halls. No baked data was edited by this agent.

### Atwater Kent Laboratories — 87658306

The bitmap shows the large flat-topped brick entry addition, a high arched recess, narrow high glazing and a full-height glazed side wall; an older pitched wing is visible beside it. The old small glass box was buried inside the footprint and in the wrong location. Glazing now follows the modern mass's exposed side at local u≈−20 and v≈−2.5…25.5; the portal is attached to the actual front boundary. Arbitrary projecting entry masses are removed. Separate heights for the older wings and the entry addition must come from roof-part data, not new guessed blocks.

### Stratton Hall — 87658350

The 2024 and completed 2025 bitmaps show a copper and black/glass connector to the lower Project Center, not a patinated green block on a random side of Stratton. Plan alignment places the connection in the northwestern notch between the two buildings, approximately local u=−6.2, v=−18.25. The connector was moved there and uses warm copper. Its low bay steps down toward the Project Center. The old generic gable is removed.

The [official 2024 account](https://www.wpi.edu/news/renderings-reality-stratton-hall-renovation-nearly-complete-facilities-dept-enters-busy-summer) and [Stantec project record](https://www.stantec.com/en/projects/united-states-projects/w/worcester-polytechnic-institute-stratton-hall-renovation) confirm the addition and removed external fire escapes. The link postdates 2021 LiDAR, so its mass remains an explicit as-built photographic addition. Exact link dimensions await the parent's current footprint collection.

### Olin Hall — 87658344

The actual official bitmap shows a Georgian brick facade with a triangular pediment and pitched roofing. The previous interpretation as a flat modern laboratory with tall pale piers and a projecting canopy was wrong. Those invented masses are removed. The fallback is a shallow hipped main roof with a central brick cross-gable; measured roof geometry suppresses it when available. The precise orientation of the pediment/entrance on the long plan remains inferred until more views are collected.

### Goddard Hall — 87658298

No new massing was invented without a viewed bitmap. The [official location record](https://www.wpi.edu/about/locations/goddard-hall) identifies the 1965 building and the 2008 four-floor educational-center renovation. Its real footprint, measured height and measured roof are retained; existing restrained vertical facade panels remain. A full visual review remains pending the official photo download.

## Height and measured-roof contract

- `historicStyles` uses `fallbackHeight` metadata and contains no unconditional `height` overrides.
- Decorators use the supplied positive `landmark.height`; the style fallback is used only if no usable height exists.
- `roofHeight` is consumed only as the dominant pitched-roof rise where supplied. `roofTop` and tower percentiles must not be treated as the main roof rise.
- `measuredRoofSurface:true` disables every manually generated gable, mansard, dormer and tower body in this module. Facade glazing, portals, bands and the post-2021 Stratton connection remain.
- All local coordinate transforms preserve the actual footprint's rotation. No baked map, collision or source-footprint file was changed.

## Validation and collection handoff

`node --check src/landmarks/historic.js` passes. Numerical probes with changed eave heights found no nonfinite geometry or style height overrides. A dedicated seven-building probe verified that `measuredRoofSurface:true` emits **zero manual roof calls and zero custom roof meshes** for every owned landmark. Fallback model geometry is substantially smaller than the former detail-heavy blockout, with Boynton around 3.4k decoration triangles in the numerical probe.

`labs/historic-extra-urls.json` contains exact photo and source-page URLs for the parent's broader downloader, with limits and historical/rendering labels. Current collection coverage remains uneven; no claim is made that every source bitmap was downloaded or reviewed. Player-camera screenshots, wall/roof integration checks, and GPU timings belong to the parent review loop. Boynton's fallback clock remains static; real-time clock attachment should be handled in a later dedicated integration pass.
