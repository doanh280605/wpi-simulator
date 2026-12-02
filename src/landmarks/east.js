// Architecture is deliberately simplified; footprints are the measured OSM rings.
// Dimensions not supplied by OSM are visual estimates, not surveyed measurements.
export const eastStyles = {
  '87658326': { wall: '#9c5140', roof: '#484948', trim: '#c9bda3', height: 15.6, roofKind: 'flat', floorHeight: 3.7, windowWidth: 1.5 },
  '87658345': { wall: '#99503b', roof: '#4d4c48', trim: '#dbcfb2', height: 12.6, roofKind: 'flat', floorHeight: 3.7, windowWidth: 1.45 },
  '87658301': { wall: '#93513c', roof: '#4b4b48', trim: '#cfc6af', height: 12.8, roofKind: 'flat', floorHeight: 3.8, windowWidth: 1.6 },
  '87658319': { wall: '#b6ad96', roof: '#55554e', trim: '#d2c8af', height: 14.8, roofKind: 'flat', floorHeight: 3.5, windowWidth: 1.05 },
  '988097287': { wall: '#89887b', roof: '#464b49', trim: '#c7c9be', height: 19.2, roofKind: 'flat', floorHeight: 3.6, windowWidth: 2.5 },
  '87658349': { wall: '#944c35', roof: '#484847', trim: '#c7b395', height: 8.4, roofKind: 'flat', floorHeight: 4, windowWidth: 1.4 },
  '87658310': { wall: '#9a5540', roof: '#4d514b', trim: '#d0c4aa', height: 12, roofKind: 'flat', floorHeight: 3.6, windowWidth: 1.8 },
};

// The context batches primitives globally, so hundreds of mullions still share draws.
function eachEdge(building, visit, minimum = 1.2) {
  const points = building.points;
  let signed = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    signed += a[0] * b[1] - b[0] * a[1];
  }
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (length < minimum) continue;
    const sign = signed > 0 ? 1 : -1;
    visit({ a, b, length, dx: dx / length, dz: dz / length,
      nx: sign * dz / length, nz: -sign * dx / length,
      angle: -Math.atan2(dz, dx) });
  }
}

function perimeterBand(ctx, b, y, height, material = 'trim', depth = 0.2) {
  eachEdge(b, e => ctx.box(
    (e.a[0] + e.b[0]) / 2 + e.nx * 0.09, y,
    (e.a[1] + e.b[1]) / 2 + e.nz * 0.09,
    e.length + 0.05, height, depth, material, e.angle,
  ));
}

function edgeGlazing(ctx, a, b, bottom, height, spacing = 2.5) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const length = Math.hypot(dx, dz), angle = -Math.atan2(dz, dx);
  ctx.box((a[0] + b[0]) / 2, bottom + height / 2, (a[1] + b[1]) / 2,
    length, height, 0.22, 'glass', angle);
  const bays = Math.max(1, Math.round(length / spacing));
  for (let i = 0; i <= bays; i++) {
    const t = i / bays;
    ctx.box(a[0] + dx * t, bottom + height / 2, a[1] + dz * t,
      0.13, height + 0.12, 0.34, 'dark', angle);
  }
  for (let y = bottom; y <= bottom + height + 0.1; y += 3.6) {
    ctx.box((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2,
      length, 0.17, 0.34, 'dark', angle);
  }
}

function portal(ctx, x, y, z, angle, width = 3.1, doorMaterial = 'glass') {
  ctx.box(x, y + 1.65, z, width, 3.3, 0.28, doorMaterial, angle);
  const dx = Math.cos(angle), dz = -Math.sin(angle);
  for (const side of [-1, 1]) ctx.box(x + side * (width / 2 + 0.18) * dx,
    y + 1.9, z + side * (width / 2 + 0.18) * dz, 0.32, 3.8, 0.45, 'trim', angle);
  ctx.box(x, y + 3.7, z, width + 0.7, 0.35, 0.45, 'trim', angle);
}

export function decorateEast(ctx, landmarks) {
  const byId = new Map(landmarks.map(b => [String(b.id), b]));
  const find = id => byId.get(id);
  const floor = b => Number.isFinite(b.ground) ? b.ground : 0;

  // Fuller: late twentieth-century brick massing, pale cap and glass connection.
  {
    const b = find('87658326');
    if (b) {
      const y = floor(b), h = eastStyles[b.id].height;
      perimeterBand(ctx, b, y + h - 0.45, 0.3);
      perimeterBand(ctx, b, y + 4.1, 0.18);
      ctx.box(137.8, y + h + 0.65, -119.5, 11, 1.3, 10, 'dark', 0.48);
      // Short west-facing atrium, confined to the existing footprint edge.
      edgeGlazing(ctx, [106.89, -108.86], [111.0, -101.0], y + 0.5, 10.5, 2.2);
      portal(ctx, 111.2, y, -100.9, -1.09, 3.4);
    }
  }

  // Kaven's real C-shaped plan comes from OSM; limestone courses read at distance.
  {
    const b = find('87658345');
    if (b) {
      const y = floor(b), h = eastStyles[b.id].height;
      perimeterBand(ctx, b, y + 0.55, 0.55, 'trim', 0.28);
      perimeterBand(ctx, b, y + h - 0.3, 0.42, 'trim', 0.34);
      perimeterBand(ctx, b, y + 4.05, 0.16);
      portal(ctx, 162.2, y, -107.7, -1.08, 3.2);
      ctx.box(161.95, y + 4.03, -107.55, 4.5, 0.24, 2.1, 'trim', -1.08);
    }
  }

  // Higgins' glass-fronted west entrance and shallow metal canopy.
  {
    const b = find('87658301');
    if (b) {
      const y = floor(b), h = eastStyles[b.id].height;
      perimeterBand(ctx, b, y + h - 0.25, 0.4);
      perimeterBand(ctx, b, y + 0.5, 0.45);
      edgeGlazing(ctx, [-41.30, -18.6], [-39.0, -34.0], y + 0.4, 7.1, 2.6);
      ctx.box(-41.5, y + 4.15, -25.0, 2.2, 0.32, 12.5, 'dark', -0.148);
      portal(ctx, -41.65, y, -24.5, -1.72, 3.6);
    }
  }

  // Gordon: four-floor concrete library, finely divided curved perimeter.
  {
    const b = find('87658319');
    if (b) {
      const y = floor(b), h = eastStyles[b.id].height;
      for (const level of [0.45, 3.6, 7.1, 10.6, h - 0.25]) {
        perimeterBand(ctx, b, y + level, level === 0.45 ? 0.6 : 0.32, 'trim', 0.35);
      }
      eachEdge(b, e => {
        const count = Math.max(1, Math.round(e.length / 3));
        for (let i = 1; i <= count; i++) {
          const t = i / (count + 1);
          ctx.box(e.a[0] + (e.b[0] - e.a[0]) * t + e.nx * 0.15,
            y + h / 2,
            e.a[1] + (e.b[1] - e.a[1]) * t + e.nz * 0.15,
            0.3, h - 0.7, 0.34, 'trim', e.angle);
        }
      }, 5);
      portal(ctx, 113.14, y, -20.5, -1.57, 4.2);
      ctx.box(111.6, y + 3.9, -20.5, 3.4, 0.35, 9.4, 'trim');
    }
  }

  // Unity: retain gray masonry, broad glazing, dark mullions and flat louvers.
  {
    const b = find('988097287');
    if (b) {
      const y = floor(b), h = eastStyles[b.id].height;
      perimeterBand(ctx, b, y + h - 0.2, 0.35, 'dark', 0.3);
      edgeGlazing(ctx, [127.17, 42.4], [179.35, 49.91], y + 0.6, 17.5, 2.65);
      edgeGlazing(ctx, [149.0, 13.1], [180.1, 17.6], y + 3.9, 13.8, 2.6);
      const angle = -Math.atan2(7.51, 52.18);
      for (let i = 0; i < 5; i++) {
        ctx.box(153.1, y + h - 2.8 + i * 0.53, 45.9, 48.6, 0.14, 0.52, 'trim', angle);
      }
      ctx.box(186.0, y + 4.5, 34.0, 6.5, 0.45, 10.0, 'dark', -0.145);
      portal(ctx, 187.75, y, 33.4, -1.715, 4.0);
    }
  }

  // The tall tapered brick chimney is documented in WPI sustainability reports.
  {
    const b = find('87658349');
    if (b) {
      const y = floor(b);
      ctx.cylinder(55.4, y + 17.0, 12.0, 1.25, 2.05, 34.0, 'brick', 12);
      for (const h of [30.4, 31.3, 33.5]) ctx.cylinder(55.4, y + h, 12.0, 1.43, 1.43, 0.32, 'brick', 12);
      ctx.cylinder(55.4, y + 34.0, 12.0, 1.1, 1.1, 0.05, 'dark', 12);
      perimeterBand(ctx, b, y + 7.95, 0.35, 'trim', 0.3);
      // West-facing portal into the industrial building, exterior only.
      portal(ctx, 44.0, y, 19.0, -1.72, 2.8, 'dark');
      ctx.arch(43.9, y + 2.0, 19.0, 3.8, 4.5, 0.4, 'trim', -1.72);
    }
  }

  // Rubin's faceted stone/glass stair bay follows the small south-end octagon.
  {
    const b = find('87658310');
    if (b) {
      const y = floor(b), h = eastStyles[b.id].height;
      perimeterBand(ctx, b, y + h - 0.28, 0.4, 'trim', 0.28);
      const x = -28.1, z = -72.8, radius = 6.45;
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * 2 * i / 8 + Math.PI / 8;
        const bx = x + Math.cos(a) * radius, bz = z + Math.sin(a) * radius;
        ctx.box(bx, y + 5.5, bz, 4.7, 10.3, 0.24, 'glass', Math.PI / 2 - a);
        ctx.box(bx, y + 5.5, bz, 0.24, 10.6, 0.5, 'trim', Math.PI / 2 - a);
      }
      ctx.cylinder(x, y + h + 0.12, z, radius + 0.35, radius + 0.35, 0.45, 'trim', 8);
      portal(ctx, -29.0, y, -65.2, 0.0, 3.4);
    }
  }
}
