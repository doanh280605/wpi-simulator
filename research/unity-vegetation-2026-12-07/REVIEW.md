# Unity revision06: vegetation adaptation

The Unity planting now uses the pinned Harvard canopy renderer’s curved alpha-tested sprays, woody tubes, deterministic forms and instancing. Existing 251 campus tree records and eight local roots/dimensions are unchanged. The prior forced red local palette is replaced with sparse dormant brown crowns and subdued evergreen/golden records. The undercroft includes source-qualified evergreen masses, bare woody shrubs and patchy dormant sedges.

Sources: R38 (independent close photograph) and R39 (crop/resampling of R31, not an independent exposure). Camera registration is inherited from revision06; it is estimated, not a surveyed camera solution. R38 and R39 show different seasonal cues. This is a fixed source-based autumn/dormant approximation, not species identification or a current-season simulation. Bush roots, dimensions, exact twig arrangements and hidden planting remain estimates. Original tree geometry envelopes are preserved; foreground trunks outside the original inventory were not invented.

| Harvard source at 81f8db01f4eb1f39ddeecdf0e5ee0c2ffb70c6d1 | Algorithm/invariant | WPI adaptation | Evidence |
|---|---|---|---|
| src/canopy.js::tube, crownSpray, leafTuft | Seeded branch tubes and curled atlas sprays, fixed world-space leaves | Shared makeShrubForm and local canopy; same atlas; new multi-stem shrub habits | Finite vertices, indices, UVs across six shrub variants |
| canopyMaterials | Alpha test 0.36, backlighting and independent woody thickness | Same materials for tree and shrub instances | Runtime renders without WebGL errors |
| makeTreeForm | Fit full crown envelope before instancing | Prune complete sprays after fitting; wood remains byte-identical | 2,544 full vs 400 sparse leaf triangles; unchanged wood |
| addCanopy::update | Deterministic instancing and LOD hysteresis; roots remain fixed | Sparse trees retain actual branch geometry to 165 m rather than an opaque full-crown distant card | Near/far round trip preserves roots and trunk radius |
| WPI planting adapter | Ground on existing shared grades; preserve routes | Photo-qualified mass records, existing paving exclusion and source tree positions | 251 baseline trees + eight local roots unchanged; lower glass ray checks pass |

Focused changes are in [focused.patch](focused.patch). The wall definition, backing, collision, windows, roads, other buildings and actor/motion code are unchanged by this vegetation step. The preceding revision06 wall correction remains intact.

Validation: [geometry/preservation](validation.json), [actual packaged browser render/jump](browser-validation.json). Final bundle SHA-256: `1d110898be56292e860cff9452cde9ed6a70a0fa21adaffcdb2cc39a30eea939`. Actual body jump: 0.76736 m, airborne and landed. R38: 283 draw calls / 1,330,659 triangles. R39: 371 calls / 1,355,944 triangles at 1200 px, pixel ratio 1. Render-loop timings are diagnostic only, not general device performance claims. Safari’s final refreshed QA stalled before readiness; Brave completed the exact bundle with no captured errors and WebGL error zero.

## Matched source views

[Close R38 comparison](R38-comparison.png) · [Wider R39 comparison](R39-comparison.png). Columns: supplied source, revision06 wall correction before vegetation, current vegetation. Different source seasons and residual camera/lighting/material differences remain visible; these are review comparisons, not a claim of photoreal equivalence.

Published at https://wpisimulator.netlify.app/ on December 8, 2026; Netlify deploy `6b183f74bf1d77d6c43e1254`. The tested source was pushed as [`a39526a`](https://github.com/doanh280605/wpi-simulator/commit/a39526a598a1ecf67c0957e4a9ce163aae8f090b). Both public pages were byte-verified after removing exactly Netlify’s observed non-rendered hosting comment. `HOSTING.json` and the dated deployment receipt retain the exact hashes. Historical revision05 and wall-only revision06 evidence remain frozen.
