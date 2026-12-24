/* Birth places: every state, district, tehsil, town and village of India, and larger towns abroad.
   The names come from GeoNames (geonames.org, CC BY 4.0), cut into small files by tools/make-places.js, so a phone
   loads one list of towns and then only the few KB that fit what is typed. What is typed is never sent anywhere.
   Names are compared by sound: Ujjain, Ujain and उज्जैन are the same place. */
(function (root) {
  'use strict';

  /* ----- a name as it sounds ----- */
  var CONS = { 'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n', 'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
    'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'ळ': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h' };
  var SIGNS = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॅ': 'e', 'ॉ': 'o', '्': '' };
  var VOWELS = { 'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o', 'ऍ': 'e', 'ं': 'n', 'ँ': 'n' };
  function plain(text) {
    var s = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/([डढ])\u093c/g, 'र').replace(/\u093c/g, '');
    if (/[\u0900-\u097f]/.test(s)) {
      var out = '';
      for (var i = 0; i < s.length; i++) {
        var c = s[i], next = s[i + 1];
        if (CONS[c]) out += CONS[c] + (next in SIGNS || !next || next === ' ' ? '' : 'a');
        else out += c in SIGNS ? SIGNS[c] : c in VOWELS ? VOWELS[c] : c;
      }
      s = out;
    }
    return s.replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function key(text) {
    var s = plain(text).replace(/ /g, '')
      .replace(/ph|f/g, 'p').replace(/sh/g, 's').replace(/c?ch/g, 'C').replace(/[cq]/g, 'k').replace(/C/g, 'c').replace(/x/g, 'ks')
      .replace(/z/g, 'j').replace(/w/g, 'v').replace(/([kgcjtdbrln])h+/g, '$1').replace(/y/g, 'i').replace(/o/g, 'u').replace(/^e/, 'i').replace(/(.)\1+/g, '$1');
    s = s.charAt(0) + s.slice(1).replace(/[ae]/g, '');
    return s.replace(/m(?=[pb])/g, 'n').replace(/(.)h$/, '$1');
  }

  var api = { key: key, plain: plain };
  if (typeof module !== 'undefined') { module.exports = api; return; }      // tools/make-places.js uses the same rules
  root.Places = api;

  /* ----- loading ----- */
  var BASE = 'assets/places/', data = null, loading = null, files = {};
  var SHORT = { up: 'uttar pradesh', mp: 'madhya pradesh', hp: 'himachal pradesh', ap: 'andhra pradesh', wb: 'west bengal', tn: 'tamil nadu', uk: 'uttarakhand', jk: 'jammu and kashmir', cg: 'chhattisgarh' };
  function text(file) {
    return fetch(BASE + file).then(function (r) { if (!r.ok) throw new Error(file); return r.text(); });
  }
  // name | district, or a country in capitals | tehsil | size 0 to 7 | T tehsil, D district | Hindi name | older name
  function row(line, tehsils) {
    var p = line.split('|'), r = { name: p[0], size: +p[3] || 0, kind: p[4] || '', hi: p[5] || '', old: p[6] || '' };
    if (/^[A-Z]/.test(p[1])) r.country = p[1]; else r.district = +p[1];
    if (p[2]) r.tehsil = tehsils[+p[2]];
    r.plain = plain(r.name);
    r.keys = [key(r.name)];
    if (r.hi) r.keys.push(key(r.hi));
    if (r.old) r.keys.push(key(r.old));
    return r;
  }
  api.load = function () {
    if (!loading) loading = text('index.txt').then(function (t) {
      var part = t.split('\n\n');
      data = {
        states: part[0].split('\n').map(function (l) { var p = l.split('|'); return { name: p[0], hi: p[1], key: key(p[0]), hiKey: key(p[1] || '') }; }),
        districts: part[1].split('\n').map(function (l) { var p = l.split('|'); return { name: p[0], state: +p[1], hi: p[2] || '', key: key(p[0]), hiKey: key(p[2] || '') }; }),
        files: {}
      };
      part[2].split(' ').forEach(function (f) { data.files[f] = true; });
      data.rows = part[3].split('\n').map(function (l) { return row(l, []); });
      return data;
    });
    loading.catch(function () { loading = null; });         // may work the next time
    return loading;
  };
  // the file with every place that starts like this, or null when what is typed is still too short for one
  function fileFor(k) {
    for (var n = k.length; n > 0; n--) if (data.files[k.slice(0, n)]) return k.slice(0, n);
    return null;
  }
  function rowsFor(k) {
    var f = fileFor(k);
    if (!f) return Promise.resolve([]);
    if (!files[f]) {
      files[f] = text('p-' + f + '.txt').then(function (t) {
        var cut = t.indexOf('\n'), tehsils = t.slice(0, cut).split('|');
        return t.slice(cut + 1).split('\n').map(function (l) { return row(l, tehsils); });
      });
      files[f].catch(function () { delete files[f]; });
    }
    return files[f];
  }

  /* ----- searching ----- */
  function stateOf(r) { return r.country ? null : data.states[data.districts[r.district].state]; }
  function starts(part, word) { return !!word && part.indexOf(word) === 0; }
  // "Rampur, Ujjain" or "Rampur, UP": the second part narrows it down to a tehsil, district, state or country
  function inside(r, k) {
    if (r.country) return starts(key(api.country(r.country, 'en')), k);
    var d = data.districts[r.district], s = stateOf(r);
    return starts(s.key, k) || starts(s.hiKey, k) || starts(d.key, k) || starts(d.hiKey, k) || !!(r.tehsil && starts(key(r.tehsil), k));
  }
  function near(a, b, max) {                                // spelling mistakes between two names, up to max
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var last = [], i, j;
    for (j = 0; j <= b.length; j++) last[j] = j;
    for (i = 1; i <= a.length; i++) {
      var now = [i];
      for (j = 1; j <= b.length; j++) now[j] = Math.min(last[j] + 1, now[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      last = now;
    }
    return last[b.length];
  }
  function pick(rows, name, k, area) {
    var found = [], seen = {};
    rows.forEach(function (r) {
      var level = 0;
      if (r.plain === name) level = 6;
      else if (r.keys.indexOf(k) >= 0) level = 5;
      else if (starts(r.plain, name)) level = 1;
      else if (r.keys.some(function (x) { return starts(x, k); })) level = 0.5;
      if (!level || (area && !inside(r, area))) return;
      var id = [r.name, r.country || r.district, r.tehsil || '', r.kind].join('|');
      if (seen[id] || seen[[r.name, r.country || r.district, '', ''].join('|')]) return;   // a town in the first list comes again in its file
      seen[id] = true;
      // a big city comes before a village whose name fits a little better
      found.push({ r: r, score: level * 2 + r.size * 1.5 + (r.country ? -5 : 0) });
    });
    found.sort(function (a, b) { return b.score - a.score || (a.r.name < b.r.name ? -1 : 1); });
    return found.map(function (f) { return f.r; });
  }
  function areaKey(t) { t = plain(t); return key(SHORT[t] || t); }
  function closest(rows, k) {
    var max = k.length > 5 ? 2 : 1, list = [];
    if (k.length < 3) return list;
    rows.forEach(function (r) {
      var n = Math.min.apply(null, r.keys.map(function (x) { return near(k, x, max); }));
      if (n <= max) list.push({ r: r, n: n });
    });
    list.sort(function (a, b) { return a.n - b.n || b.r.size - a.r.size; });
    var seen = {};
    return list.map(function (l) { return l.r; }).filter(function (r) { var id = r.name + (r.country || r.district); return !seen[id] && (seen[id] = true); }).slice(0, 3);
  }
  // calls show({ rows, close, around, loading }) at once with the larger towns, and again once every village is in
  api.find = function (typed, show) {
    var bits = typed.split(','), name = plain(bits[0]), k = key(bits[0]), area = bits[1] ? areaKey(bits[1]) : '';
    if (!k) return show({ rows: [], close: [], around: [] });
    var first = pick(data.rows, name, k, area), more = fileFor(k);
    show({ rows: first, close: [], around: [], loading: !!more });
    if (!more) {
      if (!first.length) show({ rows: [], close: closest(data.rows, k), around: around(typed) });
      return;
    }
    rowsFor(k).then(function (list) {
      var all = data.rows.concat(list), rows = pick(all, name, k, area);
      show({ rows: rows, close: rows.length ? [] : closest(all, k), around: rows.length ? [] : around(typed) });
    }, function () { show({ rows: first, close: [], around: [] }); });
  };
  // "Xyz, Ujjain" or "Xyz Ujjain" where Xyz is unknown: the town or district named after it
  function around(typed) {
    var bits = typed.split(/[,\s]+/).filter(Boolean);
    if (bits.length < 2) return [];
    var k = key(bits[bits.length - 1]);
    return k.length < 3 ? [] : data.rows.filter(function (r) { return !r.country && r.keys.indexOf(k) >= 0; }).slice(0, 3);
  }

  /* ----- writing a place ----- */
  api.country = function (code, lang) {
    try { return new Intl.DisplayNames([lang], { type: 'region' }).of(code); } catch (e) { return code; }
  };
  function own(o, lang) { return lang === 'hi' && o.hi ? o.hi : o.name; }
  // always the place and its state: Anand, Gujarat
  api.full = function (r, lang) { return own(r, lang) + ', ' + (r.country ? api.country(r.country, lang) : own(stateOf(r), lang)); };
  api.parts = function (r, lang) {
    return { tehsil: r.tehsil || '', district: r.country ? '' : own(data.districts[r.district], lang), kind: r.kind, old: r.old };
  };
})(this);
