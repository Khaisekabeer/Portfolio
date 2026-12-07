/* ═══════════════════════════════════════════════════
   The projects folder
   Three levels; the Close/Back button (or Escape) steps back one:

     page ──click folder──▶ folder ──click paper──▶ project
       ◀────── esc ───────        ◀───── esc ──────

   "Open file" on a stacked card goes straight to the
   project; esc then returns straight to the page.

   Motion
     open folder   its front swings down, every paper
                   flies out of it to its place, turning
                   flat from a 3D tilt, one after another
     close folder  the papers fly back in, the front
                   swings shut as they land
     open project  the paper (or card) grows into the
                   sheet, leaning in 3D on the way (FLIP:
                   measured start and end, transform only)
     filters       leaving papers fold away, the rest
                   glide to their new places

   Every spring is one real damped spring, sampled into a
   CSS linear() easing: same physics everywhere, no JS per
   frame during flights (Web Animations, on the compositor).
   Reduced motion: everything happens instantly.
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  var vault = document.getElementById('vault');
  if (!vault || typeof vault.showModal !== 'function' || !vault.animate) return;

  var root = document.documentElement;
  root.classList.add('js-vault');

  var folder = document.querySelector('[data-open-vault]');
  var veil = vault.querySelector('.vault__veil');
  var esc = vault.querySelector('[data-esc]');
  var escText = esc.querySelector('[data-esc-text]');

  function setEsc(text, label) {          // visible word + full name for screen readers
    escText.textContent = text;
    esc.setAttribute('aria-label', label);
  }
  var scroller = vault.querySelector('.vault__scroll');
  var head = vault.querySelector('.vault__head');
  var items = [].slice.call(vault.querySelectorAll('.files__item'));
  var sheet = vault.querySelector('.sheet');
  var card = vault.querySelector('.sheet__card');
  var sheetScroll = vault.querySelector('.sheet__scroll');
  var live = vault.querySelector('[data-live]');
  var countEl = vault.querySelector('[data-count]');
  var filters = [].slice.call(vault.querySelectorAll('.filter'));
  var pill = vault.querySelector('.filters__pill');
  var toolChip = vault.querySelector('.filter--tool');
  var docs = {};
  [].forEach.call(vault.querySelectorAll('[data-doc]'), function (d) { docs[d.getAttribute('data-doc')] = d; });

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');


  /* ── Springs ────────────────────────────────────────────────
     x(t) = 1 − e^(−ζωt)·(cos ω_d t + (ζω/ω_d)·sin ω_d t)
     Sampled until the motion is within 0.1% of rest.         */

  var hasLinear = window.CSS && CSS.supports && CSS.supports('animation-timing-function', 'linear(0, 1)');

  function spring(zeta, omega) {
    var wd = omega * Math.sqrt(1 - zeta * zeta);
    var duration = Math.log(1000) / (zeta * omega);         // seconds until the envelope < 0.1%
    if (!hasLinear) return { easing: 'cubic-bezier(0.22, 1, 0.36, 1)', duration: duration * 1000 };
    var pts = [];
    for (var i = 0; i <= 48; i++) {
      var t = duration * i / 48;
      var x = 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + (zeta * omega / wd) * Math.sin(wd * t));
      pts.push(+x.toFixed(4));
    }
    pts[48] = 1;
    return { easing: 'linear(' + pts.join(', ') + ')', duration: Math.round(duration * 1000) };
  }

  var FLY = spring(0.8, 12.5);       // papers: ~2% overshoot, settles in ~0.7s
  var GROW = spring(0.86, 13);       // sheet: firmer, barely overshoots
  var GLIDE = spring(0.82, 15);      // filters, pill
  var KEY = spring(0.6, 16);         // the esc key: a bit of bounce, it's a physical key
  var IN = 'cubic-bezier(0.5, 0, 0.75, 0)';           // accelerating: things leaving
  var OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';


  /* ── Animation helpers ─────────────────────────────────────── */

  function anim(el, frames, opts) {
    if (reduce.matches) return null;
    opts.fill = opts.fill || 'both';
    return el.animate(frames, opts);
  }

  function done(list) {
    return Promise.all(list.filter(Boolean).map(function (a) {
      return a.finished.catch(function () {});
    }));
  }

  function settle(list) {                // commit the end state, drop the effects
    list.forEach(function (a) { if (a) a.cancel(); });
  }

  function stopAll(el) {
    if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); });
  }

  function onScreen(r) {
    return r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
  }


  /* ── State ─────────────────────────────────────────────────── */

  var level = 0;            // 0 page · 1 folder · 2 project
  var busy = false;
  var queuedBack = false;
  var reading = null;       // { id, from, direct, opener }
  var opener = null;        // what had focus before the folder opened
  var source = null;        // where the papers came from, if not the folder
  var filter = 'all';

  function lock() {
    root.classList.add('vault-open');
  }

  function unlock() {
    root.classList.remove('vault-open');
  }

  function finish() {
    busy = false;
    if (queuedBack) { queuedBack = false; back(); }
  }


  /* ── The close / back button ───────────────────────────────────────────── */

  function keyIn() {
    return anim(esc, [
      { transform: 'perspective(300px) translateY(-26px) rotateX(70deg) scale(0.8)', opacity: 0 },
      { opacity: 1, offset: 0.3 },
      { transform: 'perspective(300px) translateY(0) rotateX(0) scale(1)', opacity: 1 }
    ], { duration: KEY.duration, easing: KEY.easing, delay: 140 });
  }

  function keyOut() {
    return anim(esc, [
      { transform: 'perspective(300px) translateY(0) rotateX(0) scale(1)', opacity: 1 },
      { transform: 'perspective(300px) translateY(-18px) rotateX(60deg) scale(0.85)', opacity: 0 }
    ], { duration: 240, easing: IN });
  }

  function pressEsc() {                    // the button visibly presses when Escape is hit
    esc.classList.add('is-pressed');
    setTimeout(function () { esc.classList.remove('is-pressed'); }, 140);
  }

  function veilTo(show, delay) {
    return anim(veil, show ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
      { duration: show ? 460 : 420, easing: show ? OUT : 'ease-in', delay: delay || 0 });
  }


  /* ── Folder: open ──────────────────────────────────────────── */

  function folderPoint(origin) {
    if (origin) {                                            // e.g. a tile in the stack dock
      var o = origin.getBoundingClientRect();
      if (onScreen(o)) return { x: o.left + o.width / 2, y: o.top + o.height / 2, w: o.width * 2.4 };
    }
    var body = folder && folder.querySelector('.folder__body');
    var r = body && body.getBoundingClientRect();
    if (r && onScreen(r)) return { x: r.left + r.width / 2, y: r.top + r.height * 0.35, w: r.width };
    return { x: window.innerWidth / 2, y: window.innerHeight + 80, w: 200 };
  }

  // preset: a filter to open with, e.g. 'tool:pytorch' from the stack dock;
  // origin: the element the papers fly out of (the folder if not given).
  function openVault(preset, origin) {
    if (level || busy) return;
    busy = true;
    level = 1;
    opener = document.activeElement;
    source = origin || null;
    applyNow(preset || 'all');

    if (folder && !origin) folder.classList.add('is-open');
    vault.classList.remove('is-direct', 'is-reading');
    setEsc('Close', 'Close the projects folder');
    lock();

    // Let the front swing down and the papers rise before they fly out.
    var wait = reduce.matches ? 0 : 160;
    setTimeout(function () {
      var from = folderPoint(origin);
      vault.showModal();
      scroller.scrollTop = 0;
      placePill(false);

      var list = [veilTo(true), keyIn()];
      list.push(anim(head, [
        { transform: 'translateY(18px)', opacity: 0 },
        { transform: 'none', opacity: 1 }
      ], { duration: 700, easing: OUT, delay: 140 }));

      var k = 0;
      visible().forEach(function (li) {
        var r = li.getBoundingClientRect();
        if (!onScreen(r)) return;
        var dx = from.x - (r.left + r.width / 2);
        var dy = from.y - (r.top + r.height / 2);
        var s = Math.min(1, (from.w * 0.55) / r.width);
        var turn = [-9, 6, -4, 8, -6, 3][k % 6];
        list.push(anim(li, [
          { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + s + ') rotateX(58deg) rotateZ(' + turn + 'deg)', opacity: 0 },
          { opacity: 1, offset: 0.18 },
          { transform: 'translate(0, 0) scale(1) rotateX(0) rotateZ(0)', opacity: 1 }
        ], { duration: FLY.duration, easing: FLY.easing, delay: 70 + Math.min(k, 14) * 30 }));
        k++;
      });

      done(list).then(function () { settle(list); finish(); });
    }, wait);
  }


  /* ── Folder: close ─────────────────────────────────────────── */

  function closeVault() {
    busy = true;
    var to = folderPoint(source);
    var list = [keyOut(), veilTo(false, 160)];
    list.push(anim(head, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in' }));

    var shown = visible().filter(function (li) { return onScreen(li.getBoundingClientRect()); });
    shown.reverse().forEach(function (li, k) {
      var r = li.getBoundingClientRect();
      var dx = to.x - (r.left + r.width / 2);
      var dy = to.y - (r.top + r.height / 2);
      var s = Math.min(1, (to.w * 0.5) / r.width);
      list.push(anim(li, [
        { transform: 'translate(0, 0) scale(1) rotateX(0)', opacity: 1 },
        { opacity: 1, offset: 0.75 },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + s + ') rotateX(50deg)', opacity: 0 }
      ], { duration: 520, easing: IN, delay: Math.min(k, 12) * 18 }));
    });

    // The front swings shut just as the last papers drop in.
    var shut = reduce.matches ? 0 : 420 + Math.min(shown.length, 12) * 18;
    setTimeout(function () { if (folder) folder.classList.remove('is-open'); }, shut);

    done(list).then(function () {
      vault.close();
      settle(list);
      unlock();
      level = 0;
      if (folder) folder.classList.remove('is-open');
      restoreFocus(opener);
      finish();
    });
  }


  /* ── Project: open (from a paper or a stacked card) ────────── */

  function openFile(id, from) {
    var doc = docs[id];
    if (!doc || busy || level === 2) return;
    busy = true;

    var direct = level === 0;
    reading = { id: id, from: from, direct: direct, opener: document.activeElement };
    var first = from.getBoundingClientRect();

    Object.keys(docs).forEach(function (k) { docs[k].hidden = k !== id; });
    sheet.hidden = false;
    sheetScroll.scrollTop = 0;
    if (direct) setEsc('Close', 'Close ' + titleOf(doc));
    else setEsc('Back', 'Back to the folder');

    var list = [];
    if (direct) {
      opener = document.activeElement;
      vault.classList.add('is-direct');
      lock();
      vault.showModal();
      list.push(veilTo(true), keyIn());
    }
    vault.classList.add('is-reading');
    level = 2;

    from.style.visibility = 'hidden';             // it has lifted out: the sheet IS it now
    list.push.apply(list, flip(first, true));

    if (!reduce.matches) {                        // a project video starts with its sheet
      [].forEach.call(doc.querySelectorAll('video'), function (v) {
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      });
    }

    var title = doc.querySelector('.doc__title');
    title.setAttribute('tabindex', '-1');
    title.focus({ preventScroll: true });

    done(list).then(function () { settle(list); finish(); });
  }

  // The sheet flies between the paper's box and its own, leaning in 3D on
  // the way. Text would stretch while the box scales, so the content fades
  // in only once the sheet is nearly its own size.
  function flip(other, opening) {
    var last = card.getBoundingClientRect();
    var sx = other.width / last.width, sy = other.height / last.height;
    var dx = other.left - last.left, dy = other.top - last.top;

    function at(p, lean) {
      return 'perspective(1400px) translate(' + dx * p + 'px, ' + dy * p + 'px) ' +
             'scale(' + (1 + (sx - 1) * p) + ', ' + (1 + (sy - 1) * p) + ') rotateX(' + lean + 'deg)';
    }

    var frames = [
      { transform: at(1, 0), borderRadius: '22px' },
      { transform: at(0.45, 7), offset: 0.45 },
      { transform: at(0, 0), borderRadius: '28px' }
    ];
    if (!opening) frames.reverse().forEach(function (f, i) { f.offset = [0, 0.55, 1][i]; });

    var grow = anim(card, frames, opening
      ? { duration: GROW.duration, easing: GROW.easing }
      : { duration: 460, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });

    var text = anim(sheetScroll, opening
      ? [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }]
      : [{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0 }],
      { duration: opening ? 560 : 460, easing: 'ease-out' });

    return [grow, text];
  }


  /* ── Project: close ────────────────────────────────────────── */

  function closeFile() {
    busy = true;
    var r = reading;
    var target = r.from.getBoundingClientRect();
    var list = flip(target, false);

    vault.classList.remove('is-reading');
    if (r.direct) list.push(veilTo(false, 120), keyOut());

    done(list).then(function () {
      [].forEach.call(docs[r.id].querySelectorAll('video'), function (v) { v.pause(); });
      r.from.style.visibility = '';
      sheet.hidden = true;
      docs[r.id].hidden = true;
      settle(list);
      reading = null;

      if (r.direct) {
        vault.close();
        vault.classList.remove('is-direct');
        unlock();
        level = 0;
        restoreFocus(r.opener);
      } else {
        level = 1;
        setEsc('Close', 'Close the projects folder');
        restoreFocus(r.from.querySelector('button') || r.opener);
      }
      finish();
    });
  }

  function titleOf(doc) {
    var t = doc.querySelector('.doc__title');
    return t ? t.textContent : 'project';
  }

  function restoreFocus(el) {
    if (el && el.focus && document.contains(el)) el.focus({ preventScroll: true });
  }


  /* ── Back (esc key, Escape, back gesture) ──────────────────── */

  function back() {
    if (busy) { queuedBack = true; return; }
    if (level === 2) closeFile();
    else if (level === 1) closeVault();
  }

  // Escape is handled here, before the dialog's own close, so it steps
  // back one level with the animation instead of closing everything.
  document.addEventListener('keydown', function (e) {
    if (!level || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    pressEsc();
    back();
  }, true);

  vault.addEventListener('cancel', function (e) {
    e.preventDefault();
    back();
  });

  // If the browser closes the dialog anyway, leave everything tidy.
  vault.addEventListener('close', function () {
    if (!level) return;
    [veil, esc, head, card, sheetScroll].concat(items).forEach(stopAll);
    if (reading) reading.from.style.visibility = '';
    reading = null;
    sheet.hidden = true;
    vault.classList.remove('is-reading', 'is-direct');
    if (folder) folder.classList.remove('is-open');
    unlock();
    level = 0;
    busy = false;
  });

  esc.addEventListener('click', back);

  // Clicking the blurred space around an open project goes back too.
  vault.addEventListener('click', function (e) {
    if (level === 2 && !card.contains(e.target) && !esc.contains(e.target)) back();
  });


  /* ── Openers ───────────────────────────────────────────────── */

  if (folder) {
    folder.setAttribute('role', 'button');
    folder.setAttribute('aria-haspopup', 'dialog');
    folder.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;      // let "open in new tab" go to GitHub
      e.preventDefault();
      openVault();
    });
    folder.addEventListener('keydown', function (e) {        // role=button: Space works too
      if (e.key === ' ') { e.preventDefault(); openVault(); }
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-open-file]');
    if (!btn) return;
    var from = btn.closest('.files__item') || btn.closest('.deck__card');
    if (from) openFile(btn.getAttribute('data-open-file'), from);
  });


  /* ── Filters ───────────────────────────────────────────────── */

  function visible() {
    return items.filter(function (li) { return !li.hidden; });
  }

  function placePill(animate) {
    var on = filters.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0];
    if (!on || !pill) return;
    pill.style.transition = animate && !reduce.matches
      ? 'transform ' + GLIDE.duration + 'ms ' + GLIDE.easing + ', width ' + GLIDE.duration + 'ms ' + GLIDE.easing + ', height 0.3s'
      : 'none';
    pill.style.width = on.offsetWidth + 'px';
    pill.style.height = on.offsetHeight + 'px';
    pill.style.transform = 'translate(' + on.offsetLeft + 'px, ' + on.offsetTop + 'px)';
  }

  // Which papers a filter keeps: 'all', a category, or 'tool:<slug>'.
  function wantedFor(key) {
    return function (li) {
      if (key === 'all') return true;
      if (key.indexOf('tool:') === 0) {
        return (' ' + (li.getAttribute('data-tools') || '') + ' ').indexOf(' ' + key.slice(5) + ' ') !== -1;
      }
      return li.getAttribute('data-cat') === key;
    };
  }

  function nameOf(key) {
    if (key.indexOf('tool:') === 0) {
      var tile = document.querySelector('[data-tool="' + key.slice(5) + '"]');
      return tile ? tile.getAttribute('data-tool-name') : key.slice(5);
    }
    var b = filters.filter(function (f) { return f.getAttribute('data-filter') === key; })[0];
    return b ? b.firstChild.textContent.trim() : key;
  }

  // Press the right button. A tool filter gets its own chip in the bar.
  function press(key, count) {
    var isTool = key.indexOf('tool:') === 0;
    if (toolChip) {
      toolChip.hidden = !isTool;
      if (isTool) {
        toolChip.setAttribute('data-filter', key);
        toolChip.querySelector('[data-tool-name]').textContent = nameOf(key);
        toolChip.querySelector('[data-tool-n]').textContent = count;
      }
    }
    filters.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === key));
    });
  }

  function announce(key, n) {
    countEl.textContent = n;
    live.textContent = key === 'all'
      ? 'Showing all ' + n + ' projects'
      : key.indexOf('tool:') === 0
        ? 'Showing ' + n + ' projects built with ' + nameOf(key)
        : 'Showing ' + n + ' projects in ' + nameOf(key);
  }

  // Instantly, before the folder opens.
  function applyNow(key) {
    var wanted = wantedFor(key);
    items.forEach(function (li) { li.hidden = !wanted(li); });
    filter = key;
    var n = visible().length;
    press(key, n);
    announce(key, n);
  }

  function setFilter(next) {
    if (next === filter || busy) return;
    busy = true;
    filter = next;

    var wanted = wantedFor(next);
    press(next, items.filter(wanted).length);
    placePill(true);

    var leaving = items.filter(function (li) { return !li.hidden && !wanted(li); });

    // 1. Leaving papers fold away where they are.
    var out = leaving.map(function (li) {
      return anim(li, [
        { transform: 'scale(1) rotateX(0)', opacity: 1 },
        { transform: 'scale(0.9) rotateX(-24deg)', opacity: 0 }
      ], { duration: 200, easing: IN });
    });

    done(out).then(function () {
      // 2. FLIP the rest: measure, change, measure, glide from old to new.
      var before = new Map();
      items.forEach(function (li) { if (!li.hidden) before.set(li, li.getBoundingClientRect()); });
      items.forEach(function (li) { li.hidden = !wanted(li); });
      settle(out);

      var list = [];
      var k = 0;
      visible().forEach(function (li) {
        var now = li.getBoundingClientRect();
        var was = before.get(li);
        if (was) {
          var dx = was.left - now.left, dy = was.top - now.top;
          if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
          list.push(anim(li, [
            { transform: 'translate(' + dx + 'px, ' + dy + 'px)' },
            { transform: 'translate(0, 0)' }
          ], { duration: GLIDE.duration, easing: GLIDE.easing }));
        } else if (onScreen(now)) {
          list.push(anim(li, [
            { transform: 'translateY(14px) scale(0.94) rotateX(24deg)', opacity: 0 },
            { transform: 'translateY(0) scale(1) rotateX(0)', opacity: 1 }
          ], { duration: FLY.duration, easing: FLY.easing, delay: 40 + Math.min(k++, 10) * 28 }));
        }
      });

      announce(next, visible().length);
      done(list).then(function () { settle(list); finish(); });
    });
  }

  filters.forEach(function (b) {
    b.addEventListener('click', function () { setFilter(b.getAttribute('data-filter')); });
  });

  window.addEventListener('resize', function () { if (level) placePill(false); });

  // For the stack dock: open the folder showing one tool's projects.
  window.Vault = { open: function (key, origin) { openVault(key, origin); } };


  /* ── The folder follows the pointer ────────────────────────
     It turns a few degrees toward the cursor and floats gently,
     eased per frame (frame-rate independent), only while visible. */

  if (folder) {
    var tx = 0, ty = 0, cx = 0, cy = 0, last = 0, loop = 0, seen = false;

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || level) return;
      var r = folder.getBoundingClientRect();
      var nx = (e.clientX - (r.left + r.width / 2)) / (r.width * 1.6);
      var ny = (e.clientY - (r.top + r.height / 2)) / (r.height * 1.6);
      var near = Math.abs(nx) < 1.6 && Math.abs(ny) < 1.6;
      tx = near ? Math.max(-1, Math.min(1, nx)) * 12 : 0;
      ty = near ? Math.max(-1, Math.min(1, ny)) * -9 : 0;
    }, { passive: true });

    var tick = function (now) {
      loop = 0;
      if (!seen || reduce.matches) return;
      var dt = Math.min(64, now - (last || now));
      last = now;
      var k = 1 - Math.pow(1 - 0.08, dt / 16.667);
      cx += (tx - cx) * k;
      cy += (ty - cy) * k;
      folder.style.setProperty('--tilt-y', cx.toFixed(2) + 'deg');
      folder.style.setProperty('--tilt-x', cy.toFixed(2) + 'deg');
      folder.style.setProperty('--float', (Math.sin(now / 1100) * 4).toFixed(2) + 'px');
      loop = requestAnimationFrame(tick);
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        seen = entries[0].isIntersecting;
        if (seen && !loop) { last = 0; loop = requestAnimationFrame(tick); }
      }).observe(folder);
    }
  }
})();
