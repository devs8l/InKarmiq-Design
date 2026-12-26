// Words for the Data tab. English is the fallback for every language without its own entry; planet, sign and
// nakshatra names come localised from the engine's constants.

const EN = {
  title: 'Planet positions',
  at: 'at',
  planet: 'Planet',
  sign: 'Sign',
  nakshatra: 'Nakshatra',
  motion: 'Daily motion',
  strength: 'Strength in this sign',
  pada: 'Pada',
  ruledBy: 'ruled by',
  forward: 'Forward',
  backward: 'Backward',
  perDay: '°/day',
  csv: 'CSV',
  json: 'JSON',
  download: 'Download these positions as',
  ascendantMotion: 'Rises with the clock',
  strengths: {
    exalted: ['Strongest', 'exalted'],
    moolatrikona: ['Strong', 'moolatrikona'],
    own: ['At home', 'own sign'],
    friend: ['Friendly sign', 'mitra'],
    neutral: ['Neutral sign', 'sama'],
    enemy: ['Unfriendly sign', 'shatru'],
    debilitated: ['Weakest', 'debilitated'],
    none: ['', '']
  }
};

const HI = {
  title: 'ग्रह स्थिति',
  at: '·',
  planet: 'ग्रह',
  sign: 'राशि',
  nakshatra: 'नक्षत्र',
  motion: 'दैनिक गति',
  strength: 'इस राशि में बल',
  pada: 'पद',
  ruledBy: 'स्वामी',
  forward: 'मार्गी',
  backward: 'वक्री',
  perDay: '°/दिन',
  csv: 'CSV',
  json: 'JSON',
  download: 'ये स्थितियाँ डाउनलोड करें:',
  ascendantMotion: 'समय के साथ उदय',
  strengths: {
    exalted: ['सबसे बलवान', 'उच्च'],
    moolatrikona: ['बलवान', 'मूलत्रिकोण'],
    own: ['अपने घर में', 'स्वराशि'],
    friend: ['मित्र राशि', 'मित्र'],
    neutral: ['सम राशि', 'सम'],
    enemy: ['शत्रु राशि', 'शत्रु'],
    debilitated: ['सबसे निर्बल', 'नीच'],
    none: ['', '']
  }
};

/** @param {string} lang */
export function wordsFor(lang) {
  return lang === 'hi' ? HI : EN;
}

/**
 * The engine's dignity label ("Exalted (Deep)", "Friend's House", …) as one of a few plain kinds.
 * @param {string} dignity
 */
export function strengthKind(dignity) {
  const d = String(dignity || '').toLowerCase();
  if (d.startsWith('exalted')) return 'exalted';
  if (d.startsWith('moolatrikona')) return 'moolatrikona';
  if (d.startsWith('own')) return 'own';
  if (d.startsWith('friend')) return 'friend';
  if (d.startsWith('enemy')) return 'enemy';
  if (d.startsWith('debilitated')) return 'debilitated';
  if (d.startsWith('neutral')) return 'neutral';
  return 'none';
}
