// Architecture is deliberately simplified; the parent owns footprint/height data.
// Styles below are fallbacks. Measured runtime heights always place roof details.
export const eastStyles = {
  '87658326': { wall: '#9c5140', roof: '#484948', trim: '#c9bda3', height: 15.6, roofKind: 'flat', floorHeight: 3.7, windowWidth: 1.5 },
  '87658345': { wall: '#99503b', roof: '#4d4c48', trim: '#dbcfb2', height: 12.6, roofKind: 'flat', floorHeight: 3.7, windowWidth: 1.45 },
  '87658301': { wall: '#93513c', roof: '#4b4b48', trim: '#cfc6af', height: 12.8, roofKind: 'flat', floorHeight: 3.8, windowWidth: 1.6 },
  '87658319': { wall: '#b6ad96', roof: '#55554e', trim: '#d2c8af', height: 14.8, roofKind: 'flat', floorHeight: 3.5, windowWidth: 1.05 },
  '988097287': { wall: '#79736c', roof: '#464b49', trim: '#c7c9be', height: 19.2, roofKind: 'flat', floorHeight: 3.6, windowWidth: 2.5, parts: unityParts },
  '87658349': { wall: '#944c35', roof: '#484847', trim: '#c7b395', height: 8.4, roofKind: 'flat', floorHeight: 4, windowWidth: 1.4 },
  '87658310': { wall: '#9a5540', roof: '#4d514b', trim: '#d0c4aa', height: 12, roofKind: 'flat', floorHeight: 3.6, windowWidth: 1.8 },
};

function clipPlane(points, nx, nz, offset, lower) {
  const output = [], direction = lower ? 1 : -1;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const da = (a[0] * nx + a[1] * nz - offset) * direction;
    const db = (b[0] * nx + b[1] * nz - offset) * direction;
    if (da <= 0) output.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      output.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return output;
}

// Photo-backed three-volume massing, clipped inside the supplied current ring.
// The 0.72 and 0.62 proportions are photo estimates, not LiDAR measurements.
// Parent builds each part with ground + baseOffset and the supplied body height.
function unityParts(b) {
  const ux = 0.9895, uz = 0.1445, vx = -uz, vz = ux;
  const us = b.points.map(p => p[0] * ux + p[1] * uz);
  const vs = b.points.map(p => p[0] * vx + p[1] * vz);
  const uMin = Math.min(...us), uMax = Math.max(...us);
  const vMin = Math.min(...vs), vMax = Math.max(...vs);
  const connectorEnd = uMin + (uMax - uMin) * 0.285;
  const northEnd = vMin + (vMax - vMin) * 0.40;
  const main = clipPlane(b.points, ux, uz, connectorEnd, false);
  const h = Number.isFinite(b.height) && b.height > 0 ? b.height : 19.2;
  return [
    { name: 'Upper-campus connector', points: clipPlane(b.points, ux, uz, connectorEnd, true), height: h * 0.38, baseOffset: h * 0.62 },
    { name: 'Lower north wing', points: clipPlane(main, vx, vz, northEnd, true), height: h * 0.72, baseOffset: 0 },
    { name: 'Main five-floor block', points: clipPlane(main, vx, vz, northEnd, false), height: h, baseOffset: 0 },
  ].filter(p => p.points.length >= 3);
}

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
  const heightOf = b => Number.isFinite(b.height) && b.height > 0 ? b.height : eastStyles[b.id].height;

  // Fuller: flat main roof; the pointed silhouette belongs to its glass stair bay.
  {
    const b = find('87658326');
    if (b) {
      const y = floor(b), h = heightOf(b);
      perimeterBand(ctx, b, y + h - 0.45, 0.3);
      perimeterBand(ctx, b, y + 4.1, 0.18);
      const x = b.x - 22.0, z = b.z + 6.0, angle = -1.09;
      const rise = Number.isFinite(b.roofHeight) && b.roofHeight > 0.8 ? Math.min(b.roofHeight, 4) : 2.8;
      ctx.box(x, y + h * 0.51, z, 4.8, h * 1.02, 6.8, 'glass', angle);
      if (!b.measuredRoofSurface) {
        ctx.roof(x, y + h * 1.02, z, 4.8, 6.8, rise, 'dark', angle);
        ctx.roof(x, y + h * 1.02, z, 4.9, 6.15, rise * 0.87, 'glass', angle);
      }
      for (let i = 1; i <= 3; i++) ctx.box(x, y + h * i / 3, z, 5.0, 0.22, 7.0, 'dark', angle);
    }
  }

  // Kaven's real C-shaped plan comes from OSM; limestone courses read at distance.
  {
    const b = find('87658345');
    if (b) {
      const y = floor(b), h = heightOf(b);
      perimeterBand(ctx, b, y + 0.55, 0.55, 'trim', 0.28);
      perimeterBand(ctx, b, y + h - 0.3, 0.42, 'trim', 0.34);
      perimeterBand(ctx, b, y + 4.05, 0.16);
      // Current official courtyard photo: stone pediment in the C-plan recess.
      const x = b.x + 3.7, z = b.z - 3.05, angle = -1.071;
      portal(ctx, x, y, z, angle, 3.2, 'wood');
      ctx.box(x, y + 4.45, z, 5.3, 0.65, 0.7, 'trim', angle);
      if (!b.measuredRoofSurface) ctx.roof(x, y + 4.78, z, 1.1, 5.6, 1.65, 'trim', angle + Math.PI / 2);
    }
  }

  // Higgins' glass-fronted west entrance and shallow metal canopy.
  {
    const b = find('87658301');
    if (b) {
      const y = floor(b), h = heightOf(b);
      perimeterBand(ctx, b, y + h - 0.25, 0.4);
      perimeterBand(ctx, b, y + 0.5, 0.45);
      edgeGlazing(ctx, [-41.30, -18.6], [-39.0, -34.0], y + 0.4, h * 0.56, 2.6);
      ctx.box(-41.5, y + 4.15, -25.0, 2.2, 0.32, 12.5, 'dark', -0.148);
      portal(ctx, -41.65, y, -24.5, -1.72, 3.6);
    }
  }

  // Gordon: four-floor concrete library, finely divided curved perimeter.
  {
    const b = find('87658319');
    if (b) {
      const y = floor(b), h = heightOf(b);
      for (const level of [0.45, h * 0.25, h * 0.5, h * 0.75, h - 0.25]) {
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

  // Unity: gray brick masses, narrow street glass spine, suspended west connector.
  {
    const b = find('988097287');
    if (b) {
      const y = floor(b), h = heightOf(b);
      for (const part of unityParts(b)) perimeterBand(ctx, { points: part.points }, y + part.baseOffset + part.height - 0.2, 0.35, 'dark', 0.3);
      // East end on Boynton Street: a narrow glass stair/entry seam, not curtain wall across the brick block.
      edgeGlazing(ctx, [188.31, 31.7], [187.52, 37.25], y + 0.35, h - 0.7, 2.6);
      edgeGlazing(ctx, [185.85, 37.15], [185.38, 40.40], y + h * 0.16, h * 0.66, 3.3);
      // The short upper-campus projection is glass/louvers with open space below.
      edgeGlazing(ctx, [110.08, 35.0], [127.32, 38.75], y + h * 0.63, h * 0.35, 2.8);
      const angle = -Math.atan2(3.75, 17.24);
      for (let i = 0; i < 8; i++) ctx.box(118.7, y + h * (0.66 + i * 0.042), 37.0, 17.6, 0.14, 0.45, 'trim', angle);
      ctx.box(187.3, y + 3.65, 34.3, 3.6, 0.25, 6.2, 'dark', -0.145);
      portal(ctx, 187.75, y, 33.4, -1.715, 4.0);
    }
  }

  // The tall tapered brick chimney is documented in WPI sustainability reports.
  {
    const b = find('87658349');
    if (b) {
      const y = floor(b), h = heightOf(b);
      const chimneyHeight = Number.isFinite(b.chimneyHeight) && b.chimneyHeight > h ? b.chimneyHeight : 34;
      ctx.cylinder(55.4, y + chimneyHeight / 2, 12.0, 1.25, 2.05, chimneyHeight, 'brick', 12);
      for (const ratio of [0.895, 0.92, 0.985]) ctx.cylinder(55.4, y + chimneyHeight * ratio, 12.0, 1.43, 1.43, 0.32, 'brick', 12);
      ctx.cylinder(55.4, y + chimneyHeight, 12.0, 1.1, 1.1, 0.05, 'dark', 12);
      perimeterBand(ctx, b, y + h - 0.45, 0.35, 'trim', 0.3);
      // West-facing portal into the industrial building, exterior only.
      portal(ctx, 44.0, y, 19.0, -1.72, 2.8, 'dark');
      ctx.arch(43.9, y + 2.0, 19.0, 3.8, 4.5, 0.4, 'trim', -1.72);
    }
  }

  // Rubin: the octagonal bay is stone with tall windows, not an all-glass cylinder.
  {
    const b = find('87658310');
    if (b) {
      const y = floor(b), h = heightOf(b);
      perimeterBand(ctx, b, y + h - 0.28, 0.4, 'stone', 0.28);
      const x = b.x + 9.26, z = b.z + 26.55, radius = 6.2;
      ctx.cylinder(x, y + h / 2, z, radius, radius, h, 'stone', 8);
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * 2 * i / 8 + Math.PI / 8;
        const bx = x + Math.cos(a) * (radius * 0.925), bz = z + Math.sin(a) * (radius * 0.925);
        ctx.box(bx, y + h * 0.40, bz, 3.35, h * 0.73, 0.24, 'glass', Math.PI / 2 - a);
        ctx.box(bx, y + h * 0.87, bz, 3.6, h * 0.075, 0.24, 'glass', Math.PI / 2 - a);
      }
      ctx.cylinder(x, y + h + 0.12, z, radius + 0.35, radius + 0.35, 0.45, 'dark', 8);
    }
  }
}
