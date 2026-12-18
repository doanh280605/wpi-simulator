---
name: wpi-campus-reconstruction
description: Reconstruct and polish buildings, roofs, facades, entrances, paths, terrain joins, and exterior lighting in the WPI campus simulator. Use for Harvard workflow transfer, source registration, architectural modeling, or building collision bugs in wpi-campus.
---

# WPI campus reconstruction

Start with the repo's `AGENTS.md` and the latest handoff for the affected building or path. Follow the user's current scope, review ownership, and release instructions. For rebuilding or polishing an elevation, read [Harvard-to-WPI adaptation](references/harvard-adaptation.md). For a narrow bug, use the relevant row and the current WPI geometry.

1. **Identify the feature in the evidence and runtime.** Match the user's view by landmarks and confirm which emitted mesh, material, or collider causes the issue. Consult `research/buildings/building-<id>/`, the source ledger, and the latest dated decisions. Preserve evidence dates, units, coordinate frames, vertical datum and file identity. Mark each dimension measured, photo-observed, user-directed, estimated or unknown.
2. **Fit to WPI evidence.** Use OSM for topology, Worcester GIS and orthophotos for visible plan edges, LiDAR for qualified roof and terrain observations, and registered exterior photographs or plans for apertures, recesses and materials. Separate footprints, roofprints, and roof surfaces. Keep independent calibration checks and preserve uncertainty where features are occluded or the survey predates construction. Fit a single photo-backed elevation before generalizing.
3. **Use the shared compiler and movement geometry.** Put stationing, aperture schedule, wall thickness and material assignments in building data. Reuse `src/building-pipeline/` for apertures, site bounds and collision. Cut actual openings, join returns to adjoining faces and ground, and index the emitted support and collision triangles. Track replaced faces so old triangles leave both rendering and collision. Preserve intentional open volumes and keep closed entrances physically closed.
4. **Polish geometry first, then materials and light.** Use measured material scale, consistent near/distant glazing, and localized light and shade. Treat Harvard algorithms as references with WPI data and dimensions. Use original implementations and WPI assets for new work when upstream reuse terms are unresolved.
5. **Verify what changed.** Compare the affected geometry against independent photo picks or surveyed points. Exercise walking or obstruction in both directions where applicable. Use matched camera poses and separate day/night tests for appearance when visual work is authorized. Record the upstream commit and symbol, WPI input and implementation, focused evidence, and status for each adopted method. User-owned visual acceptance and deployment follow `AGENTS.md` and the current request.

Repo references:

- `research/harvard-workflow-transfer.md` and `research/harvard-transfer-evidence/` for the older pinned workflow and WPI survey inventory.
- `research/gordon-feedback-2026-12-17/HARVARD-AND-WPI.md` for the newer Harvard comparison and the Gordon entrance pilot.
- `research/campus-sketch-plan-2026-12-04/MASTER-EXECUTION-PLAN.md` for shared review gates and per-building work.
