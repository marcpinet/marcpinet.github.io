import Season from './season.js';

/* Summer. The band is a tiled pool seen from above and its blocks float. The pointer leaves a
   wake, a click splashes, blocks and the ring buoy can be dragged and thrown; they come
   back by themselves and never leave the pool.

   The water is a height field (hh, vv) on a 4 px grid, drawn by a WebGL2 shader; the buoy
   and the drops are drawn on a second canvas. B floating blocks, Q drops. */

const VERTEX = 'in vec2 v;void main(){gl_Position=vec4(v,0.,1.);}';

// The pool floor, refracted by the waves.
const POOL = /* glsl */ `
uniform sampler2D H, M; // height of the water, blocks seen from above (for their shadow)
uniform vec2 r, hs;     // canvas size in px, size of H in cells
uniform float d, t, dk; // pixel ratio, time, dark theme
out vec4 color;

float height(vec2 p) {
  return texture(H, (p * .25 + .5) / hs).r;
}

// light focused on the floor by small waves
float caustics(vec2 p) {
  p = mod(p * 6.28318 / 250., 6.28318) - 250.;
  vec2 i = p;
  float k = 1., time = t * .42 + 23.;
  for (int n = 0; n < 4; n++) {
    float q = time * (1. - 3.5 / float(n + 1));
    i = p + vec2(cos(q - i.x) + sin(q + i.y), sin(q - i.y) + cos(q + i.x));
    k += 1. / length(vec2(p.x / (sin(i.x + q) / .005), p.y / (cos(i.y + q) / .005)));
  }
  k = 1.17 - pow(k * .25, 1.4);
  return pow(abs(k), 8.);
}

float random(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / d, r.y - gl_FragCoord.y / d);

  // slope and curvature of the surface
  float e = height(p + vec2(4., 0.)), w = height(p - vec2(4., 0.));
  float s = height(p + vec2(0., 4.)), n = height(p - vec2(0., 4.));
  vec2 slope = vec2(e - w, s - n) * .5;
  float curve = e + w + s + n - 4. * height(p);

  // what the floor looks like through it: a slow swell, plus the waves
  vec2 swell = vec2(sin(p.y * .021 + t * 1.1) + .6 * sin(p.x * .017 - t * .8 + p.y * .009),
                    cos(p.x * .019 - t * .9) + .6 * sin(p.y * .023 + t * .7)) * 1.5;
  vec2 q = p + slope * 28. + swell * .8;

  vec2 tile = abs(fract(q / 46.) - .5) * 46.;
  float joint = 1. - smoothstep(.5, 2.1, 23. - max(tile.x, tile.y));
  float shade = random(floor(q / 46.)) - .5;
  float light = caustics(q + vec2(0., 30.));
  float waves = clamp(-curve * 1.9, -.5, 1.);
  float shadow = texture(M, (p - vec2(11., 19.) + slope * 30. + swell * .8) / r).r;
  float glint = pow(clamp(dot(normalize(vec3(-slope * 2.6, 1.)), normalize(vec3(-.42, -.62, .66))), 0., 1.), 46.)
              * smoothstep(.03, .22, length(slope));

  vec3 c;
  if (dk < .5) {
    c = mix(vec3(.800, .925, .945), vec3(.850, .945, .955), .5 + .5 * sin(p.y * .0021 + p.x * .0013));
    c += shade * .016;
    c = mix(c, vec3(.965, .992, .995), joint * .50);
    c += light * vec3(.085, .062, .056) + waves * vec3(.12, .085, .078);
    c = mix(c, c * vec3(.72, .86, .89), shadow * .62);
    c += glint * .55;
  } else {
    // by night, two lamps in the walls
    vec2 l1 = (p - vec2(r.x * .05, 120.)) / vec2(330., 230.);
    vec2 l2 = (p - vec2(r.x * .96, 250.)) / vec2(340., 230.);
    float lamp = exp(-dot(l1, l1)) + exp(-dot(l2, l2));
    c = vec3(.030, .105, .140) + lamp * vec3(.018, .165, .195);
    c += shade * .007 * (1. + 3. * lamp);
    c = mix(c, c * 1.55 + vec3(.010, .028, .032), joint * .55);
    c += (light * .62 + waves * .75) * (vec3(.030, .105, .120) + lamp * vec3(.05, .20, .21));
    c *= 1. - shadow * .55;
    c += glint * vec3(.20, .36, .38) * (.45 + lamp);
  }
  color = vec4(c + (random(gl_FragCoord.xy) - .5) / 255., 1.);
}
`;

export default class Summer extends Season {
  prog(vs, fs, at) {
    const g = this.g,
      p = g.createProgram();
    for (const [t, s] of [
      [g.VERTEX_SHADER, vs],
      [g.FRAGMENT_SHADER, fs],
    ]) {
      const q = g.createShader(t);
      g.shaderSource(q, '#version 300 es\nprecision highp float;precision highp sampler2D;' + s);
      g.compileShader(q);
      if (!g.getShaderParameter(q, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(q));
      g.attachShader(p, q);
    }
    (at || ['v']).forEach((n, i) => g.bindAttribLocation(p, i, n));
    g.linkProgram(p);
    const u = {};
    return { p, u: (n) => (n in u ? u[n] : (u[n] = g.getUniformLocation(p, n))) };
  }
  tex(f) {
    const g = this.g,
      t = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, f || g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    return t;
  }
  gl2(c) {
    const g = (this.g = c.getContext('webgl2', {
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    }));
    if (!g) return false;
    this.hf = !!g.getExtension('EXT_color_buffer_float');
    this.tri = this.buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
    return true;
  }
  buf(a, u) {
    const g = this.g,
      b = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.bufferData(g.ARRAY_BUFFER, a, u || g.STATIC_DRAW);
    return b;
  }
  att(i, b, n, st, off, dv) {
    const g = this.g;
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.enableVertexAttribArray(i);
    g.vertexAttribPointer(i, n, g.FLOAT, false, st * 4, off * 4);
    g.vertexAttribDivisor(i, dv);
  }
  full() {
    const g = this.g;
    for (let i = 1; i < 8; i++) g.disableVertexAttribArray(i);
    this.att(0, this.tri, 2, 0, 0, 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  init(c) {
    this.overlay = this.layer.appendChild(document.createElement('canvas'));
    if (!this.gl2(c)) return false;
    const g = this.g;
    this.pw = this.prog(VERTEX, POOL);
    this.tH = this.tex();
    this.tM = this.tex();
    this.mc = document.createElement('canvas');
    this.mx = this.mc.getContext('2d');
    this.B = [];
    this.Q = [];
    this.ac = 0;
    const pt = (v) => {
      const b = c.getBoundingClientRect(),
        z = b.width / this.w || 1;
      return [(v.clientX - b.left) / z, (v.clientY - b.top) / z];
    };
    this.pt2 = pt;
    this.mv = (v) => {
      const D = this.dn;
      if (!D) return;
      const q = pt(v);
      if (!D.on && Math.hypot(q[0] - D.x, q[1] - D.y) > 4) {
        D.on = 1;
        D.ox = D.x - D.b.x;
        D.oy = D.y - D.b.y;
        D.gx = D.b.x;
        D.gy = D.b.y;
        document.body.style.userSelect = 'none';
        if (D.b.e) D.b.e.style.zIndex = 6;
      }
      if (D.on) {
        D.gx = q[0] - D.ox;
        D.gy = q[1] - D.oy;
      }
    };
    this.up = () => {
      const D = this.dn;
      this.dn = null;
      if (!D) return;
      if (D.on) {
        this.dg = 1;
        setTimeout(() => {
          this.dg = 0;
        }, 90);
        document.body.style.userSelect = '';
        D.b.fr = 0.8;
        const v = Math.hypot(D.b.vx, D.b.vy);
        if (v > 430) {
          D.b.vx *= 430 / v;
          D.b.vy *= 430 / v;
        }
        if (D.b.e)
          setTimeout(() => {
            D.b.e.style.zIndex = '';
          }, 1800);
      } else if (!D.b.lk) this.press(D.b);
    };
    addEventListener('pointermove', this.mv);
    addEventListener('pointerup', this.up);
    addEventListener('pointercancel', this.up);
    this.zone.addEventListener(
      'touchmove',
      (e) => {
        if (this.dn && this.dn.on && e.cancelable) e.preventDefault();
      },
      { passive: false },
    );
    return true;
  }
  fit() {
    const c = this.canvas,
      f = this.overlay,
      g = this.g;
    this.dd = this.w * this.h > 1.7e6 ? 1 : Math.min(1.5, this.d);
    c.width = Math.round(this.w * this.dd);
    c.height = Math.round(this.h * this.dd);
    f.width = Math.round(this.w * this.d);
    f.height = Math.round(this.h * this.d);
    this.HT = this.zone.offsetHeight;
    const W = Math.ceil(this.w / 4) + 2,
      H = Math.ceil(this.HT / 4) + 2,
      V = Math.min(H, Math.ceil(this.h / 4) + 6);
    if (W !== this.W || H !== this.H) {
      this.W = W;
      this.H = H;
      this.hh = new Float32Array(W * H);
      this.vv = new Float32Array(W * H);
    }
    if (V !== this.V || W !== this.tw) {
      this.V = V;
      this.tw = W;
      g.bindTexture(g.TEXTURE_2D, this.tH);
      g.texImage2D(g.TEXTURE_2D, 0, g.R16F, W, V, 0, g.RED, g.FLOAT, null);
    }
    this.mc.width = Math.ceil(this.w / 4);
    this.mc.height = Math.ceil(this.h / 4);
    const E = [...this.zone.querySelectorAll('.hero-photo, .hero-badge, .hero-link')];
    if (!this.B.length) {
      this.B = E.map((e, i) => {
        e.addEventListener('dragstart', (v) => v.preventDefault());
        const q = {
          e,
          lk: e.matches('a'),
          dr: true,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          a: 0,
          va: 0,
          z: 0,
          vz: 0,
          p: i * 1.7,
          fr: 0,
        };
        if (q.lk) {
          e.addEventListener('pointerdown', (v) => {
            if (!this.active || v.button) return;
            const t = this.pt2(v);
            this.dn = { b: q, x: t[0], y: t[1] };
          });
          e.addEventListener(
            'click',
            (v) => {
              if (this.dg) {
                v.preventDefault();
                v.stopPropagation();
                this.dg = 0;
              }
            },
            true,
          );
        }
        return q;
      });
      this.B.push({
        ring: 1,
        dr: 1,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        a: 0.4,
        va: 0.1,
        z: 0,
        vz: 0,
        p: 3,
        fr: 0,
      });
    }
    for (const b of this.B) if (b.e) b.e.style.transform = '';
    for (const b of this.B) {
      if (b.ring) {
        const m = (this.w - 680) / 2;
        b.off = this.w < 1040;
        b.r = Math.min(42, m * 0.22);
        b.hx = this.w - m * 0.52;
        b.hy = this.HT * 0.46;
        b.w = b.h = b.r * 0.88;
        b.m = 1.6;
        continue;
      }
      const q = this.box(b.e);
      b.hx = q.x + q.w / 2;
      b.hy = q.y + q.h / 2;
      b.w = q.w / 2;
      b.h = q.h / 2;
      b.rd = Math.min(b.h, parseFloat(getComputedStyle(b.e).borderTopLeftRadius) || 0);
      b.m = Math.max(0.7, Math.min(4, (q.w * q.h) / 4200));
    }
    this.put();
  }
  poke(x, y, r, s) {
    const W = this.W,
      R = r / 4,
      X = x / 4,
      Y = y / 4,
      n = Math.ceil(R * 2),
      v = this.vv;
    for (
      let j = Math.max(1, Math.round(Y) - n), J = Math.min(this.H - 2, Math.round(Y) + n);
      j <= J;
      j++
    )
      for (
        let i = Math.max(1, Math.round(X) - n), I = Math.min(W - 2, Math.round(X) + n);
        i <= I;
        i++
      )
        v[j * W + i] += s * Math.exp(-((i - X) ** 2 + (j - Y) ** 2) / (R * R));
  }
  sim() {
    const W = this.W,
      h = this.hh,
      v = this.vv,
      a = 1,
      z = Math.min(this.H - 2, Math.ceil(this.h / 4) + 26);
    for (let j = a; j <= z; j++)
      for (let i = 1, k = j * W + 1; i < W - 1; i++, k++)
        v[k] = (v[k] + (h[k - 1] + h[k + 1] + h[k - W] + h[k + W] - 4 * h[k]) * 0.235) * 0.988;
    for (let j = a; j <= z; j++)
      for (let i = 1, k = j * W + 1; i < W - 1; i++, k++) h[k] = (h[k] + v[k]) * 0.9985;
  }
  // height of the water at a point
  level(x, y) {
    const i = Math.max(1, Math.min(this.W - 2, Math.round(x / 4))),
      j = Math.max(1, Math.min(this.H - 2, Math.round(y / 4))),
      k = j * this.W + i,
      h = this.hh;
    return [(h[k + 1] - h[k - 1]) * 0.5, (h[k + this.W] - h[k - this.W]) * 0.5, h[k]];
  }
  splash(x, y, s) {
    this.poke(x, y, 15, -1.7 * s);
    this.poke(x, y, 7, 0.9 * s);
    const n = Math.round(15 * s);
    for (let i = 0; i < n && this.Q.length < 160; i++) {
      const a = Math.random() * 6.283,
        v = (30 + 170 * Math.random() ** 1.5) * s;
      this.Q.push({
        x: x + Math.cos(a) * 7,
        y: y + Math.sin(a) * 7,
        z: 3,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vz: (120 + 210 * Math.random()) * Math.sqrt(s),
        r: 0.8 + 2.1 * Math.random() ** 2.2,
      });
    }
  }
  press(b) {
    b.vz += 9;
    b.vx += (Math.random() - 0.5) * 30;
    this.rim(b, -0.9, 11);
  }
  rim(b, s, r) {
    const X = b.hx + b.x,
      Y = b.hy + b.y,
      n = Math.max(6, Math.round((b.w + b.h) / 16));
    if (b.ring) {
      for (let i = 0; i < 12; i++)
        this.poke(X + Math.cos(i * 0.5236) * b.r, Y + Math.sin(i * 0.5236) * b.r, r, s);
      return;
    }
    for (let i = 0; i <= n; i++) {
      const u = ((i / n) * 2 - 1) * b.w;
      this.poke(X + u, Y - b.h, r, s);
      this.poke(X + u, Y + b.h, r, s);
    }
    const q = Math.max(1, Math.round(b.h / 12));
    for (let i = 0; i <= q; i++) {
      const u = ((i / q) * 2 - 1) * b.h;
      this.poke(X - b.w, Y + u, r, s);
      this.poke(X + b.w, Y + u, r, s);
    }
  }
  tap(x, y) {
    if (!this.active) return;
    const Y = y;
    for (const b of [...this.B].reverse()) {
      if (b.off) continue;
      const dx = x - b.hx - b.x,
        dy = Y - b.hy - b.y;
      if (b.ring ? Math.hypot(dx, dy) < b.r + 5 : Math.abs(dx) < b.w && Math.abs(dy) < b.h) {
        if (b.dr) this.dn = { b, x, y: Y };
        else this.press(b);
        return;
      }
    }
    this.splash(x, Y, 1);
  }
  tick(dt) {
    if (!this.active) {
      if (this.on1) {
        this.on1 = 0;
        for (const b of this.B) if (b.e) b.e.style.transform = '';
      }
      return;
    }
    this.on1 = 1;
    const D = this.dn,
      T = this.T;
    for (const [x0, y0, x1, y1, d] of this.seg) {
      const L = Math.hypot(x1 - x0, y1 - y0),
        sp = L / d;
      if (sp < 25 || D) continue;
      const n = Math.min(14, Math.max(1, Math.round(L / 9))),
        s = -Math.min(0.27, 0.04 + sp / 4600) * Math.min(1, 1.6 / Math.sqrt(n) + 0.25);
      for (let i = 1; i <= n; i++)
        this.poke(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 9, s);
      const vx = (x1 - x0) / d,
        vy = (y1 - y0) / d;
      for (const b of this.B) {
        if (b.lk || b.off) continue;
        const dx = x1 - b.hx - b.x,
          dy = y1 - b.hy - b.y;
        if (Math.abs(dx) < b.w + 7 && Math.abs(dy) < b.h + 7) {
          const k = Math.min(1, d * 2.6) / b.m;
          if (sp > 160) this.hot = Math.max(this.hot || 0, 0.4);
          b.vx += Math.max(-700, Math.min(700, vx)) * k;
          b.vy += Math.max(-700, Math.min(700, vy)) * k;
          b.va += ((dx * vy - dy * vx) / (b.w * b.w + b.h * b.h)) * k * 0.5;
        }
      }
    }
    this.ac += dt * 60;
    let n = 0;
    while (this.ac >= 1 && n++ < 3) {
      this.ac--;
      this.sim();
    }
    if (this.ac > 2) this.ac = 0;
    if (Math.random() < dt * 3.2)
      this.poke(
        Math.random() * this.w,
        Math.random() * this.h,
        12 + 14 * Math.random(),
        (Math.random() - 0.5) * 0.2,
      );
    for (const b of this.B) {
      if (b.off) continue;
      const X = b.hx + b.x,
        Y = b.hy + b.y;
      const w = b.w * 0.8,
        h = b.h * 0.8,
        c = this.level(X, Y),
        l = this.level(X - w, Y),
        r = this.level(X + w, Y),
        u = this.level(X, Y - h),
        v = this.level(X, Y + h),
        sx = (c[0] + l[0] + r[0] + u[0] + v[0]) / 5,
        sy = (c[1] + l[1] + r[1] + u[1] + v[1]) / 5,
        F = b.ring ? 900 : 640;
      b.fr = Math.max(0, b.fr - dt);
      if (D && D.on && D.b === b) {
        b.vx = (D.gx - b.x) * 18;
        b.vy = (D.gy - b.y) * 18;
      } else {
        const K = b.ring ? (b.fr ? 2 : 6) : b.fr ? 6 : 30,
          C = b.ring ? 2 : b.fr ? 2.6 : 8.4;
        b.vx += (-sx * F - K * b.x - C * b.vx + Math.sin(T * 0.7 + b.p) * (b.ring ? 6 : 34)) * dt;
        b.vy +=
          (-sy * F - K * b.y - C * b.vy + Math.cos(T * 0.6 + b.p * 1.3) * (b.ring ? 6 : 34)) * dt;
      }
      b.va +=
        ((r[1] - l[1] - (v[0] - u[0])) * (b.ring ? 20 : 6) -
          (b.ring ? 0.3 * b.va : (b.fr ? 14 : 38) * b.a + (b.fr ? 3.4 : 8) * b.va)) *
        dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.va * dt;
      if (!b.ring) b.a = Math.max(-0.13, Math.min(0.13, b.a));
      {
        const X = b.hx + b.x,
          Y = b.hy + b.y,
          x0 = b.w + 6,
          x1 = this.w - b.w - 6,
          y0 = b.h + 6,
          y1 = this.HT - b.h - 14;
        if (X < x0) {
          b.x += x0 - X;
          b.vx = Math.abs(b.vx) * 0.4;
        } else if (X > x1) {
          b.x += x1 - X;
          b.vx = -Math.abs(b.vx) * 0.4;
        }
        if (Y < y0) {
          b.y += y0 - Y;
          b.vy = Math.abs(b.vy) * 0.4;
        } else if (Y > y1) {
          b.y += y1 - Y;
          b.vy = -Math.abs(b.vy) * 0.4;
        }
        if (
          !(Math.abs(b.x) < 4e3 && Math.abs(b.y) < 4e3 && Math.abs(b.a) < 1e3 && Math.abs(b.z) < 50)
        ) {
          b.x = b.y = b.vx = b.vy = b.a = b.va = b.z = b.vz = 0;
        }
      }
      b.vz += (-70 * b.z - 5.5 * b.vz) * dt;
      const z0 = b.z;
      b.z += b.vz * dt;
      if (Math.abs(b.vz) > 1.2 && z0 * b.z < 0) this.rim(b, Math.sign(b.vz) * -0.35, 9);
      const s = Math.hypot(b.vx, b.vy);
      if (s > 16) {
        const ux = b.vx / s,
          uy = b.vy / s;
        for (let i = 0; i < 2; i++) {
          const q = (Math.random() - 0.5) * 1.6;
          this.poke(
            X + ux * b.w + (Math.abs(ux) > Math.abs(uy) ? 0 : q * b.w),
            Y + uy * b.h + (Math.abs(ux) > Math.abs(uy) ? q * b.h : 0),
            8,
            Math.min(0.22, s * 0.0007),
          );
          this.poke(X - ux * b.w * 0.9, Y - uy * b.h * 0.9, 8, -Math.min(0.18, s * 0.0006));
        }
      }
    }
    this.hot = D && D.on ? 0.9 : Math.max(0, (this.hot || 0) - dt);
    const S = this.hot > 0 ? this.B.filter((b) => !b.off) : [];
    for (let i = 0; i < S.length; i++)
      for (let j = i + 1; j < S.length; j++) {
        const a = S[i],
          b = S[j];
        if (Math.abs(a.x) + Math.abs(a.y) + Math.abs(b.x) + Math.abs(b.y) < 1) continue;
        const dx = b.hx + b.x - a.hx - a.x,
          dy = b.hy + b.y - a.hy - a.y,
          ox = a.w + b.w - Math.abs(dx),
          oy = a.h + b.h - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        const H = D && D.on,
          wa = H && D.b === a ? 0 : 1 / a.m,
          wb = H && D.b === b ? 0 : 1 / b.m,
          W = wa + wb || 1,
          X = ox < oy,
          nx = X ? Math.sign(dx) || 1 : 0,
          ny = X ? 0 : Math.sign(dy) || 1,
          ov = Math.min(ox, oy) * 0.5,
          rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        a.x -= (nx * ov * wa) / W;
        a.y -= (ny * ov * wa) / W;
        b.x += (nx * ov * wb) / W;
        b.y += (ny * ov * wb) / W;
        if (rv < 0) {
          const J = (-1.5 * rv) / W;
          a.vx -= J * wa * nx;
          a.vy -= J * wa * ny;
          b.vx += J * wb * nx;
          b.vy += J * wb * ny;
          const q = J * 0.0035 * (X ? Math.sign(dy) : -Math.sign(dx));
          a.va -= q * wa;
          b.va += q * wb;
          if (rv < -90)
            this.poke(a.hx + a.x + dx / 2, a.hy + a.y + dy / 2, 10, Math.min(0.7, -rv / 500));
        }
      }
    for (const q of this.Q) {
      q.vz -= 720 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      if (q.z < 0) {
        q.dead = 1;
        this.poke(q.x, q.y, 5, -0.16 * q.r);
      }
    }
    this.Q = this.Q.filter((q) => !q.dead);
    this.put();
  }
  put() {
    for (const b of this.B) {
      if (!b.e) continue;
      const m = Math.abs(b.x) + Math.abs(b.y) + Math.abs(b.a) * 60 + Math.abs(b.z) * 30 > 0.06;
      if (m || b.mv)
        b.e.style.transform = m
          ? 'translate(' +
            b.x.toFixed(2) +
            'px,' +
            b.y.toFixed(2) +
            'px) rotate(' +
            (b.a * 57.3).toFixed(2) +
            'deg) scale(' +
            (1 - b.z * 0.05).toFixed(4) +
            ')'
          : '';
      b.mv = m;
    }
  }
  rr(x, b, k) {
    x.save();
    x.translate((b.hx + b.x) * k, (b.hy + b.y) * k);
    x.rotate(b.a);
    if (b.ring) {
      x.lineWidth = b.r * 0.52 * k;
      x.beginPath();
      x.arc(0, 0, b.r * 0.74 * k, 0, 7);
      x.stroke();
    } else {
      x.beginPath();
      x.roundRect(-b.w * k, -b.h * k, b.w * 2 * k, b.h * 2 * k, b.rd * k);
      x.fill();
    }
    x.restore();
  }
  paint() {
    const g = this.g,
      c = this.canvas,
      f = this.overlay,
      dk = this.dark;
    if (!this.pw || !this.hh) return;
    const x = this.mx;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#000';
    x.fillRect(0, 0, this.mc.width, this.mc.height);
    x.fillStyle = x.strokeStyle = '#fff';
    for (const b of this.B) if (!b.off) this.rr(x, b, this.mc.width / this.w);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 4);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, this.tH);
    g.texSubImage2D(
      g.TEXTURE_2D,
      0,
      0,
      0,
      this.W,
      this.V,
      g.RED,
      g.FLOAT,
      this.hh.subarray(0, this.V * this.W),
    );
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, this.tM);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.mc);
    const { p, u } = this.pw;
    g.useProgram(p);
    g.viewport(0, 0, c.width, c.height);
    g.uniform1i(u('H'), 0);
    g.uniform1i(u('M'), 1);
    g.uniform2f(u('r'), this.w, this.h);
    g.uniform2f(u('hs'), this.W, this.V);
    g.uniform1f(u('d'), this.dd);
    g.uniform1f(u('t'), this.T || 0);
    g.uniform1f(u('dk'), dk ? 1 : 0);
    this.full();
    g.activeTexture(g.TEXTURE0);
    const q = f.getContext('2d'),
      d = this.d;
    q.setTransform(d, 0, 0, d, 0, 0);
    q.clearRect(0, 0, this.w, this.h);
    for (const b of this.B) if (b.ring && !b.off) this.ring(q, b, dk);
    for (const e of this.Q) {
      const y = e.y,
        s = 1 + e.z / 130;
      q.fillStyle = dk ? 'rgba(0,14,20,.30)' : 'rgba(40,100,120,.20)';
      q.beginPath();
      q.ellipse(e.x + 2 + e.z * 0.3, y + 3 + e.z * 0.52, e.r * s, e.r * s * 0.9, 0, 0, 7);
      q.fill();
    }
    for (const e of this.Q) {
      const y = e.y,
        s = 1 + e.z / 130,
        r = e.r * s;
      q.fillStyle = dk ? 'rgba(150,222,232,.72)' : 'rgba(255,255,255,.88)';
      q.strokeStyle = dk ? 'rgba(220,250,255,.5)' : 'rgba(84,160,182,.55)';
      q.lineWidth = 0.6;
      q.beginPath();
      q.arc(e.x, y, r, 0, 7);
      q.fill();
      q.stroke();
      q.fillStyle = '#fff';
      q.beginPath();
      q.arc(e.x - r * 0.3, y - r * 0.35, r * 0.28, 0, 7);
      q.fill();
    }
  }
  ring(c, b, dk) {
    const R = b.r * (1 - b.z * 0.05),
      r = R * 0.48,
      m = (R + r) / 2,
      w = (R - r) / 2,
      A = dk ? ['#e9eef0', '#c2506a'] : ['#ffffff', '#b8395a'];
    c.save();
    c.translate(b.hx + b.x, b.hy + b.y);
    c.rotate(b.a);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.7854,
        e = a + 0.7854 + 0.004;
      c.fillStyle = A[i % 2];
      c.beginPath();
      c.arc(0, 0, R, a, e);
      c.arc(0, 0, r, e, a, true);
      c.closePath();
      c.fill();
    }
    c.rotate(-b.a);
    const g = c.createRadialGradient(0, 0, r, 0, 0, R);
    for (const [t, k] of [
      [0, 'rgba(20,50,70,.34)'],
      [0.22, 'rgba(20,50,70,.10)'],
      [0.46, 'rgba(255,255,255,.10)'],
      [0.62, 'rgba(255,255,255,.04)'],
      [0.84, 'rgba(20,50,70,.12)'],
      [1, 'rgba(20,50,70,.38)'],
    ])
      g.addColorStop(t, k);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, R, 0, 7);
    c.arc(0, 0, r, 0, 7, true);
    c.fill('evenodd');
    c.strokeStyle = 'rgba(255,255,255,' + (dk ? 0.45 : 0.78) + ')';
    c.lineCap = 'round';
    c.lineWidth = w * 0.26;
    c.beginPath();
    c.arc(0, 0, m + w * 0.1, 3.5, 4.55);
    c.stroke();
    c.lineWidth = w * 0.15;
    c.beginPath();
    c.arc(0, 0, m - w * 0.05, 0.55, 1.0);
    c.stroke();
    c.restore();
  }
}
