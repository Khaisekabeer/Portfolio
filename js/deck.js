/* ═══════════════════════════════════════════════════
   The project stack
   Every card is `position: sticky`, so the next card
   slides up over the one before it (pure CSS). This
   adds the depth, from the scroll position itself, so
   it is exact at any scroll speed and plays backwards
   when you scroll up:

     arriving  the card lands flat from a slight forward
               tilt as it rises into its place
     covered   as the next card slides over it, the card
               leans back, shrinks a step and dims; each
               further card pushes it one more step back

   It also sets each card's sticky `top` from the real
   nav height, and lets a card taller than the screen
   scroll until its bottom is readable before it sticks.
   One read pass, then one write pass, per frame.
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  var deck = document.querySelector('.deck');
  if (!deck) return;

  var items = [].slice.call(deck.querySelectorAll('.deck__item'));
  var cards = items.map(function (li) { return li.querySelector('.deck__card'); });
  var n = items.length;
  if (!n) return;

  var STEP = 14;          // px each stuck card sits below the one before: the stack's visible edges
  var BELOW_NAV = 18;     // gap between the nav and the top card
  var SHRINK = 0.045;     // scale lost per card stacked on top
  var LEAN = 5;           // deg a covered card leans back
  var TILT = 9;           // deg an arriving card starts tilted forward
  var MAX_DEPTH = 3;      // past this, cards are hidden under the stack anyway

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var tops = [], heights = [], written = [];
  var raf = 0, inView = false;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return t * t * (3 - 2 * t); }            // smoothstep: soft at both ends

  function navBottom() {
    var bar = document.querySelector('.nav__bar');
    if (!bar) return 0;
    var nav = bar.closest('.nav') || bar;
    return nav.offsetTop + bar.offsetTop + bar.offsetHeight;   // layout values: unaffected by transforms
  }

  function layout() {
    var base = Math.round(navBottom() + BELOW_NAV);
    var room = window.innerHeight - 16;
    for (var i = 0; i < n; i++) {
      heights[i] = cards[i].offsetHeight;
      var top = base + i * STEP;
      if (top + heights[i] > room) top = room - heights[i];      // tall card: read its bottom first
      tops[i] = top;
      items[i].style.top = top + 'px';
    }
    schedule();
  }

  function frame() {
    raf = 0;
    if (reduce.matches) return;
    var vh = window.innerHeight;

    // Read
    var rect = items.map(function (li) { return li.getBoundingClientRect(); });

    // How far card i is covered by card i + 1 (0 → 1)
    var cover = [];
    for (var i = 0; i < n; i++) {
      if (i === n - 1) { cover[i] = 0; continue; }
      var start = rect[i].top + heights[i];         // next card starts to overlap this one
      var end = tops[i + 1];                         // next card is stuck in place
      cover[i] = ease(clamp01((start - rect[i + 1].top) / Math.max(1, start - end)));
    }

    // Write
    var depth = 0;
    for (var j = n - 1; j >= 0; j--) {
      depth = Math.min(MAX_DEPTH, cover[j] + (j < n - 1 ? depth : 0));

      // Arrival: 0 when the card's top is at the bottom of the screen, 1 once it is stuck.
      var arrive = ease(clamp01((vh - rect[j].top) / Math.max(1, vh - tops[j])));

      var scale = (1 - SHRINK * depth) * (0.965 + 0.035 * arrive);
      var tilt = TILT * (1 - arrive) - LEAN * Math.min(1, depth);
      var key = scale.toFixed(4) + '|' + tilt.toFixed(3) + '|' + depth.toFixed(3) + '|' + arrive.toFixed(3);
      if (written[j] === key) continue;
      written[j] = key;

      cards[j].style.transform = 'scale(' + scale.toFixed(4) + ') rotateX(' + tilt.toFixed(3) + 'deg)';
      cards[j].style.setProperty('--dim', Math.min(1, depth).toFixed(3));
      cards[j].style.setProperty('--arrive', arrive.toFixed(3));   // media parallax
    }
  }

  function schedule() {
    if (!raf && inView) raf = requestAnimationFrame(frame);
  }

  function clear() {
    cards.forEach(function (card, i) {
      card.style.transform = '';
      card.style.removeProperty('--dim');
      card.style.removeProperty('--arrive');
      written[i] = '';
    });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      schedule();
    }, { rootMargin: '25% 0px' }).observe(deck);
  } else {
    inView = true;
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', layout);
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe(deck);
  reduce.addEventListener('change', function () { if (reduce.matches) clear(); schedule(); });

  // Light follows the pointer across the glass (mouse only).
  deck.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var card = e.target.closest && e.target.closest('.deck__card');
    if (!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    card.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  // Project videos play only while they're on screen, and never with reduced motion.
  var videos = deck.querySelectorAll('video[data-autoplay]');
  if (videos.length && 'IntersectionObserver' in window) {
    var watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && !reduce.matches) {
          var p = en.target.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          en.target.pause();
        }
      });
    }, { threshold: 0.35 });
    [].forEach.call(videos, function (v) { watch.observe(v); });
  }

  layout();
})();
