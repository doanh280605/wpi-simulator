// Additional silhouettes over the real OSM footprints. Dimensions are metres.
// Source notes and all inferred dimensions: labs/west-research.md.
export const westStyles = {
  '152166125': { wall: '#a18b70', roof: '#45494a', trim: '#d0bd9b', height: 8.4, roofKind: 'flat', floorHeight: 3.7, windowWidth: 1.1 },
  '87658314': { wall: '#925546', roof: '#42494a', trim: '#d9c8ab', height: 8.4, roofKind: 'flat', floorHeight: 3.8, windowWidth: 1.6 },
  '87658299': { wall: '#985646', roof: '#585851', trim: '#d0c5ad', height: 10, roofKind: 'flat', floorHeight: 4.5, windowWidth: 2.6 },
  '152166085': { wall: '#934c3e', roof: '#575d58', trim: '#c8c2af', height: 16, roofKind: 'flat', floorHeight: 4.5, windowWidth: 2.4 },
  '87658294': { wall: '#905543', roof: '#565a56', trim: '#c2b79e', height: 12.5, roofKind: 'flat', floorHeight: 5, windowWidth: 1.5 },
  '87658333': { wall: '#874536', roof: '#444b4a', trim: '#d1c2a5', height: 12, roofKind: 'flat', floorHeight: 4.4, windowWidth: 1.3 },
};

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
  // Intersecting low wings, steep slate gables and an asymmetrical stone tower.
  f.roof(-7, 8.4, -2, 25, 10.7, 5, 'slate');
  f.roof(6, 8.4, -7, 16.5, 10, 4.5, 'slate', Math.PI / 2);
  f.box(2.2, 10.8, -4.8, 8, 5.6, 8, 'stone');
  f.box(2.2, 13.5, -4.8, 8.7, 0.6, 8.7, 'stone');
  for (const x of [-1.3, 2.2, 5.7]) {
    f.box(x, 14.15, -8.3, 1.7, 1, 1.2, 'stone');
    f.box(x, 14.15, -1.3, 1.7, 1, 1.2, 'stone');
  }
  for (const z of [-4.8]) {
    f.box(-1.3, 14.15, z, 1.2, 1, 1.7, 'stone');
    f.box(5.7, 14.15, z, 1.2, 1, 1.7, 'stone');
  }
  // Timber is represented at the scale at which it reads from a footpath.
  for (const x of [-16.7, -11.8, -7, -2.2]) {
    f.box(x, 7.3, 3.5, 0.27, 2.2, 0.15, 'wood');
  }
  f.box(-9.5, 6.25, 3.5, 19, 0.3, 0.2, 'wood');
  for (const x of [-12.8, 10.4]) {
    f.box(x, 11.5, -3, 1.45, 5.7, 1.5, 'stone');
    f.box(x, 14.4, -3, 1.9, 0.5, 1.9, 'stone');
  }
  f.arch(-7, 2.6, 4.15, 2.9, 4.3, 0.25, 'stone');
}

function bartlett(ctx, b) {
  const f = frame(ctx, b);
  // Traditional brick/roof massing with the large glazed Quad-facing wall.
  f.roof(0, 8.4, 0, 38, 21.5, 5.4, 'slate', Math.PI / 2);
  f.box(-10.5, 4.3, 0, 0.2, 6.7, 22.5, 'glass');
  for (let z = -10.5; z <= 10.5; z += 3.5) {
    f.box(-10.7, 4.3, z, 0.3, 7, 0.2, 'trim');
  }
  f.box(-10.7, 4.35, 0, 0.3, 0.22, 23, 'trim');
  f.box(0, 4.1, 19.5, 6.4, 0.7, 4.5, 'trim');
  f.box(-2.6, 2, 20.2, 0.45, 4, 0.45, 'trim');
  f.box(2.6, 2, 20.2, 0.45, 4, 0.45, 'trim');
  for (let i = 0; i < 3; i++) {
    f.box(0, 0.14 + i * 0.16, 22 - i * 0.45, 7, 0.25, 1.8, 'trim');
  }
}

function innovation(ctx, b) {
  const f = frame(ctx, b);
  // Messenger Hall is a separate overlapping OSM footprint. Do not duplicate it.
  f.box(19, 4.7, 1.6, 0.25, 8.5, 30.5, 'glass');
  for (let z = -12; z < 17; z += 4.8) {
    f.box(19.2, 4.7, z, 0.45, 9, 0.25, 'trim');
  }
  f.box(2, 9.65, 18.4, 36, 0.4, 2.5, 'trim');
  f.box(2, 5, 17.15, 35.5, 8.8, 0.2, 'glass');
  for (let x = -14; x <= 18; x += 4) {
    f.box(x, 5, 17.35, 0.25, 9, 0.4, 'trim');
  }
  f.box(2, 4.9, 17.35, 35.7, 0.2, 0.4, 'trim');
  f.box(19.1, 4.9, 1.5, 0.4, 0.2, 31.5, 'trim');
}

function recreation(ctx, b) {
  // The long field-facing facade follows the actual diagonal OSM boundary.
  const facade = { ...b, x: -237.6, z: -23.3 };
  const f = frame(ctx, facade, 0.947);
  f.box(0, 8.9, 0, 72.7, 10.3, 0.35, 'glass');
  f.box(0, 14.4, 0, 77, 0.6, 4.1, 'trim');
  f.box(0, 3.6, 0, 74, 0.55, 0.7, 'trim');
  f.box(0, 8.4, 0, 73, 0.4, 0.6, 'trim');
  for (let x = -35; x <= 35; x += 5.8) {
    f.box(x, 8.7, -0.1, 0.38, 11.2, 0.6, 'trim');
  }
  const e = frame(ctx, b);
  e.box(24.1, 6.7, -19, 0.3, 10.8, 21, 'glass');
  e.box(26.8, 13, -19, 7.2, 0.5, 23.5, 'trim');
}

function harrington(ctx, b) {
  const f = frame(ctx, b);
  f.box(-2, 12.9, -3, 59, 0.8, 33, 'trim');
  // High auditorium glazing, light roof edge and a low entrance canopy.
  f.box(-1, 10.2, 21.25, 48, 2.4, 0.2, 'glass');
  for (let x = -23; x <= 22; x += 5.5) {
    f.box(x, 10.3, 21.4, 0.3, 3.1, 0.3, 'trim');
  }
  f.box(0, 4.4, 22.3, 13, 0.45, 5, 'trim');
  f.box(0, 2.3, 20.2, 8.5, 3.7, 0.25, 'glass');
}

function alden(ctx, b) {
  const f = frame(ctx, b);
  f.roof(-0.9, 12, -5.6, 38, 20.7, 6.7, 'slate', Math.PI / 2);
  // A taller Gothic entrance mass and corner buttresses give the hall its profile.
  f.box(0, 13.4, 17.8, 12, 4.4, 9.5, 'brick');
  f.box(0, 15.7, 17.8, 12.8, 0.45, 10.2, 'trim');
  for (const x of [-6.3, 6.3]) {
    f.box(x, 8.7, 20.1, 1.3, 17.4, 1.9, 'trim');
    f.roof(x, 17.4, 20.1, 1.65, 1.9, 1.5, 'slate');
  }
  for (const x of [-3.6, 0, 3.6]) {
    f.arch(x, 3.5, 22.6, 2.8, 6.2, 0.35, 'trim');
    f.arch(x, 11.8, 22.65, 2.1, 4, 0.25, 'trim');
  }
  for (const z of [-16, -7, 2]) {
    f.box(-11.1, 6.3, z, 1.3, 12.6, 1.45, 'trim');
    f.box(9.4, 6.3, z, 1.3, 12.6, 1.45, 'trim');
  }
  for (let i = 0; i < 5; i++) {
    f.box(0, 0.12 + 0.17 * i, 26.1 - i * 0.65, 14, 0.26, 3.4, 'trim');
  }
}

function stadium(ctx, b) {
  const f = frame(ctx, b, -0.6025);
  // The OSM ring is the 110m x 57m playing surface, not an axis-aligned rectangle.
  f.box(0, 0.035, 0, 53.8, 0.06, 109.7, 'field');
  f.box(0, 0.08, -50.3, 53.7, 0.06, 8.7, 'red');
  f.box(0, 0.08, 50.3, 53.7, 0.06, 8.7, 'red');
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
