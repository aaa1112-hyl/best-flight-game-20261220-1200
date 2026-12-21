// Gullwing Post — flight model, parcel-ring course logic, scoring,
// terminal states (landing, crash, ditching, fuel, daylight) and input.
// Rendering is render.js / aircraft.js / hud.js; the world is world.js.
'use strict';
var GP = window.GP = window.GP || {};

(function () {
  var params = new URLSearchParams(window.location.search);
  var seed = parseInt(params.get('seed') || '7', 10);
  if (!isFinite(seed)) seed = 7;
  var shot = params.get('shot');
  var world = GP.buildWorld(seed);

  var canvas = document.getElementById('sky');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) {
    // No 2D context (unsupported or blocked): show the compatibility
    // notice instead of crashing on the first draw call.
    document.getElementById('fallback').style.display = 'grid';
    return;
  }
  var W = 1280, H = 720;
  function resize() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function loadBest() {
    try {
      return parseInt(window.localStorage.getItem('gullwing-best') || '0', 10) || 0;
    } catch (e) { return 0; }
  }
  function saveBest(v) {
    try { window.localStorage.setItem('gullwing-best', String(v)); } catch (e) {}
  }

  var st = {
    mode: 'title', cam: 'chase', help: false,
    plane: null, score: 0, combo: 0,
    ringsDone: 0, ringsTotal: world.rings.length,
    timeLeft: 300, elapsed: 0, fuel: 100, hull: 100,
    message: '', messageSub: '', messageT: 0, warning: '',
    wind: 0, best: loadBest(), endTitle: '', endText: '', grade: '',
    flash: 0, hurt: 0, boosting: false, propAngle: 0.6, target: null,
    clipCooldown: 0
  };

  function freshPlane() {
    return {
      x: world.start.x, y: world.start.y, z: world.start.z,
      heading: world.start.heading, pitch: 0.02, roll: 0,
      speed: 47, throttle: 0.62, vy: 0
    };
  }
  function resetRun() {
    st.plane = freshPlane();
    st.score = 0; st.combo = 0; st.ringsDone = 0;
    st.timeLeft = 300; st.elapsed = 0;
    st.fuel = 100; st.hull = 100;
    st.message = ''; st.messageSub = ''; st.messageT = 0;
    st.warning = ''; st.flash = 0; st.hurt = 0; st.clipCooldown = 0;
    st.endTitle = ''; st.endText = ''; st.grade = '';
    st.help = false;
    updateTarget();
  }
  function say(main, sub, seconds) {
    st.message = main;
    st.messageSub = sub || '';
    st.messageT = seconds || 2.6;
  }
  function updateTarget() {
    if (st.ringsDone < world.rings.length) {
      var r = world.rings[st.ringsDone];
      st.target = { x: r.x, y: r.y, z: r.z,
                    label: 'PARCEL ' + (st.ringsDone + 1) + '/' + st.ringsTotal };
    } else {
      st.target = { x: world.runway.x, y: world.runway.y + 20, z: 760,
                    label: 'HOME STRIP' };
    }
  }

  // ---- input ------------------------------------------------------------
  var keys = {};
  // mouse.control is true only after the player actually moves the
  // mouse; keyboard steering, starting, restarting and resuming all
  // clear it, so a stale mouse position can never fight the keys.
  var mouse = { x: 0, y: 0, activeAt: -10, control: false };
  var clock = 0;
  var GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
                   'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
  var STEER_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
                    'KeyW', 'KeyA', 'KeyS', 'KeyD'];

  function clearMouse() {
    mouse.control = false;
    mouse.activeAt = -10;
  }
  function clearInput() {
    keys = {};
    clearMouse();
  }
  function resumeRun() {
    clearMouse();
    st.mode = 'playing';
  }
  // Losing focus mid-flight pauses the run and drops every held key
  // and the mouse, so the plane cannot fly on (or crash) unattended.
  // Coming back never resumes by itself: the player presses P/Enter.
  function autoPause() {
    if (shot) return;
    clearInput();
    if (st.mode === 'playing') {
      st.mode = 'paused';
      st.help = false;
      st.boosting = false;
      GP.sound.flight(0, 0, false);
    }
  }

  function startRun() {
    GP.sound.unlock();
    clearMouse();
    resetRun();
    st.mode = 'playing';
    say('Parcel run away!', 'Thread the golden hoop — then the next, and the next.', 3.2);
    GP.sound.click();
  }
  function endRun(won, title, text) {
    if (st.mode === 'won' || st.mode === 'lost') return;
    st.mode = won ? 'won' : 'lost';
    st.endTitle = title;
    st.endText = text;
    st.warning = '';
    st.boosting = false;
    if (won) {
      st.grade = st.score >= 13500 ? 'S' : st.score >= 11800 ? 'A'
               : st.score >= 10000 ? 'B' : st.score >= 8500 ? 'C' : 'D';
      GP.sound.fanfare();
    }
    if (st.score > st.best) {
      st.best = st.score;
      saveBest(st.best);
    }
    GP.sound.flight(0, 0, false);
  }

  window.addEventListener('keydown', function (ev) {
    var tag = ev.target && ev.target.tagName;
    var onControl = tag === 'BUTTON' || tag === 'INPUT' ||
                    tag === 'SELECT' || tag === 'TEXTAREA';
    if (!onControl && GAME_KEYS.indexOf(ev.code) >= 0) ev.preventDefault();
    // Keyboard steering takes over: the mouse only steers again after
    // the player deliberately moves it again.
    if (STEER_KEYS.indexOf(ev.code) >= 0) clearMouse();
    if (ev.repeat) { keys[ev.code] = true; return; }
    keys[ev.code] = true;
    GP.sound.unlock();

    if (ev.code === 'Enter' || (ev.code === 'Space' && st.mode !== 'playing')) {
      // A focused button/control keeps its own Enter/Space activation;
      // the global start/restart shortcut must not intercept it.
      if (onControl) return;
      ev.preventDefault();
      if (st.mode === 'title' || st.mode === 'won' || st.mode === 'lost') startRun();
      else if (st.mode === 'paused') resumeRun();
      return;
    }
    if (ev.code === 'KeyR' && st.mode !== 'title') { startRun(); return; }
    if (ev.code === 'KeyP' || ev.code === 'Escape') {
      if (st.mode === 'playing') st.mode = 'paused';
      else if (st.mode === 'paused') resumeRun();
      return;
    }
    if (ev.code === 'KeyM') {
      var muted = GP.sound.toggleMute();
      say(muted ? 'Sound off' : 'Sound on', '', 1.4);
      return;
    }
    if (ev.code === 'KeyC' && (st.mode === 'playing' || st.mode === 'paused')) {
      st.cam = st.cam === 'chase' ? 'cockpit' : 'chase';
      say(st.cam === 'cockpit' ? 'Cockpit view' : 'Chase view', '', 1.2);
      return;
    }
    if (ev.code === 'KeyH' && st.mode === 'playing') {
      st.help = !st.help;
    }
  });
  window.addEventListener('keyup', function (ev) { keys[ev.code] = false; });
  window.addEventListener('blur', autoPause);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) autoPause();
  });
  window.addEventListener('mousemove', function (ev) {
    mouse.x = ev.clientX; mouse.y = ev.clientY; mouse.activeAt = clock;
    mouse.control = true;
  });
  window.addEventListener('mousedown', function () {
    GP.sound.unlock();
    if (st.mode === 'title') startRun();
  });

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // ---- flight -------------------------------------------------------------
  function updateFlight(dt) {
    var p = st.plane;
    st.elapsed += dt;
    st.timeLeft -= dt;
    if (st.timeLeft <= 0) {
      st.timeLeft = 0;
      GP.sound.thud();
      endRun(false, 'OUT OF DAYLIGHT',
             'Dusk swallowed the reef before the run was done.');
      return;
    }

    var bankInput = (keys.ArrowRight || keys.KeyD ? 1 : 0) -
                    (keys.ArrowLeft || keys.KeyA ? 1 : 0);
    var pitchInput = (keys.ArrowUp || keys.KeyW ? 1 : 0) -
                     (keys.ArrowDown || keys.KeyS ? 1 : 0);
    // While the keys are steering, invalidate the mouse every frame:
    // even a mouse moved during the key press must move again after
    // the keys are released before it can steer.
    if (bankInput !== 0 || pitchInput !== 0) clearMouse();
    var mouseFresh = mouse.control && clock - mouse.activeAt < 2.5;
    var rollTarget;
    if (bankInput !== 0) {
      rollTarget = bankInput * 0.98;
    } else if (mouseFresh) {
      rollTarget = clamp((mouse.x / W - 0.5) * 2.1, -1, 1) * 0.92;
    } else {
      rollTarget = 0;
    }
    p.roll += clamp(rollTarget - p.roll, -2.7 * dt, 2.7 * dt);

    if (pitchInput !== 0) {
      p.pitch = clamp(p.pitch + pitchInput * 0.82 * dt, -0.62, 0.55);
    } else if (mouseFresh) {
      var pitchTarget = clamp((0.46 - mouse.y / H) * 1.5, -0.5, 0.45);
      p.pitch += clamp(pitchTarget - p.pitch, -0.9 * dt, 0.9 * dt);
    } else {
      p.pitch += clamp(0 - p.pitch, -0.35 * dt, 0.35 * dt);
    }

    // Throttle on E/Q (Shift / + also raise, - also lowers). Ctrl is
    // deliberately NOT used: Ctrl+W/A/S/D are browser shortcuts, so a
    // Ctrl throttle would close or reload the tab mid-flight.
    if (keys.KeyE || keys.ShiftLeft || keys.ShiftRight || keys.Equal) {
      p.throttle = clamp(p.throttle + 0.55 * dt, 0, 1);
    }
    if (keys.KeyQ || keys.Minus) {
      p.throttle = clamp(p.throttle - 0.55 * dt, 0, 1);
    }
    if (st.clipCooldown > 0) st.clipCooldown -= dt;
    st.boosting = !!keys.Space && st.fuel > 0;
    st.fuel -= dt * (0.10 + p.throttle * 0.22 + (st.boosting ? 0.8 : 0));
    if (st.fuel <= 0) {
      st.fuel = 0;
      GP.sound.splash();
      endRun(false, 'OUT OF FUEL',
             'The tank coughed dry and she ditched in the lagoon.');
      return;
    }

    var targetSpeed = 17 + p.throttle * 59 + (st.boosting ? 23 : 0) -
                      p.pitch * 40;
    p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 0.55);
    p.speed = clamp(p.speed, 9, 112);

    var stalled = p.speed < 24;
    if (stalled) p.pitch = clamp(p.pitch - 0.55 * dt, -0.62, 0.55);
    p.heading = wrapAngle(p.heading +
      Math.tan(p.roll) * 10.6 / Math.max(26, p.speed) * dt);
    p.vy = Math.sin(p.pitch) * p.speed -
           (stalled ? (24 - p.speed) * 0.6 : 0) -
           (1 - Math.cos(p.roll)) * 5.5;

    // Gusting crosswind off the water, stronger near the peaks.
    st.wind = Math.sin(clock * 0.23) * 5.2 +
              Math.sin(clock * 0.71 + 1.7) * 3.4 +
              Math.sin(clock * 1.9) * 1.6;

    var prevX = p.x, prevY = p.y, prevZ = p.z;
    var horiz = Math.cos(p.pitch) * p.speed;
    p.x += Math.sin(p.heading) * horiz * dt + st.wind * dt;
    p.z += -Math.cos(p.heading) * horiz * dt;
    p.y += p.vy * dt;
    if (p.y > 980) { p.y = 980; p.pitch = Math.min(p.pitch, 0); }

    checkRing(prevX, prevY, prevZ);
    if (st.mode !== 'playing') return;
    checkGround();
    if (st.mode !== 'playing') return;

    var groundH = world.heightAt(p.x, p.z);
    var range = Math.hypot(p.x, p.z + 400);
    st.warning = '';
    if (stalled) st.warning = 'STALL — nose down, add power';
    else if (p.y - groundH < 58 && p.vy < -7) st.warning = 'PULL UP';
    else if (range > 4300) st.warning = 'TURN BACK — open sea';
    else if (st.fuel < 20) st.warning = 'LOW FUEL';
    else if (st.timeLeft < 45) st.warning = 'DAYLIGHT FADING';
    if (range > 5200) {
      endRun(false, 'LOST AT SEA',
             'The reef fell astern and the horizon took her.');
      return;
    }
    GP.sound.flight(p.throttle, p.speed, true);
  }

  function checkRing(prevX, prevY, prevZ) {
    if (st.ringsDone >= world.rings.length) return;
    var ring = world.rings[st.ringsDone];
    var p = st.plane;
    var dirX = Math.sin(ring.yaw), dirZ = -Math.cos(ring.yaw);
    var sPrev = (prevX - ring.x) * dirX + (prevZ - ring.z) * dirZ;
    var sNow = (p.x - ring.x) * dirX + (p.z - ring.z) * dirZ;
    var dist3d = Math.hypot(p.x - ring.x, p.y - ring.y, p.z - ring.z);
    var crossed = (sPrev < 0 && sNow >= 0) || (sPrev > 0 && sNow <= 0);
    if (!crossed && dist3d > ring.r * 0.55) return;

    // Lateral offset from the hoop's heart, in the hoop's own plane.
    var along = sNow;
    var latX = (p.x - ring.x) - dirX * along;
    var latZ = (p.z - ring.z) - dirZ * along;
    var lateral = Math.hypot(latX, p.y - ring.y, latZ);

    if (lateral <= ring.r) {
      var clean = lateral <= ring.r * 0.62;
      st.combo = clean ? st.combo + 1 : 0;
      var centreBonus = Math.round(500 * (1 - lateral / ring.r));
      var comboBonus = clean ? (st.combo - 1) * 100 : 0;
      var points = 1000 + centreBonus + comboBonus;
      st.score += points;
      st.ringsDone++;
      st.flash = 0.42;
      GP.sound.ring(st.combo);
      if (st.ringsDone >= world.rings.length) {
        say('All parcels away! +' + points.toLocaleString('en-US'),
            'Now bring her home — land slow and flat on the strip.', 3.6);
      } else {
        say('Parcel delivered! +' + points.toLocaleString('en-US'),
            clean ? (st.combo >= 2
                      ? 'Clean hoop — ' + st.combo + ' in a row (+' +
                        comboBonus + ' combo bonus)'
                      : 'Clean through the middle.')
                  : 'Through, but ragged. Combo reset.', 2.6);
      }
      updateTarget();
    } else if (lateral <= ring.r + 17) {
      // One scrape, one penalty: while the cooldown runs, lingering in
      // the hoop's rim zone (or being nudged through it) cannot deduct
      // hull again frame after frame.
      if (st.clipCooldown > 0) return;
      st.clipCooldown = 1.4;
      st.combo = 0;
      st.hull -= 14;
      st.hurt = 0.8;
      GP.sound.scrape();
      say('Clipped the hoop!', 'Hull ' + Math.max(0, Math.round(st.hull)) +
          '% — she still flies, barely.', 2.6);
      // Nudge her clear so one clip cannot retrigger every frame.
      p.x += dirX * 26; p.z += dirZ * 26;
      if (st.hull <= 0) {
        st.hull = 0;
        GP.sound.thud();
        endRun(false, 'BROKEN UP',
               'One hoop too many — the airframe gave up.');
      }
    } else if (crossed) {
      st.combo = 0;
      say('Missed the hoop', 'Circle back and line up on the gold.', 2.2);
    }
  }

  function checkGround() {
    var p = st.plane;
    var groundH = world.heightAt(p.x, p.z);
    if (p.y > groundH + 2.4) return;
    var aligned = Math.abs(Math.sin(p.heading)) < 0.48;
    var gentle = p.vy >= -9 && p.speed <= 58 && Math.abs(p.roll) < 0.48;
    if (world.onRunway(p.x, p.z)) {
      if (st.ringsDone >= world.rings.length) {
        if (gentle && aligned) {
          var quality = (p.vy >= -4 && p.speed <= 38)
            ? { bonus: 1500, word: 'Greased it on — barely a chirp.' }
            : (p.vy >= -7 && p.speed <= 48)
              ? { bonus: 800, word: 'A firm arrival, but a fine one.' }
              : { bonus: 300, word: 'Heavy! The gear will forgive you.' };
          var timeBonus = Math.round(st.timeLeft) * 10;
          var fuelBonus = Math.round(st.fuel) * 5;
          var hullBonus = Math.round(st.hull) * 5;
          st.score += quality.bonus + timeBonus + fuelBonus + hullBonus;
          p.y = groundH + 2.4;
          endRun(true, 'POST DELIVERED',
                 quality.word + ' Landing +' + quality.bonus +
                 ', daylight +' + timeBonus + ', fuel +' + fuelBonus +
                 ', hull +' + hullBonus + '.');
        } else {
          GP.sound.thud();
          endRun(false, 'CRASHED ON THE STRIP',
                 !aligned ? 'She came in crooked and ground-looped.'
                 : p.speed > 58 ? 'Far too fast — she ran out of strip.'
                 : 'Dropped in hard and the gear folded.');
        }
      } else if (gentle && aligned) {
        p.y = groundH + 3.2;
        p.pitch = Math.max(p.pitch, 0.10);
        p.speed = Math.max(p.speed, 41);
        say('Touch and go!', 'Parcels first — the strip can wait.', 2.4);
        GP.sound.click();
      } else {
        GP.sound.thud();
        endRun(false, 'CRASHED ON THE STRIP',
               'A rough arrival with parcels still aboard.');
      }
      return;
    }
    if (groundH <= 1) {
      GP.sound.splash();
      endRun(false, 'DITCHED IN THE LAGOON',
             'The reef water took her gently, parcels and all.');
    } else {
      GP.sound.thud();
      st.hurt = 1;
      endRun(false, 'INTO THE HILLSIDE',
             'Lantern Reef keeps what it catches.');
    }
  }

  // ---- title backdrop and screenshot setups -------------------------------
  function titlePose(t) {
    var a = t * 0.055 + 2.25;
    var p = st.plane;
    p.x = Math.cos(a) * 980;
    p.z = 320 + Math.sin(a) * 980;
    p.y = 265 + Math.sin(t * 0.4) * 22;
    p.heading = wrapAngle(Math.atan2(-Math.sin(a), -Math.cos(a)) + Math.PI);
    p.roll = 0.30;
    p.pitch = 0.01;
    p.speed = 52;
    p.throttle = 0.66;
    p.vy = 0;
  }

  function setupShot(name) {
    resetRun();
    var p = st.plane;
    st.propAngle = 0.85;
    if (name === 'flight' || name === 'cockpit') {
      st.mode = 'playing';
      st.ringsDone = 1;
      st.score = 1420;
      st.combo = 1;
      st.elapsed = 38; st.timeLeft = 262;
      st.fuel = 88; st.hull = 100;
      p.x = -560; p.y = 318; p.z = -360;
      p.heading = -1.08; p.roll = 0.40; p.pitch = -0.05;
      p.speed = 54; p.throttle = 0.72; p.vy = -2;
      st.wind = -6.4;
      st.cam = name === 'cockpit' ? 'cockpit' : 'chase';
      say('Parcel delivered! +1,420', 'Clean through the middle.', 2.6);
    } else if (name === 'landing') {
      st.mode = 'playing';
      st.ringsDone = st.ringsTotal;
      st.score = 9840;
      st.combo = 3;
      st.elapsed = 214; st.timeLeft = 86;
      st.fuel = 41; st.hull = 86;
      // Offset west of the centreline and turning in, so the chase-view
      // plane sits left of frame and the lit strip reads clear of her
      // wings instead of hiding behind the fuselage.
      p.x = -430; p.y = 185; p.z = 1280;
      p.heading = 0.52; p.roll = 0.30; p.pitch = -0.10;
      p.speed = 35; p.throttle = 0.30; p.vy = -3.1;
      st.wind = 3.8;
      say('Final approach', 'Turning final — slow and flat on the lights.', 2.6);
    } else {  // title
      st.mode = 'title';
      p.x = -560; p.y = 258; p.z = 1210;
      p.heading = -0.58; p.roll = 0.34; p.pitch = 0.01;
      p.speed = 52; p.throttle = 0.66; p.vy = 0;
    }
    updateTarget();
  }

  // ---- main loop ------------------------------------------------------------
  resetRun();
  if (shot) setupShot(shot);
  var lastStamp = null;
  function frame(stamp) {
    requestAnimationFrame(frame);
    var dt = lastStamp === null ? 0.016 : Math.min(0.05, (stamp - lastStamp) / 1000);
    lastStamp = stamp;
    if (shot) {
      clock = 12.34;
      GP.render(ctx, W, H, st, world, clock);
      return;
    }
    clock += dt;
    if (st.messageT > 0) st.messageT -= dt;
    st.flash = Math.max(0, st.flash - dt * 1.4);
    st.hurt = Math.max(0, st.hurt - dt * 1.1);
    if (st.mode === 'title') {
      titlePose(clock);
      st.propAngle += dt * 42;
    } else if (st.mode === 'playing') {
      if (!st.help) updateFlight(dt);
      st.propAngle += dt * (8 + st.plane.throttle * 58);
    } else {
      st.propAngle += dt * 3;
    }
    GP.render(ctx, W, H, st, world, clock);
  }
  requestAnimationFrame(frame);
})();
