/* AgentKey Console — Affiliate page. Static page, nothing is sent anywhere.
   States: apply (not an affiliate) · review (application in review) · empty / active (approved; one layout, empty only has zeros).
   URL: ?state=apply|review|empty|active, &data=low (balance under the $10 minimum) or &data=edge (very large numbers, long link and emails).
   &submit=fail makes the first application submit fail, and the first claim / wallet save fail.
   &handle=unset|set: whether the referral handle is claimed (default: unclaimed in "empty", claimed elsewhere).
   &pay=none|proc|paid (default: saved): no payout wallet yet (first claim) · a claim on its way · the last claim just paid.
   &panel=1 shows a small switcher for reviewing the states; it is not part of the product UI. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  var TIERS = [{ from: 1, to: 50, rate: 10 }, { from: 51, to: 200, rate: 15 }, { from: 201, to: 400, rate: 20 }, { from: 401, to: Infinity, rate: 25 }];
  var MONTHS = [['Jul', 'July 2026'], ['Aug', 'August 2026'], ['Sep', 'September 2026'], ['Oct', 'October 2026'], ['Nov', 'November 2026'], ['Dec', 'December 2026, so far']];
  var CLAIM_MIN = 10;

  var DATA = {
    typical: {
      handle: 'agentlab',
      email: 'a•••@example.com',
      funnel: { signups: 218, active: 96, paying: 37 },
      money: { obs: 46.2, next: 24.6, nextDate: 'Dec 28', avail: 128.4, paid: 312 },
      monthly: [38.2, 61.75, 94.1, 87.35, 118.9, 46.2],
      customers: [
        { u: 'm•••@gmail.com', first: 'Dec 5, 2026', months: 0, end: 'Jun 5', rev: 216, com: 21.6, st: 'obs', until: 'Jan 4' },
        { u: 'k•••@proton.me', first: 'Nov 28, 2026', months: 0, end: 'May 28', rev: 246, com: 24.6, st: 'obs', until: 'Dec 28' },
        { u: 'r•••@outlook.com', first: 'Oct 17, 2026', months: 1, end: 'Apr 17', rev: 489, com: 48.9, st: 'av' },
        { u: 'd•••@fastmail.com', first: 'Sep 3, 2026', months: 3, end: 'Mar 3', rev: 795, com: 79.5, st: 'av' },
        { u: 'j•••@icloud.com', first: 'Jul 22, 2026', months: 4, end: 'Jan 22', rev: 1140, com: 114, st: 'paid' },
        { u: 's•••@hey.com', first: 'May 9, 2026', months: 6, end: 'Nov 9', rev: 1980, com: 198, st: 'paid' }
      ],
      customersTotal: 37,
      payouts: [
        { req: 'Dec 2, 2026', paidOn: 'Dec 9, 2026', a: 118.9 },
        { req: 'Nov 3, 2026', paidOn: 'Nov 10, 2026', a: 107.35 },
        { req: 'Oct 1, 2026', paidOn: 'Oct 8, 2026', a: 85.75 }
      ]
    },
    low: {
      handle: 'agentlab',
      email: 'a•••@example.com',
      funnel: { signups: 19, active: 8, paying: 3 },
      money: { obs: 4.2, next: 2.9, nextDate: 'Dec 29', avail: 6.4, paid: 0 },
      monthly: [0, 0, 0, 0, 6.4, 4.2],
      customers: [
        { u: 'm•••@gmail.com', first: 'Nov 29, 2026', months: 0, end: 'May 29', rev: 29, com: 2.9, st: 'obs', until: 'Dec 29' },
        { u: 'k•••@proton.me', first: 'Dec 6, 2026', months: 0, end: 'Jun 6', rev: 13, com: 1.3, st: 'obs', until: 'Jan 5' },
        { u: 'r•••@outlook.com', first: 'Oct 21, 2026', months: 1, end: 'Apr 21', rev: 64, com: 6.4, st: 'av' }
      ],
      customersTotal: 3,
      payouts: []
    },
    edge: {
      handle: 'agent-tooling-weekly-lab',
      email: 'j•••@applied-ml.engineering.research.sta•••.edu',
      funnel: { signups: 12480, active: 6912, paying: 1906 },
      money: { obs: 148240.75, next: 9612.4, nextDate: 'Dec 19', avail: 402388.4, paid: 1284906.5 },
      monthly: [96214.3, 141877.95, 188032.6, 231640.15, 264118.8, 120629.15],
      customers: [
        { u: 'j•••@applied-ml.engineering.research.sta•••.edu', first: 'Dec 1, 2026', months: 0, end: 'Jun 1', rev: 489200, com: 122300, st: 'obs', until: 'Dec 31' },
        { u: 'k•••@proton.me', first: 'Nov 30, 2026', months: 0, end: 'May 30', rev: 0, com: 0, st: 'ref' },
        { u: 'p•••@platform.infrastructure.workspace.lab•••.org', first: 'Aug 14, 2026', months: 3, end: 'Feb 14', rev: 1200000, com: 300000, st: 'av' },
        { u: 's•••@hey.com', first: 'Apr 2, 2026', months: 6, end: 'Oct 2', rev: 12.5, com: 3.13, st: 'paid' }
      ],
      customersTotal: 1906,
      payouts: [
        { req: 'Dec 2, 2026', paidOn: 'Dec 9, 2026', a: 1164906.5 },
        { req: 'Nov 3, 2026', paidOn: 'Nov 10, 2026', a: 120000 }
      ]
    }
  };

  function usd(n) { return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function num(n) { return n.toLocaleString('en-US'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tierOf(paying) { for (var i = TIERS.length - 1; i >= 0; i--) if (paying >= TIERS[i].from) return i; return 0; }

  DATA.empty = {
    handle: 'agentlab',
    email: 'a•••@example.com',
    funnel: { signups: 0, active: 0, paying: 0 },
    money: { obs: 0, next: 0, nextDate: '', avail: 0, paid: 0 },
    monthly: [0, 0, 0, 0, 0, 0],
    customers: [],
    customersTotal: 0,
    payouts: []
  };

  /* ── Tier card: current rate in teal; reached tiers fill one continuous teal bar; distance to the next ── */
  function renderTier(card, paying) {
    var t = tierOf(paying), cur = TIERS[t], next = TIERS[t + 1];
    var segs = TIERS.map(function (x, i) {
      var f = i < t ? 1 : i > t ? 0 : (x.to === Infinity ? 1 : (paying - x.from + 1) / (x.to - x.from + 1));
      if (paying === 0) f = 0;
      var cls = paying > 0 && i < t ? 'is-done' : (i === t ? 'is-cur' : '');
      return '<span class="' + cls + '"><i style="--f:' + f.toFixed(3) + ';--lv:' + (i + 1) + '"></i><small>' + (cls === 'is-done' ? '<svg class="i" aria-hidden="true"><use href="#i-check"/></svg>' : '') + x.rate + '%<span>' + (x.to === Infinity ? x.from + '+' : x.from + '–' + x.to) + '</span></small></span>';
    }).join('');
    var lead = paying === 0 ? '' : '<strong>' + num(paying) + '</strong> paying ' + (paying === 1 ? 'referral' : 'referrals');
    var foot = next ? '<strong>' + num(next.from - paying) + ' more</strong> ' + (next.from - paying === 1 ? 'referral' : 'referrals') + ' to reach ' + next.rate + '%' : 'Top rate';
    card.classList.toggle('is-zero', paying === 0);
    card.innerHTML = '<h2 class="card-title">Commission rate</h2>' +
      '<div class="tier-rate"><b>' + cur.rate + '%</b><span>' + lead + '</span></div>' +
      '<div class="tier-bar" role="img" aria-label="Rate tiers: 10%, 15%, 20%, 25%. You are at ' + cur.rate + '%.">' + segs + '</div>' +
      '<p class="tier-next">' + foot + '</p>';
  }

  /* ── Claim card ── */
  var claimCard = $('.claim-card'), claimBtn = $('[data-claim]'), claimLabel = $('[data-claim-label]'), claimNote = $('[data-claim-note]'), claimAmt = $('[data-claim-amt]'), cur, claimT;
  function renderPipe(m) {
    var proc = m.processing || 0;
    // Segments in money order: observation, available, on its way (claimed, not yet paid), paid
    var seg = { obs: m.obs, avail: m.avail, proc: proc, paid: m.paid }, total = m.obs + m.avail + proc + m.paid;
    Object.keys(seg).forEach(function (k) {
      var el = $('[data-pipe="' + k + '"]');
      var w = total ? seg[k] / total : 0;
      el.style.setProperty('--w', w ? Math.max(w, 0.03).toFixed(4) : 0);
      el.style.display = seg[k] ? '' : 'none';
    });
    $('.pipe').classList.toggle('is-empty', total === 0);
    // Legend: one item per bar segment, name and amount only. "On its way" appears only while a claim is being paid.
    $('[data-lg-proc]').hidden = !proc;
    [['obs', usd(m.obs)], ['avail', usd(m.avail)], ['proc', usd(proc)], ['paid', usd(m.paid)], ['next', m.obs ? usd(m.next) + ' clears ' + m.nextDate : '']].forEach(function (kv) {
      var el = $('[data-v="' + kv[0] + '"]'); el.textContent = kv[1]; el.title = kv[1];
    });
  }
  /* ── Payout networks. 网络清单待后端确认: the list and the address checks below are placeholders until the backend confirms which USDT networks it pays on. ── */
  var EVM = /^0x[0-9a-fA-F]{40}$/, B58 = '[1-9A-HJ-NP-Za-km-z]';
  var NETS = {
    tron: { name: 'TRON', std: 'TRC-20', re: new RegExp('^T' + B58 + '{33}$'), ph: 'Starts with T' },
    eth: { name: 'Ethereum', std: 'ERC-20', re: EVM, ph: 'Starts with 0x' },
    bsc: { name: 'BNB Chain', std: 'BEP-20', re: EVM, ph: 'Starts with 0x' },
    sol: { name: 'Solana', std: 'SPL', re: new RegExp('^' + B58 + '{32,44}$'), ph: 'Solana address' },
    polygon: { name: 'Polygon', std: 'PoS', re: EVM, ph: 'Starts with 0x' }
    // Arbitrum comes back once its logo and the backend list are settled
  };
  // Review wallet: TRON format, but its Base58Check checksum fails, so it cannot be a real address
  var REVIEW_WALLET = { net: 'tron', addr: 'TMASi45ub7Qe4ZE36UT5G6cU4ud8Fhhe4d' };
  // Chain logos: official colour files in assets/console/chains. Networks without a file yet show a neutral placeholder, never a letter badge.
  var CHAIN_LOGO = { tron: '../assets/console/chains/tron.svg', eth: '../assets/console/chains/ethereum.svg', bsc: '../assets/console/chains/bnb-chain-round.svg', sol: '../assets/console/chains/solana.svg', polygon: '../assets/console/chains/polygon.svg' };
  function chainLogo(net) {
    return CHAIN_LOGO[net] ? '<img class="chain-logo" src="' + CHAIN_LOGO[net] + '" alt="" aria-hidden="true"/>' : '<span class="chain-logo is-pending" aria-hidden="true"></span>';
  }
  function maskAddr(a) { return a.slice(0, 4) + '•••' + a.slice(-4); }
  function walletText(w) { return NETS[w.net].name + ' · ' + maskAddr(w.addr); }

  /* ── Payout state: what the claim card and the Payouts table show.
     none: no wallet yet and nothing claimed before (earlier earnings are still available, so totals match the chart).
     saved: wallet on file, past payouts paid. proc: a claim submitted, on its way. paid: that claim has been paid.
     A claim made on the page is layered on top (claimed). ── */
  var PAYMODES = ['none', 'saved', 'proc', 'paid'];
  var payMode = new URLSearchParams(location.search).get('pay'); if (PAYMODES.indexOf(payMode) < 0) payMode = 'saved';
  var wallet = payMode === 'none' ? null : REVIEW_WALLET, claimed = null, walletByUser = false;
  var TODAY = 'Dec 11, 2026', TODAY_SHORT = 'Dec 11';

  function moneyView(d) {
    var m = { obs: d.money.obs, next: d.money.next, nextDate: d.money.nextDate, avail: d.money.avail, paid: d.money.paid, processing: 0 };
    var rows = d.payouts.map(function (p) { return { req: p.req, paidOn: p.paidOn, a: p.a, st: 'paid', w: REVIEW_WALLET }; });
    var x = m.avail;
    if (payMode === 'none') { m.avail += m.paid; m.paid = 0; rows = []; }
    else if (payMode === 'proc' && x >= CLAIM_MIN) { m.avail = 0; m.processing = x; m.procDate = TODAY_SHORT; rows.unshift({ req: TODAY, a: x, st: 'proc', w: REVIEW_WALLET }); }
    else if (payMode === 'paid' && x >= CLAIM_MIN) { m.avail = 0; m.paid += x; m.lastPaid = { a: x, date: TODAY_SHORT }; rows.unshift({ req: 'Dec 4, 2026', paidOn: TODAY, a: x, st: 'paid', w: REVIEW_WALLET }); }
    if (claimed) { m.avail = 0; m.processing += claimed.a; m.procDate = TODAY_SHORT; rows.unshift({ req: TODAY, a: claimed.a, st: 'proc', w: claimed.w }); }
    return { m: m, rows: rows };
  }
  function renderMoney() {
    var v = moneyView(cur);
    renderClaim(v.m); renderPayouts(v.rows); renderWallet(v.m);
    return v;
  }
  function renderWallet(m) {
    var val = $('[data-wallet-val]'), btn = $('[data-wallet-open]');
    val.innerHTML = wallet ? chainLogo(wallet.net) + '<span>' + esc(walletText(wallet)) + '</span>' : 'Not added yet';
    val.classList.toggle('is-none', !wallet);
    btn.textContent = wallet ? 'Change' : 'Add';
    btn.setAttribute('aria-label', wallet ? 'Change payout wallet' : 'Add payout wallet');
  }

  function renderClaim(m) {
    clearTimeout(claimT);
    claimBtn.classList.remove('is-busy'); claimBtn.removeAttribute('aria-busy');
    var proc = m.processing || 0;
    claimAmt.textContent = usd(m.avail);
    claimLabel.textContent = 'Claim';
    // One claim at a time: while a claim is on its way the button stays off and says why
    var ok = m.avail >= CLAIM_MIN && !proc;
    claimBtn.disabled = !ok;
    claimCard.classList.toggle('is-claimed', !!proc);
    claimCard.classList.toggle('is-low', !ok && !proc);
    claimCard.classList.toggle('is-zero', m.obs + m.avail + m.paid + proc === 0);
    if (proc) claimNote.innerHTML = '<strong>' + usd(proc) + '</strong> on its way since ' + m.procDate + '. Claim again once it’s paid.';
    else if (ok) claimNote.innerHTML = '';
    else if (m.avail <= 0 && m.lastPaid) claimNote.innerHTML = 'Last claim, <strong>' + usd(m.lastPaid.a) + '</strong>, paid ' + m.lastPaid.date + '.';
    else if (m.avail <= 0) claimNote.innerHTML = 'Claim from $10.';
    else claimNote.innerHTML = '<strong>' + usd(CLAIM_MIN - m.avail) + ' more</strong> to reach the $10 minimum.';
    claimNote.hidden = !claimNote.innerHTML;
    renderPipe(m);
  }

  /* ── Payout tooltip: hover, keyboard focus, or a tap on touch screens; Esc closes ── */
  $$('.tip').forEach(function (tip) {
    var tipBtn = $('[data-tip-btn]', tip);
    tipBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !tip.classList.contains('is-open');
      tip.classList.toggle('is-open', open); tip.classList.remove('is-closed');
      tipBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) { if (!tip.contains(e.target)) { tip.classList.remove('is-open'); tipBtn.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && (tip.contains(document.activeElement) || tip.classList.contains('is-open'))) {
        tip.classList.remove('is-open'); tip.classList.add('is-closed'); tipBtn.setAttribute('aria-expanded', 'false');
      }
    });
    tip.addEventListener('mouseleave', function () { tip.classList.remove('is-closed'); });
    tipBtn.addEventListener('blur', function () { tip.classList.remove('is-closed'); });
  });

  /* ── Referral counts (three cards) ── */
  function renderFunnel(f) {
    $('[data-st="signups"]').textContent = num(f.signups);
    $('[data-st="active"]').textContent = num(f.active);
    $('[data-st="paying"]').textContent = num(f.paying);
  }

  /* ── Commission chart (dashboard pattern; ink bars, current month teal) ── */
  function niceMax(v) {
    if (v <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }
  function renderChart(values) {
    var bars = $('[data-chart-bars]'), tipEl = $('[data-chart-tip]'), wrap = $('[data-chart]');
    var max = niceMax(Math.max.apply(null, values)), total = values.reduce(function (a, b) { return a + b; }, 0);
    $('[data-chart-total]').textContent = usd(total);
    $('[data-chart-empty]').hidden = true;   // the $0.00 total and the flat bars already say it
    bars.innerHTML = values.map(function (v, i) {
      return '<button type="button" role="listitem" class="aff-bar' + (v === 0 ? ' is-zero' : '') + '" data-i="' + i + '" style="--h:' + Math.round(v / max * 100) + '"' +
        ' aria-label="' + MONTHS[i][1] + ': ' + usd(v) + '"><b></b><span>' + MONTHS[i][0] + '</span></button>';
    }).join('');
    function show(btn) {
      var i = Number(btn.getAttribute('data-i'));
      bars.classList.add('is-hovering');
      $$('.aff-bar', bars).forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      $('[data-tip-v]').textContent = usd(values[i]);
      $('[data-tip-m]').textContent = MONTHS[i][1];
      var bar = $('b', btn).getBoundingClientRect(), w = wrap.getBoundingClientRect();
      var x = bar.left - w.left + bar.width / 2;
      tipEl.hidden = false;
      var half = tipEl.offsetWidth / 2;
      tipEl.style.left = Math.min(Math.max(x, half), w.width - half) + 'px';
      tipEl.style.top = (bar.top - w.top) + 'px';
    }
    function hide() { bars.classList.remove('is-hovering'); tipEl.hidden = true; }
    $$('.aff-bar', bars).forEach(function (b) {
      b.addEventListener('pointerenter', function () { show(b); });
      b.addEventListener('focus', function () { show(b); });
      b.addEventListener('blur', hide);
    });
    bars.onpointerleave = hide;
  }

  /* ── Tables ── */
  function status(c) {
    if (c.st === 'obs') return '<span class="stat">In observation <small>until ' + c.until + '</small></span>';
    if (c.st === 'av') return '<span class="stat is-av">Available</span>';
    if (c.st === 'ref') return '<span class="stat is-ref">Refunded</span>';
    if (c.st === 'proc') return '<span class="stat is-av">Processing</span>';
    return '<span class="stat is-paid">Paid</span>';
  }
  function windowCell(c) {
    var ticks = '';
    for (var i = 0; i < 6; i++) ticks += '<i' + (i < c.months ? ' class="on"' : '') + '></i>';
    var ended = c.months >= 6, left = 6 - c.months;
    var label = ended ? 'Ended ' + c.end : left + ' mo left';
    return '<span class="win c-win' + (ended ? ' is-ended' : '') + '" title="' + (ended ? 'Ended ' : 'Ends ') + c.end + '" aria-label="' + (ended ? 'Window ended ' + c.end : c.months + ' of 6 months used, ends ' + c.end) + '">' +
      '<span class="win-ticks" aria-hidden="true">' + ticks + '</span><small aria-hidden="true">' + label + '</small></span>';
  }
  function renderCustomers(d) {
    $('[data-ref-body]').innerHTML = d.customers.map(function (c) {
      return '<div class="calls-row ref-row' + (c.months >= 6 ? ' is-ended' : '') + '" role="row">' +
        '<span class="cell-user c-user" title="' + esc(c.u) + '">' + esc(c.u) + '</span>' +
        '<span class="cell-date c-first" title="First paid ' + c.first + '">' + c.first + '</span>' +
        windowCell(c) +
        '<span class="num cell-mono c-rev" title="Revenue ' + usd(c.rev) + '">' + usd(c.rev) + '</span>' +
        '<span class="num cell-mono strong c-com" title="Commission ' + usd(c.com) + '">' + usd(c.com) + '</span>' +
        '<span class="c-st">' + status(c) + '</span></div>';
    }).join('');
    var none = d.customers.length === 0;
    $('[data-ref-table]').hidden = none;
    $('[data-ref-empty]').hidden = !none;
    $('[data-ref-meta]').textContent = none ? '' : num(d.customersTotal) + ' paying';
  }
  // Payouts: one row per claim. Status words match the claim card: On its way (submitted, not paid yet) and Paid (with the date)
  function renderPayouts(list) {
    $('[data-pay-body]').innerHTML = list.map(function (p) {
      return '<div class="calls-row pay-row" role="row">' +
        '<span class="cell-date c-d">' + p.req + '</span>' +
        '<span class="num cell-mono strong c-a">' + usd(p.a) + '</span>' +
        '<span class="c-to">' + chainLogo(p.w.net) + '<b>' + NETS[p.w.net].name + '</b><span class="cell-mono">' + esc(maskAddr(p.w.addr)) + '</span></span>' +
        '<span class="c-st">' + (p.st === 'proc' ? '<span class="stat is-proc">On its way</span>' : '<span class="stat is-paid">Paid <small>' + p.paidOn + '</small></span>') + '</span></div>';
    }).join('');
    $('[data-pay-empty]').hidden = list.length > 0;
    $('[data-pay-table]').hidden = list.length === 0;
  }

  /* ── State ── */
  var params = new URLSearchParams(location.search);
  var STATES = ['apply', 'review', 'empty', 'active'];
  var state = params.get('state'); if (STATES.indexOf(state) < 0) state = 'apply';
  var variant = params.get('data'); if (variant !== 'low' && variant !== 'edge') variant = '';
  var panelOn = params.get('panel') === '1';
  var scroller = $('.content-scroll'), ideas = $('[data-ideas]');
  ideas.addEventListener('toggle', function () { $('summary', ideas).setAttribute('aria-expanded', ideas.open ? 'true' : 'false'); });
  var applied = null;   // set by the application dialog after a successful submit

  /* ── Referral handle. The link is agentkey.app/@handle; the handle is claimed once and then locked.
     One control in two states. Choosing: prefilled with the account's username; the format rule is always shown;
     after a 400 ms pause a valid handle is checked for availability (demo: TAKEN below); Claim only when available.
     Locked: the same field, read-only, with Copy link. ── */
  var handleParam = params.get('handle'); if (handleParam !== 'unset' && handleParam !== 'set') handleParam = '';
  var claimedHandle = '';   // set by a claim on this page
  var HANDLE_RE = /^[a-z0-9-]{3,24}$/;
  var TAKEN = ['agentkey', 'admin', 'affiliate'];   // review only: handles that come back as taken
  var hcForm = $('[data-hc]'), hcInput = $('#hc-input'), hcLabel = $('[data-hc-label]'), hcBtn = $('[data-hc-btn]');
  var hcStatus = $('[data-hc-status]'), hcAvail = '', hcTimer = null, hcSeq = 0;
  function handleUnclaimed() {
    if (claimedHandle) return false;
    if (handleParam) return handleParam === 'unset';
    return state === 'empty';
  }
  function currentHandle(d) { return claimedHandle || d.handle; }
  function renderHandle(d) {
    var open = handleUnclaimed(), h = currentHandle(d), link = 'agentkey.app/@' + h;
    hcForm.classList.toggle('is-locked', !open);
    $('[data-lk-lead]', hcForm).textContent = open ? 'Choose your handle — once confirmed, it can’t be changed.' : 'Your referral link';
    $('[data-hc-edit]', hcForm).hidden = !open;
    $('[data-hc-meta]', hcForm).hidden = !open;
    hcBtn.hidden = !open;
    $('[data-link]', hcForm).hidden = open;
    $('[data-copy]', hcForm).hidden = open;
    $('[data-link-h]', hcForm).textContent = h;
    $('[data-link]', hcForm).title = link;
    if (open) {
      if (!hcInput.value) hcInput.value = d.handle;
      hcValidate(true);
    }
    $$('[data-link-short]').forEach(function (el) { el.textContent = 'agentkey.app/@' + (open ? (hcInput.value || 'handle') : h); });
    $$('[data-handle-text]').forEach(function (el) { el.textContent = h; });
  }
  function hcSetStatus(kind, v) {
    hcAvail = kind === 'ok' ? v : '';
    hcStatus.className = 'hc-status' + (kind === 'ok' ? ' is-ok' : kind === 'taken' ? ' is-taken' : '');
    hcStatus.innerHTML = kind === 'checking' ? 'Checking…'
      : kind === 'ok' ? '<svg class="i" aria-hidden="true"><use href="#i-check"/></svg>@' + v + ' is available'
      : kind === 'taken' ? '<svg class="i" aria-hidden="true"><use href="#i-alert"/></svg>@' + v + ' is taken'
      : '';
    hcForm.classList.toggle('is-taken', kind === 'taken');
    hcInput.setAttribute('aria-invalid', kind === 'taken' || hcForm.classList.contains('is-bad') ? 'true' : 'false');
    hcLabelUpdate();
  }
  // Format first; only a valid handle is checked. now = check without waiting for the pause.
  function hcValidate(now) {
    var v = hcInput.value, ok = HANDLE_RE.test(v), seq = ++hcSeq;
    clearTimeout(hcTimer);
    hcForm.classList.toggle('is-bad', !!v && !ok || (!v && !now));
    if (!ok) { hcSetStatus('', v); return; }
    hcSetStatus('', v);
    hcTimer = setTimeout(function () {
      hcSetStatus('checking', v);
      setTimeout(function () {
        if (seq !== hcSeq) return;   // the input changed meanwhile
        hcSetStatus(TAKEN.indexOf(v) >= 0 ? 'taken' : 'ok', v);
      }, 450);
    }, now ? 0 : 400);
  }
  function hcLabelUpdate() {
    var v = hcInput.value, ready = !!hcAvail && hcAvail === v;
    hcBtn.disabled = !ready;
    hcLabel.textContent = ready ? 'Claim @' + v + ' & copy link' : 'Claim & copy link';
    if (hcLabel.scrollWidth > hcLabel.clientWidth + 1) hcLabel.textContent = 'Claim & copy link';
  }
  window.addEventListener('resize', function () { if (!hcBtn.hidden) hcLabelUpdate(); });
  hcInput.addEventListener('input', function () {
    var v = hcInput.value.toLowerCase();   // links are lowercase
    if (v !== hcInput.value) { var p = hcInput.selectionStart; hcInput.value = v; hcInput.setSelectionRange(p, p); }
    hcValidate(false);
    $$('[data-link-short]').forEach(function (el) { el.textContent = 'agentkey.app/@' + (v || 'handle'); });
  });
  hcForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (hcBtn.hidden || hcBtn.disabled || hcAvail !== hcInput.value) { hcInput.focus(); return; }
    claimedHandle = hcInput.value;
    var link = 'agentkey.app/@' + claimedHandle;
    renderHandle(cur || DATA.empty);
    var done = function (ok) { toast(ok ? 'Link claimed and copied.' : 'Link claimed.'); };
    try { navigator.clipboard.writeText('https://' + link).then(function () { done(true); }, function () { done(false); }); } catch (err) { done(false); }
    $('[data-copy]').focus();
  });

  function setState(next, opts) {
    state = next;
    var approved = state === 'empty' || state === 'active';
    var d = DATA[state === 'empty' ? 'empty' : (variant || 'typical')];
    document.body.setAttribute('data-state', state);
    $$('[data-panel]').forEach(function (p) {
      var on = p.getAttribute('data-panel') === (approved ? 'approved' : state);
      p.hidden = !on;
      if (on && !(opts && opts.instant)) { p.classList.remove('is-entering'); void p.offsetWidth; p.classList.add('is-entering'); }
    });
    renderHandle(d);
    $$('[data-email]').forEach(function (el) { el.textContent = d.email; });
    if (state === 'review' && applied) { $$('[data-email]').forEach(function (el) { el.textContent = applied.email; }); $('[data-submitted]').textContent = applied.date; }
    else $('[data-submitted]').textContent = 'Dec 8, 2026';
    if (approved) {
      cur = d;
      var none = d.customers.length === 0;
      ideas.open = false;                      // always starts folded; opening is not remembered
      renderTier($('[data-tier-card]'), d.funnel.paying);
      // A newly approved affiliate has no payout wallet yet, unless one was saved on this page
      if (!walletByUser) wallet = (state === 'empty' || payMode === 'none') ? null : REVIEW_WALLET;
      renderFunnel(d.funnel); renderChart(d.monthly); renderCustomers(d); renderMoney();
    }
    $$('[data-state-btn]').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-state-btn') === state ? 'true' : 'false'); });
    $$('[data-data-btn]').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-data-btn') === variant ? 'true' : 'false'); });
    $$('[data-pay-btn]').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-pay-btn') === payMode ? 'true' : 'false'); });
    $$('[data-handle-btn]').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-handle-btn') === (handleUnclaimed() ? 'unset' : 'set') ? 'true' : 'false'); });
    var q = '?state=' + state + (variant ? '&data=' + variant : '') + (payMode !== 'saved' ? '&pay=' + payMode : '') + (handleParam ? '&handle=' + handleParam : '') + (panelOn ? '&panel=1' : '') + (failOnce || clFailOnce ? '&submit=fail' : '');
    try { history.replaceState(null, '', location.pathname + q); } catch (e) { /* some file:// setups refuse; the state still switches */ }
    if (!(opts && opts.keepScroll)) scroller.scrollTop = 0;
  }

  var bar = $('[data-state-bar]');
  if (panelOn) {
    bar.hidden = false;
    document.body.classList.add('has-state-bar');
    $$('[data-state-btn]', bar).forEach(function (b) { b.addEventListener('click', function () { setState(b.getAttribute('data-state-btn')); }); });
    $$('[data-data-btn]', bar).forEach(function (b) { b.addEventListener('click', function () { variant = b.getAttribute('data-data-btn'); claimed = null; setState(state, { keepScroll: true }); }); });
    $$('[data-handle-btn]', bar).forEach(function (b) { b.addEventListener('click', function () { handleParam = b.getAttribute('data-handle-btn'); claimedHandle = ''; setState(state, { keepScroll: true }); }); });
    $$('[data-pay-btn]', bar).forEach(function (b) { b.addEventListener('click', function () {
      payMode = b.getAttribute('data-pay-btn'); walletByUser = false; claimed = null; clResetForm();
      setState(state, { keepScroll: true });
    }); });
  } else if (bar) {
    bar.parentNode.removeChild(bar);
  }

  /* ── Application dialog ──
     Same fields, rules and messages as assets/js/apply.js (the public apply page). Keep the two in step.
     Signed in, so the email is prefilled from the account and can be changed.
     Closing keeps what was typed (a draft), so no "discard?" prompt is needed.
     Review only: &submit=fail makes the first submit fail, to show the error state. Offline also fails. */
  var RULES = {
    name: function (v) { return v.trim().length >= 2 ? '' : 'Tell us your name.'; },
    email: function (v) {
      v = v.trim();
      if (!v) return 'Enter the email we should reply to.';
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter a valid email, like you@company.com.';
    },
    channel: function (v) {
      v = v.trim();
      if (!v) return 'Add the link where you share your work.';
      return /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v) ? '' : 'Enter a full link, like https://youtube.com/@you.';
    },
    plan: function (v) {
      v = v.trim();
      if (!v) return 'Tell us how you plan to share AgentKey.';
      return v.length >= 30 ? '' : 'A little more detail, please: at least 30 characters.';
    }
  };
  // In the real console this is the signed-in account's full email (真实环境预填账号的完整邮箱). Displays elsewhere stay masked.
  var ACCOUNT_EMAIL = 'agentlab.dev@example.com';
  var apLayer = $('[data-apply-layer]'), apModal = $('.ap-modal', apLayer), apForm = $('[data-apply-form]', apLayer);
  var apSubmit = $('[data-apply-submit]', apLayer), apLabel = $('[data-apply-label]', apLayer), apFail = $('[data-apply-fail]', apLayer);
  var apCount = $('[data-count-plan]', apLayer), apInputs = $$('input, textarea', apForm), apOpener = null, apBusy = false;
  var failOnce = params.get('submit') === 'fail';

  function apCheck(input) {
    var msg = RULES[input.name](input.value), field = input.closest('.af-field');
    field.classList.toggle('has-error', !!msg);
    $('.af-err', field).textContent = msg;
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  function apUpdateCount() { var t = apForm.elements.plan; apCount.textContent = t.value.length + ' / ' + t.maxLength; }
  apInputs.forEach(function (input) {
    input.addEventListener('blur', function () { if (input.value.trim() && !apLayer.hidden) apCheck(input); });
    input.addEventListener('input', function () {
      if (input.closest('.has-error')) apCheck(input);
      if (input.name === 'plan') apUpdateCount();
      apFail.hidden = true;
    });
  });
  apForm.elements.email.value = ACCOUNT_EMAIL;

  function fitViewport() {
    var vv = window.visualViewport;
    apLayer.style.setProperty('--vvh', (vv ? vv.height : window.innerHeight) + 'px');
    apLayer.style.top = (vv ? vv.offsetTop : 0) + 'px';
  }
  function openApply(opener) {
    apOpener = opener || document.activeElement;
    apFail.hidden = true;
    apLayer.hidden = false;
    document.documentElement.classList.add('has-modal');
    fitViewport();
    requestAnimationFrame(function () { apLayer.classList.add('is-open'); });
    var first = apInputs.filter(function (i) { return !i.value.trim(); })[0] || apInputs[0];
    first.focus();
  }
  function closeApply(toReview) {
    if (apLayer.hidden || apBusy) return;
    apLayer.classList.remove('is-open');
    document.documentElement.classList.remove('has-modal');
    apLayer.hidden = true;
    if (!toReview && apOpener && document.contains(apOpener) && apOpener.offsetParent) apOpener.focus();
  }
  $('[data-apply-open]').addEventListener('click', function (e) { openApply(e.currentTarget); });
  $('[data-apply-close]', apLayer).addEventListener('click', function () { closeApply(); });
  apLayer.addEventListener('mousedown', function (e) { if (e.target === apLayer) closeApply(); });
  apLayer.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeApply(); return; }
    if (e.key !== 'Tab') return;
    var f = $$('button:not([disabled]), input, textarea', apModal).filter(function (el) { return el.offsetParent !== null; });
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function () { if (!apLayer.hidden) fitViewport(); });
    window.visualViewport.addEventListener('scroll', function () { if (!apLayer.hidden) fitViewport(); });
  }
  // Keep the focused field in view when the on-screen keyboard opens
  apForm.addEventListener('focusin', function (e) { if (window.innerWidth <= 700) setTimeout(function () { e.target.scrollIntoView({ block: 'nearest' }); }, 250); });

  function maskEmail(v) {
    var at = v.indexOf('@');
    return at < 1 || v.indexOf('•') >= 0 ? v : v.charAt(0) + '•••' + v.slice(at);
  }
  apForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (apBusy) return;
    apFail.hidden = true;
    var firstBad = null;
    apInputs.forEach(function (i) { if (!apCheck(i) && !firstBad) firstBad = i; });
    if (firstBad) { firstBad.focus(); return; }
    apBusy = true;
    apSubmit.classList.add('is-busy'); apSubmit.setAttribute('aria-disabled', 'true');
    apForm.setAttribute('aria-busy', 'true');
    apInputs.forEach(function (i) { i.readOnly = true; });
    apLabel.textContent = 'Submitting…';
    setTimeout(function () {
      apBusy = false;
      apSubmit.classList.remove('is-busy'); apSubmit.removeAttribute('aria-disabled');
      apForm.removeAttribute('aria-busy');
      apInputs.forEach(function (i) { i.readOnly = false; });
      apLabel.textContent = 'Submit application';
      if (failOnce || navigator.onLine === false) {
        failOnce = false;
        apFail.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-alert"/></svg><span>Couldn’t send your application. Nothing was lost, try again.</span>';
        apFail.hidden = false;
        apSubmit.focus();
        return;
      }
      applied = { email: maskEmail(apForm.elements.email.value.trim()), date: 'Dec 11, 2026' };
      apForm.reset();
      apForm.elements.email.value = ACCOUNT_EMAIL;
      apInputs.forEach(function (i) { i.removeAttribute('aria-invalid'); i.closest('.af-field').classList.remove('has-error'); });
      apUpdateCount();
      closeApply(true);
      clFailOnce = false;   // the review param has done its job; the URL drops &submit=fail
      setState('review');
      $('#h-review').focus({ preventScroll: true });
      toast('Application sent. We’ll email you a decision.');
    }, 1200);
  });

  /* ── Claim dialog ──
     First claim (no wallet yet): amount, network (dropdown built from NETS, so chains are added or removed in one place),
     the address typed twice, a short warning, then Save and claim.
     Wallet on file: amount and the saved wallet (masked, can be shown in full); Change switches to the form, prefilled.
     The Payout wallet row opens the same form without claiming. A new wallet applies from the next claim.
     Review only: &submit=fail makes the first submit fail. Offline also fails. */
  var clLayer = $('[data-cl-layer]'), clModal = $('.cl-modal', clLayer), clForm = $('[data-cl-form]', clLayer);
  var clSaved = $('[data-cl-saved]', clLayer), clEdit = $('[data-cl-edit]', clLayer), clEditHead = $('[data-cl-edit-head]', clLayer);
  var clSubmit = $('[data-cl-submit]', clLayer), clLabel = $('[data-cl-label]', clLayer), clFail = $('[data-cl-fail]', clLayer);
  var clLegal = $('[data-cl-legal]', clLayer), clReveal = $('[data-cl-reveal]', clLayer), clAddr = clForm.elements.addr, clAddr2 = clForm.elements.addr2;
  var clNets = $('.cl-nets', clForm), clNetVal = '';
  var dd = $('[data-dd]', clForm), ddBtn = $('[data-dd-btn]', dd), ddList = $('[data-dd-list]', dd), ddVal = $('[data-dd-val]', dd), ddActive = -1;
  var NET_KEYS = Object.keys(NETS);
  ddList.innerHTML = NET_KEYS.map(function (k) {
    return '<li role="option" id="dd-' + k + '" data-value="' + k + '" aria-selected="false">' + chainLogo(k) + '<b>' + NETS[k].name + '</b><small>' + NETS[k].std + '</small></li>';
  }).join('');
  var ddOpts = $$('[role="option"]', ddList);
  function ddRender() {
    ddVal.innerHTML = clNetVal ? chainLogo(clNetVal) + '<b>' + NETS[clNetVal].name + '</b><small>' + NETS[clNetVal].std + '</small>' : '<span class="dd-ph">Choose a network</span>';
    ddOpts.forEach(function (o) { o.setAttribute('aria-selected', o.getAttribute('data-value') === clNetVal ? 'true' : 'false'); });
  }
  function ddSetActive(i) {
    ddActive = i;
    ddOpts.forEach(function (o, k) { o.classList.toggle('is-active', k === i); });
    if (i >= 0) { ddList.setAttribute('aria-activedescendant', ddOpts[i].id); ddOpts[i].scrollIntoView({ block: 'nearest' }); }
  }
  function ddOpen() {
    ddList.hidden = false; ddBtn.setAttribute('aria-expanded', 'true');
    var i = NET_KEYS.indexOf(clNetVal); ddSetActive(i < 0 ? 0 : i);
    ddList.focus();
  }
  function ddClose(focusBtn) {
    if (ddList.hidden) return;
    ddList.hidden = true; ddBtn.setAttribute('aria-expanded', 'false');
    if (focusBtn) ddBtn.focus();
  }
  function ddPick(i) { setNet(NET_KEYS[i]); ddClose(true); }
  ddBtn.addEventListener('click', function () { if (ddList.hidden) ddOpen(); else ddClose(true); });
  ddBtn.addEventListener('keydown', function (e) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].indexOf(e.key) >= 0) { e.preventDefault(); ddOpen(); }
  });
  ddList.addEventListener('keydown', function (e) {
    var n = ddOpts.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); ddSetActive((ddActive + 1) % n); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); ddSetActive((ddActive - 1 + n) % n); }
    else if (e.key === 'Home') { e.preventDefault(); ddSetActive(0); }
    else if (e.key === 'End') { e.preventDefault(); ddSetActive(n - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ddPick(ddActive); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ddClose(true); }
    else if (e.key === 'Tab') { ddClose(false); }
  });
  ddOpts.forEach(function (o, i) {
    o.addEventListener('mousemove', function () { if (ddActive !== i) ddSetActive(i); });
    o.addEventListener('click', function () { ddPick(i); });
  });
  document.addEventListener('mousedown', function (e) { if (!dd.contains(e.target)) ddClose(false); });
  var clFailOnce = params.get('submit') === 'fail';
  var clMode = 'claim', clView = 'edit', clOpener = null, clBusy = false, clAmount = 0;

  function clNet() { return clNetVal; }
  function setNet(v) {
    clNetVal = v || ''; ddRender(); clPlaceholder(); clFail.hidden = true;
    if (clNets.classList.contains('has-error')) clCheckNet();
    if (clAddr.value.trim()) clCheckAddr();   // a new network re-checks the address
  }
  function clSetErr(field, msg, input) {
    field.classList.toggle('has-error', !!msg);
    $('.af-err', field).textContent = msg;
    (input || ddBtn).setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  function clCheckNet() { return clSetErr(clNets, clNet() ? '' : 'Choose the network your wallet is on.'); }
  function clCheckAddr() {
    var v = clAddr.value.trim(), n = clNet(), msg = '';
    if (!v) msg = 'Paste your USDT wallet address.';
    else if (n && !NETS[n].re.test(v)) msg = 'This address doesn’t match ' + NETS[n].name + ' (' + NETS[n].std + '). Check the network and the address.';
    return clSetErr(clAddr.closest('.af-field'), msg, clAddr);
  }
  function clCheckAddr2() {
    var v = clAddr2.value.trim(), msg = '';
    if (!v) msg = 'Enter the address again.';
    else if (v !== clAddr.value.trim()) msg = 'The two addresses don’t match.';
    return clSetErr(clAddr2.closest('.af-field'), msg, clAddr2);
  }
  function clClearErrs() { clSetErr(clNets, ''); clSetErr(clAddr.closest('.af-field'), '', clAddr); clSetErr(clAddr2.closest('.af-field'), '', clAddr2); }
  function clPlaceholder() { var n = clNet(); clAddr.placeholder = n ? NETS[n].ph : 'Choose a network first'; }
  // A saved wallet prefills only the network; a new address is typed twice (the old one stays visible as Pay to / Payout wallet)
  function clFill(w) { clNetVal = w ? w.net : ''; ddRender(); clAddr.value = ''; clAddr2.value = ''; clPlaceholder(); clClearErrs(); }
  function clResetForm() { clFill(null); }
  ddRender();
  clAddr.addEventListener('blur', function () { if (clAddr.value.trim() && !clLayer.hidden) clCheckAddr(); });
  clAddr.addEventListener('input', function () {
    clFail.hidden = true;
    if (clAddr.closest('.has-error')) clCheckAddr();
    if (clAddr2.closest('.has-error')) clCheckAddr2();
  });
  clAddr2.addEventListener('blur', function () { if (clAddr2.value.trim() && !clLayer.hidden) clCheckAddr2(); });
  clAddr2.addEventListener('input', function () { clFail.hidden = true; if (clAddr2.closest('.has-error')) clCheckAddr2(); });

  function clLabelText() {
    if (clMode === 'wallet') return 'Save wallet';
    return (clView === 'edit' ? 'Save and claim ' : 'Claim ') + usd(clAmount);
  }
  function clShowView(v) {
    clView = v;
    clSaved.hidden = v !== 'saved';
    clEdit.hidden = v !== 'edit';
    clEditHead.hidden = !(clMode === 'claim' && wallet);   // "Keep saved wallet" only when there is one to go back to
    clLabel.textContent = clLabelText();
    clFail.hidden = true;
    if (v === 'saved') {
      $('[data-cl-saved-net]', clLayer).innerHTML = NETS[wallet.net].name + '<small>' + NETS[wallet.net].std + '</small>';
      $('[data-cl-saved-logo]', clLayer).innerHTML = chainLogo(wallet.net);
      clReveal.setAttribute('aria-pressed', 'false'); clReveal.textContent = 'Show'; clReveal.setAttribute('aria-label', 'Show full address');
      $('[data-cl-saved-addr]', clLayer).textContent = maskAddr(wallet.addr);
    }
  }
  function clFirstFocus() {
    if (clView === 'saved') return clSubmit;
    if (!clNet()) return ddBtn;
    return clAddr.value ? clAddr2 : clAddr;
  }
  function openClaim(mode, opener) {
    var v = moneyView(cur);
    clMode = mode; clOpener = opener || document.activeElement; clAmount = v.m.avail;
    var isClaim = mode === 'claim';
    $('[data-cl-title]', clLayer).textContent = isClaim ? 'Claim commission' : 'Payout wallet';
    $('[data-cl-amt-row]', clLayer).hidden = !isClaim;
    $('[data-cl-amt]', clLayer).textContent = usd(clAmount);
    // Only while a claim is being paid: where that money still goes
    clLegal.textContent = !isClaim && v.m.processing ? usd(v.m.processing) + ' on its way still goes to ' + walletText(claimed ? claimed.w : wallet) + '.' : '';
    clLegal.hidden = !clLegal.textContent;
    if (wallet) clFill(wallet);   // the form starts from the saved wallet; a first-time draft is kept
    clShowView(isClaim && wallet ? 'saved' : 'edit');
    clLayer.hidden = false;
    document.documentElement.classList.add('has-modal');
    fitClaimViewport();
    requestAnimationFrame(function () { clLayer.classList.add('is-open'); });
    clFirstFocus().focus();
  }
  function closeClaim(keepFocus) {
    if (clLayer.hidden || clBusy) return;
    ddClose(false);
    clLayer.classList.remove('is-open');
    document.documentElement.classList.remove('has-modal');
    clLayer.hidden = true;
    if (!keepFocus && clOpener && document.contains(clOpener) && clOpener.offsetParent && !clOpener.disabled) clOpener.focus();
  }
  function fitClaimViewport() {
    var vv = window.visualViewport;
    clLayer.style.setProperty('--vvh', (vv ? vv.height : window.innerHeight) + 'px');
    clLayer.style.top = (vv ? vv.offsetTop : 0) + 'px';
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function () { if (!clLayer.hidden) fitClaimViewport(); });
    window.visualViewport.addEventListener('scroll', function () { if (!clLayer.hidden) fitClaimViewport(); });
  }
  clForm.addEventListener('focusin', function (e) { if (window.innerWidth <= 700) setTimeout(function () { e.target.scrollIntoView({ block: 'nearest' }); }, 250); });

  claimBtn.addEventListener('click', function () { if (!claimBtn.disabled) openClaim('claim', claimBtn); });
  $('[data-wallet-open]').addEventListener('click', function (e) { openClaim('wallet', e.currentTarget); });
  $('[data-cl-change]', clLayer).addEventListener('click', function () { clFill(wallet); clShowView('edit'); clAddr.focus(); });
  $('[data-cl-cancel]', clLayer).addEventListener('click', function () { clFill(wallet); clShowView('saved'); $('[data-cl-change]', clLayer).focus(); });
  clReveal.addEventListener('click', function () {
    var on = clReveal.getAttribute('aria-pressed') !== 'true';
    clReveal.setAttribute('aria-pressed', on ? 'true' : 'false');
    clReveal.textContent = on ? 'Hide' : 'Show';
    clReveal.setAttribute('aria-label', on ? 'Hide full address' : 'Show full address');
    $('[data-cl-saved-addr]', clLayer).textContent = on ? wallet.addr : maskAddr(wallet.addr);
  });
  $('[data-cl-close]', clLayer).addEventListener('click', function () { closeClaim(); });
  clLayer.addEventListener('mousedown', function (e) { if (e.target === clLayer) closeClaim(); });
  clLayer.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeClaim(); return; }
    if (e.key !== 'Tab') return;
    var f = $$('button:not([disabled]), input', clModal).filter(function (el) { return el.offsetParent !== null; });
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  });

  clForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (clBusy) return;
    clFail.hidden = true;
    if (clView === 'edit') {
      var netOk = clCheckNet(), addrOk = clCheckAddr(), addr2Ok = clCheckAddr2();
      if (!netOk) { ddBtn.focus(); return; }
      if (!addrOk) { clAddr.focus(); return; }
      if (!addr2Ok) { clAddr2.focus(); return; }
    }
    clBusy = true;
    clSubmit.classList.add('is-busy'); clSubmit.setAttribute('aria-disabled', 'true');
    clForm.setAttribute('aria-busy', 'true');
    clAddr.readOnly = true; clAddr2.readOnly = true;
    clLabel.textContent = clMode === 'wallet' ? 'Saving…' : 'Submitting…';
    setTimeout(function () {
      clBusy = false;
      clSubmit.classList.remove('is-busy'); clSubmit.removeAttribute('aria-disabled');
      clForm.removeAttribute('aria-busy');
      clAddr.readOnly = false; clAddr2.readOnly = false;
      clLabel.textContent = clLabelText();
      if (clFailOnce || navigator.onLine === false) {
        clFailOnce = false;
        clFail.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-alert"/></svg><span>' +
          (clMode === 'wallet' ? 'Couldn’t save your wallet.' : 'Couldn’t submit your claim.') + ' Nothing was lost, try again.</span>';
        clFail.hidden = false;
        clSubmit.focus();
        return;
      }
      if (clView === 'edit') { wallet = { net: clNet(), addr: clAddr.value.trim() }; walletByUser = true; }
      if (clMode === 'claim') {
        claimed = { a: (claimed ? claimed.a : 0) + clAmount, w: wallet };
        closeClaim(true);
        renderMoney();
        claimNote.focus();
        toast('Claim sent. ' + usd(clAmount) + ' is on its way to ' + walletText(wallet) + '.');
      } else {
        closeClaim(true);
        renderMoney();
        $('[data-wallet-open]').focus();
        toast('Payout wallet saved.');
      }
    }, 1000);
  });

  /* ── Notice (the console toast) ── */
  var notice = $('[data-notice]'), noticeT;
  function toast(msg) {
    notice.textContent = msg;
    notice.classList.add('is-visible');
    clearTimeout(noticeT);
    noticeT = setTimeout(function () { notice.classList.remove('is-visible'); }, msg.length > 60 ? 4200 : 2400);
  }

  /* ── Copy link: success shows Copied; failure selects the link so it can be copied by hand ── */
  $$('[data-copy]').forEach(function (btn) {
    var label = $('[data-copy-label]', btn), linkEl = $('[data-link]'), t;
    function copied() {
      btn.classList.add('is-copied'); label.textContent = 'Copied';
      toast('Link copied.');
      clearTimeout(t);
      t = setTimeout(function () { btn.classList.remove('is-copied'); label.textContent = 'Copy link'; }, 1800);
    }
    function failed() {
      var range = document.createRange(); range.selectNodeContents(linkEl);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
      var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
      toast('Couldn’t copy automatically. The link is selected, press ' + (mac ? '⌘C' : 'Ctrl+C') + ' to copy it.');
    }
    btn.addEventListener('click', function () {
      var text = 'https://' + linkEl.textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) navigator.clipboard.writeText(text).then(copied, failed);
      else failed();
    });
  });

  setState(state, { instant: true });
})();
