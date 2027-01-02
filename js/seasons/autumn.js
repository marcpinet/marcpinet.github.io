import Season from './season.js';

/* Autumn. It rains on the blocks and the pointer holds an umbrella (U). Drops bounce on it
   and run off its tips; pressing shuts it, releasing sprays, a sharp move down turns it
   inside out; a click shakes a block.

   N rain, Q splashes, K falling drops, F beads on the photo, D beads on the umbrella,
   V leaves, L wet blocks. */

export default class Autumn extends Season {
  init(c) {
    this.c2 = c.getContext('2d');
    this.N = [];
    this.Q = [];
    this.D = [];
    this.F = [];
    this.V = [];
    this.K = [];
    this.L = [];
    this.U = null;
    this.zone.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch') {
        this.P.x = this.P.y = -9999;
      }
    });
    return true;
  }
  fit() {
    const old = this.L;
    this.HT = this.zone.offsetHeight;
    this.L = this.boxes('.hero-photo, .hero-badge, .hero-link').map((q, i) => {
      const r = Math.min(q.h / 2, parseFloat(getComputedStyle(q.e).borderTopLeftRadius) || 0),
        p = old[i],
        n = Math.max(2, Math.round(q.w / 74));
      return {
        x: q.x,
        y: q.y,
        w: q.w,
        h: q.h,
        e: q.e,
        r,
        q: p ? p.q : 3 + Math.random() * 3,
        f: q.e.matches('.hero-photo'),
        P:
          p && p.P.length === n
            ? p.P
            : Array.from({ length: n }, (_, k) => ({
                u: (k + 0.5 + (Math.random() - 0.5) * 0.7) / n,
                r: 1 + Math.random(),
                k: 0.5 + Math.random(),
              })),
      };
    });
    this.S = this.w < 700 ? 0.82 : 1;
    if (!this.N.length) {
      const n = Math.round(
        215 *
          Math.max(0.34, Math.min(1.15, this.w / 1280)) *
          Math.min(2, Math.max(1, this.h / 900)),
      );
      for (let i = 0; i < n; i++) this.N.push(this.one(1));
    }
    if (!this.U) {
      const s = this.seat();
      this.U = {
        x: s[0],
        y: s[1],
        vx: 0,
        vy: 0,
        th: 0.1,
        om: 0,
        op: 1,
        oo: 0,
        cv: 1,
        co: 0,
        fl: 0,
      };
      for (const [i, u] of [
        [0, 0.7],
        [4, 0.5],
        [10, 0.4],
      ]) {
        const l = this.L[i];
        if (l)
          this.V.push({
            x: l.x + u * l.w,
            y: l.y - 1.5,
            vx: 0,
            vy: 0,
            a: (Math.random() - 0.5) * 0.3,
            p: 0,
            s: 7.5 + 4 * Math.random(),
            c: i % 4,
            st: 'l',
            l,
            t: -20 * Math.random(),
          });
      }
    }
  }
  off1(f, G, vx, vy) {
    const [x, y] = this.wor(f.u, this.top(f.u, G) - 2),
      rx = Math.max(8, G.rx);
    f.st = 0;
    f.x = x;
    f.y = y;
    f.a += (f.u / rx) * 0.8 + this.U.th;
    f.p = 1.142;
    f.vx = vx;
    f.vy = vy;
    f.t = 0;
    f.cd = 1.6;
  }
  seat() {
    return [this.w < 900 ? this.w - 76 : this.w / 2 + 440, this.HT - 20];
  }
  one(a) {
    const z = Math.random() < 0.42 ? 0 : 1;
    return {
      z,
      x: Math.random() * (this.w + 260) - 130,
      y: a ? Math.random() * this.h : -20 - Math.random() * 160,
      v: z ? 760 + 260 * Math.random() : 520 + 120 * Math.random(),
      l: z ? 24 + 22 * Math.random() : 13 + 10 * Math.random(),
      a: z ? 0.55 + 0.45 * Math.random() : 0.35 + 0.3 * Math.random(),
      hit: Math.random() < 0.8,
    };
  }
  loc(x, y) {
    const U = this.U,
      S = this.S,
      dx = (x - U.x) / S,
      dy = (y - U.y) / S,
      c = Math.cos(-U.th),
      s = Math.sin(-U.th);
    return [dx * c - dy * s, dx * s + dy * c];
  }
  wor(u, v) {
    const U = this.U,
      S = this.S,
      c = Math.cos(U.th),
      s = Math.sin(U.th);
    return [U.x + (u * c - v * s) * S, U.y + (u * s + v * c) * S];
  }
  geo() {
    const U = this.U,
      open = U.op;
    return {
      rx: 5 + 57 * open,
      b: -40 - 22 * open,
      ry: (46 - 6 * open) * (U.cv * open + (1 - open)),
    };
  }
  top(u, G) {
    return G.b - G.ry * Math.sqrt(Math.max(0, 1 - (u / G.rx) ** 2));
  }
  dry(x, y) {
    const G = this.geo(),
      [u, v] = this.loc(x, y);
    return Math.abs(u) < G.rx * 0.96 && v > G.b - 4 && v < G.b + 330;
  }
  fleck(x, y, n, s, vy, vx) {
    for (let i = 0; i < n && this.Q.length < 420; i++)
      this.Q.push({
        x: x + (Math.random() - 0.5) * 3,
        y,
        vx: (vx || 0) + (Math.random() - 0.5) * 2 * s,
        vy: (vy || 0) - Math.random() * s,
        r: 0.4 + 0.8 * Math.random(),
        t: 0.1 * Math.random(),
      });
  }
  spray(k) {
    const G = this.geo(),
      n = Math.round(34 * k);
    for (let i = 0; i < n; i++) {
      const u = (Math.random() * 2 - 1) * G.rx,
        [x, y] = this.wor(u, this.top(u, G)),
        [nx, ny] = this.wor(u * 1.05, this.top(u, G) - 6),
        a = Math.atan2(ny - y, nx - x),
        v = (120 + 240 * Math.random()) * k;
      this.Q.push({
        x,
        y,
        vx: Math.cos(a) * v + this.U.vx * 0.2,
        vy: Math.sin(a) * v,
        r: 0.8 + 1.5 * Math.random(),
        t: -0.35,
      });
    }
    this.D = [];
    for (const f of this.V) if (f.st === 'u') this.off1(f, G, f.u * 1.6, -90 - 60 * Math.random());
  }
  // a finger can carry the umbrella by any part of it; the mouse always does
  grab(x, y, link) {
    if (link || !this.touch) return false;
    const [u, v] = this.loc(x, y);
    if (Math.abs(u) > 74 || v < -125 || v > 34) return false;
    this.grip = [this.U.x - x, this.U.y - y];
    return true;
  }
  drop() {
    this.free = 1;
    this.grip = null;
  }
  tap(x, y) {
    const Y = y;
    this.shut = 1;
    this.free = 0;
    this.st = 0;
    for (const l of this.L)
      if (x > l.x && x < l.x + l.w && Y > l.y && Y < l.y + l.h) {
        if (l.e.animate)
          l.e.animate(
            [
              { transform: 'none' },
              { transform: 'translateX(-2.5px) rotate(-.3deg)' },
              { transform: 'translateX(2.5px) rotate(.3deg)' },
              { transform: 'translateX(-1.5px)' },
              { transform: 'none' },
            ],
            { duration: 300 },
          );
        for (const p of l.P) {
          if (p.r > 0.8) this.big(l.x + l.r + p.u * (l.w - 2 * l.r), l.y + l.h, p.r);
          p.r = 0.4;
        }
        const n = Math.min(46, 10 + l.w / 16);
        for (let i = 0; i < n; i++) this.fleck(l.x + Math.random() * l.w, l.y - 1, 1, 90, -30);
        for (const f of this.F)
          if (f.l === l) {
            this.fleck(f.x, f.y, 2, 60, 0);
            f.r = 0;
          }
        for (const f of this.V)
          if (f.st === 'l' && f.l === l) {
            f.st = 0;
            f.vy = -90;
            f.t = 0;
          }
        l.q = 0;
        break;
      }
  }
  big(x, y, r) {
    this.K.push({ x, y, vy: 12, r: Math.min(2.7, r), t: 0 });
  }
  tick(dt) {
    if (!this.active) return;
    const H = this.h,
      T = this.T,
      U = this.U,
      P = this.P,
      W = 46 * Math.sin(T * 0.16) + 26 * Math.sin(T * 0.43 + 2) + 30;
    // a finger that scrolls the page does not call the umbrella
    const mine = !this.touch || this.grip || (this.down && this.down.moved),
      held = P.x > -9000 && mine,
      S = held ? null : this.seat(),
      g = this.grip || [3, 6],
      tx = held ? P.x + g[0] : S[0],
      ty = held ? P.y + g[1] : S[1],
      x0 = U.x,
      y0 = U.y,
      k = 1 - Math.exp(-dt * (held ? 26 : 9));
    U.x += (tx - U.x) * k;
    U.y += (ty - U.y) * k;
    const vx = (U.x - x0) / dt,
      vy = (U.y - y0) / dt;
    U.vx += (vx - U.vx) * Math.min(1, dt * 14);
    U.vy += (vy - U.vy) * Math.min(1, dt * 14);
    const tt = Math.max(-0.62, Math.min(0.62, -U.vx * 0.00062 + W * 0.0011 + (held ? 0 : 0.1)));
    U.om += ((tt - U.th) * 95 - U.om * 9.5) * dt;
    U.th += U.om * dt;
    U.fl = Math.max(0, U.fl - dt);
    if (!U.fl && U.op > 0.8 && (U.vy > 820 || Math.abs(U.vx) > 1900)) {
      U.fl = 1.15;
      U.co -= 9;
    }
    const ct = U.fl > 0 ? -0.72 : 1,
      c0 = U.cv;
    U.co += ((ct - U.cv) * 210 - U.co * 13) * dt;
    U.cv = Math.max(-1, Math.min(1.25, U.cv + U.co * dt));
    if (c0 < 0 && U.cv >= 0) this.spray(0.8);
    // released: opens again, once it had the time to close
    if (this.shut) {
      this.st += dt;
      if (this.free && this.st > 0.13) {
        this.shut = 0;
        this.pop = 1;
      }
    }
    U.oo += (((this.shut ? 0.04 : 1) - U.op) * 260 - U.oo * 19) * dt;
    U.op = Math.max(0.02, Math.min(1.12, U.op + U.oo * dt));
    if (this.pop && U.op > 0.72) {
      this.pop = 0;
      this.spray(1);
    }
    const G = this.geo();
    for (const n of this.N) {
      const ya = n.y,
        sl = W * (n.z ? 0.9 : 0.6);
      n.x += sl * dt;
      n.y += n.v * dt;
      let hit = 0;
      const [u, v] = this.loc(n.x, n.y);
      if (Math.abs(u) < G.rx && v < G.b + 14 && v > this.top(u, G) - 2) {
        hit = 1;
        const [x, y] = this.wor(u, this.top(u, G));
        if (n.z || Math.random() < 0.4) {
          this.fleck(x, y - 1, 2, 70, -12, u * 0.6);
          if (this.D.length < 46 && U.op > 0.5 && U.cv > 0.2)
            this.D.push({ u, r: 0.8 + 0.8 * Math.random() });
        }
      } else if (n.z && n.hit) {
        for (const l of this.L)
          if (n.x > l.x + 1 && n.x < l.x + l.w - 1 && ya <= l.y + 2 && n.y >= l.y) {
            hit = 1;
            const d = Math.min(n.x - l.x, l.x + l.w - n.x),
              yy = l.y + (d < l.r ? l.r - Math.sqrt(l.r * l.r - (l.r - d) ** 2) : 0);
            this.fleck(n.x, yy - 1, 3, 78, -14);
            l.q = Math.min(16, l.q + 11 / Math.sqrt(l.w));
            break;
          }
      }
      if (!hit && n.y > this.HT - 24 * Math.random() - 5) {
        hit = 1;
        if (n.z) {
          this.G2 = this.G2 || [];
          if (this.G2.length < 60)
            this.G2.push({ x: n.x, y: Math.min(this.HT - 4, n.y), t: 0, r: 7 + 9 * Math.random() });
          this.fleck(n.x, n.y - 2, 2, 60, -10);
        }
      }
      if (hit || n.y > H + 24) Object.assign(n, this.one(0));
    }
    for (const d of this.D) {
      d.u += (Math.sign(d.u || 1) * (16 + 120 * (Math.abs(d.u) / G.rx) ** 1.5) - U.vx * 0.02) * dt;
      if (Math.abs(d.u) > G.rx * 0.985) {
        const i = Math.sign(d.u),
          [x, y] = this.wor(i * G.rx, G.b + 1);
        this.big(x, y, 1.4 + d.r * 0.5);
        d.r = 0;
      } else if (U.op < 0.5) {
        const [x, y] = this.wor(d.u, G.b + 6);
        if (Math.random() < 0.3) this.big(x, y, 1.3);
        d.r = 0;
      }
    }
    this.D = this.D.filter((d) => d.r);
    for (const l of this.L) {
      l.q = Math.max(0, l.q - dt * (0.35 + l.q * 0.14));
      if (l.y > H + 40 || l.y + l.h < 0 - 40) continue;
      for (const p of l.P) {
        p.r += dt * l.q * 0.15 * p.k;
        if (p.r > 2.35) {
          this.big(l.x + l.r + p.u * (l.w - 2 * l.r), l.y + l.h + 2, 1.7);
          p.r = 0.5;
          p.k = 0.5 + Math.random();
          p.u = Math.max(0, Math.min(1, p.u + (Math.random() - 0.5) * 0.04));
        }
      }
      if (l.f && this.F.length < 54 && Math.random() < (dt * l.w * Math.min(l.h, 380)) / 95000) {
        const x = l.x + 6 + Math.random() * (l.w - 12),
          y = l.y + 8 + Math.random() * (l.h - 16);
        if (!this.dry(x, y))
          this.F.push({
            l,
            x,
            y,
            r: 0.8 + 1.2 * Math.random() ** 1.8,
            g: Math.random() < 0.3 ? 0.5 : 0.06,
            v: 0,
            j: 0,
            tr: [],
          });
      }
    }
    for (const f of this.F) {
      const dr = this.dry(f.x, f.y);
      if (f.r < 2.1) {
        f.r += dt * (dr ? -0.5 : f.g - 0.07);
        f.v = 0;
      } else {
        f.j -= dt;
        if (f.j < 0) {
          f.j = 0.1 + 0.5 * Math.random();
          f.tv = Math.random() < 0.25 ? 4 : 24 + 70 * Math.random();
        }
        f.v += (f.tv - f.v) * Math.min(1, dt * 7);
        f.y += f.v * dt;
        f.r -= f.v * dt * 0.0028;
        f.tr.push(f.y);
        if (f.tr.length > 26) f.tr.shift();
        if (f.y > f.l.y + f.l.h - 3) {
          this.big(f.x, f.l.y + f.l.h, 2.1);
          f.r = 0;
        }
      }
    }
    this.F = this.F.filter((f) => f.r > 0.35);
    for (const b of this.K) {
      b.t += dt;
      const ya = b.y;
      b.vy += 1150 * dt;
      b.y += b.vy * dt;
      b.x += W * 0.1 * dt;
      for (const l of this.L)
        if (b.x > l.x && b.x < l.x + l.w && ya < l.y && b.y >= l.y) {
          b.dead = 1;
          this.fleck(b.x, l.y - 1, 5, 95, -20);
          l.q = Math.min(16, l.q + 16 / Math.sqrt(l.w));
          break;
        }
      const [u, v] = this.loc(b.x, b.y);
      if (b.t > 0.08 && Math.abs(u) < G.rx && v < G.b && v > this.top(u, G)) {
        b.dead = 1;
        this.fleck(b.x, b.y, 5, 90, -20);
      }
      if (b.y > this.HT - 10) {
        b.dead = 1;
        (this.G2 = this.G2 || []).push({ x: b.x, y: this.HT - 8, t: 0, r: 18 });
        this.fleck(b.x, b.y, 5, 90, -20);
      }
      if (b.y > H + 20) b.dead = 1;
    }
    this.K = this.K.filter((b) => !b.dead);
    for (const q of this.Q) {
      q.t += dt;
      q.vy += 760 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    this.Q = this.Q.filter((q) => q.t < 0.42 && q.y < H + 10);
    if (this.G2) {
      for (const g of this.G2) g.t += dt;
      this.G2 = this.G2.filter((g) => g.t < 0.9);
    }
    this.nl = (this.nl === undefined ? 1.2 : this.nl) - dt;
    if (this.nl < 0 && this.V.length < 9) {
      this.nl = 2.6 + 4 * Math.random();
      this.V.push({
        x: Math.random() * this.w,
        y: -20,
        vx: 0,
        vy: 60,
        a: Math.random() * 6,
        p: Math.random() * 6,
        s: 7.5 + 4 * Math.random(),
        c: Math.floor(Math.random() * 4),
        st: 0,
        t: 0,
      });
    }
    for (const f of this.V) {
      f.t += dt;
      {
        const k = f.st === 'u' ? 0.62 : f.st === 'l' ? 0.42 : 0.35 + 0.65 * Math.abs(Math.cos(f.p));
        f.sc = f.sc === undefined ? k : f.sc + (k - f.sc) * Math.min(1, dt * 9);
      }
      if (f.st === 'u') {
        if (U.op < 0.72 || U.cv < 0.8 || U.fl > 0) this.off1(f, G, U.vx * 0.15, 20);
        else {
          f.u += (Math.sign(f.u || 1) * 3 - U.vx * 0.012) * dt;
          if (Math.abs(f.u) > G.rx * 0.9 || f.t > 14)
            this.off1(f, G, Math.sign(f.u) * 22 + Math.max(-90, Math.min(90, U.vx * 0.1)), 14);
        }
        continue;
      }
      if (f.st === 'l') {
        if (f.at !== undefined) {
          let e = (f.at - f.a) % 3.1416;
          if (e > 1.5708) e -= 3.1416;
          if (e < -1.5708) e += 3.1416;
          f.a += e * Math.min(1, dt * 7);
        }
        if (f.t > 9) f.e = (f.e === undefined ? 1 : f.e) - dt * 0.6;
        continue;
      }
      f.p += dt * 2.6;
      f.vx += (W * 0.9 + Math.cos(f.p) * 46 - f.vx) * Math.min(1, dt * 2);
      f.vy += (92 + 26 * Math.sin(f.p * 2) - f.vy) * Math.min(1, dt * 2.2);
      f.a += Math.sin(f.p) * 2.6 * dt;
      const ya = f.y;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      const [u, v] = this.loc(f.x, f.y);
      f.cd = Math.max(0, (f.cd || 0) - dt);
      if (
        !f.cd &&
        f.t > 0.3 &&
        U.op > 0.6 &&
        U.cv > 0.3 &&
        Math.abs(u) < G.rx * 0.92 &&
        v < G.b &&
        v > this.top(u, G) - 3
      ) {
        f.st = 'u';
        f.u = u;
        f.t = 0;
        f.a = Math.atan2(Math.sin(f.a - U.th), Math.cos(f.a - U.th)) - (u / G.rx) * 0.8;
        continue;
      }
      if (f.vy > 0 && f.t > 0.25)
        for (const l of this.L)
          if (f.x > l.x + 4 && f.x < l.x + l.w - 4 && ya < l.y && f.y >= l.y && l.w > 60) {
            if (Math.random() < 0.6) {
              f.st = 'l';
              f.l = l;
              f.y = l.y - 1.5;
              f.t = 0;
              f.at = (Math.random() - 0.5) * 0.3;
            }
            break;
          }
      if (f.y > this.HT - 12) {
        f.st = 'l';
        f.l = null;
        f.at = (Math.random() - 0.5) * 0.4;
        f.t = 0;
      }
    }
    this.V = this.V.filter(
      (f) =>
        (f.e === undefined || f.e > 0) &&
        (f.st === 'u' || f.y < H + 60) &&
        f.x > -60 &&
        f.x < this.w + 60,
    );
  }
  leaf(c, x, y, s, a, k, col, dk) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(1, k);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-s, 0);
    c.bezierCurveTo(-s * 0.55, -s * 0.62, s * 0.35, -s * 0.66, s, 0);
    c.bezierCurveTo(s * 0.35, s * 0.66, -s * 0.55, s * 0.62, -s, 0);
    c.fill();
    c.strokeStyle = dk ? 'rgba(40,20,10,.45)' : 'rgba(80,40,14,.42)';
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(-s * 1.32, 0);
    c.lineTo(s * 0.86, 0);
    for (const u of [-0.4, 0, 0.38]) {
      c.moveTo(s * u, 0);
      c.lineTo(s * (u + 0.3), -s * 0.3);
      c.moveTo(s * u, 0);
      c.lineTo(s * (u + 0.3), s * 0.3);
    }
    c.stroke();
    c.restore();
  }
  paint() {
    const c = this.c2,
      d = this.d,
      dk = this.dark,
      H = this.h;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, this.w, H);
    c.lineCap = 'round';
    const W = 46 * Math.sin((this.T || 0) * 0.16) + 26 * Math.sin((this.T || 0) * 0.43 + 2) + 30,
      R = dk ? '176,198,222' : '84,106,130',
      wt = dk ? '196,214,234' : '96,120,146';
    if (this.HT < H + 60) {
      const y = this.HT;
      const g = c.createLinearGradient(0, y - 34, 0, y);
      g.addColorStop(0, 'rgba(' + wt + ',0)');
      g.addColorStop(0.35, 'rgba(' + wt + ',' + (dk ? 0.1 : 0.13) + ')');
      g.addColorStop(0.72, 'rgba(' + wt + ',' + (dk ? 0.18 : 0.22) + ')');
      g.addColorStop(1, 'rgba(' + wt + ',0)');
      c.fillStyle = g;
      c.fillRect(0, y - 34, this.w, 34);
      for (const r of this.G2 || [])
        for (let i = 0; i < 2; i++) {
          const t = r.t - i * 0.14;
          if (t < 0) continue;
          const k = r.r * Math.sqrt(t / 0.9) * 1.3;
          c.strokeStyle =
            'rgba(' +
            (dk ? '214,230,246' : '255,255,255') +
            ',' +
            (0.75 * (1 - t / 0.9)).toFixed(3) +
            ')';
          c.lineWidth = 0.9;
          c.beginPath();
          c.ellipse(r.x, r.y, k, k * 0.28, 0, 0, 7);
          c.stroke();
        }
    }
    for (let z = 0; z < 2; z++) {
      c.lineWidth = z ? 0.95 : 0.65;
      for (let b = 0; b < 3; b++) {
        c.strokeStyle =
          'rgba(' +
          R +
          ',' +
          ((z ? [0.2, 0.29, 0.39] : [0.1, 0.14, 0.18])[b] * (dk ? 0.92 : 1)).toFixed(2) +
          ')';
        c.beginPath();
        for (const n of this.N) {
          if (
            n.z !== z ||
            Math.min(2, Math.floor((n.a - (z ? 0.55 : 0.35)) / (z ? 0.15 : 0.1))) !== b
          )
            continue;
          const s = (W * (z ? 0.9 : 0.6)) / n.v;
          c.moveTo(n.x, n.y);
          c.lineTo(n.x - s * n.l, n.y - n.l);
        }
        c.stroke();
      }
    }
    for (const l of this.L) {
      const y = l.y;
      if (y > H + 10 || y + l.h < -10) continue;
      const a = Math.min(1, l.q / 5);
      if (a > 0.05) {
        c.strokeStyle = dk
          ? 'rgba(206,224,244,' + (0.55 * a).toFixed(2) + ')'
          : 'rgba(255,255,255,' + (0.95 * a).toFixed(2) + ')';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(l.x + l.r, y + l.r, l.r, 3.6, 4.712);
        c.arc(l.x + l.w - l.r, y + l.r, l.r, 4.712, 5.82);
        c.stroke();
        c.strokeStyle = 'rgba(' + wt + ',' + (0.45 * a).toFixed(2) + ')';
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(l.x + l.r, y - 1);
        c.lineTo(l.x + l.w - l.r, y - 1);
        c.stroke();
      }
      for (const p of l.P)
        if (p.r > 0.7)
          this.bead(
            c,
            l.x + l.r + p.u * (l.w - 2 * l.r),
            y + l.h + p.r * 0.45,
            p.r * 0.92,
            p.r > 1.7 ? 0.35 * (p.r - 1.7) : 0,
            dk,
          );
    }
    for (const f of this.F) {
      const y = f.y;
      if (y < -10 || y > H + 10) continue;
      if (f.tr.length > 2) {
        c.strokeStyle = 'rgba(' + wt + ',.16)';
        c.lineWidth = f.r * 1.1;
        c.beginPath();
        c.moveTo(f.x, f.tr[0]);
        c.lineTo(f.x, y);
        c.stroke();
      }
      this.bead(c, f.x, y, f.r, f.v > 8 ? 0.7 : 0.08, dk);
    }
    const CO = dk
      ? ['#c98a4c', '#b8653e', '#cda45a', '#a4523a']
      : ['#c98440', '#b45c34', '#cf9f4c', '#9d4a32'];
    for (const f of this.V)
      if (f.st !== 'u') {
        c.globalAlpha = f.e === undefined ? 1 : Math.max(0, f.e);
        this.leaf(c, f.x, f.y, f.s, f.a, f.sc || 0.42, CO[f.c], dk);
      }
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(' + (dk ? '206,224,244' : '84,108,136') + ',.55)';
    for (const b of this.K) {
      c.lineWidth = b.r * 0.8;
      c.beginPath();
      c.moveTo(b.x, b.y);
      c.lineTo(b.x, b.y - 2 - Math.min(13, b.vy * 0.022));
      c.stroke();
    }
    for (let k = 0; k < 2; k++) {
      c.strokeStyle = 'rgba(' + (dk ? '206,224,244' : '88,112,140') + ',' + (k ? 0.62 : 0.34) + ')';
      c.lineWidth = k ? 1.35 : 0.85;
      c.beginPath();
      for (const q of this.Q) {
        if ((q.r > 0.95 ? 1 : 0) !== k) continue;
        c.moveTo(q.x, q.y);
        c.lineTo(q.x - q.vx * 0.017 - 0.01, q.y - q.vy * 0.017);
      }
      c.stroke();
    }
    if (this.U) this.brolly(c, dk, CO);
  }
  bead(c, x, y, r, k, dk) {
    c.beginPath();
    c.moveTo(x, y - r * (1 + 1.5 * k));
    c.bezierCurveTo(x + r * 0.5, y - r * (1 - k * 0.2), x + r, y - r * 0.5, x + r, y);
    c.arc(x, y, r, 0, 3.1416);
    c.bezierCurveTo(
      x - r,
      y - r * 0.5,
      x - r * 0.5,
      y - r * (1 - k * 0.2),
      x,
      y - r * (1 + 1.5 * k),
    );
    const g = c.createLinearGradient(0, y - r * 1.2, 0, y + r);
    g.addColorStop(0, dk ? 'rgba(150,176,206,.42)' : 'rgba(84,108,136,.50)');
    g.addColorStop(1, dk ? 'rgba(226,238,252,.60)' : 'rgba(255,255,255,.78)');
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = dk ? 'rgba(180,204,232,.40)' : 'rgba(70,94,122,.42)';
    c.lineWidth = 0.5;
    c.stroke();
    if (r > 1.1) {
      c.fillStyle = 'rgba(255,255,255,.95)';
      c.beginPath();
      c.arc(x - r * 0.32, y - r * 0.3, r * 0.23, 0, 7);
      c.fill();
    }
  }
  brolly(c, dk, CO) {
    const U = this.U,
      S = this.S,
      G = this.geo(),
      open = Math.max(0, Math.min(1, U.op)),
      ac = dk ? '245,143,166' : '166,40,69',
      { rx, b, ry } = G,
      sq = Math.min(6, rx * 0.1) * Math.min(1, Math.abs(U.cv) + 0.3),
      T = [-1, -0.72, -0.27, 0.27, 0.72, 1],
      tip = (i) => [T[i] * rx, b + sq * Math.sqrt(Math.max(0, 1 - T[i] * T[i]))];
    c.save();
    c.translate(U.x, U.y);
    c.rotate(U.th);
    c.scale(S, S);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const sf = dk ? '#cfc6c9' : '#55484e';
    c.strokeStyle = sf;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, b - ry - 7);
    c.lineTo(0, -3);
    c.stroke();
    c.strokeStyle = 'rgb(' + ac + ')';
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(0, -13);
    c.lineTo(0, 1);
    c.arc(-5, 1, 5, 0, 2.75);
    c.stroke();
    if (open > 0.3) {
      c.strokeStyle = 'rgba(' + ac + ',' + 0.28 * open + ')';
      c.lineWidth = 0.8;
      c.beginPath();
      c.ellipse(0, b, rx, sq, 0, 3.1416, 6.2832);
      c.stroke();
      c.beginPath();
      for (let i = 1; i < 5; i++) {
        const t = tip(i);
        c.moveTo(0, b + 14 * open);
        c.lineTo(t[0] * 0.52, b - ry * 0.62);
      }
      c.stroke();
    }
    const dome = () => {
      c.beginPath();
      const p0 = tip(0);
      c.moveTo(p0[0], p0[1]);
      if (ry >= 0) c.ellipse(0, b, rx, Math.max(0.1, ry), 0, 3.1416, 6.2832);
      else c.ellipse(0, b, rx, -ry, 0, 3.1416, 0, true);
      for (let i = 4; i >= 0; i--) {
        const q = tip(i),
          p = tip(i + 1);
        c.quadraticCurveTo((q[0] + p[0]) / 2, Math.min(q[1], p[1]) - 5 * open, q[0], q[1]);
      }
      c.closePath();
    };
    dome();
    const g = c.createRadialGradient(-rx * 0.35, b - ry * 0.7, 2, 0, b - ry * 0.2, rx * 1.15);
    g.addColorStop(0, dk ? 'rgba(255,255,255,.20)' : 'rgba(255,255,255,.46)');
    g.addColorStop(0.5, 'rgba(' + ac + ',' + (dk ? 0.1 : 0.07) + ')');
    g.addColorStop(1, 'rgba(' + ac + ',' + (dk ? 0.26 : 0.22) + ')');
    c.fillStyle = g;
    c.fill();
    if (open < 0.5) {
      c.fillStyle = 'rgba(' + ac + ',' + (0.65 * (1 - open * 2)).toFixed(2) + ')';
      c.fill();
    }
    c.strokeStyle = 'rgba(' + ac + ',.62)';
    c.lineWidth = 0.9;
    c.beginPath();
    for (let i = 1; i < 5; i++) {
      const t = tip(i);
      c.moveTo(0, b - ry);
      c.bezierCurveTo(t[0] * 0.62, b - ry * 0.97, t[0] * 0.98, b - ry * 0.52, t[0], t[1]);
    }
    c.stroke();
    dome();
    c.strokeStyle = 'rgba(' + ac + ',.92)';
    c.lineWidth = 1.5;
    c.stroke();
    if (ry > 8 && open > 0.5) {
      c.strokeStyle = 'rgba(255,255,255,' + (dk ? 0.5 : 0.95) + ')';
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(0, b, rx * 0.82, ry * 0.8, 0, 3.55, 4.15);
      c.stroke();
    }
    c.fillStyle = 'rgb(' + ac + ')';
    for (let i = 0; i < 6; i++) {
      const t = tip(i);
      c.beginPath();
      c.arc(t[0], t[1] + 0.6, 1.35, 0, 7);
      c.fill();
    }
    for (const e of this.D) this.bead(c, e.u, this.top(e.u, G) - e.r * 0.3, e.r, 0, dk);
    for (const f of this.V)
      if (f.st === 'u')
        this.leaf(
          c,
          f.u,
          this.top(f.u, G) - 2,
          f.s,
          f.a + (f.u / rx) * 0.8,
          f.sc || 0.62,
          CO[f.c],
          dk,
        );
    c.restore();
  }
}
