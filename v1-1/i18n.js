/* Site language: English or Hindi.
   index.html is written in English. HINDI below maps each English text to its Hindi; a text with
   no entry simply stays in English. To change a translation, edit the right-hand side.
   T(text, values) translates one text; {name} parts are filled from values. script.js uses it for
   everything it writes, and redraws when the "inkarmiq:lang" event fires. */
(function () {
  'use strict';

  var HINDI = {
    /* the finished Kundli */
    'Download PDF': 'PDF डाउनलोड करें',
    'Kundali report for': 'कुंडली रिपोर्ट',
    'Ankit ji': 'अंकित जी',
    'Vedic astrology in plain language.': 'वैदिक ज्योतिष, आसान भाषा में।',
    'What it means': 'इसका मतलब',
    'Saturn is in the 12th house. Count 1 from there: 1, 2, 3, 4, 5. Mercury sits in the fifth.': 'शनि बारहवें भाव में है। वहीं से 1 गिनें: 1, 2, 3, 4, 5। बुध पाँचवें पर बैठा है।',
    'In the Nadi tradition Saturn is karma; Mercury 5th from it says the work involves writing, accounts and rules. Government office work fits this fully.': 'नाड़ी परंपरा में शनि कर्म है; उससे पाँचवाँ बुध बताता है कि काम लेखन, हिसाब और नियमों से जुड़ा है। सरकारी दफ़्तर का काम इससे पूरी तरह मेल खाता है।',
    'April – August 2027': 'अप्रैल – अगस्त 2027',
    'Most favorable': 'सबसे अनुकूल',
    'Your privacy': 'आपकी गोपनीयता',
    'We keep your question and this answer for 90 days, then delete them automatically. Please download this PDF if you want to keep it. Your birth details are saved only if you chose to save your chart, and you can delete them any time from the app.': 'हम आपका सवाल और यह जवाब 90 दिन तक रखते हैं, फिर वे अपने आप मिट जाते हैं। इसे रखना चाहें तो यह PDF डाउनलोड कर लें। आपके जन्म विवरण तभी सेव होते हैं जब आपने अपनी कुंडली सेव करना चुना हो, और आप उन्हें ऐप से कभी भी मिटा सकते हैं।',
    'Your Kundali': 'आपकी कुंडली',
    'Sample answer': 'नमूना जवाब',
    'For Ankit ji': 'अंकित जी के लिए',
    'delivered in 31 hours': '31 घंटे में दिया गया',
    '"When will I get a government job?"': '"मुझे सरकारी नौकरी कब मिलेगी?"',
    'Direct answer': 'सीधा जवाब',
    'April to August 2027 is your strongest window. Until then, don\'t ease off on applications and preparation; the result comes together with the effort.': 'अप्रैल से अगस्त 2027 आपका सबसे मज़बूत समय है। तब तक आवेदन और तैयारी में ढील न दें; नतीजा मेहनत के साथ ही आता है।',
    'What the chart shows': 'कुंडली क्या बताती है',
    'Example North Indian chart': 'उत्तर भारतीय कुंडली का नमूना',
    'Example chart, sample planet positions. Numbers mark the zodiac signs.': 'नमूना कुंडली, ग्रहों की स्थिति भी नमूना है। अंक राशियाँ दिखाते हैं।',
    'Sutra: Mercury 5th from Saturn': 'सूत्र: शनि से पाँचवाँ बुध',
    'Source: Bhrigu Nandi Nadi tradition': 'स्रोत: भृगु नंदी नाड़ी परंपरा',
    'Timeline': 'समयरेखा',
    'Now – March 2027': 'अभी – मार्च 2027',
    'A time to prepare. Keep applying; results will feel slow.': 'तैयारी का समय। आवेदन करते रहें; नतीजे धीमे लगेंगे।',
    'Jupiter\'s transit connects with the house of karma while Mercury\'s antardasha runs. Strong yogas for interviews and selection.': 'बुध की अंतर्दशा के दौरान गुरु का गोचर कर्म भाव से जुड़ता है। इंटरव्यू और चयन के मज़बूत योग।',
    'Best days: 14–28 May 2027': 'सबसे अच्छे दिन: 14–28 मई 2027',
    'September – December 2027': 'सितंबर – दिसंबर 2027',
    'Joining and stability. The first posting may be far from home.': 'जॉइनिंग और स्थिरता। पहली पोस्टिंग घर से दूर हो सकती है।',
    'What to do': 'क्या करें',
    'Focus on written exams; your Mercury is strong at writing. Start preparing for one new exam before March.': 'लिखित परीक्षाओं पर ध्यान दें; आपका बुध लेखन में मज़बूत है। मार्च से पहले एक नई परीक्षा की तैयारी शुरू करें।',
    '3 simple remedies': '3 आसान उपाय',
    'On Saturdays, give food or help to someone who does hard physical work.': 'शनिवार को किसी मेहनत-मज़दूरी करने वाले को भोजन या मदद दें।',
    'On Wednesdays, teach a student for an hour.': 'बुधवार को किसी विद्यार्थी को एक घंटा पढ़ाएँ।',
    'Study at a fixed time every day; Saturn is pleased by discipline.': 'हर दिन तय समय पर पढ़ें; शनि अनुशासन से प्रसन्न होते हैं।',
    'The effort is yours; timing will simply support it. All the best.': 'मेहनत आपकी है; समय बस उसका साथ देगा। शुभकामनाएँ।',
    'Research by Harshit Pandey · InKarmIQ': 'शोध: हर्षित पांडेय · InKarmIQ',
    'Want to see all of 2027?': 'पूरा 2027 देखना चाहते हैं?',
    'Year Ahead 2027 covers career, money and relationships for every month. Launch price ₹299 (then ₹399).': 'Year Ahead 2027 में हर महीने का करियर, धन और रिश्ते शामिल हैं। लॉन्च कीमत ₹299 (फिर ₹399)।',
    /* page */
    'InKarmiq — Astrology That Remembers, Explains and Learns': 'InKarmiq — ज्योतिष जो याद रखे, समझाए और सीखे',
    'Home': 'होम',
    "Today's sky": 'आज का आकाश',
    'My Kundali': 'मेरी कुंडली',
    'Blog': 'ब्लॉग',
    'Powered by InQuantic AI': 'InQuantic AI द्वारा संचालित',
    'Blogs': 'ब्लॉग',
    'Light': 'लाइट',
    'Dark': 'डार्क',
    'Version': 'वर्शन',
    'Language': 'भाषा',
    'Sections': 'भाग',
    'Main': 'मुख्य',
    'InKarmiq home': 'InKarmiq होम',
    'Switch to light mode': 'लाइट मोड चुनें',
    'Switch to dark mode': 'डार्क मोड चुनें',
    'Mute background music': 'संगीत बंद करें',
    'Unmute background music': 'संगीत चालू करें',
    'Astrology that remembers, explains and learns.': 'ज्योतिष जो याद रखे, समझाए और सीखे।',
    'Menu': 'मेन्यू',
    'Astrology': 'ज्योतिष',
    'that remembers,': 'जो याद रखे,',
    'explains and learns.': 'समझाए और सीखे।',
    'Live Gochar, Kundli and Panchang for any city, calculated': 'किसी भी शहर का लाइव गोचर, कुंडली और पंचांग,',
    'to the arc-second and explained in plain language.': 'सटीक गणना और आसान भाषा में।',
    'Vedic astrology in plain language. Follow the planets live from any city, or enter your birth details to read your own kundali.': 'वैदिक ज्योतिष, आसान भाषा में। किसी भी शहर से ग्रहों की चाल लाइव देखें, या जन्म विवरण भरकर अपनी कुंडली पढ़ें।',
    'Create my Kundali': 'मेरी कुंडली बनाएँ',
    'Ask a question': 'सवाल पूछें',
    'Choose the date': 'तारीख चुनें',
    'choose another year': 'दूसरा साल चुनें',
    'Previous': 'पिछला',
    'Next': 'अगला',
    'Write the time like 6:30.': 'समय ऐसे लिखें: 6:30',
    'Choose AM or PM.': 'AM या PM चुनें।',
    'Not done yet': 'अभी बाकी',
    'Have a specific question?': 'कोई खास सवाल है?',
    'Ask': 'पूछें',
    'Nakshatras': 'नक्षत्र',
    'Grahas': 'ग्रह',
    'Years of transits': 'वर्षों के गोचर',
    'Cities': 'शहर',

    /* blog */
    'Notes on Vedic astrology, written to be understood. These are sample posts for now; real articles are on the way.': 'वैदिक ज्योतिष पर लेख, जो आसानी से समझ आएँ। अभी ये नमूना लेख हैं; असली लेख जल्द आ रहे हैं।',
    'Basics': 'मूल बातें',
    'What a Kundali actually shows': 'कुंडली असल में क्या बताती है',
    'The twelve houses, nine grahas and the ascendant, explained without jargon, and what each one can and cannot tell you.': 'बारह भाव, नौ ग्रह और लग्न, बिना कठिन शब्दों के। जानें कि हर एक क्या बता सकता है और क्या नहीं।',
    '18 Dec 2026 · 6 min read': '18 दिसंबर 2026 · 6 मिनट',
    'Transits': 'गोचर',
    'Reading Gochar: how transits touch your chart': 'गोचर समझें: ग्रहों की चाल आपकी कुंडली को कैसे छूती है',
    'Why the same planetary movement feels different for different people, and how to read a transit against your own birth chart.': 'एक ही ग्रह की चाल अलग-अलग लोगों पर अलग असर क्यों करती है, और अपनी जन्म कुंडली से गोचर कैसे पढ़ें।',
    '11 Dec 2026 · 8 min read': '11 दिसंबर 2026 · 8 मिनट',
    'The 27 Nakshatras, one line each': '27 नक्षत्र, एक-एक पंक्ति में',
    'A quick reference to the lunar mansions: their ruling graha, their symbol and the quality each is known for.': 'सभी नक्षत्रों की झटपट जानकारी: स्वामी ग्रह, प्रतीक और हर एक का खास गुण।',
    '4 Dec 2026 · 5 min read': '4 दिसंबर 2026 · 5 मिनट',
    'Panchang': 'पंचांग',
    'Tithi, Vara, Yoga, Karana: the daily Panchang': 'तिथि, वार, योग, करण: रोज़ का पंचांग',
    'The five limbs of the Hindu calendar and how they are calculated for your city, not just for one reference location.': 'हिंदू पंचांग के पाँच अंग, और इनकी गणना किसी एक जगह के लिए नहीं, आपके शहर के लिए कैसे होती है।',
    '27 Nov 2026 · 7 min read': '27 नवंबर 2026 · 7 मिनट',
    'Dasha': 'दशा',
    'Vimshottari Dasha in plain language': 'विंशोत्तरी दशा, आसान भाषा में',
    'How the 120-year planetary period system is worked out from the Moon, and what a change of period really means.': '120 साल की ग्रह दशा चंद्रमा से कैसे निकाली जाती है, और दशा बदलने का असल मतलब क्या है।',
    '20 Nov 2026 · 9 min read': '20 नवंबर 2026 · 9 मिनट',
    'Accuracy': 'सटीकता',
    'Why the arc-second matters': 'छोटी-सी सटीकता क्यों मायने रखती है',
    'A few seconds of arc can move a planet across a boundary. Here is how small errors in birth time and position change a reading.': 'कुछ विकला का अंतर भी ग्रह को अगली राशि या नक्षत्र में ले जा सकता है। जानें कि जन्म समय और ग्रह स्थिति की छोटी गलतियाँ फल को कैसे बदल देती हैं।',
    '13 Nov 2026 · 4 min read': '13 नवंबर 2026 · 4 मिनट',

    /* pop-up form */
    'Ask InKarmiq': 'InKarmiq से पूछें',
    'Close': 'बंद करें',
    'Get your complete Kundali, or a clear answer to one specific question.': 'अपनी पूरी कुंडली पाएँ, या किसी एक सवाल का साफ़ जवाब।',
    'What would you like?': 'आप क्या चाहते हैं?',
    'Full Kundali': 'पूरी कुंडली',
    'One question': 'एक सवाल',
    'Two questions': 'दो सवाल',
    'Ask one question': 'एक सवाल पूछें',
    'Your complete chart: 30+ pages on every area of life, with one follow-up question included.': 'आपकी पूरी कुंडली: जीवन के हर क्षेत्र पर 30+ पन्ने, साथ में एक सवाल पूछने का मौका।',
    'One life area, one question. An answer with dates and remedies within 48 hours.': 'जीवन का एक क्षेत्र, एक सवाल। 48 घंटे में तारीखों और उपायों के साथ जवाब।',
    'Your details are used only for your chart.': 'आपका विवरण सिर्फ़ आपकी कुंडली के लिए इस्तेमाल होता है।',
    'Numbers mark the 12 houses.': 'अंक 12 भाव दिखाते हैं।',
    'From abroad: $5 per question': 'विदेश से: $5 प्रति सवाल',
    'From abroad: $5 per question · Your details are used only for your chart.': 'विदेश से: $5 प्रति सवाल · आपका विवरण सिर्फ़ आपकी कुंडली के लिए इस्तेमाल होता है।',
    'Birth details': 'जन्म विवरण',
    'Name': 'नाम',
    'Date of birth (DOB)': 'जन्म तिथि',
    'Time of birth (TOB)': 'जन्म समय',
    'Place of birth (POB)': 'जन्म स्थान',
    'City, state': 'शहर, राज्य',
    "Not sure of the exact time (we'll say how much it matters)": 'सही समय पक्का नहीं है (हम बताएँगे कि इससे कितना फ़र्क पड़ता है)',
    'Which area of life?': 'जीवन का कौन-सा क्षेत्र?',
    '(just one)': '(सिर्फ़ एक)',
    'Career / Job': 'करियर / नौकरी',
    'Business': 'व्यवसाय',
    'Marriage': 'विवाह',
    'Relationships': 'रिश्ते',
    'Children': 'संतान',
    'Money': 'धन',
    'Education': 'शिक्षा',
    'Home & property': 'घर और संपत्ति',
    'Abroad': 'विदेश',
    'Choose one area of life.': 'जीवन का एक क्षेत्र चुनें।',
    "We don't take health, court-case or stock-investment questions.": 'हम स्वास्थ्य, कोर्ट केस या शेयर निवेश से जुड़े सवाल नहीं लेते।',
    'Your one question': 'आपका एक सवाल',
    'Your two questions': 'आपके दो सवाल',
    'Write your question.': 'अपना सवाल लिखें।',
    'Example: "When will I get a government job?"': 'उदाहरण: "मुझे सरकारी नौकरी कब मिलेगी?"',
    'First question': 'पहला सवाल',
    'Second question': 'दूसरा सवाल',
    '{n} more questions × {price}': '{n} और सवाल × {price}',
    'Question {n}': 'सवाल {n}',
    'Your {n} questions': 'आपके {n} सवाल',
    '{n} questions': '{n} सवाल',
    'Add another question': 'एक और सवाल जोड़ें',
    'About this': 'इसके बारे में',
    'Ask your questions': 'अपने सवाल पूछें',
    'One life area for each question. Answers with dates and remedies within 48 hours.': 'हर सवाल के लिए जीवन का एक क्षेत्र। 48 घंटे में तारीखों और उपायों के साथ जवाब।',
    'Remove': 'हटाएँ',
    'How soon do you need it?': 'जवाब कब तक चाहिए?',
    'Standard · within 48 hours': 'सामान्य · 48 घंटे में',
    'Most questions': 'ज़्यादातर सवालों के लिए',
    'Urgent · within 6 hours': 'तुरंत · 6 घंटे में',
    'One fee for all your questions · limited slots each day': 'सभी सवालों के लिए एक ही शुल्क · रोज़ सीमित जगह',
    'No extra fee': 'कोई अतिरिक्त शुल्क नहीं',
    'Urgent fee': 'तुरंत जवाब का शुल्क',
    'Urgent fee, all questions': 'तुरंत जवाब का शुल्क, सभी सवाल',
    'Anything on your mind?': 'मन में कोई बात है?',
    '(optional)': '(वैकल्पिक)',
    'A few lines about what you would like us to look at closely': 'कुछ पंक्तियों में लिखें कि हम किस बात पर खास ध्यान दें',
    'Where should we send it?': 'हम इसे कहाँ भेजें?',
    'WhatsApp number': 'WhatsApp नंबर',
    '10-digit number': '10 अंकों का नंबर',
    'Email': 'ईमेल',
    'Your consent': 'आपकी सहमति',
    'Required': 'ज़रूरी',
    'Please tick this so we can use your details.': 'कृपया इस पर टिक करें ताकि हम आपका विवरण इस्तेमाल कर सकें।',
    'Save my chart for future answers and updates.': 'आगे के जवाबों और अपडेट के लिए मेरी कुंडली सेव करें।',
    'Send me offers and news on WhatsApp and email.': 'मुझे WhatsApp और ईमेल पर ऑफ़र और खबरें भेजें।',
    'Use my details to create my Kundali.': 'मेरी कुंडली बनाने के लिए मेरा विवरण इस्तेमाल करें।',
    'Use my details to answer this question.': 'इस सवाल का जवाब देने के लिए मेरा विवरण इस्तेमाल करें।',
    'Continue': 'आगे बढ़ें',
    'Continue · {price}': 'आगे बढ़ें · {price}',
    'urgent': 'तुरंत',
    'standard': 'सामान्य',

    /* messages under the fields */
    'Please enter your name.': 'कृपया अपना नाम लिखें।',
    'Enter your date of birth.': 'अपनी जन्म तिथि भरें।',
    'Enter the time, or tick the box below if you are not sure.': 'समय भरें, या पक्का न हो तो नीचे के बॉक्स पर टिक करें।',
    'Enter the city or town you were born in.': 'वह शहर या कस्बा लिखें जहाँ आपका जन्म हुआ।',
    'Enter a 10-digit Indian mobile number.': '10 अंकों का भारतीय मोबाइल नंबर भरें।',
    '4-digit code from WhatsApp': 'WhatsApp पर आया 4 अंकों का कोड',
    '4-digit code from your email': 'ईमेल पर आया 4 अंकों का कोड',
    'Enter the 4-digit code.': '4 अंकों का कोड भरें।',
    'Send code on WhatsApp': 'WhatsApp पर कोड भेजें',
    'Send code by email': 'ईमेल पर कोड भेजें',
    'The short version': 'संक्षेप में',
    'Focus on written exams': 'लिखित परीक्षाओं पर ध्यान दें',
    'Confirmed': 'पुष्टि हो गई',
    'Enter a valid email address.': 'सही ईमेल पता भरें।',
    'You need to be 18 or older to order.': 'ऑर्डर करने के लिए आपकी उम्र 18 साल या ज़्यादा होनी चाहिए।',

    /* smart check */
    'We don’t take health questions': 'हम स्वास्थ्य से जुड़े सवाल नहीं लेते',
    'For a health emergency, please see a doctor or call 112 first.': 'स्वास्थ्य की आपात स्थिति में पहले डॉक्टर से मिलें या 112 पर कॉल करें।',
    'We don’t take questions about death': 'हम मृत्यु से जुड़े सवाल नहीं लेते',
    'If you are going through a hard time, please talk to someone you trust, or call 112 in an emergency.': 'अगर आप मुश्किल समय से गुज़र रहे हैं, तो किसी भरोसेमंद व्यक्ति से बात करें, या आपात स्थिति में 112 पर कॉल करें।',
    'We don’t take court-case questions': 'हम कोर्ट केस से जुड़े सवाल नहीं लेते',
    'Please ask a lawyer about legal matters. You can ask about another area of life here.': 'कानूनी मामलों के लिए कृपया वकील से पूछें। यहाँ आप जीवन के किसी और क्षेत्र के बारे में पूछ सकते हैं।',
    'We don’t take stock-investment questions': 'हम शेयर निवेश से जुड़े सवाल नहीं लेते',
    'You can still ask about money in general, such as savings or income.': 'आप धन के बारे में आम सवाल पूछ सकते हैं, जैसे बचत या आय।',
    'This looks like {n} questions': 'ये {n} सवाल लग रहे हैं',
    'So each one gets full attention, we split them:': 'हर सवाल पर पूरा ध्यान मिले, इसलिए हमने इन्हें अलग कर दिया:',
    'Keep only the first': 'सिर्फ़ पहला रखें',
    'Ask both · +{price}': 'दोनों पूछें · +{price}',
    'Ask all {n} · +{price}': 'सभी {n} पूछें · +{price}',
    'Ask the first {n} · +{price}': 'पहले {n} पूछें · +{price}',
    'This sounds like {area}': 'यह सवाल इस क्षेत्र का लगता है: {area}',
    'You chose {area} above.': 'आपने ऊपर {area} चुना है।',
    'Switch to {area}': '{area} चुनें',

    /* review and confirmation */
    'Your Kundali is ready to order': 'आपकी कुंडली ऑर्डर के लिए तैयार है',
    'Your question is ready': 'आपका सवाल तैयार है',
    'Your questions are ready': 'आपके सवाल तैयार हैं',
    'Check the details below before paying.': 'भुगतान से पहले नीचे दिया विवरण जाँच लें।',
    'What you get': 'आपको क्या मिलेगा',
    '30+ pages covering every area of life': 'जीवन के हर क्षेत्र पर 30+ पन्ने',
    'One follow-up question included': 'साथ में एक सवाल पूछने का मौका',
    'A direct answer, in the very first line': 'पहली ही पंक्ति में सीधा जवाब',
    'A dated timeline: when to move, when to wait': 'तारीखों के साथ समयरेखा: कब आगे बढ़ें, कब रुकें',
    'The sutra from your chart, with the math': 'आपकी कुंडली का सूत्र, गणना के साथ',
    '3 simple remedies, no gemstones or expense': '3 आसान उपाय, बिना रत्न या खर्च के',
    'UPI · Card · Netbanking': 'UPI · कार्ड · नेटबैंकिंग',
    'Astrology is guidance, not a guarantee.': 'ज्योतिष मार्गदर्शन है, गारंटी नहीं।',
    'Edit': 'बदलें',
    'Save': 'सेव करें',
    'Cancel': 'रद्द करें',
    'Not added': 'नहीं दिया',
    'Edit details': 'विवरण बदलें',
    'Born': 'जन्म',
    'Exact time not certain': 'सही समय पक्का नहीं',
    'Question': 'सवाल',
    'Questions': 'सवाल',
    'Answer': 'जवाब',
    'Urgent, within 6 hours': 'तुरंत, 6 घंटे में',
    'Standard, within 48 hours': 'सामान्य, 48 घंटे में',
    'Your note': 'आपकी बात',
    'Date of birth': 'जन्म तिथि',
    'Time of birth': 'जन्म समय',
    'Place of birth': 'जन्म स्थान',
    'Not certain': 'पक्का नहीं',
    'Your question': 'आपका सवाल',
    'Your questions': 'आपके सवाल',
    'Delivery': 'जवाब कहाँ भेजें',
    'Send to': 'यहाँ भेजें',
    'Total': 'कुल',
    'Pay {price}': '{price} भुगतान करें',
    'Answer within {n} hours. If we’re late, you get a full refund automatically.': '{n} घंटे में जवाब। देर हुई तो पूरा पैसा अपने आप वापस।',
    'Processing…': 'भुगतान हो रहा है…',
    'Thank you, {name}': 'धन्यवाद, {name}',
    'One of the two is required.': 'दोनों में से एक ज़रूरी है।',
    'Enter your WhatsApp number or your email.': 'अपना WhatsApp नंबर या ईमेल भरें।',
    'Your answer will reach you by {when}, on WhatsApp.': 'आपका जवाब {when} तक WhatsApp पर पहुँच जाएगा।',
    'Your answer will reach you by {when}, by email.': 'आपका जवाब {when} तक ईमेल पर पहुँच जाएगा।',
    'Your answers will reach you by {when}, on WhatsApp.': 'आपके जवाब {when} तक WhatsApp पर पहुँच जाएँगे।',
    'Your answers will reach you by {when}, by email.': 'आपके जवाब {when} तक ईमेल पर पहुँच जाएँगे।',
    'We’ll send your Kundali on WhatsApp as soon as it is ready.': 'तैयार होते ही हम आपकी कुंडली WhatsApp पर भेज देंगे।',
    'We’ll send your Kundali by email as soon as it is ready.': 'तैयार होते ही हम आपकी कुंडली ईमेल पर भेज देंगे।',
    'Kundali sent on WhatsApp': 'कुंडली WhatsApp पर भेजी गई',
    'Kundali sent by email': 'कुंडली ईमेल पर भेजी गई',
    'Answer sent on WhatsApp': 'जवाब WhatsApp पर भेजा गया',
    'Answer sent by email': 'जवाब ईमेल पर भेजा गया',
    'Answers sent on WhatsApp': 'जवाब WhatsApp पर भेजे गए',
    'Answers sent by email': 'जवाब ईमेल पर भेजे गए',
    'Your answer will reach you by {when}, on WhatsApp and email.': 'आपका जवाब {when} तक WhatsApp और ईमेल पर पहुँच जाएगा।',
    'Your answers will reach you by {when}, on WhatsApp and email.': 'आपके जवाब {when} तक WhatsApp और ईमेल पर पहुँच जाएँगे।',
    'We’ll send your Kundali on WhatsApp and email as soon as it is ready.': 'तैयार होते ही हम आपकी कुंडली WhatsApp और ईमेल पर भेज देंगे।',
    'Order received · {price}': 'ऑर्डर मिल गया · {price}',
    'Question received · {price}': 'सवाल मिल गया · {price}',
    'Questions received · {price}': 'सवाल मिल गए · {price}',
    'Building your chart': 'आपकी कुंडली बन रही है',
    'Reading and review': 'अध्ययन और जाँच',
    'Kundali sent on WhatsApp and email': 'कुंडली WhatsApp और ईमेल पर भेजी गई',
    'Answer sent on WhatsApp and email': 'जवाब WhatsApp और ईमेल पर भेजा गया',
    'Answers sent on WhatsApp and email': 'जवाब WhatsApp और ईमेल पर भेजे गए',
    'Preview version: no money was taken and nothing was sent.': 'यह प्रीव्यू है: कोई पैसा नहीं लिया गया और कुछ भेजा नहीं गया।',
    'Ask a new question': 'नया सवाल पूछें',
    'Done': 'हो गया'
  };

  var root = document.documentElement;
  var lang = root.lang === 'hi' ? 'hi' : 'en';      // set in the head of index.html

  function T(text, values) {
    var out = lang === 'hi' && HINDI[text] || text;
    return values ? out.replace(/\{(\w+)\}/g, function (all, key) { return key in values ? values[key] : all; }) : out;
  }

  // remember the English of everything written in index.html, so it can be switched both ways
  var texts = [], attrs = [], title = document.title;
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    var node = walker.currentNode, key = node.data.replace(/\s+/g, ' ').trim();
    if (HINDI[key] && !node.parentNode.closest('script, style, svg')) texts.push({ node: node, english: node.data, key: key });
  }
  ['aria-label', 'placeholder'].forEach(function (name) {
    Array.prototype.forEach.call(document.querySelectorAll('[' + name + ']'), function (el) {
      var english = el.getAttribute(name);
      if (HINDI[english]) attrs.push({ el: el, name: name, english: english });
    });
  });

  function show() {
    root.lang = lang;
    document.title = T(title);
    texts.forEach(function (t) {
      t.node.data = lang === 'en' ? t.english : t.english.match(/^\s*/)[0] + T(t.key) + t.english.match(/\s*$/)[0];
    });
    attrs.forEach(function (a) { a.el.setAttribute(a.name, T(a.english)); });
  }

  var select = document.getElementById('langSelect');
  select.value = lang;
  select.addEventListener('change', function () {
    lang = select.value === 'hi' ? 'hi' : 'en';
    try { localStorage.setItem('inkarmiq-lang', lang); } catch (e) {}
    show();
    window.dispatchEvent(new Event('inkarmiq:lang'));
  });
  if (lang === 'hi') show();
  delete root.dataset.translating;

  T.lang = function () { return lang; };
  T.locale = function () { return lang === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN'; };      // for dates
  window.T = T;
})();
