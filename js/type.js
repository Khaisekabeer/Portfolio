/* ═══════════════════════════════════════════════════
   Typing headings
   When a section title scrolls into view it types itself
   out, letter by letter, each one rising into place. The
   full stop (sage green, css/components/typing.css) lands
   last with a small pop.

   Every time is computed up front and all the letters run
   as Web Animations on ONE shared start time, so they can
   never drift apart, whatever the frame rate.

   Screen readers get the plain heading text once; reduced
   motion gets the finished heading with no animation.
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  var titles = Array.prototype.slice.call(document.querySelectorAll('.section__title'));
  if (!titles.length) return;

  var animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    'IntersectionObserver' in window && typeof Element.prototype.animate === 'function';

  /* ── Rhythm (ms) ── */
  var START = 220;      // pause after the heading comes into view
  var LETTER = 55;      // next letter
  var WORD = 120;       // across a space
  var BEAT = 200;       // short wait before the full stop
  var POP = 440;        // one letter rising in
  var DOT = 520;        // the full stop popping in

  var EASE = 'cubic-bezier(0.2, 0.6, 0.35, 1)';
  var running = [];


  /* ── Split a heading into letters ──────────────────── */

  function split(h) {
    var text = h.textContent.replace(/\s+/g, ' ').trim();

    var sr = document.createElement('span');          // what assistive tech reads
    sr.className = 'visually-hidden type__sr';
    sr.textContent = text;

    var shown = document.createElement('span');       // what the eye sees
    shown.setAttribute('aria-hidden', 'true');

    var letters = [];
    text.split(' ').forEach(function (word, w) {
      if (w) shown.appendChild(document.createTextNode(' '));
      var box = document.createElement('span');
      box.className = 'type__word';
      Array.from(word).forEach(function (ch) {
        var el = document.createElement('span');
        el.className = 'type__char';
        el.textContent = ch;
        box.appendChild(el);
        letters.push({ el: el, ch: ch, word: w });
      });
      shown.appendChild(box);
    });

    var last = letters[letters.length - 1];
    if (last && last.ch === '.') {
      last.dot = true;
      last.el.classList.add('type__char--dot');
    }

    h.textContent = '';
    h.appendChild(sr);
    h.appendChild(shown);
    return letters;
  }


  /* ── Play ─────────────────────────────────────────── */

  function play(h) {
    var letters = h._letters;
    var t = 0;
    var anims = letters.map(function (l, i) {
      if (i) t += l.dot ? BEAT : l.word !== letters[i - 1].word ? WORD : LETTER;
      return l.el.animate(l.dot
        ? [
            { opacity: 0, transform: 'translateY(-0.35em) scale(0.2)' },
            { opacity: 1, transform: 'translateY(0.03em) scale(1.35)', offset: 0.55 },
            { opacity: 1, transform: 'none' }
          ]
        : [
            { opacity: 0, transform: 'translateY(0.28em) scale(0.55)' },
            { opacity: 1, transform: 'translateY(-0.05em) scale(1.06)', offset: 0.55 },
            { opacity: 1, transform: 'none' }
          ],
        { duration: l.dot ? DOT : POP, delay: t, easing: EASE, fill: 'backwards' });
    });

    var at = document.timeline.currentTime + START;
    anims.forEach(function (anim) { anim.startTime = at; });
    h.classList.remove('type--pending');             // the animations now hold the letters hidden

    var run = { h: h, anims: anims };
    running.push(run);
    anims[anims.length - 1].onfinish = function () {
      running.splice(running.indexOf(run), 1);
    };
  }

  // Show a heading straight away (scrolled past, resized, etc.).
  function reveal(h) {
    h.classList.remove('type--pending');
    var i = pending.indexOf(h);
    if (i >= 0) pending.splice(i, 1);
  }


  /* ── Wire up ─────────────────────────────────────── */

  var pending = [];
  titles.forEach(function (h) {
    h._letters = split(h);
    if (animate) { h.classList.add('type--pending'); pending.push(h); }
  });
  if (!animate) return;

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var h = entry.target;
      if (pending.indexOf(h) < 0) return;
      if (entry.isIntersecting) {
        observer.unobserve(h);
        pending.splice(pending.indexOf(h), 1);
        play(h);
      } else if (entry.boundingClientRect.bottom < 0) {
        observer.unobserve(h);                         // already above the screen: just show it
        reveal(h);
      }
    });
  }, { threshold: 0.6, rootMargin: '0px 0px -12% 0px' });

  pending.forEach(function (h) { observer.observe(h); });

  // A jump that skips straight past a heading (back button, find in page)
  // must never leave it invisible.
  window.addEventListener('scroll', function () {
    for (var i = pending.length - 1; i >= 0; i--) {
      if (pending[i].getBoundingClientRect().bottom < 0) {
        observer.unobserve(pending[i]);
        reveal(pending[i]);
      }
    }
  }, { passive: true });

  // Layout changed mid-animation: finish instantly.
  window.addEventListener('resize', function () {
    running.slice().forEach(function (run) {
      run.anims.forEach(function (anim) { anim.finish(); });
    });
  });
})();
