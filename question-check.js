/* Reads what a visitor wrote in the question box (rules from the monetization brief). Called once, when they press Confirm:
   - finds each question, also without any punctuation, in English, Hindi or Marathi, in either script, or mixed
   - finds the same question asked twice, also in another language, and counts it once
   - works out the area of life; the visitor is never asked for it
   - health, death, court-case and stock-investment questions are not accepted
   It is a word list with some grammar and runs in the browser, so it costs nothing. For an AI model later: replace
   readQuestion() at the end by a call to your server that returns the same object. script.js calls it once for each text. */
(function (root) {
  'use strict';

  var GENERAL = 'Life in general';               // a question that fits no other area
  var C = 'Career / Job', B = 'Business', M = 'Marriage', R = 'Relationships', K = 'Children', F = 'Money', E = 'Education', H = 'Home & property', A = 'Abroad';

  /* What words mean: [meaning, area, weight, English, Hindi and Marathi in English letters, in Devanagari].
     Weight 2: the word names the area, 1: it hints at it. A star stands for any ending ("lagn*": lagna, lagnacha, lagnasathi).
     The spelling in English letters need not be exact, see sound(). */
  var MEANINGS = [
    ['job', C, 2, 'job jobs career careers employed employment unemployed profession interview interviews', 'nokr* nokar* rojgar* jab', 'नौकरी* नौकरि* नोकरी* नोकऱ्* करियर* कैरियर* जॉब* रोजगार* इंटरव्यू* मुलाखत*'],
    ['job', C, 1, 'work working workplace office', 'kaam kaamdhanda kam', 'काम कामधंदा ऑफिस'],
    ['promotion', C, 2, 'promotion promotions promoted appraisal', 'badhti padonnati badhati', 'प्रमोशन* पदोन्नत* बढ़ती बढती'],
    ['salary', C, 2, 'salary increment hike', 'pagar* tankha tankhva tankhah vetan*', 'वेतन* तनख्वाह तनखा पगार* सैलरी'],
    ['transfer', C, 2, 'transfer transferred', 'badli tabadla', 'बदली ट्रांसफर* तबादला'],
    ['resign', C, 2, 'resign resignation', 'rajinama istifa istifaa', 'राजीनामा इस्तीफा'],
    ['government', C, 1, 'govt government gov', 'sarkari shaskiy* shasakiy*', 'सरकारी शासकीय'],
    ['private', C, 1, 'private', 'khajgi khasgi', 'प्राइवेट खाजगी खासगी निजी'],
    ['boss', C, 1, 'boss manager colleague colleagues', 'sahab saheb', 'बॉस साहेब'],
    ['business', B, 2, 'business businesses startup entrepreneur franchise', 'biznes bijnes buisness busines vyapar* vyavsay* dhand* karobar udyog*', 'व्यापार* व्यवसाय* बिजनेस* धंध* धंद* कारोबार* उद्योग*'],
    ['shop', B, 2, 'shop shops factory', 'dukan*', 'दुकान* फैक्ट्री'],
    ['partnership', B, 1, 'partnership clients client customers customer profit', 'bhagidari grahak nafa', 'भागीदारी पार्टनरशिप ग्राहक मुनाफा नफा'],
    ['marriage', M, 2, 'marry marrying married marriage marriages remarry wedding weddings', 'shadi shadhi sadi vivah* byah lagn* lagin marej', 'शादी* शादि* विवाह* ब्याह लग्न* मैरिज मॅरेज लगीन'],
    ['engagement', M, 2, 'engaged engagement', 'sagai sakharpuda', 'सगाई साखरपुडा'],
    ['divorce', M, 2, 'divorce divorced separation', 'talak* talaq* ghatasphot* ghatsfot*', 'तलाक* घटस्फोट*'],
    ['spouse', M, 1, 'husband wife spouse', 'pati patni navra navara nav* bayko bayako jivansathi jeevansathi jodidar*', 'पति पत्नी पती नवरा नवऱ्* नवरी बायको* जीवनसाथी जोडीदार*'],
    ['inlaws', M, 1, 'inlaws inlaw', 'sasural sasar*', 'ससुराल सासर*'],
    ['match', M, 1, 'manglik match matching rishta', 'rishta rishte sthal mangal', 'रिश्ता मांगलिक स्थळ'],
    ['relationship', R, 2, 'relationship relationships crush soulmate', 'sambandh* naate nate', 'रिश्ते संबंध* नाते* रिलेशनशिप'],
    ['partner', R, 2, 'girlfriend boyfriend gf bf', 'premika premi preyasi', 'प्रेमी प्रेमिका प्रेयसी गर्लफ्रेंड बॉयफ्रेंड'],
    ['partner', R, 1, 'partner', '', 'पार्टनर'],
    ['ex', R, 2, 'ex', '', 'एक्स'],
    ['breakup', R, 2, 'breakup patchup', '', 'ब्रेकअप'],
    ['love', R, 1, 'love loves loved loving dating date', 'pyar* prem* ishk mohabbat', 'प्यार* प्रेम* लव इश्क'],
    ['friend', R, 1, 'friend friends', 'dost mitra maitrin yaar', 'दोस्त मित्र* मैत्रीण'],
    ['child', K, 2, 'child children baby babies conceive pregnant pregnancy', 'santan* santati* bacha bache bachcha bachche apatya mul mule mulbal garbh*', 'संतान* संतति* बच्च* अपत्य मूल मुल मुलं मुले मुलबाळ गर्भ*'],
    ['child', K, 1, 'kid kids', '', ''],
    ['son', K, 1, 'son sons', 'beta bete mulga mulaga mulala mulacha mulachi mulache', 'बेटा बेटे मुलगा मुलाला मुलाच* मुलाचे'],
    ['daughter', K, 1, 'daughter daughters', 'beti mulgi mulagi mulila mulicha mulichi muliche', 'बेटी मुलगी मुलीला मुलीच*'],
    ['money', F, 2, 'money wealth wealthy rich income finance finances financial financially saving savings millionaire', 'pais* paise dhan shrimant srimant amir ameer karodpati crorepati kamai arthik', 'पैस* धन श्रीमंत अमीर करोड़पति आमदनी आय बचत कमाई आर्थिक उत्पन्न'],
    ['money', F, 1, 'earn earning invest investment crore crores lakh lakhs expenses', 'kamaunga kamau', 'कमाऊंगा कमाऊंगी'],
    ['loan', F, 2, 'loan loans debt debts emi', 'karj* karja* karz* udhar*', 'कर्ज* लोन* उधार*'],
    ['exam', E, 2, 'exam exams upsc mpsc ssc neet jee gate cet cat', 'pariksha* pariksh* pariksa', 'परीक्ष* यूपीएससी एमपीएससी नीट'],
    ['study', E, 2, 'study studies studying education college university degree admission scholarship', 'padhai* padhayi shiksha shikshan* abhyas*', 'पढ़ाई* शिक्षा शिक्षण* अभ्यास* कॉलेज* डिग्री एडमिशन*'],
    ['study', E, 1, 'school course phd mba masters', 'shala', 'स्कूल शाळा शाळेत'],
    ['marks', E, 1, 'marks result results rank topper', 'nikal', 'रिजल्ट निकाल मार्क्स'],
    ['house', H, 2, 'house houses flat apartment', 'makan* flat', 'मकान* फ्लैट* फ्लॅट*'],
    ['house', H, 1, 'home rent', 'ghar*', ''],
    ['house', H, 2, '', '', 'घर*'],
    ['property', H, 2, 'property land plot realestate', 'jamin* jameen* jaydad malmatta', 'जमीन* प्लॉट* संपत्ति प्रॉपर्टी* मालमत्ता जायदाद'],
    ['car', H, 1, 'car vehicle bike', 'gadi gaadi', 'गाड़ी गाडी कार'],
    ['abroad', A, 2, 'abroad visa foreign overseas immigration greencard passport', 'videsh* pardesh* bidesh', 'विदेश* परदेश* वीजा* व्हिसा* पासपोर्ट'],
    ['canada', A, 1, 'canada', '', 'कनाडा* कॅनडा*'], ['america', A, 1, 'usa america us', 'amerika*', 'अमेरिका* अमेरिके*'], ['australia', A, 1, 'australia', '', 'ऑस्ट्रेलिया*'],
    ['uk', A, 1, 'uk london england', '', 'लंडन लंदन'], ['germany', A, 1, 'germany', '', 'जर्मनी*'], ['dubai', A, 1, 'dubai', '', 'दुबई*'],
    ['settle', A, 1, 'settle settled', 'setal setl', 'सेटल'], ['travel', A, 1, 'travel', 'pravas', 'यात्रा प्रवास'],
    // meanings without an area of their own
    ['brother', '', 0, 'brother brothers', 'bhai bhau bhava*', 'भाई भाऊ भावा*'], ['sister', '', 0, 'sister sisters', 'behen behan bahan bahin* bahini*', 'बहन बहिण* बहीण'],
    ['mother', '', 0, 'mother mom mummy', 'maa aai mummi', 'माँ मां आई मम्मी'], ['father', '', 0, 'father dad papa', 'pitaji baba vadil* pita', 'पिता पिताजी पापा बाबा वडील* वडिल*'],
    ['parents', '', 0, 'parents family', 'parivar kutumb*', 'परिवार कुटुंब*'],
    ['future', '', 0, 'future ahead destiny', 'bhavishya* bhavishy* bhavitavya', 'भविष्य*'], ['luck', '', 0, 'luck lucky', 'kismat bhagya nashib* nasib*', 'किस्मत भाग्य नशीब*'],
    ['time', '', 0, 'time phase period', 'samay vakt waqt vel kal', 'समय वक्त वेळ काळ'], ['life', '', 0, 'life', 'jivan* jindagi jeevan* ayushya*', 'जीवन* जिंदगी आयुष्य*'],
    ['success', '', 0, 'success successful succeed', 'safalta yash*', 'सफलता यश*'], ['peace', '', 0, 'peace happy happiness sukh', 'sukh shanti khush anand', 'सुख शांति शांती खुश आनंद'],
    ['fame', '', 0, 'fame famous', 'prasidh*', 'प्रसिद्ध*'], ['change', '', 0, 'change switch', 'badal* badlu badlav*', 'बदल*'], ['leave', '', 0, 'leave quit', 'chhod* chod* sod*', 'छोड़* सोड*'],
    ['return', '', 0, 'back return', 'vapas vapis parat', 'वापस परत'], ['sell', '', 0, 'sell sold', 'bech* vik* ', 'बेच* विक*'], ['problem', '', 0, 'problem problems trouble issues', 'dikkat pareshani samasya adchan* tras', 'दिक्कत परेशानी समस्या अडचण* त्रास'],
    ['second', '', 0, 'second twice', 'dusri dusra', 'दूसरी दूसरा दुसरे दुसरी दुसरा'], ['stone', '', 0, 'gemstone stone', 'ratna ratn', 'रत्न'], ['remedy', '', 0, 'remedy remedies', 'upay', 'उपाय']
  ];
  // two words that mean one thing
  var PHRASES = [[/\bstart[ -]up\b/g, 'startup'], [/\bin[ -]laws?\b/g, 'inlaws'], [/\bbreak[ -]?ups?\b/g, 'breakup'], [/\bpatch[ -]?up\b/g, 'patchup'], [/\bsoul[ -]mate\b/g, 'soulmate'], [/\bgreen card\b/g, 'greencard'],
    [/\breal estate\b/g, 'realestate'], [/\blife ?(partner|sathi)\b/g, 'spouse'], [/\bjeevan sathi\b/g, 'spouse'], [/\bpay(ing)? off\b/g, 'earn'], [/\bmy (own )?company\b/g, 'business'], [/\bown company\b|\bcompany of my own\b/g, 'business'],
    [/\b(gate) exam\b/g, 'exam'], [/\bbecome (a )?(mother|father|parents?)\b/g, 'conceive'], [/\baai ba?ba?\b/g, 'parents'], [/\bi mean\b/g, 'matlab'], [/\bor not\b|\bya (nahi|nahin|nai|na)\b|\bki (nahi|nahin|nay|nai)\b/g, ' '], [/\bas well as\b/g, 'and']];

  // words that ask, and what they ask for
  var ASKS = {
    when: ['when', 'kab kb kadhi kadi kdhi kevha kavha kadhe kabtak', 'कब कधी केव्हा कधीपर्यंत'], how: ['how', 'kaise kese kaisa kaisi kesa kesi kasa kasi kashi kase kasha', 'कैसे कैसा कैसी कसा कशी कसे कसं कश्या'],
    why: ['why', 'kyu kyun kyon kyo kiu kashala kashamule', 'क्यों क्यूं कशाला कशामुळे'], where: ['where', 'kaha kahan kidhar kuthe kute kuthlya', 'कहां किधर कुठे कुठं कुठल्या'],
    who: ['who whom', 'kaun kon kisse kisase kiske konashi kunashi konasobat konacha kunasobat', 'कौन किससे कोण कोणाशी कुणाशी कोणासोबत'],
    which: ['which', 'kaunsa kaunsi konsa konsi kaunse konse konta konti konte kontya kis kontya', 'कौनसा कौनसी कौनसे कोणता कोणती कोणते कोणत्या किस'], much: ['', 'kitna kitni kitne kiti', 'कितना कितनी कितने किती'],
    what: ['what', 'kay kaay', 'काय'], whether: ['whether', 'kya kia', 'क्या']
  };
  var AUX = set('will would should shall can could is are am do does did may');
  var SUBJECT = set('i my we our he she it they there his her their you the');
  var JOINERS = set('and also plus then aur or ani aani anni tasech matlab mhanje yani means with \u0914\u0930 \u0906\u0923\u093f \u0924\u0938\u0947\u091a \u092e\u0924\u0932\u092c \u092e\u094d\u0939\u0923\u091c\u0947 \u092f\u093e\u0928\u0940');
  delete JOINERS.or; delete JOINERS.with;                             // "a job or a business" is one question
  var EITHER = set('or ya kiva kinva \u092f\u093e \u0915\u093f\u0902\u0935\u093e');
  var MINE = set('meri mera mere mujhe muje mujhko mala mla maja maji maje majya majha majhi majhe majhya mera \u092e\u0947\u0930\u0940 \u092e\u0947\u0930\u093e \u092e\u0947\u0930\u0947 \u092e\u0941\u091d\u0947 \u092e\u0932\u093e \u092e\u093e\u091d\u093e \u092e\u093e\u091d\u0940 \u092e\u093e\u091d\u0947 \u092e\u093e\u091d\u0902 \u092e\u093e\u091d\u094d\u092f\u093e');
  var MARATHI = set('mi mala mla kadhi kadi kevha kuthe kasa kashi ahe aahe majya maja maji maje majha majhi majhya sarkhi');
  // words that say nothing about the subject
  var PLAIN = set('i me my mine we our us you your he she it they them him her his their this that these those a an the of in on at to for from with by as if and or but so not no yes be am is are was were been being ' +
    'will would shall should can could may might must do does did done have has had get got getting gets go going goes come coming comes take make find finding give receive happen happening become start begin open buy buying build building own clear pass crack ' +
    'good better best nice great new soon ever now next year years month months day days very much many more any some there here please pls plz tell know want wish like think about after before into up out just really also then than sir hello hi hey namaste namaskar ' +
    'age old born birth kundali kundli question ask answer regarding related possible chance chances finally actually dear thanks thank one two three four all well again still even only through since until till by date well keep long stay see lies company currently trying');
  var PLAIN_INDIAN = 'main mai mein me mujhe mujhko muje mera meri mere apna apni apne khud ham hum hamara humara hamari ka ki ke ko se par pe tak liye bhi hi to toh na nahi nahin nai ya ek kuch koi ye yeh vo woh is us jo ho tha thi the hota hoti hote kar karna karne karu karun kare raha rahi rahe mil milne lag lagne lagta lagti hai hain h ' +
    'sakta sakti sakte chahiye chahie batao bataiye bataye bata do dijiye kripya krupaya acha achi ache naya nayi naye jaldi kabhi ab abhi bad baad pehle pahle saal sal mahine din baar fir phir pakka pakki khatam khatm tangi man guruji guru pandit panditji ji pata nahi chal chalega sahi thik theek yog baare bare raha band shuru suru mera hone hona banne aa ja le de ' +
    'mi mee mala mla ma maja majha majhi maji majya majhya maje majhe amhi aamhi amcha aamcha la cha chi che chya sathi mule karan ahe aahe ahet aahet nako pahije pahijet havi hava have sanga sang changla changli changle changlya navin khup lavkar asel nantar adhi agodar varsh varshi varsha mahina mahinyat divas shakto shakte shakel tari pan mag kiva kinva hot hote hotil jhala zala jhale ' +
    'lagnar lagnaar svatacha svatachi svatache svatah swatacha swatachi swatache nakki kahi sagla hya ya tya he ha hi te ti to madhe madhye mdhe maja lagat hotay milat yenar janar jau jayche jaycha jaychay karaycha karaychi karave karava karavi karayla kadun paryant';
  var PLAIN_DEV = 'मैं में मुझे मुझको मेरा मेरी मेरे अपना अपनी अपने हम हमारा हमारी का की के को से पर पे तक लिए भी ही तो ना न नहीं या एक कुछ कोई ये यह वो वह इस उस जो हो था थी थे होता होती कर करना करने करूं करूँ करे रहा रही रहे मिल मिलने लग लगता लगती है हैं सकता सकती चाहिए बताओ बताइए बताएं बता दो कृपया अच्छा अच्छी अच्छे नया नई नए जल्दी कभी अब अभी बाद पहले साल महीने दिन बार फिर पक्का पक्की खत्म तंगी मन गुरुजी जी पता चल सही ठीक योग बारे बंद शुरू होने होना ' +
    'मी मला माझा माझी माझे माझं माझ्या आम्ही आमचा ला चा ची चे च्या साठी आहे आहेत नाही नको पाहिजे हवी हवा हवे सांगा चांगला चांगली चांगले चांगलं चांगल्या नवीन खूप लवकर नंतर आधी वर्ष वर्षी महिना दिवस शकतो शकते तरी पण मग किंवा होत होते स्वतःचा स्वतःचे स्वतःचं स्वतःची स्वतः नक्की काही ह्या त्या हे हा ही ते ती तो मध्ये';

  var BLOCKED = [
    ['health', /\b(health|disease|illness|ill|sick(ness)?|cancer|tumou?r|surgery|diabetes|heart attack|stroke|covid|depress(ion|ed)|anxiety|suicid\w*|kill myself|cure[ds]?|bimari|beemari|bimaar|bimar|sehat|tabiyat|tabyet\w*|tabbyet\w*|ilaj|ilaaj|arogya\w*|aarogya\w*|aajar\w*|ajarpan\w*|aajarpan\w*|upchar|atmahatya|aatmahatya|khudkushi)\b/,
      'स्वास्थ्य* सेहत* तबीयत* तबियत* तब्येत* बीमार* आजार* रोग रोगी इलाज* उपचार* कैंसर कॅन्सर ऑपरेशन* सर्जरी डायबिटीज मधुमेह डिप्रेशन अवसाद नैराश्य आत्महत्या* खुदकुशी आरोग्य*'],
    ['death', /\b(death|die|dying|life ?span|how long will (i|he|she|we|they) live|maut|mout|mrityu\w*|mrutyu\w*|marnar|marun|marunga|marungi)\b/, 'मौत* मृत्यु* मृत्यू* मरण* मरना मरूंगा मरूंगी मरेगा मरेगी मरेंगे मरणार'],
    ['court', /\b(court(?! marriage)|law ?suit|litigation|legal (case|matter|battle)|police case|win (my|the|this) case|case (against|in|jitu\w*|jeet\w*|jit\w*)|bail|jail|mukadma|muqadma|khatla|khatlya\w*|kacheri|adalat)\b/, 'कोर्ट* अदालत* कचहरी मुकदमा मुकदमे खटला खटल्या* न्यायालय* जेल* जमानत जामीन केस'],
    ['stock', /\b(stocks?|shares|share (market|price|bazaar|bazar|bajar)|sher (bazar|bajar|market)|trading(?! (company|business|firm))|intraday|crypto\w*|bitcoin|nifty|sensex|mutual funds?)\b/, 'शेयर* शेअर* स्टॉक* ट्रेडिंग* क्रिप्टो* बिटकॉइन निफ्टी सेंसेक्स']
  ];

  /* ----- looking words up ----- */
  function set(list) { var o = {}; list.split(' ').forEach(function (w) { o[w] = true; }); return o; }
  // Devanagari with and without a nukta, and with either sign for a nasal, is the same word
  function bare(w) { return w.normalize('NFD').replace(/\u093C/g, '').replace(/\u0901/g, '\u0902'); }
  // people spell Hindi and Marathi in English letters as they hear it: shaadi, shadi, shaddi; naukri, nokri, naukari
  function sound(w) {
    return w.replace(/aa+/g, 'a').replace(/ee+|ii+/g, 'i').replace(/oo+|uu+/g, 'u').replace(/au|ou/g, 'o').replace(/ai|ei|ey/g, 'e').replace(/w/g, 'v').replace(/ph/g, 'f').replace(/z/g, 'j')
      .replace(/chh/g, 'ch').replace(/([a-z])\1+/g, '$1').replace(/y$/, 'i').replace(/jh/g, 'j');
  }
  var DEV = /[\u0900-\u097F]/;
  function table() { return { exact: {}, starts: [] }; }
  function put(t, words, value, change) {
    words.split(' ').forEach(function (w) {
      if (!w) return;
      if (w.slice(-1) === '*') t.starts.push([change(w.slice(0, -1)), value]);
      else if (!(change(w) in t.exact)) t.exact[change(w)] = value;
    });
  }
  function find(t, w) {
    if (Object.prototype.hasOwnProperty.call(t.exact, w)) return t.exact[w];
    var best = null, long = 0;
    t.starts.forEach(function (s) { if (w.indexOf(s[0]) === 0 && s[0].length > long) { best = s[1]; long = s[0].length; } });
    return best;
  }
  function same(w) { return w; }
  var english = table(), roman = table(), dev = table(), askEnglish = table(), askRoman = table(), askDev = table(), plainRoman = table(), plainDev = table();
  MEANINGS.forEach(function (m) { put(english, m[3], m, same); put(roman, m[4], m, sound); put(dev, m[5], m, bare); });
  Object.keys(ASKS).forEach(function (k) { put(askEnglish, ASKS[k][0], k, same); put(askRoman, ASKS[k][1], k, sound); put(askDev, ASKS[k][2], k, bare); });
  put(plainRoman, PLAIN_INDIAN, true, sound);
  put(plainDev, PLAIN_DEV, true, bare);
  var blockedDev = BLOCKED.map(function (b) { var t = table(); put(t, b[2], b[0], bare); return t; });

  // Hindi and Marathi end a sentence with the verb, so that is where one question can stop and the next begin
  var VERB = /^(ho|mil|lag|ye|ja|ban|as|rah|vadh|ghad|bhar|fit|sut|samp|jam|kar|chal|mit|tik|de|ghe|sapad|bhet|jamn|jhal)[aey]{0,2}(el|il|al|nar|en|in)$|(unga|ungi|enge|ega|egi|oga|ogi|onge|aenge|ayga|aygi|aiga|enga|engi)$/;
  var VERB_DEV = /.(\u0917\u093e|\u0917\u0940|\u0917\u0947|\u0947\u0932|\u0908\u0932|\u0940\u0932|\u090f\u0932|\u0923\u093e\u0930|\u0947\u0928|\u0908\u0928)$/;
  var IS = set('hai hain ahe aahe ahet aahet h \u0939\u0948 \u0939\u0948\u0902 \u0906\u0939\u0947 \u0906\u0939\u0947\u0924');

  // every word of the text with its place and what is known about it
  function tokens(text) {
    var list = [], re = /[A-Za-z\u00C0-\u024F]+|[\u0900-\u0963\u0970-\u097F]+|[0-9\u0966-\u096F]+/g, m;
    while ((m = re.exec(text))) {
      var w = m[0].toLowerCase(), t = { word: w, from: m.index, to: m.index + m[0].length };
      if (/^[0-9\u0966-\u096F]/.test(w)) { t.number = true; list.push(t); continue; }
      if (DEV.test(w)) {
        w = t.word = bare(w);
        t.indian = true;
        t.ask = find(askDev, w);
        t.plain = !t.ask && Object.prototype.hasOwnProperty.call(plainDev.exact, w);
        t.means = t.ask || t.plain ? null : find(dev, w);
        t.verb = !t.means && (VERB_DEV.test(w) || !!IS[w]);
        t.mine = !!MINE_DEV[w];
      } else {
        var s = sound(w);
        t.ask = find(askEnglish, w);
        t.means = t.ask ? null : find(english, w);
        t.plain = !t.ask && !t.means && !!PLAIN[w];
        t.aux = !!AUX[w];
        if (!t.ask && !t.means && !t.plain) {
          t.ask = find(askRoman, s);
          t.plain = !t.ask && Object.prototype.hasOwnProperty.call(plainRoman.exact, s);
          t.verb = !t.ask && (VERB.test(w) || !!IS[w]);
          t.means = t.ask || t.plain || t.verb ? null : find(roman, s);
          t.indian = !!(t.ask || t.plain || t.verb || t.means);
        }
        t.mine = !!MINE[s] || !!MINE[w];
      }
      t.known = !!(t.ask || t.means || t.plain || t.verb || t.aux || JOINERS[w]);
      list.push(t);
    }
    // "jail" in Marathi is "will go"
    if (list.some(function (t) { return MARATHI[t.word] || MARATHI[sound(t.word)]; })) list.forEach(function (t) { if (t.word === 'jail' || t.word === 'jael') t.verb = t.known = t.indian = true; });
    list.forEach(function (t, i) {
      var next = list[i + 1];
      // "will I ...", also in the middle: "tell me will I ..."
      if (t.aux && (i === 0 || next && SUBJECT[next.word] && next.word !== 'the')) t.asks = true;
      // Marathi: "... milel ka", Hindi: "... milegi kya"
      if ((t.word === 'ka' || t.word === '\u0915\u093e') && i && list[i - 1].verb) t.ask = 'whether';
      if (t.word === '\u0915\u093e' && i === list.length - 1 && i) t.ask = 'whether';
    });
    return list;
  }
  var MINE_DEV = {};
  Object.keys(MINE).forEach(function (w) { if (DEV.test(w)) MINE_DEV[bare(w)] = true; });

  /* ----- one piece of text: does it ask something, and about what ----- */
  function look(list, q) {
    var p = { means: {}, other: {}, asks: false, kind: '', indian: false, words: list.length };
    list.forEach(function (t, i) {
      if (t.means) p.means[t.means[0]] = true;
      else if (!t.known && !t.number && t.word.length > 2) p.other[t.indian ? t.word : sound(t.word)] = true;
      if (t.ask || t.asks) p.asks = true;
      if (t.indian) p.indian = true;
      var k = t.ask || (t.asks ? 'whether' : '');
      if (t.ask === 'whether' && list[i + 1] && /^(kar|\u0915\u0930)/.test(list[i + 1].word)) k = 'what';          // "kya karu"
      if (t.ask === 'how' && list[i + 1] && /^(many|much|long|old)$/.test(list[i + 1].word)) k = 'much';
      if (/^(what|which|how)$/.test(t.ask || '') && list[i + 1] && /^(time|year|month|date|age|soon|saal|sal|varshi)$/.test(list[i + 1].word)) k = 'when';
      if (k && (!p.kind || p.kind === 'whether')) p.kind = k;
    });
    if (p.asks && list.some(function (t) { return /^(should|chahiye|chahie|pahije|\u091a\u093e\u0939\u093f\u090f|\u092a\u093e\u0939\u093f\u091c\u0947|karava|karavi|karave|\u0915\u0930\u093e\u0935\u093e|\u0915\u0930\u093e\u0935\u0940|\u0915\u0930\u093e\u0935\u0947|\u0915\u0930\u093e\u0935\u0902)$/.test(t.word); }) && /^(whether|)$/.test(p.kind)) p.kind = 'should';
    p.topics = Object.keys(p.means).length;
    if (q && p.topics) p.asks = true;                                        // "Marriage?"
    p.full = p.asks && (p.topics > 0 || Object.keys(p.other).length > 0 && p.words > 2);
    return p;
  }

  /* ----- finding the questions ----- */
  function pieces(text) {
    var all = tokens(text), out = [], cur = [], hard = true, items = 0;
    function close(q, wasHard) { if (!cur.length) return; out.push({ list: cur, q: q, hard: wasHard }); cur = []; }
    all.forEach(function (t, i) {
      var gap = i ? text.slice(all[i - 1].to, t.from) : text.slice(0, t.from), before = cur[cur.length - 1], state = cur.length ? look(cur) : null;
      var listed = t.number && /^[.)\]:-]/.test(text.slice(t.to)) && (!i || /[\n?.!\u0964,;]|\s{2}/.test(gap) || +t.word === items + 1);       // "1. ... 2. ..."
      if (i && (/[?!\u0964\n]/.test(gap) || /\.(\s|$)/.test(gap) && !(before && before.number && cur.length === 1) || listed)) { close(/\?/.test(gap) || cur.listed, hard); hard = true; }
      else if (i && (/[,;:()\[\]|"\u201C\u201D\/\u2013\u2014&+]|\s-\s?/.test(gap))) { close(cur.listed, hard); hard = false; }
      if (listed) { items = +t.word; cur = []; cur.listed = true; return; }
      if (JOINERS[t.word]) { var q = cur.listed; close(q, hard); hard = false; return; }
      if (cur.length && state && !(before && EITHER[before.word])) {
        var next = all[i + 1], wh = cur.some(function (c) { return c.ask && !c.indian; }) && !cur.some(function (c) { return c.aux; });
        var starts = t.ask && !t.indian && next && next.aux && state.asks || t.asks && !wh && state.asks || t.mine && state.full && !(before && (before.word === 'to' || before.aux));
        var ended = before.verb && state.asks && !t.ask !== false && !t.verb && !IS[t.word] && !(t.ask === 'whether' && (!next || t.word === 'ka' || t.word === '\u0915\u093e')) && !/^(na|ki|ya|kya|\u0928\u093e|\u0915\u0940|\u092f\u093e)$/.test(t.word) && state.full;
        if (starts || ended) { close(cur.listed, hard); hard = false; }
      }
      cur.push(t);
    });
    close(/\?\s*$/.test(text) || cur.listed, hard);
    return out;
  }

  function split(text) {
    var found = [], cur = null, held = null;
    function join(a, b) { return { list: a.list.concat(b.list), q: a.q || b.q }; }
    function full(p) { return look(p.list, p.q).full; }
    pieces(text).forEach(function (p) {
      var it = look(p.list, p.q);
      if (it.full) {
        if (held) { p = join(held, p); held = null; }                  // "I am 30." stays with the question after it
        if (cur && full(cur)) { found.push(cur); cur = p; } else cur = cur ? join(cur, p) : p;
      } else if (!cur) cur = p;
      else if (!full(cur)) cur = join(cur, p);
      else if (it.asks) {                                               // "... and when?" belongs to what was just said
        if (held && look(held.list).topics) { found.push(cur); cur = join(held, p); } else cur = join(held ? join(cur, held) : cur, p);
        held = null;
      } else if (!p.hard && p.list.length < 3) cur = join(held ? join(cur, held) : cur, p);
      else held = held ? join(held, p) : p;
    });
    if (cur && held) cur = join(cur, held);
    if (cur) found.push(cur);
    return found;
  }

  function tidy(s) {
    s = s.replace(/^[\s,;.\u0964&)\]:"-]+|[\s,;.\u0964&(\[:"-]+$/g, '');
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return /[?!]$/.test(s) ? s : s + '?';
  }

  // the area that fits best; on a tie, whichever is named first
  function areaOf(list) {
    var score = {}, order = [], seen = {}, best = GENERAL, top = 0;
    list.forEach(function (t) {
      if (!t.means || !t.means[1] || seen[t.word]) return;
      seen[t.word] = true;
      if (!score[t.means[1]]) { score[t.means[1]] = 0; order.push(t.means[1]); }
      score[t.means[1]] += t.means[2];
    });
    order.forEach(function (a) { if (score[a] > top) { top = score[a]; best = a; } });
    return best;
  }
  function blockedIn(text, list) {
    var s = text.toLowerCase(), hit = null;
    if (list.some(function (t) { return t.word === 'jail' && t.verb; })) s = s.replace(/\bjail\b/g, ' ');
    BLOCKED.forEach(function (b, i) {
      if (!hit && (b[1].test(s) || list.some(function (t) { return DEV.test(t.word) && find(blockedDev[i], t.word); }))) hit = b[0];
    });
    return hit;
  }

  /* ----- the same question, asked again ----- */
  function keys(o) { return Object.keys(o); }
  function repeats(a, b) {
    var x = keys(a.means).sort().join(), y = keys(b.means).sort().join(), one = keys(a.other), two = keys(b.other);
    var shared = one.filter(function (w) { return b.other[w]; }).length;
    var kinds = a.kind === b.kind || !a.kind || !b.kind || /^(when|whether)$/.test(a.kind) && /^(when|whether)$/.test(b.kind);     // "will I" is answered by "when will I"
    if (!kinds) return false;
    if (!x && !y) return shared > 0 && shared >= Math.min(one.length, two.length) * 0.6;
    if (x !== y) return false;
    // words that are not known: a different place or name makes it another question, but only within one language can they be compared
    return !one.length || !two.length || shared > 0 || a.indian !== b.indian;
  }

  function prepare(text) {
    text = String(text || '').replace(/[\u2018\u2019`]/g, "'").replace(/'ll\b/gi, ' will').replace(/\b(can|won|don|doesn|didn|isn|aren|shouldn)'?t\b/gi, function (m, w) { return ({ won: 'will', can: 'can' }[w.toLowerCase()] || w) + ' not'; }).replace(/'m\b/gi, ' am').replace(/'(s|re|ve)\b/gi, '');
    return text;
  }
  // "When will I get a job and get married": same opening, second verb
  var SHARED = /^((?:when|will|how|should|can)\s+(?:(?:will|should|can|do|am)\s+)?(?:i|we)\s+)(.+?)\s*(?:,|\s(?:and|aur|&))\s*((?:get|start|have|buy|move|go|find|marry|settle|become|clear|pass|build)\b.+)$/i;

  function check(text) {
    text = String(text || '').trim();
    var plain = prepare(text), list = [], lower = plain.toLowerCase();
    PHRASES.forEach(function (p) {                                       // same length as before, so places in the text stay right
      lower = lower.replace(p[0], function (m) { return (p[1] + ' '.repeat(m.length)).slice(0, Math.max(m.length, 1)); });
    });
    split(lower).forEach(function (p) {
      if (!p.list.length) return;
      var from = p.list[0].from, to = p.list[p.list.length - 1].to, tail = /^\s*["')\]]*[?!]/.exec(plain.slice(to));
      // the words as written, without what was only a joiner
      var words = tidy(plain.slice(from, to) + (tail ? tail[0].trim() : ''));
      var m = words.replace(/[?.!\s]+$/, '').match(SHARED), a = m && areaOf(tokens(m[2].toLowerCase())), b = m && areaOf(tokens(m[3].toLowerCase()));
      (m && a !== GENERAL && b !== GENERAL && a !== b ? [m[1] + m[2] + '?', m[1] + m[3] + '?'] : [words]).forEach(function (w, i, both) {
        var t = both.length > 1 ? tokens(w.toLowerCase()) : p.list;
        list.push({ text: w, area: areaOf(t), blocked: blockedIn(w, t), sense: look(t, true), also: [] });
      });
    });
    var said = list.length && list.some(function (q) { return q.sense.asks || q.sense.topics || q.sense.words > 2; });
    var only = [];
    (said ? list : []).forEach(function (q) {
      var first = only.filter(function (o) { return !o.blocked === !q.blocked && repeats(o.sense, q.sense); })[0];
      if (first) first.also.push(q); else only.push(q);
    });
    if (only.length === 1 && !only[0].also.length) only[0].text = text;            // one question stays exactly as written
    // questions: each different question once: { text, area, blocked: null | 'health' | 'death' | 'court' | 'stock', also: the same one in other words, sense }
    return { questions: only };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { check: check, repeats: repeats };
  else {
    root.readQuestion = function (text) { return Promise.resolve(check(text)); };
    root.readQuestion.same = function (a, b) { return repeats(a.sense, b.sense); };
  }
})(this);
