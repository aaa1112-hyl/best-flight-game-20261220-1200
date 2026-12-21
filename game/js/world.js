// Gullwing Post — the Lantern Reef archipelago: seeded islands, a home
// runway, the parcel-ring course, and everything scattered on the land.
// Pure data and maths; drawing lives in render.js, flying in game.js.
'use strict';
var GP = window.GP = window.GP || {};

GP.makeRng = function (seed) {
  var s = (seed >>> 0) || 1;
  return function () {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
};

GP.buildWorld = function (seed) {
  var rng = GP.makeRng(seed * 2654435761 + 97);
  var jit = function (v, amt) { return v + (rng() - 0.5) * 2 * amt; };

  // [centreX, centreZ, radius, peakHeight, name]
  var isleDefs = [
    [0, 720, 760, 62, 'Home Isle'],
    [-1500, -420, 840, 205, 'Ternback'],
    [1450, -950, 920, 255, 'Kestrel Crown'],
    [-650, -2150, 1020, 315, 'Mount Vesper'],
    [1750, 620, 780, 175, 'Saltmarsh'],
    [-2150, 1150, 880, 225, 'Gullmother'],
    [320, -3450, 1120, 355, 'Far Lantern'],
    [2450, -2450, 940, 270, 'Cinder Cay'],
    [-2650, -1850, 860, 240, 'Widow Reef'],
    [900, 1950, 820, 160, 'Southpost'],
    [-1250, 2350, 760, 150, 'Minnow']
  ];
  var islands = isleDefs.map(function (d, i) {
    return {
      x: i === 0 ? d[0] : jit(d[0], 130),
      z: i === 0 ? d[1] : jit(d[1], 130),
      r: d[2] * (i === 0 ? 1 : jit(1, 0.08)),
      h: d[3],
      name: d[4],
      phase: rng() * 6.283
    };
  });
  // Small islets and reef knolls between the big islands.
  var islets = [];
  for (var k = 0; k < 30; k++) {
    islets.push({
      x: jit(0, 3400), z: jit(-500, 3400),
      r: 130 + rng() * 240, h: 16 + rng() * 58, phase: rng() * 6.283
    });
  }

  // Rocky point for the lighthouse, west of Home Isle.
  islets.push({ x: -470, z: 120, r: 185, h: 52, phase: 1.3 });

  var runway = { x: 0, zNear: 980, zFar: 360, halfWidth: 34, y: 30 };

  function rawHeight(x, z) {
    var h = -30 + 7 * Math.sin(x * 0.0011 + seed) * Math.cos(z * 0.0013);
    var i, d2, g;
    for (i = 0; i < islands.length; i++) {
      var isle = islands[i];
      var dx = x - isle.x, dz = z - isle.z;
      d2 = (dx * dx + dz * dz) / (isle.r * isle.r);
      if (d2 < 4.5) {
        g = Math.exp(-d2 * 1.55);
        // ridged detail so peaks look carved, not like scoops of ice cream
        var ridge = 1 - Math.abs(Math.sin(x * 0.0042 + isle.phase) *
                                 Math.cos(z * 0.0038 - isle.phase));
        var detail = 0.78 + 0.34 * ridge * ridge +
                     0.10 * Math.sin(x * 0.021 + z * 0.017 + isle.phase);
        h += isle.h * Math.pow(g, 1.25) * detail;
      }
    }
    for (i = 0; i < islets.length; i++) {
      var it = islets[i];
      var ex = x - it.x, ez = z - it.z;
      d2 = (ex * ex + ez * ez) / (it.r * it.r);
      if (d2 < 4) h += it.h * Math.exp(-d2 * 1.8);
    }
    return h;
  }

  // The home strip is graded flat; blend the hillside into it smoothly.
  function heightAt(x, z) {
    var h = rawHeight(x, z);
    var dx = Math.max(0, Math.abs(x - runway.x) - runway.halfWidth - 26);
    var dz = z < runway.zFar ? runway.zFar - z
           : z > runway.zNear ? z - runway.zNear : 0;
    var d = Math.sqrt(dx * dx + dz * dz);
    if (d < 240) {
      var t = d / 240;
      t = t * t * (3 - 2 * t);
      h = runway.y * (1 - t) + h * t;
    }
    return h;
  }

  function onRunway(x, z) {
    return Math.abs(x - runway.x) <= runway.halfWidth + 6 &&
           z >= runway.zFar - 10 && z <= runway.zNear + 10;
  }

  // Height grid the renderer meshes; analytic heightAt stays for physics.
  var STEP = 64, EXT = 4200, N = Math.floor(EXT * 2 / STEP) + 1;
  var grid = new Float32Array(N * N);
  for (var gz = 0; gz < N; gz++) {
    for (var gx = 0; gx < N; gx++) {
      grid[gz * N + gx] = heightAt(-EXT + gx * STEP, -EXT + gz * STEP);
    }
  }

  // Parcel rings: fly the course in order, then come home and land.
  // yaw is the intended direction of travel through the hoop (radians,
  // 0 = north). Radius is generous; the centre bonus rewards precision.
  var ringDefs = [
    [0, -180, 165, 0],
    [-920, -700, 215, -0.9],
    [-1620, -120, 275, 0.5],
    [-760, -1560, 315, 0.7],
    [360, -2420, 350, 1.1],
    [1480, -1300, 290, 2.6],
    [1780, 180, 225, 3.0],
    [720, 880, 185, -1.9]
  ];
  var rings = ringDefs.map(function (d, i) {
    return { x: d[0], z: d[1], y: d[2], yaw: d[3], r: 64, index: i };
  });

  // Trees: pines on the slopes, palms near the sand. Sampled once.
  var trees = [];
  var guard = 0;
  while (trees.length < 850 && guard++ < 30000) {
    var tx = jit(0, 3600), tz = jit(-500, 3600);
    var th = heightAt(tx, tz);
    if (th < 6 || th > 175 || onRunway(tx, tz)) continue;
    var slope = Math.abs(heightAt(tx + 26, tz) - th) +
                Math.abs(heightAt(tx, tz + 26) - th);
    if (slope > 30) continue;
    trees.push({ x: tx, z: tz, y: th, s: 0.75 + rng() * 0.9,
                 palm: th < 20 && rng() < 0.75, lean: (rng() - 0.5) * 0.35 });
  }

  // Villages: whitewashed cottages with terracotta roofs near the shore.
  var villages = [
    [210, 1080], [-260, 300], [-1180, -80], [1180, -560],
    [1520, 330], [-1880, 900], [90, -3050], [760, 1680]
  ];
  var houses = [];
  villages.forEach(function (v) {
    var count = 5 + Math.floor(rng() * 5);
    for (var i = 0; i < count; i++) {
      var hx = v[0] + jit(0, 130), hz = v[1] + jit(0, 130);
      var hh = heightAt(hx, hz);
      if (hh < 4 || hh > 90 || onRunway(hx, hz)) continue;
      houses.push({ x: hx, z: hz, y: hh, rot: rng() * 6.283,
                    s: 0.8 + rng() * 0.7, warm: rng() });
    }
  });

  var lighthouse = { x: -470, z: 120 };
  lighthouse.y = Math.max(6, heightAt(lighthouse.x, lighthouse.z));

  var clouds = [];
  for (var c = 0; c < 64; c++) {
    clouds.push({
      x: jit(0, 4300), z: jit(-600, 4300), y: 430 + rng() * 330,
      s: 130 + rng() * 300, puffs: 4 + Math.floor(rng() * 4),
      seed: rng() * 100
    });
  }

  return {
    seed: seed, islands: islands, runway: runway, rings: rings,
    trees: trees, houses: houses, clouds: clouds,
    lighthouse: lighthouse, heightAt: heightAt, onRunway: onRunway,
    grid: grid, gridStep: STEP, gridExt: EXT, gridN: N,
    start: { x: 0, y: 190, z: 1420, heading: 0 }
  };
};

// Terrain colour by height and steepness, in golden-hour light.
// Returns [r, g, b]; the renderer applies distance fog on top.
GP.terrainColour = function (h, slope, jitter) {
  // Smooth ramp from deep channel to pale summit: no hard contour bands.
  var stops = [
    [-34, 11, 66, 96], [-18, 15, 92, 122], [-7, 22, 122, 148],
    [-2, 40, 150, 162], [1.5, 74, 182, 176], [3.2, 214, 192, 146],
    [7, 222, 196, 142], [14, 150, 184, 100], [40, 92, 160, 84],
    [95, 62, 134, 76], [175, 44, 106, 66], [240, 96, 110, 80],
    [300, 150, 138, 116], [380, 230, 224, 210]
  ];
  var c = stops[stops.length - 1].slice(1);
  for (var i = 0; i < stops.length - 1; i++) {
    if (h <= stops[i + 1][0]) {
      var f = Math.max(0, (h - stops[i][0]) / (stops[i + 1][0] - stops[i][0]));
      c = [0, 1, 2].map(function (k) {
        return stops[i][k + 1] + (stops[i + 1][k + 1] - stops[i][k + 1]) * f;
      });
      break;
    }
  }
  if (slope > 40 && h > 9) {               // cliffs shed their green
    var t = Math.min(1, (slope - 40) / 62);
    c = [c[0] + (138 - c[0]) * t, c[1] + (122 - c[1]) * t,
         c[2] + (104 - c[2]) * t];
  }
  var j = h < 4 ? 0.985 + jitter * 0.03 : 0.94 + jitter * 0.12;
  return [Math.min(255, c[0] * j), Math.min(255, c[1] * j),
          Math.min(255, c[2] * j)];
};
