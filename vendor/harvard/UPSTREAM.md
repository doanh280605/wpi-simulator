Selected visual modules from https://github.com/dev1niscool/harvard-simulator
Pinned commit: 81f8db01f4eb1f39ddeecdf0e5ee0c2ffb70c6d1

User requested tree and character visuals, not the upstream application, geography or interface.
Canopy changes: WPI root-height adapter; remove Cambridge-specific below-zero purple tint; rename distant crown group.
Player change: expose existing model pieces to the WPI animation/interaction adapter.
Textures: upstream canopy bark, bough and distance atlases. No Harvard building imagery.
The pinned checkout has no root source license; this notice is attribution, not a license grant.


Revision05 local integration adds unchanged `yard-survey-walls.js` and `facade-clipping.js` from the same pinned commit. Their hashes are checked by `tools/check-jumping.mjs`. `src/building-pipeline/collision.js` retains the pinned SAT/sweep/raycast core with explicit WPI mesh/frame collection; `motion.js` adapts support/step logic and adds WPI jumping. New upstream source has no established root redistribution license. This is a private local implementation/validation; public packaging requires resolution of those reuse terms, separate from technical acceptance. No new Harvard photographic assets were copied.
