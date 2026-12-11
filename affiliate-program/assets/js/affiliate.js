/* AgentKey — Affiliate page interactions. Front end only: nothing is sent anywhere.
   Motion rules (AgentKey card): connectors are drawn from the agent side, every data square moves at
   one speed, squares have no glow, dot-matrix dots are round and take the logo's own color.
   Every loop stops while off screen or in a background tab; reduced motion shows the end state. */
(function () {
  'use strict';
  var AK = window.AK;
  var REDUCE = AK.reduce;
  var SPEED = 170; // px per second, shared by every data square on the page
  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  function zeros(t) { return String(t).replace(/\d/g, '0'); }
  function money(n) {
    return '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function short(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function inView(el) { var r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }
  function rel(el, root) {
    var a = el.getBoundingClientRect(), b = root.getBoundingClientRect();
    return { l: a.left - b.left, t: a.top - b.top, r: a.right - b.left, b: a.bottom - b.top, w: a.width, h: a.height,
      cx: a.left - b.left + a.width / 2, cy: a.top - b.top + a.height / 2 };
  }
  function svgEl(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  /* Watch visibility so loops only run when someone can see them */
  function watch(el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, { threshold: 0.05 }).observe(el);
  }

  /* ── Shared square mover ───────────────────────────── */
  var movers = [], rafOn = false;
  function send(path, cls, done) {
    if (!path || !path.parentNode) return;   // its line was redrawn after a resize or font load
    var len = path.getTotalLength();
    // Place the square at the start of its line before it enters the DOM, so it never shows a frame at the SVG's 0,0
    var p0 = path.getPointAtLength(0);
    var sq = svgEl('rect', { width: 6, height: 6, rx: 1.5, x: p0.x - 3, y: p0.y - 3, class: cls || '' });
    path.parentNode.appendChild(sq);
    movers.push({ path: path, len: len, sq: sq, t0: performance.now(), done: done });
    if (!rafOn) { rafOn = true; requestAnimationFrame(tick); }
  }
  function tick(now) {
    for (var i = movers.length - 1; i >= 0; i--) {
      var m = movers[i];
      var d = (now - m.t0) / 1000 * SPEED;
      if (d >= m.len || !m.path.isConnected) {
        m.sq.remove(); movers.splice(i, 1);
        if (m.path.isConnected && m.done) m.done();
        continue;
      }
      var p = m.path.getPointAtLength(d);
      m.sq.setAttribute('x', p.x - 3); m.sq.setAttribute('y', p.y - 3);
    }
    if (movers.length) requestAnimationFrame(tick); else rafOn = false;
  }
  function clearMovers(svg) {
    for (var i = movers.length - 1; i >= 0; i--) if (svg.contains(movers[i].sq)) { movers[i].sq.remove(); movers.splice(i, 1); }
  }
  function curve(s, t) {
    if (t.l >= s.r - 2) { // left → right
      var x1 = s.r, y1 = s.cy, x2 = t.l, y2 = t.cy, mx = (x1 + x2) / 2;
      return 'M' + x1 + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + x2 + ' ' + y2;
    }
    var a = s.cx, b = s.b, c = t.cx, e = t.t, my = (b + e) / 2; // top → bottom
    return 'M' + a + ' ' + b + ' C' + a + ' ' + my + ' ' + c + ' ' + my + ' ' + c + ' ' + e;
  }

  /* ── Hero: the headline rate shows 25 from the first frame (no count-up, it must never read as 10%) ── */
  var heroOdo = $('[data-odo-hero]');
  AK.odometer(heroOdo, '25', { instant: true });
  var heroT = null;

  /* ── Hero: commission flow ─────────────────────────── */
  var flow = $('[data-flow]');
  var flowApi = null;
  if (flow) flowApi = (function () {
    var svg = $('[data-flow-svg]', flow);
    var node = function (n) { return $('[data-node="' + n + '"]', flow); };
    var chans = ['c0', 'c1', 'c2', 'c3'], agents = ['a0', 'a1', 'a2', 'a3'];
    var paths = {};
    var signEl = $('[data-flow-signups]', flow), totalEl = $('[data-flow-total]', flow);
    var bars = $$('.fe-bars i', flow);
    var signups = 0, total = 0, month = 0, monthVal = [0, 0, 0, 0, 0, 0], MONTH_CAP = 64, SPAWN_MS = 380;
    var running = false, visible = false, timer = null, resetting = false;
    // Sign-ups and the total roll together once every 1.2s, so the reels always come to rest on a whole number
    var dirty = false, beat = null, TICK = 1200;
    function flush() {
      if (!dirty) return;
      dirty = false;
      AK.odometer(signEl, String(signups), { stagger: 0 });
      AK.odometer(totalEl, money(total), { stagger: 30 });
    }

    // dot matrix for each agent (round dots, logo color, random phase like home)
    $$('.fa-dots', flow).forEach(function (box) {
      for (var i = 0; i < 12; i++) {
        var b = document.createElement('b');
        b.style.animationDelay = (-Math.random()).toFixed(2) + 's';
        b.style.setProperty('--a', (.2 + Math.random() * .6).toFixed(2));
        box.appendChild(b);
      }
    });

    function layout() {
      clearMovers(svg);
      svg.textContent = '';
      var root = flow;
      function add(a, b) {
        var p = svgEl('path', { d: curve(rel(node(a), root), rel(node(b), root)) });
        svg.appendChild(p); paths[a + '>' + b] = p;
      }
      // agents are where lines start: agent → link, agent → earnings
      agents.forEach(function (a) { add('link', a); add(a, 'earn'); });
      chans.forEach(function (c) { add(c, 'link'); });
    }

    function setBars() {
      bars.forEach(function (b, i) {
        b.style.setProperty('--h', Math.min(100, monthVal[i] / MONTH_CAP * 100).toFixed(1));
        b.classList.toggle('is-now', i === month);
      });
    }
    // Never start from $0: the first frame already shows a story under way
    function seed(state) {
      signups = state.s; monthVal = state.m.slice(); month = state.at;
      total = monthVal.reduce(function (a, b) { return a + b; }, 0);
      AK.odometer(signEl, String(signups), { instant: true });
      AK.odometer(totalEl, money(total), { instant: true });
      setBars();
    }
    var OPEN = { s: 14, m: [58.4, 61.2, 21.6, 0, 0, 0], at: 2 };   // first visit and every new round
    // Each round returns to the same opening state, faded out and back in rather than jumping
    function reset() {
      var earnEl = node('earn');
      earnEl.classList.add('is-resetting'); flow.classList.add('is-resetting');
      setTimeout(function () {
        seed(OPEN); dirty = false;
        earnEl.classList.remove('is-resetting'); flow.classList.remove('is-resetting');
        resetting = false;   // only after the opening state is back
      }, 380);
    }
    function earn(amount) {
      if (resetting) return;   // hold the final value; nothing lands while the round fades out
      total += amount;
      monthVal[month] += amount;
      dirty = true;
      if (monthVal[month] >= MONTH_CAP * (0.82 + Math.random() * .18)) {
        if (month < 5) month++;
        else { resetting = true; setTimeout(reset, 1800); }
      }
      setBars();
    }
    function spawn() {
      if (!running) return;
      var c = chans[Math.floor(Math.random() * chans.length)];
      var cEl = node(c);
      cEl.classList.add('is-ping'); setTimeout(function () { cEl.classList.remove('is-ping'); }, 500);
      send(paths[c + '>link'], '', function () {
        signups++; dirty = true;
        if (Math.random() < .7) {
          var a = agents[Math.floor(Math.random() * agents.length)];
          send(paths['link>' + a], '', function () {
            var aEl = node(a);
            aEl.classList.add('is-run');
            clearTimeout(aEl._t); aEl._t = setTimeout(function () { aEl.classList.remove('is-run'); }, 2600);
            var n = 1 + Math.floor(Math.random() * 2);
            for (var k = 0; k < n; k++) setTimeout(function () {
              if (!running) return;
              send(paths[a + '>earn'], 'money', function () { earn(7 + Math.random() * 9); });
            }, 150 + k * 320);
          });
        }
      });
    }
    function start() {
      if (running || REDUCE) return;
      running = true; spawn(); timer = setInterval(spawn, SPAWN_MS); beat = setInterval(flush, TICK);
    }
    function stop() { running = false; clearInterval(timer); clearInterval(beat); }
    function sync() { if (visible && !document.hidden) start(); else stop(); }

    layout();
    if (REDUCE) {
      AK.odometer(signEl, '24', { instant: true });
      AK.odometer(totalEl, money(486.2), { instant: true });
      monthVal = [22, 34, 41, 50, 58, 64]; month = 5; setBars();
    } else {
      seed(OPEN);
      watch(flow, function (v) { visible = v; sync(); });
      document.addEventListener('visibilitychange', sync);
    }
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    window.addEventListener('load', layout);
    return { layout: layout };
  })();

  /* ── Terms strip numbers roll in when seen ─────────── */
  $$('[data-count]').forEach(function (el) {
    var target = el.getAttribute('data-count');
    AK.odometer(el, zeros(target), { instant: true });
    AK.onReveal(el.closest('.terms') || el, function () { AK.odometer(el, target, { stagger: 70 }); });
  });

  /* ── Values: tabbed explorer ───────────────────────── */
  var vx = $('[data-vx]');
  if (vx) (function () {
    var tabs = $$('[data-vx-tab]', vx), panels = $$('[data-vx-panel]', vx);
    var cur = 0;
    var hooks = [];

    function select(i, focus) {
      cur = i;
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p, k) { var on = k === i; p.hidden = !on; p.classList.toggle('is-on', on); });
      if (focus) tabs[i].focus();
      hooks.forEach(function (h) { h(i); });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length;
        if (k === 'ArrowDown' || k === 'ArrowRight') { select((i + 1) % n, true); e.preventDefault(); }
        else if (k === 'ArrowUp' || k === 'ArrowLeft') { select((i - 1 + n) % n, true); e.preventDefault(); }
        else if (k === 'Home') { select(0, true); e.preventDefault(); }
        else if (k === 'End') { select(n - 1, true); e.preventDefault(); }
      });
    });

    /* Each tab is a short agent run. Its lines print once, top to bottom, when the tab is
       shown and the stage is on screen; then the run rests. Reduced motion shows every line at once. */
    var stage = $('.vx-stage', vx), stageSeen = false;
    function play(i) {
      if (REDUCE || !stageSeen) return;
      var p = panels[i];
      p.classList.remove('is-play'); void p.offsetWidth; p.classList.add('is-play');
    }
    hooks.push(function (i) { play(i); });

    /* Carousel: each tab stays until its run has printed, then a few seconds more, then the next one.
       A bar on the open tab shows the time left. Hover or keyboard focus pauses it; off screen it waits. */
    /* The tab list reserves room for its longest description, so opening a different tab never moves what sits below it */
    var tabList = $('.vx-tabs', vx);
    function sizeTabs() {
      var h = 0, maxDesc = 0;
      tabs.forEach(function (t) {
        var cs = getComputedStyle(t), d = $('.vx-desc', t);
        h += $('.vx-title', t).offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
        maxDesc = Math.max(maxDesc, d.scrollHeight);
      });
      tabList.style.minHeight = Math.ceil(h + maxDesc + 8) + 'px';
    }
    sizeTabs();
    window.addEventListener('resize', sizeTabs);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeTabs);

    var HOLD = 2800, timer = null, left = 0, since = 0, hovered = false, focused = false, onScreen = false;
    function dwell(i) { return $$('.tl', panels[i]).length * 450 + 600 + HOLD; }
    // Keyboard focus inside the tabs pauses it (a mouse click alone does not keep it paused once the pointer leaves)
    function kbFocus() { try { return !!vx.querySelector(':focus-visible'); } catch (e) { return focused; } }
    function running() { return stageSeen && onScreen && !hovered && !kbFocus() && !REDUCE; }
    function tick() {
      if (REDUCE) return;
      tabs.forEach(function (t) { t.classList.remove('is-tick'); });
      var t = tabs[cur]; void t.offsetWidth;
      vx.style.setProperty('--dwell', dwell(cur) + 'ms');
      t.classList.add('is-tick');
      left = dwell(cur);
    }
    function arm() {
      clearTimeout(timer); timer = null;
      vx.classList.toggle('is-run', running());
      if (!running()) return;
      since = Date.now();
      timer = setTimeout(function () { if (running()) select((cur + 1) % tabs.length); else hold(); }, left);
    }
    function hold() {
      if (timer) { clearTimeout(timer); timer = null; left = Math.max(0, left - (Date.now() - since)); }
      vx.classList.toggle('is-run', running());
    }
    hooks.push(function () { tick(); arm(); });
    vx.addEventListener('pointerenter', function () { hovered = true; hold(); });
    vx.addEventListener('pointerleave', function () { hovered = false; arm(); });
    vx.addEventListener('focusin', function () { focused = true; setTimeout(hold, 0); });
    vx.addEventListener('focusout', function (e) { if (!vx.contains(e.relatedTarget)) { focused = false; arm(); } });

    select(0);
    if (!REDUCE) {
      vx.classList.add('is-wait');
      AK.onReveal(vx, function () { stageSeen = true; vx.classList.remove('is-wait'); play(cur); tick(); arm(); });
      watch(vx, function (v) { onScreen = v; if (v) arm(); else hold(); });
    }
  })();

  /* ── Rates: the 25% ceiling reads 25 at rest ── */
  var tiers = $('[data-tiers]'), tierT;
  if (tiers) (function () {
    var ceil = $('[data-ceil]', tiers);
    AK.odometer(ceil, '25', { instant: true });
    AK.onReveal(tiers, function () { tiers.classList.add('is-filled'); });
  })();
  /* Rates staircase: the tiers above your starting one light up one by one as the card travels up the screen (and go back when you scroll back) */
  var rise = $('[data-rise]');
  if (rise) (function () {
    var bars = $$('.st', rise), raf = 0;
    function paint() {
      raf = 0;
      var r = rise.getBoundingClientRect(), vh = window.innerHeight;
      var p = REDUCE ? 1 : (vh * 0.98 - r.bottom) / (vh * 0.36);
      p = Math.max(0, Math.min(1, p));
      var lit = 1 + Math.round(p * 3);
      bars.forEach(function (b, k) { b.classList.toggle('on', k < lit); });
      rise.classList.toggle('is-full', lit === bars.length);
    }
    function ask() { if (!raf) raf = requestAnimationFrame(paint); }
    paint();
    if (!REDUCE) { window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask); }
  })();
  $$('.win-track i').forEach(function (i, k) { i.style.setProperty('--d', (0.15 + k * 0.12) + 's'); });

  /* ── Logo wall: pause while off screen ─────────────── */
  $$('.wall').forEach(function (w) { watch(w, function (v) { w.classList.toggle('is-off', !v); }); });

  /* ── Calculator: the rate comes from the customer count (the tier it falls in) ── */
  var calc = $('[data-calc]');
  if (calc) (function () {
    var inCust = $('[data-in-cust]', calc), inSpend = $('[data-in-spend]', calc);
    var outCust = $('[data-out-cust]', calc), outSpend = $('[data-out-spend]', calc);
    var total = $('[data-calc-total]', calc), month = $('[data-calc-month]', calc), rateName = $('[data-calc-ratename]', calc);
    var fRate = $('[data-f-rate]', calc), rateNum = $('[data-rate-num]', calc), tierEls = $$('.cx-tiers li', calc);
    var hCust = $('[data-h-cust]'), hCustWord = $('[data-h-cust-word]');
    var first = true, seen = false, lastRate = 10, bumpT;

    function tierOf(c) { return c <= 50 ? 0 : c <= 200 ? 1 : c <= 400 ? 2 : 3; }
    var RATES = [10, 15, 20, 25];
    function fill(input) { input.style.setProperty('--fill', ((input.value - input.min) / (input.max - input.min) * 100) + '%'); }
    function render() {
      var c = Number(inCust.value), s = Number(inSpend.value), t = tierOf(c), rate = RATES[t];
      var m = c * s * rate / 100;
      outCust.textContent = c; outSpend.textContent = '$' + s;
      if (hCust) { hCust.textContent = c; hCustWord.textContent = c === 1 ? 'builder' : 'builders'; }
      tierEls.forEach(function (li, k) { li.classList.toggle('is-on', k === t); li.classList.toggle('is-past', k < t); });
      if (rate !== lastRate) {
        // Crossing a tier is the moment worth seeing: the rate rolls to its new value and lifts for a beat
        AK.odometer(fRate, String(rate), { instant: first || REDUCE, stagger: 60 });
        if (!first && !REDUCE) {
          rateNum.classList.remove('is-bump', 'is-down'); void rateNum.offsetWidth;
          rateNum.classList.add(rate > lastRate ? 'is-bump' : 'is-down');
          clearTimeout(bumpT); bumpT = setTimeout(function () { rateNum.classList.remove('is-bump', 'is-down'); }, 900);
        }
        lastRate = rate;
      }
      calc.setAttribute('data-tier', t);
      AK.odometer(total, seen ? money(m * 6) : zeros(money(m * 6)), { instant: first, stagger: 35 });
      AK.odometer(month, money(m), { instant: first, stagger: 25 });
      if (rateName) rateName.textContent = rate + '%';
      fill(inCust); fill(inSpend);
      inCust.setAttribute('aria-valuetext', c + (c === 1 ? ' builder, ' : ' builders, ') + rate + '% rate');
      inSpend.setAttribute('aria-valuetext', '$' + s + ' a month');
    }
    [inCust, inSpend].forEach(function (i) { i.addEventListener('input', render); });
    AK.odometer(fRate, '10', { instant: true });
    render(); first = false;
    AK.onReveal(calc, function () { seen = true; render(); });
  })();

  /* ── First click or key press: finish what is still entering ── */
  AK.onFirstInput(function () {
    clearTimeout(heroT); AK.odometer(heroOdo, '25', { instant: true });
    $$('[data-count]').forEach(function (el) { if (inView(el)) AK.odometer(el, el.getAttribute('data-count'), { instant: true }); });
    if (tiers && inView(tiers)) {
      clearTimeout(tierT); tiers.classList.add('no-anim', 'is-filled');
      AK.odometer($('[data-ceil]', tiers), '25', { instant: true });
    }
  });

  /* ── FAQ: one open at a time ──────────────────────── */
  $$('.faq-button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.faq-item'), wasOpen = item.classList.contains('open');
      $$('.faq-item').forEach(function (it) { it.classList.remove('open'); $('.faq-button', it).setAttribute('aria-expanded', 'false'); });
      if (!wasOpen) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ── Join form → hands the details to the application page ── */
  var form = $('[data-join-form]');
  if (form) (function () {
    var rules = {
      name: function (v) { return v.trim().length >= 2 ? '' : 'Tell us your name.'; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email, like you@company.com.'; },
      channel: function (v) {
        v = v.trim();
        if (!v) return 'Add the website or profile where you share your work.';
        return /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v) ? '' : 'Enter a full link, like https://youtube.com/@you.';
      }
    };
    function check(input) {
      var msg = rules[input.name](input.value), field = input.closest('.jf-field');
      field.classList.toggle('has-error', !!msg);
      $('.jf-err', field).textContent = msg;
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    }
    $$('input', form).forEach(function (input) {
      input.addEventListener('blur', function () { if (input.value) check(input); });
      input.addEventListener('input', function () { if (input.closest('.has-error')) check(input); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, firstBad = null;
      $$('input', form).forEach(function (i) { if (!check(i)) { ok = false; firstBad = firstBad || i; } });
      if (!ok) { firstBad.focus(); return; }
      try {
        sessionStorage.setItem('ak-affiliate-prefill', JSON.stringify({
          name: form.elements.name.value.trim(), email: form.elements.email.value.trim(), channel: form.elements.channel.value.trim()
        }));
      } catch (err) { /* private mode: the application page simply starts empty */ }
      location.href = 'apply/index.html';
    });
  })();

  /* ── Who it is for: the sentence fills in as you read ─ */
  var say = $('[data-say]');
  if (say) (function () {
    var words = say.innerHTML.split(/(\s+)/);
    say.innerHTML = words.map(function (w) { return !w || /^\s+$/.test(w) ? w : '<span class="w">' + w + '</span>'; }).join('');
    var spans = $$('.w', say), n = spans.length, raf = 0;
    if (REDUCE) return;
    function paint() {
      raf = 0;
      var r = say.getBoundingClientRect(), vh = innerHeight;
      // 0 when the line enters the lower part of the screen, 1 by the time it reaches the upper third
      var p = Math.min(1, Math.max(0, (vh * 0.86 - r.top) / (vh * 0.56 + r.height * 0.5)));
      var lit = p * (n + 2);
      spans.forEach(function (w, i) { w.style.setProperty('--o', Math.min(1, Math.max(0.16, lit - i)).toFixed(2)); });
    }
    function req() { if (!raf) raf = requestAnimationFrame(paint); }
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    paint();
  })();

  /* ── People cards: fan out once, neighbours make room on hover ─ */
  var fan = $('[data-fan]');
  if (fan) (function () {
    var cards = $$('.pc', fan);
    if (fan.getAttribute('data-photos') === 'on') $$('img[data-src]', fan).forEach(function (im) { im.src = im.getAttribute('data-src'); });
    if (REDUCE) fan.classList.add('is-in'); else AK.onReveal(fan, function () { fan.classList.add('is-in'); });
    var wide = matchMedia('(min-width:1181px)');
    function hot(k) {
      cards.forEach(function (c, i) {
        c.classList.toggle('is-hot', i === k);
        c.style.setProperty('--push', k < 0 || i === k || !wide.matches ? '0px' : (i < k ? '-24px' : '24px'));
      });
    }
    cards.forEach(function (c, i) {
      c.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') hot(i); });
    });
    fan.addEventListener('pointerleave', function () { hot(-1); });
    // In the swipe row the list scrolls sideways: make it reachable by keyboard (Safari does not do this on its own)
    function mode() {
      hot(-1);
      if (wide.matches) fan.removeAttribute('tabindex'); else fan.setAttribute('tabindex', '0');
    }
    if (wide.addEventListener) wide.addEventListener('change', mode); else wide.addListener(mode);
    mode();
  })();
})();
