/* AgentKey — application form. Front end only: validation, a simulated submit, then the success dialog. No request is sent. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  var form = $('[data-apply-form]');
  var submit = $('[data-submit]');
  var label = $('.af-submit-label', submit);
  var count = $('[data-count-plan]');
  var layer = $('[data-modal]');
  var modal = $('.modal', layer);
  var lastFocus = null;

  var rules = {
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

  function check(input) {
    var msg = rules[input.name](input.value);
    var field = input.closest('.af-field');
    field.classList.toggle('has-error', !!msg);
    $('.af-err', field).textContent = msg;
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }

  var inputs = $$('input, textarea', form);

  // Prefill from the join form on the program page (kept in sessionStorage, never in the URL)
  try {
    var pre = JSON.parse(sessionStorage.getItem('ak-affiliate-prefill') || 'null');
    if (pre) {
      if (pre.name) form.elements.name.value = pre.name;
      if (pre.email) form.elements.email.value = pre.email;
      if (pre.channel) form.elements.channel.value = pre.channel;
      sessionStorage.removeItem('ak-affiliate-prefill');
      // Land on the first field still empty (usually the plan)
      var empty = [].filter.call(form.querySelectorAll('input, textarea'), function (i) { return !i.value.trim(); })[0];
      if (empty) setTimeout(function () { empty.focus({ preventScroll: false }); }, 0);
    }
  } catch (e) {}

  function updateCount() {
    var t = form.elements.plan;
    count.textContent = t.value.length + ' / ' + t.maxLength;
  }
  updateCount();

  inputs.forEach(function (input) {
    input.addEventListener('blur', function () { if (input.value.trim()) check(input); });
    input.addEventListener('input', function () {
      if (input.closest('.has-error')) check(input);
      if (input.name === 'plan') updateCount();
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submit.classList.contains('is-loading')) return;
    var firstBad = null;
    inputs.forEach(function (i) { if (!check(i) && !firstBad) firstBad = i; });
    if (firstBad) { firstBad.focus(); return; }

    submit.classList.add('is-loading');
    submit.setAttribute('aria-disabled', 'true');
    form.setAttribute('aria-busy', 'true');
    inputs.forEach(function (i) { i.readOnly = true; });
    label.textContent = 'Submitting…';
    setTimeout(function () {
      submit.classList.remove('is-loading');
      submit.removeAttribute('aria-disabled');
      form.removeAttribute('aria-busy');
      label.textContent = 'Submit application';
      inputs.forEach(function (i) { i.readOnly = false; });
      var email = form.elements.email.value.trim();
      // Submitted: clear the form so it cannot be sent twice ("No need to submit another application")
      form.reset();
      inputs.forEach(function (i) { i.removeAttribute('aria-invalid'); });
      updateCount();
      openModal(email);
    }, 1200);
  });

  /* Dialog */
  function focusables() {
    return $$('a[href], button:not([disabled])', modal);
  }
  function openModal(email) {
    $('[data-modal-email]', layer).textContent = email || '';
    $('[data-modal-to]', layer).hidden = !email;
    lastFocus = document.activeElement;
    layer.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      layer.classList.add('is-open');
      modal.focus();
    });
  }
  function closeModal() {
    if (layer.hidden || !layer.classList.contains('is-open')) return;
    layer.classList.remove('is-open');
    document.documentElement.style.overflow = '';
    setTimeout(function () { layer.hidden = true; }, 250);
    if (lastFocus) lastFocus.focus();
  }
  $('[data-modal-close]', layer).addEventListener('click', closeModal);
  // Closes with ×, Esc or a click on the backdrop; Tab cycles inside the dialog.
  layer.addEventListener('click', function (e) { if (e.target === layer) closeModal(); });
  layer.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
    if (e.key !== 'Tab') return;
    var f = focusables(), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === modal)) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  });

  // Review shortcut: ?dialog=1 opens the success state directly
  if (/[?&]dialog=1\b/.test(location.search)) openModal('');
})();
