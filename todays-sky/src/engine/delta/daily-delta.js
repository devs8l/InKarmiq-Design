// Daily Transit Delta: what changed since yesterday, in five parameters.
// Pure: takes today's and yesterday's positions (+ optional natal chart).
import { dashaAt } from './vimshottari.js';
import { houseFrom } from './natal.js';
import { motionState } from './motion.js';

export const SECTION_IDS = Object.freeze(['moon', 'dasha', 'natal', 'motion', 'wealth']);
export const WEALTH_HOUSES = Object.freeze([2, 7, 10, 11]);
export const CONTACT_ORB = 3;

const DAY_MS = 86400000;
const NAK = 360 / 27;
const PADA = 360 / 108;
const normalize = (deg) => ((deg % 360) + 360) % 360;
const signed = (a, b) => normalize(a - b + 180) - 180; // a relative to b, in (-180, 180]
const byId = (list, id) => list.find((p) => p.id === id);
const transits = (list) => list.filter((p) => p.id !== 'Ascendant');

function moonSection(today, yesterday, natal) {
  const t = byId(today, 'Moon');
  const y = byId(yesterday, 'Moon');
  const changes = [];
  const nakT = Math.floor(normalize(t.rawLongitude) / NAK);
  const nakY = Math.floor(normalize(y.rawLongitude) / NAK);
  if (nakT !== nakY) changes.push({ kind: 'nakshatra', from: nakY, to: nakT });
  else if (Math.floor(t.rawLongitude / PADA) !== Math.floor(y.rawLongitude / PADA)) {
    changes.push({ kind: 'pada', nakshatra: nakT, to: (Math.floor(normalize(t.rawLongitude) / PADA) % 4) + 1 });
  }
  const signT = Math.floor(normalize(t.rawLongitude) / 30);
  const signY = Math.floor(normalize(y.rawLongitude) / 30);
  if (signT !== signY) changes.push({ kind: 'sign', from: signY, to: signT });

  const current = { nakshatra: nakT, sign: signT };
  if (natal) {
    const hT = houseFrom(t.rawLongitude, natal.lagnaLon);
    const hY = houseFrom(y.rawLongitude, natal.lagnaLon);
    if (hT !== hY) changes.push({ kind: 'house', from: hY, to: hT });
    current.house = hT;
    current.houseFromMoon = houseFrom(t.rawLongitude, byId(natal.planets, 'Moon').rawLongitude);
  }
  return { id: 'moon', changes, current };
}

// Transit-to-natal contacts (conjunctions within CONTACT_ORB, or an exact pass today).
function contacts(today, yesterday, natalPoints) {
  const out = [];
  for (const t of transits(today)) {
    const y = byId(yesterday, t.id);
    if (!y) continue;
    for (const n of natalPoints) {
      const sT = signed(t.rawLongitude, n.rawLongitude);
      const sY = signed(y.rawLongitude, n.rawLongitude);
      const inT = Math.abs(sT) <= CONTACT_ORB;
      const inY = Math.abs(sY) <= CONTACT_ORB;
      let kind = null;
      if (Math.sign(sT) !== Math.sign(sY) && Math.abs(sT) < 20 && Math.abs(sY) < 20 && (inT || inY || t.id === 'Moon')) kind = 'exact';
      else if (inT && !inY) kind = 'entering';
      else if (!inT && inY) kind = 'leaving';
      if (kind) out.push({ kind, transit: t.id, natal: n.id, orb: Math.round(Math.abs(sT) * 10) / 10 });
    }
  }
  return out;
}

function dashaSection(today, yesterday, natal, now, motion) {
  if (!natal) return { id: 'dasha', needsBirth: true, changes: [] };
  const dNow = dashaAt(natal.dasha, now);
  const dBefore = dashaAt(natal.dasha, new Date(now.getTime() - DAY_MS));
  if (!dNow) return { id: 'dasha', needsBirth: false, changes: [] };
  const changes = [];
  if (dBefore && dBefore.maha.lord !== dNow.maha.lord) changes.push({ kind: 'dasha-start', level: 'maha', lord: dNow.maha.lord });
  if (dBefore && dBefore.antar.lord !== dNow.antar.lord) changes.push({ kind: 'dasha-start', level: 'antar', lord: dNow.antar.lord });

  const lords = [...new Set([dNow.maha.lord, dNow.antar.lord])];
  const lordHouses = {};
  for (const lord of lords) {
    const t = byId(today, lord);
    const y = byId(yesterday, lord);
    const hT = houseFrom(t.rawLongitude, natal.lagnaLon);
    const hY = houseFrom(y.rawLongitude, natal.lagnaLon);
    lordHouses[lord] = hT;
    if (hT !== hY) changes.push({ kind: 'lord-house', lord, from: hY, to: hT });
    for (const ev of motion.filter((m) => m.planet === lord && m.kind !== 'stationary')) {
      changes.push({ kind: 'lord-motion', lord, event: ev.kind, ...(ev.percent === undefined ? {} : { percent: ev.percent }) });
    }
    const natalLord = byId(natal.planets, lord);
    for (const c of contacts(today, yesterday, [natalLord])) changes.push({ ...c, kind: `lord-contact-${c.kind}`, lord });
  }
  return {
    id: 'dasha', changes, maha: dNow.maha.lord, antar: dNow.antar.lord,
    mahaEnd: dNow.maha.end, antarEnd: dNow.antar.end, lordHouses,
  };
}

function natalSection(today, yesterday, natal) {
  if (!natal) return { id: 'natal', needsBirth: true, changes: [] };
  const points = [...natal.planets, { id: 'Lagna', rawLongitude: natal.lagnaLon }];
  return { id: 'natal', changes: contacts(today, yesterday, points) };
}

function wealthSection(today, yesterday, natal) {
  if (!natal) return { id: 'wealth', needsBirth: true, changes: [] };
  const changes = [];
  const occupancy = Object.fromEntries(WEALTH_HOUSES.map((h) => [h, []]));
  for (const t of transits(today)) {
    const y = byId(yesterday, t.id);
    const hT = houseFrom(t.rawLongitude, natal.lagnaLon);
    const hY = houseFrom(y.rawLongitude, natal.lagnaLon);
    if (WEALTH_HOUSES.includes(hT)) occupancy[hT].push(t.id);
    if (hT === hY) continue;
    if (WEALTH_HOUSES.includes(hY)) changes.push({ kind: 'left', planet: t.id, house: hY });
    if (WEALTH_HOUSES.includes(hT)) changes.push({ kind: 'entered', planet: t.id, house: hT });
  }
  return { id: 'wealth', changes, occupancy };
}

export function computeDailyDelta({ today, yesterday, natal = null, now = new Date() }) {
  const motion = motionState(today, yesterday);
  const sections = [
    moonSection(today, yesterday, natal),
    dashaSection(today, yesterday, natal, now, motion),
    natalSection(today, yesterday, natal),
    { id: 'motion', changes: motion.filter((m) => m.kind !== 'stationary' || m.isNew), ongoing: motion.filter((m) => m.kind === 'stationary' && !m.isNew) },
    wealthSection(today, yesterday, natal),
  ];
  return {
    personal: Boolean(natal),
    sections,
    total: sections.reduce((sum, s) => sum + s.changes.length, 0),
  };
}

// 15-day (or n-day) delta map: one daily delta per day, each against the day before.
// `positionsAt(date)` returns that moment's planet list (injected so tests can fake it).
export function computeDeltaRange({ start, days = 15, natal = null, positionsAt }) {
  const out = [];
  let previous = positionsAt(new Date(start.getTime() - DAY_MS));
  for (let i = 0; i < days; i += 1) {
    const date = new Date(start.getTime() + i * DAY_MS);
    const current = positionsAt(date);
    out.push({ date, delta: computeDailyDelta({ today: current, yesterday: previous, natal, now: date }) });
    previous = current;
  }
  return out;
}
