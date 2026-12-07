/* ═══════════════════════════════════════════════════
   The 3D mechanical keyboard stack
   Keeps every keycap locked in its exact ortholinear
   grid (zero horizontal drift) while delivering:

     • pointer-tracking overhead dish sheen + subtle
       switch-plate ambient reflection
     • crisp mechanical press actuation & spring back
     • gasket-plate micro-dip ripple across adjacent keys
     • diagonal scroll-in cascade wave (col + row)
     • full arrow-key grid navigation
     • Vault integration (tool filter or all projects)

   Reduced motion disables entrance, sheen and ripples.
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  var dock = document.querySelector('.dock');
  if (!dock) return;

  var plate = dock.querySelector('.dock__plate') || dock;
  var tiles = [].slice.call(plate.querySelectorAll('.dock__tile'));
  var n = tiles.length;
  if (!n) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');

  function cols() {
    var tpl = getComputedStyle(plate).gridTemplateColumns;
    if (!tpl) return 8;
    var count = tpl.trim().split(/\s+/).length;
    return count > 0 ? count : 8;
  }

  function assignDiagonals() {
    var c = cols();
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / c);
      var col = i % c;
      tiles[i].style.setProperty('--d', r + col);
    }
  }

  /* ── Hover lighting & overhead specular sheen ─────────────── */

  var lit = null;
  function light(t) {
    if (lit === t) return;
    if (lit) lit.classList.remove('is-lit');
    lit = t;
    if (lit) lit.classList.add('is-lit');
  }

  plate.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || !fine.matches) return;
    var tile = e.target.closest && e.target.closest('.dock__tile');
    light(tile);

    if (reduce.matches) return;

    var pr = plate.getBoundingClientRect();
    dock.style.setProperty('--px', (e.clientX - pr.left).toFixed(1) + 'px');
    dock.style.setProperty('--py', (e.clientY - pr.top).toFixed(1) + 'px');
    dock.style.setProperty('--p-on', '1');

    if (tile) {
      var r = tile.getBoundingClientRect();
      var mx = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
      var my = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
      tile.style.setProperty('--mx', mx.toFixed(1) + '%');
      tile.style.setProperty('--my', my.toFixed(1) + '%');
    }
  }, { passive: true });

  plate.addEventListener('pointerleave', function () {
    light(null);
    dock.style.setProperty('--p-on', '0');
  });

  /* ── Subtle gasket-plate ripple around a pressed key ──────── */

  var rippleTimers = new WeakMap();

  function rippleFrom(index) {
    if (reduce.matches) return;
    var c = cols();
    var r0 = Math.floor(index / c);
    var c0 = index % c;

    for (var i = 0; i < n; i++) {
      if (i === index) continue;
      var dr = Math.floor(i / c) - r0;
      var dc = (i % c) - c0;
      var dist = Math.sqrt(dr * dr + dc * dc);
      if (dist > 2.15) continue;

      (function (tile, d) {
        var prev = rippleTimers.get(tile);
        if (prev) { clearTimeout(prev.a); clearTimeout(prev.b); }
        var dip = Math.max(0.7, 2.2 - d * 0.75);
        var delay = Math.round(d * 26);
        var a = setTimeout(function () {
          tile.style.setProperty('--dip', dip.toFixed(2) + 'px');
          tile.classList.add('is-ripple');
          var b = setTimeout(function () {
            tile.classList.remove('is-ripple');
            tile.style.setProperty('--dip', '0px');
          }, 125);
          rippleTimers.set(tile, { a: a, b: b });
        }, delay);
        rippleTimers.set(tile, { a: a, b: 0 });
      })(tiles[i], dist);
    }
  }

  /* ── Key press & Vault opening ────────────────────────────── */

  function openForTile(t) {
    var slug = t.getAttribute('data-tool');
    var action = t.getAttribute('data-action');
    var target = slug ? 'tool:' + slug : (action || null);
    if (!target) return;

    if (window.Vault) {
      light(null);
      window.Vault.open(target, t);
    } else {
      var p = document.getElementById('projects');
      if (p) p.scrollIntoView({ behavior: 'smooth' });
    }
  }

  tiles.forEach(function (t, idx) {
    var downAt = 0;

    t.addEventListener('pointerdown', function () {
      downAt = performance.now();
      rippleFrom(idx);
    }, { passive: true });

    t.addEventListener('click', function () {
      if (reduce.matches) {
        openForTile(t);
        return;
      }
      var fromPointer = performance.now() - downAt < 650;
      if (!fromPointer) {
        t.classList.add('is-pressed');
        rippleFrom(idx);
      }
      setTimeout(function () {
        t.classList.remove('is-pressed');
        openForTile(t);
      }, fromPointer ? 55 : 100);
    });
  });

  /* ── Arrow-key navigation across the ortholinear grid ─────── */

  plate.addEventListener('keydown', function (e) {
    var cur = tiles.indexOf(document.activeElement);
    if (cur < 0) return;
    var c = cols();
    var next = -1;
    if (e.key === 'ArrowRight') next = cur + 1;
    else if (e.key === 'ArrowLeft') next = cur - 1;
    else if (e.key === 'ArrowDown') next = cur + c;
    else if (e.key === 'ArrowUp') next = cur - c;
    else if (e.key === 'Home') next = cur - (cur % c);
    else if (e.key === 'End') next = Math.min(n - 1, cur - (cur % c) + c - 1);
    else return;

    if (next >= 0 && next < n) {
      e.preventDefault();
      tiles[next].focus();
    }
  });

  /* ── Entrance: diagonal keystroke wave ────────────────────── */

  assignDiagonals();
  if ('IntersectionObserver' in window && !reduce.matches) {
    dock.classList.add('is-waiting');
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      assignDiagonals();
      dock.classList.remove('is-waiting');
      dock.classList.add('is-in');
    }, { threshold: 0.22 });
    io.observe(dock);
  }

  dock.classList.add('is-live');
  window.addEventListener('resize', assignDiagonals, { passive: true });
})();
