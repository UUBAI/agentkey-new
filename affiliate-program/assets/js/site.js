/* AgentKey site shell helpers: reveal on scroll, odometer digits, scrollbar visibility. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Scrollbar only while scrolling */
  var scrollTimer;
  window.addEventListener('scroll', function () {
    root.classList.add('is-scrolling');
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () { root.classList.remove('is-scrolling'); }, 900);
  }, { passive: true });

  /* ── Odometer ─────────────────────────────────────────
     AK.odometer(el, '$1,200') renders each digit as a vertical reel (0–9)
     and slides it to the new value. Same length → reels move in place;
     different length → rebuild, rolling in from 0. */
  function buildReel() {
    var win = document.createElement('span');
    win.className = 'odo-win';
    // The 0–9 column is drawn by CSS (::before), so copy, find-in-page and screen readers
    // never see it; the real value lives in a visually hidden span.
    var reel = document.createElement('span');
    reel.className = 'odo-reel';
    win.appendChild(reel);
    return win;
  }
  function odometer(el, text, opts) {
    opts = opts || {};
    text = String(text);
    var shape = text.replace(/\d/g, '0');
    var instant = reduce || opts.instant;
    if (el.dataset.odoShape !== shape) {
      el.textContent = '';
      el.classList.add('odo');
      el.dataset.odoShape = shape;
      var sr = document.createElement('span');
      sr.className = 'sr-only odo-sr';
      el.appendChild(sr);
      for (var i = 0; i < text.length; i++) {
        var ch = text[i];
        if (/\d/.test(ch)) {
          var w = buildReel();
          w.setAttribute('aria-hidden', 'true');
          el.appendChild(w);
        } else {
          var st = document.createElement('span');
          st.className = 'odo-static';
          st.setAttribute('aria-hidden', 'true');
          st.textContent = ch;
          el.appendChild(st);
        }
      }
      // start every reel at 0 so the first value rolls in
      if (!instant) void el.offsetWidth;
    }
    el.querySelector('.odo-sr').textContent = text;
    var reels = el.querySelectorAll('.odo-reel');
    var digits = text.replace(/\D/g, '');
    var stagger = opts.stagger == null ? 45 : opts.stagger;
    for (var k = 0; k < reels.length; k++) {
      var r = reels[k];
      r.style.setProperty('--od', instant ? '0ms' : (k * stagger) + 'ms');
      if (instant) r.style.transition = 'none';
      r.style.transform = 'translateY(' + (-Number(digits[k])) + 'em)';
      if (instant) { void r.offsetWidth; r.style.transition = ''; }
    }
  }

  /* ── Reveal ────────────────────────────────────────── */
  var revealCallbacks = [];
  var firstInputCallbacks = [];
  function onFirstInput(fn) { firstInputCallbacks.push(fn); }
  function onReveal(el, fn) { revealCallbacks.push({ el: el, fn: fn, done: false }); }

  function runCallbacksFor(el) {
    revealCallbacks.forEach(function (c) {
      if (!c.done && (c.el === el || el.contains(c.el) || c.el.contains(el))) {
        c.done = true; c.fn();
      }
    });
  }

  function initReveal() {
    var items = [].slice.call(document.querySelectorAll('[data-reveal]'));
    var watch = items.concat(revealCallbacks.map(function (c) { return c.el; }));
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      revealCallbacks.forEach(function (c) { c.done = true; c.fn(); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          runCallbacksFor(e.target);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    watch.forEach(function (el) { io.observe(el); });

    /* First click or key press finishes any entrance still playing */
    function finish() {
      var vh = window.innerHeight;
      items.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) { el.classList.add('no-anim', 'is-in'); }
      });
      firstInputCallbacks.forEach(function (fn) { fn(); });
      firstInputCallbacks = [];
      window.removeEventListener('pointerdown', finish, true);
      window.removeEventListener('keydown', finish, true);
    }
    window.addEventListener('pointerdown', finish, true);
    window.addEventListener('keydown', finish, true);
  }

  /* Looping pulses stop while off screen */
  function initLoops() {
    var loops = [].slice.call(document.querySelectorAll('.dot'));
    if (!loops.length || !('IntersectionObserver' in window)) return;
    var lio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('is-off', !e.isIntersecting); });
    });
    loops.forEach(function (el) { lio.observe(el); });
  }

  window.AK = { odometer: odometer, onReveal: onReveal, onFirstInput: onFirstInput, reduce: reduce };
  function init() { initReveal(); initLoops(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 0);
})();
