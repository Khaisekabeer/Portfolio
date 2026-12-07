/* ═══════════════════════════════════════════════════
   The hero portrait
   Rises up out of its glass frame as the page opens
   (just after the frame appears), then tilts a few degrees toward
   the pointer (the photo a little more than the frame),
   eased per frame and only while the pointer is near.
   Nothing moves with reduced motion.
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  var fig = document.querySelector('.portrait');
  if (!fig) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;

  // Rise in
  if ('IntersectionObserver' in window) {
    fig.classList.add('is-waiting');
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      setTimeout(function () { fig.classList.remove('is-waiting'); }, 480);   // just after the frame
    }, { threshold: 0.3 });
    io.observe(fig);
  }

  // Tilt toward the pointer
  var MAX_X = 7, MAX_Y = 10;     // deg
  var tx = 0, ty = 0, rx = 0, ry = 0, raf = 0, last = 0;

  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(64, now - last) : 16;
    last = now;
    var k = 1 - Math.exp(-dt / 110);
    rx += (tx - rx) * k;
    ry += (ty - ry) * k;
    if (Math.abs(tx - rx) < 0.01 && Math.abs(ty - ry) < 0.01) { rx = tx; ry = ty; last = 0; }
    else raf = requestAnimationFrame(frame);
    fig.style.setProperty('--rx', rx.toFixed(3) + 'deg');
    fig.style.setProperty('--ry', ry.toFixed(3) + 'deg');
  }

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var r = fig.getBoundingClientRect();
    var nx = (e.clientX - (r.left + r.width / 2)) / r.width;
    var ny = (e.clientY - (r.top + r.height / 2)) / r.height;
    var near = Math.abs(nx) < 1.4 && Math.abs(ny) < 1.4;
    ty = near ? Math.max(-1, Math.min(1, nx * 1.4)) * MAX_Y : 0;
    tx = near ? Math.max(-1, Math.min(1, ny * 1.4)) * -MAX_X : 0;
    if (!raf) raf = requestAnimationFrame(frame);
  }, { passive: true });
})();
