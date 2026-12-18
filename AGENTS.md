# Campus reconstruction rules

These rules apply to later Codex sessions working in this repository. New explicit user instructions override older project instructions. Keep chat replies short and direct; no emojis.

## Reconstruction skill

For building, terrain, path, or architecture-polish work, use `$wpi-campus-reconstruction` from [the repository skill](.agents/skills/wpi-campus-reconstruction/SKILL.md). Read its `SKILL.md` at the start of the task if the skill is not already loaded. Its Harvard reference tracks the inspected upstream methods and their WPI adoption status. The current user request and target handoff control scope, review and publication.

## Read before work

1. Read `research/unity-wall-stop-handoff-2026-12-07/HANDOFF-PROMPT.md` for the current wall correction. The earlier `research/unity-handoff-2026-12-04/HANDOFF-PROMPT.md` remains background for preserved geometry/jumping requirements.
2. Read `research/unity-sketch-review-2026-12-04/README.md`, `new-photo-observations-r06.json` and the drawings linked from `review.html`. Revision06 is the current wall-stop correction; revision05 is the published but rejected wall-extent baseline. Dimensions and hidden endpoints remain unmeasured.
3. Read `research/campus-sketch-plan-2026-12-04/MASTER-EXECUTION-PLAN.md` for the campus scope, issue register and release gates. Its current sequence finishes Unity before the remaining campus sketch/review/build phases.
4. Read `research/harvard-workflow-transfer.md` and the relevant pinned upstream implementations. Historical handoffs and unpublished models do not override current user corrections.

## Current authorization

The user approved revision05 on December 5, 2026, then authorized revision06's wall-stop correction. The correction is implemented locally; its source comparisons and checks are in `research/unity-wall-stop-handoff-2026-12-07/implementation-r06/review.html`. R37 was traced to `SR01-retaining-core` and the extended PV04 deck/backing, rather than the separate concrete T01. `site-object-layout.json::wallStop` controls the shared wall/cap/guard/court/backing/collision bound. Endpoints remain estimated.

The latest user explicitly requested Harvard-based tree/bush improvements plus GitHub push and deployment of the corrected artifact. This authorizes the current revision06 wall-stop + vegetation playtest release to the existing GitHub repository and Netlify project. Vegetation evidence is `research/unity-vegetation-2026-12-07/REVIEW.md`; preserve the 251 baseline tree records and eight existing local roots/dimensions. No other building work is authorized. Published December 8, 2026 at https://wpisimulator.netlify.app/ (Netlify deploy `6b183f74bf1d77d6c43e1254`). Tested artifact source commit: `a39526a598a1ecf67c0957e4a9ce163aae8f090b`. Check `HOSTING.json` for the exact artifact hash and public verification. The older no-release hold is superseded only for this artifact; later changes require a new release instruction.

## Mandatory reconstruction method

Use the actual Harvard evidence workflow, adapted to WPI datasets, with the user's additional sketch review gate:

**Acquire dated sources → identify/register → measure/fit → cross-check independent evidence → draw/review → implement shared geometry → validate likeness and movement → release when authorized.**

- Reproduce the pinned Harvard implementation's actual logic and algorithms where applicable, not just its stage names. Maintain a traceability table: upstream commit/file/symbol, algorithm and invariants, WPI input adapter, shared implementation, validation evidence, and status (reused, adapted, proposed or missing). Explain and validate necessary departures; do not silently substitute a different algorithm or claim parity from unrelated passing tests.
- Every building must consume the same reusable core for equivalent operations. Building-specific evidence, opening schedules and supported architectural parameters are data/extensions of that contract, not independent reconstruction pipelines. For reviewed buildings, replace guessed procedural opening fallbacks with explicit reviewed schedules or visibly recorded unknowns. Cambridge constants, coordinates and building details are not reusable WPI measurements.
- Preserve original files, source IDs, dates, hashes, capture direction, coordinate system, units and vertical datum. Separate footprints, roofprints and roof surfaces. Old LiDAR cannot establish new construction.
- Assign each wall/return a stable face ID, plan endpoints, outward normal, source image/control points and confidence. Register/rectify perspective before extracting dimensions. Do not rotate, mirror or duplicate a facade to fit an inconvenient photograph.
- Record each feature as measured, photo-observed, user-directed, estimated or unknown. A user-directed diagram is binding design intent, not a surveyed measurement. Discuss genuine source/design conflicts before changing the affected architectural decision. Continue unaffected authorized work.
- Derive opening schedules, levels, roofs, walls, routes and materials from evidence. Use additional official/public sources when useful; Google Earth is a visual cross-check, not a substitute for a measured window schedule. Never fill unknowns with invented architectural detail.
- Make editable plans/elevations/sections with a common scale and datum, face labels, orientation, site joins and an uncertainty list. Preserve revisions and record user decisions. After every completed sketch update, open/refresh `review.html` in the browser and verify the visible revision. Show the actual sketch, not an AI concept image.
- The current user-reviewed sketch decisions control implementation. Do not silently alter them in code. If new evidence changes a decision, revise the sketch/decision log and obtain the required review first. Preserve genuine unknowns instead of inventing precision.
- Compile visible surfaces, apertures, walking supports and collision from the same data contract. Cut wall geometry behind openings; construct reveals, frames and glass at their actual depths. Reuse existing validated adapters instead of creating a separate bespoke pipeline per building.
- Encode negative spatial evidence in the shared contract: wall endpoints, protected open volumes and source-camera visibility. Verify both required wall presence and absence of unsupported opaque geometry/colliders; passing opening-count or walking checks does not prove a photographed view is unobstructed.
- Validate measurement fits with independent check points/observations, then compare output with original photographs through matching cameras. A render resembling an earlier render is not evidence; passing code checks alone does not establish realism.
- Keep source → feature → drawing revision → model input → acceptance evidence traceability. Rendering, movement and performance are separate acceptance requirements.

## Unity rules that must not regress

- Revision05: the MAIN stone retaining run is **perpendicular to the road**, superseding older parallel wording. Close the local court/building joint. Keep the short court; do not pave an apron along the entire building.
- Revision06: the concrete retaining wall is SHORT and confined to the uphill side, ending at the photo-visible left/uphill endpoint. No wall, backing/fill or collider may screen the open planted undercroft or its building-side two-floor glass. The road-side stone wall and local court joint are separate assemblies; a closed joint never authorizes a full-height foreground screen. Keep source-supported hill contact and library-side continuation only within their established bounds.
- Brick return LEFT of bridge: **4 top / 3 offset middle / 4 bottom windows**. Top and bottom axes correspond; middle windows lie between them. Do not force every row onto identical axes or copy the pattern onto unseen faces.
- Building wall below bridge: **two full-glass floors, one main horizontal floor division**, behind an open planted slope. Do not glaze across the open passage or invent a paved corridor through the garden.
- Maintain consistent regular window modules where evidenced; distinguish corner slots, storefronts, curtain walls and roof screens. No buried windows, arbitrary slits, or temporary construction wrap as finished material.
- Three upper picnic table groups in one straight row, one separate return-side group, solid stone bench beside the dirt shortcut, visible glazed-canopy structure, lamps outside the main canopy corridor.
- Surface priority is **road > paved path > dirt shortcut**. Clip lower-priority surfaces at higher-priority boundaries; do not merely hide overlap with arbitrary vertical offsets. Keep real grade-separated bridge surfaces separate. Dirt ends at the asphalt.

## Verification and delivery

- Preserve unrelated dirty work, dated evidence and frozen artifacts. Inspect current Git state; do not reset, overwrite or deploy an old build as the new model.
- Use bounded checks appropriate to changed geometry and movement. Show matched photo comparisons and affected route traces once geometry work is authorized; avoid repeated full rebuild loops without a specific unresolved issue.
- Jumping/air strafing is a requested WPI feature, not a verified Harvard feature. Follow the handoff's movement acceptance criteria; never fake it by animating only the avatar while its collision remains grounded.
- The user requests deployment of completed simulator fixes to the existing Netlify site at https://wpisimulator.netlify.app/ so they can review the live build. Publish the bounded, tested release, confirm its public identity, and send the direct review link. Follow any newer hold or narrower user instruction. This standing preference supersedes older per-release approval notes below.
- Update the handoff and decision record when a reviewed architectural rule changes, so future sessions inherit the correction.

## December 8 terrace and movement feedback

Latest user directed SR01 to match RL01 mesh fencing, close the façade-side PV03/PV04 corner seam, shift ST01 inward and adopt Harvard movement. Local implementation and validation: `research/unity-terrace-movement-2026-12-08/REVIEW.md`. Preserve the low terrace curb/mesh guard, shared paving/support polygons and approximately1.9m ST01 end-fence clearance. Harvard immediate ground input, walk3.1/run8.4 and distance-driven gait replace the previous ground damping/stride override. Jumping and air steering remain WPI extensions. This follow-up is not published; prior release metadata remains authoritative.

## December 9 lawn depression and speed correction

The December 8 PV03/PV04 seam was the wrong corner for the user's hole complaint. Their new screenshot identifies the sunken lawn between RW04/RW07 (library link), T01/RL01 and the PV01 approach. `finishedGrade.localFills::FG02-library-corner-lawn` now raises that bounded lawn through the same finished-grade callback used by visible terrain, plant bases and triangle collision. Its boundary/level are user-directed estimates, not surveyed. Preserve this fill without extending it into the revision06 protected undercroft. Evidence: `research/unity-upper-lawn-speed-2026-12-09/REVIEW.md`.

The user rejected the faster numerical Harvard speeds. Ground input/sweep and distance gait remain Harvard-based, with WPI playtest speeds walk1.65/run4.6/air4.6 and matching run-animation thresholds. This supersedes the December 8 speed values; do not restore3.1/8.4 claiming that numerical parity establishes the desired feel. Current preview replaces the existing `labs/unity-terrace-r07/WPI-Simulator-Unity-Daylight.html`. No new publication occurred.

## December 10 publication

The user explicitly requested GitHub push and deployment of the December9 correction. Runtime commit `f17f8f8c17ae5dd5547f484801d0ad84744f9cab` was pushed to main and the exact tested bundle `f6babc997182e721f0826c60ba78bf02d1b2037995eaef6ed7b400333745dc1d` published to https://wpisimulator.netlify.app/. Both root and daylight pages match the tested bytes. Receipt: `research/unity-hosted-2026-12-10/deployment-receipt.json`. This supersedes the preceding local-only status; no other building or route changes were included.

## December10 extra terrace bench

User explicitly requested one additional matching group on the pictured PV04 terrace, plus GitHub push and live deployment without opening a separate preview for confirmation. ST02 at estimatedUV[-43.5,13.2] uses the same furniture/support/collision definition as ST01. Preserve the north three-table row and previous lawn/movement fixes. Evidence: `research/unity-extra-bench-2026-12-10/change.json`.

ST02 publication completed at the same live URL; runtime commit `eb8efc869f946e9d60acea6912ee8779cd8c7e69`. Receipt: `research/unity-hosted-2026-12-10-extra-bench/deployment-receipt.json`. Build and live release identity confirmed; user will review visually.

## December11 Gordon review ownership

The current target is **George C. Gordon Library87658319**, not Unity. The user approved the provisional plan, directed repeated fins/windows behind the tree occlusion as estimates, and explicitly requested a local build now. The south continuation is implemented; Unity remains unchanged campus context.

The latest user explicitly takes responsibility for visual review to avoid token waste. For Gordon, **do not automatically open, refresh, inspect or poll Brave, capture screenshots, benchmark, or run browser QA unless the user asks again**. Deliver the local preview link and let the user check it. This supersedes the earlier automatic-browser verification rule for this target. An unperformed agent browser check is not a blocker or a visual pass. Do not request the same sketch approval again or repeat already-passing checks without a new defect/change. No deployment.

## December11 Gordon publication request

The latest user now requests GitHub push and publication to the existing website so they can review the simulation there. This supersedes the preceding no-deployment hold for the concrete Gordon update only. Preserve the current Unity ST02/lawn/movement release. Publish Gordon's local model and direct library start to the existing repository and Netlify project. The user still owns visual review; no automatic browser playtest/capture/benchmark. Browser use for the requested Netlify publication and nonvisual release-identity confirmation is allowed.

## December11 Gordon publication completed

Gordon south continuation is pushed to GitHub main at `e0404e7c11c26ba070ce8bdf8a6e22513c4e936f` and published to https://wpisimulator.netlify.app/gordon.html (Netlify `6b1cf3a3764dbc8ef7469705`). Root also starts at Gordon; unity-daylight.html preserves the Unity start. Receipt: `research/gordon-hosted-2026-12-11/deployment-receipt.json`. Exact public release metadata matches the packaged commit/bundle identity. This supersedes earlier local-only/no-deployment wording for this bounded release. The user owns simulation visual review; do not request the same sketch approval or run automatic visual checks. Hidden repeated facade details remain user-directed estimates.


## December 14 Gordon feedback release

The bounded feedback corrections are live at [Gordon](https://wpisimulator.netlify.app/gordon.html), with [daylight](https://wpisimulator.netlify.app/gordon-daylight.html), [night](https://wpisimulator.netlify.app/gordon-night.html) and [Unity daylight](https://wpisimulator.netlify.app/unity-daylight.html) review pages. The normal Gordon page follows the Worcester clock. Runtime commit `f6b58f10478c6f8988d236379ac2bdafbcf054f1` is on main. Public production release metadata matches the packaged bundle. Details and focused results are in `research/gordon-feedback-2026-12-14/REVIEW.md` and `research/gordon-hosted-2026-12-14/deployment-receipt.json`. The user owns visual acceptance of the filled lawn, controls, entrance joins, artwork, and hillside landscaping.
