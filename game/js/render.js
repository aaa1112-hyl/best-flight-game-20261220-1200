// Gullwing Post — renderer. A hand-rolled perspective projector on
// canvas 2D: golden-hour sky and sun, a meshed island heightfield with
// fog, villages, pines and palms, glowing parcel rings, the little
// mail plane in chase view, a lit instrument panel in cockpit view,
// and the full HUD. No images, no libraries, no network.
'use strict';
var GP = window.GP = window.GP || {};

GP.render = function (ctx, W, H, st, world, time) {
  var plane = st.plane;
  var focal = H * 0.92;
  var cx = W / 2, cy = H * 0.46;

  // ---- camera -------------------------------------------------------
  var camHeading = plane.heading;
  var camPitch = plane.pitch * 0.55 - 0.055;
  var cam;
  if (st.cam === 'cockpit') {
    cam = { x: plane.x, y: plane.y + 2.2, z: plane.z };
    camPitch = plane.pitch - 0.02;
  } else {
    var back = 52, lift = 16.5;
    cam = {
      x: plane.x - Math.sin(plane.heading) * back,
      y: plane.y + lift - plane.pitch * 18,
      z: plane.z + Math.cos(plane.heading) * back
    };
  }
  var sh = Math.sin(camHeading), ch = Math.cos(camHeading);
  var sp = Math.sin(camPitch), cp = Math.cos(camPitch);
  var F = { x: sh * cp, y: sp, z: -ch * cp };       // forward
  var R = { x: ch, y: 0, z: sh };                   // right
  var U = { x: -sh * sp, y: cp, z: ch * sp };       // up
  var horizonRoll = -plane.roll * (st.cam === 'cockpit' ? 0.92 : 0.55);
  var cosRoll = Math.cos(horizonRoll), sinRoll = Math.sin(horizonRoll);

  function project(x, y, z) {
    var dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
    var cz = dx * F.x + dy * F.y + dz * F.z;
    if (cz < 6) return null;
    var px = (dx * R.x + dy * R.y + dz * R.z) * focal / cz;
    var py = -(dx * U.x + dy * U.y + dz * U.z) * focal / cz;
    return {
      x: cx + px * cosRoll - py * sinRoll,
      y: cy + px * sinRoll + py * cosRoll,
      d: cz
    };
  }
  function fogged(col, depth) {
    var t = Math.min(0.84, 1 - Math.exp(-depth / 2500));
    return 'rgb(' + Math.round(col[0] + (252 - col[0]) * t) + ',' +
           Math.round(col[1] + (196 - col[1]) * t) + ',' +
           Math.round(col[2] + (142 - col[2]) * t) + ')';
  }
  function poly(points, fill) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (var i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  // ---- sky, sun, sea -------------------------------------------------
  var sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#274b73');
  sky.addColorStop(0.34, '#5d86ad');
  sky.addColorStop(0.55, '#c9a37e');
  sky.addColorStop(0.68, '#f7c489');
  sky.addColorStop(0.78, '#f2a56b');
  sky.addColorStop(1, '#7d5a52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  var sunDir = { x: -0.72, y: 0.30, z: -0.62 };
  var sunP = project(cam.x + sunDir.x * 9000, cam.y + sunDir.y * 9000,
                     cam.z + sunDir.z * 9000);
  if (sunP) {
    var glow = ctx.createRadialGradient(sunP.x, sunP.y, 4, sunP.x, sunP.y, H * 0.55);
    glow.addColorStop(0, 'rgba(255,240,200,0.95)');
    glow.addColorStop(0.12, 'rgba(255,205,130,0.55)');
    glow.addColorStop(0.45, 'rgba(255,170,100,0.16)');
    glow.addColorStop(1, 'rgba(255,170,100,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.beginPath();
    ctx.arc(sunP.x, sunP.y, H * 0.045, 0, 6.284);
    ctx.fillStyle = '#fff3d0';
    ctx.fill();
  }

  // Open sea to the horizon, under everything the mesh draws.
  var seaCorners = [[-9000, -9000], [9000, -9000], [9000, 9000], [-9000, 9000]]
    .map(function (c) { return project(cam.x + c[0], -1.6, cam.z + c[1]); });
  if (seaCorners.every(Boolean)) {
    poly(seaCorners, '#175d7d');
    // Sun glitter: short bright dashes scattered on the water.
    ctx.strokeStyle = 'rgba(255,214,150,0.5)';
    ctx.lineWidth = 2;
    var grng = GP.makeRng(1234);
    ctx.beginPath();
    for (var gi = 0; gi < 130; gi++) {
      var gx2 = cam.x + (grng() - 0.5) * 5200;
      var gz2 = cam.z + (grng() - 0.5) * 5200;
      if (world.heightAt(gx2, gz2) > 0) continue;
      var gp = project(gx2, 0.4, gz2);
      if (!gp || gp.x < 0 || gp.x > W || gp.y < 0 || gp.y > H) continue;
      var len = Math.max(3, 900 / gp.d) * (0.6 + 0.4 * Math.sin(time * 2.4 + gi * 1.7));
      ctx.moveTo(gp.x - len, gp.y);
      ctx.lineTo(gp.x + len, gp.y);
    }
    ctx.stroke();
  }

  // ---- terrain mesh ---------------------------------------------------
  var step = world.gridStep, ext = world.gridExt, N = world.gridN;
  var grid = world.grid;
  var viewR = 3150;
  var gx0 = Math.max(0, Math.floor((cam.x - viewR + ext) / step));
  var gx1 = Math.min(N - 2, Math.ceil((cam.x + viewR + ext) / step));
  var gz0 = Math.max(0, Math.floor((cam.z - viewR + ext) / step));
  var gz1 = Math.min(N - 2, Math.ceil((cam.z + viewR + ext) / step));
  var vcache = {};
  function vertex(gx, gz) {
    var key = gz * N + gx;
    var v = vcache[key];
    if (v === undefined) {
      v = project(-ext + gx * step, grid[key], -ext + gz * step);
      vcache[key] = v;
    }
    return v;
  }
  var cells = [];
  for (var gz = gz0; gz <= gz1; gz++) {
    for (var gx = gx0; gx <= gx1; gx++) {
      var wx = -ext + (gx + 0.5) * step, wz = -ext + (gz + 0.5) * step;
      var ddx = wx - cam.x, ddz = wz - cam.z;
      var dist2 = ddx * ddx + ddz * ddz;
      if (dist2 > viewR * viewR) continue;
      var a = vertex(gx, gz), b = vertex(gx + 1, gz);
      var c = vertex(gx + 1, gz + 1), d = vertex(gx, gz + 1);
      if (!a || !b || !c || !d) continue;
      var minX = Math.min(a.x, b.x, c.x, d.x), maxX = Math.max(a.x, b.x, c.x, d.x);
      var minY = Math.min(a.y, b.y, c.y, d.y), maxY = Math.max(a.y, b.y, c.y, d.y);
      if (maxX < -60 || minX > W + 60 || maxY < -60 || minY > H + 60) continue;
      var h00 = grid[gz * N + gx], h10 = grid[gz * N + gx + 1];
      var h11 = grid[(gz + 1) * N + gx + 1], h01 = grid[(gz + 1) * N + gx];
      cells.push({
        pts: [a, b, c, d],
        depth: (a.d + b.d + c.d + d.d) / 4,
        h: (h00 + h10 + h11 + h01) / 4,
        slope: Math.abs(h10 - h00) + Math.abs(h01 - h00),
        jitter: ((gx * 73856093) ^ (gz * 19349663)) % 100 / 100
      });
    }
  }
  cells.sort(function (p, q) { return q.depth - p.depth; });
  for (var ci = 0; ci < cells.length; ci++) {
    var cell = cells[ci];
    var col = GP.terrainColour(cell.h, cell.slope, Math.abs(cell.jitter));
    if (cell.h < 1.5) {  // living water: slow swell shading
      var swell = 0.92 + 0.10 * Math.sin(time * 0.9 + cell.pts[0].x * 0.01 +
                                         cell.depth * 0.004);
      col = [col[0] * swell, col[1] * swell, col[2] * swell];
    }
    poly(cell.pts, fogged(col, cell.depth));
  }

  // ---- runway ---------------------------------------------------------
  (function drawRunway() {
    var rw = world.runway, y = rw.y + 0.7;
    var corners = [
      project(rw.x - rw.halfWidth, y, rw.zFar),
      project(rw.x + rw.halfWidth, y, rw.zFar),
      project(rw.x + rw.halfWidth, y, rw.zNear),
      project(rw.x - rw.halfWidth, y, rw.zNear)
    ];
    if (!corners.every(Boolean)) return;
    var depth = corners[0].d;
    poly(corners, fogged([38, 40, 47], depth * 0.42));
    // bright edge lines so the strip reads from the circuit
    ctx.strokeStyle = 'rgba(250,244,226,0.95)';
    ctx.lineWidth = Math.max(2, 2600 / depth);
    ctx.beginPath();
    ctx.moveTo(corners[3].x, corners[3].y);
    ctx.lineTo(corners[0].x, corners[0].y);
    ctx.moveTo(corners[2].x, corners[2].y);
    ctx.lineTo(corners[1].x, corners[1].y);
    ctx.stroke();
    // threshold piano keys at the landing end (south, zNear)
    ctx.fillStyle = 'rgba(245,242,230,0.92)';
    for (var i = -2; i <= 2; i++) {
      var kx = rw.x + i * 12;
      var k1 = project(kx - 3.4, y + 0.2, rw.zNear - 6);
      var k2 = project(kx + 3.4, y + 0.2, rw.zNear - 6);
      var k3 = project(kx + 3.4, y + 0.2, rw.zNear - 52);
      var k4 = project(kx - 3.4, y + 0.2, rw.zNear - 52);
      if (k1 && k2 && k3 && k4) poly([k1, k2, k3, k4], ctx.fillStyle);
    }
    // centreline dashes
    for (var z = rw.zNear - 90; z > rw.zFar + 40; z -= 78) {
      var c1 = project(rw.x - 1.6, y + 0.2, z);
      var c2 = project(rw.x + 1.6, y + 0.2, z);
      var c3 = project(rw.x + 1.6, y + 0.2, z - 38);
      var c4 = project(rw.x - 1.6, y + 0.2, z - 38);
      if (c1 && c2 && c3 && c4) {
        poly([c1, c2, c3, c4], 'rgba(250,226,160,0.9)');
      }
    }
    // edge lights, lit for the dusk arrival
    for (var lz = rw.zFar; lz <= rw.zNear; lz += 62) {
      [-1, 1].forEach(function (side) {
        var lp = project(rw.x + side * (rw.halfWidth + 5), y + 2.4, lz);
        if (!lp) return;
        var r = Math.max(1.6, 260 / lp.d);
        var lg = ctx.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, r * 4);
        lg.addColorStop(0, 'rgba(255,230,170,0.95)');
        lg.addColorStop(1, 'rgba(255,210,120,0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(lp.x, lp.y, r * 4, 0, 6.284); ctx.fill();
      });
    }
  })();

  // ---- trees, houses, lighthouse (far to near) ------------------------
  var props = [];
  world.trees.forEach(function (t) {
    var dx = t.x - cam.x, dz = t.z - cam.z;
    var d2 = dx * dx + dz * dz;
    if (d2 < 1900 * 1900) props.push({ kind: 'tree', o: t, d2: d2 });
  });
  world.houses.forEach(function (hse) {
    var dx = hse.x - cam.x, dz = hse.z - cam.z;
    var d2 = dx * dx + dz * dz;
    if (d2 < 2600 * 2600) props.push({ kind: 'house', o: hse, d2: d2 });
  });
  props.sort(function (p, q) { return q.d2 - p.d2; });
  props.forEach(function (p) {
    if (p.kind === 'tree') drawTree(p.o); else drawHouse(p.o);
  });
  drawLighthouse();

  function drawTree(t) {
    var base = project(t.x, t.y, t.z);
    if (!base || base.x < -40 || base.x > W + 40 || base.y < -80 || base.y > H + 40) return;
    var hgt = (t.palm ? 17 : 21) * t.s * focal / base.d;
    if (hgt < 3) return;
    var lean = t.lean * hgt;
    ctx.strokeStyle = fogged([96, 66, 44], base.d);
    ctx.lineWidth = Math.max(1, hgt * 0.07);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(base.x + lean, base.y - hgt * 0.62);
    ctx.stroke();
    if (t.palm) {
      ctx.strokeStyle = fogged([52, 140, 74], base.d);
      ctx.lineWidth = Math.max(1, hgt * 0.06);
      for (var i = 0; i < 6; i++) {
        var ang = i / 6 * 6.284 + t.lean * 4;
        ctx.beginPath();
        ctx.moveTo(base.x + lean, base.y - hgt * 0.62);
        ctx.quadraticCurveTo(
          base.x + lean + Math.cos(ang) * hgt * 0.34,
          base.y - hgt * 0.62 - hgt * 0.20,
          base.x + lean + Math.cos(ang) * hgt * 0.52,
          base.y - hgt * 0.62 + hgt * 0.06);
        ctx.stroke();
      }
    } else {
      var greens = [[34, 96, 58], [44, 118, 66], [58, 140, 76]];
      for (var tier = 0; tier < 3; tier++) {
        var ty = base.y - hgt * (0.34 + tier * 0.24);
        var tw = hgt * (0.34 - tier * 0.085);
        poly([
          { x: base.x + lean * (0.5 + tier * 0.25) - tw, y: ty },
          { x: base.x + lean * (0.5 + tier * 0.25) + tw, y: ty },
          { x: base.x + lean, y: ty - hgt * 0.34 }
        ], fogged(greens[tier], base.d));
      }
    }
  }

  function drawHouse(hse) {
    var s = 15 * hse.s;
    var cosr = Math.cos(hse.rot), sinr = Math.sin(hse.rot);
    function corner(lx, ly, lz) {
      return project(hse.x + lx * cosr - lz * sinr, hse.y + ly,
                     hse.z + lx * sinr + lz * cosr);
    }
    var b = [corner(-s, 0, -s * 0.8), corner(s, 0, -s * 0.8),
             corner(s, 0, s * 0.8), corner(-s, 0, s * 0.8)];
    var t = [corner(-s, s * 0.85, -s * 0.8), corner(s, s * 0.85, -s * 0.8),
             corner(s, s * 0.85, s * 0.8), corner(-s, s * 0.85, s * 0.8)];
    var ridgeL = corner(-s * 1.12, s * 1.45, 0);
    var ridgeR = corner(s * 1.12, s * 1.45, 0);
    if (!b.concat(t, [ridgeL, ridgeR]).every(Boolean)) return;
    var depth = b[0].d;
    var wall = hse.warm > 0.5 ? [246, 236, 214] : [240, 222, 196];
    poly([b[0], b[1], t[1], t[0]], fogged(wall, depth));
    poly([b[1], b[2], t[2], t[1]], fogged(
      [wall[0] * 0.82, wall[1] * 0.82, wall[2] * 0.82], depth));
    poly([t[0], t[1], ridgeR, ridgeL], fogged([186, 92, 60], depth));
    poly([t[1], t[2], ridgeR], fogged([160, 76, 50], depth));
    // one lit window: somebody is waiting for the post
    var win = corner(s * 0.35, s * 0.45, -s * 0.82);
    if (win) {
      var wr = Math.max(1.2, 130 / win.d);
      ctx.fillStyle = 'rgba(255,196,96,0.95)';
      ctx.fillRect(win.x - wr, win.y - wr, wr * 2, wr * 2.4);
    }
  }

  function drawLighthouse() {
    var lh = world.lighthouse;
    var base = project(lh.x, lh.y, lh.z);
    if (!base) return;
    var hgt = 64 * focal / base.d;
    if (hgt < 6) return;
    var wBot = hgt * 0.16, wTop = hgt * 0.10;
    for (var i = 0; i < 4; i++) {
      var y0 = base.y - hgt * i / 4, y1 = base.y - hgt * (i + 1) / 4;
      var w0 = wBot + (wTop - wBot) * i / 4;
      var w1 = wBot + (wTop - wBot) * (i + 1) / 4;
      poly([{ x: base.x - w0, y: y0 }, { x: base.x + w0, y: y0 },
            { x: base.x + w1, y: y1 }, { x: base.x - w1, y: y1 }],
           fogged(i % 2 ? [206, 64, 52] : [248, 244, 232], base.d));
    }
    var lampY = base.y - hgt;
    ctx.fillStyle = '#2c3440';
    ctx.fillRect(base.x - wTop * 1.25, lampY - hgt * 0.07, wTop * 2.5, hgt * 0.07);
    poly([{ x: base.x - wTop * 1.5, y: lampY - hgt * 0.07 },
          { x: base.x + wTop * 1.5, y: lampY - hgt * 0.07 },
          { x: base.x, y: lampY - hgt * 0.20 }], fogged([44, 52, 64], base.d));
    // rotating beam
    var beamAng = time * 0.55;
    var beamLen = hgt * 7;
    var bx = base.x + Math.cos(beamAng) * beamLen;
    var by = lampY + Math.sin(beamAng) * beamLen * 0.16;
    var beam = ctx.createLinearGradient(base.x, lampY, bx, by);
    beam.addColorStop(0, 'rgba(255,240,190,0.34)');
    beam.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = beam;
    poly([{ x: base.x, y: lampY }, { x: bx, y: by - hgt * 0.35 },
          { x: bx, y: by + hgt * 0.35 }], beam);
    var lampGlow = ctx.createRadialGradient(base.x, lampY, 0, base.x, lampY, hgt * 0.5);
    lampGlow.addColorStop(0, 'rgba(255,246,205,0.95)');
    lampGlow.addColorStop(1, 'rgba(255,246,205,0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath(); ctx.arc(base.x, lampY, hgt * 0.5, 0, 6.284); ctx.fill();
  }

  // ---- clouds and gulls ------------------------------------------------
  var cloudList = world.clouds.map(function (c) {
    var dx = c.x - cam.x, dz = c.z - cam.z;
    return { c: c, d2: dx * dx + dz * dz };
  }).sort(function (p, q) { return q.d2 - p.d2; });
  cloudList.forEach(function (item) {
    var c = item.c;
    var p = project(c.x, c.y, c.z);
    if (!p) return;
    var w = c.s * focal / p.d;
    if (w < 14 || p.x < -w || p.x > W + w || p.y < -w || p.y > H + w) return;
    var alpha = Math.max(0.13, 0.60 - p.d / 6400);
    for (var i = 0; i < c.puffs; i++) {
      var off = (i / (c.puffs - 1) - 0.5) * w * 1.15;
      var pr = w * (0.30 - Math.abs(i / (c.puffs - 1) - 0.5) * 0.22);
      var py = p.y + Math.sin(c.seed + i * 2.1) * w * 0.05;
      var grad = ctx.createRadialGradient(p.x + off, py - pr * 0.35, pr * 0.1,
                                          p.x + off, py, pr);
      grad.addColorStop(0, 'rgba(255,244,226,' + alpha + ')');
      grad.addColorStop(0.65, 'rgba(250,205,168,' + alpha * 0.75 + ')');
      grad.addColorStop(1, 'rgba(240,180,150,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(p.x + off, py, pr, pr * 0.52, 0, 0, 6.284);
      ctx.fill();
    }
  });

  // A wheeling flock of gulls over Home Isle.
  ctx.strokeStyle = 'rgba(40,48,60,0.75)';
  ctx.lineWidth = 2;
  for (var gi2 = 0; gi2 < 9; gi2++) {
    var ga = time * 0.14 + gi2 * 0.7;
    var gx3 = -320 + Math.cos(ga) * (190 + gi2 * 26);
    var gz3 = 260 + Math.sin(ga) * (190 + gi2 * 26);
    var gy3 = 240 + Math.sin(time * 0.8 + gi2) * 16;
    var gp2 = project(gx3, gy3, gz3);
    if (!gp2) continue;
    var wing = Math.max(3, 1500 / gp2.d);
    var flap = Math.sin(time * 7 + gi2 * 1.9) * wing * 0.55;
    ctx.beginPath();
    ctx.moveTo(gp2.x - wing, gp2.y - flap);
    ctx.quadraticCurveTo(gp2.x - wing * 0.4, gp2.y + wing * 0.18, gp2.x, gp2.y);
    ctx.quadraticCurveTo(gp2.x + wing * 0.4, gp2.y + wing * 0.18,
                         gp2.x + wing, gp2.y - flap);
    ctx.stroke();
  }

  // ---- parcel rings -----------------------------------------------------
  var ringDraw = world.rings.map(function (r, i) {
    var dx = r.x - cam.x, dz = r.z - cam.z;
    return { r: r, i: i, d2: dx * dx + dz * dz };
  }).sort(function (p, q) { return q.d2 - p.d2; });
  ringDraw.forEach(function (item) {
    drawRing(item.r, item.i);
  });

  function drawRing(ring, index) {
    var isNext = index === st.ringsDone && st.mode !== 'won';
    var done = index < st.ringsDone;
    var rightX = Math.cos(ring.yaw), rightZ = Math.sin(ring.yaw);
    var centre = project(ring.x, ring.y, ring.z);
    if (!centre) return;
    if (isNext) {
      // beacon column so the next delivery point reads from miles away
      var bTop = project(ring.x, ring.y + 300, ring.z);
      var bBot = project(ring.x, Math.max(2, world.heightAt(ring.x, ring.z)), ring.z);
      if (bTop && bBot) {
        var bw = Math.max(3, 5200 / centre.d);
        var bg = ctx.createLinearGradient(0, bTop.y, 0, bBot.y);
        bg.addColorStop(0, 'rgba(255,205,92,0)');
        bg.addColorStop(0.5, 'rgba(255,205,92,0.30)');
        bg.addColorStop(1, 'rgba(255,205,92,0.05)');
        ctx.fillStyle = bg;
        ctx.fillRect(centre.x - bw / 2, bTop.y, bw, bBot.y - bTop.y);
      }
    }
    var pts = [];
    var SEG = 44;
    for (var i = 0; i <= SEG; i++) {
      var a = i / SEG * 6.284;
      var px = ring.x + rightX * Math.cos(a) * ring.r;
      var pz = ring.z + rightZ * Math.cos(a) * ring.r;
      var py = ring.y + Math.sin(a) * ring.r;
      var pp = project(px, py, pz);
      if (!pp) return;
      pts.push(pp);
    }
    var pulse = isNext ? 0.82 + 0.18 * Math.sin(time * 4.2) : 1;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
    ctx.lineJoin = 'round';
    if (isNext) {
      ctx.strokeStyle = 'rgba(255,176,64,' + 0.35 * pulse + ')';
      ctx.lineWidth = Math.max(7, 15000 / centre.d);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,214,110,' + pulse + ')';
      ctx.lineWidth = Math.max(3.5, 7000 / centre.d);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,250,230,0.95)';
      ctx.lineWidth = Math.max(1.6, 2600 / centre.d);
      ctx.stroke();
      // orbiting chevrons marking the gate
      ctx.fillStyle = '#ffd76e';
      for (var k = 0; k < 4; k++) {
        var ca = time * 1.4 + k * 1.571;
        var cpt = pts[Math.floor(((ca % 6.284) / 6.284) * SEG) % SEG];
        var cs = Math.max(4, 5200 / centre.d);
        poly([{ x: cpt.x, y: cpt.y - cs }, { x: cpt.x + cs * 0.7, y: cpt.y + cs * 0.6 },
              { x: cpt.x - cs * 0.7, y: cpt.y + cs * 0.6 }], '#ffd76e');
      }
      // floating parcel at the heart of the hoop
      var ps = Math.max(5, 6500 / centre.d);
      ctx.save();
      ctx.translate(centre.x, centre.y + Math.sin(time * 2.2) * ps * 0.22);
      ctx.rotate(Math.sin(time * 1.3) * 0.14);
      ctx.fillStyle = '#c98d54';
      ctx.fillRect(-ps, -ps * 0.78, ps * 2, ps * 1.56);
      ctx.fillStyle = '#a96f3c';
      ctx.fillRect(-ps, -ps * 0.14, ps * 2, ps * 0.28);
      ctx.fillRect(-ps * 0.14, -ps * 0.78, ps * 0.28, ps * 1.56);
      ctx.fillStyle = '#fff6e0';
      ctx.fillRect(ps * 0.28, -ps * 0.58, ps * 0.52, ps * 0.4);
      ctx.restore();
    } else if (done) {
      ctx.strokeStyle = 'rgba(120,230,160,0.30)';
      ctx.lineWidth = Math.max(2, 4200 / centre.d);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(110,220,235,0.55)';
      ctx.lineWidth = Math.max(2.4, 5200 / centre.d);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(220,250,255,0.5)';
      ctx.lineWidth = Math.max(1.2, 2000 / centre.d);
      ctx.stroke();
    }
  }

  // Warm dusk wash over the whole scene.
  var wash = ctx.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, 'rgba(70,90,140,0.10)');
  wash.addColorStop(0.62, 'rgba(255,170,90,0.05)');
  wash.addColorStop(1, 'rgba(90,50,60,0.16)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
  if (st.flash > 0) {
    ctx.fillStyle = 'rgba(255,240,200,' + Math.min(0.5, st.flash) + ')';
    ctx.fillRect(0, 0, W, H);
  }
  if (st.hurt > 0) {
    var vg = ctx.createRadialGradient(cx, cy, H * 0.32, cx, cy, H * 0.78);
    vg.addColorStop(0, 'rgba(200,40,30,0)');
    vg.addColorStop(1, 'rgba(200,40,30,' + Math.min(0.55, st.hurt) + ')');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  GP.drawAircraft(ctx, W, H, st, time);
  GP.drawHud(ctx, W, H, st, world, time, project);
  GP.drawOverlays(ctx, W, H, st, time);
};
