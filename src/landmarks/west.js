// Photo-checked massing over real footprints. Dimensions are metres.
// Measured eaves/ridges always win over the fallback values in this module.
// Source notes and unresolved dimensions: labs/west-research.md.
export const westStyles = {
  '152166125': { wall: '#a18b70', roof: '#45494a', trim: '#d0bd9b', height: 8.4, roofKind: 'flat', floorHeight: 3.7, windowWidth: 1.1 },
  '87658314': { wall: '#925546', roof: '#42494a', trim: '#d9c8ab', height: 8.4, roofKind: 'flat', floorHeight: 3.8, windowWidth: 1.6 },
  '87658299': { wall: '#985646', roof: '#585851', trim: '#d0c5ad', height: 10, roofKind: 'flat', floorHeight: 4.5, windowWidth: 2.6, noWindows: true },
  '152166085': { wall: '#934c3e', roof: '#575d58', trim: '#c8c2af', height: 16, roofKind: 'flat', floorHeight: 4.5, windowWidth: 2.4 },
  '87658294': { wall: '#905543', roof: '#565a56', trim: '#c2b79e', height: 12.5, roofKind: 'flat', floorHeight: 5, windowWidth: 1.5, noWindows: true },
  '87658333': { wall: '#874536', roof: '#444b4a', trim: '#d1c2a5', height: 12, roofKind: 'flat', floorHeight: 4.4, windowWidth: 1.3 },
};

function metrics(b, fallbackHeight, fallbackRoof = 0) {
  const h = Number.isFinite(b.height) && b.height > 0 ? b.height : fallbackHeight;
  const r = Number.isFinite(b.roofHeight) ? Math.max(0, b.roofHeight) : fallbackRoof;
  return { h, r, top: h + r, measuredRoof: Boolean(b.measuredRoofSurface) };
}

// A local coordinate frame keeps roofs, bays and facade strips aligned with campus.
function frame(ctx, b, angle = -0.154) {
  const c = Math.cos(angle), s = Math.sin(angle), g = b.ground || 0;
  const p = (x, z) => [b.x + x * c + z * s, b.z - x * s + z * c];
  return {
    box(x, y, z, w, h, d, material, turn = 0) {
      const [px, pz] = p(x, z);
      ctx.box(px, g + y, pz, w, h, d, material, angle + turn);
    },
    roof(x, y, z, w, d, h, material, turn = 0) {
      const [px, pz] = p(x, z);
      ctx.roof(px, g + y, pz, w, d, h, material, angle + turn);
    },
    arch(x, y, z, w, h, d, material, turn = 0) {
      const [px, pz] = p(x, z);
      ctx.arch(px, g + y, pz, w, h, d, material, angle + turn);
    },
    cylinder(x, y, z, rt, rb, h, material, segments = 8) {
      const [px, pz] = p(x, z);
      ctx.cylinder(px, g + y, pz, rt, rb, h, material, segments);
    },
  };
}

function higginsHouse(ctx, b) {
  const f = frame(ctx, b, -0.542);
  const { h, r, top, measuredRoof } = metrics(b, 8.4, 4.5);
  if (!measuredRoof && r > .05) {
    // Four actual footprint wings replace the earlier two oversized roof blocks.
    f.roof(-.5, h, -6.8, 21.7, 8.3, r, 'slate');
    f.roof(2.1, h, 6.3, 20, 10.9, r, 'slate', Math.PI / 2);
    f.roof(-15.3, h, .8, 13.1, 8.2, r * .88, 'slate');
    f.roof(7.9, h, -15.5, 13.5, 9.5, r, 'slate', Math.PI / 2);
  }
  // The stone entry tower is at the north outline's projecting turret, not the
  // middle of the courtyard. Its top stays inside the inherited measured ridge.
  if (!measuredRoof && r > .4) {
    const tt = top - .35;
    f.box(-5.1, (h + tt) / 2, -10.1, 5.3, Math.max(.05, tt - h), 6.4, 'stone');
    f.box(-5.1, tt - .23, -10.1, 5.7, .46, 6.8, 'stone');
    for (const x of [-7.4, -5.1, -2.8]) {
      f.box(x, tt + .16, -13.15, 1.1, .32, .8, 'stone');
      f.box(x, tt + .16, -7.05, 1.1, .32, .8, 'stone');
    }
  }
  // Retain only the large half-timber band apparent in the viewed facade.
  f.box(-15.4, h * .64, 4.7, 12.4, .24, .18, 'wood');
  for (const x of [-20.7, -17.2, -13.7, -10.2]) f.box(x, h * .76, 4.7, .24, h * .25, .18, 'wood');
}

function bartlett(ctx, b) {
  const f = frame(ctx, b);
  const { h, r, measuredRoof } = metrics(b, 8.4, 4.7);
  if (!measuredRoof && r > .05) {
    // WPI's front photograph shows twin WEST-facing gables flanking the entry.
    f.roof(0, h, -12.4, 20.7, 15.8, r, 'slate');
    f.roof(0, h, 12.4, 20.7, 15.8, r, 'slate');
    f.roof(2, h, 0, 11, 13.5, r * .72, 'slate', Math.PI / 2);
  }
  f.box(-6.45, h * .47, 0, .2, h * .88, 9.4, 'glass');
  f.box(-8, h * .48, 0, 3.3, .38, 9.8, 'trim');
  for (const z of [-4.65, 4.65]) f.box(-9.4, h * .24, z, .45, h * .48, .45, 'trim');
}

function innovation(ctx, b) {
  const f = frame(ctx, b);
  const { h } = metrics(b, 10);
  // Gensler's views show the exposed low pavilion is glazed to both corners.
  // Messenger's separately measured upper footprint must start at minHeight,
  // handled by the shared building renderer; never add a second tower here.
  f.box(21.82, h * .49, 3.7, .2, h * .96, 32.8, 'glass');
  f.box(6.6, h * .49, 20.36, 30.4, h * .96, .2, 'glass');
  for (let z = -11.7; z <= 19; z += 3.85) f.box(21.96, h * .49, z, .16, h * .97, .12, 'dark');
  for (let x = -7.9; x <= 21.4; x += 3.7) f.box(x, h * .49, 20.5, .12, h * .97, .16, 'dark');
  for (const y of [h * .09, h * .51, h * .95]) {
    f.box(21.96, y, 3.7, .16, .13, 32.8, 'dark');
    f.box(6.6, y, 20.5, 30.4, .13, .16, 'dark');
  }
}

function recreation(ctx, b) {
  const { h } = metrics(b, 16);
  // The long field-facing facade follows the actual diagonal OSM boundary.
  const facade = { ...b, x: -237.6, z: -23.3 };
  const f = frame(ctx, facade, 0.947);
  f.box(0, h * .56, 0, 72.7, h * .64, .3, 'glass');
  f.box(0, h - .25, 0, 77, .5, 3.8, 'trim');
  f.box(0, h * .23, 0, 74, .4, .5, 'trim');
  f.box(0, h * .53, 0, 73, .3, .5, 'trim');
  for (let x = -35; x <= 35; x += 5.8) {
    f.box(x, h * .55, -.1, .3, h * .7, .5, 'trim');
  }
  const e = frame(ctx, b);
  // Quad-facing photo: broad south glazed pavilion, lower brick/window middle,
  // and projecting glass entrance at the north end. Roof edges are separate.
  e.box(32.55, h * .52, 24, .25, h * .92, 25.7, 'glass');
  e.box(32.2, h - .2, 24, 4.7, .4, 28.5, 'trim');
  e.box(30, h * .43, -.8, .25, h * .72, 22, 'glass');
  e.box(30.1, h * .5, -.8, .3, h * .17, 22.2, 'brick');
  e.box(39.25, h * .51, -18.5, .25, h * .93, 11.8, 'glass');
  e.box(38.5, h - .2, -18.5, 9.5, .4, 15, 'trim');
}

function harrington(ctx, b) {
  const f = frame(ctx, b);
  const { h, r, top, measuredRoof } = metrics(b, 12.5, 3.4);
  if (!measuredRoof && r > .05) f.roof(-3.8, h, -.3, 46, 72, r, 'trim', Math.PI / 2);
  // 2024 WPI photograph: shallow gable and two tall brick ventilation towers.
  const towerTop = Math.max(h, top - .15);
  for (const x of [-21.2, 13.4]) {
    if (!measuredRoof) f.box(x, towerTop / 2, 21.4, 4.8, towerTop, 5.7, 'brick');
    f.box(x, towerTop * .68, 24.32, 3.7, towerTop * .54, .16, 'dark');
    f.box(x, towerTop * .27, 24.33, 3.7, towerTop * .31, .16, 'glass');
  }
  f.box(-3.8, h * .56, 21.95, 27.9, h * .73, .18, 'glass');
  if (!measuredRoof && r > .05) f.roof(-3.8, h * .925, 22.05, .16, 27.9, r, 'glass', Math.PI / 2);
  f.box(-3.8, h * .24, 25.2, 20.2, .3, 3.8, 'trim');
}

function alden(ctx, b) {
  const f = frame(ctx, b);
  const { h, r, top, measuredRoof } = metrics(b, 12, 6.7);
  const frontH = b.parts?.length || measuredRoof ? h : h * .77;
  if (!measuredRoof && r > .05) {
    f.roof(.9, h, -10.8, 32.2, 22.6, r, 'slate', Math.PI / 2);
    f.roof(1.2, frontH, 13.5, 18.1, 34.1, r * .78, 'slate', Math.PI / 2);
  }
  // One broad portal and a lower front gable replace the invented front tower.
  f.box(1.2, frontH * .19, 22.24, 31.7, frontH * .38, .2, 'stone');
  f.arch(1.2, frontH * .48, 22.4, 7.5, frontH * .72, .25, 'trim');
  f.box(1.2, 1.5, 22.56, 3, 3, .12, 'wood');
  for (const x of [-14.4, 16.9]) f.box(x, frontH * .53, 21.7, 1.2, frontH * 1.06, 1.4, 'trim');
  // The visible west-side square tower remains bounded by the measured ridge.
  const tt = Math.min(top, h + r * .74);
  if (!measuredRoof) {
    f.box(-13.1, tt / 2, 8.2, 5.1, tt, 5.1, 'brick');
    f.box(-13.1, tt - .2, 8.2, 5.5, .4, 5.5, 'trim');
  }
}

function stadium(ctx, b) {
  const f = frame(ctx, b, -0.6025);
  // The OSM ring is the 110m x 57m playing surface, not an axis-aligned rectangle.
  f.box(0, 0.035, 0, 53.8, 0.06, 109.7, 'field');
  // WPI's 2022 aerial shows green end zones; the red surface is the outer track.
  for (const x of [-26.8, 26.8]) f.box(x, 0.13, 0, 0.14, 0.05, 109.7, 'white');
  for (let n = -5; n <= 5; n++) {
    const z = n * 9.144;
    f.box(0, 0.13, z, 53.8, 0.05, 0.13, 'white');
  }
  for (let n = -24; n <= 24; n++) {
    for (const x of [-6.2, 6.2]) f.box(x, 0.13, n * 1.8288, 0.65, 0.05, 0.09, 'white');
  }
  for (const end of [-1, 1]) {
    f.cylinder(0, 2, end * 54.8, 0.13, 0.13, 4, 'white');
    f.box(0, 4, end * 54.8, 5.6, 0.17, 0.17, 'white');
    for (const x of [-2.8, 2.8]) f.cylinder(x, 6.4, end * 54.8, 0.09, 0.09, 4.8, 'white');
  }
  // Three simple seating tiers and a press box outside the field boundary.
  for (let tier = 0; tier < 3; tier++) {
    f.box(-32.1 - tier * 1.5, 0.8 + tier * 0.9, 0, 1.3, 0.35, 52, 'white');
  }
  f.box(-36.3, 4.1, 0, 4, 3, 10, 'red');
  f.box(-33.95, 4.4, 0, 0.15, 1.4, 7.6, 'field');
}

export function decorateWest(ctx, landmarks) {
  const builders = {
    '152166125': higginsHouse,
    '87658314': bartlett,
    '87658299': innovation,
    '87658315': stadium,
    '152166085': recreation,
    '87658294': harrington,
    '87658333': alden,
  };
  for (const b of landmarks) builders[b.id]?.(ctx, b);
}
