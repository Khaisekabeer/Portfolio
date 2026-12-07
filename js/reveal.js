/* ═══════════════════════════════════════════════════
   Scroll reveal
   Adds .is-visible to [data-reveal] elements as they
   enter the viewport. The animation itself is CSS
   (css/motion.css). Skipped entirely for reduced motion.
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.documentElement.classList.add('js-reveal');

  var observer = new IntersectionObserver(function (entries) {
    // Elements arriving together are staggered, 70ms apart.
    entries
      .filter(function (entry) { return entry.isIntersecting; })
      .forEach(function (entry, i) {
        var el = entry.target;
        el.style.setProperty('--reveal-delay', Math.min(i, 6) * 70 + 'ms');
        el.classList.add('is-visible');
        observer.unobserve(el);
      });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

  document.querySelectorAll('[data-reveal]').forEach(function (el) {
    observer.observe(el);
  });
})();
