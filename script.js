/* ----- every tap is felt and seen -----
   A short vibration (Android; browsers on iPhone do not offer it) and a brief wash of the brand orange over whatever was
   tapped. On anything with a shape of its own (rounded corners) it is an inset fill on top of its background, so it works on
   any button, light or dark. Bare text, such as a line with a checkbox, has no shape to fill: there a gleam passes over the words. */
var tap = (function () {
  var last = 0;
  function buzz(pattern) { try { if (navigator.vibrate) navigator.vibrate(pattern || 18); } catch (e) {} }
  function glow(el, time) {
    if (!el || !el.animate) return;
    var fill = 'inset 0 0 0 400px rgba(239, 131, 65, ';
    el.animate([{ boxShadow: fill + '0.34)' }, { boxShadow: fill + '0.34)', offset: 0.3 }, { boxShadow: fill + '0)' }], { duration: time || 480, easing: 'ease-out' });
  }
  // the orange gleam over the words of an element, as wide as the words and not as the element
  function shimmer(el) {
    if (!el.animate) return;
    var box = el.getBoundingClientRect(), left = Infinity, right = -Infinity, node, range = document.createRange();
    var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
    while ((node = walk.nextNode())) {
      if (!node.nodeValue.trim()) continue;
      range.selectNodeContents(node);
      var r = range.getBoundingClientRect();
      if (r.width) { left = Math.min(left, r.left); right = Math.max(right, r.right); }
    }
    var w = right - left, ink = getComputedStyle(el).color, st = el.style;
    if (!(w > 0) || el.dataset.gleam) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.animate([{ color: '#d9691f' }, { color: ink }], 500); return; }
    el.dataset.gleam = '';
    st.backgroundImage = 'linear-gradient(100deg, ' + ink + ' 34%, #ef8341 50%, ' + ink + ' 66%)';
    st.backgroundSize = 3 * w + 'px 100%';
    st.backgroundRepeat = 'no-repeat';
    st.webkitBackgroundClip = st.backgroundClip = 'text';
    st.webkitTextFillColor = 'transparent';
    var from = left - box.left, run = el.animate([{ backgroundPosition: from - 1.95 * w + 'px 0' }, { backgroundPosition: from - 0.05 * w + 'px 0' }], { duration: 650, easing: 'ease-in-out' });
    run.onfinish = run.oncancel = function () {
      ['background-image', 'background-size', 'background-repeat', '-webkit-background-clip', 'background-clip', '-webkit-text-fill-color'].forEach(function (p) { st.removeProperty(p); });
      delete el.dataset.gleam;
    };
  }
  // a soft ring around a checkbox
  function ring(input) {
    if (input.animate) input.animate([{ borderRadius: '5px', boxShadow: '0 0 0 4px rgba(239, 131, 65, 0.4)' }, { borderRadius: '5px', boxShadow: '0 0 0 8px rgba(239, 131, 65, 0)' }], { duration: 520, easing: 'ease-out' });
  }
  document.addEventListener('click', function (e) {
    var at = e.target.closest && e.target.closest('button, .btn, nav a, label, [role="option"]'), now = Date.now();
    if (!at || at.disabled || now - last < 40) return;                       // a label passes its tap on to its input: count it once
    var box = at.tagName === 'LABEL' && at.querySelector('input');
    if (at.tagName === 'LABEL' && !(box && /radio|checkbox/.test(box.type))) return;      // a field to type in shows its own outline
    last = now;
    buzz();
    if (getComputedStyle(at).borderTopLeftRadius !== '0px') return glow(at);
    if (box) ring(box);
    shimmer(box ? box.nextElementSibling : at);
  }, true);
  return { buzz: buzz, glow: glow, done: function () { buzz([18, 60, 30]); } };       // done: something is complete
})();

(function () {
  'use strict';

  var T = window.T;      // translates a text into the chosen language (i18n.js)
  var root = document.documentElement;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  /* ---------- Version and theme ----------
     data-version is the layout chosen in the selector. The light/dark switch sets data-mode,
     which recolours the solid areas; the painting itself never changes (data-theme stays
     "dark"). The older planets artwork (data-art="planets") keeps its own light/dark choice. */
  /* a short message at the top of the screen, for a change made with one tap. Shown as a popover, so it is above the open form too */
  var toast = (function () {
    var box = document.createElement('div'), later = 0;
    box.className = 'toast';
    box.setAttribute('role', 'status');
    if (box.showPopover) box.setAttribute('popover', 'manual');
    function hide() {
      box.classList.remove('is-on');
      later = setTimeout(function () { box.remove(); }, 250);
    }
    return function (text) {
      clearTimeout(later);
      // the page behind an open form is silent for screen readers, so the message belongs to the form then
      var form = document.getElementById('consult'), place = form && form.open ? form : document.body;
      if (box.parentNode !== place) place.appendChild(box);
      if (box.showPopover && !box.matches(':popover-open')) box.showPopover();
      void box.offsetWidth;                                // so it fades in, also the first time
      box.classList.add('is-on');
      box.textContent = text;
      later = setTimeout(hide, 2000);
    };
  })();
  window.toast = toast;
  window.addEventListener('inkarmiq:lang', function () { toast(T('Language changed to English')); });

  var toggle = document.getElementById('themeToggle');
  var label = document.getElementById('themeLabel');
  var versionSelect = document.getElementById('versionSelect');
  var LAYOUTS = ['1.1', '1.2', '1.3', '1.4', '1.5'];
  var version = root.dataset.version, topTabs = root.dataset.tabs === 'top';      // V1.5 is version 1.4 with topTabs
  var temple = root.dataset.art === 'temple';
  var theme = 'light';
  try { if (localStorage.getItem('inkarmiq-theme') === 'dark') theme = 'dark'; } catch (e) {}
  var mode = root.dataset.mode === 'dark' ? 'dark' : 'light';

  function apply() {
    root.dataset.version = version;
    if (topTabs) root.dataset.tabs = 'top'; else delete root.dataset.tabs;
    var painting = document.getElementById('temple');
    var picture = paintingFor(version, mode);
    if (painting.getAttribute('src') !== picture) painting.src = picture;
    root.dataset.theme = temple ? 'dark' : theme;
    versionSelect.value = topTabs ? '1.5' : version;
    root.dataset.mode = mode;
    var shown = temple ? mode : theme;
    label.textContent = T(shown === 'dark' ? 'Dark' : 'Light');
    toggle.setAttribute('aria-label', T(shown === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'));
  }

  toggle.addEventListener('click', function () {
    if (temple) {
      mode = mode === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('inkarmiq-mode', mode); } catch (e) {}
    } else {
      theme = theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('inkarmiq-theme', theme); } catch (e) {}
    }
    toast(T((temple ? mode : theme) === 'dark' ? 'Dark mode on' : 'Light mode on'));
    blink();
  });

  /* Light/dark switch: the new look fades in softly over the old one (timing in styles.css, ::view-transition). Browsers without view transitions, and
     people who ask for less motion, get the plain switch. */
  function blink() {
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { apply(); return; }
    // the new background must be ready first, or it would pop in halfway
    var next = new Image();
    next.src = temple ? paintingFor(version, mode) : '';
    var ready = next.decode ? next.decode().catch(function () {}) : Promise.resolve();
    var limit = new Promise(function (done) { setTimeout(done, 800); });
    Promise.race([ready, limit]).then(function () {
      root.classList.add('is-blinking');
      var painting = document.getElementById('temple');
      var change = document.startViewTransition(function () {
        apply();
        return Promise.race([painting.decode().catch(function () {}), new Promise(function (done) { setTimeout(done, 300); })]);
      });
      running = change;
      change.ready.catch(function () {});   // a second quick click skips the first blink
      change.finished.catch(function () {}).then(function () { if (running === change) root.classList.remove('is-blinking'); });
    });
  }
  var running = null;
  /* While the page fades, the browser gives every tap to the page as a whole and not to the button under the finger. So a tap ends the fade at once,
     and is passed on to what is under it. */
  var cut = false;
  document.addEventListener('pointerdown', function () {
    cut = root.classList.contains('is-blinking') && !!running;
    if (cut) running.skipTransition();
  }, true);
  document.addEventListener('click', function (e) {
    if (!cut || e.target !== root) return;
    cut = false;
    var under = document.elementFromPoint(e.clientX, e.clientY);
    if (under && under !== root) under.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: e.clientX, clientY: e.clientY }));
  });
  // fetch the other mode's background early, so the first switch is smooth too
  window.addEventListener('load', function () {
    if (temple) new Image().src = paintingFor(version, mode === 'dark' ? 'light' : 'dark');
  });
  versionSelect.addEventListener('change', function () {
    var chosen = LAYOUTS.indexOf(versionSelect.value) > -1 ? versionSelect.value : '1.5';
    try { localStorage.setItem('inkarmiq-layout', chosen); } catch (e) {}
    topTabs = chosen === '1.5';
    version = topTabs ? '1.4' : chosen;
    delete root.dataset.intro;   // the opening sequence belongs to page load only
    apply();
    window.dispatchEvent(new Event('resize'));   // the light re-aims for the new layout
  });
  window.addEventListener('inkarmiq:lang', apply);
  apply();

  /* ---------- Tabs: Home shows the hero, Blogs shows the blog page ----------
     The choice is written to data-view on <html>; styles.css hides the artwork and hero
     text in the blog view. Opening the page at #blogs goes straight to the blog. */
  (function () {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab[role="tab"]'));
    var blog = document.getElementById('blog');

    function select(tab, focus) {
      tabs.forEach(function (t) {
        var active = t === tab;
        t.setAttribute('aria-selected', active ? 'true' : 'false');
        t.tabIndex = active ? 0 : -1;
      });
      var view = tab.dataset.tab === 'blogs' ? 'blogs' : 'home';
      root.dataset.view = view;
      ['home', 'blog'].forEach(function (name) {              // V1.4 and V1.5
        var link = document.querySelector('[data-go="' + name + '"]');
        if ((name === 'blog') === (view === 'blogs')) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
      });
      blog.hidden = view !== 'blogs';
      if (view === 'blogs') blog.scrollTop = 0;
      try { history.replaceState(null, '', view === 'blogs' ? '#blogs' : location.pathname + location.search); } catch (e) {}
      if (focus) tab.focus();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('keydown', function (e) {       // arrow keys move between tabs
        var step = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        select(tabs[(i + step + tabs.length) % tabs.length], true);
      });
    });
    // the sample posts have no pages of their own yet
    Array.prototype.forEach.call(blog.querySelectorAll('.post'), function (p) {
      p.addEventListener('click', function (e) { e.preventDefault(); });
    });
    // V1.4 has no tabs: its links, and the logo, do the same jobs
    Array.prototype.forEach.call(document.querySelectorAll('[data-go]'), function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (a.dataset.go === 'blog') { select(tabs[1]); window.scrollTo(0, 0); }
        else if (a.dataset.go === 'home') select(tabs[0]);
        else window.myKundali(a);
      });
    });
    document.querySelector('.brand').addEventListener('click', function (e) {
      if (version !== '1.4') return;
      e.preventDefault();
      select(tabs[0]);
    });
    // links on the Today's sky page that open something here: /#kundali, /#signin, /#account
    var opens = { '#kundali': '[data-go="kundali"]', '#signin': '#topSign', '#account': '#meButton' }[location.hash];
    if (opens) window.addEventListener('load', function () { setTimeout(function () { document.querySelector(opens).click(); }, 0); });
    select(location.hash === '#blogs' ? tabs[1] : tabs[0]);
  })();

  /* ---------- Pop-up form: Full Kundali or One question ----------
     Both flows share one form, so birth details and contact details carry over when switching.
     Continuing shows a review screen where the payment step will go. Nothing is stored or sent
     anywhere yet. Prices come from the monetization brief; change them here. */
  (function () {
    var PRICES = { kundali: 0, first: 99, second: 79, bundle: 299, urgentFee: 150 };   // second: each further question; urgentFee: once per order, however many questions
    var BUNDLE = 4;             // this many questions together cost PRICES.bundle; any further one costs PRICES.second again
    var MAX_QUESTIONS = 5;      // in one order
    var MIN_AGE = 18;
    var dialog = document.getElementById('consult');
    var form = document.getElementById('consultForm');
    var review = document.getElementById('consultReview');
    if (!dialog || !dialog.showModal || !form || !window.readQuestion) return;

    var el = form.elements, mode = 'kundali', opener = null;
    var $ = function (id) { return document.getElementById(id); };
    var modeTabs = [$('mode-kundali'), $('mode-question')];
    var extras = [];            // questions after the first: { block, field, box, label }

    var COPY = {
      kundali: { title: 'Create my Kundali', intro: 'Your birth chart, free. Make one for everyone you care about.',
        note: 'Your details are used only for your chart.', ready: 'Your Kundali is ready to order',
        gets: [] },
      question: { title: 'Ask one question', intro: 'Ask in your own words. An answer with dates and remedies within 48 hours.',
        note: 'From abroad: $5 per question \u00B7 Your details are used only for your chart.', ready: 'Your question is ready',
        gets: ['A direct answer, in the very first line', 'A dated timeline: when to move, when to wait', 'The sutra from your chart, with the math', '3 simple remedies, no gemstones or expense'] }
    };
    var MESSAGES = {
      name: 'Please enter your name.',
      dob: 'Enter your date of birth.',
      tob: 'Enter the time, or tick the box below if you are not sure.',
      pob: 'Choose your birth place from the list.',
      phone: 'Enter a 10-digit Indian mobile number.',
      email: 'Enter a valid email address.'
    };
    var BLOCKED = {
      health: ['We don\u2019t take health questions', 'For a health emergency, please see a doctor or call 112 first.'],
      death: ['We don\u2019t take questions about death', 'If you are going through a hard time, please talk to someone you trust, or call 112 in an emergency.'],
      court: ['We don\u2019t take court-case questions', 'Please ask a lawyer about legal matters. You can ask about another area of life here.'],
      stock: ['We don\u2019t take stock-investment questions', 'You can still ask about money in general, such as savings or income.']
    };

    var CONSENT = { kundali: 'Use my details to create my Kundali.', question: 'Use my details to answer this question.' };
    var PRIVACY = {
      en: {
        title: 'Your privacy',
        question: 'We keep your question and answer for 90 days, then delete them automatically. Your birth details stay in your account for next time, and you can delete them any time.',
        kundali: 'Your birth details stay in your account for next time, and you can delete them any time.',
        use: 'Your details are used only for your chart.',
        other: '\u0939\u093F\u0928\u094D\u0926\u0940 \u092E\u0947\u0902 \u092A\u0922\u093C\u0947\u0902'
      },
      hi: {
        title: 'आपकी गोपनीयता',
        question: 'हम आपका सवाल और जवाब 90 दिन तक रखते हैं, फिर वे अपने आप मिट जाते हैं। आपके जन्म विवरण अगली बार के लिए आपके अकाउंट में रहते हैं, और आप उन्हें कभी भी मिटा सकते हैं।',
        kundali: 'आपके जन्म विवरण अगली बार के लिए आपके अकाउंट में रहते हैं, और आप उन्हें कभी भी मिटा सकते हैं।',
        use: 'आपका विवरण सिर्फ़ आपकी कुंडली के लिए इस्तेमाल होता है।',
        other: 'Read in English'
      }
    };

    function rupees(n) { return '\u20B9' + n.toLocaleString('en-IN'); }
    function make(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }

    // one error line under every field, shown by CSS once the visitor has tried to continue
    Array.prototype.forEach.call(form.querySelectorAll('.field input[name]'), function (input) {
      input.parentNode.appendChild(make('p', 'field-error', T(MESSAGES[input.name])));
    });

    /* ----- date and time of birth ----- */
    var today = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var adult = (today.getFullYear() - MIN_AGE) + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
    function checkAge() {
      var young = el.dob.value && el.dob.value > adult;
      el.dob.setCustomValidity(young ? 'young' : '');
      el.dob.parentNode.querySelector('.field-error').textContent = T(young ? 'You need to be 18 or older to order.' : MESSAGES.dob);
    }
    el.dob.addEventListener('input', checkAge);
    el.tobUnsure.addEventListener('change', function () { el.tob.required = !el.tobUnsure.checked; });

    /* ----- email logo (V1.4): all three while the field is empty, then the one that fits the address, or a plain envelope ----- */
    el.email.parentNode.querySelector('.field-logos').dataset.show = 'all';
    function showMail() {
      var v = el.email.value.trim(), at = v.split('@')[1] || '';
      el.email.parentNode.querySelector('.field-logos').dataset.show = !v ? 'all' :
        /^(gmail|googlemail)\./i.test(at) ? 'gmail' : /^(yahoo|ymail|rocketmail)\./i.test(at) ? 'yahoo' : /^(outlook|hotmail|live|msn)\./i.test(at) ? 'outlook' : 'mail';
    }
    el.email.addEventListener('input', showMail);
    el.email.addEventListener('change', showMail);
    form.addEventListener('reset', function () { setTimeout(showMail); });

    /* ----- 4-digit codes (V1.4): the number and the address are each confirmed with one -----
       "Send code" comes first, then the field for the code.
       No code is sent yet, so any 4 digits are accepted. To make it real, send a code in sendCode() and check it
       where 'confirmed' is worked out. */
    var codes = [['phone', '4-digit code from WhatsApp', 'Send code on WhatsApp'], ['email', '4-digit code from your email', 'Send code by email']].map(function (c) {
      var contact = el[c[0]], label = contact.closest('.field'), wrap = make('div', 'contact');
      label.before(wrap);
      wrap.appendChild(label);
      var box = wrap.appendChild(make('div', 'otp'));
      var send = box.appendChild(make('button', 'btn btn-primary otp-send'));
      send.type = 'button';
      var ask = box.appendChild(make('label')), name = ask.appendChild(make('span')), input = ask.appendChild(make('input'));
      var error = ask.appendChild(make('p', 'otp-error'));
      var ok = box.appendChild(make('p', 'otp-ok'));
      ok.tabIndex = -1;
      ok.setAttribute('role', 'status');
      // a white tick in an orange circle before the number or address once it is confirmed
      label.querySelector('.field-logos').insertAdjacentHTML('afterbegin', '<svg class="field-tick" viewBox="0 0 24 24" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="12" fill="currentColor"/><path stroke="#fff" d="m17 8.5-6.5 7-3.5-3.5"/></svg>');
      input.name = c[0] + 'Code';
      input.type = 'text';
      input.inputMode = 'numeric';
      input.autocomplete = 'one-time-code';
      input.pattern = '[0-9]{4}';
      input.required = true;
      function ready() { needs(); return !!contact.value.trim() && contact.validity.valid; }
      var code = { contact: contact, input: input, send: send, sent: false, value: '', show: showCode };
      function showCode() {
        var account = window.Identity.me(), trusted = c[0] === 'email' && !!account && contact.value.trim().toLowerCase() === account.email;
        input.required = !trusted;                        // the address signed in with needs no code
        var confirmed = ready() && (trusted || /^[0-9]{4}$/.test(input.value));
        var asked = code.sent || !!input.value;
        box.hidden = !accordion() || !contact.value.trim();       // the button shows from the first character, and works once the number or address is complete
        send.hidden = asked || confirmed;
        send.disabled = !ready();
        send.textContent = T(c[2]);
        ask.hidden = !asked || confirmed;
        name.textContent = T(c[1]);
        error.textContent = T('Enter the 4-digit code.');
        if (confirmed && !trusted && !ok.textContent && dialog.open) tap.done();
        ok.textContent = confirmed ? T('Confirmed') : '';
        ok.hidden = !confirmed;
        wrap.classList.toggle('is-confirmed', confirmed && accordion());
        showReady();
        return confirmed;
      }
      function sendCode() {
        if (!ready()) return;
        code.sent = true;
        showCode();
        input.focus({ preventScroll: true });
        ask.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      send.addEventListener('click', sendCode);
      contact.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || e.isComposing || !accordion() || box.hidden || send.hidden) return;
        e.preventDefault();                               // Enter sends the code, not the form
        sendCode();
      });
      contact.addEventListener('input', function () {
        needs();
        if (contact.value.trim() === code.value) return;
        code.value = contact.value.trim();
        code.sent = false;
        input.value = '';                                 // another number or address needs its own code
        showCode();
      });
      contact.addEventListener('change', showCode);
      input.addEventListener('input', function () {
        input.value = input.value.replace(/[^0-9]/g, '').slice(0, 4);
        if (!showCode()) return;
        // on to whatever is still missing here
        var other = codes[codes[0] === code ? 1 : 0];
        if (!other.contact.validity.valid) other.contact.focus({ preventScroll: true });
        else if (!other.input.validity.valid) { other.show(); (other.sent ? other.input : other.send).focus({ preventScroll: true }); }
        else ok.focus({ preventScroll: true });
      });
      return code;
    });
    // one of the two is enough; one that is given has to be right, and needs its code
    var contacts = el.phone.closest('.field-row');
    function needs() {
      var phone = el.phone.value.trim(), mail = el.email.value.trim(), none = !phone && !mail;
      contacts.classList.toggle('none-yet', none);       // asterisks on both until one is started
      el.phone.required = !mail;
      el.email.required = !phone;
      el.email.setCustomValidity(mail && !/\.[^\s.@]{2,}$/.test(mail) ? 'incomplete' : '');       // name@site without .com or the like
      el.phoneCode.disabled = !accordion() || !phone;
      el.emailCode.disabled = !accordion() || !mail;
      el.phone.parentNode.querySelector('.field-error').textContent = T(none ? 'Enter your WhatsApp number or your email.' : MESSAGES.phone);
      el.email.parentNode.querySelector('.field-error').textContent = none ? '' : T(MESSAGES.email);
    }
    // where the order goes, in a sentence written for both
    function sentTo(text) {
      return !el.email.value.trim() ? text.replace('WhatsApp and email', 'WhatsApp') : !el.phone.value.trim() ? text.replace('on WhatsApp and email', 'by email') : text;
    }
    function showCodes() { codes.forEach(function (c) { c.show(); }); }
    form.addEventListener('reset', function () { setTimeout(function () { codes.forEach(function (c) { c.value = ''; c.sent = false; }); showCodes(); }); });

    /* ----- privacy notice, in English or Hindi ----- */
    var lang = T.lang();
    function showPrivacy() {
      $('consentUseText').textContent = T(CONSENT[mode]);
      $('privacyTitle').textContent = PRIVACY[lang].title;
      $('privacyText').textContent = PRIVACY[lang][mode];
      $('privacyUse').textContent = PRIVACY[lang].use;
      $('privacyTitle').lang = $('privacyText').lang = $('privacyUse').lang = lang;
      $('privacyLang').textContent = PRIVACY[lang].other;
      $('privacyLang').lang = lang === 'en' ? 'hi' : 'en';
    }
    $('privacyLang').addEventListener('click', function () { lang = lang === 'en' ? 'hi' : 'en'; showPrivacy(); });

    /* ----- price ----- */
    var COUNT = ['One question', 'Two questions'];
    // what n questions cost, without the urgent fee, and what they would cost one by one
    function apart(n) { return PRICES.first + (n - 1) * PRICES.second; }
    function cost(n) { return n < BUNDLE ? apart(n) : PRICES.bundle + (n - BUNDLE) * PRICES.second; }
    // how many questions are paid for: one for each field, or the ticked ones where a text holds several
    function wanted() {
      return known ? questionFields().reduce(function (n, f) {
        var r = stateOf(f) === 'several' && readingOf(f), on = r && r.items ? r.items.filter(function (i) { return i.on; }).length : 1;
        return n + (on || 1);
      }, 0) : 1;
    }
    function price() {
      if (mode === 'kundali') return { label: T('Your Kundali'), total: PRICES.kundali };
      var urgent = el.speed.value === 'urgent';
      var n = wanted(), total = cost(n) + (urgent ? PRICES.urgentFee : 0);
      return { label: T(COUNT[n - 1] || '{n} questions', { n: n }) + ' \u00B7 ' + T(urgent ? 'urgent' : 'standard'), total: total };
    }
    function showPrice() {
      showCost($('breakdown'), $('totalCount'), $('totalAmount'));
      $('urgentPrice').textContent = '+' + rupees(PRICES.urgentFee);
      $('consultSubmit').textContent = price().total ? T('Continue \u00B7 {price}', { price: rupees(price().total) }) : T('Create my free Kundali');
      if (!review.hidden) showPay();
    }
    function showPay() {                                  // on the review screen
      showCost($('reviewBreakdown'), $('reviewCount'), $('reviewTotal'), true);
      $('payLabel').textContent = T('Pay {price}', { price: rupees(price().total) });
    }
    function showCost(list, label, amount, always) {     // always: the parts are listed even when there is only one
      var p = price();
      // V1.4: with more than one question or the urgent fee, what each part costs, above the total
      var urgent = el.speed.value === 'urgent', more = wanted() - 1, split = always || accordion() && mode === 'question' && (more > 0 || urgent);
      list.hidden = !split;
      list.textContent = '';
      if (split) (mode === 'kundali' ? [[T('Full Kundali'), PRICES.kundali]] : [
        more + 1 < BUNDLE ? [T(more ? 'First question' : 'One question'), PRICES.first] : [T('Bundle of {n} questions', { n: BUNDLE }), PRICES.bundle],
        more + 1 >= BUNDLE ? [T('One more question'), (more + 1 - BUNDLE) * PRICES.second] : [more === 1 ? T('Second question') : T('{n} more questions \u00D7 {price}', { n: more, price: rupees(PRICES.second) }), more * PRICES.second],
        [T(more ? 'Urgent fee, all questions' : 'Urgent fee'), urgent ? PRICES.urgentFee : 0]
      ]).forEach(function (line) {
        if (!line[1]) return;
        var d = list.appendChild(make('div'));
        d.appendChild(make('dt', '', line[0]));
        d.appendChild(make('dd', '', rupees(line[1])));
      });
      label.textContent = split ? T('Total') : p.label;
      var sum = p.total ? rupees(p.total) : T('Free'), changed = amount.textContent && amount.textContent !== sum;
      amount.textContent = sum;
      // a new total: orange for a moment, so the price is seen to follow the choice
      if (changed && dialog.open && amount.animate) amount.animate([{ color: '#d9691f' }, { color: '#d9691f', offset: 0.4 }, { color: getComputedStyle(amount).color }], { duration: 900 });
    }

    // the summary's bar shows only the total; what it is made of opens upwards over the summary, and closes with the button, a tap elsewhere or Escape
    (function () {
      var button = $('priceInfo'), dock = $('priceDock');
      function set(on) { button.setAttribute('aria-expanded', on ? 'true' : 'false'); dock.classList.toggle('is-open', on); }
      function isOpen() { return dock.classList.contains('is-open'); }
      button.addEventListener('click', function () { set(!isOpen()); });
      document.addEventListener('click', function (e) { if (isOpen() && !dock.contains(e.target) && e.target !== button) set(false); });
      dialog.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !isOpen()) return;
        e.preventDefault();
        e.stopPropagation();
        set(false);
        button.focus();
      }, true);
      dialog.addEventListener('close', function () { set(false); });
    })();

    /* ----- smart check ----- */
    // every question asked, first to last: its text field and its area of life
    function questions() {
      return [{ field: el.question }].concat(extras).map(function (q) {
        var text = q.field.value.trim();
        return { field: q.field, text: text, area: areaOf(q.field) };
      });
    }
    /* A question is read once, when the visitor presses Confirm, never while they type: with an AI model each reading costs money.
       What was found is remembered for that exact text, so going back to it, or confirming it again, costs nothing. */
    var known = {};
    function readingOf(field) { return known[field.value.trim()]; }
    // where one text field stands: '' (empty), unread, none (no question in it), blocked, several, repeat (asked in an earlier field), ok
    function stateOf(field) {
      var r = readingOf(field), q = r && r.questions;
      if (!field.value.trim()) return '';
      if (!r) return 'unread';
      if (!q.length) return 'none';
      if (q.every(function (x) { return x.blocked; })) return 'blocked';
      if (q.length > 1 || q[0].also.length) return 'several';
      return !r.apart && repeatOf(q[0], field, true) >= 0 ? 'repeat' : 'ok';
    }
    // the place of another question of this order that asks the same, or -1
    function repeatOf(q, field, before) {
      var all = questionFields(), end = before ? all.indexOf(field) : all.length;
      for (var i = 0; i < end; i++) {
        var r = all[i] !== field && readingOf(all[i]);
        if (r && r.questions.length === 1 && window.readQuestion.same(r.questions[0], q)) return i;
      }
      return -1;
    }
    function questionFields() { return [el.question].concat(extras.map(function (q) { return q.field; })); }
    // The area of life is never asked for: it is a tag for InKarmiq, taken from the question itself, once that is confirmed
    function areaOf(field) { return stateOf(field) === 'ok' ? readingOf(field).questions[0].area : ''; }
    // shown under the question, with its house in the chart
    var HOUSE = {
      'Career / Job': 'In a Kundali, this is the 10th house: work and reputation.', 'Business': 'In a Kundali, this is the 7th house: trade and partners.',
      'Marriage': 'In a Kundali, this is the 7th house: your life partner.', 'Relationships': 'In a Kundali, this is the 7th house: the people closest to you.',
      'Children': 'In a Kundali, this is the 5th house: children.', 'Money': 'In a Kundali, this is the 2nd house: savings and family wealth.',
      'Education': 'In a Kundali, this is the 4th house: home and learning.', 'Home & property': 'In a Kundali, this is the 4th house: home, land and comfort.',
      'Abroad': 'In a Kundali, this is the 12th house: faraway places.', 'Life in general': 'In a Kundali, this is the 1st house: you and your life as a whole.'
    };
    function showArea(field) {
      var p = field.closest('.q-block').querySelector('.q-about'), area = areaOf(field), key = area && T.lang() + area;
      if ((p.dataset.area || '') === key) return;
      p.dataset.area = key;
      p.textContent = '';
      p.classList.remove('is-new');
      if (!area) return;
      p.appendChild(make('strong', '', T(area)));
      p.appendChild(make('span', '', T(HOUSE[area])));
      void p.offsetWidth;                                    // so the gleam starts again
      p.classList.add('is-new');
    }
    // one more question: a copy of the first one's fields, under its own names
    var made = 1;
    function addQuestion(text) {
      var id = ++made, block = make('div', 'q-block q-extra');
      var head = block.appendChild(make('div', 'q-second-head')), label = head.appendChild(make('span')), remove = head.appendChild(make('button'));
      var holder = block.appendChild(make('div', 'q-box')), field = holder.appendChild(el.question.cloneNode(false)), bar = holder.appendChild(make('div', 'q-bar'));
      bar.appendChild(make('span', 'q-count'));
      bar.appendChild(make('button', 'q-confirm')).type = 'button';
      block.appendChild(make('p', 'field-error', T('Write your question.')));
      block.appendChild(make('p', 'said q-about')).setAttribute('role', 'status');
      var box = make('div', 'smart');
      box.id = 'smartCheck' + id;
      box.setAttribute('aria-live', 'polite');
      label.id = 'questionLabel' + id;
      field.name = 'question' + id;
      field.rows = 2;
      field.value = (text || '').slice(0, field.maxLength);
      field.setAttribute('aria-labelledby', label.id);
      field.setAttribute('aria-describedby', box.id);
      remove.type = 'button';
      remove.textContent = T('Remove');
      $('moreQuestions').appendChild(block);
      $('moreQuestions').appendChild(box);
      var extra = { block: block, field: field, box: box, label: label };
      remove.addEventListener('click', function () {
        var at = extras.indexOf(extra);
        dropQuestion(extra);
        questions()[at].field.focus({ preventScroll: true });     // the question before it
      });
      extras.push(extra);
      return extra;
    }
    function dropQuestion(extra) {
      extras.splice(extras.indexOf(extra), 1);
      extra.block.remove();
      extra.box.remove();
      showQuestions();
      form.dispatchEvent(new Event('change'));            // steps and summary follow
    }
    function clearQuestions() {
      extras.splice(0).forEach(function (q) { q.block.remove(); q.box.remove(); });
      showQuestions();
    }
    // everything that depends on how many questions there are
    function showQuestions() {
      var n = extras.length + 1, plus = '+' + rupees(PRICES.second);
      var bundled = n >= BUNDLE;
      $('questionLegend').textContent = T(['Your one question', 'Your two questions'][n - 1] || 'Your {n} questions', { n: n });
      extras.forEach(function (q, i) {
        q.label.textContent = T('Question {n}', { n: i + 2 }) + ' ';
        q.label.appendChild(make('em', '', bundled && i + 2 <= BUNDLE ? T('in the bundle') : plus));
      });
      offerOne($('addQuestion'), n);
      if (mode === 'question') showTitle();
      checkAll();
      showPrice();
    }
    $('addQuestion').addEventListener('click', function () {
      if (extras.length + 1 >= MAX_QUESTIONS) return;
      var extra = addQuestion();
      showQuestions();
      form.dispatchEvent(new Event('change'));
      extra.field.focus({ preventScroll: true });
      extra.block.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });

    // one more question than n, and how much less it costs than the first
    function offerOne(button, n) {
      var more = cost(n + 1) - cost(n);
      button.textContent = '';
      button.appendChild(make('span', '', T('Ask one more question for {price}', { price: rupees(more) })));
      button.appendChild(make('em', '', T(n + 1 === BUNDLE ? 'Bundle price, {price} less' : '{price} less', { price: rupees(PRICES.first - more) })));
    }
    // what can be said while somebody types: only how long it is, and that it still has to be confirmed
    function mark(field) {
      var block = field.closest('.q-block'), state = stateOf(field), button = block.querySelector('.q-confirm'), busy = 'busy' in block.dataset;
      block.querySelector('.q-count').textContent = field.value.length + '/' + field.maxLength;
      button.textContent = T(busy ? 'Reading\u2026' : 'Confirm');
      button.disabled = busy || !state;
      button.hidden = !busy && !!state && state !== 'unread';
      field.setCustomValidity(state === 'ok' ? '' : state);
      block.querySelector('.field-error').textContent = T('error' in block.dataset ? 'We could not read it. Please press Confirm again.' : state === 'unread' ? 'Press Confirm when you have finished writing.' : 'Write your question.');
      block.classList.toggle('is-missing', !state || state === 'unread');
      showArea(field);
      grow(field);
    }
    // the box grows with the text up to the height styles.css allows, then the text scrolls inside it
    function grow(field) {
      if (!field.offsetWidth) return;
      field.style.height = 'auto';
      field.style.height = field.scrollHeight + 'px';
    }
    window.addEventListener('resize', function () { questionFields().forEach(grow); });

    function confirmQuestion(field) {
      var block = field.closest('.q-block'), text = field.value.trim();
      if (!text) { field.focus(); return Promise.resolve(); }
      if ('busy' in block.dataset) return Promise.resolve();
      block.dataset.busy = '';
      delete block.dataset.error;
      field.readOnly = true;
      mark(field);
      return Promise.all([known[text] || window.readQuestion(text), new Promise(function (ok) { setTimeout(ok, 450); })]).then(function (r) { known[text] = r[0]; }, function () { block.dataset.error = ''; })
        .then(function () {
          delete block.dataset.busy;
          field.readOnly = false;
          checkAll();
          field.dispatchEvent(new Event('change', { bubbles: true }));       // steps and summary follow
          if (!block.isConnected || !dialog.open) return;
          var state = stateOf(field), box = field === el.question ? $('smartCheck') : extras.filter(function (q) { return q.field === field; })[0].box;
          if (phone.matches) field.blur(); else field.focus({ preventScroll: true });            // the phone's keyboard would cover what was found
          if (state === 'ok') tap.done();
          (box.hidden ? block : box).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        });
    }
    // for Continue and Save: whatever is still unread. Gives false if something could not be read
    function unread() { return questionFields().filter(function (f) { return stateOf(f) === 'unread'; }); }
    function readAll() { return Promise.all(unread().map(confirmQuestion)).then(function () { return !unread().length; }); }

    function smart(field, box) {
      var state = stateOf(field), found = readingOf(field);
      mark(field);
      box.textContent = '';
      box.hidden = true;
      box.className = 'smart';
      function say(title, text) { box.hidden = false; box.appendChild(make('strong', '', title)); if (text) box.appendChild(make('p', '', text)); }
      function choice(label, act, strong) {
        var b = make('button', strong ? 'strong' : '', label);
        b.type = 'button';
        b.addEventListener('click', act);
        return box.appendChild(b);
      }
      if (state === 'blocked') {
        var why = BLOCKED[found.questions[0].blocked];
        box.classList.add('stop');
        say(T(why[0]), T(why[1]));
      } else if (state === 'none') say(T('Please write a full question'), T('For example: "When will I get a government job?"'));
      else if (state === 'repeat') {
        say(T('This is the same as question {n}', { n: repeatOf(found.questions[0], field, true) + 1 }), T('You only need to ask it once. Remove it here, or write something else.'));
        choice(T('Remove this question'), function () { field.closest('.q-block').querySelector('.q-second-head button').click(); }, true);
        choice(T('Ask it anyway'), function () { found.apart = true; checkAll(); field.dispatchEvent(new Event('change', { bubbles: true })); });
      } else if (state === 'several') pickQuestions(field, box, found, say, choice);
    }

    /* Several questions in one text, or one asked twice: the visitor ticks what to ask, and the price follows. Repeats are named under
       the question they repeat and not charged; if we got that wrong, "Ask separately" makes one a question of its own. */
    function pickQuestions(field, box, found, say, choice) {
      var others = extras.length, room = MAX_QUESTIONS - others;
      if (!found.items) found.items = found.questions.map(function (q) { return { q: q, on: !q.blocked && repeatOf(q, field) < 0 }; });
      var items = found.items, twice = items.reduce(function (n, i) { return n + i.q.also.length; }, 0);
      function on() { return items.filter(function (i) { return i.on; }); }
      on().slice(room).forEach(function (i) { i.on = false; });
      say(items.length === 1 ? T('You asked the same question twice') : T('We found {n} different questions', { n: items.length }),
        items.length === 1 ? T('We count it as one, so you pay only once.') : twice ? T('What you wrote twice is counted once. Tick the ones you want answered.') : T('Tick the ones you want answered.'));
      var list = box.appendChild(make('ul', 'found')), checks = [];
      items.forEach(function (item, at) {
        var li = list.appendChild(make('li')), label = li.appendChild(make('label')), check = label.appendChild(make('input')), words = label.appendChild(make('span', '', item.q.text)), twin = repeatOf(item.q, field);
        check.type = 'checkbox';
        checks.push(check);
        words.appendChild(make('small', '', item.q.blocked ? T(BLOCKED[item.q.blocked][0]) : twin >= 0 ? T('Same as question {n}', { n: twin + 1 }) : T(item.q.area)));
        check.addEventListener('change', function () { item.on = check.checked; show(); });
        item.q.also.forEach(function (q) {
          var again = li.appendChild(make('p', 'found-again', T('Also written as') + ' \u201C' + q.text + '\u201D ')), apart = again.appendChild(make('button', '', T('Ask separately')));
          apart.type = 'button';
          apart.addEventListener('click', function () {
            item.q.also.splice(item.q.also.indexOf(q), 1);
            items.splice(at + 1, 0, { q: q, on: on().length < room });
            checkAll();
            box.querySelectorAll('.found input')[at + 1].focus({ preventScroll: true });
          });
        });
      });
      var total = box.appendChild(make('div', 'found-total')), what = total.appendChild(make('span')), sum = total.appendChild(make('b'));
      var keep = choice('', function () { take(); form.dispatchEvent(new Event('change', { bubbles: true })); }, true);
      var all = choice('', function () { items.forEach(function (i) { i.on = !i.q.blocked; }); on().slice(room).forEach(function (i) { i.on = false; }); take(); form.dispatchEvent(new Event('change', { bubbles: true })); });
      var more = choice('', function () {
        take();
        var extra = addQuestion();
        showQuestions();
        form.dispatchEvent(new Event('change', { bubbles: true }));
        extra.field.focus({ preventScroll: true });
        extra.block.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      more.classList.add('bundle');
      function show() {
        var n = on().length, sumOf = others + n, able = Math.min(room, items.filter(function (i) { return !i.q.blocked; }).length), saved = n ? apart(sumOf) - cost(sumOf) : 0;
        items.forEach(function (i, at) { checks[at].checked = i.on; checks[at].disabled = !!i.q.blocked || !i.on && n >= room; });
        what.textContent = n ? T(sumOf === 1 ? 'One question' : '{n} questions', { n: sumOf }) + (saved ? ' \u00B7 ' + T('Save {price}', { price: rupees(saved) }) : '') : T('Tick at least one');
        sum.textContent = n ? rupees(cost(sumOf)) : '';
        keep.textContent = n === 1 ? T('Keep this question') : n === items.length ? T('Keep all {n}', { n: n }) : T('Keep these {n}', { n: n });
        keep.disabled = !n;
        all.textContent = T('Keep all {n}', { n: able });
        all.hidden = n >= able;
        more.hidden = !n || sumOf >= MAX_QUESTIONS;
        if (n) offerOne(more, sumOf);
        showPrice();
      }
      // the ticked ones become questions of their own; they were read already
      function take() {
        var kept = on().map(function (i) {
          var q = Object.assign({}, i.q, { also: [] });
          known[q.text] = { questions: [q], apart: true };
          return q.text;
        });
        field.value = kept[0];
        kept.slice(1).forEach(addQuestion);
        showQuestions();
        field.closest('.q-block').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      show();
    }
    function checkAll() {
      smart(el.question, $('smartCheck'));
      extras.forEach(function (q) { smart(q.field, q.box); });
      // one more question is offered once those there are confirmed
      $('addQuestion').hidden = extras.length + 1 >= MAX_QUESTIONS || !questionFields().every(function (f) { return stateOf(f) === 'ok'; });
      showReady();
    }
    [form, $('reviewSheet')].forEach(function (place) {        // the review screen borrows these fields for editing
      place.addEventListener('input', function (e) { if (!/^question/.test(e.target.name)) return;
        var f = e.target, block = f.closest('.q-block');
        delete block.dataset.error;
        if (readingOf(f)) checkAll();
        else {
          var box = f === el.question ? $('smartCheck') : block.nextElementSibling;
          if (!box.hidden) { box.hidden = true; box.textContent = ''; }
          mark(f);
          showPrice();
          $('addQuestion').hidden = true;
        }
      });
      place.addEventListener('click', function (e) { var b = e.target.closest('.q-confirm'); if (b) confirmQuestion(b.closest('.q-box').querySelector('textarea')); });
      // on a computer Enter confirms and Shift+Enter starts a new line; not while a Hindi or Marathi keyboard is still composing a word
      place.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229 || phone.matches || !/^question/.test(e.target.name)) return;
        e.preventDefault();
        if (stateOf(e.target) === 'unread') confirmQuestion(e.target);
      });
      place.addEventListener('change', function (e) {
        if (e.target.name === 'speed') showPrice();
      });
    });

    /* ----- switching between the two flows ----- */
    function showTitle() {
      var many = mode === 'question' && extras.length;
      $('formTitle').textContent = $('sheetTitle').textContent = T(many ? 'Ask your questions' : COPY[mode].title);
      $('formIntro').textContent = $('sheetIntro').textContent = T(many ? 'Ask in your own words. Answers with dates and remedies within 48 hours.' : COPY[mode].intro);
    }
    function setMode(next, focusTab) {
      if (next !== mode) form.classList.remove('checked');
      mode = next;
      form.dataset.mode = mode;
      Array.prototype.forEach.call(form.querySelectorAll('[data-only]'), function (part) {
        part.hidden = part.disabled = part.dataset.only !== mode;    // disabled parts are skipped by validation
      });
      modeTabs.forEach(function (t) {
        var on = t.dataset.mode === mode;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (on && focusTab) t.focus();
      });
      var plain = document.documentElement.dataset.version === '1.4';   // no tabs there: the title names the form
      $('consultBody').setAttribute('aria-labelledby', plain ? 'sheetTitle' : 'mode-' + mode);
      $('consultBody').setAttribute('role', plain ? 'group' : 'tabpanel');
      dialog.setAttribute('aria-labelledby', plain ? 'sheetTitle' : 'consultTitle');
      $('consultBody').scrollTop = 0;
      showTitle();
      showCodes();
      // V1.4 says how details are used in the privacy box, so only the price from abroad is left here
      $('consultNote').textContent = !accordion() ? T(COPY[mode].note) : mode === 'question' ? T('From abroad: $5 per question') : '';
      $('consultNote').hidden = !$('consultNote').textContent;
      showPrivacy();
      showPrice();
      showReady();
    }
    modeTabs.forEach(function (t, i) {
      t.addEventListener('click', function () { setMode(t.dataset.mode); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setMode(modeTabs[1 - i].dataset.mode, true); }
      });
    });

    /* ----- accordion (V1.4): filling a step opens the next one by itself -----
       Nothing closes by itself: filled steps stay open, and any heading can be clicked to open or close its step.
       Steps that need no answer (optional, or already answered) do not hold the next one back. */
    var allSteps = Array.prototype.slice.call(form.querySelectorAll('fieldset.step'));
    function accordion() { return document.documentElement.dataset.version === '1.4'; }
    function shownSteps() { return allSteps.filter(function (s) { return !s.hidden; }); }
    function fields(step) { return Array.prototype.slice.call(step.querySelectorAll('input, textarea')); }
    function filled(step) {
      return fields(step).every(function (f) { return f.disabled || (f.validity.valid && !(f.required && !f.value.trim())); });
    }
    // V1.4: Continue works only once everything required is filled in
    function showReady() { $('consultSubmit').disabled = accordion() && !shownSteps().every(filled); }
    form.addEventListener('input', showReady);
    form.addEventListener('change', showReady);
    function setStep(step, on) {
      step.classList.toggle('is-open', on);
      if (on) step.dataset.seen = '';            // has been opened
      step.querySelector('.step-toggle').setAttribute('aria-expanded', on || !accordion() ? 'true' : 'false');
      if (on && step.contains(el.question)) questionFields().forEach(grow);
    }
    // the sun beside each heading: rays once the step is done. A step that needs no answer counts as done when it
    // holds one the visitor has seen, or when they have moved on and filled the step after it
    function markSuns() {
      var list = shownSteps();
      list.forEach(function (step, i) {
        var needed = fields(step).some(function (f) { return f.required && !f.disabled; });
        var answered = fields(step).some(function (f) { return /^(checkbox|radio)$/.test(f.type) ? f.checked : f.value.trim(); });
        var next = list[i + 1];
        var ok = filled(step) && 'seen' in step.dataset && (needed || answered || !!(next && 'seen' in next.dataset && filled(next)));
        step.classList.toggle('is-done', ok);
        step.querySelector('.step-sun').setAttribute('aria-label', T(ok ? 'Done' : 'Not done yet'));
      });
    }
    window.addEventListener('inkarmiq:lang', markSuns);

    // filled by the visitor, not just valid because it needs no answer
    function completed(step) {
      return filled(step) && ('touched' in step.dataset || fields(step).some(function (f) { return f.required && !f.disabled; }));
    }
    // opens what is due; returns the first step it opened
    function openDue() {
      var list = shownSteps(), first = null;
      // a step that has just been completed opens the one after it, in any order and even if that one was closed by hand
      list.forEach(function (step, n) {
        var now = completed(step), before = 'completed' in step.dataset;
        if (now) step.dataset.completed = ''; else delete step.dataset.completed;
        if (!now || before) return;
        for (var k = n + 1; k < list.length; k++) {
          if (!list[k].classList.contains('is-open') && !completed(list[k])) { setStep(list[k], true); first = first || list[k]; }
          if (!filled(list[k])) break;
        }
      });
      for (var i = 0; i < list.length; i++) {
        if (!('seen' in list[i].dataset)) { setStep(list[i], true); first = first || list[i]; }
        if (!filled(list[i])) break;
      }
      markSuns();
      return first;
    }
    function resetSteps() {
      clearTimeout(due);
      rising = risen = null;
      asks.reset();
      allSteps.forEach(function (s) { setStep(s, false); delete s.dataset.seen; delete s.dataset.completed; delete s.dataset.touched; });
      shownSteps().forEach(function (s) { if (completed(s)) s.dataset.completed = ''; });      // filled in from the account: opens nothing after it
      openDue();
    }
    // bring a newly opened step into view, but never push the field being used out of sight
    function reveal(step) {
      setTimeout(function () {
        var body = $('consultBody'), box = body.getBoundingClientRect(), active = document.activeElement;
        var by = step.getBoundingClientRect().bottom - box.bottom + 16;
        by = Math.min(by, step.getBoundingClientRect().top - box.top - 16);
        if (body.contains(active)) by = Math.min(by, active.getBoundingClientRect().top - box.top - 48);
        if (by > 0) body.scrollBy({ top: by, behavior: 'smooth' });
      }, 380);                                    // after the opening movement
    }
    var due = 0;

    // A step that has just unlocked moves up to the top of the form. If the visitor is still typing in the step above,
    // it waits for a pause (longer in a long answer) or until they leave the field, so the text never runs off mid-word.
    var body = $('consultBody'), rising = null, risen = null, unlocked = 0, lastTyped = 0, riseTimer = 0;
    function riseSoon(delay) { clearTimeout(riseTimer); if (rising) riseTimer = setTimeout(rise, delay); }
    function rise() {
      if (!rising || !dialog.open || form.hidden) return;
      var active = document.activeElement, now = Date.now(), wait = unlocked + 420 - now;      // after the opening movement
      if (body.contains(active) && !rising.contains(active) && active.matches('textarea, input:not([type="checkbox"], [type="radio"])')) {
        wait = Math.max(wait, lastTyped + (active.matches('textarea') ? 2500 : 1100) - now);
      }
      if (wait > 0) return riseSoon(wait);
      var top = body.scrollTop + rising.querySelector('legend').getBoundingClientRect().top - body.getBoundingClientRect().top - 10;
      // near the end of the form this stops where the content ends
      body.scrollTo({ top: top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      risen = rising;
      rising = null;
    }
    form.addEventListener('input', function (e) {
      lastTyped = Date.now();
      // typing went on after a pause, which brought the field back into view: move the next step up again afterwards
      if (!rising && risen && !risen.contains(e.target) && lastTyped - unlocked < 10000) { rising = risen; riseSoon(1100); }
    });
    form.addEventListener('focusout', function () { riseSoon(300); });      // after the click that caused it
    function dueSoon(delay) {
      if (!accordion()) return;
      clearTimeout(due);
      due = setTimeout(function () { var s = openDue(); if (s) { rising = s; unlocked = Date.now(); rise(); } }, delay);
    }
    form.addEventListener('input', function (e) { dueSoon(/^(checkbox|radio)$/.test(e.target.type) ? 60 : 650); });   // typing: once it pauses
    form.addEventListener('change', function (e) {
      var step = e.target.closest('.step');
      if (step) step.dataset.touched = '';
      dueSoon(60);
    });
    allSteps.forEach(function (step) {
      step.querySelector('.step-toggle').addEventListener('click', function () {
        if (!accordion()) return;
        var on = !step.classList.contains('is-open');
        setStep(step, on);
        markSuns();
        if (on) reveal(step);
      });
      step.querySelector('.step-card').addEventListener('click', function (e) { if (e.target.closest('button')) dueSoon(60); });   // suggestions fill fields too
    });

    // phones and tablets choose the date in a large pop-up; computers type it or use a small calendar (both below).
    // styles.css goes by the class date-phone
    var phone = matchMedia('(max-width: 760px), (pointer: coarse)');

    /* ----- date of birth on phones (V1.4): chosen, never typed -----
       A pop-up almost as wide as the phone asks one thing at a time: the year (ten at a time), the month in words,
       then the date. The real date input stays under the button and holds the result, so the rest of the form reads
       it as before. It is a dialog, not a popover, so that it also works in older phone browsers. */
    (function () {
      var ICON = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
      var CAL = ICON + '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>';
      var LEFT = ICON + '<path d="m15 18-6-6 6-6"/></svg>', RIGHT = ICON + '<path d="m9 18 6-6-6-6"/></svg>', CROSS = ICON + '<path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
      var FIRST = 1900, LAST = +adult.slice(0, 4);
      var QUESTION = { year: 'Which year?', month: 'Which month?', day: 'Which date?' };
      var input = el.dob, label = input.parentNode, text = label.querySelector('span');
      var pop = make('dialog', 'picker'), box = pop.appendChild(make('div', 'picker-box')), view, year, month, decade;
      pop.setAttribute('aria-labelledby', 'pickerAsk');
      dialog.appendChild(pop);

      function button(cls, words, act) {
        var b = make('button', cls, words);
        b.type = 'button';
        b.addEventListener('click', act);
        return b;
      }
      function iconButton(cls, icon, name, act) {
        var b = button(cls, '', act);
        b.innerHTML = icon;
        b.setAttribute('aria-label', T(name));
        return b;
      }
      function iso(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
      function named(y, m, d, options) { return new Date(y, m, d).toLocaleDateString(T.locale(), options); }
      function show(v) { view = v; draw(); }
      // The tapped answer travels down into its place, and only then the next question comes. Until it is there, and for
      // a moment after, further taps do not count, so a double tap cannot answer the next question by accident.
      var busy = 0, fresh = 0;
      function later(act, time) {
        clearTimeout(busy);
        busy = setTimeout(function () { busy = 0; if (pop.open) act(); }, time);
      }
      function pick(part, words, from, act) {
        if (busy || Date.now() - fresh < 220) return;
        var slot = box.querySelector('[data-part="' + part + '"]'), text = slot.querySelector('strong');
        slot.className = 'is-set';
        text.textContent = words;
        if (text.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          var a = from.getBoundingClientRect(), b = text.getBoundingClientRect();
          text.animate([{ transform: 'translate(' + (a.left + a.width / 2 - b.left - b.width / 2) + 'px,' + (a.top + a.height / 2 - b.top - b.height / 2) + 'px)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' });
        }
        if (part !== 'day') return later(act, 300);
        setTimeout(function () { tap.done(); tap.glow(slot.parentNode, 520); }, 260);        // the whole date is there
        later(act, 760);
      }
      function choose(value) {
        input.value = value;
        fire(input);
        write();
        pop.close();
        asks.go('tob');
      }

      function draw(focusOn) {
        var had = input.value ? input.value.split('-').map(Number) : null, i;
        box.textContent = '';
        pop.className = 'picker picker-' + view;
        var head = box.appendChild(make('div', 'picker-head')), ask = head.appendChild(make('h3', '', T(QUESTION[view])));
        ask.id = 'pickerAsk';
        head.appendChild(iconButton('picker-step', CROSS, 'Close', function () { pop.close(); }));

        // what is chosen so far; a tap goes back to it
        var line = box.appendChild(make('div', 'picker-line'));
        fresh = focusOn ? 0 : Date.now();                     // the arrows may be tapped quickly
        if (view === 'year') {
          // two large buttons, far apart, each naming the ten years it leads to
          [-1, 1].forEach(function (way) {
            var to = decade + way * 10, b = button('picker-turn', '', function () {
              if (busy) return;
              decade = to;
              draw(way < 0 ? 'prev' : 'next');
              tap.glow(box.querySelector('[data-step="' + (way < 0 ? 'prev' : 'next') + '"]'));      // the old button is gone, so its new one lights up
            });
            b.innerHTML = way < 0 ? LEFT + '<span>' + to + 's</span>' : '<span>' + to + 's</span>' + RIGHT;
            b.setAttribute('aria-label', T(way < 0 ? 'Previous' : 'Next') + ', ' + to + ' \u2013 ' + (to + 9));
            b.dataset.step = way < 0 ? 'prev' : 'next';
            b.disabled = way < 0 ? to < FIRST : to > LAST;
            line.appendChild(b);
          });
          var range = make('strong', '', decade + ' \u2013 ' + (decade + 9));
          range.setAttribute('aria-live', 'polite');
          line.insertBefore(range, line.lastChild);
        } else {
          var back = view === 'day' ? 'month' : 'year';
          line.appendChild(button('picker-back', T(back === 'month' ? 'Change month' : 'Change year'), function () {
            if (!busy) later(function () { show(back); }, 160);
          })).insertAdjacentHTML('afterbegin', LEFT);
        }

        var grid = box.appendChild(make('div', 'picker-grid' + (focusOn ? ' from-' + focusOn : '')));
        function cell(words, on, off, act, name) {
          var b = grid.appendChild(button('picker-cell', words, function () { pick(view, words, b, act); }));
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          if (name) b.setAttribute('aria-label', name);
          b.disabled = off;
        }
        if (view === 'year') {
          for (i = decade; i < decade + 10; i++) (function (y) {
            cell(String(y), had && had[0] === y, y > LAST, function () { year = y; show('month'); });
          })(i);
          if (decade + 9 > LAST) box.appendChild(make('p', 'picker-note', T('You need to be 18 or older to order.')));
        } else if (view === 'month') {
          for (i = 0; i < 12; i++) (function (m) {
            cell(named(year, m, 1, { month: 'long' }), had && had[0] === year && had[1] === m + 1, iso(year, m, 1) > adult, function () { month = m; show('day'); });
          })(i);
        } else {
          for (i = 0; i < 7; i++) grid.appendChild(make('span', 'picker-week', named(2023, 0, 1 + i, { weekday: 'short' })));   // 1 January 2023 was a Sunday
          for (i = new Date(year, month, 1).getDay(); i > 0; i--) grid.appendChild(make('span'));
          for (i = 1; i <= new Date(year, month + 1, 0).getDate(); i++) (function (d) {
            var v = iso(year, month, d);
            cell(String(d), v === input.value, v > adult, function () { choose(v); }, named(year, month, d, { day: 'numeric', month: 'long', year: 'numeric' }));
          })(i);
        }
        // the date so far, in the order it is asked, so the boxes fill from left to right
        var built = box.appendChild(make('div', 'picker-built'));
        [['year', 'Year', view === 'year' ? '' : String(year)],
          ['month', 'Month', view === 'day' ? named(year, month, 1, { month: 'long' }) : ''],
          ['day', 'Date', view === 'day' && had && had[0] === year && had[1] === month + 1 ? String(had[2]) : '']].forEach(function (p) {
          var slot = built.appendChild(make('div', p[2] ? 'is-set' : p[0] === view ? 'is-next' : ''));
          slot.dataset.part = p[0];
          slot.appendChild(make('strong', '', p[2] || T(p[1])));
        });
        var target = focusOn && box.querySelector('[data-step="' + focusOn + '"]:not(:disabled)');
        (target || grid.querySelector('[aria-pressed="true"]') || grid.querySelector('.picker-cell:not(:disabled)') || box.querySelector('button')).focus({ preventScroll: true });
      }

      pop.addEventListener('click', function (e) { if (e.target === pop) pop.close(); });          // a tap beside the box
      pop.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return pop.close(); }      // closes this only, not the form behind it
        var at = document.activeElement, move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key];
        if (!move || !at.classList.contains('picker-cell')) return;
        e.preventDefault();
        var cells = Array.prototype.slice.call(box.querySelectorAll('.picker-cell'));
        if (/Up|Down/.test(e.key)) move *= view === 'day' ? 7 : view === 'month' ? 3 : 2;
        var to = cells[cells.indexOf(at) + move];
        if (to && !to.disabled) to.focus();
      });
      pop.addEventListener('close', function () { clearTimeout(busy); busy = 0; open.setAttribute('aria-expanded', 'false'); });
      dialog.addEventListener('close', function () { if (pop.open) pop.close(); });

      // the button covers the date input, so nothing can be typed, and says the date in words
      text.id = 'dobLabel';
      input.setAttribute('aria-labelledby', text.id);
      function suit() {
        document.documentElement.classList.toggle('date-phone', phone.matches);
        if (phone.matches) { input.setAttribute('aria-hidden', 'true'); input.tabIndex = -1; }
        else { input.removeAttribute('aria-hidden'); input.removeAttribute('tabindex'); if (pop.open) pop.close(); }
      }
      suit();
      phone.addListener(suit);                                  // addListener: also in older browsers
      label.classList.add('has-picker');
      var open = button('picker-open', '', function (e) {
        e.preventDefault();
        var v = input.value;
        year = v ? +v.slice(0, 4) : 1990;
        month = v ? +v.slice(5, 7) - 1 : 0;
        decade = Math.floor(year / 10) * 10;
        view = v ? 'day' : 'year';
        pop.showModal();
        open.setAttribute('aria-expanded', 'true');
        draw();
      });
      var words = open.appendChild(make('span'));
      words.id = 'dobWords';
      open.insertAdjacentHTML('beforeend', CAL);
      open.setAttribute('aria-haspopup', 'dialog');
      open.setAttribute('aria-expanded', 'false');
      open.setAttribute('aria-labelledby', 'dobLabel dobWords');
      input.insertAdjacentElement('afterend', open);
      input.addEventListener('focus', function () { if (phone.matches) open.focus({ preventScroll: true }); });
      function write() {
        var v = input.value;
        words.textContent = v ? new Date(v + 'T00:00').toLocaleDateString(T.locale(), { day: 'numeric', month: 'long', year: 'numeric' }) : T('Choose the date');
        open.classList.toggle('is-empty', !v);
      }
      input.addEventListener('input', write);
      input.addEventListener('change', write);
      form.addEventListener('reset', function () { setTimeout(write); });
      window.addEventListener('inkarmiq:lang', write);
      write();
    })();

    /* ----- date of birth on computers: typed, or chosen from a small calendar under the field -----
       The real date input stays in use. Browsers without popovers keep their own picker. */
    (function () {
      if (!('popover' in HTMLElement.prototype)) return;
      var ICON = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
      var CAL = ICON + '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>';
      var LEFT = ICON + '<path d="m15 18-6-6 6-6"/></svg>', RIGHT = ICON + '<path d="m9 18 6-6-6-6"/></svg>';
      var FIRST = 1900, PAGE = 20;                // years, and years per page
      var pop = make('div', 'pcal');
      pop.setAttribute('popover', 'auto');
      pop.setAttribute('role', 'dialog');
      dialog.appendChild(pop);
      var field = null, view, year, month;
      document.documentElement.classList.add('own-pickers');
      // Chromium lets people click into the date and type; elsewhere a click opens the browser's own picker, so there our
      // button covers the whole field
      if (!navigator.userAgentData) document.documentElement.classList.add('pick-anywhere');

      function put(value) {
        field.value = value;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }
      function button(cls, text, act) {
        var b = make('button', cls, text);
        b.type = 'button';
        b.addEventListener('click', act);
        return b;
      }
      function iso(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
      function named(date, options) { return date.toLocaleDateString(T.locale(), options); }
      function place() {
        if (!field || !pop.matches(':popover-open')) return;
        var f = field.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, gap = 6, edge = 12;
        var top = f.bottom + gap;
        if (top + h > innerHeight - edge) top = f.top - gap - h >= edge ? f.top - gap - h : innerHeight - edge - h;
        pop.style.top = Math.max(edge, top) + 'px';
        pop.style.left = Math.max(edge, Math.min(f.left, innerWidth - edge - w)) + 'px';
      }

      /* date: year, then month, then day */
      var lastYear = today.getFullYear(), todayIso = iso(lastYear, today.getMonth(), today.getDate());
      function pageOf(y) { return Math.floor(y / PAGE) * PAGE; }
      function step(by) {
        if (view === 'day') { var d = new Date(year, month + by, 1); year = d.getFullYear(); month = d.getMonth(); }
        else year += by * (view === 'year' ? PAGE : 1);
        year = Math.max(FIRST, Math.min(lastYear, year));
      }
      function canStep(by) {
        if (view === 'year') return by < 0 ? pageOf(year) > FIRST : pageOf(year) + PAGE <= lastYear;
        if (view === 'month') return by < 0 ? year > FIRST : year < lastYear;
        return by < 0 ? year > FIRST || month > 0 : iso(year, month, 28) < iso(lastYear, today.getMonth(), 1);
      }
      function drawDate(focusOn) {
        pop.textContent = '';
        pop.className = 'pcal is-open pcal-' + view;
        var head = make('div', 'pcal-head'), grid = make('div', 'pcal-grid'), chosen = field.value;
        var title = view === 'year' ? pageOf(year) + ' \u2013 ' + Math.min(pageOf(year) + PAGE - 1, lastYear)
          : view === 'month' ? String(year) : named(new Date(year, month, 1), { month: 'long', year: 'numeric' });
        var name = button('pcal-title', title, function () { view = 'year'; drawDate('chosen'); });
        name.disabled = view === 'year';
        if (view !== 'year') name.setAttribute('aria-label', title + ', ' + T('choose another year'));
        name.setAttribute('aria-live', 'polite');
        head.appendChild(name);
        [[-1, LEFT, 'Previous'], [1, RIGHT, 'Next']].forEach(function (a) {
          var b = button('pcal-step', '', function () { step(a[0]); drawDate(a[0] < 0 ? 'prev' : 'next'); });
          b.innerHTML = a[1];
          b.setAttribute('aria-label', T(a[2]));
          b.disabled = !canStep(a[0]);
          b.dataset.step = a[0] < 0 ? 'prev' : 'next';
          head.appendChild(b);
        });
        function cell(text, on, off, act, label) {
          var b = button('pcal-cell', text, act);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          if (label) b.setAttribute('aria-label', label);
          b.disabled = off;
          b.tabIndex = -1;
          grid.appendChild(b);
        }
        var i, had = chosen ? chosen.split('-').map(Number) : null;
        if (view === 'year') {
          for (i = pageOf(year); i < pageOf(year) + PAGE; i++) (function (y) {
            cell(String(y), had && had[0] === y, y > lastYear, function () { year = y; view = 'month'; drawDate('chosen'); });
          })(i);
        } else if (view === 'month') {
          for (i = 0; i < 12; i++) (function (m) {
            var d = new Date(year, m, 1);
            cell(named(d, { month: 'short' }), had && had[0] === year && had[1] === m + 1, iso(year, m, 1) > todayIso, function () { month = m; view = 'day'; drawDate('chosen'); }, named(d, { month: 'long' }));
          })(i);
        } else {
          for (i = 0; i < 7; i++) grid.appendChild(make('span', 'pcal-week', named(new Date(2023, 0, 1 + i), { weekday: 'short' })));   // 1 January 2023 was a Sunday
          for (i = new Date(year, month, 1).getDay(); i > 0; i--) grid.appendChild(make('span'));
          for (i = 1; i <= new Date(year, month + 1, 0).getDate(); i++) (function (d) {
            var v = iso(year, month, d);
            cell(String(d), v === chosen, v > todayIso, function () { put(v); pop.hidePopover(); asks.go('tob'); }, named(new Date(year, month, d), { day: 'numeric', month: 'long', year: 'numeric' }));
          })(i);
        }
        pop.appendChild(head);
        pop.appendChild(grid);
        var cells = grid.querySelectorAll('.pcal-cell:not(:disabled)');
        var main = grid.querySelector('[aria-pressed="true"]') || cells[0];
        if (main) main.tabIndex = 0;
        var target = focusOn === 'first' ? cells[0] : focusOn === 'last' ? cells[cells.length - 1]
          : focusOn === 'prev' || focusOn === 'next' ? head.querySelector('[data-step="' + focusOn + '"]:not(:disabled)') || main : main;
        if (target) target.focus({ preventScroll: true });
        place();
      }

      function shut() { pop.hidePopover(); field.parentNode.querySelector('.pcal-open').focus({ preventScroll: true }); }
      // Escape closes only the picker, not the form behind it
      dialog.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && pop.matches(':popover-open')) { e.preventDefault(); shut(); }
      });
      pop.addEventListener('keydown', function (e) {
        var at = document.activeElement, move = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 }[e.key];
        if (!move || !at.classList.contains('pcal-cell')) return;
        e.preventDefault();
        var side = e.key === 'ArrowLeft' || e.key === 'ArrowRight', back = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
        var cells = Array.prototype.slice.call(pop.querySelectorAll('.pcal-cell'));
        var to = cells[cells.indexOf(at) + (back ? -1 : 1) * (side ? 1 : view === 'day' ? 7 : 4)];
        if (to && !to.disabled) to.focus();
        else if (!to && canStep(back ? -1 : 1)) { step(back ? -1 : 1); drawDate(back ? 'last' : 'first'); }
      });
      pop.addEventListener('toggle', function (e) {
        if (e.newState !== 'closed') return;
        pop.classList.remove('is-open');
        if (field) field.parentNode.querySelector('.pcal-open').setAttribute('aria-expanded', 'false');
      });

      var input = el.dob, label = input.parentNode;
      label.classList.add('has-picker');
      var wasOpen = false, open = button('pcal-open', '', function (e) {
        e.preventDefault();
        if (wasOpen) { wasOpen = false; return; }          // this press has just closed it
        field = input;
        pop.setAttribute('aria-label', T('Choose the date'));
        pop.showPopover();
        open.setAttribute('aria-expanded', 'true');
        var v = input.value;
        year = v ? Math.max(FIRST, Math.min(lastYear, +v.slice(0, 4))) : 1990;
        month = v ? +v.slice(5, 7) - 1 : 0;
        view = v ? 'day' : 'year';
        drawDate('chosen');
      });
      open.addEventListener('pointerdown', function () { wasOpen = pop.matches(':popover-open'); });
      open.innerHTML = CAL;
      open.setAttribute('aria-haspopup', 'dialog');
      open.setAttribute('aria-expanded', 'false');
      function name() { open.setAttribute('aria-label', T('Choose the date')); }
      name();
      window.addEventListener('inkarmiq:lang', name);
      input.insertAdjacentElement('afterend', open);
      $('consultBody').addEventListener('scroll', place);
      review.querySelector('.consult-body').addEventListener('scroll', place);
      window.addEventListener('resize', place);
      phone.addListener(function () { if (pop.matches(':popover-open')) pop.hidePopover(); });
      dialog.addEventListener('close', function () { if (pop.matches(':popover-open')) pop.hidePopover(); });
    })();

    /* ----- time of birth (V1.4): typed, then "morning or evening?" -----
       "630", "6:30", "6.30 pm" and "18:30" all work. The two choices appear once the time is written, and say what
       that time can be: morning or evening for 4:50, night or afternoon for 1:30. A 24-hour time is not asked about.
       The real time input is hidden and holds the result, so the rest of the form reads it as before; it stays empty
       until the time is complete and the choice is made. */
    var typed = (function () {
      var label = el.tob.parentNode, text = label.querySelector('span'), error = label.querySelector('.field-error');
      var box = make('div', 'time-type'), input = make('input'), half = null, halfFor = null, before = '', later = 0;
      var halves = make('div', 'halves'), ask = make('p', 'halves-ask'), buttons = {};
      text.id = 'tobLabel';
      input.type = 'text';
      input.id = label.htmlFor = 'tobTyped';
      input.placeholder = 'hh:mm';
      input.maxLength = 8;
      input.autocomplete = 'off';
      input.inputMode = 'numeric';
      box.appendChild(input);
      el.tob.insertAdjacentElement('afterend', box);
      halves.hidden = true;
      halves.setAttribute('role', 'group');
      ask.id = 'halvesAsk';
      halves.setAttribute('aria-labelledby', ask.id);
      halves.appendChild(ask);
      ['AM', 'PM'].forEach(function (h) {
        var b = buttons[h] = make('button');
        b.type = 'button';
        b.appendChild(make('strong'));
        b.appendChild(make('span'));
        b.addEventListener('click', function () { choose(h); tidy(); check(); asks.go('pob'); });
        halves.appendChild(b);
      });
      label.insertAdjacentElement('afterend', halves);

      // { h, m } or null; m is missing while only the hour is there
      function read() {
        var t = /^\s*(\d{1,2})(?:\s*[:.\s]?\s*(\d{2}))?\s*$/.exec(input.value);
        if (!t || +t[1] > 23 || +t[2] > 59) return null;
        return { h: +t[1], m: t[2] == null ? null : +t[2] };
      }
      function full(t) { return !!t && t.m != null; }
      function clear(t) { return t.h > 12 || t.h === 0; }                                    // 24-hour times say it themselves
      function halfOf(t) { return clear(t) ? (t.h > 12 ? 'PM' : 'AM') : half; }
      function choose(h) { var t = read(); half = h; halfFor = t && t.h; }
      function partOf(h24) { return h24 < 4 || h24 >= 20 ? 'Night' : h24 < 12 ? 'Morning' : h24 < 16 ? 'Afternoon' : 'Evening'; }
      function hour24(t, h) { return t.h % 12 + (h === 'PM' ? 12 : 0); }

      function save() {
        var t = read(), h = full(t) ? halfOf(t) : half, value = '';
        if (full(t) && h) value = pad(hour24(t, h)) + ':' + pad(t.m);
        ['AM', 'PM'].forEach(function (k) { buttons[k].setAttribute('aria-pressed', k === h ? 'true' : 'false'); });
        clearTimeout(later);
        // "104" may still become 10:45, so the question waits a moment before it comes up
        if (full(t) && !clear(t) && halves.hidden && !h && /^[12]:/.test(input.value) && document.activeElement === input) later = setTimeout(offer, 900);
        else offer();
        if (el.tob.value !== value) {
          el.tob.value = value;
          el.tob.dispatchEvent(new Event('input', { bubbles: true }));
          el.tob.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      function offer() {
        var t = read(), on = full(t) && !clear(t), names = {};
        halves.hidden = !on;
        if (!on) return;
        ['AM', 'PM'].forEach(function (k) {
          names[k] = T(partOf(hour24(t, k)));
          buttons[k].firstChild.textContent = names[k];
          buttons[k].lastChild.textContent = t.h + ':' + pad(t.m) + ' ' + k;
        });
        ask.textContent = T('{a} or {b}?', { a: names.AM, b: T.lang() === 'en' ? names.PM.toLowerCase() : names.PM });
      }
      // leaving the field: write it neatly, as 6:30
      function tidy() {
        var t = read();
        if (t) {
          if (clear(t)) { half = halfOf(t); halfFor = t.h % 12 || 12; }
          before = input.value = (t.h % 12 || 12) + ':' + pad(t.m || 0);
        }
        save();
      }
      function check() {
        var some = !!input.value.trim();
        error.textContent = T(!some ? MESSAGES.tob : read() ? 'Choose one of the two below.' : 'Write the time like 6:30.');
        label.classList.toggle('time-wrong', some && !el.tob.value);
      }
      input.addEventListener('input', function () {
        var v = input.value, end = input.selectionStart === v.length, letter = /[ap]/i.exec(v);
        v = v.replace(/[^\d:.\s]/g, '');
        // the colon comes by itself while digits are added at the end
        if (end && v.length > before.length) {
          var d = v.replace(/\D/g, '');
          if (/^[1-9]\d\d$/.test(v)) v = d[0] + ':' + d.slice(1);
          else if (/^(\d{4}|\d:\d{3})$/.test(v)) v = +d.slice(0, 2) < 24 ? d.slice(0, 2) + ':' + d.slice(2) : before;
          else if (d.length > 4) v = before;
        }
        if (v !== input.value) input.value = v;
        before = v;
        var t = read();
        if (!t || t.h !== halfFor) half = halfFor = null;      // another hour: morning or evening is asked again
        if (letter) choose(letter[0].toLowerCase() === 'a' ? 'AM' : 'PM');
        label.classList.remove('time-wrong');
        save();
      });
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { tidy(); check(); } });
      label.parentNode.addEventListener('focusout', function (e) {
        if (e.target !== input && !halves.contains(e.target)) return;
        setTimeout(function () {                               // not when moving on to the two choices
          if (document.activeElement === input || halves.contains(document.activeElement)) return;
          tidy(); check(); before = input.value;
        }, 150);
      });
      form.addEventListener('reset', function () { half = halfFor = null; before = ''; setTimeout(function () { save(); check(); }); });
      function show() {                             // when the form opens, and in another language
        box.setAttribute('role', 'group');
        input.setAttribute('aria-labelledby', text.id);
        if (el.tob.value) {
          var v = el.tob.value;
          half = +v.slice(0, 2) < 12 ? 'AM' : 'PM';
          halfFor = +v.slice(0, 2) % 12 || 12;
          input.value = halfFor + ':' + v.slice(3, 5);
        }
        before = input.value;
        save();
        check();
      }
      return { input: input, show: show, finish: function () { tidy(); check(); }, partOf: partOf };
    })();

    /* ----- place of birth: chosen from a list (places.js), always written with its state: Anand, Gujarat -----
       A place that is not in the list is kept as typed, together with a town, tehsil or district near it.
       If the list cannot be loaded, whatever is typed is accepted. The visitor's own location is never asked for:
       people often order from somewhere other than where they were born. */
    var where = (function () {
      var input = el.pob, holder = input.closest('.ask'), SHOW = 30;
      var list = make('div', 'places');
      var known = {}, kept = null;           // text in the field -> { row, name }: name is set for a place we do not know, near row
      var lost = '', found = null, at = -1, options = [], turn = 0, broken = false, ready = false, pause = 0;
      list.id = 'pobList';
      list.hidden = true;
      input.parentNode.insertAdjacentElement('afterend', list);
      input.setAttribute('role', 'combobox');
      input.setAttribute('aria-autocomplete', 'list');
      input.setAttribute('aria-expanded', 'false');
      input.setAttribute('aria-controls', list.id);

      function full(r) { return Places.full(r, T.lang()); }
      function chosen() { return known[input.value.trim()] || null; }
      function valid() { input.setCustomValidity(!input.value.trim() || broken || chosen() ? '' : 'choose'); }
      function tell() { valid(); ['input', 'change'].forEach(function (t) { input.dispatchEvent(new Event(t, { bubbles: true })); }); }
      function load() {
        if (ready) { restore(); return; }
        // a very slow or broken connection must not stop anyone: then the place can simply be typed
        var late = setTimeout(function () { broken = true; close(); tell(); }, 15000);
        Places.load().then(function () { ready = true; broken = false; clearTimeout(late); valid(); restore(); if (document.activeElement === input) search(); },
          function () { clearTimeout(late); broken = true; close(); tell(); });
      }

      // what tells places of the same name apart
      function about(r) {
        var p = Places.parts(r, T.lang()), bits = [];
        if (p.kind === 'D') return T('District');
        if (p.kind === 'T') bits.push(T('Tehsil'));
        if (p.old) bits.push(T('Earlier {name}', { name: p.old }));
        if (p.tehsil) bits.push(T('Tehsil {name}', { name: p.tehsil }));
        if (p.district) bits.push(T('District {name}', { name: p.district }));
        return bits.join(', ');
      }
      function choose(r, name) {
        if (name) name = name.replace(/(^|\s)[a-z]/g, function (c) { return c.toUpperCase(); });
        var text = name ? T('{name} (near {place})', { name: name, place: full(r) }) : full(r);
        known[text] = { row: r, name: name || '' };
        lost = '';
        hint();
        input.value = text;
        close();
        tell();
        asks.go('name');
      }
      function close() { turn++; list.hidden = true; at = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
      function line(cls, text) { return list.appendChild(make('p', cls, text)); }
      function option(cls, main, small, act) {
        var o = list.appendChild(make('div', 'place ' + cls));
        o.id = 'place' + options.length;
        o.setAttribute('role', 'option');
        o.setAttribute('aria-selected', 'false');
        o.appendChild(make('strong', '', main));
        if (small) o.appendChild(make('span', '', small));
        o.addEventListener('click', act);
        options.push({ node: o, act: act });
      }
      function place(r, name) { option('', full(r), about(r), function () { choose(r, name); }); }
      function mark(i) {
        if (options[at]) options[at].node.setAttribute('aria-selected', 'false');
        at = i;
        options[i].node.setAttribute('aria-selected', 'true');
        options[i].node.scrollIntoView({ block: 'nearest' });
        input.setAttribute('aria-activedescendant', options[i].node.id);
      }
      function draw(res) {
        var name = input.value.split(',')[0].trim(), rows = res.rows;
        found = res;
        list.textContent = '';
        options = [];
        at = -1;
        input.removeAttribute('aria-activedescendant');
        list.setAttribute('role', 'listbox');
        list.setAttribute('aria-label', T('Place of birth'));
        if (lost) line('places-say', T('Which town, tehsil or district is \u201C{name}\u201D near?', { name: lost }));
        rows.slice(0, SHOW).forEach(function (r) { place(r, lost); });
        if (rows.length > SHOW) {
          var district = Places.parts(rows[SHOW], T.lang()).district;
          if (district) line('places-note', T('Many places have this name. Add the district after a comma, like {example}.', { example: name + ', ' + district }));
        }
        if (res.loading) line('places-note', T('Searching\u2026'));
        else if (!rows.length && name) {
          line('places-say', T('We could not find \u201C{name}\u201D.', { name: name }));
          if (!lost && res.around.length) {
            var village = input.value.trim().replace(/[,\s]+[^,\s]+$/, '');       // without the town after it
            line('places-note', T('We found this place near it:'));
            res.around.forEach(function (r) { place(r, village); });
          }
          if (res.close.length) {
            line('places-note', T('Did you mean one of these?'));
            res.close.forEach(function (r) { place(r, lost); });
          }
        }
        if (lost) option('places-other', T('Go back'), '', function () { input.value = lost; lost = ''; hint(); tell(); search(); });
        else if (!res.loading && name) option('places-other', T(rows.length ? 'My place is not here' : 'Choose a place near it'), '', function () {
          lost = name;
          input.value = '';
          hint();
          tell();
          search();
        });
        var a = line('places-credit', '').appendChild(make('a', '', T('Place names: GeoNames')));
        a.href = 'https://www.geonames.org/';
        a.target = '_blank';
        a.rel = 'noopener';
        a.tabIndex = -1;
        var opening = list.hidden;
        list.hidden = false;
        list.scrollTop = 0;
        if (opening) holder.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });      // room for the list, and clear of a phone's keyboard
        input.setAttribute('aria-expanded', 'true');
      }
      function hint() { input.placeholder = T(lost ? 'Nearest town, tehsil or district' : 'City, town or village'); }
      function search() {
        var v = input.value.trim(), none = { rows: [], close: [], around: [] };
        if (chosen() || broken) return close();
        var mine = ++turn;
        if (!v) return lost ? draw(none) : close();
        if (!ready) return draw({ rows: [], close: [], around: [], loading: true });
        Places.find(v, function (res) { if (mine === turn && document.activeElement === input) draw(res); });
      }
      input.addEventListener('input', function (e) {
        valid();
        clearTimeout(pause);
        if (e.isTrusted) { found = null; pause = setTimeout(search, 120); }       // not for the events sent by tell()
      });
      input.addEventListener('focus', function () {
        holder.classList.add('is-placing');
        load();
        search();
      });
      input.addEventListener('blur', function () {
        setTimeout(function () {
          if (document.activeElement === input) return;
          holder.classList.remove('is-placing');
          settle();
          close();
        }, 150);
      });
      // left without choosing: taken only if there is exactly one place of that name, so nothing is ever guessed
      function settle() {
        if (chosen() || lost || !found || found.loading) return;
        var v = Places.plain(input.value), same = found.rows.filter(function (r) { return r.plain === v || Places.plain(full(r)) === v; });
        if (v && same.length === 1) { known[full(same[0])] = { row: same[0], name: '' }; input.value = full(same[0]); tell(); }
      }
      input.addEventListener('keydown', function (e) {
        var open = !list.hidden && options.length;
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && open) {
          e.preventDefault();
          mark(at < 0 ? (e.key === 'ArrowDown' ? 0 : options.length - 1) : (at + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (open && at >= 0) options[at].act();
          else if (open && found && found.rows.length) mark(0);       // shows what Enter would take; the next Enter takes it
        } else if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
      });
      list.addEventListener('mousedown', function (e) { if (!e.target.closest('a')) e.preventDefault(); });       // the field keeps the keyboard
      form.addEventListener('reset', function () { lost = ''; found = kept = null; setTimeout(function () { hint(); valid(); }); });

      // the chosen place, for keep() below, and back again once the list of places is there
      function keepPlace() {
        var c = chosen();
        return c && ready ? { row: c.row, name: c.name, full: Places.full(c.row, 'en') } : kept;
      }
      function restore() {
        var k = kept;
        kept = null;
        try { if (!k || input.value.trim() || Places.full(k.row, 'en') !== k.full) return; } catch (e) { return; }     // the list has changed since
        var text = k.name ? T('{name} (near {place})', { name: k.name, place: full(k.row) }) : full(k.row);
        known[text] = { row: k.row, name: k.name };
        input.value = text;
        tell();
      }

      // in the language of the page
      function write() {
        var c = chosen();
        if (c) {
          var text = c.name ? T('{name} (near {place})', { name: c.name, place: full(c.row) }) : full(c.row);
          known[text] = c;
          input.value = text;
        }
        hint();
        valid();
        asks.update();
      }
      // for the order: a village also with its tehsil and district, as one state may hold several of the same name
      function text() {
        var c = chosen(), v = input.value.trim();
        if (!c) return broken ? v : '';
        return c.row.kind || c.row.country || c.row.size > 3 ? v : v + ' (' + about(c.row) + ')';
      }
      function said() {
        var c = chosen();
        if (!c) return '';
        if (c.name) return T('Born in {name}. The nearest place we found is {place}.', { name: c.name, place: full(c.row) });
        var small = c.row.kind === 'D' || c.row.country ? '' : about(c.row);
        return T('Born in {place}.', { place: full(c.row) }) + (small ? ' ' + small + (T.lang() === 'hi' ? '\u0964' : '.') : '');
      }
      return { load: load, write: write, keep: keepPlace, bring: function (k) { kept = k || null; }, text: text, said: said, finish: function () { settle(); valid(); close(); } };
    })();

    /* ----- one question after the other: date, time, place, then the name -----
       A question comes up once the one before it is answered, and stays. Each answer is repeated in plain words
       under its field, so a wrong date or a morning taken for an evening is seen at once. */
    var asks = (function () {
      var list = Array.prototype.slice.call(form.querySelectorAll('.ask'));
      function by(name) { return list.filter(function (a) { return a.dataset.ask === name; })[0]; }
      function answered(a) {
        var f = el[a.dataset.ask];
        return f.validity.valid && (!!f.value.trim() || (f === el.tob && el.tobUnsure.checked));
      }
      function say(name, text) { tell(by(name).querySelector('.said'), text); }
      function tell(p, text) {
        if (p.textContent === text) return;
        p.textContent = text;
        p.classList.remove('is-new');
        void p.offsetWidth;                                  // so the gleam starts again
        if (text) p.classList.add('is-new');
      }
      // a short answer to a choice: how soon the reply comes
      var speedSaid = el.speed[0].closest('.step-card').appendChild(make('p', 'said')), speedTapped = false;
      speedSaid.setAttribute('role', 'status');
      function replies() {
        var urgent = el.speed.value === 'urgent';
        tell(speedSaid, urgent ? T('We put you first. Your answer comes within 6 hours.') : speedTapped ? T('No hurry. Your answer comes within 48 hours.') : '');
      }
      document.addEventListener('change', function (e) {
        if (e.target.name === 'speed') speedTapped = true;
        if (e.target.name === 'speed') replies();
      });
      function dayText(options) { return new Date(el.dob.value + 'T00:00').toLocaleDateString(T.locale(), options); }
      function update() {
        for (var i = 0, open = true; i < list.length; i++) {
          if (open) list[i].classList.add('is-asked');
          if (!answered(list[i])) open = false;
        }
        var date = answered(by('dob')), time = el.tob.value, line = '';
        say('dob', date ? T('You chose {date}, a {day}.', { date: dayText({ day: 'numeric', month: 'long', year: 'numeric' }), day: dayText({ weekday: 'long' }) }) : '');
        if (time) {
          var h = +time.slice(0, 2), part = typed.partOf(h);
          line = T(part === 'Night' ? 'Born at night, at {time}.' : 'Born in the ' + part.toLowerCase() + ', at {time}.', { time: (h % 12 || 12) + ':' + time.slice(3, 5) });
          if (h < 4 && date) line += ' ' + T('This is after midnight, so the date had already changed to {date}.', { date: dayText({ day: 'numeric', month: 'long' }) });
        }
        say('tob', line || (el.tobUnsure.checked ? T("That's all right. You can leave the time empty.") : ''));
        say('pob', where.said());
        replies();
      }
      // after a choice by tap: on to the next question, if it is still open
      function go(name) {
        update();
        var a = by(name);
        if (!a.classList.contains('is-asked') || answered(a) || a.closest('.review-edit')) return;
        (name === 'tob' ? typed.input : el[name]).focus({ preventScroll: true });
        setTimeout(function () { a.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, 60);
      }
      form.addEventListener('input', update);
      form.addEventListener('change', update);
      form.addEventListener('reset', function () { speedTapped = false; setTimeout(update); });
      window.addEventListener('inkarmiq:lang', function () { setTimeout(update); });
      return { go: go, update: update, reset: function () { list.forEach(function (a) { a.classList.remove('is-asked'); }); update(); } };
    })();

    /* ----- the Kundli that draws itself (V1.4) -----
       A North Indian chart beside the fields. Each birth detail adds a part: name = the square, date = the diagonals,
       time = the inner diamond, place = the house numbers and the sun. Each question's area of life tints its house.
       Nothing is calculated, so no planets are shown: a planet in a house is a claim about the person. The numbers are
       the houses (1 at the top, then anticlockwise), the same in every chart, and the sun sits in the middle, in no house.
       Under it, everything else the visitor has filled in so far, so the panel becomes a summary of the order.
       Screens too narrow for it do without the chart. */
    // the questions as lines of text, each with its area of life under it
    function questionLines() {
      var lines = [];
      questions().forEach(function (q, i) {
        if (q.text) lines.push((extras.length ? i + 1 + '. ' : '') + q.text);
        if (q.area) lines.push(make('div', 'q-tag', T(q.area)));
      });
      return lines;
    }
    // date, time and place of birth as the visitor reads them: [label, text], the text empty until it is filled in
    function birthInfo() {
      var date = el.dob.validity.valid && el.dob.value >= '1900' ? el.dob.value : '', time = el.tob.value, h = +time.slice(0, 2);
      return {
        date: ['Date of birth', date ? new Date(date + 'T00:00').toLocaleDateString(T.locale(), { day: 'numeric', month: 'long', year: 'numeric' }) : ''],
        time: ['Time of birth', !time ? (el.tobUnsure.checked ? T('Not certain') : '')
          : T.lang() === 'hi' ? T(typed.partOf(h)) + ' ' + (h % 12 || 12) + ':' + time.slice(3, 5) + ' बजे'
          : new Date('2000-01-01T' + time).toLocaleTimeString(T.locale(), { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()],
        place: ['Place of birth', where.text()]
      };
    }
    var kundli = (function () {
      var HOUSES = {
        1: '120 10 175 65 120 120 65 65', 2: '10 10 120 10 65 65', 4: '65 65 120 120 65 175 10 120', 5: '10 120 65 175 10 230',
        7: '120 120 175 175 120 230 65 175', 10: '175 65 230 120 175 175 120 120', 12: '230 10 175 65 120 10'
      };
      var AREAS = { 'Career / Job': 10, 'Business': 7, 'Marriage': 7, 'Relationships': 7, 'Children': 5, 'Money': 2, 'Education': 4, 'Home & property': 4, 'Abroad': 12, 'Life in general': 1 };
      var NUMBERS = [[120, 65], [65, 28], [28, 65], [65, 120], [28, 175], [65, 212], [120, 175], [175, 212], [212, 175], [175, 120], [212, 65], [175, 28]];     // middle of each house
      var LINES = [['square', 'M10 10H230V230H10Z'], ['cross', 'M10 10 230 230M230 10 10 230'], ['diamond', 'M120 10 230 120 120 230 10 120Z']];
      function build(cls) {
        var card = make('div', 'kundli ' + cls), svg = '<svg viewBox="9 9 222 222">';
        for (var k in HOUSES) svg += '<polygon class="k-house" data-house="' + k + '" points="' + HOUSES[k] + '"/>';
        LINES.forEach(function (l) { svg += '<path class="k-ghost" d="' + l[1] + '"/>'; });
        LINES.forEach(function (l) { svg += '<path class="k-line k-' + l[0] + '" pathLength="1" d="' + l[1] + '"/>'; });
        NUMBERS.forEach(function (p, i) { svg += '<text class="k-number" style="--i:' + i + '" x="' + p[0] + '" y="' + p[1] + '" dy="0.36em">' + (i + 1) + '</text>'; });
        svg += '<g class="k-sun is-done"><circle class="k-clear" cx="120" cy="120" r="23"/><g transform="translate(98 98) scale(1.1)">' + document.querySelector('.step-sun').innerHTML + '</g></g></svg>';
        card.innerHTML = svg;
        card.setAttribute('aria-hidden', 'true');       // it only repeats what is in the fields
        card.appendChild(make('p', 'k-note'));
        card.appendChild(make('p', 'k-name'));
        var birth = card.appendChild(make('dl', 'k-details k-birth'));
        ['date', 'time', 'place'].forEach(function (p) {
          var d = birth.appendChild(make('div', 'k-' + p));
          d.hidden = true;
          d.appendChild(make('dt'));
          d.appendChild(make('dd'));
        });
        return card;
      }
      // a panel inside the form, divided from the fields by a line; there is no room for it on small screens
      var side = build('kundli-side');
      $('consultBody').after(side);
      side.tabIndex = -1;                                 // it can scroll, but there is nothing in it to reach
      var details = make('dl', 'k-details');              // the review screen lists these itself
      side.appendChild(details);
      var rows = ['question', 'answer', 'note', 'send'].map(function () {
        var d = make('div');
        d.hidden = true;
        d.appendChild(make('dt'));
        d.appendChild(make('dd'));
        return details.appendChild(d);
      });
      function detail(i, label, lines) {
        var d = rows[i], dd = d.lastChild, fresh = d.hidden && lines.length;
        d.hidden = !lines.length;
        d.firstChild.textContent = T(label);
        dd.textContent = '';
        lines.forEach(function (l) { dd.appendChild(l.nodeType ? l : make('div', '', l)); });
        if (fresh) side.scrollTo({ top: side.scrollHeight, behavior: 'smooth' });
      }
      function showDetails() {
        var ask = mode === 'question', q = el.question.value.trim();
        detail(0, extras.length ? 'Questions' : 'Question', ask ? questionLines() : []);
        detail(1, 'Answer', ask && q ? [T(el.speed.value === 'urgent' ? 'Urgent, within 6 hours' : 'Standard, within 48 hours')] : []);
        detail(2, 'Your note', !ask && el.note.value.trim() ? [el.note.value.trim()] : []);
        detail(3, 'Send to', ask ? [el.phone.value.trim(), el.email.value.trim()].filter(Boolean) : []);
      }

      function update() {
        var name = el.name.value.trim(), date = el.dob.validity.valid && el.dob.value >= '1900' ? el.dob.value : '', time = el.tob.value;
        var birth = birthInfo();
        var place = where.text(), timeDone = !!time || el.tobUnsure.checked;
        showDetails();
        var houses = mode !== 'question' ? [] : questions().map(function (q) { return AREAS[q.area]; });
        [side].forEach(function (card) {
          var c = card.classList;
          c.toggle('has-name', !!name);
          c.toggle('has-date', !!date);
          c.toggle('has-time', timeDone);
          c.toggle('has-place', !!place);
          c.toggle('is-alive', !!(name && date && timeDone && place));
          card.querySelector('.k-name').textContent = name;
          card.querySelector('.k-note').textContent = place ? T('Numbers mark the 12 houses.') : '';
          for (var part in birth) {
            var d = card.querySelector('.k-' + part);
            d.hidden = !birth[part][1];
            d.firstChild.textContent = T(birth[part][0]);
            d.lastChild.textContent = birth[part][1];
          }
          Array.prototype.forEach.call(card.querySelectorAll('.k-house'), function (p) { p.classList.toggle('is-on', houses.indexOf(+p.dataset.house) >= 0); });
        });
      }
      form.addEventListener('input', update);
      form.addEventListener('change', update);
      form.addEventListener('click', function () { setTimeout(update); });      // suggestions change fields too
      form.addEventListener('reset', function () { setTimeout(update); });
      return { update: update };
    })();

    /* ----- review ----- */
    var done = $('consultDone');
    function showForm() { endEdit(); review.hidden = done.hidden = $('consultSign').hidden = $('consultMine').hidden = true; form.hidden = false; }
    // V1.4: the order under headings, in the order the form asked for it
    Array.prototype.forEach.call(form.querySelectorAll('.title-icon'), function (icon) { review.querySelector('.consult-head').appendChild(icon.cloneNode(true)); });
    function showSheet() {
      var sheet = $('reviewSheet'), birth = birthInfo(), ask = mode === 'question', many = extras.length > 0;
      sheet.textContent = '';
      review.dataset.mode = mode;
      // a title with an Edit button at its right end (icon: Lucide pencil), and what it holds below
      function section(key, title) {
        var s = sheet.appendChild(make('section', 'review-part')), head = s.appendChild(make('div', 'part-head')), b = make('button', 'edit-link');
        head.appendChild(make('h3', '', T(title)));
        b.type = 'button';
        b.dataset.edit = key;
        b.setAttribute('aria-label', T('Edit') + ': ' + T(title));
        b.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/></svg>';
        b.appendChild(make('span', '', T('Edit')));
        head.appendChild(b);
        var place = s.appendChild(make('div'));
        b.addEventListener('click', function () { startEdit(key, place); });
        return place;
      }
      function facts(key, title, list) {
        var dl = section(key, title).appendChild(make('dl', 'facts'));
        list.forEach(function (f) {
          if (!f) return;
          var d = dl.appendChild(make('div', f[2] ? 'whole' : ''));      // a row of its own
          d.appendChild(make('dt', '', T(f[0])));
          d.appendChild(make('dd', f[1] ? '' : 'none', f[1] || T('Not added')));
        });
      }
      facts('birth', 'Birth details', [['Name', el.name.value.trim()], birth.place, birth.date,
        [birth.time[0], birth.time[1] + (el.tob.value && el.tobUnsure.checked ? ' \u00B7 ' + T('Not certain') : '')]]);
      if (ask) {
        var list = section('question', many ? 'Your questions' : 'Your question').appendChild(make(many ? 'ol' : 'div', 'asked'));
        questions().forEach(function (q) {
          var item = list.appendChild(make(many ? 'li' : 'div'));
          item.appendChild(make('p', '', q.text));
          item.appendChild(make('small', '', T(q.area || 'Life in general')));
        });
      } else {
        var note = el.note.value.trim();
        section('note', 'Your note').appendChild(make('p', 'note-text' + (note ? '' : ' none'), note || T('Not added')));
      }
      facts('delivery', 'Delivery', [
        ask && ['Answer', T(el.speed.value === 'urgent' ? 'Urgent, within 6 hours' : 'Standard, within 48 hours'), true],
        ['WhatsApp number', el.phone.value.trim()], ['Email', el.email.value.trim()]
      ]);
    }

    /* ----- editing on the review screen (V1.4) -----
       The form's own fields are moved here while they are edited and put back afterwards, so checks, codes, the date
       picker and prices work exactly as in the form. The form attribute keeps them part of the form meanwhile. */
    var editing = null;                 // { key, parts: [{ node, home }], box, old }
    Array.prototype.forEach.call(form.querySelectorAll('input, textarea'), function (f) { f.setAttribute('form', form.id); });
    function partsOf(key) {
      function card(f) { return f.closest('.step-card'); }
      return key === 'birth' ? [card(el.name)] : key === 'question' ? [card(el.question)] : key === 'note' ? [el.note]
        : mode === 'question' ? [card(el.speed[0]), card(el.phone)] : [card(el.phone)];
    }
    function fire(f) { ['input', 'change'].forEach(function (t) { f.dispatchEvent(new Event(t, { bubbles: true })); }); }
    function startEdit(key, place) {
      if (editing || paying) return;
      var box = make('div', 'consult-form step review-edit');
      place.textContent = '';
      place.appendChild(box);                         // first, as fields outside the page do not count as part of the form
      editing = { key: key, box: box, parts: partsOf(key).map(function (node) {
        var home = document.createComment('being edited');
        node.before(home);
        box.appendChild(node);
        return { node: node, home: home };
      }) };
      editing.old = key === 'question' ? questions() : fields(box).map(function (f) { return { field: f, value: f.value, checked: f.checked }; });
      var row = box.appendChild(make('div', 'edit-actions'));
      [['Save', 'btn-primary', saveEdit], ['Cancel', 'btn-ghost', cancelEdit]].forEach(function (a) {
        var b = row.appendChild(make('button', 'btn ' + a[1], T(a[0])));
        b.type = 'button';
        b.addEventListener('click', a[2]);
      });
      review.classList.add('is-editing');
      $('reviewPay').disabled = true;                 // save or cancel first
      if (key === 'birth') typed.show();
      if (key === 'delivery') showCodes();
      (key === 'birth' ? el.dob : key === 'question' ? el.question : key === 'note' ? el.note : mode === 'question' ? box.querySelector(':checked') : el.phone).focus({ preventScroll: true });
      place.parentNode.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    // the fields go back to their place in the form
    function endEdit() {
      if (!editing) return;
      editing.parts.forEach(function (p) { p.home.replaceWith(p.node); });
      editing = null;
      review.classList.remove('is-editing');
      $('reviewPay').disabled = false;
    }
    function finishEdit() {
      var key = editing.key;
      endEdit();
      if (key === 'birth' && window.Identity.me()) people.save();
      showReview(true);
      review.querySelector('[data-edit="' + key + '"]').focus({ preventScroll: true });
    }
    function saveEdit() {
      if (editing.key === 'question' && unread().length) { readAll().then(function (ok) { if (ok && editing) saveEdit(); }); return; }
      var box = editing.box, key = editing.key;
      Array.prototype.forEach.call(box.querySelectorAll('input[type="text"], textarea'), function (f) { if (!f.value.trim()) f.value = ''; });
      if (key === 'question') checkAll();
      if (key === 'birth') { typed.finish(); where.finish(); }
      showCodes();
      box.classList.add('checked');                   // shows what is still missing
      var bad = box.querySelector(':is(input, textarea):invalid');
      if (!bad) return finishEdit();
      var unsent = codes.filter(function (c) { return c.input === bad && !c.send.hidden; })[0];     // its code was not asked for yet
      (unsent ? unsent.send : bad === el.tob ? typed.input : bad).focus({ preventScroll: true });
      (bad.closest('.q-block, .field, .otp') || bad).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function undoEdit() {
      var old = editing.old;
      if (editing.key === 'question') {
        clearQuestions();
        el.question.value = old[0].text;
        old.slice(1).forEach(function (q) { addQuestion(q.text); });
        showQuestions();
        return;
      }
      if (editing.key === 'birth') { typed.input.value = ''; fire(typed.input); }
      old.forEach(function (o) {
        if (o.field === typed.input) return;          // follows the time itself
        o.field.value = o.value;
        o.field.checked = o.checked;
        if (o.field.type !== 'radio' || o.checked) fire(o.field);
      });
      if (editing.key === 'birth') typed.show();
      showCodes();
    }
    function cancelEdit() { undoEdit(); finishEdit(); }
    $('reviewSheet').addEventListener('keydown', function (e) {
      if (!editing) return;
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.picker[open], .pcal.is-open')) { e.preventDefault(); cancelEdit(); }
      else if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); saveEdit(); }
    });
    dialog.addEventListener('close', function () { if (editing) { undoEdit(); endEdit(); } });    // closed halfway: nothing changes

    function showReview(again) {                 // again: after an edit, so stay where we are
      showSheet();
      var dl = $('summary'), p = price();
      dl.textContent = '';
      function row(label, value) {
        var d = make('div'), dd = make('dd');
        d.appendChild(make('dt', '', T(label)));
        [].concat(value).forEach(function (v) { dd.appendChild(v.nodeType ? v : make('div', '', v)); });
        d.appendChild(dd); dl.appendChild(d);
      }
      var born = new Date(el.dob.value + 'T00:00').toLocaleDateString(T.locale(), { day: 'numeric', month: 'long', year: 'numeric' });
      var time = '';
      if (el.tob.value) time = new Date('2000-01-01T' + el.tob.value).toLocaleTimeString(T.locale(), { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
      row('Name', el.name.value.trim());
      row('Born', [born + (time ? ', ' + time : ''), where.text()].concat(el.tobUnsure.checked ? T('Exact time not certain') : []));
      if (mode === 'question') {
        row(extras.length ? 'Questions' : 'Question', questionLines());
        row('Answer', T(el.speed.value === 'urgent' ? 'Urgent, within 6 hours' : 'Standard, within 48 hours'));
      } else if (el.note.value.trim()) row('Your note', el.note.value.trim());
      row('Send to', [el.phone.value.trim(), el.email.value.trim()].filter(Boolean));
      row('Total', rupees(p.total));

      $('reviewTitle').textContent = T(mode === 'question' && extras.length ? 'Your questions are ready' : COPY[mode].ready);
      $('gets').textContent = '';
      COPY[mode].gets.forEach(function (g) { $('gets').appendChild(make('li', '', T(g))); });
      if (accordion()) $('gets').appendChild(make('li', 'info', T('Astrology is guidance, not a guarantee.')));
      showPay();
      $('payPromise').hidden = mode !== 'question';      // the refund promise is for questions
      $('payPromise').textContent = T('Answer within {n} hours. If we\u2019re late, you get a full refund automatically.', { n: hours() });
      kundli.update();
      form.hidden = true;
      review.hidden = false;
      if (again) return;
      review.querySelector('.consult-body').scrollTop = 0;
      $(accordion() ? 'reviewTitle' : 'reviewBack').focus();
    }

    /* ----- payment and confirmation (simulated: replace pay() with Razorpay checkout) ----- */
    var paying = 0;
    function hours() { return el.speed.value === 'urgent' ? 6 : 48; }
    function pay() {
      if (paying) return;
      var button = $('reviewPay');
      $('payLabel').textContent = T('Processing\u2026');
      button.disabled = $('reviewBack').disabled = true;
      paying = setTimeout(function () { stopPaying(); showDone(); }, 1400);
    }
    function stopPaying() {
      clearTimeout(paying);
      paying = 0;
      $('reviewPay').disabled = $('reviewBack').disabled = false;
    }
    function showDone() {
      tap.done();
      var asked = mode === 'question', two = asked && extras.length > 0, first = el.name.value.trim().split(/\s+/)[0];
      orderedBy = el.name.value.trim();
      $('doneTitle').textContent = T(asked ? 'Thank you, {name}' : '{name}\u2019s Kundali is ready', { name: first });
      doneLabels();
      var text = $('doneText');
      text.textContent = '';
      if (asked) {
        var due = new Date(Date.now() + hours() * 3600000);
        questions().slice().reverse().forEach(function (q) { window.Identity.addQuestion({ text: q.text, who: orderedBy, asked: Date.now(), due: due.getTime() }); });
        var line = T(sentTo(two ? 'Your answers will reach you by {when}, on WhatsApp and email.' : 'Your answer will reach you by {when}, on WhatsApp and email.')).split('{when}');
        text.append(line[0], make('strong', '', due.toLocaleDateString(T.locale(), { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' +
          due.toLocaleTimeString(T.locale(), { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()), line[1]);
      } else text.append(T('It is saved in My Kundali, free. Come back to it any time.'));
      // one question as a quote; several as a numbered list, each on its own line
      $('doneOrder').textContent = two ? '' : asked ? '\u201C' + el.question.value.trim() + '\u201D' : el.name.value.trim();
      if (two) {
        var asking = $('doneOrder').appendChild(make('ol', 'done-questions'));
        questions().forEach(function (q) { asking.appendChild(make('li', '', q.text)); });
      }
      $('doneTrack').textContent = '';
      (!asked ? ['Saved in My Kundali'] : [(two ? 'Questions' : 'Question') + ' received \u00B7 {price}', 'Building your chart',
        'Reading and review', (two ? 'Answers' : 'Answer') + sentTo(' sent on WhatsApp and email')]).forEach(function (t, i) {
        var li = make('li', i === 0 ? 'past' : i === 1 ? 'now' : '', T(t, { price: rupees(price().total) }));
        if (i === 1) li.setAttribute('aria-current', 'step');
        // V1.4's circle: dashed while waiting, dashed orange and turning for the current step, filled with a tick once done
        li.insertAdjacentHTML('afterbegin', '<svg class="mark v14-only" viewBox="0 0 18 18" fill="none" aria-hidden="true">' + (i === 0
          ? '<circle class="ripple" cx="9" cy="9" r="9"/><circle cx="9" cy="9" r="9"/><path pathLength="1" d="M5.2 9.3 7.8 11.8 13 6.4"/>' : '<circle cx="9" cy="9" r="8" pathLength="20"/>') + '</svg>');
        $('doneTrack').appendChild(li);
      });
      form.hidden = review.hidden = true;
      done.hidden = false;
      done.querySelector('.consult-body').scrollTop = 0;
      // V1.4's success animation (styles.css) starts in the middle of the box: how far that is from the tick's own place
      var tick = done.querySelector('.past .mark'), a = tick.getBoundingClientRect(), b = done.querySelector('.done-card').getBoundingClientRect();
      tick.style.setProperty('--from-x', b.left + b.width / 2 - a.left - a.width / 2 + 'px');
      tick.style.setProperty('--from-y', b.top + b.height / 2 - a.top - a.height / 2 + 'px');
      $('doneTitle').focus();
    }
    function doneLabels() {
      var asked = mode === 'question';
      $('doneAgain').textContent = T(asked ? 'Ask a new question' : 'Create another');
      $('doneClose').textContent = T(asked ? 'Done' : 'Open Kundali');
    }
    window.addEventListener('inkarmiq:lang', function () { if (!done.hidden) doneLabels(); });
    // a finished order clears the form, consent included
    function clearForm() {
      form.reset();
      form.classList.remove('checked');
      el.dob.setCustomValidity('');
      el.dob.parentNode.querySelector('.field-error').textContent = T(MESSAGES.dob);
      el.tob.required = true;
      clearQuestions();
      picked = '';
    }
    $('reviewPay').addEventListener('click', pay);
    $('doneClose').addEventListener('click', function () {
      close();
      if (accordion()) setTimeout(openReading, 450);          // the Kundli comes up once the form has slid away
    });

    /* ----- the finished Kundli (V1.4 and V1.5): after Done, or Ctrl+K / Cmd+K from anywhere ----- */
    var reading = $('reading');
    function openReading() {
      if (reading.open) return;
      reading.showModal();
      showName();
      $('readingBody').scrollTop = 0;
      $('readingTitle').focus();
    }
    function closeReading() { reading.close(); viewing = ''; }
    reading.addEventListener('cancel', function () { viewing = ''; });
    // the cover's chakra is the hero's own, without its ink texture (that would turn into a picture in the PDF)
    var ring = document.querySelector('.chakra-ring').cloneNode(true);
    ring.querySelector('defs').remove();
    Array.prototype.forEach.call(ring.querySelectorAll('[filter]'), function (g) { g.removeAttribute('filter'); });
    $('coverWheel').appendChild(ring);
    var pages = reading.querySelectorAll('.r-page');
    $('readingBody').addEventListener('scroll', function () {
      var at = 0, half = this.scrollTop + this.clientHeight / 2;
      Array.prototype.forEach.call(pages, function (p, i) { if (p.offsetTop <= half) at = i; });
      if (this.scrollTop + this.clientHeight >= this.scrollHeight - 4) at = pages.length - 1;
      $('readingCount').textContent = Math.min(at, pages.length - 1) + 1 + ' / ' + pages.length;
    });
    $('readingClose').addEventListener('click', closeReading);
    reading.addEventListener('mousedown', function (e) { if (e.target === reading) closeReading(); });   // press outside
    $('readingAsk').addEventListener('click', function () {
      closeReading();
      if (!dialog.open) setTimeout(function () { $('askQuestion14').click(); }, 450);   // else the form is still open behind it
      else if (!$('consultMine').hidden) begin('question');
    });
    document.addEventListener('keydown', function (e) {
      if (!accordion() || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || (e.code !== 'KeyK' && e.key.toLowerCase() !== 'k')) return;
      e.preventDefault();                                     // browsers use it for their search bar
      if (e.repeat) return;
      if (reading.open) closeReading(); else openReading();
    });
    /* the name on the cover: whoever ordered last, or is filling in the form now; else the sample's */
    var orderedBy = '';
    var viewing = '';                   // a Kundali opened from My Kundali
    function readerName() { var a = window.Identity.me(); return (viewing || el.name.value.trim() || orderedBy || a && a.people[0] && a.people[0].name || '').replace(/\s+/g, ' ') || T('Ankit ji'); }
    function nameFont(px) { return '600 ' + px + 'px "Merriweather", "Tiro Devanagari Hindi", "Noto Sans Devanagari", Georgia, serif'; }
    // one line: 1.4em, smaller for a long name, and cut with dots only when it is extremely long. The page is 24.4em wide.
    function nameFit() {
      var c = document.createElement('canvas').getContext('2d'), text = readerName();
      c.font = nameFont(100);
      var size = Math.min(1.4, 20 / (c.measureText(text).width / 100));
      if (size < 0.8) {
        size = 0.8;
        var letters = Array.from(text);
        while (letters.length > 1 && c.measureText(letters.join('') + '\u2026').width / 100 * size > 20) letters.pop();
        text = letters.join('') + '\u2026';
      }
      return { text: text, size: size };
    }
    function showName() {
      var fit = nameFit(), line = $('coverName');
      line.textContent = fit.text;
      line.style.fontSize = fit.size + 'em';
      line.style.lineHeight = 2.03 / fit.size;               // the same height for every name, so nothing else on the cover moves
    }

    /* the download: the ready-made PDF (its cover has no name) with the name added in this browser; the name is sent nowhere.
       PDFs allow changes to be appended at the end: a picture of the name, and the first page again, now using it. */
    function bytes(text) { var b = new Uint8Array(text.length); for (var i = 0; i < b.length; i++) b[i] = text.charCodeAt(i) & 255; return b; }
    function namedPdf(file) {
      var fit = nameFit(), page = pages[0].getBoundingClientRect(), line = $('coverName').getBoundingClientRect();
      var middle = (line.top + line.height / 2 - page.top) / page.height;
      return document.fonts.load(nameFont(40), fit.text).then(function () {
        // drawn large (about 600 dots an inch) and kept as shades of ink, so it prints sharply on the background
        var canvas = document.createElement('canvas'), c = canvas.getContext('2d'), px = 100 * fit.size;
        c.font = nameFont(px);
        var w = canvas.width = Math.ceil(c.measureText(fit.text).width + px * 0.4), hgt = canvas.height = Math.ceil(px * 2);
        c.font = nameFont(px);
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        c.fillText(fit.text, w / 2, hgt / 2 + px * 0.36);
        var pic = c.getImageData(0, 0, w, hgt).data, ink = new Uint8Array(w * hgt);
        for (var i = 0; i < ink.length; i++) ink[i] = pic[i * 4 + 3];
        var old = '', step = 32768;
        for (var k = 0; k < file.length; k += step) old += String.fromCharCode.apply(null, file.subarray(k, k + step));
        var first = /\/Kids \[(\d+) 0 R/.exec(old)[1];
        var from = old.indexOf('\n' + first + ' 0 obj') + 1, pageObj = old.slice(from, old.indexOf('endobj', from) + 6);
        var size = +/\/Size (\d+)/.exec(old)[1], root = /\/Root (\d+ 0 R)/.exec(old)[1], prev = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(old)[1];
        var box = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(pageObj), high = +box[2], unit = high * 0.75 / 24.4 / 100;      // points for one dot
        var wide = w * unit, tall = hgt * unit, x = high * 0.375 - wide / 2, y = high * (1 - middle) - tall / 2;
        var draw = 'Q q ' + [wide, 0, 0, tall, x, y].map(function (n) { return n.toFixed(3); }).join(' ') + ' cm /InkName Do Q';
        var changed = pageObj.replace('/XObject <<', '/XObject <</InkName ' + size + ' 0 R ')
          .replace(/\/Contents (\d+ 0 R)/, '/Contents [' + (size + 2) + ' 0 R $1 ' + (size + 3) + ' 0 R]');
        if (changed.indexOf('/InkName') < 0 || changed.indexOf('/Contents [') < 0) throw new Error('unexpected PDF');
        var parts = [file], length = file.length, places = [];
        function add(part) { var b = typeof part === 'string' ? bytes(part) : part; parts.push(b); length += b.length; }
        function object(n, body, data) {
          places.push([+n, length]);
          add(n + ' 0 obj\n' + body);
          if (data) { add('\nstream\n'); add(data); add('\nendstream'); }
          add('\nendobj\n');
        }
        add('\n');
        places.push([+first, length]);
        add(changed + '\n');
        object(size, '<</Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask ' + (size + 1) + ' 0 R /Length 3>>', new Uint8Array([56, 52, 49]));
        object(size + 1, '<</Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + hgt + ' /ColorSpace /DeviceGray /BitsPerComponent 8 /Length ' + ink.length + '>>', ink);
        object(size + 2, '<</Length 1>>', bytes('q'));
        object(size + 3, '<</Length ' + draw.length + '>>', bytes(draw));
        var table = length;
        add('xref\n' + places.map(function (p) { return p[0] + ' 1\n' + ('000000000' + p[1]).slice(-10) + ' 00000 n \n'; }).join('') +
          'trailer\n<</Size ' + (size + 4) + ' /Root ' + root + ' /Prev ' + prev + '>>\nstartxref\n' + table + '\n%%EOF\n');
        return new Blob(parts, { type: 'application/pdf' });
      });
    }
    $('readingSave').addEventListener('click', function (e) {
      if (this.dataset.ready) return;                         // the second, real click below
      e.preventDefault();
      var link = this, plain = link.href;
      if (link.getAttribute('aria-busy')) return;
      link.setAttribute('aria-busy', 'true');
      function save(address) {
        link.href = address;
        link.dataset.ready = '1';
        link.click();
        delete link.dataset.ready;
        link.href = plain;
        link.removeAttribute('aria-busy');
      }
      fetch(plain).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(function (b) { return namedPdf(new Uint8Array(b)); })
        .then(function (pdf) { var u = URL.createObjectURL(pdf); save(u); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); })
        .catch(function () { save(plain); });                 // still the report, only without the name
    });
    function showPlanets() {
      $('readingSave').href = 'assets/inkarmiq-kundali-' + T.lang() + '.pdf';
      showName();
      Array.prototype.forEach.call(reading.querySelectorAll('[data-hi]'), function (t) {
        if (!t.dataset.en) t.dataset.en = t.textContent;
        t.textContent = T.lang() === 'hi' ? t.dataset.hi : t.dataset.en;
      });
    }
    window.addEventListener('inkarmiq:lang', showPlanets);
    showPlanets();
    $('doneAgain').addEventListener('click', function () { var which = mode; clearForm(); swap(function () { begin(which); }); });
    dialog.addEventListener('close', function () {
      stopPaying();
      // V1.4 slides the sheet away, so wait until it is gone before emptying it
      setTimeout(function () { if (!dialog.open && !done.hidden) { clearForm(); showForm(); } }, 600);
    });

    /* ----- open, close, continue ----- */
    function open(button, which) {
      if (!button) return;
      button.addEventListener('click', function (e) {
        e.preventDefault();
        opener = button;
        if (!done.hidden) clearForm();
        enter(which);
      });
    }
    // every way in: known visitors go straight on, others sign in first and then arrive at the same place
    function enter(which, person) {
      if (window.Identity.me()) go(which, person); else sign.show(which);
      if (dialog.open) return;
      if (inCard) window.scrollTo(0, 0);
      dialog.showModal();
      $(!$('consultSign').hidden ? 'signTitle' : !$('consultMine').hidden ? 'mineTitle' : accordion() ? 'sheetTitle' : 'consultTitle').focus();   // start at the title, so no button opens with a focus ring
    }
    function go(which, person) {
      if (which === 'mine' && window.Identity.me().people.length) mine.show(); else begin(which === 'mine' ? 'kundali' : which, person);
    }
    // the form, with whatever is known about the person already filled in
    function begin(which, person) {
      showForm();
      setMode(which);
      if (accordion()) typed.show();
      people.start(person);
      where.load();
      resetSteps();
      people.fold();
      kundli.update();
      if (dialog.open) $(accordion() ? 'sheetTitle' : 'consultTitle').focus();
    }
    // one screen fades into the next while the container changes its size
    function swap(change) {
      if (!dialog.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
      dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' }).onfinish = function () {
        change();
        this.cancel();
        dialog.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: 850, easing: 'ease-out' });
      };
    }

    /* ----- the people in the account ----- */
    var picked = '';                    // whose birth details are in the form: an id, or '' for somebody new
    function placeName(p) {
      try { if (p.place) return p.place.name || Places.full(p.place.row, T.lang()); } catch (e) {}
      return p.place && p.place.full || p.pob || '';
    }
    function badge(cls, account) {      // a round picture, or the first letter
      var b = make('span', 'badge ' + (cls || ''));
      if (account.photo) {
        var img = b.appendChild(make('img'));
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.onerror = function () { b.textContent = Array.from(account.name || account.email)[0].toUpperCase(); };
        img.src = account.photo;
      } else b.textContent = Array.from(account.name || account.email)[0].toUpperCase();
      return b;
    }
    var people = (function () {
      var box = $('people');
      var asking = false;               // a new Kundali: first choose the member, then the form follows
      function all() { var a = window.Identity.me(); return a ? a.people : []; }
      function find(id) { return all().filter(function (p) { return p.id === id; })[0]; }
      function put(p) {                 // p: a person, or null for empty fields
        picked = p ? p.id : '';
        el.name.value = p ? p.name : '';
        el.dob.value = p ? p.dob : '';
        el.tob.value = p ? p.tob : '';
        el.tobUnsure.checked = !!(p && p.unsure);
        el.pob.value = p && !p.place ? p.pob || '' : '';
        typed.input.value = '';
        if (el.tob.value) typed.show(); else fire(typed.input);
        where.bring(p && p.place);
        ['name', 'dob', 'pob', 'tobUnsure'].forEach(function (n) { fire(el[n]); });
        where.load();
      }
      // fills in the account's address, and the birth details of the person asked for, or of the one it is most likely about
      function start(person) {
        asking = false;
        var a = window.Identity.me();
        if (a && !el.email.value.trim() && !el.phone.value.trim()) { el.email.value = a.email; fire(el.email); }
        if (person !== undefined) put(person);
        else {
          var typedIn = el.dob.value || el.tob.value || el.pob.value || el.name.value;
          var has = mode === 'kundali' && find(picked) && find(picked).kundali;
          if (!typedIn || has || mode === 'kundali' && picked) {
            asking = mode === 'kundali' && all().length > 0;
            put(asking ? null : all()[0] || null);
          }
        }
        if (a && !all().length && !el.name.value && a.name) { el.name.value = a.name; fire(el.name); }
        draw();
      }
      // birth details that are known stay closed, so the first thing to do is the question
      function fold() {
        if (!find(picked) || !find(picked).place || !accordion()) return;      // saved without a place from the list: that has to be chosen first
        setStep(allSteps[0], false);
        markSuns();
      }
      function draw() {
        box.textContent = '';
        box.hidden = !all().length;
        if (box.hidden) { form.removeAttribute('data-choose'); return; }
        box.appendChild(make('p', 'people-label', T(mode === 'question' ? 'Who is this question for?' : 'Whose Kundali is this?'))).id = 'peopleLabel';
        form.toggleAttribute('data-choose', asking);
        all().concat(null).forEach(function (p) {
          var b = box.appendChild(make('button', 'person' + (p ? '' : ' is-new'))), on = !asking && picked === (p ? p.id : ''), words;
          if (p) b.appendChild(badge('', p));
          else b.insertAdjacentHTML('beforeend', '<span class="badge"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></span>');
          words = b.appendChild(make('span', 'person-name', p ? p.name : T('New member')));
          words.appendChild(make('small', '', T(!p ? 'Add birth details' : mode === 'kundali' && p.kundali ? 'Open Kundali' : 'Details saved')));
          b.type = 'button';
          b.setAttribute('role', 'radio');
          b.setAttribute('aria-checked', on ? 'true' : 'false');
          b.addEventListener('click', function () {
            if (mode === 'kundali' && p && p.kundali) { viewing = p.name; openReading(); return; }      // has one already
            if (!asking && picked === (p ? p.id : '')) return;
            asking = false;
            put(p);
            draw();
            box.querySelector('[aria-checked="true"]').focus({ preventScroll: true });
            setStep(allSteps[0], !p || !p.place);
            openDue();
            resume();
          });
        });
      }
      function resume() { markSuns(); showReady(); kundli.update(); }
      function save(kundali) {
        var p = { name: el.name.value.trim(), dob: el.dob.value, tob: el.tob.value, unsure: el.tobUnsure.checked, place: where.keep(), pob: el.pob.value.trim() };
        if (kundali) p.kundali = new Date().toISOString();
        picked = window.Identity.savePerson(p, picked);
      }
      window.addEventListener('inkarmiq:lang', draw);
      return { start: start, fold: fold, save: save, draw: draw };
    })();

    /* ----- sign in -----
       The pressed button's own G flies into the empty chart, the big chakra turns faster while Google answers, the chart's lines
       are drawn, and the G becomes the visitor. Then on to where they were going. */
    var sign = (function () {
      var box = $('consultSign'), spot = $('signSpot'), heading = $('signTitle'), text = $('signText'), error = $('signError');
      var email = $('signEmail'), code = $('signCode'), ways = box.querySelector('.sign-ways');
      var stage = 'start', next = '', run = 0, hello = null, calm = matchMedia('(prefers-reduced-motion: reduce)');
      var WORDS = {
        question: ['Sign in or sign up', 'Your birth details stay saved, so you fill them in only once.', 'Taking you to your question\u2026'],
        kundali: ['Sign in or sign up', 'Your Kundali is free and stays saved in your account.', 'Taking you to your Kundali\u2026'],
        '': ['Sign in or sign up', 'Your Kundalis and birth details stay saved in your account.', 'You\u2019re signed in.']
      };
      WORDS.mine = WORDS.kundali;
      function write() {
        if (box.hidden) return;
        var w = WORDS[next], a = window.Identity.me();
        heading.textContent = stage === 'turn' ? T('Signing you in') : stage === 'hello' && a ? (a.name ? T(hello ? 'Welcome back, {name}' : 'Welcome, {name}', { name: a.name.split(/\s+/)[0] }) : T(hello ? 'Welcome back' : 'Welcome')) : T(w[0]);
        text.textContent = stage === 'turn' ? T('Just a moment\u2026') : stage === 'hello' && a ? T(hello && a.people.length ? 'Your saved details are ready.' : w[2]) : T(w[1]);
        $('signSent').textContent = T('4-digit code sent to {email}', { email: email.value.trim() });
        $('signNote').textContent = T('By continuing, you agree that we save your name, email and birth details. You can delete them any time.') +
          (stage === 'start' && window.Identity.sample ? ' ' + T('Preview version: Google opens a sample account.') : stage === 'code' ? ' ' + T('Preview version: any 4 digits work.') : '');
      }
      function set(s) {
        stage = box.dataset.stage = s;
        ways.inert = s === 'turn' || s === 'hello';
        error.textContent = '';
        write();
      }
      // the big chakra speeds up while we wait, and slows down again
      function wheel(rate, ms) {
        var ring = document.querySelector('.hero > .chakra .chakra-ring'), a = ring && ring.getAnimations && ring.getAnimations()[0];
        if (!a || calm.matches) return;
        var from = a.playbackRate, t0 = performance.now(), id = wheel.id = (wheel.id || 0) + 1;
        (function step(now) {
          if (id !== wheel.id) return;
          var t = Math.min(1, Math.max(0, now - t0) / ms), e = t * t * (3 - 2 * t);
          a.updatePlaybackRate(from + (rate - from) * e);
          if (t < 1) requestAnimationFrame(step);
        })(t0);
      }
      // what was pressed flies into the middle of the chart
      function fly(node, from) {
        spot.textContent = '';
        spot.appendChild(node);
        spot.classList.add('is-on');
        if (!spot.animate || calm.matches || !from.width) return;
        var to = spot.getBoundingClientRect();
        spot.animate([{ transform: 'translate(' + (from.left + from.width / 2 - to.left - to.width / 2) + 'px,' + (from.top + from.height / 2 - to.top - to.height / 2) + 'px) scale(' + from.width / to.width + ')' }, { transform: 'none' }],
          { duration: 800, easing: 'cubic-bezier(0.3, 0, 0.15, 1)' });
      }
      function show(which) {
        run++;
        next = which === 'none' ? '' : which;
        form.hidden = review.hidden = done.hidden = $('consultMine').hidden = true;
        box.hidden = false;
        spot.textContent = '';
        spot.classList.remove('is-on');
        code.value = '';
        set('start');
        window.Identity.load();
      }
      function welcome(who) {
        var me = run;
        hello = window.Identity.signIn(who);
        set('hello');
        wheel(1, 1800);
        tap.done();
        spot.textContent = '';
        spot.appendChild(badge('', window.Identity.me()));
        setTimeout(function () {
          if (me !== run || !dialog.open) return;
          var to = next;
          run++;
          if (!to) { opener = null; return close(); }
          swap(function () { go(to); });
        }, 2100);
      }
      function google() {
        if (stage === 'turn' || stage === 'hello') return;
        var me = ++run, logo = $('signGoogle').querySelector('svg'), from = logo.getBoundingClientRect();
        var asked = window.Identity.google();             // first, while the browser still counts it as the visitor's own tap
        set('turn');
        fly(logo.cloneNode(true), from);
        wheel(26, 900);
        asked.then(function (who) { if (me === run) welcome(who); }, function (e) {
          if (me !== run) return;
          wheel(1, 900);
          spot.classList.remove('is-on');
          set('start');
          error.textContent = T(e.message === 'blocked' ? 'Your browser blocked the Google window. Allow pop-ups for this page, or use email.' : e.message === 'closed' ? 'Google sign-in was closed. Try again, or use email.' : 'Google could not be reached. Try again, or use email.');
          $('signGoogle').focus({ preventScroll: true });
        });
      }
      function mail() { set('mail'); email.focus({ preventScroll: true }); }
      $('signGoogle').addEventListener('click', google);
      $('signOther').addEventListener('click', mail);
      $('signBack').addEventListener('click', function () {
        if (stage === 'code') { code.value = ''; mail(); } else { set('start'); $('signGoogle').focus({ preventScroll: true }); }
      });
      $('signMail').addEventListener('submit', function (e) {
        e.preventDefault();
        var v = email.value.trim();
        if (!email.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s.@]{2,}$/.test(v)) { error.textContent = T('Enter a valid email address.'); return email.focus({ preventScroll: true }); }
        set('code');
        code.focus({ preventScroll: true });
      });
      email.addEventListener('input', function () { error.textContent = ''; });
      code.addEventListener('input', function () {
        code.value = code.value.replace(/[^0-9]/g, '').slice(0, 4);
        if (code.value.length < 4 || stage !== 'code') return;
        var me = ++run, from = code.getBoundingClientRect(), who = { email: email.value.trim(), via: 'email' };
        set('turn');
        fly(badge('', { email: who.email }), { left: from.left + from.width / 2 - 20, top: from.top, width: 40, height: from.height });
        wheel(26, 700);
        setTimeout(function () { if (me === run) welcome(who); }, 1100);      // the code is checked here once there is a server
      });
      function stop() { if (box.hidden) return; run++; wheel(1, 900); }
      $('signClose').addEventListener('click', close);
      window.addEventListener('inkarmiq:lang', write);
      return { show: show, google: google, mail: mail, stop: stop };
    })();
    dialog.addEventListener('close', function () { sign.stop(); });

    /* ----- My Kundali: one account, many people, one Kundali each ----- */
    var mine = (function () {
      var box = $('consultMine'), body = $('mineBody');
      var MINI = '<svg class="mini" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true"><path d="M2 2H22V22H2ZM2 2 22 22M22 2 2 22M12 2 22 12 12 22 2 12Z"/></svg>';
      // a small button that deletes only when it is pressed a second time
      function twice(b, sure, act) {
        var plain = b.textContent, timer = 0;
        b.addEventListener('click', function () {
          if (b.dataset.sure) { clearTimeout(timer); return act(); }
          b.dataset.sure = '1';
          b.textContent = sure;
          timer = setTimeout(function () { delete b.dataset.sure; b.textContent = plain; }, 4000);
        });
      }
      var page = 'kundali', TITLES = { kundali: 'My Kundali', profile: 'My profile', settings: 'Settings', privacy: 'Privacy', terms: 'Terms & conditions' };
      function draw() {
        var a = window.Identity.me();
        body.textContent = '';
        heading.textContent = T(TITLES[page]);
        box.dataset.page = page;
        if (!a) return;
        if (page !== 'kundali') return pages[page](a);
        $('mineNew').textContent = T(a.people.length ? 'Create another Kundali' : 'Create my Kundali');
        if (!a.people.length) body.appendChild(make('p', 'mine-none', T('No Kundali here yet. It\u2019s free.')));
        var list = body.appendChild(make('ul', 'mine-list'));
        a.people.forEach(function (p) {
          var li = list.appendChild(make('li')), b = li.appendChild(make('button', 'mine-open')), words;
          b.type = 'button';
          b.innerHTML = MINI;
          words = b.appendChild(make('span'));
          words.appendChild(make('strong', '', p.name));
          words.appendChild(make('small', '', [new Date(p.dob + 'T00:00').toLocaleDateString(T.locale(), { day: 'numeric', month: 'long', year: 'numeric' }), placeName(p)].filter(Boolean).join(' \u00B7 ')));
          b.appendChild(make('em', '', T(p.kundali ? 'Open' : 'Create free')));
          b.addEventListener('click', function () {
            if (!p.kundali) return swap(function () { begin('kundali', p); });
            viewing = p.name;
            openReading();
          });
          var x = li.appendChild(make('button', 'sign-link', T('Remove')));
          x.type = 'button';
          x.setAttribute('aria-label', T('Remove') + ': ' + p.name);
          twice(x, T('Tap again to remove'), function () {
            if (picked === p.id) clearForm();
            window.Identity.removePerson(p.id);
            draw();
            heading.focus();
          });
        });
      }
      function row(label, value) {
        var d = body.appendChild(make('div', 'set-row'));
        d.appendChild(make('span', '', T(label)));
        return d.appendChild(typeof value === 'string' ? make('strong', '', value) : value);
      }
      // two choices side by side; the change itself is done by the button at the bottom of the page, which also shows the message
      function either(label, names, at, act) {
        var two = make('div', 'set-two');
        two.setAttribute('role', 'group');
        two.setAttribute('aria-label', T(label));
        names.forEach(function (n, i) {
          var b = two.appendChild(make('button', '', n));
          b.type = 'button';
          b.setAttribute('aria-pressed', i === at ? 'true' : 'false');
          b.addEventListener('click', function () { if (i !== at) act(i); });
        });
        row(label, two);
      }
      var pages = {
        profile: function (a) {
          var top = body.appendChild(make('div', 'set-me'));
          top.appendChild(badge('', a));
          var f = top.appendChild(make('form', 'set-name')), l = f.appendChild(make('label')), i, b;
          l.appendChild(make('span', '', T('Your name')));
          i = l.appendChild(make('input'));
          i.type = 'text';
          i.maxLength = 80;
          i.autocomplete = 'name';
          i.value = a.name;
          b = f.appendChild(make('button', 'btn btn-ghost', T('Save')));
          b.disabled = true;
          i.addEventListener('input', function () { b.disabled = !i.value.trim() || i.value.trim() === a.name; });
          f.addEventListener('submit', function (e) { e.preventDefault(); if (b.disabled) return; window.Identity.rename(i.value.trim()); draw(); toast(T('Name saved')); });
          row('Email', a.email);
          row('Signed in with', a.via === 'google' ? 'Google' : T('Email code'));
          row('Members', String(a.people.length));
          row('Questions asked', String(window.Identity.questions().length));
          var del = body.appendChild(make('button', 'sign-link set-delete', T('Delete my account')));
          del.type = 'button';
          twice(del, T('Tap again: this deletes everything'), function () { leave(window.Identity.erase, 'Your account and birth details are deleted'); });
        },
        settings: function () {
          either('Language', ['English', '\u0939\u093f\u0928\u094d\u0926\u0940'], T.lang() === 'hi' ? 1 : 0, function (i) { var s = $('langSelect'); s.value = i ? 'hi' : 'en'; s.dispatchEvent(new Event('change', { bubbles: true })); });
          either('Appearance', [T('Light'), T('Dark')], document.documentElement.dataset.mode === 'dark' ? 1 : 0, function () { $('themeToggle').click(); });
          either('Background music', [T('On'), T('Off')], $('soundToggle').getAttribute('aria-pressed') === 'true' ? 0 : 1, function () { $('soundToggle').click(); });
        },
        privacy: function () { text(['We save your name, email, birth details and the questions you ask, so you do not have to fill them in again.', 'We use them only to make your Kundali and to answer your questions.', 'Questions and answers are deleted after 90 days.', 'You can remove a member in My Kundali, or delete your whole account in My profile, at any time.']); },
        terms: function () { text(['You need to be 18 or older to order.', 'Astrology is guidance, not a guarantee.', 'We don\u2019t take questions about health, death, court cases or stock investments.', 'Answers arrive within 48 hours, or within 6 hours if you choose urgent. If we\u2019re late, you get a full refund automatically.', 'Add someone else\u2019s birth details only if they agree to it.']); }
      };
      function text(lines) {
        var ul = body.appendChild(make('ul', 'set-text'));
        lines.forEach(function (l) { ul.appendChild(make('li', '', T(l))); });
        body.appendChild(make('p', 'hint', T('This is a short summary for the preview version. The full text will be added before launch.')));
      }
      function again() { if (!box.hidden && page === 'settings') setTimeout(function () {
        var at = Array.prototype.indexOf.call(body.querySelectorAll('button'), document.activeElement);
        draw();
        if (at >= 0) body.querySelectorAll('button')[at].focus({ preventScroll: true });
      }); }
      new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });
      new MutationObserver(again).observe($('soundToggle'), { attributes: true, attributeFilter: ['aria-pressed'] });
      var heading = $('mineTitle');
      function leave(act, said) { clearForm(); act(); close(); toast(T(said)); }
      function show(which) {
        page = which || 'kundali';
        form.hidden = review.hidden = done.hidden = $('consultSign').hidden = true;
        box.hidden = false;
        draw();
        body.scrollTop = 0;
        if (dialog.open) heading.focus();
      }
      $('mineClose').addEventListener('click', close);
      $('mineAsk').addEventListener('click', function () { swap(function () { begin('question'); }); });
      $('mineNew').addEventListener('click', function () { swap(function () { begin('kundali'); }); });
      window.addEventListener('inkarmiq:lang', function () { if (!box.hidden) draw(); });
      return { show: show, signOut: function () { leave(window.Identity.signOut, 'Signed out'); } };
    })();

    /* ----- the last line of the container: sign in, or the account ----- */
    (function () {
      var box = $('account');
      function draw() {
        var a = window.Identity.me();
        box.textContent = '';
        if (a) {
          var b = box.appendChild(make('button', 'account-me')), n = a.people.filter(function (p) { return p.kundali; }).length, words;
          b.type = 'button';
          b.appendChild(badge('', a));
          words = b.appendChild(make('span'));
          words.appendChild(make('strong', '', a.name || a.email));
          words.appendChild(make('small', '', T(n === 0 ? 'No Kundali yet' : n === 1 ? '1 Kundali' : '{n} Kundalis', { n: n })));
          b.insertAdjacentHTML('beforeend', '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>');
          b.addEventListener('click', function () { opener = b; if (!done.hidden) clearForm(); mine.show(); if (!dialog.open) { window.scrollTo(0, 0); dialog.showModal(); heading(); } });
          return;
        }
        var g = box.appendChild(make('button', 'google-btn')), m = box.appendChild(make('button', 'sign-link', T('or use email')));
        g.type = m.type = 'button';
        g.appendChild($('signGoogle').querySelector('svg').cloneNode(true));
        g.appendChild(make('span', '', T('Sign in with Google')));
        g.addEventListener('click', function () { opener = g; enter('none'); sign.google(); });
        m.addEventListener('click', function () { opener = m; enter('none'); sign.mail(); });
      }
      function heading() { $('mineTitle').focus(); }
      $('topSign').addEventListener('click', function () { opener = $('topSign'); enter('none'); });
      window.addEventListener('inkarmiq:account', draw);
      window.addEventListener('inkarmiq:lang', draw);
      draw();
    })();
    /* ----- the visitor's picture in the navbar, and the menu under it ----- */
    var me = (function () {
      var button = $('meButton'), card = make('div', 'me-menu'), ICON = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
      // icons: Lucide user, settings-2, shield, file-text, log-out
      var ITEMS = [['profile', 'View my profile', '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'], ['settings', 'Settings', '<path d="M14 17H5"/><path d="M19 7h-9"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>'],
        ['privacy', 'Privacy', '<path d="M20 13c0 5-3.500 7.500-7.660 8.950a1 1 0 0 1-.67-.01C7.500 20.500 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.500-1.200 6.240-2.720a1.170 1.170 0 0 1 1.520 0C14.510 3.810 17 5 19 5a1 1 0 0 1 1 1z"/>'], ['terms', 'Terms & conditions', '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8l6 6v12a2 2 0 0 1-2 2z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>'],
        ['out', 'Sign out', '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>']];
      card.id = 'meMenu';
      card.setAttribute('role', 'menu');
      card.hidden = true;
      function write() {
        var a = window.Identity.me();
        button.textContent = card.textContent = '';
        if (!a) return set(false);
        button.appendChild(badge('', a));
        button.setAttribute('aria-label', T('My account'));
        var top = card.appendChild(make('div', 'me-top')), name;
        top.appendChild(badge('', a));
        name = top.appendChild(make('span'));
        if (a.name) name.appendChild(make('strong', '', a.name));
        name.appendChild(make('small', '', a.email));
        ITEMS.forEach(function (i) {
          var b = card.appendChild(make('button', i[0] === 'out' ? 'me-out' : ''));
          b.type = 'button';
          b.setAttribute('role', 'menuitem');
          b.innerHTML = ICON + i[2] + '</svg>';
          b.appendChild(make('span', '', T(i[1])));
          b.addEventListener('click', function () {
            set(false);
            if (i[0] === 'out') return mine.signOut();
            endEdit();
            if (!done.hidden) clearForm();
            if (dialog.open) return swap(function () { mine.show(i[0]); });
            opener = button;
            mine.show(i[0]);
            window.scrollTo(0, 0);
            dialog.showModal();
            $('mineTitle').focus();
          });
        });
      }
      function set(on) {
        if (on) {
          var r = button.getBoundingClientRect();
          (dialog.open ? dialog : document.body).appendChild(card);       // an open form takes all clicks, so the menu has to be inside it
          card.style.top = r.bottom + 8 + 'px';
          var wide = document.documentElement.clientWidth;
          card.style.right = Math.max(8, Math.min(wide - r.right, wide - 288)) + 'px';          // 280px wide, and never over the left edge
        }
        card.hidden = !on;
        button.setAttribute('aria-expanded', on ? 'true' : 'false');
      }
      function toggle() { set(card.hidden); if (!card.hidden) card.querySelector('button').focus({ preventScroll: true }); }
      button.addEventListener('click', toggle);
      document.addEventListener('mousedown', function (e) {
        var r = button.getBoundingClientRect(), on = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!card.hidden && !card.contains(e.target) && !on) set(false);
      });
      document.addEventListener('keydown', function (e) {
        if (card.hidden) return;
        var all = Array.prototype.slice.call(card.querySelectorAll('button')), at = all.indexOf(document.activeElement);
        if (e.key === 'Escape') { set(false); if (!dialog.open) button.focus(); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') all[(at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus();
        else return;
        e.preventDefault();
        e.stopPropagation();
      }, true);
      window.addEventListener('resize', function () { set(false); });
      dialog.addEventListener('close', function () { set(false); });
      window.addEventListener('inkarmiq:account', write);
      window.addEventListener('inkarmiq:lang', write);
      write();
      return { toggle: toggle };
    })();
    /* ----- Home once signed in: what to do next, the Kundalis and the questions of this account ----- */
    (function () {
      var box = $('dash');
      function when(ms, time) {
        var d = new Date(ms);
        return d.toLocaleDateString(T.locale(), { day: 'numeric', month: 'long' }) + (time ? ', ' + d.toLocaleTimeString(T.locale(), { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase() : '');
      }
      function draw() {
        var a = window.Identity.me();
        box.textContent = '';
        if (!a) return;
        var inner = box.appendChild(make('div', 'dash-inner')), first = a.name.split(/\s+/)[0], asked = window.Identity.questions();
        var top = inner.appendChild(make('header', 'dash-top')), hello = top.appendChild(make('div'));
        hello.appendChild(make('h1', '', first ? T('Namaste, {name}', { name: first }) : T('Namaste')));
        hello.appendChild(make('p', 'dash-lead', T('What would you like to know today?')));
        // opens the form; for a Kundali it starts with the choice of member
        function button(home, cls, icon, words, which, person) {
          var b = home.appendChild(make('button', cls));
          b.type = 'button';
          if (icon) b.appendChild(icon);
          b.appendChild(make('span', '', T(words)));
          b.addEventListener('click', function () { opener = b; if (!done.hidden) clearForm(); enter(which, person); });
        }
        function icon(id) { var s = $(id).querySelector('svg').cloneNode(true); s.setAttribute('class', 'icon'); return s; }
        var row = top.appendChild(make('div', 'dash-do'));
        button(row, 'btn btn-primary', icon('askQuestion14'), 'Ask my question', 'question');
        button(row, 'btn btn-ghost', icon('createKundali'), 'Create a Kundali', 'kundali');
        var parts = inner.appendChild(make('div', 'dash-parts'));
        function part(cls, title, count, none, list, fill) {
          var s = parts.appendChild(make('section', cls)), h = s.appendChild(make('div', 'dash-head'));
          h.appendChild(make('h2', '', T(title)));
          h.appendChild(make('span', 'dash-count', count));
          if (list.length) {
            var ul = s.appendChild(make('ul'));
            list.forEach(function (x) { fill(ul.appendChild(make('li')), x); });
          } else s.appendChild(make('p', 'dash-none', T(none)));
          return s;
        }
        function count(n, one, many) { return T(n === 1 ? one : many, { n: n }); }
        part('dash-questions', 'My questions', count(asked.length, '1 question', '{n} questions'), 'Questions you ask will show here, with the time your answer is due.', asked, function (li, q) {
          li.appendChild(make('strong', '', q.text));
          li.appendChild(make('small', '', T('For {name}', { name: q.who }) + ' \u00B7 ' + T('Answer by {when}', { when: when(q.due, true) })));
        });
        var members = part('dash-members', 'Members', count(a.people.length, '1 member', '{n} members'), 'Save the birth details of your family once, and use them for every Kundali and question.', a.people, function (li, p) {
          var b = li.appendChild(make('button', 'dash-member')), words;
          b.type = 'button';
          b.appendChild(badge('', p));
          words = b.appendChild(make('span'));
          words.appendChild(make('strong', '', p.name));
          words.appendChild(make('small', '', [new Date(p.dob + 'T00:00').toLocaleDateString(T.locale(), { day: 'numeric', month: 'short', year: 'numeric' }), placeName(p)].filter(Boolean).join(' \u00B7 ')));
          b.appendChild(make('em', '', T(p.kundali ? 'Open Kundali' : 'Create Kundali')));
          b.addEventListener('click', function () {
            if (p.kundali) { viewing = p.name; openReading(); return; }
            opener = b;
            if (!done.hidden) clearForm();
            enter('kundali', p);
          });
        });
        button(members, 'dash-add', null, 'Add a member', 'kundali', null);
      }
      window.addEventListener('inkarmiq:account', draw);
      window.addEventListener('inkarmiq:lang', draw);
      draw();
    })();
    window.myKundali = function (link) { opener = link; if (!done.hidden) clearForm(); enter('mine'); };
    open($('createKundali'), 'kundali');
    open($('askQuestion'), 'question');
    open($('askQuestion14'), 'question');   // V1.4's own button
    function close() {
      dialog.close();
      // back to where the visitor came from; the home page's buttons can take the focus only once they have faded in, and signing in replaces some
      var tries = 6;
      setTimeout(function back() {
        if (dialog.open || $('reading').open || document.activeElement !== document.body) return;
        var to = [opener, document.querySelector('#dash button'), document.querySelector('#account button'), $('menuToggle'), $('askQuestion14')].filter(function (b) { return b && b.isConnected && b.offsetParent; })[0];     // a closed phone menu hides its link
        if (to) to.focus({ preventScroll: true });
        if (document.activeElement !== to && --tries) setTimeout(back, 200);      // still fading in on a slow device
      }, 420);
    }
    $('consultClose').addEventListener('click', close);
    $('reviewClose').addEventListener('click', close);
    $('doneCross').addEventListener('click', close);
    $('reviewBack').addEventListener('click', function () { showForm(); setStep(allSteps[0], true); el.dob.focus(); });
    // V1.2: the form is inside the container, under its navbar (styles.css, "the order form opens inside the container")
    var inCard = document.documentElement.dataset.site === '1.2', bar = document.querySelector('.topbar');
    function over(el, e) { var b = el.getBoundingClientRect(); return b.width && e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; }
    // Only the cross closes the form, never a press beside it.
    // On phones the menu opens on top of the form: a copy of the navbar's links, as the navbar itself is behind the open dialog
    var menu = dialog.appendChild(make('div', 'form-menu')), menuButton = $('menuToggle');
    menu.hidden = true;
    function showMenu(on) {
      if (on) {
        menu.textContent = '';
        Array.prototype.forEach.call(document.querySelectorAll('#navLinks a'), function (a) {
          var copy = a.cloneNode(true);
          copy.removeAttribute('id');
          copy.addEventListener('click', function (e) { e.preventDefault(); follow(a); });
          menu.appendChild(copy);
        });
        preferences();
      }
      menu.hidden = !on;
      menuButton.setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    // under the links and a line: language, light or dark, and music, as icon buttons like on the home page. Each works the page's own control, which is behind
    // the open form, and the menu stays open so the change is seen
    function preferences() {
      var part = menu.appendChild(make('div', 'menu-prefs')), pickLang = $('langSelect'), themeButton = $('themeToggle'), soundButton = $('soundToggle');
      var dark = document.documentElement.dataset.mode === 'dark', on = soundButton.getAttribute('aria-pressed') === 'true';
      var other = pickLang.options[pickLang.selectedIndex ? 0 : 1];            // two languages, so a tap switches to the other
      [['lang', document.querySelector('.language > .icon'), other.textContent, function () {
        pickLang.value = other.value;
        pickLang.dispatchEvent(new Event('change', { bubbles: true }));
      }],
        ['mode', themeButton.querySelector(dark ? '.icon-moon' : '.icon-sun'), themeButton.getAttribute('aria-label'), function () { themeButton.click(); }],
        ['sound', soundButton.querySelector(on ? '.icon-sound-on' : '.icon-sound-off'), soundButton.getAttribute('aria-label'), function () { soundButton.click(); }]].forEach(function (p) {
        var b = part.appendChild(make('button')), svg = b.appendChild(p[1].cloneNode(true));
        svg.setAttribute('class', p[0] === 'lang' ? 'icon icon-lang' : 'icon');
        b.type = 'button';
        b.dataset.key = p[0];
        b.setAttribute('aria-label', p[2]);
        if (p[0] === 'lang') b.lang = other.value;
        b.addEventListener('click', function () { p[3](); redraw(p[0]); });
      });
    }
    function redraw(key) {
      setTimeout(function () {
        if (menu.hidden) return;
        showMenu(true);
        var b = menu.querySelector('[data-key="' + key + '"]');
        b.focus({ preventScroll: true });
        tap.glow(b);
      }, 0);
    }
    // the light/dark switch waits for its picture, so its button follows when the page has changed
    function again() {
      if (menu.hidden) return;
      var key = menu.contains(document.activeElement) && document.activeElement.dataset.key;
      showMenu(true);
      if (key) menu.querySelector('[data-key="' + key + '"]').focus({ preventScroll: true });
    }
    new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });
    new MutationObserver(again).observe($('soundToggle'), { attributes: true, attributeFilter: ['aria-pressed'] });
    // a link of the navbar, clicked while the form is open: Home, Today's sky and Blog leave the form (it is saved), My Kundali turns to that screen
    function follow(link) {
      showMenu(false);
      if (link.dataset.go !== 'kundali') { close(); setTimeout(function () { link.click(); }, 0); }
      else if (window.Identity.me()) { if (!done.hidden) clearForm(); endEdit(); swap(function () { go('mine'); }); }
      else sign.show('mine');
    }
    dialog.addEventListener('click', function (e) { if (!menu.hidden && e.target !== dialog && e.composedPath().indexOf(menu) < 0) showMenu(false); });   // the path as it was at the tap: changing a preference redraws the menu, so the button tapped may be gone by now
    dialog.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { e.preventDefault(); showMenu(false); } });
    dialog.addEventListener('close', function () { showMenu(false); });
    dialog.addEventListener('mousedown', function (e) { if (e.target === dialog && !menu.hidden && !over(bar, e)) showMenu(false); });
    if (inCard) {
      // the page behind an open form takes no clicks, so pass on those on the navbar
      dialog.addEventListener('click', function (e) {
        if (e.target !== dialog || !over(bar, e)) return;
        var hit = Array.prototype.find.call(bar.querySelectorAll('a, button'), function (b) { return getComputedStyle(b).visibility === 'visible' && over(b, e); });
        if (hit === menuButton) showMenu(menu.hidden);
        else if (hit === $('meButton')) { showMenu(false); me.toggle(); }
        else if (hit) follow(hit);
      });
      // sizes styles.css cannot work out: the height of the summary and thank-you screens, and the chakra's scale
      var fit = function () {
        if (!dialog.open) return;
        var css = document.documentElement.style, wheel = document.querySelector('.hero > .chakra').offsetWidth;
        css.setProperty('--fh', dialog.offsetHeight + 'px');
        css.setProperty('--fk', Math.max(1, Math.min(innerWidth - 40, dialog.offsetWidth * 1.42) / wheel).toFixed(3));
      };
      new ResizeObserver(fit).observe(dialog);
      var settle, wide = innerWidth;
      window.addEventListener('resize', function () {
        if (innerWidth !== wide) {                             // not for a phone's address bar, which only changes the height
          wide = innerWidth;
          document.documentElement.dataset.resizing = '';
          clearTimeout(settle);
          settle = setTimeout(function () { delete document.documentElement.dataset.resizing; }, 200);
        }
        fit();
      });
    }

    /* ----- what is filled in is kept until the order is done -----
       In this browser tab only (sessionStorage), so it survives closing the form or reloading the page, but the next person on a
       shared phone does not find it. Codes and consent are not kept. */
    var KEEP = 'inkarmiq-form', PLAIN = ['name', 'dob', 'tob', 'question', 'note', 'phone', 'email'], keepSoon = 0;
    function keep() {
      clearTimeout(keepSoon);
      var d = { who: picked, unsure: el.tobUnsure.checked, speed: el.speed.value, place: where.keep(), more: extras.map(function (q) { return [q.field.value]; }) };
      PLAIN.forEach(function (n) { d[n] = el[n].value; });
      d.known = {};                                           // so nothing is read, or paid for, twice
      questionFields().forEach(function (f) { if (readingOf(f)) d.known[f.value.trim()] = readingOf(f); });
      var some = d.place || PLAIN.some(function (n) { return d[n]; });
      try { if (some) sessionStorage.setItem(KEEP, JSON.stringify(d)); else sessionStorage.removeItem(KEEP); } catch (e) {}
    }
    function keepLater() { clearTimeout(keepSoon); keepSoon = setTimeout(keep, 300); }
    form.addEventListener('input', keepLater);
    form.addEventListener('change', keepLater);
    form.addEventListener('reset', function () { setTimeout(keep); });
    window.addEventListener('pagehide', keep);
    (function () {
      var d = null;
      try { d = JSON.parse(sessionStorage.getItem(KEEP)); } catch (e) {}
      if (!d) return;
      known = d.known || {};
      PLAIN.forEach(function (n) { if (d[n]) el[n].value = d[n]; });
      picked = d.who || '';
      el.tobUnsure.checked = !!d.unsure;
      if (d.speed) el.speed.value = d.speed;
      (d.more || []).forEach(function (q) { addQuestion(q[0]); });
      where.bring(d.place);
      typed.show();
      PLAIN.forEach(function (n) { if (d[n]) fire(el[n]); });
      fire(el.tobUnsure);
      showQuestions();
    })();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      Array.prototype.forEach.call(form.querySelectorAll('input[type="text"], textarea'), function (f) { if (!f.value.trim()) f.value = ''; });
      if (mode === 'question') {
        if (unread().length) { readAll().then(function (ok) { if (ok) form.dispatchEvent(new Event('submit', { cancelable: true })); }); return; }
        checkAll();
      }
      if (accordion()) { typed.finish(); where.finish(); }
      form.classList.add('checked');
      showCodes();
      if (!form.checkValidity()) {
        shownSteps().forEach(function (s) { if (!filled(s)) setStep(s, true); });   // show everything still missing
        markSuns();
        var bad = form.querySelector(':is(input, textarea):invalid');
        if (bad) {
          (bad === el.tob && accordion() ? typed.input : bad).focus({ preventScroll: true });
          (bad.closest('.step') || bad).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
        return;
      }
      if (window.Identity.me()) people.save(mode === 'kundali');
      if (mode === 'kundali') swap(showDone); else showReview();        // the Kundali is free: nothing to check or pay
    });

    // language changed: write everything again (the pop-up is closed then, so nothing jumps)
    window.addEventListener('inkarmiq:lang', function () {
      lang = T.lang();
      Array.prototype.forEach.call(form.querySelectorAll('.field input[name]'), function (input) {
        input.parentNode.querySelector('.field-error').textContent = T(MESSAGES[input.name]);
      });
      checkAge();
      typed.show();
      where.write();
      extras.forEach(function (q) {                        // built here, so not in i18n.js's list
        q.block.querySelector('.q-second-head button').textContent = T('Remove');
        q.block.querySelector('textarea ~ .field-error').textContent = T('Write your question.');
      });
      showQuestions();
      setMode(mode);
    });

    setMode('kundali');
    showQuestions();
  })();

  /* ---------- Background music ----------
     Loops assets/audio/tibetan-dreams.mp3 quietly. On by default, but off on phones. Browsers refuse to
     play sound until the visitor has clicked, tapped or pressed a key, so if the first try
     is refused the music starts on that first interaction instead. The visitor's own choice is remembered. */
  (function () {
    var button = document.getElementById('soundToggle');
    if (!button) return;

    var LEVEL = 0.35;                 // kept quiet: it is background
    var phone = matchMedia('(max-width: 760px), (max-height: 500px) and (pointer: coarse)').matches;      // also a phone held sideways
    var audio = null, on = !phone, fade = 0, waiting = false;
    try { var saved = localStorage.getItem('inkarmiq-sound'); if (saved) on = saved === 'on'; } catch (e) {}

    function fadeTo(target, done, ms) {
      var step = LEVEL * 40 / (ms || 700);
      clearInterval(fade);
      fade = setInterval(function () {
        var v = audio.volume + (target > audio.volume ? step : -step);
        if (Math.abs(target - v) < step) v = target;
        audio.volume = Math.max(0, Math.min(1, v));
        if (v === target) { clearInterval(fade); if (done) done(); }
      }, 40);
    }

    function show() {
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      button.setAttribute('aria-label', T(on ? 'Mute background music' : 'Unmute background music'));
    }

    function onFirstTouch() {
      document.removeEventListener('pointerdown', onFirstTouch, true);
      document.removeEventListener('keydown', onFirstTouch, true);
      waiting = false;
      if (on) start();
    }

    function start() {
      if (!audio) {
        audio = new Audio('assets/audio/tibetan-dreams.mp3');
        audio.loop = true;
        audio.volume = 0;
      }
      var p = audio.play();
      if (p && p.catch) p.catch(function (err) {
        if (err && err.name === 'NotAllowedError') {       // browser wants an interaction first
          if (!waiting) {
            waiting = true;
            document.addEventListener('pointerdown', onFirstTouch, true);
            document.addEventListener('keydown', onFirstTouch, true);
          }
        } else { on = false; show(); }                      // file missing or unplayable
      });
      fadeTo(LEVEL);
    }
    function stop(ms) {
      if (!audio) return;
      fadeTo(0, function () { audio.pause(); }, ms);
    }
    // signing in is entering InKarmiq: the music fades out slowly and stays off, until the visitor turns it on again
    var inside = !!window.Identity.me();
    window.addEventListener('inkarmiq:account', function () {
      var now = !!window.Identity.me(), entered = now && !inside;
      inside = now;
      if (!entered || !on) return;
      on = false;
      try { localStorage.setItem('inkarmiq-sound', 'off'); } catch (e) {}
      stop(4000);
      show();
    });

    button.addEventListener('click', function () {
      on = !on;
      try { localStorage.setItem('inkarmiq-sound', on ? 'on' : 'off'); } catch (e) {}
      if (on) start(); else stop();
      show();
      toast(T(on ? 'Music on' : 'Music off'));
    });
    // no sound from a tab nobody is looking at
    document.addEventListener('visibilitychange', function () {
      if (!on) return;
      if (document.hidden) stop(); else start();
    });
    window.addEventListener('inkarmiq:lang', show);
    show();
    if (on) start();
  })();

  /* ---------- painted artwork: hairline orbit lines ----------
     Every orbit is a circle around one far-off centre below the screen, so
     together they read as gentle arcs across the sky. No planets. */
  (function () {
    var CX = 689, CY = 5877;
    var orbits = document.getElementById('orbits12');
    for (var n = 0; n < 9; n++) {
      var c = document.createElementNS(SVG_NS, 'circle');
      c.setAttribute('cx', CX);
      c.setAttribute('cy', CY);
      c.setAttribute('r', 5170 + n * 80);
      orbits.appendChild(c);
    }
  })();

  /* ---------- Noise helpers (seamless left-to-right, so surfaces can wrap) ---------- */
  function hash(ix, iy, seed) {
    var n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n ^= n >>> 16;
    return (n >>> 0) / 4294967295;
  }
  function noise(x, y, per, seed) {
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var xa = ((x0 % per) + per) % per, xb = (xa + 1) % per;
    var a = hash(xa, y0, seed), b = hash(xb, y0, seed), c = hash(xa, y0 + 1, seed), d = hash(xb, y0 + 1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  // u runs 0..1 around the planet; per is how many noise cells fit around it.
  function fbm(u, y, per, seed, octaves) {
    var sum = 0, amp = 0.5, norm = 0;
    for (var o = 0; o < octaves; o++) {
      sum += noise(u * per, y, per, seed + o * 31) * amp;
      norm += amp; amp *= 0.5; per *= 2; y *= 2;
    }
    return sum / norm;
  }

  function rgb(hex) {
    return [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)];
  }
  function ramp(stops) {
    var cols = stops.map(rgb);
    return function (t) {
      t = Math.min(0.9999, Math.max(0, t)) * (cols.length - 1);
      var i = Math.floor(t), f = t - i, a = cols[i], b = cols[i + 1];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    };
  }

  /* ---------- Surface maps ----------
     Each painter returns the colour at (u, v): u around the planet, v pole to pole. */
  function banded(stops, seed, bands, swirl, streak) {
    var col = ramp(stops);
    return function (u, v) {
      var lat = v + swirl * (fbm(u, v * 5, 5, seed, 4) - 0.5);
      var t = fbm(0.5, lat * bands, 1, seed + 7, 3);            // one value per latitude: the bands
      t = (t - 0.5) * 1.9 + 0.5;
      var c = col(t), k = 1 + streak * (fbm(u, v * 46, 7, seed + 3, 3) - 0.5);
      return [c[0] * k, c[1] * k, c[2] * k];
    };
  }
  function rocky(stops, seed, caps) {
    var col = ramp(stops);
    return function (u, v) {
      var f = fbm(u, v * 4, 8, seed, 5);
      var g = fbm(u, v * 9, 18, seed + 5, 3);
      var c = col((f - 0.5) * 2.1 + 0.5 + (g - 0.5) * 0.3);
      if (caps) {
        var edge = Math.min(v, 1 - v) - 0.07 - (g - 0.5) * 0.08;
        if (edge < 0) { var w = Math.min(1, -edge * 30); c = [c[0] + (236 - c[0]) * w, c[1] + (238 - c[1]) * w, c[2] + (244 - c[2]) * w]; }
      }
      return c;
    };
  }

  // No names are shown anywhere; ids are only used for styling hooks.
  var PLANETS = [
    { id: 'gold',  tilt: -20, spin: 70,  ring: true, air: 'rgba(226, 200, 150, 0.3)',
      paint: banded(['#8f744e', '#cdb383', '#ecdcb4', '#b89866', '#e2cc9c', '#f4e8c8'], 11, 9, 0.02, 0.1) },
    { id: 'blue',  tilt: 14,  spin: 90,  air: 'rgba(110, 180, 255, 0.4)',
      paint: banded(['#2f6fc2', '#4f9be6', '#7fc4f6', '#5aa8ee', '#9ad6fb'], 23, 5, 0.05, 0.08) },
    { id: 'rock',  tilt: -8,  spin: 120, air: 'rgba(200, 180, 160, 0.16)',
      paint: rocky(['#2e2622', '#5b483b', '#8c7461', '#c2ab92', '#e2d2bd'], 37, false) },
    { id: 'storm', tilt: 6,   spin: 60,  air: 'rgba(240, 190, 140, 0.3)',
      paint: banded(['#7a4a2c', '#c98a55', '#f1dcb8', '#a8643a', '#e9c79a', '#f6ead2', '#b9774a'], 51, 13, 0.035, 0.12) },
    { id: 'rust',  tilt: -24, spin: 100, air: 'rgba(240, 150, 110, 0.26)',
      paint: rocky(['#4a1f14', '#8a3b22', '#b9562f', '#d98250', '#ebb489'], 67, true) }
  ];

  var TW = 640, TH = 320;
  function surfaceUrl(planet) {
    var c = document.createElement('canvas');
    c.width = TW; c.height = TH;
    var ctx = c.getContext('2d'), img = ctx.createImageData(TW, TH), d = img.data, i = 0;
    for (var y = 0; y < TH; y++) {
      for (var x = 0; x < TW; x++) {
        var col = planet.paint(x / TW, y / TH);
        d[i++] = col[0]; d[i++] = col[1]; d[i++] = col[2]; d[i++] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL('image/jpeg', 0.9);
  }

  /* ---------- Build the planets ---------- */
  var hero = document.getElementById('hero');
  var layer = document.getElementById('planets');

  PLANETS.forEach(function (p) {
    var el = document.createElement('div');
    el.className = 'planet planet-' + p.id;
    el.style.setProperty('--tilt', p.tilt + 'deg');
    el.style.setProperty('--air', p.air);
    el.innerHTML = (p.ring ? '<div class="ring"></div>' : '') +
      '<div class="globe"><div class="surface"></div><div class="shade"></div></div>' +
      (p.ring ? '<div class="ring ring-front"></div>' : '');
    layer.appendChild(el);
    p.el = el;
    p.surface = el.querySelector('.surface');
    p.surface.style.backgroundImage = 'url(' + surfaceUrl(p) + ')';
  });

  /* ---------- Stars (dark mode only) ---------- */
  (function () {
    var stars = document.getElementById('stars'), s = 9;
    function r() { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; }
    for (var i = 0; i < 120; i++) {
      var c = document.createElementNS(SVG_NS, 'circle');
      c.setAttribute('cx', (r() * 100).toFixed(2) + '%');
      c.setAttribute('cy', (r() * 100).toFixed(2) + '%');
      c.setAttribute('r', (0.4 + r() * 0.9).toFixed(2));
      c.setAttribute('opacity', (0.2 + r() * 0.6).toFixed(2));
      stars.appendChild(c);
    }
  })();

  /* ---------- Motion ----------
     Planets cross one after another from right to left along a shallow arc
     (their orbit), each turning on its own axis as it goes. */
  var TRANSIT = 80;      // seconds for one planet to cross the screen
  var GAP = 58;          // seconds between one planet entering and the next
  var CYCLE = PLANETS.length * GAP;
  var START = 30;        // begin with the first planet already well on screen

  var W, H, D, heroH;
  var path = document.getElementById('trajectory');

  function arcY(ph) { return H * (0.9 - 0.16 * Math.sin(Math.PI * ph)); }
  function arcX(ph, margin) { return W + margin - ph * (W + 2 * margin); }

  function measure() {
    W = hero.clientWidth;
    H = window.innerHeight;
    heroH = hero.clientHeight;
    D = Math.max(0.6 * W, 0.62 * H);          // planet spans roughly 60% of the screen
    layer.style.setProperty('--d', D.toFixed(1) + 'px');

    var d = '';
    for (var i = 0; i <= 40; i++) {
      var ph = i / 40;
      d += (i ? ' L' : 'M') + (arcX(ph, D * 0.55) / W * 100).toFixed(2) + ' ' + (arcY(ph) / heroH * 100).toFixed(2);
    }
    path.setAttribute('d', d);
  }

  function place(t) {
    if (temple) return;      // planets artwork only
    PLANETS.forEach(function (p, i) {
      var local = (((t - i * GAP) % CYCLE) + CYCLE) % CYCLE;
      var ph = local / TRANSIT;
      if (ph >= 1) { p.el.style.visibility = 'hidden'; return; }
      var margin = D * (p.ring ? 1.2 : 0.55);
      var scale = 0.92 + 0.08 * Math.sin(Math.PI * ph);
      p.el.style.visibility = 'visible';
      p.el.style.transform = 'translate3d(' + arcX(ph, margin).toFixed(1) + 'px,' + arcY(ph).toFixed(1) + 'px,0) scale(' + scale.toFixed(4) + ')';
      var turn = (t / p.spin) % 1;
      p.surface.style.transform = 'translate3d(' + (-turn * 50).toFixed(3) + '%,0,0)';
    });
  }

  measure();
  window.addEventListener('resize', function () { measure(); place(clock()); });

  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var t0 = performance.now();
  function clock() { return START + (still.matches ? 0 : (performance.now() - t0) / 1000); }

  function frame() {
    place(clock());
    if (!still.matches) requestAnimationFrame(frame);
  }
  frame();
  if (still.addEventListener) still.addEventListener('change', frame);
})();

/* ---------- Light from Ganesha's palm to the Kundali button (styles in styles.css) ----------
   Always on. On each page load the title, text, beam and button appear in turn; after
   that everything is simply there. ---------- */
(function () {
  var hero = document.getElementById('hero');
  var img = document.getElementById('temple');
  var light = document.getElementById('palmLight');
  var kundali = document.getElementById('createKundali');
  if (!hero || !img || !light || !kundali) return;

  // centre of the raised palm in the painting, as a share of its width and height;
  // update these if the background picture changes
  var PALM_X = 0.633, PALM_Y = 0.508;
  // the seated boy: on phones in V1.2 and V1.3 the button is below the painting, so the light falls on him
  var BOY_X = 0.36, BOY_Y = 0.79;

  function aim() {
    if (!img.naturalWidth || !img.clientWidth || !kundali.offsetWidth) return false;   // not loaded, or blog page showing
    // same maths as object-fit: cover; object-position is in % or, in V1.3, px
    var W = img.clientWidth, H = img.clientHeight;
    var scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    var w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    var pos = getComputedStyle(img).objectPosition.split(' ');
    function shift(p, room) { return /%$/.test(p) ? room * parseFloat(p) / 100 : parseFloat(p); }
    var left = img.offsetLeft + shift(pos[0], W - w), top = img.offsetTop + shift(pos[1], H - h);
    var version = document.documentElement.dataset.version;
    var x = left + w * PALM_X, y = top + h * PALM_Y;
    var solid = version === '1.2' || version === '1.3';
    var toBoy = solid && window.innerWidth <= 760;
    var boyX = left + w * BOY_X;
    if (version === '1.2') {            // mirrored painting
      var mirror = 2 * img.offsetLeft + W;
      x = mirror - x;
      boyX = mirror - boyX;
    }

    var box = hero.getBoundingClientRect(), b = kundali.getBoundingClientRect();
    var dx = (toBoy ? boyX : b.left + b.width / 2 - box.left) - x;
    var dy = (toBoy ? top + h * BOY_Y : b.top + b.height / 2 - box.top) - y;
    var dist = Math.max(1, Math.hypot(dx, dy));

    light.style.left = x.toFixed(1) + 'px';
    light.style.top = y.toFixed(1) + 'px';
    light.style.setProperty('--angle', Math.atan2(dy, dx).toFixed(4) + 'rad');
    // on a panel the light stops soon after the button
    var len = toBoy ? dist * 1.5 : solid ? dist + b.width : dist + Math.min(b.width, 170) * 3.8;   // carries on past the button while fading out
    light.style.setProperty('--len', len.toFixed(1) + 'px');
    light.style.setProperty('--hit', (dist / len).toFixed(3));
    light.style.setProperty('--spread', (toBoy ? 0.34 : Math.min(0.85, Math.atan2(160, dist))).toFixed(4) + 'rad');
    light.style.setProperty('--palm', (w * 0.036).toFixed(1) + 'px');
  }

  // keep the beam on the button when the layout changes (resize, fonts, coming back from the blog)
  function refresh() { if (hero.classList.contains('is-lit')) aim(); else if (ready) start(); }

  var root = document.documentElement, ready = false;
  function start() {
    if (root.dataset.intro && document.hidden) return;   // opened in a background tab: play once it is looked at
    if (aim() === false) return;
    if (root.dataset.intro) {
      root.dataset.intro = 'play';           // title, text, light, button: timings are in styles.css
      (root.dataset.version === '1.4' ? kundali : document.getElementById('askQuestion') || kundali).addEventListener('animationend', function () { delete root.dataset.intro; });   // the last to finish
    }
    hero.classList.add('is-lit');
  }

  // wait for the painting and (briefly) the heading font, so the title does not
  // change font halfway through.
  // (uses the load event, not img.decode(), which can stall while the tab is not being drawn)
  var painting = img.complete ? null : new Promise(function (r) { img.addEventListener('load', r); });
  var fonts = document.fonts ? Promise.race([document.fonts.load('300 40px "Merriweather"').catch(function () {}), new Promise(function (r) { setTimeout(r, 1500); })]) : null;
  Promise.all([painting, fonts]).then(function () { ready = true; refresh(); });
  img.addEventListener('load', refresh);      // the painting changes with the version
  document.addEventListener('visibilitychange', refresh);

  window.addEventListener('resize', refresh);
  if (window.ResizeObserver) {
    var watch = new ResizeObserver(refresh);
    [hero, kundali, document.querySelector('.content h1'), document.querySelector('.content .lede')].forEach(function (el) { if (el) watch.observe(el); });
  }
})();

/* ----- V1.4 on phones: the menu at the top right ----- */
(function () {
  var button = document.getElementById('menuToggle'), nav = button.closest('nav');
  function set(open) { button.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  function isOpen() { return button.getAttribute('aria-expanded') === 'true'; }
  button.addEventListener('click', function () { set(!isOpen()); });
  document.getElementById('navLinks').addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('pointerdown', function (e) { if (isOpen() && !nav.contains(e.target)) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { set(false); button.focus(); } });
  nav.addEventListener('focusout', function (e) { if (e.relatedTarget && !nav.contains(e.relatedTarget)) set(false); });
})();

/* ----- language and version: a button and list in the site's style, each over a plain hidden select ----- */
['lang', 'site'].forEach(function (name) {
  var select = document.getElementById(name + 'Select'), button = document.getElementById(name + 'Button'), list = document.getElementById(name + 'List'), wrap = button.parentNode, on = 0;
  var items = Array.prototype.map.call(select.options, function (o, i) {
    var li = document.createElement('li');
    li.id = name + '-' + o.value;
    if (name === 'lang') li.lang = o.value;
    li.setAttribute('role', 'option');
    li.textContent = o.textContent;
    li.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>');
    li.addEventListener('pointermove', function () { point(i); });
    li.addEventListener('click', function () { pick(i); });
    list.appendChild(li);
    return li;
  });
  function show() {
    document.getElementById(name + 'Now').textContent = select.options[select.selectedIndex].textContent;
    items.forEach(function (li, i) { li.setAttribute('aria-selected', i === select.selectedIndex ? 'true' : 'false'); });
  }
  function point(i) {
    on = (i + items.length) % items.length;
    items.forEach(function (li, n) { li.classList.toggle('is-on', n === on); });
    list.setAttribute('aria-activedescendant', items[on].id);
  }
  function open() { list.hidden = false; button.setAttribute('aria-expanded', 'true'); show(); point(select.selectedIndex); list.focus({ preventScroll: true }); }
  function shut(back) { list.hidden = true; button.setAttribute('aria-expanded', 'false'); if (back) button.focus({ preventScroll: true }); }
  function pick(i) {
    shut(true);
    if (i === select.selectedIndex) return;
    select.selectedIndex = i;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
  button.addEventListener('click', function () { if (list.hidden) open(); else shut(true); });
  button.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
  list.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowDown') point(on + 1);
    else if (k === 'ArrowUp') point(on - 1);
    else if (k === 'Home') point(0);
    else if (k === 'End') point(items.length - 1);
    else if (k === 'Enter' || k === ' ') pick(on);
    else if (k === 'Escape') shut(true);
    else { if (k === 'Tab') shut(true); return; }
    e.preventDefault();
    e.stopPropagation();
  });
  document.addEventListener('pointerdown', function (e) { if (!list.hidden && !wrap.contains(e.target)) shut(false); });
  list.addEventListener('focusout', function (e) { if (!list.hidden && !wrap.contains(e.relatedTarget)) shut(false); });
  select.addEventListener('change', show);
  show();
});

/* choosing a version opens its page: V1.1 is the frozen copy in v1-1/ */
(function () {
  var select = document.getElementById('siteSelect'), here = select.selectedIndex;
  select.addEventListener('change', function () { location.href = select.options[select.selectedIndex].dataset.page + location.hash; });
  // coming back with the browser's Back button: show this page's own version again
  window.addEventListener('pageshow', function (e) { if (e.persisted && select.selectedIndex !== here) location.reload(); });
})();

/* V1.2: in the container, one question after another that people really ask astrologers, below
   "Ask InKarmiq to find out", which stays. styles.css does the movement; this switches is-on (the small line is there) and
   is-shown (the question is there).
   It holds still while the tab is hidden, a pop-up is open or the blog is showing. */
(function () {
  var root = document.documentElement, demo = document.getElementById('demo');
  if (!demo || root.dataset.site !== '1.2') return;
  var ASK = [                          // all about the same length, so they fill the same space
    'Is AI going to take my job?',
    'Love marriage or arranged?',
    'Everyone’s married. Why not me?',
    'Will my parents say yes to us?',
    'Should I quit my job this year?',
    'Is my ex ever coming back to me?',
    'Will I ever get to settle abroad?',
    'Will I clear the exam this time?',
    'Why does my money never stay?',
    'When will I buy my own house?'
  ];
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var text = demo.querySelector('.demo-text'), run = 0, n = 0;
  function held() { return document.hidden || root.dataset.view === 'blogs' || root.hasAttribute('data-in') || !!document.querySelector('dialog[open]'); }

  // one span per word, so the words can come into focus one after another
  function write(english) {
    text.textContent = '';
    // always two lines, broken where they come out most equal
    var words = T(english).split(' '), split = 1, least = Infinity;
    for (var i = 1; i < words.length; i++) {
      var longer = Math.max(words.slice(0, i).join(' ').length, words.slice(i).join(' ').length);
      if (longer < least) { least = longer; split = i; }
    }
    words.forEach(function (word, at) {
      var span = document.createElement('span');
      span.textContent = word;
      span.style.setProperty('--n', at);
      if (at) text.appendChild(at === split ? document.createElement('br') : document.createTextNode(' '));
      text.appendChild(span);
    });
    text.offsetWidth;                  // so they start from hidden
  }
  async function play() {
    var me = ++run;
    // waits, not counting the time it is held; false once a newer run has taken over
    async function wait(ms) {
      while (ms > 0) {
        await new Promise(function (done) { setTimeout(done, 100); });
        if (me !== run) return false;
        if (!held()) ms -= 100;
      }
      return true;
    }
    demo.classList.remove('is-shown');
    while (root.dataset.intro === 'wait') if (!await wait(100)) return;   // comes in with the rest of the page
    demo.classList.add('is-on');
    for (; ; n = (n + 1) % ASK.length) {
      write(ASK[n]);
      demo.classList.add('is-shown');
      if (still) return;               // reduced motion: one question, no changes
      if (!await wait(5500)) return;
      demo.classList.remove('is-shown');
      if (!await wait(1200)) return;
    }
  }
  window.addEventListener('inkarmiq:lang', play);
  play();
})();
