/* ═══════════════════════════════════════════════════════════════
   Liquid engine: the light/dark theme switch as a VACUUM.

   A suction point sits in the bottom-left corner. When the theme
   changes, the old theme is a soft fluid that gets drawn into it:
   it lets go far away first, lingers in the gaps between the cards
   as streams, and speeds up as it nears the corner, the way flow
   into a drain does.

   1. FIELD   How far is every point from the corner, travelling the
              way fluid can? A grid (a node every 10px) is searched
              from the corner with Dijkstra's algorithm: the discrete
              eikonal equation |∇D| = 1 / speed. Flow is easy in the
              open gaps and harder beneath a glass card, so the gaps
              stay "close" to the drain and their fluid leaves last.

   2. TIME    When does each point clear? Flow into a sink speeds up
              as 1/r, so the remaining radius shrinks like √(1 − t):
              a point at distance D clears at  t = 1 − (D / Dmax)².
              Far things go first and slowly; the corner goes last,
              fast. That is the suction feel.

   3. RENDER  The cleared area shows a copy of the page backdrop drawn
              in the NEW theme (clip-path from a marching-squares
              outline), under all content, so glass blurs it. A canvas
              adds a wide soft mist at the fluid's edge, so it reads as
              a soft, half-transparent fluid, not a hard liquid.

   4. ZONES   Each text block / card switches its own colour scheme as
              the fluid leaves its centre (same field, always in sync).
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  var DURATION = 2600;        // ms: unhurried
  var UNDER_GLASS = 0.6;      // flow speed beneath a glass card (open gap = 1)
  var VARIATION = 0.25;       // ±25% broad speed variation: organic shapes
  var SMOOTHING = 3;          // passes that round off grid facets
  var MIST = 0.07;            // width of the soft edge, as a share of the total time
  var EDGE = 0.03;            // time window for sub-cell outline precision
  var SCALE = 0.5;            // mist canvas resolution (soft by nature, so half is plenty)
  var CELL = 10;              // grid spacing in px: under the 16px card gap, so every gap is a channel

  var ZONES = '.nav__bar, .hero__content > *, [data-reveal], .deck__card, .folder, .footer__inner';
  var OBSTACLES = 'main .glass';
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

  var root = document.documentElement;
  var active = null;
  var cache = null;
  var cleanupTimer = 0;

  var supported = typeof CSS !== 'undefined' && CSS.supports &&
    CSS.supports('clip-path', 'path(evenodd, "M0 0H1V1Z")') &&
    typeof Path2D !== 'undefined';


  /* ── Min-heap for Dijkstra ─────────────────────────────────── */

  function Heap(capacity) {
    this.key = new Float64Array(capacity);
    this.val = new Int32Array(capacity);
    this.size = 0;
    this.topKey = 0;
  }

  Heap.prototype.push = function (key, val) {
    var k = this.key, v = this.val, i = this.size++;
    while (i > 0) {
      var p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p]; v[i] = v[p]; i = p;
    }
    k[i] = key; v[i] = val;
  };

  Heap.prototype.pop = function () {
    var k = this.key, v = this.val;
    var out = v[0];
    this.topKey = k[0];
    var n = --this.size, key = k[n], val = v[n], i = 0;
    for (;;) {
      var l = 2 * i + 1;
      if (l >= n) break;
      var c = (l + 1 < n && k[l + 1] < k[l]) ? l + 1 : l;
      if (k[c] >= key) break;
      k[i] = k[c]; v[i] = v[c]; i = c;
    }
    k[i] = key; v[i] = val;
    return out;
  };


  /* ── 1 + 2. Field: when does each point clear? ─────────────── */

  function buildField(W, H) {
    var nx = Math.ceil(W / CELL) + 1;
    var ny = Math.ceil(H / CELL) + 1;
    var count = nx * ny;

    // Speed map: open ≈ 1 with broad organic variation (new every switch),
    // UNDER_GLASS beneath cards.
    var speed = new Float32Array(count);
    var r1 = Math.random() * 6.28, r2 = Math.random() * 6.28, r3 = Math.random() * 6.28;
    for (var j = 0; j < ny; j++) {
      for (var i = 0; i < nx; i++) {
        var x = i * CELL, y = j * CELL;
        var noise = 0.6 * Math.sin(x * 0.006 + y * 0.004 + r1) * Math.cos(y * 0.007 - r2) +
                    0.4 * Math.sin(x * 0.013 - y * 0.011 + r3);
        speed[j * nx + i] = 1 + VARIATION * noise;
      }
    }
    document.querySelectorAll(OBSTACLES).forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > H) return;
      var i0 = Math.max(0, Math.ceil(r.left / CELL)), i1 = Math.min(nx - 1, Math.floor(r.right / CELL));
      var j0 = Math.max(0, Math.ceil(r.top / CELL)),  j1 = Math.min(ny - 1, Math.floor(r.bottom / CELL));
      for (var b = j0; b <= j1; b++) {
        for (var a = i0; a <= i1; a++) speed[b * nx + a] *= UNDER_GLASS;
      }
    });

    // Dijkstra outward from the drain (bottom-left corner).
    var D = new Float64Array(count).fill(Infinity);
    var drain = (ny - 1) * nx;
    D[drain] = 0;

    var nd = DIRS.length;
    var offset = new Int32Array(nd), len = new Float64Array(nd);
    for (var d = 0; d < nd; d++) {
      offset[d] = DIRS[d][1] * nx + DIRS[d][0];
      len[d] = Math.sqrt(DIRS[d][0] * DIRS[d][0] + DIRS[d][1] * DIRS[d][1]);
    }

    var heap = new Heap(count * nd + 1);
    heap.push(0, drain);
    while (heap.size) {
      var u = heap.pop();
      var du = heap.topKey;
      if (du > D[u]) continue;
      var ui = u % nx, uj = (u - ui) / nx, su = speed[u];
      for (d = 0; d < nd; d++) {
        var vi = ui + DIRS[d][0], vj = uj + DIRS[d][1];
        if (vi < 0 || vj < 0 || vi >= nx || vj >= ny) continue;
        var v = u + offset[d];
        var dv = du + 2 * len[d] / (su + speed[v]);
        if (dv < D[v]) { D[v] = dv; heap.push(dv, v); }
      }
    }

    // Smoothing passes: round off grid facets so the fluid edge stays silky.
    var S = D, tmp = new Float64Array(count);
    for (var pass = 0; pass < SMOOTHING; pass++) {
      for (var j2 = 0; j2 < ny; j2++) {
        for (var i2 = 0; i2 < nx; i2++) {
          var sum = 0, w = 0;
          for (var dj = -1; dj <= 1; dj++) {
            var bj = j2 + dj;
            if (bj < 0 || bj >= ny) continue;
            for (var di = -1; di <= 1; di++) {
              var ai = i2 + di;
              if (ai < 0 || ai >= nx) continue;
              var wt = (di === 0 && dj === 0) ? 4 : (di === 0 || dj === 0) ? 2 : 1;
              sum += S[bj * nx + ai] * wt; w += wt;
            }
          }
          tmp[j2 * nx + i2] = sum / w;
        }
      }
      var spare = S === D ? new Float64Array(count) : S;
      S = tmp; tmp = spare;
    }

    // Clear time: t = 1 − (D / Dmax)²  (sink flow: radius shrinks like √(1 − t)).
    var max = 0, n;
    for (n = 0; n < count; n++) if (S[n] > max) max = S[n];
    for (n = 0; n < count; n++) {
      var r = S[n] / max;
      S[n] = 1 - r * r;
    }

    return { nx: nx, ny: ny, T: S };
  }

  function sampleT(field, x, y) {                        // bilinear lookup
    var fx = Math.min(field.nx - 1.001, Math.max(0, x / CELL));
    var fy = Math.min(field.ny - 1.001, Math.max(0, y / CELL));
    var i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j;
    var T = field.T, nx = field.nx, k = j * nx + i;
    return (T[k] * (1 - tx) + T[k + 1] * tx) * (1 - ty) +
           (T[k + nx] * (1 - tx) + T[k + nx + 1] * tx) * ty;
  }


  /* ── 3. Outline of "everything cleared by time t" ──────────── */

  // Padded grid `f` (one uncleared ring all round, so every outline
  // closes). f > 0 = cleared. Clamped to [−1, 1]: linear near the edge
  // for sub-cell precision, flat elsewhere.
  function cleared(field, t, f, cols) {
    var T = field.T, nx = field.nx, ny = field.ny;
    for (var j = 0; j < ny; j++) {
      var row = (j + 1) * cols + 1, k = j * nx;
      for (var i = 0; i < nx; i++, k++) {
        var v = (t - T[k]) / EDGE;
        f[row + i] = v > 1 ? 1 : v < -1 ? -1 : v;
      }
    }
  }

  // Marching squares → closed SVG path (evenodd handles holes).
  function outline(f, cols, rows) {
    var segA = [], segB = [];
    function seg(e1, e2) { segA.push(e1); segB.push(e2); }

    for (var j = 0; j < rows - 1; j++) {
      for (var i = 0; i < cols - 1; i++) {
        var p = j * cols + i;
        var a = f[p], b = f[p + 1], c = f[p + cols + 1], d = f[p + cols];
        var m = (a > 0 ? 8 : 0) | (b > 0 ? 4 : 0) | (c > 0 ? 2 : 0) | (d > 0 ? 1 : 0);
        if (m === 0 || m === 15) continue;

        // Edge ids: horizontal edge from node p = 2p, vertical = 2p + 1.
        var top = 2 * p, bottom = 2 * (p + cols), left = 2 * p + 1, right = 2 * (p + 1) + 1;
        switch (m) {
          case 1: case 14: seg(left, bottom); break;
          case 2: case 13: seg(bottom, right); break;
          case 3: case 12: seg(left, right); break;
          case 4: case 11: seg(top, right); break;
          case 6: case 9:  seg(top, bottom); break;
          case 7: case 8:  seg(left, top); break;
          case 5:  if (a + b + c + d > 0) { seg(left, top); seg(right, bottom); } else { seg(top, right); seg(left, bottom); } break;
          case 10: if (a + b + c + d > 0) { seg(top, right); seg(left, bottom); } else { seg(left, top); seg(right, bottom); } break;
        }
      }
    }

    function point(id) {                                 // exact crossing on an edge
      var p = id >> 1, i = p % cols, j = (p - i) / cols;
      var fa = f[p], fb = (id & 1) ? f[p + cols] : f[p + 1];
      var t = fa / (fa - fb);
      var x = (id & 1) ? i - 1 : i - 1 + t;
      var y = (id & 1) ? j - 1 + t : j - 1;
      return (x * CELL).toFixed(1) + ' ' + (y * CELL).toFixed(1);
    }

    var links = new Map();
    function link(e, s) { var l = links.get(e); if (l) l.push(s); else links.set(e, [s]); }
    for (var s = 0; s < segA.length; s++) { link(segA[s], s); link(segB[s], s); }

    var used = new Uint8Array(segA.length);
    var path = '';
    for (var s0 = 0; s0 < segA.length; s0++) {
      if (used[s0]) continue;
      used[s0] = 1;
      var first = segA[s0], edge = segB[s0], cur = s0;
      path += 'M' + point(first) + 'L' + point(edge);
      while (edge !== first) {
        var pair = links.get(edge);
        var next = pair[0] === cur ? pair[1] : pair[0];
        if (next === undefined || used[next]) break;
        used[next] = 1;
        edge = segA[next] === edge ? segB[next] : segA[next];
        cur = next;
        if (edge !== first) path += 'L' + point(edge);
      }
      path += 'Z';
    }
    return path || 'M0 0Z';
  }


  /* ── Soft shapes via the shadow trick ──────────────────────────
     Draw the shape far off-canvas and keep only its blurred shadow.
     Works in every browser and is GPU-friendly. */

  var OFF = 100000;

  function softFill(ctx, path, color, blur, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = OFF * SCALE;
    ctx.translate(-OFF, 0);
    ctx.fillStyle = color;
    ctx.fill(path, 'evenodd');
    ctx.restore();
  }


  /* ── The switch ────────────────────────────────────────────── */

  function smoothstep(p) { return p * p * (3 - 2 * p); }

  function run(opts) {
    settle();
    clearTimeout(cleanupTimer);

    var view = viewport(), W = view.w, H = view.h;
    var duration = opts.duration || DURATION;
    var field = prepare();
    cache = null;                                        // next switch gets fresh organic variation
    var cols = field.nx + 2, rows = field.ny + 2;
    var fBody = new Float32Array(cols * rows).fill(-1);
    var fMist = new Float32Array(cols * rows).fill(-1);

    // The new theme: a copy of the backdrop, forced into it, revealed as the fluid leaves.
    var base = document.querySelector('.backdrop');
    var layer = base.cloneNode(false);
    layer.classList.add('backdrop--liquid');
    layer.setAttribute('data-scheme', opts.next);
    layer.style.clipPath = 'path("M0 0Z")';
    base.after(layer);

    // The soft edge: a half-resolution canvas just above it, still under the content.
    var canvas = document.createElement('canvas');
    canvas.className = 'liquid-smoke';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.ceil(W * SCALE);
    canvas.height = Math.ceil(H * SCALE);
    canvas.style.width = W + 'px';                       // exact CSS size: bitmap and page share one scale
    canvas.style.height = H + 'px';
    layer.after(canvas);
    var ctx = canvas.getContext('2d');
    var tint = getComputedStyle(layer).backgroundColor;  // the new theme's --bg

    // Zones: switch as the fluid leaves the centre of their visible part.
    var zones = [];
    document.querySelectorAll(ZONES).forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var top = Math.max(0, r.top), bottom = Math.min(H, r.bottom);
      var left = Math.max(0, r.left), right = Math.min(W, r.right);
      zones.push({
        el: el,
        at: (bottom > top && right > left) ? sampleT(field, (left + right) / 2, (top + bottom) / 2) : Infinity,
        done: false
      });
    });

    root.classList.add('is-pouring');

    var END = 1 + EDGE + MIST;                           // past this, everything is clear
    var start = performance.now();
    var raf = 0;

    function frame(now) {
      var p = Math.min(1, (now - start) / duration);
      var t = END * smoothstep(p) - MIST;                // soft start, soft finish

      // Fully cleared area: exact new backdrop.
      cleared(field, t, fBody, cols);
      var bodyPath = outline(fBody, cols, rows);
      layer.style.clipPath = 'path(evenodd, "' + bodyPath + '")';

      // Soft, half-transparent fluid edge: a wide mist of the new theme
      // reaching MIST ahead of the clear area, feathered by blur.
      cleared(field, t + MIST, fMist, cols);
      var body = new Path2D(bodyPath);
      var mist = new Path2D(outline(fMist, cols, rows));

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      softFill(ctx, mist, tint, 34, 0.92);
      ctx.globalCompositeOperation = 'destination-out';   // keep the mist only beyond the clear area
      ctx.fill(body, 'evenodd');
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = tint;                             // seal the hairline seam
      ctx.lineWidth = 4;
      ctx.stroke(body);

      for (var z = 0; z < zones.length; z++) {
        if (!zones[z].done && t >= zones[z].at) {
          zones[z].done = true;
          zones[z].el.setAttribute('data-scheme', opts.next);
        }
      }

      if (p < 1) raf = requestAnimationFrame(frame);
      else finish();
    }

    function finish() {
      cancelAnimationFrame(raf);
      opts.commit();                                     // the real theme switch
      zones.forEach(function (z) { z.el.removeAttribute('data-scheme'); });
      layer.remove();
      canvas.remove();
      active = null;
      cleanupTimer = setTimeout(function () { root.classList.remove('is-pouring'); }, 700);
    }

    active = { finish: finish };
    raf = requestAnimationFrame(frame);
  }

  // Build the field ahead of time (when the pointer reaches the toggle),
  // so the click starts instantly. Reused while viewport and scroll match.
  function prepare() {
    var view = viewport();
    var key = view.w + 'x' + view.h + '/' + Math.round(window.scrollY);
    if (!cache || cache.key !== key) cache = { key: key, field: buildField(view.w, view.h) };
    return cache.field;
  }

  // The visible area, WITHOUT the scrollbar. (innerWidth includes it: on
  // Windows that made the mist ~1% narrower than the page and opened a seam.)
  function viewport() {
    return { w: root.clientWidth || window.innerWidth, h: window.innerHeight };
  }

  // Finish a running switch instantly (e.g. the toggle is clicked again).
  function settle() {
    if (active) active.finish();
  }

  window.Liquid = { supported: supported, prepare: prepare, run: run, settle: settle };
})();
