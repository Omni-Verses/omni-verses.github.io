(function () {
  var nav = document.getElementById("nav");
  function onScroll() { nav.classList.toggle("is-solid", window.scrollY > 40); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var canvas = document.getElementById("converge");
  var hero = canvas && canvas.parentElement;
  var img = hero && hero.querySelector(".hero-bg");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CORE_FX = 0.635, CORE_FY = 0.527, IW = 1536, IH = 1024;
  var GOLD = "230,179,90", ROSE = "229,138,149", CREAM = "246,234,216";
  var STREAMS = [
    { kind: "tile", color: CREAM, angle: -0.55 },
    { kind: "wave", color: ROSE, angle: 0.0 },
    { kind: "dots", color: GOLD, angle: 2.35 },
    { kind: "spike", color: ROSE, angle: 1.35 },
    { kind: "tri", color: CREAM, angle: 0.75 },
    { kind: "line", color: GOLD, angle: 3.3 },
    { kind: "dots", color: CREAM, angle: -2.0 },
    { kind: "wave", color: GOLD, angle: -1.2 }
  ];

  var W = 0, H = 0, cx = 0, cy = 0, R = 0, dpr = 1, parts = [], raf = null, visible = true, last = 0;

  function pos(str, i) {
    var v = (str || "50% 50%").split(" ")[i] || "50%";
    return v.indexOf("%") > -1 ? parseFloat(v) / 100 : 0.5;
  }

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var op = getComputedStyle(img).objectPosition;
    var s = Math.max(W / IW, H / IH), dw = IW * s, dh = IH * s;
    cx = (W - dw) * pos(op, 0) + CORE_FX * dw;
    cy = (H - dh) * pos(op, 1) + CORE_FY * dh;
    R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 40;
    var n = Math.round(Math.min(220, Math.max(90, W * H / 6500)));
    parts = [];
    for (var i = 0; i < n; i++) parts.push(spawn(Math.random()));
  }

  function spawn(progress) {
    var st = STREAMS[(Math.random() * STREAMS.length) | 0];
    return {
      st: st,
      a0: st.angle + (Math.random() - 0.5) * 0.42,
      r: R * (1 - progress * 0.98),
      v: 0.35 + Math.random() * 0.5,
      ph: Math.random() * Math.PI * 2,
      size: 0.7 + Math.random() * 0.8
    };
  }

  function shape(p, x, y, ang, k, alpha) {
    var c = "rgba(" + p.st.color + "," + alpha.toFixed(3) + ")";
    var sz = (2.6 + 6 * k) * p.size;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 1.3;
    switch (p.st.kind) {
      case "tile": ctx.strokeRect(-sz, -sz * 0.7, sz * 2, sz * 1.4); break;
      case "tri":
        ctx.beginPath(); ctx.moveTo(sz, 0); ctx.lineTo(-sz * 0.6, sz * 0.8); ctx.lineTo(-sz * 0.6, -sz * 0.8); ctx.closePath(); ctx.stroke(); break;
      case "dots":
        for (var i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-i * sz * 1.3, 0, Math.max(0.6, sz * 0.28), 0, 6.283); ctx.fill(); }
        break;
      case "spike":
        ctx.beginPath(); ctx.moveTo(-sz * 3, 0); ctx.lineTo(-sz * 2, 0); ctx.lineTo(-sz * 1.5, -sz * 1.4); ctx.lineTo(-sz, sz * 1.2); ctx.lineTo(-sz * 0.5, 0); ctx.lineTo(sz * 0.5, 0); ctx.stroke(); break;
      case "wave":
        ctx.beginPath();
        for (var t = -3; t <= 1; t += 0.25) ctx.lineTo(t * sz, Math.sin(t * 2 + p.ph) * sz * 0.6);
        ctx.stroke(); break;
      default:
        ctx.beginPath(); ctx.moveTo(-sz * 3.5, 0); ctx.lineTo(0, 0); ctx.stroke();
    }
    ctx.restore();
  }

  function frame(now) {
    raf = null;
    var dt = last ? Math.min(50, now - last) : 16; last = now;
    ctx.clearRect(0, 0, W, H);

    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 120);
    var pulse = reduce ? 0.5 : 0.5 + 0.5 * Math.sin(now / 900);
    g.addColorStop(0, "rgba(255,243,214," + (0.35 + 0.2 * pulse).toFixed(3) + ")");
    g.addColorStop(0.25, "rgba(230,179,90," + (0.18 + 0.1 * pulse).toFixed(3) + ")");
    g.addColorStop(1, "rgba(230,179,90,0)");
    ctx.fillStyle = g; ctx.fillRect(cx - 120, cy - 120, 240, 240);

    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var k = 1 - p.r / R;
      if (!reduce) p.r -= p.v * dt * (0.06 + 0.22 * k) * (R / 700);
      if (p.r < 8) { parts[i] = spawn(0); continue; }
      var a = p.a0 + k * k * 1.9;
      var x = cx + Math.cos(a) * p.r, y = cy + Math.sin(a) * p.r;
      var ang = Math.atan2(cy - y, cx - x) + 0.5 * k;
      var alpha = Math.min(1, k * 1.6) * (p.r < 40 ? p.r / 40 : 1) * 0.85;
      shape(p, x, y, ang, 1 - k, alpha);
    }
    if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

  resize();
  if (img.complete) start(); else img.addEventListener("load", function () { resize(); start(); });
  start();

  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { resize(); start(); }, 120); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); }).observe(hero);
  }
})();
