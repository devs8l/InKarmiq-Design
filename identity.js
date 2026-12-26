/* Who is using InKarmiq: sign in with Google, or with an email address and a 4-digit code.
   One account holds many people (the visitor and whoever they add), and each person has one Kundali.

   There is no server yet, so accounts are kept in this browser only (localStorage). When there is one, replace read() and
   write() here, check the Google token there, and send and check the email code there: nothing else has to change.

   Google: put the web client ID from Google Cloud Console (APIs & Services > Credentials; add the site's address and
   http://localhost:4310 under "Authorised JavaScript origins") into GOOGLE_CLIENT_ID. Until then the button signs in a sample account. */
(function () {
  'use strict';

  var GOOGLE_CLIENT_ID = '';
  var KEY = 'inkarmiq-accounts';
  var SAMPLE = { name: 'Aarav Sharma', email: 'aarav@example.com', photo: '', via: 'google' };

  function read() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.accounts) return d; } catch (e) {}
    return { me: null, accounts: {} };
  }
  var memory = read();
  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) {}       // private windows: kept until the page closes
    window.dispatchEvent(new Event('inkarmiq:account'));
  }
  // signed in or out in another tab
  window.addEventListener('storage', function (e) { if (e.key === KEY) { memory = read(); window.dispatchEvent(new Event('inkarmiq:account')); } });

  // <html data-in>: signed in. styles.css then lets the container fill the whole screen
  function mark() { document.documentElement.toggleAttribute('data-in', !!me()); }
  window.addEventListener('inkarmiq:account', mark);
  function me() { return memory.me && memory.accounts[memory.me] || null; }
  // returns true for somebody who has been here before
  function signIn(who) {
    var id = who.email.trim().toLowerCase(), known = Object.prototype.hasOwnProperty.call(memory.accounts, id);
    var account = known ? memory.accounts[id] : memory.accounts[id] = { email: id, name: '', photo: '', people: [] };
    if (who.name) account.name = who.name;
    if (who.photo) account.photo = who.photo;
    account.via = who.via;
    memory.me = id;
    write();
    return known;
  }
  function signOut() { memory.me = null; write(); }
  function erase() { delete memory.accounts[memory.me]; memory.me = null; write(); }

  function same(a, b) { return a.dob === b.dob && a.name.trim().toLowerCase() === b.name.trim().toLowerCase(); }
  // adds a person, or updates the one with this id, or the same name and date of birth. Returns the id
  function savePerson(person, id) {
    var account = me();
    if (!account) return '';
    var old = account.people.filter(function (p) { return p.id === id; })[0] || account.people.filter(function (p) { return same(p, person); })[0];
    if (!old) account.people.push(old = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
    Object.keys(person).forEach(function (k) { old[k] = person[k]; });
    if (!account.name && account.people[0] === old) account.name = old.name;       // signed in by email: the first person is the visitor
    write();
    return old.id;
  }
  function rename(name) { var account = me(); if (account) { account.name = name; write(); } }
  function removePerson(id) {
    var account = me();
    if (account) account.people = account.people.filter(function (p) { return p.id !== id; });
    write();
  }

  // a question that was asked and paid for; forgotten after 90 days, as the privacy note says
  function questions() {
    var account = me(), since = Date.now() - 90 * 86400000;
    return (account && account.questions || []).filter(function (q) { return q.asked > since; });
  }
  function addQuestion(q) {
    var account = me();
    if (!account) return;
    account.questions = [q].concat(questions());
    write();
  }

  /* Google's own window opens on top and closes by itself, so the visitor never leaves this page */
  var client = null;
  function load() {
    if (!GOOGLE_CLIENT_ID || client) return;
    client = new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.onload = ok;
      s.onerror = function () { client = null; no(new Error('offline')); };
      document.head.appendChild(s);
    });
    client.catch(function () {});
  }
  function google() {
    if (!GOOGLE_CLIENT_ID) return new Promise(function (ok) { setTimeout(function () { ok(SAMPLE); }, 1500); });
    load();
    return client.then(function () {
      return new Promise(function (ok, no) {
        window.google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: 'openid email profile',
          callback: function (r) { if (r.access_token) ok(r.access_token); else no(new Error('closed')); },
          error_callback: function (e) { no(new Error(e.type === 'popup_failed_to_open' ? 'blocked' : 'closed')); }
        }).requestAccessToken();
      });
    }).then(function (token) {
      return fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: 'Bearer ' + token } });
    }).then(function (r) { if (!r.ok) throw new Error('offline'); return r.json(); })
      .then(function (p) {
        if (!p.email || p.email_verified === false) throw new Error('offline');
        return { name: p.name || '', email: p.email, photo: p.picture || '', via: 'google' };
      });
  }

  if (me() && me().questions) { me().questions = questions(); try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) {} }
  mark();
  window.Identity = { me: me, signIn: signIn, signOut: signOut, erase: erase, savePerson: savePerson, removePerson: removePerson, rename: rename, questions: questions, addQuestion: addQuestion, google: google, load: load, sample: !GOOGLE_CLIENT_ID };
})();
