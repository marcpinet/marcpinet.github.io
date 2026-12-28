/* What the four seasonal effects share: a canvas laid over the band, the pointer, and the
   frame loop. An effect provides:
     init(canvas)  once; returning false means "not supported here"
     fit()         after every size change
     tick(dt)      moves things, dt in seconds (called once more when turned off)
     paint()       draws
     grab(x, y, link)  pointer pressed: return true to hold what is there (optional)
     drag(x, y)    the held thing follows the pointer (optional)
     drop(down)    pointer released; down.held and down.moved tell what it did (optional)
     tap(x, y)     press on nothing to hold, outside links (optional)
   and reads: zone, canvas, w, h, d (pixel ratio), T (time), dark, active, touch, P (pointer)
   and seg, the pointer segments [x0, y0, x1, y1, dt] recorded since the last frame.

   Fingers: the band has `touch-action: pan-y`, so a sideways swipe plays with the effect and
   a vertical one scrolls the page, except when grab() holds something. */

export default class Season {
  constructor(zone, layer) {
    this.zone = zone;
    this.layer = layer;
    this.canvas = layer.appendChild(document.createElement('canvas'));
    this.active = false;
    this.T = 20;
    this.seg = [];
    this.P = { x: -9999, y: -9999, n: -1e9 };
    this.down = null;
    this.touch = false;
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
    if (this.down && this.drop) this.drop(this.down);
    this.down = null;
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
    this.zone.addEventListener('pointerdown', (event) => this.press(event));
    addEventListener('pointermove', (event) => this.move(event));
    addEventListener('pointerup', (event) => this.release(event));
    addEventListener('pointercancel', (event) => this.release(event));
    // A finger that holds something moves it, any other finger scrolls the page. This must be
    // said on the very first move. On links it is left to CSS (touch-action: none), because
    // cancelling a move there could also cancel the tap that opens them.
    this.zone.addEventListener(
      'touchmove',
      (event) => {
        const { down } = this;
        if (down && down.held && !down.link && event.cancelable) event.preventDefault();
      },
      { passive: false },
    );
    // no link menu in the middle of a drag
    this.zone.addEventListener('contextmenu', (event) => {
      if (this.down && this.down.held && this.touch) event.preventDefault();
    });
  }

  press(event) {
    if (!this.active || !event.isPrimary || event.button) return;
    const [x, y] = this.at(event);
    const link = event.target.closest('a, button') !== null;
    this.touch = event.pointerType === 'touch';
    // a finger was nowhere before it landed
    Object.assign(this.P, { x, y, n: performance.now() });
    this.down = {
      x,
      y,
      id: event.pointerId,
      link,
      held: false,
      moved: false,
    };
    this.down.held = Boolean(this.grab && this.grab(x, y, link));
    // with a finger, wait for the release: it may be the start of a scroll or of a swipe
    if (!this.down.held && !link && !this.touch && this.tap) this.tap(x, y);
  }

  move(event) {
    if (!this.active || !event.isPrimary) return;
    if (!(this.down && this.down.held) && !this.zone.contains(event.target)) return;
    const [x, y] = this.at(event);
    const now = performance.now();
    const P = this.P;
    // after a pause the pointer starts afresh, unless it is a finger still on the screen
    if (now - P.n < 90 || (this.down && this.touch)) {
      this.seg.push([P.x, P.y, x, y, Math.min(0.09, Math.max(6, now - P.n) / 1000)]);
    }
    Object.assign(P, { x, y, n: now });
    if (this.down && Math.hypot(x - this.down.x, y - this.down.y) > (this.touch ? 10 : 4)) {
      this.down.moved = true;
    }
    if (this.drag && this.down && this.down.held) this.drag(x, y);
  }

  release(event) {
    const down = this.down;
    if (!down || event.pointerId !== down.id) return;
    this.down = null;
    if (!this.active) return;
    const cancelled = event.type === 'pointercancel';
    if (this.touch && !cancelled && !down.held && !down.link && !down.moved && this.tap) {
      this.tap(down.x, down.y);
    }
    if (this.drop) this.drop(down);
    if (this.touch) this.P.x = this.P.y = -9999;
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
