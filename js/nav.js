/* ═══════════════════════════════════════════════════
   Navigation
     1. mobile menu (open / close / Escape / outside click)
     2. active section + sliding indicator pill
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  var root = document.documentElement;
  var nav = document.getElementById('nav');
  if (!nav) return;

  var bar = nav.querySelector('.nav__bar');
  var toggle = document.getElementById('navToggle');
  var toggleLabel = toggle.querySelector('.visually-hidden');
  var indicator = nav.querySelector('.nav__indicator');
  var links = Array.prototype.slice.call(nav.querySelectorAll('.nav__link'));

  /* ── 1. Mobile menu ───────────────────────────────── */

  function setMenu(open) {
    bar.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggleLabel.textContent = open ? 'Close menu' : 'Open menu';
  }

  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });

  links.forEach(function (link) {
    link.addEventListener('click', function () { setMenu(false); });
  });

  document.addEventListener('click', function (e) {
    if (!bar.contains(e.target)) setMenu(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && bar.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* ── 2. Active section + sliding indicator ────────── */

  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var linkFor = {};
  links.forEach(function (link) { linkFor[link.hash.slice(1)] = link; });

  var current = null;

  function placeIndicator(animate) {
    if (!current) {
      indicator.classList.remove('is-visible');
      return;
    }
    // Appearing from hidden: jump into place instead of sliding in from the left.
    var jump = !animate || !indicator.classList.contains('is-visible');
    if (jump) indicator.style.transition = 'none';

    indicator.style.width = current.offsetWidth + 'px';
    indicator.style.transform = 'translateX(' + current.offsetLeft + 'px)';

    if (jump) {
      void indicator.offsetWidth;              // commit position before restoring transition
      indicator.style.transition = '';
    }
    indicator.classList.add('is-visible');
  }

  function setActive(id) {
    var next = linkFor[id] || null;
    if (next === current) return;
    if (current) current.removeAttribute('aria-current');
    current = next;
    if (current) current.setAttribute('aria-current', 'true');
    placeIndicator(true);
  }

  function updateActive() {
    var line = window.innerHeight * 0.35;
    var id = null;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= line) id = sections[i].id;
    }
    // At the very bottom, the last section wins even if it's short.
    if (window.innerHeight + window.scrollY >= root.scrollHeight - 2) {
      id = sections[sections.length - 1].id;
    }
    setActive(id);
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      updateActive();
      ticking = false;
    });
  }, { passive: true });

  window.addEventListener('resize', function () { placeIndicator(false); });
  if (document.fonts) document.fonts.ready.then(function () { placeIndicator(false); });

  updateActive();
})();
