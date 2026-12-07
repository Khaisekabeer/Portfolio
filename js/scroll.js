/* ═══════════════════════════════════════════════════
   Smooth scroll
   A mouse wheel moves the page in ~100px jumps. Here each
   wheel tick moves a TARGET instead, and the page glides
   toward it every frame: the gap closes by a fixed share
   per frame (exponential ease), so it starts quickly and
   settles softly, with no drift or overshoot.

     wheel           → glide toward the target
     in-page links   → one eased tween to the section
     touch, keyboard,
     scrollbar drag  → native (the engine steps aside)
     reduced motion  → off entirely
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var LERP = 0.1;        // share of the remaining distance covered per 60fps frame
  var LINE = 40;         // px per "line" for wheels that report lines (Firefox)

  var root = document.documentElement;
  var target = window.scrollY;   // where the page is heading
  var current = window.scrollY;  // where we last put it (exact, with fractions)
  var placed = window.scrollY;   // where the browser actually put it (rounded to pixels)
  var tween = null;              // { from, to, start, duration } for link jumps
  var raf = 0;
  var last = 0;

  // We position the page every frame ourselves, so CSS smooth-scrolling
  // must not animate each step again. (It stays as the no-JS fallback.)
  root.style.scrollBehavior = 'auto';

  function limit() { return root.scrollHeight - window.innerHeight; }
  function clamp(y) { return Math.max(0, Math.min(limit(), y)); }
  function easeOut(p) { return 1 - Math.pow(1 - p, 4); }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    tween = null;
    target = current = placed = window.scrollY;
  }

  function frame(now) {
    // Someone else moved the page (scrollbar drag, keyboard, find-in-page):
    // hand control back instead of fighting them.
    if (Math.abs(window.scrollY - placed) > 1) { stop(); return; }

    var dt = Math.min(64, now - (last || now));
    last = now;

    if (tween) {
      var p = Math.min(1, (now - tween.start) / tween.duration);
      current = tween.from + (tween.to - tween.from) * easeOut(p);
      if (p === 1) { tween = null; target = current; }
    } else {
      // Frame-rate independent: same feel at 60Hz and 144Hz.
      var k = 1 - Math.pow(1 - LERP, dt / 16.667);
      current += (target - current) * k;
      if (Math.abs(target - current) < 0.5) current = target;
    }

    // Keep our own exact position: the browser rounds to device pixels, and
    // re-reading that would swallow the final sub-pixel steps of the glide.
    window.scrollTo(0, current);
    placed = window.scrollY;

    if (tween || Math.abs(target - current) >= 0.5) raf = requestAnimationFrame(frame);
    else raf = 0;
  }

  function run() {
    if (raf) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  // Leave the wheel alone over anything that scrolls by itself (a code
  // block, a menu) while it can still move in that direction.
  function innerScroller(el, dy) {
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      var o = getComputedStyle(el).overflowY;
      if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight) {
        if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      }
    }
    return false;
  }

  window.addEventListener('wheel', function (e) {
    if (root.classList.contains('vault-open')) return;           // the projects folder scrolls natively
    if (e.ctrlKey || e.defaultPrevented) return;                 // pinch / ctrl+wheel = zoom
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;          // sideways swipe
    var dy = e.deltaY * (e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? window.innerHeight : 1);
    if (innerScroller(e.target, dy)) return;

    e.preventDefault();
    if (!raf) target = current = placed = window.scrollY;         // resume from where the page is
    tween = null;
    target = clamp(target + dy);
    run();
  }, { passive: false });

  // In-page links: one precise glide. Longer trips take a little longer,
  // within 0.6–1.4s, so short hops feel snappy and long ones unhurried.
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var link = e.target.closest && e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = decodeURIComponent(link.hash.slice(1));
    var el = id ? document.getElementById(id) : null;
    if (!el) return;

    e.preventDefault();
    var pad = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    var margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    var to = clamp(el.getBoundingClientRect().top + window.scrollY - pad - margin);
    var from = window.scrollY;

    stop();
    tween = { from: from, to: to, start: performance.now(), duration: Math.min(1400, Math.max(600, 500 + Math.abs(to - from) / 4)) };
    run();

    if (location.hash !== link.hash) history.pushState(null, '', link.hash);

    // Move keyboard focus there too, as a native jump would (skip link!).
    if (!el.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      el.setAttribute('tabindex', '-1');
      el.addEventListener('blur', function () { el.removeAttribute('tabindex'); }, { once: true });
    }
    el.focus({ preventScroll: true });
  });

  window.addEventListener('resize', function () { if (raf) stop(); });
})();
