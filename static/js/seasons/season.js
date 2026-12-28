/* What the four seasonal effects share: a canvas laid over the band, the pointer, and the
   frame loop. An effect provides:
     init(canvas)  once; returning false means "not supported here"
     fit()         after every size change
     tick(dt)      moves things, dt in seconds (called once more when turned off)
     paint()       draws
     tap(x, y)     pointer pressed anywhere but on a link or a button (optional)
   and reads: zone, canvas, w, h, d (pixel ratio), T (time), dark, active, P (pointer) and
   seg, the pointer segments [x0, y0, x1, y1, dt] recorded since the last frame. */

export default class Season {
  constructor(zone, layer) {
    this.zone = zone;
    this.layer = layer;
    this.canvas = layer.appendChild(document.createElement('canvas'));
    this.active = false;
    this.T = 20;
    this.seg = [];
    this.P = { x: -9999, y: -9999, vx: 0, vy: 0, n: -1e9 };
    this.on = false;
  }

  get dark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  start() {
    this.active = true;
    if (!this.mounted) {
      this.mounted = true;
      this.failed = this.init(this.canvas) === false;
      if (!this.failed) this.watch();
    }
    if (this.failed) throw new Error('not supported by this browser');
    if (this.raf) return;
    this.resize(); // the band may have changed while the effect was off
    this.last = performance.now();
    this.raf = requestAnimationFrame((now) => this.frame(now));
  }

  stop() {
    this.active = false;
    if (!this.failed) this.tick(0); // let the effect release what it holds
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  resize() {
    const w = this.layer.offsetWidth;
    const h = this.layer.offsetHeight;
    if (!w) return;
    if (w !== this.w || h !== this.h) {
      this.w = w;
      this.h = h;
      this.d = Math.min(2, Math.max(1, devicePixelRatio || 1));
      this.canvas.width = Math.round(w * this.d);
      this.canvas.height = Math.round(h * this.d);
      // in px, not 100%: turning off shrinks the band, the picture must fade without squashing
      for (const c of this.layer.children) c.style.cssText = `width: ${w}px; height: ${h}px`;
      this.fit();
    }
    this.paint();
  }

  frame(now) {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    const dt = Math.min(0.034, (now - this.last) / 1000);
    this.last = now;
    if (this.visible === false || !this.w) return;
    this.T += dt;
    if (now - this.P.n > 60) this.P.vx = this.P.vy = 0;
    this.on = now - this.P.n < 2600;
    this.tick(dt);
    this.seg.length = 0;
    this.paint();
  }

  // pointer position in the canvas
  at(event) {
    const box = this.canvas.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  }

  watch() {
    new ResizeObserver(() => this.active && this.resize()).observe(this.zone);
    new IntersectionObserver((entries) => {
      this.visible = entries[0].isIntersecting;
    }).observe(this.zone);
    this.zone.addEventListener('pointermove', (event) => {
      if (!this.active) return;
      const [x, y] = this.at(event);
      const now = performance.now();
      const P = this.P;
      const dt = Math.max(6, now - P.n) / 1000;
      if (now - P.n < 90) {
        P.vx = (x - P.x) / dt;
        P.vy = (y - P.y) / dt;
        this.seg.push([P.x, P.y, x, y, dt]);
      } else {
        P.vx = P.vy = 0;
      }
      P.x = x;
      P.y = y;
      P.n = now;
    });
    this.zone.addEventListener('pointerdown', (event) => {
      if (!this.active || !this.tap || event.target.closest('a, button')) return;
      this.tap(...this.at(event));
    });
  }

  // box of an element, relative to the band
  box(element) {
    const zone = this.zone.getBoundingClientRect();
    const b = element.getBoundingClientRect();
    return { x: b.left - zone.left, y: b.top - zone.top, w: b.width, h: b.height, e: element };
  }

  boxes(selector) {
    return [...this.zone.querySelectorAll(selector)].map((e) => this.box(e)).filter((b) => b.w);
  }
}
