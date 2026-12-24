/* Smart check for the "One question" form (rules from the monetization brief):
   - health, death, court-case and stock-investment questions are not accepted
   - two questions in one text are split, so the visitor can keep one or pay for both
   - the life area is guessed, so a mismatch with the chosen one can be pointed out
   It is a simple word-and-grammar check that runs in the browser (English, common Hinglish, and Hindi:
   Devanagari words are first turned into the Hinglish or English word the rules know, see WORDS).
   To use an AI model later, keep the same return value and replace check(). */
(function (root) {
  'use strict';

  var BLOCKED = [
    ['health', /\b(health|disease|illness|ill|sick(ness)?|cancer|tumou?r|surgery|diabetes|heart attack|stroke|covid|depress(ion|ed)|anxiety|suicid\w*|kill myself|cure[ds]?|bimari|beemari|sehat|tabiyat|ilaj)\b/i],
    ['death', /\b(death|die|dying|life ?span|how long will (i|he|she|we|they) live|maut|mrityu)\b/i],
    ['court', /\b(court(?!\s+marriage)|law ?suit|litigation|legal (case|matter|battle)|police case|win (my|the|this) case|case (against|in)|bail|jail|mukadma|muqadma)\b/i],
    ['stock', /\b(stocks?|shares|share (market|price|bazaar|bazar)|trading(?! (company|business|firm))|intraday|crypto\w*|bitcoin|nifty|sensex|mutual funds?)\b/i]
  ];

  var AREAS = [
    ['Career / Job', /\b(jobs?|career|promotion|promoted|salary|naukri|interview|boss|office|workplace|employed|employment|resign)\b/i],
    ['Business', /\b(business|start ?up|vyapar|dhanda|entrepreneur|shop|company of my own|own company)\b/i],
    ['Marriage', /\b(marry|married|marriage|shaadi|shadi|vivah|wedding|husband|wife|spouse|divorce)\b/i],
    ['Relationships', /\b(relationship|boyfriend|girlfriend|love|break ?up|my ex|crush)\b/i],
    ['Children', /\b(child|children|baby|kids?|conceive|pregnan\w*|santan|bachcha|bachche)\b/i],
    ['Money', /\b(money|loan|debt|wealth|income|financ\w+|savings|paisa|rich)\b/i],
    ['Education', /\b(exams?|study|studies|college|university|degree|admission|upsc|neet|jee|padhai)\b/i],
    ['Home & property', /\b(house|home|flat|property|land|apartment|ghar|plot)\b/i],
    ['Abroad', /\b(abroad|visa|foreign|overseas|immigration|videsh|canada|usa|australia|settle in)\b/i]
  ];

  var ASK = '(?:when|will|would|should|shall|what|how|which|can|could|is|are|am|do|does|did|where|who|why|kab|kya|kaise|kaun|konsa|kahan|kyun|kyon)';
  var STARTS_ASK = new RegExp('^' + ASK + '\\b', 'i');
  // "... and when ...", ", when ...": a joiner followed by a new question word
  var JOIN = new RegExp('(?:\\s*[,;]\\s*|\\s+)(?:(?:and|also|plus|then|aur|&)\\s+)+(?=' + ASK + '\\b)|\\s*[,;]\\s*(?=' + ASK + '\\b)', 'gi');
  // "When will I get a job and get married": same opening, second verb
  var SHARED = new RegExp('^(' + ASK + '\\s+(?:(?:will|should|can|do|am)\\s+)?(?:i|we)\\s+)(.+?)\\s+(?:and|aur|&)\\s+((?:get|start|have|buy|move|go|find|marry|settle|become|clear|pass|build)\\b.+)$', 'i');

  // Hindi word order puts the question word in the middle: "shaadi kab hogi aur naukri kab lagegi"
  var HINDI_ASK = /\b(kab|kya|kaise|kaun|konsa|kahan|kyun|kyon|kitna|kitne)\b/i;

  // Devanagari -> the word the rules above know. Spelling with or without a nukta both match.
  var WORDS = {};
  [['health', 'स्वास्थ्य सेहत तबीयत तबियत बीमारी बीमार रोग इलाज कैंसर ऑपरेशन सर्जरी डायबिटीज मधुमेह डिप्रेशन अवसाद आत्महत्या खुदकुशी'],
    ['maut', 'मौत मृत्यु मरना मरूंगा मरूँगा मरूंगी मरूँगी मरेगा मरेगी मरेंगे'], ['court', 'कोर्ट अदालत कचहरी'], ['mukadma', 'मुकदमा मुकदमे'], ['jail', 'जेल जमानत'], ['legal case', 'केस'],
    ['shares', 'शेयर शेयरों स्टॉक'], ['trading', 'ट्रेडिंग'], ['crypto', 'क्रिप्टो बिटकॉइन'], ['nifty', 'निफ्टी सेंसेक्स'],
    ['naukri', 'नौकरी नौकरियां करियर कैरियर प्रमोशन पदोन्नति वेतन तनख्वाह इंटरव्यू जॉब'], ['business', 'व्यापार व्यवसाय बिजनेस बिज़नेस धंधा कारोबार दुकान'],
    ['shaadi', 'शादी विवाह ब्याह पति पत्नी तलाक'], ['marriage', 'मैरिज'], ['love', 'प्यार प्रेम रिश्ता रिश्ते प्रेमी प्रेमिका ब्रेकअप'], ['santan', 'संतान बच्चा बच्चे बच्चों गर्भ गर्भवती'],
    ['money', 'पैसा पैसे पैसों धन कर्ज कर्जा लोन आमदनी आय बचत'], ['padhai', 'पढ़ाई परीक्षा कॉलेज डिग्री एडमिशन यूपीएससी नीट'], ['ghar', 'घर मकान फ्लैट जमीन प्लॉट संपत्ति प्रॉपर्टी'], ['videsh', 'विदेश वीजा कनाडा अमेरिका ऑस्ट्रेलिया'],
    ['kab', 'कब'], ['kya', 'क्या'], ['kaise', 'कैसे कैसा कैसी'], ['kaun', 'कौन'], ['konsa', 'कौनसा कौनसी'], ['kahan', 'कहां कहाँ'], ['kyun', 'क्यों'], ['kitna', 'कितना कितनी'], ['kitne', 'कितने'], ['aur', 'और']
  ].forEach(function (pair) { pair[1].split(' ').forEach(function (w) { WORDS[bareWord(w)] = pair[0]; }); });
  function bareWord(w) { return w.normalize('NFD').replace(/\u093C/g, '').replace(/\u0901/g, '\u0902'); }
  function known(s) { return s.replace(/[\u0900-\u0963\u0970-\u097F]+/g, function (w) { return WORDS[bareWord(w)] || w; }); }

  function words(s) { return s.split(/\s+/).filter(Boolean).length; }
  function tidy(s) {
    s = s.replace(/^[\s,;.\u0964&-]+|[\s,;.\u0964&-]+$/g, '').replace(/^(?:and|also|plus|then|aur|\u0914\u0930)\s+/i, '');
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return /[?]$/.test(s) ? s : s + '?';
  }
  function areasIn(s) { return AREAS.filter(function (a) { return a[1].test(known(s)); }).map(function (a) { return a[0]; }); }

  function split(text) {
    var found = [], lead = '';
    // sentences first; text before a question ("I am 30.") stays with the question after it
    (text.match(/[^?.!\u0964\n]+[?.!\u0964\n]*/g) || []).forEach(function (sentence) {
      var s = sentence.trim();
      if (!s) return;
      var parts = s.replace(JOIN, '\u0001').split('\u0001');
      var hindi = s.split(/\s*,?\s+(?:aur|and|\u0914\u0930)\s+/i);
      if (parts.length === 1 && hindi.length > 1 && hindi.every(function (p) { return HINDI_ASK.test(known(p)) && words(p) > 1; })) parts = hindi;
      // only split when both sides can stand alone, so "When and how will I..." stays whole
      var whole = parts.length > 1 && parts.some(function (p) { return words(p) < 3; });
      (whole ? [s] : parts).forEach(function (p) {
        p = p.trim();
        var bare = p.replace(/^(?:and|also|plus|then|aur|\u0914\u0930)\s+/i, '');
        var asks = /\?/.test(p) || STARTS_ASK.test(bare) || HINDI_ASK.test(known(bare));
        if (!asks || words(bare) < 2) { lead += (lead ? ' ' : '') + p; return; }
        var m = bare.replace(/[?.!\s]+$/, '').match(SHARED), a = m && areasIn(m[2]), b = m && areasIn(m[3]);
        var two = m && a.length && b.length && a.indexOf(b[0]) < 0 ? [m[1] + m[2], m[1] + m[3]] : [bare];
        two.forEach(function (q) { found.push((lead ? lead + ' ' : '') + tidy(q)); lead = ''; });
      });
    });
    return found;
  }

  function check(text) {
    text = String(text || '').trim();
    var blocked = BLOCKED.filter(function (b) { return b[1].test(known(text)); })[0];
    var areas = areasIn(text);
    return {
      blocked: blocked ? blocked[0] : null,         // 'health' | 'death' | 'court' | 'stock' | null
      questions: text ? split(text) : [],           // one entry per question found
      area: areas.length === 1 ? areas[0] : null    // only when it is clear
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { check: check };
  else root.checkQuestion = check;
})(this);
