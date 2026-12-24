/* Builds assets/places/ for places.js. Run: node tools/make-places.js <folder>
   The folder holds these GeoNames files (download.geonames.org/export/dump), unzipped:
   IN.txt, cities5000.txt, admin1CodesASCII.txt, admin2Codes.txt. Licence: CC BY 4.0, the form credits GeoNames. */
const fs = require('fs'), path = require('path');
const { key, plain } = require('../places.js');
const from = process.argv[2], to = path.join(__dirname, '../assets/places');
const MAX = 2500;                                   // most places in one file
const lines = f => fs.readFileSync(path.join(from, f), 'utf8').split('\n').filter(Boolean).map(l => l.split('\t'));

const STATES_HI = { 'Andaman and Nicobar': 'अंडमान और निकोबार', 'Andhra Pradesh': 'आंध्र प्रदेश', 'Arunachal Pradesh': 'अरुणाचल प्रदेश', Assam: 'असम', Bihar: 'बिहार', Chandigarh: 'चंडीगढ़', Chhattisgarh: 'छत्तीसगढ़', 'Dadra and Nagar Haveli and Daman and Diu': 'दादरा और नगर हवेली और दमन और दीव', Delhi: 'दिल्ली', Goa: 'गोवा', Gujarat: 'गुजरात', Haryana: 'हरियाणा', 'Himachal Pradesh': 'हिमाचल प्रदेश', 'Jammu and Kashmir': 'जम्मू और कश्मीर', Jharkhand: 'झारखंड', Karnataka: 'कर्नाटक', Kerala: 'केरल', Ladakh: 'लद्दाख', Lakshadweep: 'लक्षद्वीप', 'Madhya Pradesh': 'मध्य प्रदेश', Maharashtra: 'महाराष्ट्र', Manipur: 'मणिपुर', Meghalaya: 'मेघालय', Mizoram: 'मिज़ोरम', Nagaland: 'नागालैंड', Odisha: 'ओडिशा', Puducherry: 'पुदुचेरी', Punjab: 'पंजाब', Rajasthan: 'राजस्थान', Sikkim: 'सिक्किम', 'Tamil Nadu': 'तमिलनाडु', Telangana: 'तेलंगाना', Tripura: 'त्रिपुरा', 'Uttar Pradesh': 'उत्तर प्रदेश', Uttarakhand: 'उत्तराखंड', 'West Bengal': 'पश्चिम बंगाल' };
const OLD = { Mumbai: 'Bombay', Kolkata: 'Calcutta', Chennai: 'Madras', Bengaluru: 'Bangalore', Vadodara: 'Baroda', Prayagraj: 'Allahabad', Varanasi: 'Banaras', Pune: 'Poona', Kochi: 'Cochin', Thiruvananthapuram: 'Trivandrum', Kozhikode: 'Calicut', Thrissur: 'Trichur', Kollam: 'Quilon', Alappuzha: 'Alleppey', Kannur: 'Cannanore', Palakkad: 'Palghat', Mysuru: 'Mysore', Mangaluru: 'Mangalore', Hubballi: 'Hubli', Belagavi: 'Belgaum', Kalaburagi: 'Gulbarga', Ballari: 'Bellary', Vijayapura: 'Bijapur', Shivamogga: 'Shimoga', Tumakuru: 'Tumkur', Solapur: 'Sholapur', Chandrapur: 'Chanda', Aurangabad: 'Sambhajinagar', Visakhapatnam: 'Vizag', Tiruchirappalli: 'Trichy', Thanjavur: 'Tanjore', Puducherry: 'Pondicherry', Guwahati: 'Gauhati', Shimla: 'Simla', Gurugram: 'Gurgaon', Ayodhya: 'Faizabad', Vijayawada: 'Bezawada', Panaji: 'Panjim', Kanpur: 'Cawnpore', 'Chhatrapati Sambhajinagar': 'Aurangabad', Dharashiv: 'Osmanabad' };

// Hindi names GeoNames lacks or spells the Marathi or Sanskrit way, for larger places
const HI = Object.fromEntries('Jammu:जम्मू,Chandrapur:चंद्रपुर,Ahmadabad:अहमदाबाद,Raisen:रायसेन,Visakhapatnam:विशाखापत्तनम,Virar:विरार,Vijayawada:विजयवाड़ा,Rajkot:राजकोट,Pimpri:पिंपरी,Meerut:मेरठ,Madurai:मदुरै,Lucknow:लखनऊ,Kalyan:कल्याण,Indore:इंदौर,Howrah:हावड़ा,Ghaziabad:गाज़ियाबाद,Coimbatore:कोयंबटूर,Bengaluru:बेंगलुरु,Prayagraj:प्रयागराज,Navi Mumbai:नवी मुंबई,Pimpri-Chinchwad:पिंपरी-चिंचवड़,Vellore:वेल्लोर,Tumakuru:तुमकुरु,Thrissur:त्रिशूर,Solapur:सोलापुर,Sholapur:सोलापुर,Shivamogga:शिवमोगा,Shahjanpur:शाहजहाँपुर,Shahjahanpur:शाहजहाँपुर,Sangli:सांगली,Saharanpur:सहारनपुर,Puducherry:पुदुचेरी,Patiala:पटियाला,Panihati:पानीहाटी,Nizamabad:निज़ामाबाद,Moradabad:मुरादाबाद,Muzaffarnagar:मुज़फ़्फ़रनगर,Mangaluru:मंगलुरु,Malegaon:मालेगांव,Loni:लोनी,Kozhikode:कोझिकोड,Kolhapur:कोल्हापुर,Karol Bagh:करोल बाग,Karnal:करनाल,Kakinada:काकीनाडा,Junagadh:जूनागढ़,Jhansi:झांसी,Jalandhar:जालंधर,Jalgaon:जलगांव,Hubballi:हुबली,Guntur:गुंटूर,Kalaburagi:कलबुर्गी,Gaya:गया,Guwahati:गुवाहाटी,Firozabad:फ़िरोज़ाबाद,Dehradun:देहरादून,Dharavi:धारावी,Davangere:दावणगेरे,Kadapa:कडपा,Brahmapur:ब्रह्मपुर,Bokaro:बोकारो,Bilaspur:बिलासपुर,Vijayapura:विजयपुरा,Bhilwara:भीलवाड़ा,Bhayandar:भायंदर,Bhatpara:भाटपाड़ा,Bhagalpur:भागलपुर,Ballari:बेल्लारी,Belagavi:बेलगावी,Bareilly:बरेली,Bardhaman:बर्धमान,Modinagar:मोदीनगर,Rohini:रोहिणी,Surat:सूरत,Warangal:वारंगल,Dhule:धुले,Anand:आनंद,Nadiad:नडियाद,Gandhinagar:गांधीनगर,Satna:सतना,Rewa:रीवा,Sagar:सागर,Ratlam:रतलाम,Dewas:देवास,Khandwa:खंडवा,Burhanpur:बुरहानपुर,Nagda:नागदा,Mandsaur:मंदसौर,Neemuch:नीमच,Vidisha:विदिशा,Sehore:सीहोर,Hoshangabad:होशंगाबाद,Narmadapuram:नर्मदापुरम,Itarsi:इटारसी,Betul:बैतूल,Chhindwara:छिंदवाड़ा,Seoni:सिवनी,Balaghat:बालाघाट,Katni:कटनी,Damoh:दमोह,Guna:गुना,Shivpuri:शिवपुरी,Morena:मुरैना,Bhind:भिंड,Datia:दतिया,Khargone:खरगोन,Dhar:धार,Shajapur:शाजापुर,Durg:दुर्ग,Raigarh:रायगढ़,Jagdalpur:जगदलपुर,Ambikapur:अंबिकापुर,Sikar:सीकर,Pali:पाली,Bharatpur:भरतपुर,Tonk:टोंक,Chittorgarh:चित्तौड़गढ़,Banswara:बांसवाड़ा,Dungarpur:डूंगरपुर,Barmer:बाड़मेर,Jaisalmer:जैसलमेर,Nagaur:नागौर,Churu:चूरू,Jhunjhunu:झुंझुनू,Ayodhya:अयोध्या,Etawah:इटावा,Etah:एटा,Mainpuri:मैनपुरी,Hathras:हाथरस,Bulandshahr:बुलंदशहर,Hapur:हापुड़,Rampur:रामपुर,Bijnor:बिजनौर,Amroha:अमरोहा,Sambhal:संभल,Budaun:बदायूं,Pilibhit:पीलीभीत,Sitapur:सीतापुर,Hardoi:हरदोई,Unnao:उन्नाव,Raebareli:रायबरेली,Sultanpur:सुल्तानपुर,Jaunpur:जौनपुर,Ghazipur:गाज़ीपुर,Ballia:बलिया,Azamgarh:आज़मगढ़,Mau:मऊ,Deoria:देवरिया,Basti:बस्ती,Gonda:गोंडा,Bahraich:बहराइच,Mirzapur:मिर्ज़ापुर,Banda:बांदा,Fatehpur:फ़तेहपुर,Orai:उरई,Lalitpur:ललितपुर,Noida:नोएडा,Panipat:पानीपत,Sonipat:सोनीपत,Ambala:अंबाला,Yamunanagar:यमुनानगर,Rewari:रेवाड़ी,Bhiwani:भिवानी,Sirsa:सिरसा,Jind:जींद,Kaithal:कैथल,Haridwar:हरिद्वार,Rishikesh:ऋषिकेश,Haldwani:हल्द्वानी,Roorkee:रुड़की,Shimla:शिमला,Darbhanga:दरभंगा,Purnia:पूर्णिया,Arrah:आरा,Begusarai:बेगूसराय,Katihar:कटिहार,Munger:मुंगेर,Chapra:छपरा,Siwan:सिवान,Motihari:मोतिहारी,Bettiah:बेतिया,Sasaram:सासाराम,Hajipur:हाजीपुर,Deoghar:देवघर,Hazaribagh:हज़ारीबाग,Giridih:गिरिडीह,Bathinda:बठिंडा,Pathankot:पठानकोट,Hoshiarpur:होशियारपुर'.split(',').map(x => x.split(':')));
const hindi = (alts, name) => {
  const list = alts.split(',').filter(a => /^[\u0900-\u097f ]+$/.test(a) && !/[ळङञ]|्$/.test(a)).map(a => a.replace(/ (जिला|ज़िला|जिल्ला|जिल्हा|जनपद|मण्डल)$/, ''));
  return list.find(a => key(a) === key(name)) || list.find(a => key(a)[0] === key(name)[0] && Math.abs(key(a).length - key(name).length) < 2) || '';
};
const RENAME = { Sholapur: 'Solapur', Chanda: 'Chandrapur', Shahjanpur: 'Shahjahanpur', Panjim: 'Panaji', Tumkur: 'Tumakuru', Barddhaman: 'Bardhaman' };      // only for larger places
const clean = n => n.replace(/\|/g, ' ').replace(/^district /i, '').replace(/ (district|taluk|taluka|tehsil|tahsil|mandal|c d block|subdistrict|sub-district)$/i, '').trim();
const size = p => p >= 1e6 ? 7 : p >= 3e5 ? 6 : p >= 1e5 ? 5 : p >= 2e4 ? 4 : p >= 5e3 ? 3 : p > 0 ? 2 : 0;

const stateAt = {}, states = [];
lines('admin1CodesASCII.txt').filter(l => l[0].startsWith('IN.')).forEach(l => { stateAt[l[0].slice(3)] = states.push(l[1]) - 1; });
const districtAt = {}, districts = [], tehsilAt = {}, all = [];
const IN = lines('IN.txt');
for (const l of IN) if (l[7] === 'ADM2' && l[10] in stateAt) {
  districtAt[l[10] + '.' + l[11]] = districts.push({ name: clean(l[2]), state: stateAt[l[10]], hi: HI[clean(l[2])] || hindi(l[3], clean(l[2])) }) - 1;
}
const noDistrict = {};
const district = l => {
  if (!(l[10] in stateAt)) return null;
  const k = l[10] + '.' + l[11];
  if (k in districtAt) return districtAt[k];
  return noDistrict[l[10]] ??= districts.push({ name: '', state: stateAt[l[10]], hi: '' }) - 1;
};
for (const l of IN) if (l[7] === 'ADM3') tehsilAt[[l[10], l[11], l[12]].join('.')] = clean(l[2]);
let lost = 0;
const GONE = /^(PPLQ|PPLH|PPLW|PPLCH|PPLR)$/;            // abandoned or historical
const names = new Set(), towns = new Set();
for (const l of IN) {
  if (l[6] !== 'P' || GONE.test(l[7])) continue;
  const d = district(l), name = +l[14] >= 2e4 && RENAME[clean(l[2])] || clean(l[2]);
  if (d == null || !name || !key(name) || name === 'Hanjishart') { lost++; continue; }
  const t = tehsilAt[[l[10], l[11], l[12]].join('.')] || '';
  let s = size(+l[14]);
  if (/^PPL[AC]/.test(l[7]) && s < 4) s = 4;
  all.push({ name, d, t: s > 3 ? '' : t, s, kind: '', hi: s > 3 && HI[name] || hindi(l[3], name), id: [name, d, t].join('|') });
  towns.add(key(name) + '|' + d);
}
all.sort((a, b) => b.s - a.s);
let rows = all.filter(r => !names.has(r.id) && names.add(r.id));
// a district without a Hindi name takes the one of its main town
for (const r of rows) if (r.s >= 4 && r.hi && !districts[r.d].hi && key(districts[r.d].name) === key(r.name)) districts[r.d].hi = r.hi;
// tehsils and districts that are not also the name of a place in the same district
for (const l of IN) if (l[7] === 'ADM3') {
  const d = district(l), name = clean(l[2]);
  if (d != null && key(name) && !towns.has(key(name) + '|' + d)) { rows.push({ name, d, t: '', s: 3, kind: 'T', hi: hindi(l[3], name) }); towns.add(key(name) + '|' + d); }
}
districts.forEach((x, d) => { if (x.name && !towns.has(key(x.name) + '|' + d)) rows.push({ name: x.name, d, t: '', s: 4, kind: 'D', hi: x.hi }); });
for (const r of rows) if (r.s >= 4 && OLD[r.name]) r.old = OLD[r.name];
for (const l of lines('cities5000.txt')) if (l[8] !== 'IN' && +l[14] >= 15000 && key(clean(l[2]))) rows.push({ name: clean(l[2]), d: l[8], t: '', s: size(+l[14]), kind: '', hi: '' });
rows.sort((a, b) => b.s - a.s);

const write = (r, t) => [r.name, r.d, t, r.s || '', r.kind, r.hi, r.old || ''].join('|').replace(/\|+$/, '');
const top = rows.filter(r => typeof r.d === 'number' ? r.s >= 4 : r.s >= 7);
fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(to, { recursive: true });
const files = [];                                   // named p-..., as Windows reserves names like nul and prn
let bytes = 0, biggest = 0;
function save(name, list) {
  const tehsils = [''], at = { '': '' };
  const body = list.map(e => { const t = e.r.t; if (!(t in at)) at[t] = tehsils.push(t) - 1; return write(e.r, at[t]); });
  const text = tehsils.join('|') + '\n' + body.join('\n');
  files.push(name); bytes += text.length; biggest = Math.max(biggest, text.length);
  fs.writeFileSync(path.join(to, 'p-' + name + '.txt'), text);
}
// a place is listed under how its English, Hindi and older names sound
const entries = [];
for (const r of rows) for (const k of new Set([r.name, r.hi, r.old].filter(Boolean).map(key))) entries.push({ r, k });
(function split(prefix, list) {
  if (prefix && list.length <= MAX) return save(prefix, list);
  const exact = list.filter(e => e.k === prefix), next = {};
  if (exact.length) save(prefix, exact);
  for (const e of list) if (e.k !== prefix) (next[e.k.slice(0, prefix.length + 1)] ??= []).push(e);
  for (const p in next) split(p, next[p]);
})('', entries);
const index = [
  states.map(s => s + '|' + (STATES_HI[s] || '')).join('\n'),
  districts.map(d => [d.name, d.state, d.hi].join('|').replace(/\|$/, '')).join('\n'),
  files.join(' '),
  top.map(r => write(r, '')).join('\n')
].join('\n\n');
fs.writeFileSync(path.join(to, 'index.txt'), index);
console.log({ places: rows.length, lost, districts: districts.length, noHindiState: states.filter(s => !STATES_HI[s]), files: files.length, MB: (bytes / 1e6).toFixed(1), biggestKB: biggest / 1e3 | 0, indexKB: Buffer.byteLength(index) / 1e3 | 0, gzKB: require('zlib').gzipSync(index).length / 1e3 | 0, top: top.length });
console.log(rows.filter(r => typeof r.d === 'number' && r.s >= 6).map(r => r.name + (r.hi ? ' ' + r.hi : ' -')).join(', '));
console.log('old names unused:', Object.keys(OLD).filter(n => !rows.some(r => r.old && r.name === n)).join(', '));
