# Two sequential Codex goals

Open `/Users/Doanh/Downloads/campus-simulator/references/wpi-campus`. Run session1 before session2. Select the effort in Codex before pasting the corresponding goal. These prompts authorize implementation in those new sessions; this handoff itself changes documentation only.

Recommended effort: **xhigh for session1**, **high for session2**. Use xhigh for a difficult rigging/retargeting failure if needed. This is a task-specific recommendation, not an official guarantee of quality. [OpenAI's prompting guidance](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide) supports high/xhigh for hard tasks; [Goals guidance](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex) emphasizes explicit outcomes, verification and boundaries.

## Session1: paths, mapping, brightness and campus lamps

```text
/goal Make the WPI simulator's paths correctly mapped and consistently visible, and make its real-time world comfortably readable with warm campus lamps. Work in /Users/Doanh/Downloads/campus-simulator/references/wpi-campus. Read AGENTS.md where present, DESIGN.md, research/next-session-plan.md, QA.md and HOSTING.json; inspect current Git state and preserve existing work.

Implement phases1–3 of the handoff. First reproduce the suspected new-JavaScript/old-cached-map failure; fix versioning/schema validation and verify both fresh loads and upgrades with an old cache already populated. Investigate other rendering causes if the evidence requires it. Then modestly brighten indirect/night lighting and calibrate exposure while keeping the real Worcester clock and solar cycle.

Add restrained dark-metal campus lamps beside main walks, entrances and bike areas. Use observed WPI fixture designs/positions where available; document supplemental placements as authored estimates. Warm bulbs must actually illuminate paving and nearby people. Turn them on at dusk and off in daylight. Limit active lights, distance and shadow costs; keep the night atmosphere and measure performance.

Correct ground geometry using OSM relation12130031 plus surrounding route/building features, proper multipolygon/bridge/level handling,2025 MassGIS aerial boundaries, existing LiDAR elevations and current WPI panoramas. Keep source dates and uncertainty. Audit coordinate registration; any coordinate migration must include all authored buildings, paths, trees and cameras. Derive the minimap and walking support from consistent geometry. Use existing data first and acquire only identified gaps.

Completion requires actual Safari/Brave checks of hosted and standalone builds, cold and warmed-cache loads, seven ground approaches, and noon/dusk/pre-dawn screenshots showing readable paving and lamp illumination. Validate alignment with aerial overlays; preserve collision, bikes, mouse look, friend rooms, clean UI and approximately60fps on the test desktop. Report observed frame timing and remaining uncertainty. No character overhaul, framework rewrite, paid services or speculative facade detail in this session.

When checks pass, commit/push to doanh280605/wpi-simulator and deploy the tested artifact to the existing Netlify project recorded in HOSTING.json. Verify the public build and its data version. Write research/session-1-handoff.md with commits, evidence, remaining issues and instructions for session2. Make routine decisions autonomously, keep updates brief and use no emojis. Finish against these criteria instead of chasing unlimited detail.
```

## Session2: human character, camera/movement and building evidence

```text
/goal Replace the WPI simulator's block character with a convincing articulated student, improve its movement/camera, and correct confirmed high-impact building inaccuracies. Work in /Users/Doanh/Downloads/campus-simulator/references/wpi-campus. Read AGENTS.md where present, DESIGN.md, research/next-session-plan.md, research/session-1-handoff.md, QA.md and HOSTING.json. Preserve session1's mapping, visible paths and working night lamps.

Implement phases4–5 of the handoff. Study the current Harvard simulator player/camera/ground-motion code as a technical reference, but build an original human mesh and rig; replacing boxes with spheres is insufficient. Blender is installed. Give the student natural proportions, a continuous smooth body/clothing silhouette, articulated elbows/knees, shaped hands/shoes, hair and a backpack. Retain skin/clothing customization.

Create a compact skinned GLB and named idle/walk/run/turn/wave/bicycle clips using original geometry and authored or verified permissively licensed motion. Use addons matching the existing Three.js version. Blend animation against actual collision-tested movement speed, correct slope/foot contact and bike pose, and prevent skating, floating feet and limb seams. Preserve local/remote avatars and compact multiplayer state. Tune the current chase camera for framing, smooth motion and wall/near-plane collision.

Review current exterior references for all21 landmarks and maintain a matrix of actual viewed images, capture dates, observed discrepancies and uncertain dimensions. Use the2025 aerials,2026 WPI panoramas, university/architect sources and age-qualified LiDAR. Fix confirmed major massing/entrance/glazing/ground-interface errors. Preserve verified geometry and leave unsupported fine detail explicitly documented.

Completion requires front/side/back character renders plus idle/walk/run/turn/wave/bike demonstrations, at least one slope and a wall-adjacent camera test, actual local/remote avatar checks, customization, and21 landmark approach comparisons. Test Safari and Brave at noon and night with the new lamps. Run relevant geometry/input/clock/network checks and compare performance with session1. Keep desktop/free-static/standalone support and the clean existing UI; no engine migration, interiors, mobile controls or endless microdetail.

Once verified, commit/push to doanh280605/wpi-simulator, deploy through the existing HOSTING.json project and verify the public result. Record source provenance, before/after evidence, measurements and honest remaining gaps. Make routine decisions autonomously, keep updates brief and use no emojis. Stop when these acceptance criteria are met.
```
