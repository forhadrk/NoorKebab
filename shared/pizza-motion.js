/* Pizza-making motion for the hero banner (canvas, no video file needed).
   Choreography inspired by "floating ingredients" food reels:
   dough drops → flattens → sauce spirals → cheese rains → toppings float and land
   → camera moves top-down → bake (melt, brown, steam) → basil garnish → hero shot → loop.
   Usage: const m = PizzaMotion.mount(canvas, {onStep(i,label){}, onTime(t,T){}}); */
window.PizzaMotion = (function () {
  const TAU = Math.PI * 2, W = 1000, H = 800, T = 13;
  const STEPS = [
    [0.0, "The dough"],
    [2.6, "Homemade tomato sauce"],
    [3.6, "Mozzarella & Edam"],
    [4.6, "Your favourite toppings"],
    [7.0, "Into the oven"],
    [9.2, "Hot & ready"]
  ];
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const E = {
    out: t => 1 - Math.pow(1 - t, 3),
    inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    bounce: t => {
      const n = 7.5625, d = 2.75;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
      if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
      return n * (t -= 2.625 / d) * t + 0.984375;
    }
  };
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hexCache = {};
  function hex(h) {
    if (hexCache[h]) return hexCache[h];
    const s = h.replace("#", "");
    return (hexCache[h] = [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)));
  }
  function mixc(a, b, t) {
    const A = hex(a), B = hex(b);
    return "rgb(" + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(",") + ")";
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }

  /* ---------- Scene data (seeded so the layout is the same every loop) ---------- */
  function build() {
    const r = rng(11);
    const types = [
      ["tomato", 4, 0.15], ["mozz", 4, 0.13], ["pepperoni", 7, 0.115], ["mushroom", 5, 0.095],
      ["capsicum", 5, 0.12], ["onion", 4, 0.095], ["olive", 8, 0.055], ["basil", 3, 0.13]
    ];
    const placed = [];
    function spot(rad) {
      for (let k = 0; k < 300; k++) {
        const a = r() * TAU, d = Math.sqrt(r()) * 0.72;
        const u = Math.cos(a) * d, v = Math.sin(a) * d;
        if (placed.every(p => Math.hypot(p[0] - u, p[1] - v) > (p[2] + rad) * 0.82)) { placed.push([u, v, rad]); return [u, v]; }
      }
      const a = r() * TAU, d = Math.sqrt(r()) * 0.72;
      return [Math.cos(a) * d, Math.sin(a) * d];
    }
    const items = [];
    types.forEach(([type, n, size]) => {
      for (let i = 0; i < n; i++) {
        const [tu, tv] = spot(size);
        const side = r() < 0.5 ? -1 : 1;
        items.push({
          type, size: size * (0.9 + r() * 0.2), tu, tv, phi: r() * TAU,
          fu: side * (0.25 + r() * 1.35), fv: (r() * 2 - 1) * 0.55, fh: 0.8 + r() * 1.3,
          depth: 0.72 + r() * 0.55, roll: r() * TAU, spin: (r() - 0.5) * 1.1,
          flip: r() * TAU, flipSpeed: 0.5 + r() * 1.1, bob: r() * TAU,
          appear: 0.9 + r() * 2.2, land: 0
        });
      }
    });
    const order = items.map((_, i) => i).sort(() => r() - 0.5);
    order.forEach((idx, k) => (items[idx].land = 4.6 + (k / order.length) * 2.0));

    const ring = (n, maxD, f) => Array.from({ length: n }, () => {
      const a = r() * TAU, d = Math.sqrt(r()) * maxD;
      return Object.assign({ u: Math.cos(a) * d, v: Math.sin(a) * d }, f());
    });
    return {
      items,
      cheese: ring(160, 0.84, () => ({ phi: r() * TAU, h: 1.3 + r() * 1.5, start: 3.6 + r() * 1.0, len: 0.05 + r() * 0.04 })),
      blobs: ring(36, 0.72, () => ({ rad: 0.1 + r() * 0.1 })),
      spots: ring(28, 0.8, () => ({ rad: 0.014 + r() * 0.028 })),
      char: Array.from({ length: 24 }, () => ({ a: r() * TAU, rad: 0.012 + r() * 0.02 })),
      drops: Array.from({ length: 16 }, () => ({ u: (r() * 2 - 1) * 0.7, v: (r() * 2 - 1) * 0.5, start: 2.3 + r() * 1.3, h: 1.4 + r() * 1.2, size: 0.018 + r() * 0.022 })),
      flour: Array.from({ length: 70 }, () => ({ a: r() * TAU, sp: 0.3 + r() * 1.1, up: 0.3 + r() * 1.0, size: 1 + r() * 2.6 })),
      bokeh: Array.from({ length: 16 }, () => ({ x: r() * W, y: r() * H * 0.55, rad: 24 + r() * 70, sp: 0.1 + r() * 0.3, ph: r() * TAU, warm: r() })),
      dust: Array.from({ length: 46 }, () => ({ x: r() * W, y: r() * H, sp: 0.2 + r() * 0.6, size: 0.6 + r() * 1.6, ph: r() * TAU })),
      steam: Array.from({ length: 8 }, (_, i) => ({ u: (r() * 2 - 1) * 0.55, v: (r() * 2 - 1) * 0.3, ph: r() * TAU, start: 8.0 + i * 0.3 })),
      garnish: [
        { u: -0.07, v: -0.04, phi: -0.5, size: 0.2, start: 9.2 },
        { u: 0.11, v: 0.03, phi: 0.8, size: 0.17, start: 9.45 },
        { u: 0.0, v: 0.13, phi: 2.3, size: 0.14, start: 9.7 }
      ]
    };
  }
  const PEP = [[-0.4, -0.3, 0.09], [0.35, -0.42, 0.07], [0.1, 0.1, 0.08], [-0.25, 0.45, 0.07], [0.5, 0.25, 0.09], [-0.6, 0.1, 0.06]];
  const DISC = { tomato: "#a5160f", mozz: "#d9d0bb", pepperoni: "#6e140e", mushroom: "#a88b66" };

  /* ---------- Ingredient drawings (unit radius 1) ---------- */
  function leaf(ctx, cook) {
    const g = ctx.createLinearGradient(-1, -0.5, 1, 0.5);
    g.addColorStop(0, mixc("#2d8237", "#2a5f2a", cook));
    g.addColorStop(1, mixc("#62c45a", "#3f7f35", cook));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-1.1, 0);
    ctx.bezierCurveTo(-0.5, -0.78, 0.6, -0.72, 1.15, 0);
    ctx.bezierCurveTo(0.6, 0.72, -0.5, 0.78, -1.1, 0); ctx.fill();
    ctx.strokeStyle = "rgba(210,255,200,.5)"; ctx.lineWidth = 0.055;
    ctx.beginPath(); ctx.moveTo(-1.05, 0); ctx.quadraticCurveTo(0, -0.06, 1.05, 0); ctx.stroke();
    ctx.lineWidth = 0.035;
    [-0.55, -0.15, 0.25, 0.6].forEach(x => {
      ctx.beginPath(); ctx.moveTo(x, -0.02); ctx.lineTo(x + 0.22, -0.36); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, 0.02); ctx.lineTo(x + 0.22, 0.36); ctx.stroke();
    });
  }
  function shape(ctx, type, cook) {
    switch (type) {
      case "tomato": {
        ctx.fillStyle = mixc("#c81e16", "#9a2613", cook); circle(ctx, 0, 0, 1); ctx.fill();
        const g = ctx.createRadialGradient(-0.15, -0.15, 0.1, 0, 0, 0.9);
        g.addColorStop(0, mixc("#ff6b52", "#d4472d", cook)); g.addColorStop(1, mixc("#e5372a", "#b5341d", cook));
        ctx.fillStyle = g; circle(ctx, 0, 0, 0.86); ctx.fill();
        for (let i = 0; i < 6; i++) {
          ctx.save(); ctx.rotate(i * TAU / 6 + 0.3);
          ctx.fillStyle = mixc("#ff9a78", "#df7244", cook);
          ctx.beginPath(); ctx.ellipse(0.47, 0, 0.26, 0.15, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = "rgba(255,228,175,.9)";
          for (let s = 0; s < 3; s++) { ctx.beginPath(); ctx.ellipse(0.38 + s * 0.09, (s - 1) * 0.05, 0.045, 0.026, 0, 0, TAU); ctx.fill(); }
          ctx.restore();
        }
        ctx.fillStyle = mixc("#ff8166", "#de6a45", cook); circle(ctx, 0, 0, 0.14); ctx.fill();
        break;
      }
      case "mozz": {
        const g = ctx.createRadialGradient(-0.25, -0.25, 0.05, 0, 0, 1);
        g.addColorStop(0, mixc("#fffef9", "#fff3cf", cook)); g.addColorStop(1, mixc("#ece4d0", "#f0cf83", cook));
        ctx.fillStyle = g; circle(ctx, 0, 0, 1); ctx.fill();
        if (cook > 0) { ctx.fillStyle = `rgba(214,140,50,${cook * 0.45})`; circle(ctx, 0.3, -0.2, 0.18); ctx.fill(); circle(ctx, -0.35, 0.3, 0.12); ctx.fill(); }
        break;
      }
      case "pepperoni": {
        const g = ctx.createRadialGradient(-0.25, -0.25, 0.1, 0, 0, 1);
        g.addColorStop(0, mixc("#d93b2c", "#a3271b", cook)); g.addColorStop(1, mixc("#991e15", "#661410", cook));
        ctx.fillStyle = g; circle(ctx, 0, 0, 1); ctx.fill();
        ctx.fillStyle = mixc("#f4a58e", "#c4654a", cook);
        PEP.forEach(([x, y, s]) => { circle(ctx, x, y, s); ctx.fill(); });
        if (cook > 0) { ctx.strokeStyle = `rgba(60,16,8,${cook * 0.65})`; ctx.lineWidth = 0.13; circle(ctx, 0, 0, 0.93); ctx.stroke(); }
        break;
      }
      case "olive": {
        ctx.strokeStyle = "#1d1a1f"; ctx.lineWidth = 0.56; circle(ctx, 0, 0, 0.68); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 0.12;
        ctx.beginPath(); ctx.arc(0, 0, 0.84, -2.4, -1.4); ctx.stroke();
        break;
      }
      case "onion": {
        ctx.strokeStyle = mixc("#913f8c", "#6c3955", cook); ctx.lineWidth = 0.22; circle(ctx, 0, 0, 0.85); ctx.stroke();
        ctx.strokeStyle = "rgba(255,240,250,.85)"; ctx.lineWidth = 0.1; circle(ctx, 0, 0, 0.67); ctx.stroke();
        break;
      }
      case "capsicum": {
        ctx.lineCap = "round";
        ctx.strokeStyle = mixc("#22913e", "#2d6a2a", cook); ctx.lineWidth = 0.4;
        ctx.beginPath(); ctx.arc(0, 0.7, 1.1, -2.4, -0.74); ctx.stroke();
        ctx.strokeStyle = "rgba(190,245,170,.5)"; ctx.lineWidth = 0.1;
        ctx.beginPath(); ctx.arc(0, 0.7, 1.0, -2.3, -0.84); ctx.stroke();
        break;
      }
      case "mushroom": {
        ctx.fillStyle = mixc("#f0e2c7", "#c8a575", cook);
        ctx.beginPath(); ctx.moveTo(-1, 0.1);
        ctx.bezierCurveTo(-1, -0.95, 1, -0.95, 1, 0.1);
        ctx.quadraticCurveTo(0.5, 0.2, 0.32, 0.2); ctx.lineTo(0.36, 0.95);
        ctx.quadraticCurveTo(0, 1.05, -0.36, 0.95); ctx.lineTo(-0.32, 0.2);
        ctx.quadraticCurveTo(-0.5, 0.2, -1, 0.1); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = mixc("#8b6842", "#5c3f27", cook); ctx.lineWidth = 0.08; ctx.stroke();
        ctx.strokeStyle = "rgba(150,110,70,.45)"; ctx.lineWidth = 0.04;
        for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 0.22, 0.08); ctx.lineTo(i * 0.18, -0.45 + Math.abs(i) * 0.08); ctx.stroke(); }
        break;
      }
      case "basil": leaf(ctx, cook); break;
    }
  }

  /* ---------- Camera ---------- */
  function camera(t) {
    const top = E.inOut(seg(t, 5.5, 7.0));      // move to top-down
    const back = E.inOut(seg(t, 9.0, 10.6));    // back to hero angle
    const tilt = lerp(lerp(0.42, 0.8, top), 0.56, back);
    const zoom = lerp(lerp(1.0, 1.04, top), 1.13, back);
    const cy = lerp(lerp(560, 440, top), 470, back);
    const R = 300 * zoom;
    return { tilt, ct: Math.sqrt(1 - tilt * tilt), cy, R };
  }
  function P(cam, u, v, h) { return [500 + u * cam.R, cam.cy + v * cam.R * cam.tilt - h * cam.R * cam.ct]; }
  function plane(ctx, cam, dy) { ctx.translate(500, cam.cy + (dy || 0)); ctx.scale(cam.R, cam.R * cam.tilt); }

  /* ---------- Item state ---------- */
  function itemState(it, t, cam) {
    if (t < it.appear) return null;
    const ap = E.out(seg(t, it.appear, it.appear + 0.9));
    const bob = Math.sin(t * 1.3 + it.bob) * 0.06;
    const L = seg(t, it.land, it.land + 0.85), e = E.out(L), eh = E.inOut(L);
    const u = lerp(it.fu, it.tu, e), v = lerp(it.fv, it.tv, e);
    const h = (it.fh + bob + (1 - ap) * 1.8) * (1 - eh);
    const f0 = Math.max(0.18, Math.abs(Math.cos(it.flip + t * it.flipSpeed)));
    const f = lerp(f0, cam.tilt, e);
    const roll = (it.roll + t * it.spin) * (1 - e);
    const sc = lerp(it.depth, 1, e);
    return { u, v, h, f, roll, sc, alpha: ap, landed: L >= 1, landing: L > 0 };
  }
  function drawItem(ctx, cam, it, s, cook) {
    const [x, y] = P(cam, s.u, s.v, s.h);
    const sz = it.size * cam.R * s.sc;
    ctx.save(); ctx.globalAlpha = s.alpha; ctx.translate(x, y); ctx.rotate(s.roll);
    if (DISC[it.type]) {
      ctx.save();
      ctx.translate(0, sz * 0.12 * Math.sqrt(Math.max(0, 1 - s.f * s.f)) + sz * 0.035);
      ctx.scale(sz, sz * s.f); ctx.fillStyle = DISC[it.type]; circle(ctx, 0, 0, 1); ctx.fill();
      ctx.restore();
    }
    ctx.scale(sz, sz * s.f); ctx.rotate(it.phi);
    shape(ctx, it.type, cook);
    ctx.restore();
  }

  /* ---------- Render one frame ---------- */
  function render(ctx, cw, ch, dpr, t, S) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    // fill whole canvas, then centre the 1000x800 scene ("cover" style)
    const kc = Math.max(cw / W, ch / H);
    ctx.setTransform(dpr * kc, 0, 0, dpr * kc, dpr * (cw - W * kc) / 2, dpr * (ch - H * kc) / 2);

    const cam = camera(t);
    const bake = E.inOut(seg(t, 7.0, 9.0));
    const melt = E.inOut(seg(t, 7.2, 8.6));

    // Background: warm kitchen glow + bokeh
    const bg = ctx.createRadialGradient(520, 180, 40, 500, 300, 760);
    bg.addColorStop(0, "#5a3b22"); bg.addColorStop(0.45, "#2f2420"); bg.addColorStop(1, "#1a171b");
    ctx.fillStyle = bg; ctx.fillRect(-200, -200, W + 400, H + 400);
    S.bokeh.forEach(b => {
      const x = (b.x + t * b.sp * 18) % (W + 200) - 100, y = b.y + Math.sin(t * 0.6 + b.ph) * 12;
      const g = ctx.createRadialGradient(x, y, 0, x, y, b.rad);
      const c = b.warm > 0.5 ? "255,190,90" : "252,218,37";
      g.addColorStop(0, `rgba(${c},.16)`); g.addColorStop(0.7, `rgba(${c},.07)`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; circle(ctx, x, y, b.rad); ctx.fill();
    });

    // Counter surface (perspective plane)
    ctx.save(); plane(ctx, cam, cam.R * 0.08 * cam.ct);
    const cg = ctx.createRadialGradient(0, 0, 0.3, 0, 0, 3.2);
    cg.addColorStop(0, "rgba(70,58,50,.95)"); cg.addColorStop(0.6, "rgba(42,36,34,.7)"); cg.addColorStop(1, "rgba(26,23,27,0)");
    ctx.fillStyle = cg; circle(ctx, 0, 0, 3.2); ctx.fill(); ctx.restore();

    // Item states
    const states = S.items.map(it => itemState(it, t, cam));
    const air = [], landed = [];
    S.items.forEach((it, i) => { const s = states[i]; if (!s) return; (s.landed ? landed : air).push([it, s]); });

    // Far floating items (behind the board, soft focus)
    air.filter(([it, s]) => it.depth < 0.9 && !s.landing).forEach(([it, s]) => {
      ctx.save(); ctx.filter = "blur(2.5px)"; drawItem(ctx, cam, it, s, 0); ctx.restore();
    });

    // Board shadow + wooden board
    ctx.save(); ctx.filter = "blur(14px)"; plane(ctx, cam, cam.R * 0.1 * cam.ct);
    ctx.fillStyle = "rgba(0,0,0,.55)"; circle(ctx, 0.02, 0.06, 1.2); ctx.fill(); ctx.restore();
    ctx.save(); plane(ctx, cam, cam.R * 0.075 * cam.ct);
    ctx.fillStyle = "#4a2f1b"; circle(ctx, 0, 0, 1.16); ctx.fill(); ctx.restore();
    ctx.save(); plane(ctx, cam);
    const wg = ctx.createRadialGradient(-0.3, -0.4, 0.1, 0, 0, 1.2);
    wg.addColorStop(0, "#a5713f"); wg.addColorStop(1, "#7a4d29");
    ctx.fillStyle = wg; circle(ctx, 0, 0, 1.16); ctx.fill();
    ctx.strokeStyle = "rgba(60,35,15,.18)"; ctx.lineWidth = 0.012;
    for (let i = 1; i < 9; i++) { circle(ctx, 0.05, 0.02, i * 0.13); ctx.stroke(); }
    ctx.restore();

    // Dough: falling ball → flattening dome → base
    const flat = E.out(seg(t, 1.45, 2.6));
    if (t >= 0.5 && t < 1.45) {
      const fall = E.bounce(seg(t, 0.5, 1.4));
      const h = lerp(2.4, 0, fall) + 0.28;
      const [x, y] = P(cam, 0, 0, h);
      const [sx, sy] = P(cam, 0, 0, 0);
      ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.15 + 0.3 * fall})`; ctx.filter = "blur(8px)";
      ctx.beginPath(); ctx.ellipse(sx, sy + 6, cam.R * 0.32, cam.R * 0.32 * cam.tilt, 0, 0, TAU); ctx.fill(); ctx.restore();
      const g = ctx.createRadialGradient(x - cam.R * 0.1, y - cam.R * 0.12, 4, x, y, cam.R * 0.3);
      g.addColorStop(0, "#fff3d6"); g.addColorStop(1, "#e2c08a");
      ctx.fillStyle = g; circle(ctx, x, y, cam.R * 0.3); ctx.fill();
    } else if (t >= 1.45) {
      const rb = lerp(0.3, 1.0, flat), dome = lerp(0.28, 0.03, flat);
      ctx.save(); plane(ctx, cam, cam.R * 0.04 * cam.ct);
      ctx.fillStyle = mixc("#d8b47c", "#9b5f26", bake); circle(ctx, 0, 0, rb); ctx.fill(); ctx.restore();
      const [x, y] = P(cam, 0, 0, dome * 0.5);
      ctx.save(); ctx.translate(x, y); ctx.scale(cam.R, cam.R * cam.tilt + dome * cam.R * cam.ct * 0.6 / Math.max(rb, 0.3));
      const g = ctx.createRadialGradient(-0.25 * rb, -0.3 * rb, 0.02, 0, 0, rb);
      g.addColorStop(0, mixc("#fbe8c2", "#f2c877", bake)); g.addColorStop(0.78, mixc("#efd39f", "#d99a48", bake)); g.addColorStop(1, mixc("#e2bd84", "#b8702e", bake));
      ctx.fillStyle = g; circle(ctx, 0, 0, rb); ctx.fill(); ctx.restore();
      if (flat >= 1) {
        ctx.save(); plane(ctx, cam);
        ctx.fillStyle = mixc("#f4dcae", "#ebc275", bake); circle(ctx, 0, 0, 0.9); ctx.fill();
        if (bake > 0) S.char.forEach(c => { ctx.fillStyle = `rgba(80,42,18,${bake * 0.55})`; circle(ctx, Math.cos(c.a) * 0.955, Math.sin(c.a) * 0.955, c.rad); ctx.fill(); });
        ctx.restore();
      }
    }

    // Flour puff when the dough lands
    if (t > 1.35 && t < 2.7) {
      const p = seg(t, 1.35, 2.7);
      S.flour.forEach(f => {
        const [x, y] = P(cam, Math.cos(f.a) * f.sp * p * 0.9, Math.sin(f.a) * f.sp * p * 0.45, f.up * Math.sin(p * Math.PI) * 0.45);
        ctx.fillStyle = `rgba(255,250,240,${(1 - p) * 0.8})`; circle(ctx, x, y, f.size); ctx.fill();
      });
    }

    // Sauce spiral
    if (t >= 2.6) {
      const sp = E.out(seg(t, 2.6, 3.9)), fill = E.inOut(seg(t, 3.3, 4.2));
      const sauce = mixc("#c62f1d", "#a3301b", bake);
      ctx.save(); plane(ctx, cam);
      ctx.beginPath(); ctx.arc(0, 0, 0.89, 0, TAU); ctx.clip();
      const turns = 3.2 * TAU, end = turns * sp;
      ctx.strokeStyle = sauce; ctx.lineWidth = 0.17; ctx.lineCap = "round";
      ctx.beginPath();
      for (let a = 0; a <= end; a += 0.08) { const rr = 0.86 * a / turns; a === 0 ? ctx.moveTo(0, 0) : ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.stroke();
      ctx.globalAlpha = fill; ctx.fillStyle = sauce; circle(ctx, 0, 0, 0.86); ctx.fill();
      ctx.globalAlpha = fill * 0.18; const hg = ctx.createRadialGradient(-0.35, -0.4, 0, -0.35, -0.4, 0.7);
      hg.addColorStop(0, "#fff"); hg.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = hg; circle(ctx, 0, 0, 0.86); ctx.fill();
      ctx.restore();
    }
    // Sauce droplets falling
    S.drops.forEach(d => {
      const p = seg(t, d.start, d.start + 0.6); if (p <= 0 || p >= 1) return;
      const [x, y] = P(cam, d.u, d.v, d.h * (1 - p * p));
      ctx.fillStyle = "#c42e1d"; circle(ctx, x, y, d.size * cam.R); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.5)"; circle(ctx, x - d.size * cam.R * 0.35, y - d.size * cam.R * 0.35, d.size * cam.R * 0.3); ctx.fill();
    });

    // Cheese: shreds land, then melt into blobs during the bake
    ctx.save(); plane(ctx, cam);
    if (melt > 0) {
      S.blobs.forEach(b => { ctx.fillStyle = `rgba(255,234,155,${0.88 * melt})`; circle(ctx, b.u, b.v, b.rad); ctx.fill(); });
      const sp = seg(t, 8.0, 9.0);
      S.spots.forEach(s => { ctx.fillStyle = `rgba(205,128,42,${0.55 * sp})`; circle(ctx, s.u, s.v, s.rad); ctx.fill(); });
    }
    S.cheese.forEach(c => {
      if (t < c.start + 0.55 || melt >= 1) return;
      ctx.save(); ctx.globalAlpha = 1 - melt; ctx.translate(c.u, c.v); ctx.rotate(c.phi);
      ctx.fillStyle = "#fff2c0"; ctx.fillRect(-c.len / 2, -0.01, c.len, 0.02); ctx.restore();
    });
    ctx.restore();
    S.cheese.forEach(c => {
      const p = seg(t, c.start, c.start + 0.55); if (p <= 0 || p >= 1) return;
      const [x, y] = P(cam, c.u, c.v, c.h * (1 - p * p));
      ctx.save(); ctx.translate(x, y); ctx.rotate(c.phi + t * 4);
      ctx.fillStyle = "#fff4c8"; ctx.fillRect(-c.len * cam.R / 2, -3, c.len * cam.R, 6); ctx.restore();
    });

    // Landed toppings
    landed.sort((a, b) => a[1].v - b[1].v).forEach(([it, s]) => drawItem(ctx, cam, it, s, bake));

    // Basil garnish after baking
    S.garnish.forEach(g => {
      const p = seg(t, g.start, g.start + 0.8); if (p <= 0) return;
      const e = E.out(p);
      const it = { type: "basil", size: g.size, phi: g.phi };
      drawItem(ctx, cam, it, { u: g.u, v: g.v, h: lerp(1.8, 0.02, e), f: lerp(0.5, cam.tilt, e), roll: (1 - e) * 2.5, sc: 1, alpha: Math.min(1, p * 3) }, 0);
    });

    // Near floating items (in front, sorted by depth)
    air.filter(([it, s]) => it.depth >= 0.9 || s.landing).sort((a, b) => a[0].depth - b[0].depth)
      .forEach(([it, s]) => drawItem(ctx, cam, it, s, 0));

    // Steam
    const steamOn = seg(t, 8.0, 8.8) * (1 - seg(t, 11.8, 12.4));
    if (steamOn > 0) {
      ctx.save(); ctx.filter = "blur(5px)"; ctx.lineCap = "round";
      S.steam.forEach(s => {
        if (t < s.start) return;
        const p = ((t - s.start) / 2.4) % 1;
        const [x, y] = P(cam, s.u, s.v, 0);
        const rise = p * cam.R * 0.9;
        ctx.strokeStyle = `rgba(255,255,255,${Math.sin(p * Math.PI) * 0.28 * steamOn})`; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(x, y - rise * 0.2);
        ctx.bezierCurveTo(x + Math.sin(t * 2 + s.ph) * 30, y - rise * 0.5, x - Math.sin(t * 1.6 + s.ph) * 30, y - rise * 0.8, x + Math.sin(t + s.ph) * 20, y - rise);
        ctx.stroke();
      });
      ctx.restore();
    }

    // Oven glow
    const glow = Math.sin(Math.PI * seg(t, 7.0, 9.6));
    if (glow > 0) {
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const og = ctx.createRadialGradient(500, cam.cy + cam.R * 0.3, 40, 500, cam.cy, 720);
      og.addColorStop(0, `rgba(255,150,50,${0.32 * glow})`); og.addColorStop(1, "rgba(255,120,30,0)");
      ctx.fillStyle = og; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    // Light sweep across the finished pizza
    const sw = seg(t, 10.1, 11.1);
    if (sw > 0 && sw < 1) {
      ctx.save(); plane(ctx, cam); ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.clip();
      const x = lerp(-1.6, 1.6, sw);
      const lg = ctx.createLinearGradient(x - 0.4, -1, x + 0.4, 1);
      lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(0.5, `rgba(255,250,230,${0.3 * Math.sin(sw * Math.PI)})`); lg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = lg; ctx.fillRect(-1.2, -1.2, 2.4, 2.4); ctx.restore();
    }

    // Floating dust specks (foreground)
    S.dust.forEach(d => {
      const x = (d.x + Math.sin(t * 0.5 + d.ph) * 20) % W, y = (d.y - t * d.sp * 14 + H * 4) % H;
      ctx.fillStyle = `rgba(255,220,150,${0.25 + 0.25 * Math.sin(t * 2 + d.ph)})`; circle(ctx, x, y, d.size); ctx.fill();
    });

    // Vignette
    const vg = ctx.createRadialGradient(500, 420, 260, 500, 420, 720);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(10,8,10,.55)");
    ctx.fillStyle = vg; ctx.fillRect(-200, -200, W + 400, H + 400);

    // Fade in / out for a seamless loop
    const fade = Math.min(seg(t, 0, 0.7), 1 - seg(t, 12.4, 13));
    if (fade < 1) { ctx.fillStyle = `rgba(26,23,27,${1 - fade})`; ctx.fillRect(-200, -200, W + 400, H + 400); }
  }

  function stepAt(t) { let i = 0; STEPS.forEach((s, k) => { if (t >= s[0]) i = k; }); return i; }

  function mount(canvas, opts) {
    opts = opts || {};
    const ctx = canvas.getContext("2d");
    const S = build();
    let t = 0, t0 = null, raf = 0, playing = true, visible = true, cw = 0, ch = 0, dpr = 1, lastStep = -1;
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

    function draw() {
      if (!cw || !ch) return;
      render(ctx, cw, ch, dpr, t, S);
      const st = stepAt(t);
      if (st !== lastStep) { lastStep = st; opts.onStep && opts.onStep(st, STEPS[st][1], STEPS.length); }
      opts.onTime && opts.onTime(t, T);
    }
    function resize() {
      const r = canvas.getBoundingClientRect();
      cw = r.width; ch = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(cw * dpr)); canvas.height = Math.max(1, Math.round(ch * dpr));
      draw();
    }
    function frame(now) {
      if (!playing || !visible) { raf = 0; return; }
      if (t0 === null) t0 = now - t * 1000;
      t = ((now - t0) / 1000) % T;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && playing && visible) { t0 = null; raf = requestAnimationFrame(frame); } }

    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else addEventListener("resize", resize);
    resize();
    if (window.IntersectionObserver) new IntersectionObserver(es => { visible = es[0].isIntersecting && !document.hidden; start(); }).observe(canvas);
    document.addEventListener("visibilitychange", () => { visible = !document.hidden; start(); });

    if (reduce) { playing = false; t = 11; draw(); } else start();

    return {
      play() { playing = true; start(); },
      pause() { playing = false; },
      toggle() { playing ? (playing = false) : (playing = true, start()); return playing; },
      get playing() { return playing; },
      seek(sec) { t = ((sec % T) + T) % T; t0 = null; draw(); },
      duration: T, steps: STEPS
    };
  }

  return { mount, STEPS, duration: T };
})();
