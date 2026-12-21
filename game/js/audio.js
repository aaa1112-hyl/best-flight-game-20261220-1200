// Gullwing Post — every sound is synthesised with WebAudio: the little
// radial engine, slipstream, ring chimes, scrapes and the final thud.
// Nothing is loaded; the context only starts after a user gesture.
'use strict';
var GP = window.GP = window.GP || {};

GP.sound = (function () {
  var ctx = null, master = null, engineOsc = null, engineGain = null;
  var windSrc = null, windGain = null, windFilter = null;
  var muted = false, started = false;

  function ensure() {
    if (started) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return true;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ctx.destination);

      // Engine: a low sawtooth through a puttering amplitude wobble.
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 62;
      var engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      var wobble = ctx.createOscillator();
      wobble.type = 'square';
      wobble.frequency.value = 13;
      var wobbleGain = ctx.createGain();
      wobbleGain.gain.value = 0.35;
      wobble.connect(wobbleGain);
      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);
      engineOsc.start();
      wobble.start();

      // Slipstream: looped filtered noise, louder with airspeed.
      var len = ctx.sampleRate * 2;
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      var last = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        data[i] = last * 3.2;
      }
      windSrc = ctx.createBufferSource();
      windSrc.buffer = buf;
      windSrc.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 700;
      windFilter.Q.value = 0.6;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windSrc.start();
      started = true;
      return true;
    } catch (e) {
      return false;
    }
  }

  // Called every frame while flying: throttle drives pitch and volume,
  // airspeed drives the wind. Safe before ensure() and while muted.
  function flight(throttle, speed, flying) {
    if (!started || !ctx) return;
    var t = ctx.currentTime;
    var rpm = flying ? 48 + throttle * 86 : 0;
    engineOsc.frequency.setTargetAtTime(Math.max(30, rpm), t, 0.09);
    engineGain.gain.setTargetAtTime(flying ? 0.05 + throttle * 0.10 : 0, t, 0.12);
    windGain.gain.setTargetAtTime(
      flying ? Math.min(0.30, Math.max(0, (speed - 18) * 0.006)) : 0, t, 0.15);
    windFilter.frequency.setTargetAtTime(420 + speed * 11, t, 0.2);
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (!ensure()) return;
    var t0 = ctx.currentTime;
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq || 900;
    var g = ctx.createGain(); g.gain.value = vol || 0.3;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  return {
    unlock: ensure,
    flight: flight,
    toggleMute: function () {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    isMuted: function () { return muted; },
    ring: function (combo) {           // bright parcel-bell arpeggio
      var base = 660 * Math.pow(1.059, Math.min(combo, 8));
      tone(base, 0.5, 'sine', 0.22);
      tone(base * 1.5, 0.55, 'sine', 0.18, null, 0.07);
      tone(base * 2, 0.7, 'triangle', 0.14, null, 0.14);
    },
    scrape: function () { noiseBurst(0.35, 0.32, 2400); },
    thud: function () {
      noiseBurst(0.7, 0.5, 320);
      tone(72, 0.7, 'sine', 0.4, 38);
    },
    splash: function () { noiseBurst(1.1, 0.4, 1100); },
    fanfare: function () {
      var notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach(function (n, i) {
        tone(n, 0.55, 'triangle', 0.2, null, i * 0.13);
      });
    },
    warn: function () { tone(880, 0.16, 'square', 0.06); },
    click: function () { tone(1180, 0.07, 'triangle', 0.08); }
  };
})();
