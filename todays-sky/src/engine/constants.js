// Vedic Astrology Constants

export const PLANETS = [
  { id: 'Sun', symbol: '☉', nameEN: 'Sun', nameHI: 'सूर्य', nameTA: 'சூரியன்', nameTE: 'సూర్యుడు', nameKN: 'ಸೂರ್ಯ', nameBN: 'সূর্য', namePA: 'ਸੂਰਜ', nameMR: 'सूर्य', nameGU: 'સૂર્ય', abbrevEN: 'Su', abbrevHI: 'सू', color: 'var(--col-sun)' },
  { id: 'Moon', symbol: '☽', nameEN: 'Moon', nameHI: 'चन्द्र', nameTA: 'சந்திரன்', nameTE: 'చంద్రుడు', nameKN: 'ಚಂದ್ರ', nameBN: 'চন্দ্র', namePA: 'ਚੰਦਰਮਾ', nameMR: 'चंद्र', nameGU: 'ચંદ્ર', abbrevEN: 'Mo', abbrevHI: 'च्र', color: 'var(--col-moon)' },
  { id: 'Mars', symbol: '♂', nameEN: 'Mars', nameHI: 'मंगल', nameTA: 'செவ்வாய்', nameTE: 'కుజుడు', nameKN: 'ಮಂಗಳ', nameBN: 'মঙ্গল', namePA: 'ਮੰਗਲ', nameMR: 'मंगळ', nameGU: 'મંગળ', abbrevEN: 'Ma', abbrevHI: 'मं', color: 'var(--col-mars)' },
  { id: 'Mercury', symbol: '☿', nameEN: 'Mercury', nameHI: 'बुध', nameTA: 'புதன்', nameTE: 'బుధుడు', nameKN: 'ಬುಧ', nameBN: 'বুধ', namePA: 'ਬੁੱਧ', nameMR: 'बुध', nameGU: 'બુધ', abbrevEN: 'Me', abbrevHI: 'बु', color: 'var(--col-mercury)' },
  { id: 'Jupiter', symbol: '♃', nameEN: 'Jupiter', nameHI: 'गुरु', nameTA: 'குரு', nameTE: 'గురువు', nameKN: 'ಗುರು', nameBN: 'বৃহস্পতি', namePA: 'ਗੁਰੂ', nameMR: 'गुरु', nameGU: 'ગુરુ', abbrevEN: 'Ju', abbrevHI: 'गु', color: 'var(--col-jupiter)' },
  { id: 'Venus', symbol: '♀', nameEN: 'Venus', nameHI: 'शुक्र', nameTA: 'சுக்கிரன்', nameTE: 'శుక్రుడు', nameKN: 'ಶುಕ್ರ', nameBN: 'শুক্র', namePA: 'ਸ਼ੁੱਕਰ', nameMR: 'शुक्र', nameGU: 'શુક્ર', abbrevEN: 'Ve', abbrevHI: 'शु', color: 'var(--col-venus)' },
  { id: 'Saturn', symbol: '🪐', nameEN: 'Saturn', nameHI: 'शनि', nameTA: 'சனி', nameTE: 'శని', nameKN: 'ಶನಿ', nameBN: 'শনি', namePA: 'ਸ਼ਨੀ', nameMR: 'शनि', nameGU: 'શનિ', abbrevEN: 'Sa', abbrevHI: 'श', color: 'var(--col-saturn)' },
  { id: 'Rahu', symbol: '☊', nameEN: 'Mean Rahu', nameHI: 'राहु', nameTA: 'ராகு', nameTE: 'రాహువు', nameKN: 'ರಾಹು', nameBN: 'রাহু', namePA: 'ਰਾਹੂ', nameMR: 'राहू', nameGU: 'રાહુ', abbrevEN: 'Ra', abbrevHI: 'रा', color: 'var(--col-rahu)' },
  { id: 'Ketu', symbol: '☋', nameEN: 'Mean Ketu', nameHI: 'केतु', nameTA: 'கேது', nameTE: 'కేతువు', nameKN: 'ಕೇತು', nameBN: 'কেতু', namePA: 'ਕੇਤੂ', nameMR: 'केतू', nameGU: 'કેતુ', abbrevEN: 'Ke', abbrevHI: 'के', color: 'var(--col-ketu)' }
];

export const RASHIS = [
  { index: 0, nameEN: 'Aries', nameHI: 'मेष', nameTA: 'மேஷம்', nameTE: 'మేషం', nameKN: 'ಮೇಷ', nameBN: 'মেষ', namePA: 'ਮੇਖ', nameMR: 'मेष', nameGU: 'મેષ', lord: 'Mars', symbol: '♈︎', symbolGlyph: '🐏' },
  { index: 1, nameEN: 'Taurus', nameHI: 'वृषभ', nameTA: 'ரிஷபம்', nameTE: 'వృషభం', nameKN: 'ವೃಷಭ', nameBN: 'বৃষ', namePA: 'ਬ੍ਰਿਖ', nameMR: 'वृषभ', nameGU: 'વૃષભ', lord: 'Venus', symbol: '♉︎', symbolGlyph: '🐂' },
  { index: 2, nameEN: 'Gemini', nameHI: 'मिथुन', nameTA: 'மிதுனம்', nameTE: 'మిథునం', nameKN: 'ಮಿಥುನ', nameBN: 'মিথুন', namePA: 'ਮਿਥੁਨ', nameMR: 'मिथुन', nameGU: 'મિથુન', lord: 'Mercury', symbol: '♊︎', symbolGlyph: '♊' },
  { index: 3, nameEN: 'Cancer', nameHI: 'कर्क', nameTA: 'கடகம்', nameTE: 'కర్కాటకం', nameKN: 'ಕಟಕ', nameBN: 'কর্কট', namePA: 'ਕਰਕ', nameMR: 'कर्क', nameGU: 'કર્ક', lord: 'Moon', symbol: '♋︎', symbolGlyph: '🦀' },
  { index: 4, nameEN: 'Leo', nameHI: 'सिंह', nameTA: 'சிம்மம்', nameTE: 'సింహం', nameKN: 'ಸಿಂಹ', nameBN: 'সিংহ', namePA: 'ਸਿੰਘ', nameMR: 'सिंह', nameGU: 'સિંહ', lord: 'Sun', symbol: '♌︎', symbolGlyph: '🦁' },
  { index: 5, nameEN: 'Virgo', nameHI: 'कन्या', nameTA: 'கன்னி', nameTE: 'కన్య', nameKN: 'ಕನ್ಯಾ', nameBN: 'কন্যা', namePA: 'ਕੰਨਿਆ', nameMR: 'कन्या', nameGU: 'કન્યા', lord: 'Mercury', symbol: '♍︎', symbolGlyph: '♍' },
  { index: 6, nameEN: 'Libra', nameHI: 'तुला', nameTA: 'துலாம்', nameTE: 'తుల', nameKN: 'ತುಲಾ', nameBN: 'তুলা', namePA: 'ਤੁਲਾ', nameMR: 'तूळ', nameGU: 'તુલા', lord: 'Venus', symbol: '♎︎', symbolGlyph: '⚖️' },
  { index: 7, nameEN: 'Scorpio', nameHI: 'वृश्चिक', nameTA: 'விருச்சிகம்', nameTE: 'వృశ్చికం', nameKN: 'ವೃಶ್ಚಿಕ', nameBN: 'বৃশ্চিক', namePA: 'ਬ੍ਰਿਸ਼ਚਕ', nameMR: 'वृश्चिक', nameGU: 'વૃશ્ચિક', lord: 'Mars', symbol: '♏︎', symbolGlyph: '🦂' },
  { index: 8, nameEN: 'Sagittarius', nameHI: 'धनु', nameTA: 'தனுசு', nameTE: 'ధనుస్సు', nameKN: 'ಧನು', nameBN: 'ধনু', namePA: 'ਧਨੁ', nameMR: 'धनु', nameGU: 'ધન', lord: 'Jupiter', symbol: '♐︎', symbolGlyph: '🏹' },
  { index: 9, nameEN: 'Capricorn', nameHI: 'मकर', nameTA: 'மகரம்', nameTE: 'మకరం', nameKN: 'ಮಕರ', nameBN: 'মকর', namePA: 'ਮਕਰ', nameMR: 'मकर', nameGU: 'મકર', lord: 'Saturn', symbol: '♑︎', symbolGlyph: '🐐' },
  { index: 10, nameEN: 'Aquarius', nameHI: 'कुंभ', nameTA: 'கும்பம்', nameTE: 'కుంభం', nameKN: 'ಕುಂಭ', nameBN: 'কুম্ভ', namePA: 'ਕੁੰਭ', nameMR: 'कुंभ', nameGU: 'કુંભ', lord: 'Saturn', symbol: '♒︎', symbolGlyph: '🏺' },
  { index: 11, nameEN: 'Pisces', nameHI: 'मीन', nameTA: 'மீனம்', nameTE: 'మీనం', nameKN: 'ಮೀನ', nameBN: 'মীন', namePA: 'ਮੀਨ', nameMR: 'मीन', nameGU: 'મીન', lord: 'Jupiter', symbol: '♓︎', symbolGlyph: '🐟' }
];

export const NAKSHATRAS = [
  { index: 0, nameEN: 'Ashwini', nameHI: 'अश्विनी', nameTA: 'அஸ்வினி', nameTE: 'అశ్విని', nameKN: 'ಅಶ್ವಿನಿ', nameBN: 'অশ্বিনী', namePA: 'ਅਸ਼ਵਿਨੀ', nameMR: 'अश्विनी', nameGU: 'અશ્વિની', lord: 'Ketu' },
  { index: 1, nameEN: 'Bharani', nameHI: 'भरणी', nameTA: 'பரணி', nameTE: 'భరణి', nameKN: 'ಭರಣಿ', nameBN: 'ভরণী', namePA: 'ਭਰਣੀ', nameMR: 'भरणी', nameGU: 'ભરણી', lord: 'Venus' },
  { index: 2, nameEN: 'Krittika', nameHI: 'कृत्तिका', nameTA: 'கிருத்திகை', nameTE: 'కృత్తిక', nameKN: 'ಕೃತ್ತಿಕಾ', nameBN: 'কৃত্তিকা', namePA: 'ਕ੍ਰਿਤਿਕਾ', nameMR: 'कृत्तिका', nameGU: 'કૃત્તિકા', lord: 'Sun' },
  { index: 3, nameEN: 'Rohini', nameHI: 'रोहिणी', nameTA: 'ரோகிணி', nameTE: 'రోహిణి', nameKN: 'ರೋಹಿಣಿ', nameBN: 'রোহিণী', namePA: 'ਰੋਹਿਣੀ', nameMR: 'रोहिणी', nameGU: 'રોહિણી', lord: 'Moon' },
  { index: 4, nameEN: 'Mrigashira', nameHI: 'मृगशिरा', nameTA: 'மிருகசீரிடம்', nameTE: 'మృగశిర', nameKN: 'ಮೃಗಶಿರ', nameBN: 'মৃগশিরা', namePA: 'ਮ੍ਰਿਗਸ਼ਿਰਾ', nameMR: 'मृगशीर्ष', nameGU: 'મૃગશીર્ષ', lord: 'Mars' },
  { index: 5, nameEN: 'Ardra', nameHI: 'आर्द्रा', nameTA: 'திருவாதிரை', nameTE: 'ఆరుద్ర', nameKN: 'ಆರ್ದ್ರಾ', nameBN: 'আর্দ্রা', namePA: 'ਆਰਦਰਾ', nameMR: 'आद्रा', nameGU: 'આર્દ્રા', lord: 'Rahu' },
  { index: 6, nameEN: 'Punarvasu', nameHI: 'पुनर्वसु', nameTA: 'புனர்பூசம்', nameTE: 'పునర్వసు', nameKN: 'ಪುನರ್ವಸು', nameBN: 'পুনর্বসু', namePA: 'ਪੁਨਰਵਸੁ', nameMR: 'पुनर्वसू', nameGU: 'પુનર્વસુ', lord: 'Jupiter' },
  { index: 7, nameEN: 'Pushya', nameHI: 'पुष्य', nameTA: 'பூசம்', nameTE: 'పుష్యమి', nameKN: 'ಪುಷ್ಯ', nameBN: 'পুষ্যা', namePA: 'ਪੁਸ਼ਯ', nameMR: 'पुष्य', nameGU: 'પુષ્ય', lord: 'Saturn' },
  { index: 8, nameEN: 'Ashlesha', nameHI: 'अश्लेषा', nameTA: 'ஆயில்யம்', nameTE: 'ఆశ్లేష', nameKN: 'ಆಶ್ಲೇಷಾ', nameBN: 'অশ্লেষা', namePA: 'ਅਸ਼ਲੇਸ਼ਾ', nameMR: 'आश्लेषा', nameGU: 'આશ્લેષા', lord: 'Mercury' },
  { index: 9, nameEN: 'Magha', nameHI: 'मघा', nameTA: 'மகம்', nameTE: 'మఖ', nameKN: 'ಮಘಾ', nameBN: 'মঘা', namePA: 'ਮਘਾ', nameMR: 'मघा', nameGU: 'મઘા', lord: 'Ketu' },
  { index: 10, nameEN: 'Purva Phalguni', nameHI: 'पूर्वाफाल्गुनी', nameTA: 'பூரம்', nameTE: 'పూర్వ ఫల్గుణి', nameKN: 'ಪೂರ್ವ ಫಲ್ಗುಣಿ', nameBN: 'পূর্ব ফাল্গুনী', namePA: 'ਪੂਰਵ ਫਾਲਗੁਨੀ', nameMR: 'पूर्वा फाल्गुनी', nameGU: 'પૂર્વા ફાલ્ગુની', lord: 'Venus' },
  { index: 11, nameEN: 'Uttara Phalguni', nameHI: 'उत्तराफाल्गुनी', nameTA: 'உத்திரம்', nameTE: 'ఉత్తర ఫల్గుణి', nameKN: 'ಉತ್ತರ ಫಲ್ಗುಣಿ', nameBN: 'উত্তর ফাল্গুনী', namePA: 'ਉੱਤਰ ਫਾਲਗੁਨੀ', nameMR: 'उत्तरा फाल्गुनी', nameGU: 'ઉત્તરા ફાલ્ગુની', lord: 'Sun' },
  { index: 12, nameEN: 'Hasta', nameHI: 'हस्त', nameTA: 'அஸ்தம்', nameTE: 'హస్త', nameKN: 'ಹಸ್ತ', nameBN: 'হস্তা', namePA: 'ਹਸਤ', nameMR: 'हस्त', nameGU: 'હસ્ત', lord: 'Moon' },
  { index: 13, nameEN: 'Chitra', nameHI: 'चित्रा', nameTA: 'சித்திரை', nameTE: 'చిత్త', nameKN: 'ಚಿತ್ರಾ', nameBN: 'চিত্রা', namePA: 'ਚਿੱਤਰਾ', nameMR: 'चित्रा', nameGU: 'ચિત્રા', lord: 'Mars' },
  { index: 14, nameEN: 'Swati', nameHI: 'स्वाती', nameTA: 'சுவாதி', nameTE: 'స్వాతి', nameKN: 'ಸ್ವಾತಿ', nameBN: 'স্বাতী', namePA: 'ਸਵਾਤੀ', nameMR: 'स्वाती', nameGU: 'સ્વાતિ', lord: 'Rahu' },
  { index: 15, nameEN: 'Vishakha', nameHI: 'विशाखा', nameTA: 'விசாகம்', nameTE: 'విశాఖ', nameKN: 'ವಿಶಾಖಾ', nameBN: 'বিশাখা', namePA: 'ਵਿਸ਼ਾਖਾ', nameMR: 'विशाखा', nameGU: 'વિશાખા', lord: 'Jupiter' },
  { index: 16, nameEN: 'Anuradha', nameHI: 'अनुराधा', nameTA: 'அனுஷம்', nameTE: 'అనురాధ', nameKN: 'ಅನುರಾಧಾ', nameBN: 'অনুরাধা', namePA: 'ਅਨੁਰਾਧਾ', nameMR: 'अनुराधा', nameGU: 'અનુરાધા', lord: 'Saturn' },
  { index: 17, nameEN: 'Jyeshtha', nameHI: 'ज्येष्ठा', nameTA: 'கேட்டை', nameTE: 'జ్యేష్ఠ', nameKN: 'ಜ್ಯೇಷ್ಠಾ', nameBN: 'জ্যেষ্ঠা', namePA: 'ਜਯੇਸ਼ਠਾ', nameMR: 'ज्येष्ठा', nameGU: 'જ્યેષ્ઠા', lord: 'Mercury' },
  { index: 18, nameEN: 'Moola', nameHI: 'मूल', nameTA: 'மூலம்', nameTE: 'మూల', nameKN: 'ಮೂಲ', nameBN: 'মূলা', namePA: 'ਮੂਲ', nameMR: 'मूळ', nameGU: 'મૂળ', lord: 'Ketu' },
  { index: 19, nameEN: 'Purva Ashadha', nameHI: 'पूर्वाषाढ़ा', nameTA: 'பூராடம்', nameTE: 'పూర్వాషాఢ', nameKN: 'ಪೂರ್ವಾಷಾಢ', nameBN: 'পূর্বাষাঢ়া', namePA: 'ਪੂਰਵ ਅਸ਼ਾੜਾ', nameMR: 'पूर्वाषाढा', nameGU: 'પૂર્વાષાઢા', lord: 'Venus' },
  { index: 20, nameEN: 'Uttara Ashadha', nameHI: 'उत्तराषाढ़ा', nameTA: 'உத்திராடம்', nameTE: 'ఉత్తరాషాఢ', nameKN: 'ಉತ್ತರಾಷಾಢ', nameBN: 'উত্তরাষাঢ়া', namePA: 'ਉੱਤਰ ਅਸ਼ਾੜਾ', nameMR: 'उत्तराषाढा', nameGU: 'ઉત્તરાષાઢા', lord: 'Sun' },
  { index: 21, nameEN: 'Shravana', nameHI: 'श्रवण', nameTA: 'திருவோணம்', nameTE: 'శ్రవణం', nameKN: 'ಶ್ರವಣ', nameBN: 'শ্রবণা', namePA: 'ਸ਼ਰਵਣ', nameMR: 'श्रवण', nameGU: 'શ્રવણ', lord: 'Moon' },
  { index: 22, nameEN: 'Dhanishta', nameHI: 'धनिष्ठा', nameTA: 'அவிட்டம்', nameTE: 'ధనిష్ఠ', nameKN: 'ಧನಿಷ್ಠಾ', nameBN: 'ধনিষ্ঠা', namePA: 'ਧਨਿਸ਼ਠਾ', nameMR: 'धनिष्ठा', nameGU: 'ધનિષ્ઠા', lord: 'Mars' },
  { index: 23, nameEN: 'Shatabhisha', nameHI: 'शतभिषा', nameTA: 'சதயம்', nameTE: 'శతభిషం', nameKN: 'ಶತಭಿಷಾ', nameBN: 'শতভিষা', namePA: 'ਸ਼ਤਭਿਸ਼ਾ', nameMR: 'शततारका', nameGU: 'શતતારકા', lord: 'Rahu' },
  { index: 24, nameEN: 'Purva Bhadrapada', nameHI: 'पूर्वभाद्रपद', nameTA: 'பூரட்டாதி', nameTE: 'పూర్వాభాద్ర', nameKN: 'ಪೂರ್ವ ಭಾದ್ರಪದ', nameBN: 'পূর্বভাদ্রপদ', namePA: 'ਪੂਰਵ ਭਾਦਰਪਦ', nameMR: 'पूर्वा भाद्रपदा', nameGU: 'પૂર્વા ભાદ્રપદ', lord: 'Jupiter' },
  { index: 25, nameEN: 'Uttara Bhadrapada', nameHI: 'उत्तरभाद्रपद', nameTA: 'உத்திரட்டாதி', nameTE: 'ఉత్తరాభాద్ర', nameKN: 'ಉತ್ತರ ಭಾದ್ರಪದ', nameBN: 'উত্তরভাদ্রপদ', namePA: 'ਉੱਤਰ ਭਾਦਰਪਦ', nameMR: 'उत्तरा भाद्रपदा', nameGU: 'ઉત્તરા ભાદ્રપદ', lord: 'Saturn' },
  { index: 26, nameEN: 'Revati', nameHI: 'रेवती', nameTA: 'ரேவதி', nameTE: 'రేవతి', nameKN: 'ರೇವತಿ', nameBN: 'রেবতী', namePA: 'ਰੇਵਤੀ', nameMR: 'रेवती', nameGU: 'રેવતી', lord: 'Mercury' }
];

export const NAKSHATRA_LARDS_SHORT = {
  'Sun': 'Su',
  'Moon': 'Mo',
  'Mars': 'Ma',
  'Mercury': 'Me',
  'Jupiter': 'Ju',
  'Venus': 'Ve',
  'Saturn': 'Sa',
  'Rahu': 'Ra',
  'Ketu': 'Ke'
};
