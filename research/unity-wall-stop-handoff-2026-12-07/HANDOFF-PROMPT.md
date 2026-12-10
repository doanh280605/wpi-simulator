# Unity Hall: short wall stop and open undercroft

**Implementation update:** the user subsequently authorized this correction. It is implemented locally in [implementation-r06/review.html](implementation-r06/review.html), with the cause trace, source comparisons, checks and hashes in [implementation-r06/REVIEW.md](implementation-r06/REVIEW.md). The original prompt below records the scope; it is not an instruction to restore the rejected revision05 extent. The user later authorized Harvard-based vegetation work and publication; the combined revision06 artifact was published December 8, 2026 (Netlify deploy `6b183f74bf1d77d6c43e1254`, source commit `a39526a598a1ecf67c0957e4a9ce163aae8f090b`). See `HOSTING.json` and [the vegetation review](../unity-vegetation-2026-12-07/REVIEW.md). Metric endpoints and source-camera calibration remain estimates requiring review.

Use this as the next session's implementation prompt. The current session changed drawings and documentation only. The published game remains revision05, deploy `6b1767c34972b4da6c91bed9`; its wall extent is rejected, not an accepted baseline to reproduce.

## Suggested reasoning effort

| Work | Suggested effort | Reason |
| --- | --- | --- |
| Identify the obstructing feature; register wall endpoint and protected opening | Extra High | Several candidate wall, closure, grade and collision systems overlap; the photograph and screenshot must be mapped to the same assembly. |
| Implement the bounded shared-data correction | High | Keep visible geometry, cap/rails, fill and collision consistent without disturbing adjacent structures. |
| Focused source comparison and regression checks | High | Prove both retained wall support and an unobstructed source view; walking success alone missed this defect. |
| Packaging/deployment, only when separately requested | Medium | Publish the specific reviewed artifact and record its identity. |

If using one effort for the whole correction, choose **Extra High**. These are task-specific recommendations, not claims that effort settings guarantee correct geometry. They follow the [official guidance on investigation depth](https://learn.chatgpt.com/guides/prompting-gpt-6-2-astra#match-reasoning-effort-to-the-task).

## Pasteable prompt

Work in `/Users/Doanh/Downloads/campus-simulator/references/wpi-campus`.

Implement only the Unity Hall wall-extent correction in **sketch revision06**. Read and follow `AGENTS.md` and this handoff in full. The user rejected the published full-height wall screen because it hides the planted opening and lower glass beneath the bridge. Do not start another campus building, rewrite the character, or deploy automatically.

Read:

1. `research/unity-sketch-review-2026-12-04/review.html`.
2. `new-photo-observations-r06.json`, `reference-manifest.json` and `06-wall-stop-and-open-undercroft.svg` in that directory. This correction sheet controls undercroft wall extent over older overview/flat-elevation interpretations.
3. Original images `references/R37-OFu8fF.png` (rejected live obstruction), `R38-WJyJjo.png` (close real photograph), and `R39-v9rKJJ.png` (wider real photograph), plus R30/R31 for context.
4. `research/campus-sketch-plan-2026-12-04/MASTER-EXECUTION-PLAN.md`, including the pinned Harvard algorithm mapping. Use existing shared registration/geometry/collision adapters and record any necessary adaptation. Do not invent a separate Unity-only pipeline.
5. The previous revision05 implementation receipts and `HOSTING.json` to identify what actually shipped. Earlier passing checks did not establish the new wall termination or source-view visibility.

### Required topology

- The concrete retaining wall is **short and restricted to the uphill side**. It ends at the visible left/uphill-side termination in the real photographs. The marked endpoint is a qualitative photo pick; its metric XYZ is not surveyed.
- Keep the dark bridge soffit overhead, open air above the planted slope, and the building-side curtain wall with **exactly two glazed floors and one main floor division**.
- No stone/concrete wall, broad fill, opaque backing, cap or leftover invisible collider may form a screen across this open span or hide the lower glazed building elevation.
- Keep the necessary earth-retaining portion. Removing every retaining wall is not an acceptable substitute for identifying and trimming the wrong extent.
- The road-side stone retaining wall, uphill concrete wall and building curtain wall are different assemblies. The previous 90-degree road-side rule does not authorize extending the uphill wall across the bridge. Likewise, the local court/building joint must not be interpreted as a full-height foreground closure.
- Preserve the separate source-backed road-side wall where it does not cause this obstruction, the short court, left 4–3–4 window schedule, lower glazing, source grades, furniture and road > paved path > dirt priority. Preserve working jumping/air strafing and unrelated campus work.

### Trace the cause before editing

Read-only inspection found these **candidates**, not a proven cause:

- `data/unity/site-object-layout.json`: `southRetaining.path`, `southRetaining.closure`, `retaining.extensionUV`, `retaining.underBridgeReturn`, `finishedGrade.wallPathUV`.
- `src/unity-site-objects.js`: emitted `SR01-retaining-core`, `SR01-closed-building-joint`, `T01-estimated-downhill-extension`, `T01-source-underbridge-return` and retained controls.
- `src/unity-world.js::addSiteCollision`: rendered-segment colliders plus separate `T01-return`.
- `data/unity/review05-contract.json`: source-backed feature inputs and extent/uncertainty records.

Map R37's visible screen to its actual feature ID, material, world endpoints and source input. Check whether a duplicate wall, inherited closure or finished-grade backing is responsible. Do not arbitrarily shorten `T01` merely because it is named a retaining wall. Match the source-facing camera and cross-check with both R38 and R39. Record fit controls and held-out checks separately; do not convert a guessed endpoint into a measured one. If an exact endpoint cannot be registered, retain the uncertainty and discuss the affected geometry decision rather than introducing another unsupported long wall.

### Implement through one feature definition

Represent the retained wall footprint/end and protected open area in the shared contract. Produce visible wall pieces, top cap/rails, terrain backing and collision from those same bounds. Remove duplicate/obsolete emitted pieces and colliders within the rejected extension. Avoid separate visual-only clipping or hardcoded camera tricks. Keep datum, units and source-to-feature lineage explicit.

The shared pipeline must accept **negative spatial evidence** as well as positive feature counts: this space is open, this wall stops here, this glass must remain visible. The prior 4–3–4/count, floor-count and walking tests could pass while the wrong wall still blocked the view. Repair that missing acceptance rule in reusable validation, then use it for later buildings.

### Focused acceptance, then user review

1. Overlay the retained wall and endpoint on R38/R39 with uncertainty labels. Show a plain plan/section identifying each wall and the protected opening.
2. Check that the required uphill wall remains, while no unsupported wall/fill triangles cross the protected air volume above the source-supported slope.
3. Use source-camera visibility samples through the annotated open area and toward both lower glass floors; reject opaque foreground wall hits. Samples must account for terrain, photographed structural supports and perspective rather than blindly excluding all geometry under the bridge.
4. Confirm shortened geometry and collision agree; check the affected upper/lower approaches and underpass without altering their real topology. Preserve jumping behavior using existing relevant checks.
5. Capture one bounded set of matching views and return them for the user's review. Do not start a long render/fix loop or modify unrelated campus buildings. No Netlify/GitHub publication unless requested for the corrected artifact.

Deliver the exact feature/data change, matched source views, focused checks actually run, artifact/source hashes and remaining unknowns. Record the correction in `AGENTS.md` and the plan/acceptance register. Do not claim Unity or the campus-wide pipeline is finished merely because the local tests pass.

## December10 release follow-up

User-authorized publication now includes the mesh terrace fence, inward ST01 placement, library-side lawn fill FG02 and slower WPI speeds1.65/4.6. Revision06 wall stop/open undercroft and lower glazing are retained. Runtime commit `f17f8f8c17ae5dd5547f484801d0ad84744f9cab`; current release receipt: `../unity-hosted-2026-12-10/deployment-receipt.json`. Refer to HOSTING.json for current publication metadata.
