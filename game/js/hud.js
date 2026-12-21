// Gullwing Post — heads-up display and screens: compass tape, flight
// data blocks, score and parcel tally, fuel/hull/throttle bars, the
// reef minimap, target arrow, plus title, pause, help and result cards.
'use strict';
var GP = window.GP = window.GP || {};

function hudPanel(ctx, x, y, w, h, r) {
  GP.roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = 'rgba(14,24,36,0.58)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.40)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}
function hudText(ctx, text, x, y, size, colour, align, weight) {
  ctx.fillStyle = colour;
  ctx.font = (weight || 'bold') + ' ' + Math.round(size) +
             'px "Segoe UI", "Trebuchet MS", sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  var m = Math.floor(sec / 60), s = sec % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}
GP.fmtTime = fmtTime;

// Target label on a dark pill, so it stays readable over a bright hoop,
// pale terrain or the plane herself instead of vanishing into the scene.
function hudTargetLabel(ctx, text, x, y, s) {
  ctx.font = 'bold ' + Math.round(16 * s) +
             'px "Segoe UI", "Trebuchet MS", sans-serif';
  var w = ctx.measureText(text).width + 22 * s;
  hudPanel(ctx, x - w / 2, y - 15 * s, w, 30 * s, 15 * s);
  hudText(ctx, text, x, y + 1 * s, 16 * s, '#fff2d8', 'center');
}

GP.drawHud = function (ctx, W, H, st, world, time, project) {
  if (st.mode === 'title') return;
  var s = H / 720;
  var plane = st.plane;
  var altFt = Math.max(0, Math.round(plane.y * 3.281));
  var spdKt = Math.round(plane.speed * 1.944);
  var hdg = Math.round(((plane.heading * 57.296) % 360 + 360) % 360);
  var vsi = Math.round(plane.vy * 196.85 / 10) * 10;

  // ---- compass tape, top centre --------------------------------------
  var tapeW = 430 * s, tapeX = W / 2 - tapeW / 2, tapeY = 16 * s;
  hudPanel(ctx, tapeX, tapeY, tapeW, 46 * s, 10 * s);
  ctx.save();
  GP.roundRect(ctx, tapeX + 4, tapeY + 4, tapeW - 8, 38 * s, 8 * s);
  ctx.clip();
  var pxPerDeg = tapeW / 110;
  var firstDeg = Math.floor((hdg - 70) / 5) * 5;
  for (var absDeg = firstDeg; absDeg <= hdg + 70; absDeg += 5) {
    var d = absDeg - hdg;
    var deg = ((absDeg % 360) + 360) % 360;
    var x = W / 2 + d * pxPerDeg;
    var major = deg % 30 === 0;
    ctx.strokeStyle = major ? '#ffd9a0' : 'rgba(220,232,245,0.55)';
    ctx.lineWidth = major ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, tapeY + 8 * s);
    ctx.lineTo(x, tapeY + (major ? 22 : 16) * s);
    ctx.stroke();
    if (major) {
      var label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S'
                : deg === 270 ? 'W' : String(deg / 10);
      hudText(ctx, label, x, tapeY + 34 * s, 15 * s,
              deg % 90 === 0 ? '#ffb84d' : '#e8f0f8', 'center');
    }
  }
  // target bearing bug on the tape
  if (st.target) {
    var tHdg = Math.atan2(st.target.x - plane.x, -(st.target.z - plane.z)) * 57.296;
    var rel = ((tHdg - hdg + 540) % 360) - 180;
    if (Math.abs(rel) < 54) {
      var bx = W / 2 + rel * pxPerDeg;
      ctx.fillStyle = '#ffd76e';
      ctx.beginPath();
      ctx.moveTo(bx, tapeY + 44 * s);
      ctx.lineTo(bx - 7 * s, tapeY + 32 * s);
      ctx.lineTo(bx + 7 * s, tapeY + 32 * s);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath();
  ctx.moveTo(W / 2, tapeY + 2 * s);
  ctx.lineTo(W / 2 - 8 * s, tapeY - 8 * s);
  ctx.lineTo(W / 2 + 8 * s, tapeY - 8 * s);
  ctx.closePath(); ctx.fill();
  hudPanel(ctx, W / 2 - 52 * s, tapeY + 50 * s, 104 * s, 26 * s, 13 * s);
  hudText(ctx, 'HDG ' + ('00' + hdg).slice(-3) + '°', W / 2, tapeY + 64 * s,
          16 * s, '#fff2d8', 'center');

  // ---- score and parcels, top left ------------------------------------
  hudPanel(ctx, 16 * s, 16 * s, 252 * s, 104 * s, 12 * s);
  hudText(ctx, 'SCORE', 32 * s, 38 * s, 14 * s, '#ffd9a0');
  hudText(ctx, st.score.toLocaleString('en-US'), 32 * s, 68 * s, 34 * s, '#ffffff');
  for (var i = 0; i < st.ringsTotal; i++) {
    var rx = 40 * s + i * 27 * s, ry = 100 * s;
    ctx.beginPath();
    ctx.arc(rx, ry, 10 * s, 0, 6.284);
    if (i < st.ringsDone) {
      ctx.fillStyle = '#7ee2a0'; ctx.fill();
      ctx.strokeStyle = '#d8ffe4'; ctx.lineWidth = 2; ctx.stroke();
      hudText(ctx, '✓', rx, ry + 1, 13 * s, '#12351f', 'center');
    } else if (i === st.ringsDone) {
      ctx.strokeStyle = '#ffd76e'; ctx.lineWidth = 3.4; ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(150,220,235,0.65)'; ctx.lineWidth = 2.4; ctx.stroke();
    }
  }
  if (st.combo >= 2) {
    // A streak count, not a multiplier: the bonus is +100 per extra
    // clean hoop, so say "in a row" rather than "×N".
    hudText(ctx, st.combo + ' CLEAN IN A ROW', 196 * s, 40 * s, 15 * s, '#ffb84d', 'center');
  }

  // ---- clock and minimap, top right ------------------------------------
  hudPanel(ctx, W - 196 * s, 16 * s, 180 * s, 74 * s, 12 * s);
  hudText(ctx, st.ringsDone >= st.ringsTotal ? 'LAND AT HOME' : 'DELIVERY TIME',
          W - 106 * s, 36 * s, 13 * s, '#ffd9a0', 'center');
  hudText(ctx, fmtTime(st.timeLeft), W - 106 * s, 66 * s, 32 * s,
          st.timeLeft < 45 ? '#ff8a7a' : '#ffffff', 'center');
  drawMinimap(ctx, W - 106 * s, 184 * s, 76 * s, st, world, s);

  // ---- flight data blocks, bottom left (cockpit gauges cover these) -----
  var blocks = st.cam === 'cockpit' ? [] : [
    ['ALT', altFt.toLocaleString('en-US'), 'ft'],
    ['SPD', String(spdKt), 'kt'],
    ['V/S', (vsi > 0 ? '+' : '') + vsi.toLocaleString('en-US'), 'fpm']
  ];
  blocks.forEach(function (b, i) {
    var bx = 16 * s, by = H - (196 - i * 62) * s;
    hudPanel(ctx, bx, by, 176 * s, 54 * s, 10 * s);
    hudText(ctx, b[0], bx + 14 * s, by + 27 * s, 15 * s, '#ffd9a0');
    hudText(ctx, b[1], bx + 122 * s, by + 27 * s, 25 * s, '#ffffff', 'right');
    hudText(ctx, b[2], bx + 130 * s, by + 30 * s, 13 * s, '#bcd2e6');
  });

  // ---- throttle / fuel / hull bars, bottom right ------------------------
  var bars = st.cam === 'cockpit' ? [] : [
    ['THROTTLE', plane.throttle, '#7ec8e8'],
    ['FUEL', st.fuel / 100, st.fuel < 22 ? '#ff8a7a' : '#ffd76e'],
    ['HULL', st.hull / 100, st.hull < 35 ? '#ff8a7a' : '#7ee2a0']
  ];
  bars.forEach(function (b, i) {
    var bx = W - 236 * s, by = H - (150 - i * 44) * s;
    hudPanel(ctx, bx, by, 220 * s, 36 * s, 9 * s);
    hudText(ctx, b[0], bx + 12 * s, by + 18 * s, 13 * s, '#ffd9a0');
    var trackX = bx + 92 * s, trackW = 112 * s;
    GP.roundRect(ctx, trackX, by + 11 * s, trackW, 14 * s, 7 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    GP.roundRect(ctx, trackX, by + 11 * s,
                 Math.max(8 * s, trackW * Math.max(0, Math.min(1, b[1]))),
                 14 * s, 7 * s);
    ctx.fillStyle = b[2];
    ctx.fill();
  });
  // wind readout
  var windKt = Math.round(Math.abs(st.wind) * 1.944);
  var windY = st.cam === 'cockpit' ? 282 * s : H - 160 * s;
  hudText(ctx, 'WIND ' + (st.wind >= 0 ? '→' : '←') + ' ' + windKt + ' kt',
          W - 126 * s, windY, 15 * s,
          windKt > 14 ? '#ffb84d' : '#cfe0ef', 'center');
  if (st.boosting) {
    hudText(ctx, 'BOOST', W - 126 * s, windY - 22 * s, 16 * s, '#ffd76e', 'center');
  }

  // ---- target marker / off-screen arrow ----------------------------------
  if (st.target && (st.mode === 'playing' || st.mode === 'paused')) {
    var tp = project(st.target.x, st.target.y, st.target.z);
    var dist = Math.round(Math.hypot(st.target.x - plane.x,
                                     st.target.y - plane.y,
                                     st.target.z - plane.z));
    var distLabel = st.target.label + ' · ' +
      (dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : dist + ' m');
    if (tp && tp.x > 70 && tp.x < W - 70 && tp.y > 90 && tp.y < H - 90) {
      ctx.strokeStyle = 'rgba(255,215,110,0.9)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(tp.x, tp.y - 20 * s);
      ctx.lineTo(tp.x + 15 * s, tp.y);
      ctx.lineTo(tp.x, tp.y + 20 * s);
      ctx.lineTo(tp.x - 15 * s, tp.y);
      ctx.closePath(); ctx.stroke();
      hudTargetLabel(ctx, distLabel, tp.x, tp.y + 56 * s, s);
    } else {
      var bearing = Math.atan2(st.target.x - plane.x,
                               -(st.target.z - plane.z));
      var relB = bearing - plane.heading;
      while (relB > 3.142) relB -= 6.284;
      while (relB < -3.142) relB += 6.284;
      var ax = W / 2 + Math.sin(relB) * W * 0.40;
      var ay = H * 0.42 - Math.cos(relB) * H * 0.20 +
               (st.target.y - plane.y) * -0.12 * s;
      ay = Math.max(110 * s, Math.min(H - 130 * s, ay));
      ax = Math.max(70 * s, Math.min(W - 70 * s, ax));
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(relB);
      ctx.fillStyle = '#ffd76e';
      ctx.beginPath();
      ctx.moveTo(0, -26 * s);
      ctx.lineTo(17 * s, 14 * s);
      ctx.lineTo(0, 5 * s);
      ctx.lineTo(-17 * s, 14 * s);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      hudTargetLabel(ctx, distLabel, ax, ay + 46 * s, s);
    }
  }

  // ---- centre messages and warnings --------------------------------------
  if (st.message && st.messageT > 0) {
    var alpha = Math.min(1, st.messageT / 0.45);
    ctx.globalAlpha = alpha;
    hudText(ctx, st.message, W / 2, H * 0.205, 38 * s, '#fff6de', 'center');
    if (st.messageSub) {
      hudText(ctx, st.messageSub, W / 2, H * 0.205 + 40 * s, 20 * s,
              '#ffd9a0', 'center');
    }
    ctx.globalAlpha = 1;
  }
  if (st.warning && Math.sin(time * 7) > -0.25) {
    hudText(ctx, '⚠ ' + st.warning, W / 2, H * 0.70, 26 * s, '#ff9a86', 'center');
  }
  // subtle centre sight
  ctx.strokeStyle = 'rgba(255,246,222,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(W / 2, H * 0.46, 13 * s, 0, 6.284);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 22 * s, H * 0.46); ctx.lineTo(W / 2 - 15 * s, H * 0.46);
  ctx.moveTo(W / 2 + 15 * s, H * 0.46); ctx.lineTo(W / 2 + 22 * s, H * 0.46);
  ctx.stroke();
};

function drawMinimap(ctx, cx, cy, r, st, world, s) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 6.284);
  ctx.fillStyle = 'rgba(16,52,76,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r - 2, 0, 6.284); ctx.clip();
  var scale = r / 3900;
  world.islands.forEach(function (isle) {
    ctx.beginPath();
    ctx.arc(cx + isle.x * scale, cy + isle.z * scale,
            Math.max(3, isle.r * 0.52 * scale), 0, 6.284);
    ctx.fillStyle = 'rgba(96,166,96,0.85)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + isle.x * scale, cy + isle.z * scale,
            Math.max(1.6, isle.r * 0.30 * scale), 0, 6.284);
    ctx.fillStyle = 'rgba(140,190,110,0.9)';
    ctx.fill();
  });
  // home runway
  ctx.strokeStyle = '#f2e8d0';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx + world.runway.x * scale, cy + world.runway.zFar * scale);
  ctx.lineTo(cx + world.runway.x * scale, cy + world.runway.zNear * scale);
  ctx.stroke();
  world.rings.forEach(function (ring, i) {
    ctx.beginPath();
    ctx.arc(cx + ring.x * scale, cy + ring.z * scale, i === st.ringsDone ? 5 * s : 3.4 * s, 0, 6.284);
    ctx.fillStyle = i < st.ringsDone ? '#7ee2a0'
                  : i === st.ringsDone ? '#ffd76e' : 'rgba(140,220,235,0.9)';
    ctx.fill();
  });
  // the plane, nose up the map by heading
  ctx.save();
  ctx.translate(cx + st.plane.x * scale, cy + st.plane.z * scale);
  ctx.rotate(st.plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -9 * s);
  ctx.lineTo(6 * s, 7 * s);
  ctx.lineTo(0, 3.4 * s);
  ctx.lineTo(-6 * s, 7 * s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  hudText(ctx, 'N', cx, cy - r + 13 * s, 14 * s, '#ffd9a0', 'center');
}

// ---- screens ---------------------------------------------------------------
GP.drawOverlays = function (ctx, W, H, st, time) {
  var s = H / 720;
  if (st.mode === 'title') drawTitle(ctx, W, H, st, time, s);
  else if (st.mode === 'paused') drawCard(ctx, W, H, s, 'PAUSED',
    ['The post waits for no one — but it will wait for you.'],
    'P or Enter to fly on · R to restart the run');
  else if (st.help && st.mode === 'playing') drawHelp(ctx, W, H, s);
  else if (st.mode === 'won' || st.mode === 'lost') drawResult(ctx, W, H, st, s);
};

function drawTitle(ctx, W, H, st, time, s) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(30,20,40,0.65)';
  ctx.shadowBlur = 18 * s;
  ctx.shadowOffsetY = 4 * s;
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold ' + Math.round(86 * s) + 'px Georgia, "Times New Roman", serif';
  ctx.fillText('GULLWING POST', W / 2, H * 0.145);
  ctx.shadowBlur = 10 * s;
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'italic bold ' + Math.round(30 * s) + 'px Georgia, serif';
  ctx.fillText('— the Lantern Reef run —', W / 2, H * 0.225);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  var panelW = Math.min(880 * s, W * 0.92);
  var panelX = W / 2 - panelW / 2, panelY = H * 0.655;
  hudPanel(ctx, panelX, panelY, panelW, 222 * s, 16 * s);
  hudText(ctx, 'Eight parcels, eight glowing hoops, one dusk landing.',
          W / 2, panelY + 30 * s, 21 * s, '#ffffff', 'center');
  hudText(ctx, 'Thread every ring in order, mind fuel, hull and the clock,',
          W / 2, panelY + 58 * s, 18 * s, '#d8e6f2', 'center', 'normal');
  hudText(ctx, 'then put her down gently on the home strip.',
          W / 2, panelY + 84 * s, 18 * s, '#d8e6f2', 'center', 'normal');
  var controls = '← → / A D bank · ↑ ↓ / W S climb & dive · E / Q throttle';
  hudText(ctx, controls, W / 2, panelY + 116 * s, 17 * s, '#ffd9a0', 'center');
  hudText(ctx, 'Space boost · C cockpit · mouse steers · P pause · M mute',
          W / 2, panelY + 142 * s, 17 * s, '#ffd9a0', 'center');
  if (st.best > 0) {
    hudText(ctx, 'Best  ' + st.best.toLocaleString('en-US'),
            panelX + 24 * s, panelY + 196 * s, 16 * s, '#9fd8b4', 'left');
  }
  var pulse = 0.78 + 0.22 * Math.sin(time * 3.4);
  ctx.globalAlpha = pulse;
  hudText(ctx, 'Press ENTER to fly', W / 2, panelY + 190 * s, 25 * s, '#fff6de', 'center');
  ctx.globalAlpha = 1;
}

function drawCard(ctx, W, H, s, title, lines, footer) {
  ctx.fillStyle = 'rgba(10,18,30,0.45)';
  ctx.fillRect(0, 0, W, H);
  var w = 560 * s, h = (150 + lines.length * 34) * s;
  var x = W / 2 - w / 2, y = H / 2 - h / 2;
  hudPanel(ctx, x, y, w, h, 18 * s);
  hudText(ctx, title, W / 2, y + 52 * s, 42 * s, '#fff3d6', 'center');
  lines.forEach(function (line, i) {
    hudText(ctx, line, W / 2, y + (104 + i * 34) * s, 19 * s, '#d8e6f2',
            'center', 'normal');
  });
  hudText(ctx, footer, W / 2, y + h - 34 * s, 17 * s, '#ffd9a0', 'center');
}

function drawHelp(ctx, W, H, s) {
  drawCard(ctx, W, H, s, 'PILOT’S NOTES', [
    'Bank with ← → or A D; climb and dive with ↑ ↓ or W S.',
    'E / Q work the throttle (Shift / + and - too). Space boosts!',
    'Mouse steering: point where you want the nose to go.',
    'C swaps chase and cockpit views. P pauses, M mutes.',
    'Ring: 1,000 pts + up to 500 for a centred pass,',
    'plus 100 per extra clean hoop in a row (2nd +100, 3rd +200…).',
    'Clip a hoop and the hull pays. Land slow, flat and',
    'lined up on the home strip to finish the run.'
  ], 'H to close · R to restart the run');
}

function drawResult(ctx, W, H, st, s) {
  ctx.fillStyle = st.mode === 'won'
    ? 'rgba(24,34,22,0.38)' : 'rgba(34,16,18,0.48)';
  ctx.fillRect(0, 0, W, H);
  var w = 620 * s, h = 470 * s;
  var x = W / 2 - w / 2, y = H / 2 - h / 2;
  hudPanel(ctx, x, y, w, h, 20 * s);
  hudText(ctx, st.endTitle, W / 2, y + 58 * s, 44 * s,
          st.mode === 'won' ? '#c9f2c0' : '#ffb9a6', 'center');
  hudText(ctx, st.endText, W / 2, y + 104 * s, 19 * s, '#e2ecf6',
          'center', 'normal');
  if (st.grade) {
    ctx.beginPath();
    ctx.arc(W / 2, y + 172 * s, 40 * s, 0, 6.284);
    ctx.fillStyle = 'rgba(255,215,110,0.16)';
    ctx.fill();
    ctx.strokeStyle = '#ffd76e';
    ctx.lineWidth = 3;
    ctx.stroke();
    hudText(ctx, st.grade, W / 2, y + 174 * s, 46 * s, '#ffd76e', 'center');
  }
  var rows = [
    ['Parcels delivered', st.ringsDone + ' / ' + st.ringsTotal],
    ['Score', st.score.toLocaleString('en-US')],
    ['Time flown', fmtTime(st.elapsed)],
    ['Fuel remaining', Math.max(0, Math.round(st.fuel)) + '%'],
    ['Hull remaining', Math.max(0, Math.round(st.hull)) + '%'],
    ['Best score', Math.max(st.best, st.score).toLocaleString('en-US')]
  ];
  rows.forEach(function (row, i) {
    var ry = y + (238 + i * 34) * s;
    hudText(ctx, row[0], x + 90 * s, ry, 18 * s, '#bcd2e6', 'left', 'normal');
    hudText(ctx, row[1], x + w - 90 * s, ry, 19 * s, '#ffffff', 'right');
  });
  hudText(ctx, 'Press ENTER or R to fly again', W / 2, y + h - 30 * s,
          19 * s, '#ffd9a0', 'center');
}
