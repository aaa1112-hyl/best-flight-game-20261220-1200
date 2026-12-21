// Gullwing Post — the aeroplane herself: a cream-and-crimson high-wing
// mailplane drawn from behind in chase view (spinning prop, gull wing,
// parcel crate strapped aft), and her lit cockpit with working gauges.
'use strict';
var GP = window.GP = window.GP || {};

function gpRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
GP.roundRect = gpRoundRect;

GP.drawAircraft = function (ctx, W, H, st, time) {
  if (st.cam === 'cockpit') {
    drawCockpit(ctx, W, H, st, time);
  } else {
    drawChasePlane(ctx, W, H, st, time);
  }
};

function drawChasePlane(ctx, W, H, st, time) {
  var plane = st.plane;
  var s = H / 720;                       // design scale
  var px = W / 2;
  var py = H * 0.635 + Math.sin(time * 2.1) * 3 * s - plane.pitch * 46 * s;
  var wingSpan = 372 * s;
  var bodyLen = 196 * s;

  // Slipstream streaks when boosting or diving fast.
  if (st.boosting || plane.speed > 74) {
    ctx.strokeStyle = 'rgba(255,250,235,0.35)';
    ctx.lineWidth = 2 * s;
    for (var i = 0; i < 14; i++) {
      var ang = i / 14 * 6.284 + 0.22;
      var r0 = (150 + (i % 4) * 46) * s;
      var r1 = r0 + (60 + plane.speed) * s;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(ang) * r0, py - 40 * s + Math.sin(ang) * r0 * 0.62);
      ctx.lineTo(px + Math.cos(ang) * r1, py - 40 * s + Math.sin(ang) * r1 * 0.62);
      ctx.stroke();
    }
  }

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(plane.roll * 0.52);
  ctx.scale(1, 1 - Math.abs(plane.pitch) * 0.12);

  var cream = '#f6ead2', creamShade = '#e2cda6', crimson = '#b8323c';
  var crimsonDark = '#8e2430', teal = '#1f6f78', ink = '#26313d';

  // Tailplane and fin (nearest the camera, drawn first).
  ctx.fillStyle = crimson;
  ctx.beginPath();
  ctx.moveTo(-104 * s, 58 * s);
  ctx.quadraticCurveTo(-108 * s, 40 * s, -78 * s, 38 * s);
  ctx.lineTo(-16 * s, 46 * s);
  ctx.lineTo(16 * s, 46 * s);
  ctx.lineTo(78 * s, 38 * s);
  ctx.quadraticCurveTo(108 * s, 40 * s, 104 * s, 58 * s);
  ctx.quadraticCurveTo(60 * s, 70 * s, 0, 68 * s);
  ctx.quadraticCurveTo(-60 * s, 70 * s, -104 * s, 58 * s);
  ctx.fill();
  ctx.fillStyle = cream;
  ctx.fillRect(-104 * s, 52 * s, 208 * s, 5 * s);

  // Fuselage: tapered body running away from the viewer.
  var bodyGrad = ctx.createLinearGradient(-34 * s, 0, 34 * s, 0);
  bodyGrad.addColorStop(0, creamShade);
  bodyGrad.addColorStop(0.42, cream);
  bodyGrad.addColorStop(0.72, '#fff8e8');
  bodyGrad.addColorStop(1, creamShade);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-15 * s, 66 * s);
  ctx.quadraticCurveTo(-34 * s, 6 * s, -30 * s, -52 * s);
  ctx.quadraticCurveTo(-27 * s, -104 * s, -13 * s, -bodyLen * 0.72);
  ctx.quadraticCurveTo(0, -bodyLen * 0.80, 13 * s, -bodyLen * 0.72);
  ctx.quadraticCurveTo(27 * s, -104 * s, 30 * s, -52 * s);
  ctx.quadraticCurveTo(34 * s, 6 * s, 15 * s, 66 * s);
  ctx.quadraticCurveTo(0, 76 * s, -15 * s, 66 * s);
  ctx.fill();
  // Crimson cheatline down each flank.
  ctx.strokeStyle = crimson;
  ctx.lineWidth = 6 * s;
  ctx.beginPath();
  ctx.moveTo(-29 * s, -30 * s);
  ctx.quadraticCurveTo(-31 * s, 18 * s, -16 * s, 62 * s);
  ctx.moveTo(29 * s, -30 * s);
  ctx.quadraticCurveTo(31 * s, 18 * s, 16 * s, 62 * s);
  ctx.stroke();

  // Vertical fin with the post horn roundel.
  ctx.fillStyle = crimson;
  ctx.beginPath();
  ctx.moveTo(-7 * s, 66 * s);
  ctx.quadraticCurveTo(-9 * s, 6 * s, -4 * s, -16 * s);
  ctx.quadraticCurveTo(0, -24 * s, 4 * s, -16 * s);
  ctx.quadraticCurveTo(9 * s, 6 * s, 7 * s, 66 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.arc(0, 22 * s, 10 * s, 0, 6.284);
  ctx.fill();
  ctx.fillStyle = teal;
  ctx.font = 'bold ' + Math.round(13 * s) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('G', 0, 23 * s);

  // Parcel crate strapped behind the cabin.
  ctx.save();
  ctx.translate(0, 30 * s);
  ctx.rotate(Math.sin(time * 9) * 0.012);
  ctx.fillStyle = '#c98d54';
  gpRoundRect(ctx, -21 * s, -15 * s, 42 * s, 30 * s, 3 * s);
  ctx.fill();
  ctx.fillStyle = '#a96f3c';
  ctx.fillRect(-21 * s, -3 * s, 42 * s, 6 * s);
  ctx.fillRect(-3 * s, -15 * s, 6 * s, 30 * s);
  ctx.fillStyle = '#fff6e0';
  ctx.fillRect(6 * s, -11 * s, 12 * s, 9 * s);
  ctx.strokeStyle = crimson;
  ctx.lineWidth = 1.6 * s;
  ctx.strokeRect(6 * s, -11 * s, 12 * s, 9 * s);
  ctx.restore();

  // Gull wing: cranked centre section, long tapered outer panels.
  function wingPanel(side) {
    var tipX = side * wingSpan / 2;
    var grad = ctx.createLinearGradient(0, -96 * s, 0, -46 * s);
    grad.addColorStop(0, '#fff6e2');
    grad.addColorStop(0.55, cream);
    grad.addColorStop(1, creamShade);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 8 * s, -88 * s);
    ctx.lineTo(side * 62 * s, -98 * s);              // raised centre section
    ctx.quadraticCurveTo(side * 150 * s, -92 * s, tipX, -70 * s);
    ctx.quadraticCurveTo(tipX + side * 6 * s, -58 * s, tipX - side * 14 * s, -54 * s);
    ctx.lineTo(side * 58 * s, -52 * s);
    ctx.lineTo(side * 8 * s, -56 * s);
    ctx.closePath();
    ctx.fill();
    // crimson tip band and aileron hinge line
    ctx.fillStyle = crimson;
    ctx.beginPath();
    ctx.moveTo(side * (wingSpan / 2 - 44 * s), -76 * s);
    ctx.lineTo(tipX, -70 * s);
    ctx.quadraticCurveTo(tipX + side * 6 * s, -58 * s, tipX - side * 14 * s, -54 * s);
    ctx.lineTo(side * (wingSpan / 2 - 52 * s), -56 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,50,0.45)';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(side * 70 * s, -64 * s);
    ctx.lineTo(side * (wingSpan / 2 - 58 * s), -60 * s);
    ctx.stroke();
    // roundel
    ctx.fillStyle = teal;
    ctx.beginPath();
    ctx.ellipse(side * 118 * s, -74 * s, 17 * s, 8.5 * s, side * -0.05, 0, 6.284);
    ctx.fill();
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.ellipse(side * 118 * s, -74 * s, 10 * s, 5 * s, side * -0.05, 0, 6.284);
    ctx.fill();
    ctx.fillStyle = crimson;
    ctx.beginPath();
    ctx.ellipse(side * 118 * s, -74 * s, 4.6 * s, 2.4 * s, side * -0.05, 0, 6.284);
    ctx.fill();
    // strut down to the fuselage
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.4 * s;
    ctx.beginPath();
    ctx.moveTo(side * 96 * s, -60 * s);
    ctx.lineTo(side * 24 * s, -6 * s);
    ctx.stroke();
  }
  wingPanel(-1);
  wingPanel(1);

  // Canopy glass with a sky reflection.
  var glass = ctx.createLinearGradient(-20 * s, -120 * s, 20 * s, -60 * s);
  glass.addColorStop(0, '#9fd4e8');
  glass.addColorStop(0.45, '#3d7ea6');
  glass.addColorStop(1, '#1d4258');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-19 * s, -58 * s);
  ctx.quadraticCurveTo(-21 * s, -104 * s, -9 * s, -122 * s);
  ctx.quadraticCurveTo(0, -128 * s, 9 * s, -122 * s);
  ctx.quadraticCurveTo(21 * s, -104 * s, 19 * s, -58 * s);
  ctx.quadraticCurveTo(0, -50 * s, -19 * s, -58 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(-11 * s, -112 * s);
  ctx.quadraticCurveTo(-14 * s, -84 * s, -10 * s, -66 * s);
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(0, -126 * s);
  ctx.lineTo(0, -54 * s);
  ctx.stroke();

  // Fixed gear: spatted wheels either side.
  [-1, 1].forEach(function (side) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(side * 18 * s, -34 * s);
    ctx.lineTo(side * 42 * s, 6 * s);
    ctx.stroke();
    ctx.fillStyle = crimsonDark;
    ctx.beginPath();
    ctx.ellipse(side * 46 * s, 12 * s, 11 * s, 19 * s, side * 0.16, 0, 6.284);
    ctx.fill();
    ctx.fillStyle = '#1c222b';
    ctx.beginPath();
    ctx.ellipse(side * 46 * s, 24 * s, 9 * s, 11 * s, side * 0.16, 0, 6.284);
    ctx.fill();
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.arc(side * 46 * s, 24 * s, 3.6 * s, 0, 6.284);
    ctx.fill();
  });

  // Propeller: blurred disc, two ghost blades, spinner.
  var propY = -bodyLen * 0.80;
  ctx.fillStyle = 'rgba(40,44,52,0.20)';
  ctx.beginPath();
  ctx.ellipse(0, propY, 66 * s, 17 * s, 0, 0, 6.284);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,44,52,0.38)';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.ellipse(0, propY, 66 * s, 17 * s, 0, 0, 6.284);
  ctx.stroke();
  for (var b = 0; b < 2; b++) {
    var ba = st.propAngle + b * 3.142;
    ctx.strokeStyle = 'rgba(52,40,30,0.55)';
    ctx.lineWidth = 7 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(ba) * 8 * s, propY + Math.sin(ba) * 3 * s);
    ctx.lineTo(Math.cos(ba) * 62 * s, propY + Math.sin(ba) * 15.5 * s);
    ctx.stroke();
  }
  ctx.fillStyle = crimson;
  ctx.beginPath();
  ctx.ellipse(0, propY, 10 * s, 8 * s, 0, 0, 6.284);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.ellipse(-3 * s, propY - 3 * s, 3.4 * s, 2.2 * s, -0.5, 0, 6.284);
  ctx.fill();

  // Navigation lights: port red, starboard green, tail white.
  function navLight(x, y, colour) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, 15 * s);
    g.addColorStop(0, colour);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 15 * s, 0, 6.284); ctx.fill();
  }
  navLight(-wingSpan / 2, -62 * s, 'rgba(255,70,60,0.9)');
  navLight(wingSpan / 2, -62 * s, 'rgba(70,255,150,0.9)');
  if (Math.sin(time * 5.2) > 0.55) navLight(0, 68 * s, 'rgba(255,255,255,0.95)');

  ctx.restore();
}

function drawCockpit(ctx, W, H, st, time) {
  var plane = st.plane;
  var s = H / 720;

  // Nose and prop disc ahead of the windscreen.
  ctx.fillStyle = 'rgba(40,44,52,0.13)';
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.60, 122 * s, 122 * s, 0, 0, 6.284);
  ctx.fill();
  for (var b = 0; b < 2; b++) {
    var ba = st.propAngle + b * 3.142;
    ctx.strokeStyle = 'rgba(52,40,30,0.34)';
    ctx.lineWidth = 9 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W / 2 + Math.cos(ba) * 16 * s, H * 0.60 + Math.sin(ba) * 16 * s);
    ctx.lineTo(W / 2 + Math.cos(ba) * 116 * s, H * 0.60 + Math.sin(ba) * 116 * s);
    ctx.stroke();
  }
  var noseGrad = ctx.createLinearGradient(W / 2 - 90 * s, 0, W / 2 + 90 * s, 0);
  noseGrad.addColorStop(0, '#c9ae84');
  noseGrad.addColorStop(0.5, '#f6ead2');
  noseGrad.addColorStop(1, '#c9ae84');
  ctx.fillStyle = noseGrad;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 96 * s, H);
  ctx.quadraticCurveTo(W / 2 - 62 * s, H * 0.68, W / 2 - 26 * s, H * 0.615);
  ctx.quadraticCurveTo(W / 2, H * 0.585, W / 2 + 26 * s, H * 0.615);
  ctx.quadraticCurveTo(W / 2 + 62 * s, H * 0.68, W / 2 + 96 * s, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b8323c';
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.60, 17 * s, 15 * s, 0, 0, 6.284);
  ctx.fill();

  // Windscreen pillars and glareshield.
  ctx.fillStyle = '#232a33';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(42 * s, 0);
  ctx.lineTo(104 * s, H * 0.72); ctx.lineTo(0, H * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, 0); ctx.lineTo(W - 42 * s, 0);
  ctx.lineTo(W - 104 * s, H * 0.72); ctx.lineTo(W, H * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, W, 30 * s);

  // Instrument panel: dark crackle finish, amber-lit gauges.
  var panelY = H * 0.735;
  var panelGrad = ctx.createLinearGradient(0, panelY, 0, H);
  panelGrad.addColorStop(0, '#39424e');
  panelGrad.addColorStop(0.12, '#272f39');
  panelGrad.addColorStop(1, '#161c23');
  ctx.fillStyle = panelGrad;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, panelY + 42 * s);
  ctx.quadraticCurveTo(W / 2, panelY - 58 * s, W, panelY + 42 * s);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.35)';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(0, panelY + 42 * s);
  ctx.quadraticCurveTo(W / 2, panelY - 58 * s, W, panelY + 42 * s);
  ctx.stroke();
  // rivets
  ctx.fillStyle = 'rgba(220,225,235,0.5)';
  for (var rv = 0; rv < 18; rv++) {
    var rx = (rv + 0.5) / 18 * W;
    var ry = panelY + 30 * s - Math.sin(rv / 17 * 3.142) * 44 * s;
    ctx.beginPath(); ctx.arc(rx, ry, 2.2 * s, 0, 6.284); ctx.fill();
  }

  var altFt = Math.max(0, plane.y * 3.281);
  var spdKt = plane.speed * 1.944;
  var hdgDeg = ((plane.heading * 57.296) % 360 + 360) % 360;
  var vsiFpm = plane.vy * 196.85;
  gauge(ctx, W * 0.30, H * 0.855, 56 * s, 'AIRSPEED', 'knots',
        spdKt / 160, Math.round(spdKt), s);
  gauge(ctx, W * 0.415, H * 0.845, 60 * s, 'ALTITUDE', 'feet',
        (altFt % 1000) / 1000, Math.round(altFt), s);
  attitudeBall(ctx, W * 0.535, H * 0.845, 62 * s, plane, s);
  gauge(ctx, W * 0.655, H * 0.845, 60 * s, 'HEADING', 'degrees',
        hdgDeg / 360, Math.round(hdgDeg), s);
  gauge(ctx, W * 0.77, H * 0.855, 56 * s, 'CLIMB', 'ft / min',
        0.5 + Math.max(-1, Math.min(1, vsiFpm / 2000)) / 2,
        Math.round(vsiFpm), s);
  gauge(ctx, W * 0.175, H * 0.875, 44 * s, 'FUEL', 'gallons',
        st.fuel / 100, Math.round(st.fuel), s);
  gauge(ctx, W * 0.885, H * 0.875, 44 * s, 'THROTTLE', 'percent',
        plane.throttle, Math.round(plane.throttle * 100), s);

  // The yoke, turning with your bank. The maker's placard is drawn
  // after it (below) so the yoke cannot cover the lettering.
  ctx.save();
  ctx.translate(W / 2, H * 1.02);
  ctx.rotate(plane.roll * 0.8);
  ctx.strokeStyle = '#10151c';
  ctx.lineWidth = 13 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-118 * s, -34 * s);
  ctx.quadraticCurveTo(-60 * s, -74 * s, 0, -70 * s);
  ctx.quadraticCurveTo(60 * s, -74 * s, 118 * s, -34 * s);
  ctx.stroke();
  ctx.strokeStyle = '#2c3644';
  ctx.lineWidth = 5 * s;
  ctx.beginPath();
  ctx.moveTo(-118 * s, -37 * s);
  ctx.quadraticCurveTo(-60 * s, -77 * s, 0, -73 * s);
  ctx.quadraticCurveTo(60 * s, -77 * s, 118 * s, -37 * s);
  ctx.stroke();
  ctx.restore();

  // Maker's placard, fully inside the frame and clear of the yoke arc.
  ctx.fillStyle = '#c9a24d';
  gpRoundRect(ctx, W / 2 - 92 * s, H - 34 * s, 184 * s, 26 * s, 5 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(58,44,20,0.65)';
  ctx.lineWidth = 1.4 * s;
  ctx.stroke();
  ctx.fillStyle = '#3a2c14';
  ctx.font = 'bold ' + Math.round(15 * s) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GULLWING POST · No. 7', W / 2, H - 20 * s);
}

function gauge(ctx, x, y, r, label, unit, frac, value, s) {
  frac = Math.max(0, Math.min(1, frac));
  ctx.fillStyle = '#0d1117';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.284); ctx.fill();
  ctx.strokeStyle = '#8d97a5';
  ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.284); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,196,110,0.85)';
  ctx.lineWidth = 2 * s;
  for (var i = 0; i <= 10; i++) {
    var a = 2.356 + i / 10 * 4.712;      // 270-degree sweep
    var inner = i % 5 === 0 ? r * 0.76 : r * 0.84;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
    ctx.lineTo(x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93);
    ctx.stroke();
  }
  var na = 2.356 + frac * 4.712;
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 3.4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(na) * r * 0.16, y - Math.sin(na) * r * 0.16);
  ctx.lineTo(x + Math.cos(na) * r * 0.80, y + Math.sin(na) * r * 0.80);
  ctx.stroke();
  ctx.fillStyle = '#e8edf4';
  ctx.beginPath(); ctx.arc(x, y, r * 0.10, 0, 6.284); ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold ' + Math.round(r * 0.30) + 'px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value), x, y + r * 0.42);
  ctx.fillStyle = 'rgba(235,240,248,0.85)';
  ctx.font = 'bold ' + Math.round(Math.max(8, r * 0.19)) + 'px "Segoe UI", sans-serif';
  ctx.fillText(label, x, y - r * 0.44);
  ctx.fillStyle = 'rgba(200,210,225,0.6)';
  ctx.font = Math.round(Math.max(7, r * 0.16)) + 'px "Segoe UI", sans-serif';
  ctx.fillText(unit, x, y + r * 0.68);
}

function attitudeBall(ctx, x, y, r, plane, s) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.284); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-plane.roll);
  var pitchOff = plane.pitch * r * 1.5;
  ctx.fillStyle = '#4d84b8';
  ctx.fillRect(-r * 1.4, -r * 1.4 + pitchOff, r * 2.8, r * 1.4);
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(-r * 1.4, pitchOff, r * 2.8, r * 1.4);
  ctx.fillStyle = '#f2f5f9';
  ctx.fillRect(-r * 1.4, pitchOff - 1.5 * s, r * 2.8, 3 * s);
  ctx.restore();
  ctx.strokeStyle = '#8d97a5';
  ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.284); ctx.stroke();
  // fixed aircraft symbol
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.62, y);
  ctx.lineTo(x - r * 0.20, y);
  ctx.lineTo(x - r * 0.20, y + r * 0.16);
  ctx.moveTo(x + r * 0.62, y);
  ctx.lineTo(x + r * 0.20, y);
  ctx.lineTo(x + r * 0.20, y + r * 0.16);
  ctx.stroke();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.arc(x, y, 3.4 * s, 0, 6.284); ctx.fill();
  ctx.fillStyle = 'rgba(235,240,248,0.85)';
  ctx.font = 'bold ' + Math.round(Math.max(8, r * 0.19)) + 'px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', x, y - r * 0.72);
}
