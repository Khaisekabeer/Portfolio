/* ═══════════════════════════════════════════════════
   Theme — light / dark
   Loaded in <head> WITHOUT defer, right after the CSS,
   so the theme is set before the first paint (no flash).

   Priority: saved choice → system setting.
   Colours come from light-dark() in css/tokens.css.
   The switch animation lives in js/liquid.js.
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  var KEY = 'theme';
  var root = document.documentElement;
  var system = window.matchMedia('(prefers-color-scheme: dark)');

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function save(theme) {
    try { localStorage.setItem(KEY, theme); } catch (e) { /* private mode */ }
  }

  function preferred() {
    var s = saved();
    if (s === 'light' || s === 'dark') return s;
    return system.matches ? 'dark' : 'light';
  }

  // The button shows the theme it's heading to, the moment you click.
  function syncButton(theme) {
    var button = document.getElementById('themeToggle');
    if (!button) return;
    button.setAttribute('data-mode', theme);
    button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    // Browser UI colour (mobile address bar) follows the page background.
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(root).backgroundColor);
    syncButton(theme);
  }

  apply(preferred());

  // Follow the system live, until the visitor makes their own choice.
  system.addEventListener('change', function () {
    if (!saved()) apply(preferred());
  });

  document.addEventListener('DOMContentLoaded', function () {
    var button = document.getElementById('themeToggle');
    if (!button) return;
    syncButton(root.getAttribute('data-theme'));

    // Intent to click → compute the flow field now, so the switch starts instantly.
    function warm() {
      if (window.Liquid && window.Liquid.supported) window.Liquid.prepare();
    }
    button.addEventListener('pointerenter', warm);
    button.addEventListener('focus', warm);
    button.addEventListener('touchstart', warm, { passive: true });

    button.addEventListener('click', function () {
      var Liquid = window.Liquid;
      if (Liquid) Liquid.settle();                   // a switch already running finishes first

      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      save(next);

      var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (Liquid && Liquid.supported && !calm) {
        syncButton(next);
        Liquid.run({
          next: next,
          commit: function () { apply(next); }   // drained into the bottom-left corner
        });
      } else {
        apply(next);                                 // instant: old browsers, reduced motion
      }
    });
  });
})();
