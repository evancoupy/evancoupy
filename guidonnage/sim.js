/* Simulation 2D simplifiée : modèle bicyclette + chocs par impulsions.
   x = sens de la route (m), y = vers la droite du conducteur (m), th = cap (rad, + = vers la droite). */
(function (G) {
  'use strict';
  const g0 = 9.81, RHO = 1.2, DT = 1 / 1000, REC = 1 / 60;
  const ROAD = { wall: 0, bar: 12.25, lines: [0.5, 4.25, 8.0, 11.75] };
  const LANE = [2.375, 6.125, 9.875];
  const KMH = 3.6;
  const T_C = 10.0;   // instant où l'on passe à la hauteur de la voiture à 400 m (et du camion)
  const DIV = { reel: T_C - 1.4, mur: T_C - 1.4, spin: T_C - 1.05, voiture: T_C - 0.9 };
  const T_DIV = DIV.mur;
  let XC = null;

  const SPEC = {
    gt3: { m: 1600, I: 2300, a: 1.50, b: 0.96, h: 0.45, lf: 2.45, lr: 2.12, wid: 1.85, Cf: 95000, Cr: 160000, CdA: 0.80, ClA: 0.6, mu: 1.2, tw: 0.8 },
    car: { m: 1650, I: 2700, a: 1.35, b: 1.50, h: 0.55, lf: 2.30, lr: 2.40, wid: 1.85, Cf: 90000, Cr: 95000, CdA: 0.65, mu: 1.0, tw: 0.8 },
    truck: { m: 36000, I: 820000, a: 7.5, b: 5.5, h: 1.6, lf: 8.6, lr: 7.9, wid: 2.55, Cf: 600000, Cr: 1200000, CdA: 6.0, mu: 0.8, tw: 1.0 }
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const smooth = s => { s = clamp(s, 0, 1); return s * s * (3 - 2 * s); };
  function rng(seed) { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; }

  function veh(id, kind, x, y, kmh, extra) {
    const sp = SPEC[kind], v = kmh / KMH;
    return Object.assign({ id, kind, sp, x, y, th: 0, vx: v, vy: 0, w: 0, delta: 0, brake: 0, cruise: v,
      ctl: 'lane', lane: y, ax: 0, hazardT: null, stopped: false, muR: 1, dents: [], skid: [[], [], [], []], skidOn: [0, 0, 0, 0] }, extra || {});
  }

  /* trajectoire voulue de la GT3 (guidonnage puis scénario) */
  const SNAP = { mur: 0.035, voiture: 0.035 };
  let MUR_Y = -6, MUR_T = 0.7, VOI_Y = LANE[1] + 2.5, VOI_T = 0.65;
  // guidonnage : l'arrière « bouge » vite (≈ 2,2 fois par seconde), la voiture pivote autour de son centre
  const SH = { f: 2.2, peak: 0.05 };
  function shimmyAmp(t, t250, scen) {
    if (t250 == null || t < t250) return 0;
    let a = SH.peak * (0.35 + 0.65 * smooth((t - t250) / (T_C - 0.4 - t250)));
    if (scen === 'reel') a *= 1 - smooth((t - T_C - 0.6) / 2.6);
    return a;
  }
  function pulse(t, c, w) { const d = (t - c) / w; return Math.abs(d) < 1 ? 0.5 * (1 + Math.cos(Math.PI * d)) : 0; }
  // 1er guidonnage à 300 km/h, puis gros guidonnage à 250 en dépassant la voiture et le camion
  // le guidonnage démarre en arrivant à 250 km/h et s'amplifie jusqu'au dépassement de la voiture et du camion
  const AMP = [0.15, -0.25, 0.35, -0.5, 0.7, -1.15, 2.1, -0.55, 0.2, -0.06];
  function wobbleY(t) {
    let y = LANE[0];
    for (let k = 0; k < AMP.length; k++) y += AMP[k] * pulse(t, T_C - 0.35 - 1.1 * (6 - k), 1.1);
    return y;
  }
  function pathY(t, scen) {
    const yw = LANE[0];
    if (scen === 'mur') return yw + (MUR_Y - yw) * smooth((t - DIV.mur) / MUR_T);
    if (scen === 'voiture') return yw + (VOI_Y - yw) * smooth((t - DIV.voiture) / VOI_T);
    return yw;
  }

  function corners(v) {
    const c = Math.cos(v.th), s = Math.sin(v.th), hw = v.sp.wid / 2, p = [];
    for (const [lx, ly] of [[v.sp.lf, -hw], [v.sp.lf, hw], [-v.sp.lr, hw], [-v.sp.lr, -hw]])
      p.push({ x: v.x + lx * c - ly * s, y: v.y + lx * s + ly * c, lx, ly });
    return p;
  }
  function toLocal(v, x, y) {
    const c = Math.cos(v.th), s = Math.sin(v.th), dx = x - v.x, dy = y - v.y;
    return { lx: dx * c + dy * s, ly: -dx * s + dy * c };
  }
  const speed = v => Math.hypot(v.vx, v.vy);

  function steer(v, t, yd, ydd, dt) {
    const sp = v.sp, L = sp.a + sp.b, c = Math.cos(v.th), s = Math.sin(v.th);
    const u = Math.max(v.vx * c + v.vy * s, 5);
    const thd = Math.atan2(ydd + 1.6 * (yd - v.y), u);
    const G = u / L, rd = 4.5 * wrap(thd - v.th);
    const cmd = clamp((rd + 1.5 * (rd - (v.wf ?? v.w))) / G, -0.12, 0.12);
    v.dCtl = (v.dCtl || 0) + (cmd - (v.dCtl || 0)) * Math.min(1, dt / 0.11);
    v.delta = v.dCtl;
  }

  function forces(v, t, dt) {
    const sp = v.sp, L = sp.a + sp.b, c = Math.cos(v.th), s = Math.sin(v.th);
    const u = v.vx * c + v.vy * s, lat = -v.vx * s + v.vy * c;
    let Fzf = sp.m * g0 * sp.b / L - sp.m * v.ax * sp.h / L;
    let Fzr = sp.m * g0 * sp.a / L + sp.m * v.ax * sp.h / L;
    const Fz0f = sp.m * g0 * sp.b / L, Fz0r = sp.m * g0 * sp.a / L;
    const df = 0.5 * RHO * (sp.ClA || 0) * (v.vx * v.vx + v.vy * v.vy);
    Fzf += 0.4 * df; Fzr += 0.6 * df;
    Fzf = Math.max(Fzf, 0.1 * Fz0f); Fzr = Math.max(Fzr, 0.1 * Fz0r);
    const d = v.delta, cd = Math.cos(d), sd = Math.sin(d);
    const vf = lat + sp.a * v.w, vr = lat - sp.b * v.w;
    const ufw = u * cd + vf * sd, vfw = -u * sd + vf * cd;
    // freinage (ABS) et propulsion
    const Fb = v.brake * sp.m, drive = v.drive || 0;
    const muF = sp.mu, muR = sp.mu * v.muR;
    const sg = (x) => Math.tanh(x / 0.5);
    let Fxf = -sg(ufw) * Math.min(Fb * 0.62, muF * Fzf * 0.95);
    let Fxr = -sg(u) * Math.min(Fb * 0.38, muR * Fzr * 0.95) + drive;
    const lim = (mu, Fz, Fx) => Math.sqrt(Math.max((mu * Fz) ** 2 - (0.75 * Fx) ** 2, 0));
    const Fyfm = lim(muF, Fzf, Fxf), Fyrm = lim(muR, Fzr, Fxr);
    const af = Math.atan2(vfw, Math.max(Math.abs(ufw), 1)), ar = Math.atan2(vr, Math.max(Math.abs(u), 1)) - (v.dr || 0);
    const Cf = sp.Cf * Fzf / Fz0f, Cr = sp.Cr * Fzr / Fz0r;
    const Fyf = Fyfm > 1 ? -Fyfm * Math.tanh(Cf * af / Fyfm) : 0;
    const Fyr = Fyrm > 1 ? -Fyrm * Math.tanh(Cr * ar / Fyrm) : 0;
    const Fbx = Fxf * cd - Fyf * sd + Fxr, Fby = Fxf * sd + Fyf * cd + Fyr;
    const tq = sp.a * (Fxf * sd + Fyf * cd) - sp.b * Fyr - (v.ctl === 'none' ? v.w * sp.I * 0.55 : 0);
    const V = Math.hypot(v.vx, v.vy), dr = 0.5 * RHO * sp.CdA * V;
    const Fwx = Fbx * c - Fby * s - dr * v.vx, Fwy = Fbx * s + Fby * c - dr * v.vy;
    v.ax += (Fbx / sp.m - v.ax) * Math.min(1, dt / 0.12);
    v.vx += Fwx / sp.m * dt; v.vy += Fwy / sp.m * dt; v.w += tq / sp.I * dt;
    // amortissement en lacet résiduel quand presque arrêté
    if (V < 3) v.w *= 1 - Math.min(1, dt * (3 - V));
    if (V < 0.4 && v.brake > 0) { v.vx = v.vy = 0; v.w *= 0.9; v.stopped = true; } else v.stopped = false;
    v.x += v.vx * dt; v.y += v.vy * dt; v.th += v.w * dt;
    v._slip = [Math.abs(vfw), Math.abs(vfw), Math.abs(vr), Math.abs(vr)];
    v._lock = v.brake > 6 && V > 4;
  }

  function impulse(A, B, px, py, nx, ny, e, muc) {
    const rax = px - A.x, ray = py - A.y;
    let vax = A.vx - A.w * ray, vay = A.vy + A.w * rax, rbx = 0, rby = 0, vbx = 0, vby = 0;
    const invA = 1 / A.sp.m, invIA = 1 / A.sp.I;
    let invB = 0, invIB = 0;
    if (B) { rbx = px - B.x; rby = py - B.y; vbx = B.vx - B.w * rby; vby = B.vy + B.w * rbx; invB = 1 / B.sp.m; invIB = 1 / B.sp.I; }
    const rvx = vax - vbx, rvy = vay - vby, vn = rvx * nx + rvy * ny;
    if (vn >= 0) return null;
    const raN = rax * ny - ray * nx, rbN = rbx * ny - rby * nx;
    const j = -(1 + e) * vn / (invA + invB + raN * raN * invIA + rbN * rbN * invIB);
    let tx = rvx - vn * nx, ty = rvy - vn * ny; const vt = Math.hypot(tx, ty);
    let jt = 0;
    if (vt > 1e-6) {
      tx /= vt; ty /= vt;
      const raT = rax * ty - ray * tx, rbT = rbx * ty - rby * tx;
      jt = clamp(vt / (invA + invB + raT * raT * invIA + rbT * rbT * invIB), 0, muc * j);
    } else { tx = ty = 0; }
    const Jx = j * nx - jt * tx, Jy = j * ny - jt * ty;
    A.vx += Jx * invA; A.vy += Jy * invA; A.w += (rax * Jy - ray * Jx) * invIA;
    if (B) { B.vx -= Jx * invB; B.vy -= Jy * invB; B.w -= (rbx * Jy - rby * Jx) * invIB; }
    return { j, vn: -vn, vt, Jx, Jy };
  }

  function run(scen, solo, vr) {
    vr = vr || {};
    const R = rng(scen.length * 7919 + 13 + (vr.seed || 0));
    const me = veh('gt3', 'gt3', 0, LANE[0], 300, { ctl: 'path', cruise: 0 });
    if (!solo && XC === null) { const r0 = run('reel', true); XC = r0.frames[Math.round(T_C * 60)].v[0][0]; }
    const V = [me];
    const tDiv = DIV[scen] + (vr.dDiv || 0);
    if (!solo) {
      // la voiture à 400 m et le camion sont à notre hauteur à T_C, comme dans le récit
      const vC = (XC + 0.6 - 400) / T_C * KMH, vT = 92;
      V.push(veh('voisine', 'car', 400 + (vr.cOff || 0), LANE[1], vC),
        veh('auto0', 'car', 12, LANE[1], 140),
        veh('auto1', 'car', 200, LANE[1], 130),
        veh('camion', 'truck', XC - 0.5 - vT / KMH * T_C + (vr.tOff || 0), LANE[2], vT));
    }
    const frames = [], events = [], parts = [], contacts = {}, near = {};
    let tRec = 0, t = 0;
    const T_MAX = solo ? T_C + 0.2 : 26;
    let allStill = 0;

    function contact(A, B, px, py, nx, ny, pen, e, muc) {
      const key = A.id + '|' + (B ? B.id : (ny > 0 ? 'mur' : 'muret'));
      const r = impulse(A, B, px, py, nx, ny, e, muc);
      // correction de position
      const wa = B ? B.sp.m / (A.sp.m + B.sp.m) : 1;
      A.x += nx * pen * 0.6 * wa; A.y += ny * pen * 0.6 * wa;
      if (B) { B.x -= nx * pen * 0.6 * (1 - wa); B.y -= ny * pen * 0.6 * (1 - wa); }
      let ep = contacts[key];
      if (!ep || t - ep.last > 0.6) {
        if (!r) return;
        const other = B ? B : null;
        ep = contacts[key] = { key, a: A.id, b: B ? B.id : key.split('|')[1], t0: t, last: t, x: px, y: py,
          vnMax: 0, spA: speed(A) * KMH, vA0: { vx: A.vx, vy: A.vy }, vB0: other ? { vx: other.vx, vy: other.vy } : null,
          ang: Math.abs(wrap(A.th - (other ? other.th : 0))) * 180 / Math.PI, angV: Math.abs(wrap(Math.atan2(A.vy, A.vx) - (other ? Math.atan2(other.vy, other.vx) : 0))) * 180 / Math.PI,
          rel: other ? Math.hypot(A.vx - other.vx, A.vy - other.vy) * KMH : speed(A) * KMH };
        events.push(ep);
        for (const v of [A, B]) if (v) {
          const l = toLocal(v, px, py); v.dents.push({ t, lx: l.lx, ly: l.ly, s: 0 });
          if (v.ctl !== 'none') { v.ctl = 'none'; v.brake = 9; v.drive = 0; v.muR = 1; }
        }
      }
      ep.last = t;
      if (r) {
        ep.vnMax = Math.max(ep.vnMax, r.vn);
        // Δv = plus forte variation de vitesse sur 0,15 s (durée d'un choc), pas le frottement qui suit
        (ep.js = ep.js || []).push([t, r.Jx, r.Jy]);
        while (ep.js[0][0] < t - 0.15) { const q = ep.js.shift(); ep.wx -= q[1]; ep.wy -= q[2]; }
        ep.wx = (ep.wx || 0) + r.Jx; ep.wy = (ep.wy || 0) + r.Jy;
        const jm = Math.hypot(ep.wx, ep.wy);
        ep.dvA = Math.max(ep.dvA || 0, jm / A.sp.m * KMH); if (B) ep.dvB = Math.max(ep.dvB || 0, jm / B.sp.m * KMH);
        for (const v of [A, B]) if (v) { const d = v.dents[v.dents.length - 1]; d.s = Math.min(1, d.s + r.j / 9000); }
        // débris et étincelles
        const nDeb = parts.length > 2200 ? 0 : Math.min(14, Math.floor(r.j / 1800));
        for (let i = 0; i < nDeb; i++) {
          const sp = (0.25 + 0.6 * R()) * (A.vx + (B ? B.vx : 0) * 0.5) / (B ? 1.5 : 1);
          parts.push({ k: 'd', t0: t, x: px, y: py, vx: sp + (R() - 0.5) * 8, vy: (R() - 0.5) * 10 + nx * 4 * R(),
            kf: 1.2 + R() * 1.5, s: 0.08 + R() * 0.22, r: R() * 6, c: R() < 0.5 ? (R() < 0.5 ? A.id : (B ? B.id : A.id)) : 'glass' });
        }
      }
      if (r && r.vt > 6 && t - (ep.spark || 0) > 0.025 && parts.length < 2200) for (let i = 0, n = (ep.spark = t, 2); i < n; i++)
        parts.push({ k: 's', t0: t, x: px, y: py, vx: A.vx * (0.5 + 0.4 * R()), vy: (R() - 0.5) * 6 + nx * 3, kf: 4, s: 0, r: 0, c: 0, life: 0.18 + 0.25 * R() });
    }

    while (t < T_MAX) {
      // pilotage
      for (const v of V) {
        if (v.ctl === 'path') {
          const yd = pathY(t, scen), ydd = (pathY(t + 0.01, scen) - pathY(t - 0.01, scen)) / 0.02;
          // le conducteur ne corrige que le lent (le rapide passe sous ses mains) : filtrage du lacet
          v.wf = (v.wf || 0) + (v.w - (v.wf || 0)) * Math.min(1, DT / 0.4);
          steer(v, t, yd, ydd, DT);
          v.dr = shimmyAmp(t, v.at250, scen) * Math.sin(2 * Math.PI * SH.f * (t - (v.at250 || 0)));
          v.delta = v.dCtl;
          const kmh = speed(v) * KMH;
          // freinage de 300 à 250, puis pied levé (ni frein ni accélérateur) pendant le guidonnage
          if (!v.at250 && kmh <= 250) v.at250 = t;
          // freinage de 300 à 250, puis la voiture reste vers 250 pendant le guidonnage
          v.drive = 0; v.brake = 0;
          if (!v.at250) v.brake = t < 0.2 ? 0 : 12;
          else v.drive = (250 / KMH - speed(v)) * 4000 + 0.5 * RHO * v.sp.CdA * speed(v) ** 2;
          if (scen === 'reel' && t > T_C + 2.4) { v.drive = 0; v.brake = kmh > 180 ? 2.2 : 0; }
          if (scen !== 'reel' && t >= tDiv) v.brake = 6;
          if (scen === 'spin' && t >= tDiv) { v.ctl = 'spin'; v.t0 = t; }
          if ((scen === 'mur' || scen === 'voiture') && t >= tDiv) { v.ctl = 'snap'; v.t0 = t; v.d0 = v.delta; v.snapD = (scen === 'mur' ? -SNAP.mur : SNAP.voiture) * (vr.snapK || 1); }
        } else if (v.ctl === 'snap') {
          // le volant échappe : coup de volant brutal, la voiture part en travers
          const k = t - v.t0;
          v.dr = SH.peak * (1 + 1.5 * smooth(k / 0.4)) * Math.sin(2 * Math.PI * SH.f * (t - (v.at250 || 0)));
          v.delta = v.d0 + (v.snapD - v.d0) * smooth(k / 0.3);
          if (k > 1.0) v.dr = 0;
          v.brake = 6; v.drive = 0;
          if (k > 1.2) v.ctl = 'none';
        } else if (v.ctl === 'spin') {
          const k = t - v.t0;
          v.muR = k < 1.1 ? 1 - 0.5 * smooth(k / 0.25) : 0.5 + 0.5 * smooth((k - 1.1) / 0.4);
          const sk = vr.spinK || 1, dc = sk * (k < 0.3 ? 0.022 * Math.sin(Math.PI * k / 0.3) : (k < 0.65 ? -0.03 : 0)) ;
          v.dr = k < 0.8 ? SH.peak * 2 * Math.sin(2 * Math.PI * SH.f * (t - (v.at250 || 0))) : 0;
          v.delta += (dc - v.delta) * Math.min(1, DT / 0.08);
          v.brake = 9;
          if (k > 1.6) { v.ctl = 'none'; v.muR = 1; }
        } else if (v.ctl === 'lane') {
          steer(v, t, v.lane, 0, DT);
          // danger devant dans ma voie ?
          let target = v.cruise;
          for (const o of V) if (o !== v) {
            const dx = o.x - v.x;
            if (dx <= 0 || dx > 170) continue;
            const inLane = Math.abs(o.y - v.lane) < 2.9;
            const wild = o.ctl === 'none' || o.ctl === 'spin' || Math.abs(wrap(o.th)) > 0.12;
            if (wild && (inLane || Math.abs(o.y - v.lane) < 4.5) && v.hazardT === null) v.hazardT = t;
            if (!wild && Math.abs(o.y - v.lane) < 1.5 && dx < 130) target = Math.min(target, speed(o) + Math.max(0, dx - 45) / 5);
          }
          if (v.hazardT !== null && t > v.hazardT + 0.9) { v.brake = 9; v.drive = 0; }
          else { v.brake = 0; v.drive = clamp((target - speed(v)) * v.sp.m * 1.5, -4 * v.sp.m, 3 * v.sp.m) + 0.5 * RHO * v.sp.CdA * speed(v) ** 2; }
        } else { v.delta *= 1 - Math.min(1, DT / 0.2); v.drive = 0; v.brake = 9; }
      }
      for (const v of V) forces(v, t, DT);
      // chocs contre les murs
      for (const v of V) for (const p of corners(v)) {
        if (p.y < ROAD.wall) contact(v, null, p.x, p.y, 0, 1, ROAD.wall - p.y, 0.15, 0.4);
        else if (p.y > ROAD.bar) contact(v, null, p.x, p.y, 0, -1, p.y - ROAD.bar, 0.15, 0.4);
      }
      // chocs entre véhicules
      for (let i = 0; i < V.length; i++) for (let k = i + 1; k < V.length; k++) {
        const A = V[i], B = V[k];
        if (Math.abs(A.x - B.x) > 25 || Math.abs(A.y - B.y) > 8) continue;
        for (const [P, Q] of [[A, B], [B, A]]) for (const p of corners(P)) {
          const l = toLocal(Q, p.x, p.y), hw = Q.sp.wid / 2;
          if (l.lx < Q.sp.lf && l.lx > -Q.sp.lr && Math.abs(l.ly) < hw) {
            const pens = [Q.sp.lf - l.lx, l.lx + Q.sp.lr, hw - l.ly, l.ly + hw];
            const m = pens.indexOf(Math.min(...pens));
            const ln = [[1, 0], [-1, 0], [0, 1], [0, -1]][m];
            const c = Math.cos(Q.th), s = Math.sin(Q.th);
            const nx = ln[0] * c - ln[1] * s, ny = ln[0] * s + ln[1] * c;
            contact(P, Q, p.x, p.y, nx, ny, pens[m], 0.2, 0.45);
          }
        }
      }
      // traces de pneus
      for (const v of V) {
        const c = Math.cos(v.th), s = Math.sin(v.th);
        for (let w = 0; w < 4; w++) {
          const lx = w < 2 ? v.sp.a : -v.sp.b, ly = (w % 2 ? 1 : -1) * v.sp.tw;
          const on = (v._slip[w] > 2.5 || v._lock) && speed(v) > 1;
          if (on && t - (v.skidOn[w] || -1) > 0.03) {
            const tr = v.skid[w];
            let seg = tr[tr.length - 1];
            if (!seg || seg.end < t - 0.06) { seg = { pts: [], end: t }; tr.push(seg); }
            seg.pts.push([v.x + lx * c - ly * s, v.y + lx * s + ly * c, t, clamp(0.25 + v._slip[w] / 25, 0.25, 0.8)]); seg.end = t; v.skidOn[w] = t;
          }
        }
      }
      t += DT;
      if (t >= tRec && !solo && !events.length) {
        // écarts minimaux (mur, autres véhicules) tant qu'il n'y a pas eu de choc
        const cm = corners(me), yMin = Math.min(...cm.map(p => p.y)), yMax = Math.max(...cm.map(p => p.y));
        const keep = (k, gap, x, y) => { if (gap < 1.6 && (!near[k] || gap < near[k].gap)) near[k] = { k, gap, t, x, y }; };
        keep('mur', yMin - ROAD.wall, me.x, ROAD.wall);
        for (const o of V) if (o !== me) {
          const co = corners(o), ox0 = Math.min(...co.map(p => p.x)), ox1 = Math.max(...co.map(p => p.x));
          const mx0 = Math.min(...cm.map(p => p.x)), mx1 = Math.max(...cm.map(p => p.x));
          if (mx1 > ox0 && mx0 < ox1) keep(o.id, Math.min(...co.map(p => p.y)) - yMax, Math.max(mx0, ox0) / 2 + Math.min(mx1, ox1) / 2, (yMax + Math.min(...co.map(p => p.y))) / 2);
        }
      }
      if (t >= tRec) {
        frames.push({ t, v: V.map(v => [v.x, v.y, v.th, speed(v) * KMH, v.brake > 1 ? 1 : 0, v.delta, v.vx, v.vy, v.w]) });
        tRec += REC;
      }
      const moving = scen === 'reel' ? true : V.some(v => (v === me || v.ctl === 'none') && speed(v) > 0.4);
      allStill = moving ? 0 : allStill + DT;
      if (scen === 'reel' && t > T_C + 5) break;
      if (allStill > 1.5) break;
    }
    for (const ep of events) delete ep.js;
    return { scen, tDiv, at250: me.at250, near: Object.values(near).sort((a, b) => a.t - b.t), frames, events, parts, veh: V.map(v => ({ id: v.id, kind: v.kind, sp: v.sp, dents: v.dents, skid: v.skid })), T: frames[frames.length - 1].t };
  }

  const surv = (r, id) => r.events.filter(e => e.a === id || e.b === id).reduce((p, e) => p * (1 - Math.min(1, (((e.a === id ? e.dvA : e.dvB) || 0) / 114) ** 4)), 1);
  const API = { surv, tune(o) { ({ MUR_Y = MUR_Y, MUR_T = MUR_T, VOI_Y = VOI_Y, VOI_T = VOI_T } = o); if (o.AMP) o.AMP.forEach((a, i) => AMP[i] = a); if (o.DIV) Object.assign(DIV, o.DIV); if (o.SNAP) Object.assign(SNAP, o.SNAP); if (o.SH) Object.assign(SH, o.SH); XC = null; }, run, ROAD, LANE, SPEC, T_DIV, T_C, DIV, KMH };
  if (typeof module !== 'undefined') module.exports = API; else G.CrashSim = API;
})(typeof window !== 'undefined' ? window : globalThis);
