(function (global) {
  'use strict';

  var GTS = (global.GTS = global.GTS || {});

  var canvas = null;
  var ctx = null;
  var particles = [];
  var rafId = null;

  function init() {
    canvas = global.document.getElementById('ink-fx-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    global.addEventListener('resize', resize);
  }

  function resize() {
    if (!canvas || !ctx) return;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var w = global.innerWidth;
    var h = global.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function ensureLoop() {
    if (rafId !== null) return;
    rafId = global.requestAnimationFrame(tick);
  }

  function tick() {
    if (!ctx || !canvas) {
      rafId = null;
      return;
    }
    ctx.clearRect(0, 0, global.innerWidth, global.innerHeight);

    var next = [];
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.age += 1;
      if (p.age >= p.life) continue;

      var t = p.age / p.life;
      var ease = 1 - Math.pow(1 - t, 3);
      var alpha = (1 - t) * p.maxAlpha;

      if (p.kind === 'ring') {
        var r = p.startR + (p.endR - p.startR) * ease;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.lineWidth * (1 - t * 0.55);
        ctx.beginPath();
        var steps = 28;
        for (var s = 0; s <= steps; s++) {
          var ang = (s / steps) * Math.PI * 2;
          var wobble =
            Math.sin(ang * 5 + p.seed) * (p.wobble * ease) +
            Math.cos(ang * 3 - p.seed * 1.3) * (p.wobble * 0.6);
          var px = p.x + Math.cos(ang) * (r + wobble);
          var py = p.y + Math.sin(ang) * (r + wobble);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'wash') {
        var wr = p.startR + (p.endR - p.startR) * ease;
        var grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, wr);
        grad.addColorStop(0, p.rgbaPrefix + (alpha * 0.42).toFixed(3) + ')');
        grad.addColorStop(0.65, p.rgbaPrefix + (alpha * 0.2).toFixed(3) + ')');
        grad.addColorStop(1, p.rgbaPrefix + '0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, wr, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'splatter') {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy *= 0.94;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.35), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      next.push(p);
    }

    particles = next;
    if (particles.length > 0) {
      rafId = global.requestAnimationFrame(tick);
    } else {
      rafId = null;
      ctx.clearRect(0, 0, global.innerWidth, global.innerHeight);
    }
  }

  function burstInk(x, y, options) {
    if (!ctx) init();
    if (!ctx) return;
    var opts = options || {};
    var color = opts.color || '#2E2B28';
    var rgbaPrefix = opts.rgbaPrefix || 'rgba(46, 43, 40, ';
    var scale = opts.scale || 1;

    particles.push({
      kind: 'wash',
      x: x,
      y: y,
      startR: 4 * scale,
      endR: 44 * scale,
      rgbaPrefix: rgbaPrefix,
      maxAlpha: 0.28,
      age: 0,
      life: 16,
    });

    for (var i = 0; i < 2; i++) {
      particles.push({
        kind: 'ring',
        x: x,
        y: y,
        startR: (8 + i * 6) * scale,
        endR: (34 + i * 12) * scale,
        wobble: 1.4 * scale,
        lineWidth: 1.2 - i * 0.35,
        color: color,
        maxAlpha: 0.30 - i * 0.10,
        seed: Math.random() * 10,
        age: 0,
        life: 15 + i * 3,
      });
    }

    for (var j = 0; j < 5; j++) {
      var ang = (j / 5) * Math.PI * 2 + Math.random() * 0.5;
      var spd = (1.1 + Math.random() * 1.4) * scale;
      particles.push({
        kind: 'splatter',
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: (1.0 + Math.random() * 1.1) * scale,
        color: color,
        maxAlpha: 0.34,
        age: 0,
        life: 16 + Math.floor(Math.random() * 6),
      });
    }

    ensureLoop();
  }

  function burstSeal(x, y) {
    burstInk(x, y, {
      color: '#B83A2E',
      rgbaPrefix: 'rgba(184, 58, 46, ',
      scale: 0.92,
    });
  }

  GTS.InkFX = {
    init: init,
    burstInk: burstInk,
    burstSeal: burstSeal,
  };
})(window);
