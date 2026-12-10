# December 9: pictured lawn fill and slower movement

The corrected area is the lawn enclosed by RW04/RW07 (library link), T01/RL01 and the PV01 terrace/approach. The screenshot's stone bench, curved approach, tall library-link wall and woven fence locate it here. The December 8 PV03/PV04 seam was a different corner.

The depression came from leaving the historical terrain below this lawn: most of it lies north of PV01's V=-16 edge and outside FG01's V=-15.1..-5.6 cut. A paving-seam adjustment could not raise it. The original terrain source is preserved.

`data/unity/site-object-layout.json::finishedGrade.localFills::FG02-library-corner-lawn` defines its polygon and finished soil level, upper sill minus0.035m (about47mm below the paved terrace). This is a user-directed estimated fill, not a survey. `createUnityFinishedGrade` supplies the raised soil, plant roots and walking support. Production terrain triangles are refined through V=-27 to cover it; actual mesh triangles supply collision. No visual cap or detached invisible support was added.

[Before/after height comparison](lawn-before-after.png) shows the bounded change against the same wall/terrace coordinates. [Original user screenshot](user-hole.png), [focused source diff](focused-source.diff), [validation](validation.json), [movement](movement-transfer.json), [jumping](jumping-fixtures.json), [artifact identity](artifact.json), [bundle identity](build-identity.json).

| Harvard source at pinned81f8db01f4eb1f39ddeecdf0e5ee0c2ffb70c6d1 | Reuse / WPI adaptation | Evidence |
| --- | --- | --- |
| src/walk.js tick, normalized forward/side and immediate displacement; grounded body/step/support sequence | Retained. User rejected3.1/8.4; walk1.65/run4.6/air cap4.6 are deliberately slower WPI tuning. Projection scales are approximately1.002/1.005; speed reduction is playtest tuning, not a unit-conversion claim. | One-second normalized diagonal travel and immediate stopping at15/60/144FPS. |
| src/player.js getCamera distance-driven walking limb phase | Retained. Running transition restored to2.9..4.1 to match the slower sprint. | Actual pinned upstream walking limb-angle comparison, maximum difference below2e-14 radians. |
| src/collision.js triangle sweep/slide and instanced geometry | Existing shared adapter retained; filled terrain is actual geometry. | Visible-soil downward rays and capsule ground support at eight locations; crossing route on actual production mesh; pinned common-fixture parity. |

The height comparison is an analytical grade view, not a matching camera render. Eight actual rendered-soil samples are at the new level; collision feet agree within25mm. The protected undercroft volume remains clear, both held-out R38 lower glass-floor rays pass, the21 terrace-seam samples pass, the woven fence and1.915m table clearance remain. Jump height/airtime, air steering, ceilings, thin walls, stairs, slopes and underpass/deck behavior pass at15/60/144FPS. Only the four listed runtime/data files changed relative to the start-of-turn snapshot; unrelated buildings, road inputs and window schedules were preserved.

The rebuilt playable daylight file replaces the existing local preview at `labs/unity-terrace-r07/WPI-Simulator-Unity-Daylight.html`; refresh that same tab. New browser playtesting was not run. Nothing was pushed or deployed; HOSTING.json remains unchanged by this correction.
