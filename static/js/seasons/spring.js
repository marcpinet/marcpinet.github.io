import Season from './season.js';

/* Spring. Dandelions grow on the ground and on the photo. The pointer pushes air (G, the
   gusts): stems bend, seeds leave and drift, and some take root where they land.

   H plants, S seeds in flight, L where plants may grow. */

export default class Spring extends Season {
  gusts(dt, life) {
    for (const [x0, y0, x1, y1, d] of this.seg) {
      let vx = (x1 - x0) / d,
        vy = (y1 - y0) / d;
      const s = Math.hypot(vx, vy),
        k = s > 1500 ? 1500 / s : 1;
      if (s < 30) continue;
      const n = Math.min(6, 1 + Math.floor(Math.hypot(x1 - x0, y1 - y0) / 34));
      for (let i = 1; i <= n; i++)
        this.G.push({
          x: x0 + ((x1 - x0) * i) / n,
          y: y0 + ((y1 - y0) * i) / n,
          vx: vx * k,
          vy: vy * k,
          t: 0,
          n,
        });
    }
    for (const g of this.G) g.t += dt / life;
    this.G = this.G.filter((g) => g.t < 1);
    if (this.G.length > 60) this.G.splice(0, this.G.length - 60);
  }
  wind(x, y, r) {
    let a = 0,
      b = 0,
      m = 0;
    for (const g of this.G) {
      const dx = x - g.x,
        dy = y - g.y,
        f = Math.exp(-(dx * dx + dy * dy) / (2 * r * r)) * (1 - g.t);
      if (f < 0.01) continue;
      if (g.p) {
        const D = Math.hypot(dx, dy) || 1;
        a += (dx / D) * g.p * f;
        b += (dy / D) * g.p * f;
      } else {
        a += g.vx * f;
        b += g.vy * f;
      }
      m += f;
    }
    return m > 1 ? [a / m, b / m] : [a, b];
  }

  init(c) {
    this.c2 = c.getContext('2d');
    this.G = [];
    this.H = [];
    this.S = [];
    this.L = [];
    this.nx = 0;
    return true;
  }
  fit() {
    const old = this.L;
    this.HT = this.zone.offsetHeight;
    this.K = this.boxes('.hero-bio, .hero-link, .hero-badge, .hero-name');
    const ph = this.boxes('.hero-photo')[0];
    this.L = [
      { x: ph.x, y: ph.y, w: ph.w, i: 0, r: 3, max: 1 },
      { x: 0, y: this.HT - 9, w: this.w, i: 1, r: 0, max: Math.max(3, Math.round(this.w / 150)) },
    ];
    for (const h of this.H) {
      const l = this.L[h.l.i];
      h.l = l;
      h.x = l.x + h.u * l.w;
      h.H = Math.min(h.H, this.room(l, h.x) - 6);
    }
    for (const s of this.S)
      if (s.l) {
        const p = s.l;
        s.l = this.L[p.i];
        s.y = s.l.y;
      }
    if (!old.length)
      for (const l of this.L)
        (l.i
          ? this.w < 700
            ? [
                [0.12, 92],
                [0.24, 54],
                [0.84, 104],
                [0.93, 60],
              ]
            : [
                [0.052, 74],
                [0.108, 112],
                [0.131, 66],
                [0.205, 90],
                [0.36, 46],
                [0.655, 54],
                [0.795, 82],
                [0.862, 116],
                [0.887, 70],
                [0.952, 92],
              ]
          : [[0.76, 38]]
        ).forEach(([u, H], i) => {
          const x = l.x + u * l.w;
          this.sprout(l, x, i * 0.22, H) || this.sprout(l, null, i * 0.22);
        });
    if (this.still) for (const h of this.H) h.g = h.op = 1;
  }
  room(l, x) {
    let b = Math.max(8, l.y - 124);
    for (const q of this.K)
      if (q.y + q.h < l.y + 2 && x > q.x - 24 && x < q.x + q.w + 24) b = Math.max(b, q.y + q.h);
    return l.y - b;
  }
  sprout(l, x, wait, HH) {
    let X = x,
      k = 0;
    while (k++ < 30) {
      if (x === null) {
        const m = this.H.filter((h) => h.l === l),
          q = m[Math.floor(Math.random() * m.length)];
        X =
          q && Math.random() < 0.72 && k < 14
            ? q.x + (Math.random() < 0.5 ? -1 : 1) * (28 + 26 * Math.random())
            : l.x + l.w * (l.i ? 0.02 : 0.2) + Math.random() * l.w * (l.i ? 0.96 : 0.6);
      }
      if (
        X > l.x + 14 &&
        X < l.x + l.w - 14 &&
        this.room(l, X) > 36 &&
        this.H.every((h) => h.l !== l || Math.abs(h.x - X) > 27)
      )
        break;
      if (x !== null) return false;
    }
    if (k > 30) return false;
    const H = Math.min(this.room(l, X) - 6, HH || 38 + 68 * Math.random()),
      R = Math.max(8.5, Math.min(17.5, H * (0.185 + 0.03 * Math.random()))),
      n = R > 13 ? 44 : 25,
      sd = [];
    for (let i = 0; i < n; i++) {
      const z = 1 - (2 * (i + 0.5)) / n,
        a = i * 2.39996,
        r = Math.sqrt(1 - z * z);
      sd.push({ x: r * Math.cos(a), y: r * Math.sin(a), z, on: 1 });
    }
    this.H.push({
      l,
      x: X,
      u: (X - l.x) / l.w,
      H: H - R * 0.6,
      R,
      sd,
      n,
      g: -(wait || 0),
      op: 0,
      th: 0,
      om: 0,
      le: (Math.random() - 0.5) * 0.34,
      p: Math.random() * 6,
      sp: 0.8 + Math.random() * 0.5,
      bare: 0,
    });
    return true;
  }
  tip(h) {
    const L = h.H * this.ez(h.g),
      t = h.th + h.le;
    return [h.x + Math.sin(t) * L, h.l.y - Math.cos(t) * L];
  }
  ez(v) {
    v = Math.max(0, Math.min(1, v));
    return 1 - (1 - v) ** 3;
  }
  fly(x, y, vx, vy) {
    if (this.S.length < 420)
      this.S.push({
        x,
        y,
        vx: vx * (0.35 + 1.1 * Math.random()) + (Math.random() - 0.5) * 46,
        vy: vy * (0.4 + Math.random()) - Math.random() * 38,
        m: 0.25 + 0.75 * Math.random(),
        a: 0,
        p: Math.random() * 6.3,
        k: 0.62 + Math.random() * 0.5,
        t: 0,
        l: null,
        e: 1,
      });
  }
  tap(x, y) {
    if (!this.active) return;
    this.G.push({ x, y: y + 6, p: 620, t: 0 });
  }
  tick(dt) {
    if (!this.active) return;
    this.gusts(dt, 0.34);
    const T = this.T;
    for (const h of this.H) {
      if (h.g < 1) h.g += dt * 0.42 * h.sp;
      if (h.g > 0.55 && h.op < 1 && !h.bare) h.op = Math.min(1, h.op + dt * 0.8);
      const [x, y] = this.tip(h),
        w = this.wind(x, y, 34),
        s = Math.hypot(w[0], w[1]),
        br = 5 * Math.sin(T * 0.8 + h.x * 0.008) + 3 * Math.sin(T * 1.7 + h.p);
      h.om +=
        (-34 * h.th - 3.1 * h.om + (w[0] * 0.045 + br * 0.11) * (1 - 0.4 * Math.abs(h.th))) * dt;
      h.th = Math.max(-1.15, Math.min(1.15, h.th + h.om * dt));
      if (h.op > 0.6 && s > 60) {
        const f = (Math.min(s, 1100) / 300) ** 1.5 * 7 * dt;
        for (const d of h.sd)
          if (
            d.on &&
            Math.random() < f * (0.35 + 0.9 * Math.max(0, -(d.x * w[0] + d.y * w[1]) / s))
          ) {
            d.on = 0;
            h.n--;
            this.fly(
              x + d.x * h.R * 0.8,
              y + d.y * h.R * 0.8,
              w[0] * 0.34 + d.x * 24,
              w[1] * 0.3 + d.y * 24 - 14,
            );
          }
      }
      if (!h.n) {
        h.bare += dt;
        if (h.bare > 2.4) h.out = (h.out || 0) + dt * 0.9;
      }
    }
    this.H = this.H.filter((h) => !(h.out >= 1));
    for (const s of this.S) {
      s.t += dt;
      if (s.l) {
        s.e -= dt * 0.3;
        continue;
      }
      const w = this.wind(s.x, s.y, 46),
        q = Math.min(1, dt * (Math.abs(w[0]) + Math.abs(w[1]) > 40 ? 5 : 1.5));
      s.vx +=
        (w[0] * 0.55 * s.m +
          9 * Math.sin(T * 0.5 + s.y * 0.012) +
          8 * Math.sin(T * 1.1 * s.k + s.p) +
          4 -
          s.vx) *
        q *
        (0.45 + 0.75 * s.m);
      s.vy += (w[1] * 0.55 * s.m + 15 * s.k + 6 * Math.sin(T * 0.9 + s.p * 2) - s.vy) * q;
      const y0 = s.y;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.a += (Math.max(-1.1, Math.min(1.1, s.vx * 0.012)) - s.a) * Math.min(1, dt * 4);
      if (s.vy > 0)
        for (const l of this.L)
          if (s.x > l.x + 8 && s.x < l.x + l.w - 8 && y0 <= l.y && s.y >= l.y) {
            s.y = l.y;
            s.l = l;
            if (this.H.filter((h) => h.l === l).length < l.max + 2 && Math.random() < 0.5)
              this.sprout(l, s.x, 1.2);
          }
      if (s.t > 30) s.e -= dt * 0.5;
    }
    this.S = this.S.filter((s) => s.e > 0 && s.y < this.HT + 20 && s.x > -40 && s.x < this.w + 40);
    this.nx -= dt;
    if (this.nx < 0) {
      this.nx = 1.6;
      for (const l of this.L)
        if (this.H.filter((h) => h.l === l && !h.bare).length < l.max) {
          this.sprout(l, null, 0);
          break;
        }
      if (this.S.length < 3)
        this.fly(
          Math.random() < 0.5 ? Math.random() * this.w * 0.2 : this.w * (0.8 + 0.2 * Math.random()),
          -10 + Math.random() * this.h * 0.3,
          0,
          8,
        );
    }
  }
  puff(c, x, y, a, sp, n, L) {
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1) - 0.5) * 2,
        u = a + t * sp,
        r = L * (1 - 0.1 * t * t),
        m = a + t * sp * 0.55;
      c.moveTo(x, y);
      c.quadraticCurveTo(
        x + Math.cos(m) * r * 0.55,
        y + Math.sin(m) * r * 0.55,
        x + Math.cos(u) * r,
        y + Math.sin(u) * r,
      );
    }
  }
  paint() {
    const c0 = this.c2,
      dk = this.dark,
      d = this.d;
    const c = c0;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    c.lineCap = 'round';
    const st = dk ? [132, 146, 120] : [128, 146, 110],
      s2 = dk ? [96, 104, 90] : [168, 178, 150],
      hr = dk ? '236,232,238' : '104,99,114',
      ak = dk ? '176,154,122' : '128,104,78',
      rgb = (v, a) => 'rgba(' + v + ',' + a + ')';
    {
      const y = this.HT - 9,
        g = c.createLinearGradient(0, 0, this.w, 0);
      g.addColorStop(0, rgb(s2, 0));
      g.addColorStop(0.12, rgb(s2, 0.75));
      g.addColorStop(0.88, rgb(s2, 0.75));
      g.addColorStop(1, rgb(s2, 0));
      c.strokeStyle = g;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, y + 1);
      c.lineTo(this.w, y + 1);
      c.stroke();
    }
    for (const h of this.H) {
      if (h.g <= 0 || h.l.y < -10 || h.l.y > this.h + 130) continue;
      const z = 1 - (h.out || 0),
        L = h.H * this.ez(h.g) * z,
        t = h.th + h.le,
        bx = h.x,
        by = h.l.y + 1,
        x = bx + Math.sin(t) * L,
        y = by - Math.cos(t) * L,
        mx = bx + Math.sin(t * 0.15) * L * 0.6,
        my = by - L * 0.6;
      c.globalAlpha = Math.min(1, z * 2);
      const g = c.createLinearGradient(bx, by, x, y);
      g.addColorStop(0, rgb(s2, 1));
      g.addColorStop(1, rgb(st, 1));
      c.strokeStyle = g;
      c.lineWidth = 1.05 + h.R * 0.022;
      c.beginPath();
      c.moveTo(bx, by);
      c.quadraticCurveTo(mx, my, x, y);
      c.stroke();
      const an = Math.atan2(y - my, x - mx),
        R = h.R * this.ez(h.op);
      c.strokeStyle = rgb(st, 0.9);
      c.lineWidth = 0.8;
      c.beginPath();
      for (let i = -2; i <= 2; i++) {
        if (!i) continue;
        const u = an + 3.1416 + i * 0.42;
        c.moveTo(x, y);
        c.quadraticCurveTo(
          x + Math.cos(u) * h.R * 0.16,
          y + Math.sin(u) * h.R * 0.16,
          x + Math.cos(u + i * 0.28) * h.R * 0.3,
          y + Math.sin(u + i * 0.28) * h.R * 0.3,
        );
      }
      c.stroke();
      c.fillStyle = rgb(ak, 1);
      c.beginPath();
      c.arc(x, y, h.R * 0.1 * z + 0.5, 0, 7);
      c.fill();
      if (R < 1) continue;
      const fr = h.n / h.sd.length;
      const G = c.createRadialGradient(x, y, R * 0.1, x, y, R * 1.12);
      G.addColorStop(0, rgb(hr, 0.02));
      G.addColorStop(0.72, rgb(hr, (dk ? 0.13 : 0.1) * fr));
      G.addColorStop(1, rgb(hr, 0));
      c.fillStyle = G;
      c.beginPath();
      c.arc(x, y, R * 1.12, 0, 7);
      c.fill();
      const rt = t * 0.8,
        C = Math.cos(rt),
        S = Math.sin(rt);
      for (let k = 0; k < 2; k++) {
        c.strokeStyle = rgb(hr, k ? (dk ? 0.46 : 0.4) : dk ? 0.2 : 0.16);
        c.lineWidth = k ? 0.55 : 0.45;
        c.beginPath();
        for (const q of h.sd) {
          if (!q.on || q.z > 0 !== !!k) continue;
          const X = q.x * C - q.y * S,
            Y = q.x * S + q.y * C,
            u = x + X * R * 0.72,
            v = y + Y * R * 0.72;
          c.moveTo(x + X * R * 0.12, y + Y * R * 0.12);
          c.lineTo(u, v);
          this.puff(
            c,
            u,
            v,
            Math.atan2(Y, X),
            0.85 + Math.abs(q.z) * 1.9,
            9,
            h.R * 0.33 * (0.4 + 0.6 * h.op),
          );
        }
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    for (const s of this.S) {
      const y = s.y;
      if (y < -20 || y > this.h + 20) continue;
      const e = Math.max(0, Math.min(1, s.e, s.t * 4 + 0.4)),
        a = s.l ? 0.5 : s.a,
        ux = Math.sin(a),
        uy = -Math.cos(a),
        k = 5.4 * s.k;
      c.globalAlpha = e * (0.45 + (0.55 * (s.k - 0.62)) / 0.5);
      c.strokeStyle = rgb(hr, 0.6);
      c.lineWidth = 0.5;
      c.beginPath();
      c.moveTo(s.x, y);
      c.lineTo(s.x + ux * k * 1.5, y + uy * k * 1.5);
      this.puff(c, s.x + ux * k * 1.5, y + uy * k * 1.5, a - 1.571, 1.22, 11, k);
      c.stroke();
      c.strokeStyle = rgb(ak, 0.9);
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(s.x, y);
      c.lineTo(s.x - ux * 2.6 * s.k, y - uy * 2.6 * s.k);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
}
