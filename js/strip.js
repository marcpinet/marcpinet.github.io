/* Homepage strip: a multivariate time-series anomaly-detection vignette you can play with.

   Three correlated channels stream left. The pointer catches the first line it meets and
   bends it; what was bent stays in the signal and streams away. Two detector families score
   the result:
     (a) per-channel band exceedance (the z-score): one line leaves the normal band;
     (b) inter-channel dispersion: the lines fan apart while each one stays in its band.
   Windows caught by (a) are filled, windows only (b) sees are dashed. That distinction is
   what the MTSAD paper is about. Left alone, the strip bends a line itself now and then.
   A finger takes the line it lands on and keeps it until it lifts; started away from the
   lines, a vertical swipe scrolls the page as usual.
   With reduced motion it draws one still frame. */

const CHANNELS = 3;
const SPEED = 54; // px/s the stream flows left
const CELL = 2; // px per sample of the recorded bends
const SIZE = 4096; // samples kept, a ring buffer (enough for any screen)
const THRESHOLD = 1;
const GAIN = [1, 0.86, 1.13]; // each channel answers the shared trend with its own gain...
const LAG = [0, 4.5, -3.8]; // ...and a small lag, so the bundle is correlated, not identical
const ALPHA = [0.8, 0.62, 0.48];
const GRIP = 34; // half-height, in px, of the middle zone where a finger takes the nearest line

const wrap = document.querySelector('.hero-tsad');
const canvas = wrap && wrap.querySelector('canvas');

if (canvas) {
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0;
  let H = 0;
  let dpr = 1;
  let mid = 60; // centre of the normal band
  let band = 18; // its half-height
  let scroll = 4000 + Math.random() * 3000;
  let recorded = 0; // world x up to which the ring buffer is clean
  let idle = 99; // seconds since the visitor last bent a line
  let nextBend = 2.5;
  let accent = '203, 100, 65';
  let visible = true;
  let last = 0;

  const bends = Array.from({ length: CHANNELS }, () => new Float32Array(SIZE));
  const pointer = {
    on: false,
    x: 0,
    y: 0,
    px: 0,
    py: 0,
    moves: 0,
    cooldown: 0,
    far: 0,
    touch: false,
    grip: 0,
  };
  let held = -1; // the channel under the pointer
  const windows = []; // flagged windows, eased so that they do not flicker

  /* ---- signals ---- */

  const NOISE = Float32Array.from({ length: 512 }, () => Math.random() * 2 - 1);
  function noise(x) {
    const i = Math.floor(x);
    let f = x - i;
    f = f * f * (3 - 2 * f);
    const a = NOISE[i & 511];
    return a + (NOISE[(i + 1) & 511] - a) * f;
  }
  // shared latent trend, then what is proper to each channel
  const trend = (x) =>
    (noise(x * 0.018) * 0.44 +
      noise(x * 0.05) * 0.3 +
      noise(x * 0.12) * 0.2 +
      noise(x * 0.3) * 0.12) *
    band *
    0.7;
  const jitter = (c, x) =>
    (noise(x * (0.085 + c * 0.025) + c * 53.3 + 11) * 0.55 +
      noise(x * (0.28 + c * 0.05) + c * 17.7 + 3) * 0.45) *
    band *
    0.21;

  const cell = (x) => ((Math.floor(x / CELL) % SIZE) + SIZE) % SIZE;
  const normal = (c, x) => mid + trend(x + LAG[c]) * GAIN[c] + jitter(c, x);
  const value = (c, x) => normal(c, x) + bends[c][cell(x)];

  // the strip's own bends: a spike on one channel, or a zero-sum spread of the three
  function bendAt(x0, spread) {
    const one = Math.floor(Math.random() * CHANNELS);
    // aim at a level, so that a spike against the trend still leaves the band
    const level = mid + (Math.random() < 0.5 ? -1 : 1) * band * 1.9;
    const spike = level - normal(one, x0);
    for (let k = -40; k <= 40; k++) {
      const d = k * CELL;
      const j = cell(x0 + d);
      for (let c = 0; c < CHANNELS; c++) {
        if (spread) {
          const share = c === one ? 1 : c === (one + 1) % CHANNELS ? -0.9 : -0.1;
          if (Math.abs(d) < 34) {
            bends[c][j] += share * band * 0.78 * (0.5 + 0.5 * Math.cos((Math.PI * d) / 34));
          }
        } else if (c === one) {
          bends[c][j] += spike * Math.exp((-d * d) / 60);
        }
      }
    }
  }

  /* ---- pointer ---- */

  function catchLine(x) {
    // the first line crossed by the last move
    let best = Infinity;
    for (let c = 0; c < CHANNELS; c++) {
      const y = value(c, x);
      const from = Math.abs(pointer.py - y);
      const crossed = (pointer.py - y) * (pointer.y - y) <= 0 && pointer.y !== pointer.py;
      if (crossed && from < best) {
        best = from;
        held = c;
        pointer.far = 0;
      }
    }
  }

  // a finger is thick: it takes the nearest line, without having to cross it
  function takeLine(x) {
    let best = Math.abs(pointer.y - mid) < GRIP ? H : 16;
    for (let c = 0; c < CHANNELS; c++) {
      const away = value(c, x) - pointer.y;
      if (Math.abs(away) < best) {
        best = Math.abs(away);
        held = c;
        pointer.grip = away;
      }
    }
  }

  function bendHeld(x, dt) {
    const y = pointer.y + pointer.grip;
    const pull = Math.max(-H * 0.47, Math.min(H * 0.47, y - normal(held, x)));
    pointer.far = Math.max(pointer.far, Math.abs(pull));
    const home = pointer.far > 12 && Math.abs(pull) < 2.5; // brought back to its place
    if (!pointer.touch && (home || pointer.y < 2 || pointer.y > H - 2)) {
      held = -1;
      pointer.cooldown = 0.25;
      return;
    }
    idle = 0;
    const moved = Math.abs(pointer.x - pointer.px) > 0.8;
    const wide = pointer.touch ? 1.8 : 1; // so that the bend shows on both sides of a finger
    for (let k = Math.round(-18 * wide); k <= 24 * wide; k++) {
      const d = k * CELL;
      const j = cell(x + d);
      const now = bends[held][j];
      const target = pull * Math.exp((-d * d) / ((d < 0 ? 200 : 330) * wide * wide));
      // behind the pointer the signal is already recorded: only ever add to it
      const grows = target * now >= 0 && Math.abs(target) > Math.abs(now);
      if (d >= 0 || moved || grows) {
        bends[held][j] = now + (target - now) * Math.min(1, dt * (d >= -CELL ? 26 : 14));
      }
    }
  }

  /* ---- detectors ---- */

  function detect(dt) {
    const found = [];
    let open = null;
    for (let sx = -60; sx <= W + 60; sx += 4) {
      const x = Math.floor((scroll + sx) / 4) * 4;
      const j = cell(x);
      const touched = bends.reduce((sum, b) => sum + Math.abs(b[j]), 0) >= 3;
      let exceed = 0;
      let spread = 0;
      if (touched) {
        const v = bends.map((_, c) => value(c, x));
        const mean = v.reduce((a, b) => a + b) / CHANNELS;
        exceed = Math.max(...v.map((y) => Math.abs(y - mid) - band)) / (band * 0.5);
        spread =
          Math.sqrt(v.reduce((sum, y) => sum + (y - mean) ** 2, 0) / CHANNELS) / (band * 0.4);
      }
      if (exceed < THRESHOLD && spread < THRESHOLD) {
        if (open && x - open.b > 16) open = null;
        continue;
      }
      if (!open) found.push((open = { a: x, b: x, filled: 0 }));
      open.b = x;
      if (exceed >= THRESHOLD) open.filled = 1;
    }

    // match with the windows already on screen and ease towards them
    for (const w of windows) w.seen = false;
    for (const f of found) {
      const w = windows.find((o) => !o.seen && o.b + 14 > f.a && o.a - 14 < f.b);
      if (w) {
        w.seen = true;
        w.a += (f.a - w.a) * Math.min(1, dt * 14);
        w.b += (f.b - w.b) * Math.min(1, dt * 14);
        w.filled += (f.filled - w.filled) * Math.min(1, dt * 9);
      } else {
        windows.push({ ...f, alpha: 0, seen: true });
      }
    }
    for (let i = windows.length - 1; i >= 0; i--) {
      const w = windows[i];
      w.alpha = Math.max(0, Math.min(1, w.alpha + dt * (w.seen ? 5 : -6)));
      if ((!w.seen && w.alpha === 0) || w.b < scroll - 120) windows.splice(i, 1);
    }
  }

  /* ---- frame ---- */

  function step(dt) {
    idle += dt;
    scroll += SPEED * dt;
    // clear the samples about to enter on the right
    for (const end = scroll + W + 80; recorded < end; recorded += CELL) {
      for (const b of bends) b[cell(recorded + 90)] = 0;
    }

    nextBend -= dt;
    if (idle > 6 && nextBend < 0) {
      nextBend = 6 + 5 * Math.random();
      bendAt(scroll + W + 45, Math.random() < 0.5);
    }

    pointer.cooldown = Math.max(0, pointer.cooldown - dt);
    if (!pointer.on) held = -1;
    else {
      const x = scroll + pointer.x;
      if (held < 0 && pointer.moves > 1 && !pointer.cooldown) catchLine(x);
      if (held >= 0) bendHeld(x, dt);
    }
    pointer.px = pointer.x;
    pointer.py = pointer.y;
    detect(dt);
  }

  function draw() {
    if (!W) return;
    const ink = (a) => `rgba(${accent}, ${a})`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = ctx.lineCap = 'round';

    for (const w of windows) {
      ctx.beginPath();
      ctx.roundRect(w.a - scroll - 13, H * 0.06, w.b - w.a + 26, H * 0.88, 5);
      ctx.globalAlpha = w.alpha;
      ctx.fillStyle = ink(0.035 + 0.05 * w.filled);
      ctx.fill();
      ctx.globalAlpha = w.alpha * (1 - w.filled);
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = ink(0.5);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;

    // samples are taken on a grid fixed in the stream, not on the screen: otherwise the
    // finest noise is resampled at a new phase each frame and seems to stall
    const x0 = Math.floor(scroll / CELL) * CELL;
    for (let c = 0; c < CHANNELS; c++) {
      ctx.strokeStyle = ink(c === held ? 1 : ALPHA[c]);
      ctx.lineWidth = c === held ? 1.9 : 1.45;
      ctx.beginPath();
      for (let x = x0; x <= scroll + W + CELL; x += CELL) ctx.lineTo(x - scroll, value(c, x));
      ctx.stroke();
    }
    if (held >= 0) {
      ctx.fillStyle = ink(1);
      ctx.beginPath();
      ctx.arc(pointer.x, value(held, scroll + pointer.x), 3.2, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    if (!visible || !W) return;
    step(dt);
    draw();
  }

  /* ---- setup ---- */

  function readAccent() {
    const hex = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    if (/^#[0-9a-f]{6}$/i.test(hex)) {
      accent = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');
    }
  }

  function resize() {
    if (!wrap.offsetWidth) return;
    W = wrap.offsetWidth;
    H = wrap.offsetHeight;
    dpr = Math.min(2, Math.max(1, devicePixelRatio || 1));
    mid = H * 0.5;
    band = H * 0.15;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (!recorded) {
      // first paint: one window of each kind
      recorded = scroll + W + 80;
      bendAt(scroll + W * 0.3, false);
      bendAt(scroll + W * 0.7, true);
      detect(1);
      detect(1);
    }
    draw();
  }

  readAccent();
  new MutationObserver(() => {
    readAccent();
    draw();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new ResizeObserver(resize).observe(wrap);
  resize();

  if (!still) {
    const place = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (!pointer.on) Object.assign(pointer, { on: true, px: x, py: y, moves: 0, grip: 0 });
      pointer.touch = e.pointerType === 'touch';
      pointer.moves++;
      pointer.x = x;
      pointer.y = y;
    };
    const leave = () => {
      pointer.on = false;
      held = -1;
    };
    wrap.style.cursor = 'grab';
    wrap.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary) return;
      place(e);
      if (pointer.touch) takeLine(scroll + pointer.x);
    });
    wrap.addEventListener('pointermove', (e) => {
      if (e.isPrimary) place(e);
    });
    wrap.addEventListener('pointerleave', leave);
    wrap.addEventListener('pointercancel', leave);
    wrap.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') leave();
    });
    // the page must not scroll while a finger holds a line
    wrap.addEventListener(
      'touchmove',
      (e) => {
        if (held >= 0 && e.cancelable) e.preventDefault();
      },
      { passive: false },
    );
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
    }).observe(wrap);
    requestAnimationFrame(frame);
  }
}
