import Season from './season.js';

/* Winter. Snow settles on every block of the band, on a roof of icicles under the menu and on
   the ground. It can be swept, rolled into balls, thrown (a ball splats on what it hits),
   stacked into a snowman; a click shakes a block, a quick move breaks the icicles.

   Every snowy edge is a "ledge" in L: b is its height per 2 px column, h the snow on it,
   m what it holds. B balls, Q powder, F flakes, S splats, I icicles, J falling icicles. */

export default class Winter extends Season {
  init(c) {
    this.c2 = c.getContext('2d');
    this.B = [];
    this.Q = [];
    this.F = [];
    this.S = [];
    this.I = [];
    this.J = [];
    this.L = [];
    this.gr = {};
    this.sp = {};
    return true;
  }
  stackOn(b, a) {
    b.sup = a;
    b.on = null;
    b.vx = b.vy = 0;
    b.ox = Math.max(-a.r * 0.16, Math.min(a.r * 0.16, (b.x - a.x) * 0.2));
    b.st = 0;
    if (b.r > a.r * 0.92) b.r = a.r * 0.92;
    this.dust(b.x, a.y - a.r, 7, 0, -20, 60);
  }
  grain(dots) {
    const e = document.createElement('canvas'),
      x = e.getContext('2d');
    e.width = e.height = 128;
    for (let i = 0; i < 900; i++) {
      x.globalAlpha = 0.05 + 0.2 * Math.random();
      x.fillStyle = dots[i % dots.length];
      x.beginPath();
      x.arc(Math.random() * 128, Math.random() * 128, 0.3 + 0.6 * Math.random(), 0, 7);
      x.fill();
    }
    return this.c2.createPattern(e, 'repeat');
  }
  fit() {
    const old = this.L,
      nar = this.w < 700;
    this.HT = this.zone.offsetHeight;
    this.L = [];
    this.R = [];
    const led = (q, r, cap, o) => {
      const n = Math.max(6, Math.round(q.w / 2)),
        l = {
          x: q.x,
          y: q.y,
          w: n * 2,
          bh: q.h,
          n,
          r,
          cap,
          b: new Float32Array(n),
          m: new Float32Array(n),
          h: new Float32Array(n),
          e: new Float32Array(n),
          c: 0,
          t: -9,
          e0: q.e,
          i: this.L.length,
          ...o,
        },
        z = Math.random() * 9,
        tp = Math.min(cap * 1.25, l.w * 0.22);
      for (let j = 0; j < n; j++) {
        const X = j * 2 + 1,
          d = Math.min(X, l.w - X),
          u = Math.min(1, d / tp);
        l.b[j] = q.y + (d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) : 0);
        l.m[j] =
          (o && o.fl ? 1 : (1 - (1 - u) ** 2.2) ** 0.55) *
          cap *
          (1 +
            (l.w > 200 ? 0.13 : 0.06) * Math.sin(X * 0.011 + z) +
            0.07 * Math.sin(X * 0.037 + z * 2));
        l.e[j] = 0.3 * Math.sin(X * 0.19 + z * 3) + 0.2 * Math.sin(X * 0.43 + z * 5);
      }
      const p = old[l.i];
      if (p && p.n === n) {
        l.h.set(p.h);
        l.t = p.t;
      } else for (let j = 0; j < n; j++) l.h[j] = l.m[j] * 0.72;
      this.L.push(l);
      return l;
    };
    for (const [s, r, cap, big] of [
      ['.hero-photo', 3, 13, 1],
      ['.hero-badge', 3, 4.5, 0],
      ['.hero-link', 3, 5, 0],
    ])
      for (const q of this.boxes(s)) {
        led(q, r, cap, { big, s });
        this.R.push(q);
      }
    {
      const cw = Math.min(this.w - 40, 632);
      led({ x: (this.w - cw) / 2, y: -3, w: cw, h: 3 }, 0, 0.01, { s: 'roof' });
    }
    led({ x: -6, y: this.HT - 26, w: this.w + 12, h: 0 }, 0, nar ? 16 : 24, { fl: 1, big: 1 });
    if (!this.I.length || this.iw !== this.w) {
      this.iw = this.w;
      this.I = [];
      for (const l of this.L) {
        if (!['.hero-photo', 'roof'].includes(l.s)) continue;
        const mx = l.s === 'roof' ? 26 : 12,
          n = l.s === 'roof' ? Math.round(l.w / 27) : 4;
        let c = 0;
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5 + (Math.random() - 0.5) * 0.8) / n;
          c = Math.random() < 0.42 ? Math.random() : c * 0.55;
          const len = 4 + (mx - 4) * (0.35 + 0.65 * Math.random()) * (0.32 + 0.68 * c);
          if (u * l.w < l.r + 5 || u * l.w > l.w - l.r - 5) continue;
          this.I.push({
            l: l.i,
            u,
            len,
            w: 1.6 + len * 0.08,
            g: 0.75 + 0.25 * Math.random(),
            k: Math.random(),
          });
        }
      }
    }
    for (const b of this.B) {
      const p = b.on;
      if (p) b.on = this.L[p.i] || null;
    }
    if (!this.F.length) {
      const n = Math.round(
        120 * Math.max(0.38, Math.min(1, this.w / 1280)) * Math.min(2, Math.max(1, this.h / 900)),
      );
      for (let i = 0; i < n; i++) this.F.push(this.one(1));
    }
  }
  one(a) {
    const q = Math.random(),
      z = q < 0.5 ? 0 : q < 0.88 ? 1 : 2;
    return {
      z,
      x: Math.random() * (this.w + 120) - 60,
      y: a ? Math.random() * this.h : -12 - Math.random() * 40,
      r: [0.7 + 0.6 * Math.random(), 1.4 + 1.1 * Math.random(), 2.9 + 2.1 * Math.random()][z],
      v: [20 + 10 * Math.random(), 34 + 16 * Math.random(), 58 + 26 * Math.random()][z],
      a: [0.4 + 0.35 * Math.random(), 0.65 + 0.35 * Math.random(), 0.3 + 0.22 * Math.random()][z],
      p: Math.random() * 6.3,
      k: 0.6 + 0.8 * Math.random(),
      vx: 0,
      vy: 30,
    };
  }
  bin(l, x) {
    return Math.max(0, Math.min(l.n - 1, Math.floor((x - l.x) / 2)));
  }
  over(x, y0, y1, f, no) {
    for (const l of this.L) {
      if (l === no || l.s === 'roof' || x < l.x || x >= l.x + l.w) continue;
      const j = this.bin(l, x),
        t = l.b[j] - l.h[j] * f;
      if (y0 <= t + 0.5 && y1 >= t) return [l, t, j];
    }
    return null;
  }
  dust(x, y, n, vx, vy, s, no, R) {
    for (let i = 0; i < n && this.Q.length < 950; i++)
      this.Q.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 4,
        vx: vx + (Math.random() - 0.5) * 2 * s,
        vy: vy + (Math.random() - 0.6) * 1.4 * s,
        r: (0.6 + 1.5 * Math.random() ** 2) * (R || 1),
        t: 0,
        no: no || null,
        c: Math.random(),
      });
  }
  ball(x, y, r) {
    const pt = [];
    for (let i = 0; i < 16; i++) pt.push(0.97 + 0.06 * Math.random());
    return { x, y, r, vx: 0, vy: 0, a: 0, on: null, sup: null, pt, t: 0 };
  }
  bump(e, k) {
    if (e && e.animate)
      e.animate(
        [
          { transform: 'none' },
          { transform: 'translateY(' + 2.6 * k + 'px)' },
          { transform: 'translateY(' + -1.2 * k + 'px)' },
          { transform: 'none' },
        ],
        { duration: 240, easing: 'ease-out' },
      );
  }
  shed(l, x0, x1, keep) {
    let A = 0;
    const a = this.bin(l, x0),
      z = this.bin(l, x1),
      G = [];
    for (let j = a; j <= z; j++) {
      const e = Math.min(1, (j - a + 1) / 5, (z - j + 1) / 5),
        q = Math.max(0, l.h[j] - keep) * e;
      l.h[j] -= q;
      A += q * 2;
      G.push(q);
    }
    if (A < 6) return;
    const n = Math.min(260, Math.round(A * 0.15));
    for (let i = 0; i < n; i++) {
      const j = a + Math.floor(Math.random() * G.length),
        q = G[j - a];
      if (Math.random() * l.cap > q + 1) continue;
      this.Q.push({
        x: l.x + j * 2 + 1,
        y: l.b[j] - Math.random() * q,
        vx: (Math.random() - 0.5) * 44,
        vy: 8 + 90 * Math.random() ** 2,
        r: 0.8 + 2.6 * Math.random() ** 2.4,
        t: 0,
        no: l,
        c: Math.random(),
      });
    }
  }
  snap(i, vx, vy) {
    const l = this.L[i.l],
      len = i.len * i.g;
    if (len < 3) return;
    this.J.push({
      x: l.x + i.u * l.w,
      y: l.y + l.bh,
      len,
      w: i.w,
      vx: vx * 0.18,
      vy: 30 + Math.max(0, vy) * 0.15,
      a: 0,
      va: vx * 0.006 + (Math.random() - 0.5) * 2,
      no: l,
      k: i.k,
    });
    this.dust(l.x + i.u * l.w, l.y + l.bh + 1, 3, vx * 0.05, 10, 26);
    i.g = -0.25;
  }
  crack(x, y, n) {
    for (let i = 0; i < n; i++)
      this.Q.push({
        x,
        y: y - 2,
        vx: (Math.random() - 0.5) * 210,
        vy: -40 - Math.random() * 150,
        r: 1.2 + 1.8 * Math.random(),
        t: 0,
        ice: 1,
        a: Math.random() * 6,
        va: (Math.random() - 0.5) * 18,
        c: Math.random(),
      });
    this.dust(x, y - 2, 5, 0, -30, 50);
  }
  // held above a finger, which would hide it
  get lift() {
    return this.touch ? 34 : 0;
  }
  // a ball, or the snow of the ground to make one
  grab(x, y, link) {
    if (link) return false;
    const reach = this.touch ? 24 : 9;
    let b = null,
      bd = 1e9;
    for (const q of this.B) {
      const d = Math.hypot(q.x - x, q.y - y);
      if (d < q.r + reach && d < bd) {
        bd = d;
        b = q;
      }
    }
    if (b) return this.take(b);
    for (const l of this.L) {
      if (!l.big || x < l.x + 3 || x > l.x + l.w - 3) continue;
      const j = this.bin(l, x);
      if (
        y < l.b[j] - l.h[j] - reach ||
        y > l.b[j] + (this.touch ? 40 : 5) ||
        l.h[j] < (this.touch ? 1.4 : 2.5)
      )
        continue;
      if (!this.touch) return this.gather(l, x, y);
      // a finger may want to sweep sideways or to pick up: drag() will tell
      this.scoop = { l, x, y, side: false };
      return true;
    }
    return false;
  }
  drag(x, y) {
    const s = this.scoop;
    if (!s || s.side) return;
    const up = s.y - y,
      side = Math.abs(x - s.x);
    if (up > 12 && up > side) {
      this.scoop = null;
      this.gather(s.l, s.x, s.y);
    } else if (side > 10) s.side = true;
  }
  gather(l, x, y) {
    const wide = this.touch ? 44 : 28; // a finger takes a larger handful
    let q = 0;
    for (let i = this.bin(l, x - wide), e = this.bin(l, x + wide); i <= e; i++) {
      const c =
        Math.max(0, l.h[i] - 1.2) * Math.max(0, 1 - ((l.x + i * 2 + 1 - x) / (wide + 1)) ** 2);
      l.h[i] -= c;
      q += c * 2;
    }
    if (q <= (this.touch ? 20 : 50)) return false;
    const b = this.ball(
      x,
      y,
      Math.max(this.touch ? 9 : 6, Math.min(12, Math.sqrt((q * 0.4) / 3.14))),
    );
    this.B.push(b);
    this.dust(x, y, 8, 0, -20, 50);
    return this.take(b);
  }
  take(b) {
    for (const q of this.B)
      if (q.sup === b) {
        q.sup = null;
        q.vy = 0;
      }
    b.on = b.sup = null;
    this.hd = b;
    this.hs = [];
    document.body.style.userSelect = 'none';
    return true;
  }
  drop() {
    this.scoop = null;
    const b = this.hd;
    if (!b) return;
    this.hd = null;
    document.body.style.userSelect = '';
    const p = (this.hs || [])[0],
      d = p ? Math.max(0.016, this.T - p[2] + 0.008) : 1;
    let vx = p ? (this.P.x - p[0]) / d : 0,
      vy = p ? (this.P.y - p[1]) / d : 0;
    const s = Math.hypot(vx, vy),
      f = 0.8 * (s > 1700 ? 1700 / s : 1);
    b.x = this.P.x;
    b.y = this.P.y - this.lift;
    b.vx = vx * f;
    b.vy = vy * f;
    b.t = 0;
    b.tf = s > 420 ? 0.3 : 0;
    this.hs = [];
    if (s < 560)
      for (const a of this.B)
        if (
          a !== b &&
          (a.on || a.sup) &&
          !this.B.some((q) => q.sup === a) &&
          Math.abs(b.x - a.x) < a.r + b.r * 0.7 &&
          b.y < a.y + 6 &&
          b.y > a.y - a.r - b.r - 50
        ) {
          this.stackOn(b, a);
          break;
        }
  }
  tap(x, y) {
    const Y = y;
    for (const l of this.L)
      if (!l.fl && x > l.x && x < l.x + l.w && Y > l.y - 2 && Y < l.y + l.bh) {
        this.bump(l.e0, 1);
        const h = l.w > 300 ? 150 : 1e4;
        this.shed(l, x - h, x + h, 0.8);
        for (const i of this.I)
          if (i.l === l.i && Math.abs(l.x + i.u * l.w - x) < h && i.g > 0.3)
            this.snap(i, (Math.random() - 0.5) * 60, 0);
        return;
      }
  }
  sweep(x0, y0, x1, y1, vx, vy) {
    const dir = Math.sign(x1 - x0),
      sp = Math.hypot(vx, vy),
      more = this.touch ? 16 : 0; // a finger is less precise
    for (const l of this.L) {
      const a = Math.min(y0, y1),
        z = Math.max(y0, y1);
      if (
        z < l.y - l.cap * 1.6 - 14 - more ||
        a > l.y + l.r + 8 + more ||
        Math.max(x0, x1) + 19 < l.x ||
        Math.min(x0, x1) - 19 > l.x + l.w
      )
        continue;
      let q = 0;
      const G = l.big ? 0 : 1;
      for (
        let j = this.bin(l, Math.min(x0, x1) - 18), e = this.bin(l, Math.max(x0, x1) + 18);
        j <= e;
        j++
      ) {
        const X = l.x + j * 2 + 1,
          t = dir ? Math.max(0, Math.min(1, (X - x0) / (x1 - x0))) : 1,
          Y = y0 + (y1 - y0) * t,
          D = Math.max(0, Math.min(x0, x1) - X, X - Math.max(x0, x1)),
          T = l.b[j] - l.h[j];
        if (Y < T - 11 - more || Y > l.b[j] + 9 + more || l.h[j] < 1) continue;
        const f = Math.max(0, Math.min(1, (18 - D) / 12)),
          k = f * f * (3 - 2 * f),
          g = 1.1 + Math.max(0, l.h[j] - 1.1) * (1 - k);
        if (g < l.h[j]) {
          const c = l.h[j] - g;
          q += c * 2;
          l.h[j] = g;
          const N = c * (G ? 0.55 : 0.12 + Math.min(0.3, sp / 4200));
          for (let i = Math.floor(N + Math.random()); i > 0 && this.Q.length < 950; i--)
            this.Q.push({
              x: X,
              y: l.b[j] - Math.random() * c - 1,
              vx: vx * (0.06 + 0.24 * Math.random()) + (Math.random() - 0.5) * 70,
              vy: Math.min(20, vy * 0.12) - 18 - Math.random() * (60 + Math.min(130, sp * 0.16)),
              r: 0.6 + 1.7 * Math.random() ** 2,
              t: 0,
              no: null,
              c: Math.random(),
            });
        }
      }
      if (!l.big || !dir || this.hd) continue;
      let b = null;
      for (const c of this.B) {
        if (c.on !== l) continue;
        const u = (c.x - x1) * dir,
          v = (c.x - x0) * dir;
        if (a > c.y + c.r + 12 || z < c.y - c.r - 12) continue;
        if (v > -c.r * 0.8 && u < 150 + c.r && (!b || u < (b.x - x1) * dir)) b = c;
      }
      if (b) {
        l.c = 0;
        b.r = Math.min(
          24,
          Math.sqrt(b.r * b.r + (q * 0.26 * Math.max(0, 1 - (b.r / 26) ** 2)) / 3.14),
        );
        const F = x1 + dir * (5 + b.r * 0.92);
        if ((F - b.x) * dir > 0) {
          b.x = F;
          b.vx =
            dir *
            Math.min(430, Math.max(b.vx * dir, Math.abs(vx) * 0.42)) *
            Math.min(1, 0.55 + 5.5 / b.r);
        }
        l.t = this.T;
      } else if (this.T - l.t > 0.8 && !this.B.some((c) => c.on === l && Math.abs(c.vx) > 14)) {
        l.c += q * 0.26;
        const F = x1 + dir * 14;
        if (l.c > 58 && F > l.x && F < l.x + l.w) {
          const n = this.ball(F, l.y - 6, Math.sqrt(l.c / 3.14));
          n.on = l;
          n.vx = dir * Math.min(110, Math.abs(vx) * 0.35);
          this.B.push(n);
          l.c = 0;
          l.t = this.T;
        }
      }
    }
  }
  tick(dt) {
    if (!this.active) return;
    const T = this.T,
      H = this.h;
    this.fl = (this.fl === undefined ? 9 : this.fl) - dt;
    if (this.fl < -3.4) this.fl = 16 + 14 * Math.random();
    const sq = this.fl < 0 ? Math.sin(Math.min(1, -this.fl / 3.4) * 3.1416) : 0,
      W =
        15 * Math.sin(T * 0.13) +
        9 * Math.sin(T * 0.41 + 1) +
        sq * 80 * (this.dr = this.fl > 8.9 || !this.dr ? (Math.random() < 0.5 ? -1 : 1) : this.dr);
    for (const [x0, y0, x1, y1, d] of this.seg) {
      const vx = (x1 - x0) / d,
        vy = (y1 - y0) / d,
        sp = Math.hypot(vx, vy);
      if (!this.hd && !(this.scoop && !this.scoop.side)) this.sweep(x0, y0, x1, y1, vx, vy);
      for (const f of this.F) {
        const D = Math.hypot(f.x - x1, f.y - y1);
        if (D < 120) {
          const k = (1 - D / 120) ** 1.5 * 0.3;
          f.vx += vx * k;
          f.vy += vy * k;
        }
      }
      if (sp > 110)
        for (const i of this.I) {
          if (i.g < 0.25) continue;
          const l = this.L[i.l],
            X = l.x + i.u * l.w,
            Y = l.y + l.bh,
            e = i.len * i.g;
          if (X < Math.min(x0, x1) - 4 || X > Math.max(x0, x1) + 4) continue;
          const t = Math.abs(x1 - x0) < 1 ? 1 : Math.max(0, Math.min(1, (X - x0) / (x1 - x0))),
            y = y0 + (y1 - y0) * t;
          if (y > Y - 1 && y < Y + e + 5) this.snap(i, vx, vy);
        }
      for (const s of this.S)
        if (!s.off && Math.hypot(s.x - x1, s.y - y1) < s.r * 1.3 && sp > 150) {
          s.off = 1;
          this.dust(s.x, s.y, 26, vx * 0.12, -20, 70, null, 1.4);
        }
    }
    for (const l of this.L) {
      l.c = Math.max(0, l.c - dt * 14);
      const h = l.h,
        m = l.m,
        g = dt * l.cap * (0.026 + 0.03 * sq);
      for (let j = 0; j < l.n; j++)
        h[j] +=
          h[j] < m[j]
            ? g * (0.5 + (0.5 * m[j]) / l.cap)
            : h[j] < m[j] * (l.big ? 1.22 : 1.04)
              ? g * 0.07
              : -dt * (l.big ? 0.5 : 1.2);
      for (let s = 0; s < 2; s++)
        for (let j = 1; j < l.n; j++) {
          const e = h[j] - h[j - 1] - (m[j] - m[j - 1]),
            a = Math.abs(e) - 0.8;
          if (a > 0) {
            const c = Math.min(a * 0.22, e > 0 ? h[j] : h[j - 1]) * Math.sign(e);
            h[j] -= c;
            h[j - 1] += c;
          }
        }
      if (!l.fl && Math.random() < dt * 0.01) {
        const x = l.x + Math.random() * l.w,
          j = this.bin(l, x);
        if (h[j] > m[j] * 0.96 && l.y > 0 && l.y < H)
          this.shed(l, x - 14 - 40 * Math.random(), x + 14 + 40 * Math.random(), 2);
      }
      if (sq > 0.4 && Math.random() < dt * l.w * 0.05) {
        const x = l.x + Math.random() * l.w,
          j = this.bin(l, x);
        if (h[j] > 3 && l.y > 0 && l.y < H) this.dust(x, l.b[j] - h[j], 1, W * 0.8, -14, 20, l);
      }
    }
    for (const f of this.F) {
      const D = [0.55, 1, 1.6][f.z];
      f.p += dt * f.k * 1.5;
      f.vx += (W * D + Math.sin(f.p) * 12 * D - f.vx) * Math.min(1, dt * 1.5);
      f.vy += (f.v + Math.sin(f.p * 1.7) * 5 - f.vy) * Math.min(1, dt * 1.6);
      const y0 = f.y;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.z === 1 && f.vy > 0) {
        const c = this.over(f.x, y0, f.y, 1);
        if (c && c[0].h[c[2]] < c[0].m[c[2]] * 1.3) {
          for (let i = -3; i <= 3; i++)
            if (c[0].m[c[2] + i] > 1) c[0].h[c[2] + i] += 0.24 * Math.exp((-i * i) / 4);
          Object.assign(f, this.one(0));
        }
      }
      if (f.y > H + 12) Object.assign(f, this.one(0));
      else if (f.x < -70) f.x += this.w + 130;
      else if (f.x > this.w + 70) f.x -= this.w + 130;
    }
    for (const i of this.I) if (i.g < 1) i.g += dt * (0.035 + 0.03 * i.k);
    for (const j of this.J) {
      const y0 = j.y;
      j.vy += 1150 * dt;
      j.x += j.vx * dt;
      j.y += j.vy * dt;
      j.a += j.va * dt;
      const c = this.over(j.x, y0 + j.len, j.y + j.len, 0.5, j.no);
      if (c) {
        j.dead = 1;
        this.crack(j.x, c[1], 6 + Math.round(j.len * 0.25));
        for (let i = -5; i <= 5; i++)
          if (c[0].h[c[2] + i] > 2) c[0].h[c[2] + i] *= 0.55 + 0.08 * Math.abs(i);
      }
      if (j.y > H + 60) j.dead = 1;
    }
    this.J = this.J.filter((j) => !j.dead);
    for (const q of this.Q) {
      q.t += dt;
      const k = q.ice ? 1 : Math.min(1, 0.35 + q.r * 0.28);
      q.vy += (q.ice ? 900 : 430) * k * dt;
      q.vx += ((q.ice ? 0 : W * 0.5) - q.vx) * Math.min(1, dt * (q.ice ? 0.2 : 1.4 / k));
      if (!q.ice) q.vy *= Math.exp((-dt * 0.9) / k);
      const y0 = q.y;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (q.ice) q.a += q.va * dt;
      if (q.vy > 0 && q.t > 0.08) {
        const c = this.over(q.x, y0, q.y, 1, q.no);
        if (c) {
          q.t = 99;
          if (!q.ice)
            for (let i = -1; i <= 1; i++)
              if (c[0].m[c[2] + i] > 1 && c[0].h[c[2] + i] < c[0].m[c[2] + i] * 1.6)
                c[0].h[c[2] + i] += q.r * q.r * 0.16;
        }
      }
    }
    this.Q = this.Q.filter((q) => q.t < 5 && q.y < H + 30);
    for (const s of this.S) {
      s.t += dt;
      if (s.t > 2.6) {
        s.v = Math.min(26, s.v + dt * 5);
        s.y += s.v * dt;
        if (Math.random() < dt * 5)
          this.dust(s.x + (Math.random() - 0.5) * s.r, s.y + s.r * 0.7, 1, 0, 10, 10);
      }
      s.k = Math.min(1, s.t * 14) * (1 - Math.max(0, s.t - 6) / 5);
      if (s.y + s.r * 0.5 > s.q.y + s.q.h) {
        s.off = 1;
        this.dust(s.x, s.y, 18, 0, 10, 30, null, 1.4);
      }
    }
    this.S = this.S.filter((s) => !s.off && s.k > 0.05);
    this.balls(dt);
  }
  splat(b, q) {
    b.dead = 1;
    const pt = [];
    for (let i = 0; i < 22; i++) pt.push(0.8 + 0.42 * Math.random() ** 1.6);
    const sa = [];
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * 6.28,
        d = 1.25 + 0.9 * Math.random();
      sa.push([Math.cos(a) * d, Math.sin(a) * d, 0.05 + 0.1 * Math.random()]);
    }
    this.S.push({ x: b.x, y: b.y, r: b.r * 1.45, pt, sa, t: 0, v: 0, k: 0, q });
    this.bump(q.e, 0.8);
    this.dust(b.x, b.y, 26, b.vx * 0.12, b.vy * 0.1 - 30, 120, null, 1.2);
    const l = this.L.find((l) => l.e0 === q.e);
    if (l && Math.hypot(b.vx, b.vy) > 420) this.shed(l, b.x - 60, b.x + 60, 1.5);
  }
  balls(dt) {
    const top = (l, x) => {
      const j = this.bin(l, x);
      return l.b[j] - l.h[j] * 0.55;
    };
    for (const b of this.B) {
      b.t += dt;
      if (b === this.hd) {
        const k = Math.min(1, dt * 28),
          px = b.x;
        b.x += (this.P.x - b.x) * k;
        b.y += (this.P.y - this.lift - b.y) * k;
        this.hs = (this.hs || []).filter((p) => this.T - p[2] < 0.11);
        this.hs.push([this.P.x, this.P.y, this.T]);
        b.a += ((b.x - px) / b.r) * 0.4;
        continue;
      }
      if (b.sup) {
        const a = b.sup;
        b.st += dt;
        if (a.dead || a === this.hd || Math.abs(a.vx) > 100) {
          b.sup = null;
          b.vx = a.vx * 0.6;
          b.vy = -30;
          b.t = 0;
        } else {
          const k = Math.min(1, dt * 22);
          b.x += (a.x + b.ox - b.x) * k;
          b.y += (a.y - (a.r + b.r) * 0.86 - b.y) * k;
          b.vx = a.vx;
          b.a *= Math.exp(-dt * 6);
        }
        continue;
      }
      if (b.on) {
        const l = b.on,
          u = b.r * 0.5,
          s = (top(l, Math.min(l.x + l.w - 1, b.x + u)) - top(l, Math.max(l.x, b.x - u))) / (2 * u);
        b.vx *= Math.exp(-dt * 1.5);
        b.vx =
          Math.sign(b.vx) * Math.max(0, Math.abs(b.vx) - 170 * dt) +
          (Math.abs(s) > 0.16 ? s * 620 * dt : 0);
        b.x += b.vx * dt;
        b.a += (b.vx * dt) / b.r;
        if (b.x < l.x + 1 || b.x > l.x + l.w - 1) {
          b.on = null;
          b.t = 0;
          b.vx = Math.sign(b.x - l.x - 9) * Math.max(46, Math.abs(b.vx));
          b.vy = 20;
        } else {
          const Y =
            Math.min(
              top(l, b.x),
              top(l, Math.max(l.x, b.x - u)) + u * 0.5,
              top(l, Math.min(l.x + l.w - 1, b.x + u)) + u * 0.5,
            ) - b.r;
          b.y += (Y - b.y) * Math.min(1, dt * 26);
          if (Math.abs(b.vx) > 8 && b.r < 22)
            for (
              let j = this.bin(l, b.x - b.r * 0.7), e = this.bin(l, b.x + b.r * 0.7);
              j <= e;
              j++
            )
              if (l.h[j] > 2.4) {
                const c = (l.h[j] - 2.4) * Math.min(1, ((Math.abs(b.vx) * dt) / b.r) * 1.2);
                l.h[j] -= c;
                b.r = Math.sqrt(b.r * b.r + (c * 0.4) / 3.14);
              }
        }
        continue;
      }
      b.vy += 1250 * dt;
      const x0 = b.x,
        y0 = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += ((b.vx * dt) / b.r) * 0.5;
      let hit = 0;
      if (b.vy > 0)
        for (const a of this.B)
          if (
            a !== b &&
            a !== this.hd &&
            (a.on || a.sup) &&
            !this.B.some((q) => q.sup === a) &&
            Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r &&
            b.y < a.y - a.r * 0.35 &&
            b.vy < 620
          ) {
            this.stackOn(b, a);
            hit = 1;
            break;
          }
      if (hit) continue;
      const c = b.vy > 0 && !(b.tf && b.t < b.tf) && this.over(b.x, y0 + b.r, b.y + b.r, 0.55);
      if (c) {
        if (b.vy > 230) {
          b.y = c[1] - b.r;
          this.dust(b.x, c[1] - 2, 9, b.vx * 0.15, -40, 80);
          b.vy *= -0.2;
          b.vx *= 0.72;
          if (b.vy < -190) b.vy = -190;
        } else {
          b.on = c[0];
          b.y = c[1] - b.r;
          b.vy = 0;
        }
        continue;
      }
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 170)
        for (const q of this.R) {
          if (b.x < q.x + 2 || b.x > q.x + q.w - 2 || b.y < q.y + 3 || b.y > q.y + q.h - 2)
            continue;
          const was = x0 > q.x && x0 < q.x + q.w && y0 > q.y && y0 < q.y + q.h;
          if (b.t < (b.tf || 0.16)) continue;
          if (!was && y0 <= q.y && b.vy > 0) continue;
          this.splat(b, q);
          break;
        }
      if (b.y > this.h + 80 || b.y > this.HT + 40 || b.x < -80 || b.x > this.w + 80) b.dead = 1;
    }
    for (let i = 0; i < this.B.length; i++)
      for (let j = i + 1; j < this.B.length; j++) {
        const a = this.B[i],
          b = this.B[j];
        if (!a.on || a.on !== b.on || a.dead || b.dead) continue;
        const d = b.x - a.x,
          m = (a.r + b.r) * 0.88 - Math.abs(d);
        if (m <= 0) continue;
        const T = this.B.some((q) => q.sup === a || q.sup === b);
        if (T) {
          const s = Math.sign(d) || 1;
          a.x -= s * m * 0.5;
          b.x += s * m * 0.5;
          const t = a.vx;
          a.vx = b.vx * 0.5;
          b.vx = t * 0.5;
        } else if (Math.abs(d) < (a.r + b.r) * 0.8) {
          const g = a.r > b.r ? a : b,
            s = g === a ? b : a;
          g.r = Math.min(24, Math.hypot(g.r, s.r));
          g.vx = (g.vx + s.vx) / 2;
          s.dead = 1;
        }
      }
    this.B = this.B.filter((b) => !b.dead);
    while (this.B.length > 16) this.B.shift();
  }
  flake(dk) {
    if (this.sp[dk]) return this.sp[dk];
    const e = document.createElement('canvas'),
      x = e.getContext('2d');
    e.width = e.height = 32;
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    for (const [t, q] of dk
      ? [
          [0, '236,240,248,1'],
          [0.45, '236,240,248,.78'],
          [1, '236,240,248,0'],
        ]
      : [
          [0, '255,255,255,1'],
          [0.42, '255,255,255,.98'],
          [0.62, '247,250,254,.62'],
          [0.8, '176,196,224,.15'],
          [1, '150,174,208,0'],
        ])
      g.addColorStop(t, 'rgba(' + q + ')');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    return (this.sp[dk] = e);
  }
  globe(c, r, dk) {
    const g = c.createRadialGradient(-r * 0.34, -r * 0.42, r * 0.05, -r * 0.1, -r * 0.12, r * 1.18);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.48, dk ? '#eef0f4' : '#f7fafd');
    g.addColorStop(0.82, dk ? '#c0c7d4' : '#d3deec');
    g.addColorStop(1, dk ? '#929cb0' : '#b0c1d8');
    return g;
  }
  paint() {
    const c = this.c2,
      d = this.d,
      dk = this.dark,
      H = this.h;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, this.w, H);
    const G =
        this.gr[dk] ||
        (this.gr[dk] = this.grain(
          dk ? ['#8a94a8', '#ffffff', '#b0b8c8'] : ['#9fb2cd', '#ffffff', '#bfcde0'],
        )),
      FK = this.flake(dk),
      fl = (z) => {
        for (const f of this.F)
          if (f.z === z) {
            c.globalAlpha = f.a * (z === 2 ? (dk ? 0.75 : 0.8) : 1);
            const r = f.r * (dk ? (z === 2 ? 1.5 : 1.35) : z === 2 ? 1.8 : 1.95);
            c.drawImage(FK, f.x - r, f.y - r, r * 2, r * 2);
          }
        c.globalAlpha = 1;
      };
    fl(0);
    const sh = dk ? 'rgba(0,0,8,.42)' : 'rgba(58,84,128,.34)';
    for (const i of this.I) {
      if (i.g < 0.06) continue;
      const l = this.L[i.l],
        x = l.x + i.u * l.w,
        y = l.y + l.bh - 0.5,
        e = i.len * this.ez(i.g);
      if (y < -50 || y > H + 10) continue;
      this.ice(c, x, y, e, i.w * Math.min(1, i.g + 0.3), i.k, dk);
    }
    for (const j of this.J) {
      c.save();
      c.translate(j.x, j.y);
      c.rotate(j.a);
      this.ice(c, 0, 0, j.len, j.w, j.k, dk);
      c.restore();
    }
    for (const l of this.L) {
      if (l.y < -40 || l.y > H + 60) continue;
      c.save();
      c.translate(l.x, l.y);
      c.beginPath();
      const Y = (j) =>
        l.b[j] - l.y - l.h[j] + (l.h[j] > 1.5 ? l.e[j] * Math.min(1, l.cap / 10) : 0);
      c.moveTo(0, l.b[0] - l.y + 0.8);
      for (let j = 0; j < l.n - 1; j++) {
        const a = Y(j),
          b = Y(j + 1);
        c.quadraticCurveTo(j * 2 + 1, a, j * 2 + 2, (a + b) / 2);
      }
      c.lineTo(l.w, l.b[l.n - 1] - l.y + 0.8);
      for (let j = l.n - 1; j >= 0; j--) c.lineTo(j * 2 + 1, l.b[j] - l.y + 0.8);
      c.closePath();
      const g = c.createLinearGradient(0, -l.cap * 1.15, 0, Math.min(4, l.r * 0.4));
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, dk ? '#eef1f6' : '#fbfcfe');
      g.addColorStop(1, l.fl ? (dk ? '#bec6d4' : '#f0f4f9') : dk ? '#b3bdce' : '#cfdbea');
      c.shadowColor = sh;
      c.shadowBlur = Math.min(5, 2 + l.cap * 0.2) * d;
      c.shadowOffsetY = 0.6 * d;
      c.fillStyle = g;
      c.fill();
      c.shadowColor = 'transparent';
      c.globalAlpha = 0.7;
      c.fillStyle = G;
      c.fill();
      c.restore();
    }
    {
      const y = this.HT - 26,
        g = c.createLinearGradient(0, y, 0, y + 26);
      g.addColorStop(0, dk ? 'rgba(190,198,212,1)' : 'rgba(240,244,249,1)');
      g.addColorStop(0.45, dk ? 'rgba(120,130,150,.38)' : 'rgba(244,246,249,.70)');
      g.addColorStop(1, dk ? 'rgba(60,66,80,0)' : 'rgba(248,248,246,0)');
      c.fillStyle = g;
      c.fillRect(0, y + 0.5, this.w, 26);
    }
    for (const s of this.S) {
      const y = s.y,
        r = s.r * Math.min(1, 0.35 + s.k);
      c.save();
      c.globalAlpha = Math.min(1, s.k * 1.6);
      c.translate(s.x, y);
      c.beginPath();
      const n = s.pt.length,
        P = (i) => {
          const t = ((i % n) / n) * 6.283,
            q = r * s.pt[i % n];
          return [Math.cos(t) * q, Math.sin(t) * q * (1 + 0.1 * Math.min(1, s.t / 5))];
        };
      for (let i = 0; i < n; i++) {
        const a = P(i),
          b = P(i + 1);
        i || c.moveTo((P(n - 1)[0] + a[0]) / 2, (P(n - 1)[1] + a[1]) / 2);
        c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      }
      c.closePath();
      for (const [u, v, q] of s.sa) {
        c.moveTo(u * r + q * r, v * r);
        c.arc(u * r, v * r, q * r, 0, 7);
      }
      c.shadowColor = sh;
      c.shadowBlur = 5 * d;
      c.shadowOffsetY = 1.5 * d;
      c.fillStyle = this.globe(c, r * 1.1, dk);
      c.fill();
      c.shadowColor = 'transparent';
      c.globalAlpha *= 0.8;
      c.fillStyle = G;
      c.fill();
      c.restore();
    }
    for (const b of [...this.B].sort((p, q) => q.y - p.y)) {
      const y = b.y,
        r =
          b.r *
          (b.tf && !b.on && !b.sup && b !== this.hd
            ? 1 + 0.28 * Math.sin(Math.min(1, b.t / b.tf) * 3.1416) - 0.14 * Math.min(1, b.t / b.tf)
            : 1);
      if (y < -40 || y > H + 40) continue;
      if (b.on) {
        c.fillStyle = dk ? 'rgba(10,14,28,.32)' : 'rgba(58,84,128,.22)';
        c.beginPath();
        c.ellipse(b.x + r * 0.12, y + r * 0.9, r * 0.92, r * 0.2, 0, 0, 7);
        c.fill();
      }
      c.save();
      c.translate(b.x, y);
      c.beginPath();
      b.pt.forEach((q, i) => {
        const t = (i / 16) * 6.283 + b.a;
        c.lineTo(Math.cos(t) * r * q, Math.sin(t) * r * q);
      });
      c.closePath();
      c.shadowColor = sh;
      c.shadowBlur = 5 * d;
      c.fillStyle = this.globe(c, r, dk);
      c.fill();
      c.shadowColor = 'transparent';
      c.save();
      c.clip();
      c.rotate(b.a);
      c.globalAlpha = 0.55;
      c.fillStyle = G;
      c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      c.restore();
      c.restore();
    }
    for (const b of this.B) {
      if (!b.sup || b.st < 0.35 || this.B.some((q) => q.sup === b)) continue;
      const k = Math.min(1, (b.st - 0.35) * 4),
        r = b.r,
        y = b.y,
        a = b.sup;
      c.globalAlpha = k;
      c.strokeStyle = dk ? '#8d7663' : '#6d5646';
      c.lineCap = 'round';
      for (const s of [-1, 1]) {
        const x = a.x + s * a.r * 0.86,
          Y = a.y - a.r * 0.28,
          L = a.r * 1.05 * k;
        c.lineWidth = Math.max(1, a.r * 0.085);
        c.beginPath();
        c.moveTo(x, Y);
        c.lineTo(x + s * L, Y - L * 0.62);
        c.stroke();
        c.lineWidth *= 0.7;
        c.beginPath();
        c.moveTo(x + s * L * 0.62, Y - L * 0.385);
        c.lineTo(x + s * L * 0.8, Y - L * 0.92);
        c.stroke();
      }
      c.fillStyle = '#2d2a30';
      for (const [u, v, q] of [
        [-0.32, -0.22, 0.085],
        [0.3, -0.22, 0.085],
      ]) {
        c.beginPath();
        c.arc(b.x + u * r, y + v * r, Math.max(0.8, q * r), 0, 7);
        c.fill();
      }
      for (const v of [-0.3, 0.12]) {
        c.beginPath();
        c.arc(a.x + a.r * 0.04, a.y + v * a.r, Math.max(0.8, 0.07 * a.r), 0, 7);
        c.fill();
      }
      c.fillStyle = '#d9803a';
      c.beginPath();
      c.moveTo(b.x - r * 0.02, y - r * 0.06);
      c.lineTo(b.x + r * 0.62 * k, y + r * 0.1);
      c.lineTo(b.x - r * 0.02, y + r * 0.14);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
    }
    for (const q of this.Q) {
      const y = q.y;
      if (y < -10 || y > H + 10) continue;
      if (q.ice) {
        c.globalAlpha = Math.max(0, 1 - q.t / 1.4);
        c.fillStyle = dk ? 'rgba(200,220,246,.85)' : 'rgba(150,184,224,.85)';
        c.save();
        c.translate(q.x, y);
        c.rotate(q.a);
        c.beginPath();
        c.moveTo(-q.r, q.r * 0.6);
        c.lineTo(q.r * 1.2, 0);
        c.lineTo(-q.r * 0.5, -q.r * 0.8);
        c.fill();
        c.restore();
      } else {
        c.globalAlpha = Math.min(1, (5 - q.t) * 2);
        c.fillStyle = dk
          ? q.c < 0.5
            ? '#ffffff'
            : '#ccd5e4'
          : q.c < 0.45
            ? '#ffffff'
            : q.c < 0.75
              ? '#d4dfee'
              : '#b3c4dc';
        c.beginPath();
        c.arc(q.x, y, q.r, 0, 7);
        c.fill();
      }
    }
    c.globalAlpha = 1;
    fl(1);
    fl(2);
  }
  ez(v) {
    v = Math.max(0, Math.min(1, v));
    return 1 - (1 - v) ** 2.4;
  }
  ice(c, x, y, L, w, k, dk) {
    const g = c.createLinearGradient(x - w, 0, x + w, 0);
    g.addColorStop(0, dk ? 'rgba(150,176,214,.55)' : 'rgba(140,172,212,.55)');
    g.addColorStop(0.42, dk ? 'rgba(236,244,255,.92)' : 'rgba(255,255,255,.96)');
    g.addColorStop(1, dk ? 'rgba(120,148,190,.60)' : 'rgba(118,154,202,.62)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - w * 1.25, y);
    c.bezierCurveTo(
      x - w * 0.95,
      y + L * 0.22,
      x - w * (0.62 + 0.2 * k),
      y + L * 0.5,
      x - 0.35,
      y + L,
    );
    c.lineTo(x + 0.35, y + L);
    c.bezierCurveTo(
      x + w * (0.7 - 0.2 * k),
      y + L * 0.52,
      x + w * 0.95,
      y + L * 0.2,
      x + w * 1.25,
      y,
    );
    c.closePath();
    c.fill();
  }
}
