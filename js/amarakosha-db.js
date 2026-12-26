/**
 * Viracitam — Complete Amarakośa (Nāmaliṅgānuśāsanam) & Classical Sanskrit Kośa
 * Search & Meter-Aware Synonym Engine
 *
 * Loads the complete 3-Kāṇḍa, 24-lexical-Varga Amarakośa dataset compiled from
 * University of Hyderabad Samsaadhanii (`samsaadhanii/scl`, GPL-2.0-or-later),
 * distributed in Viracitam under GNU GPL v3.0 (data/viracitam-kosha.json).
 */

import { fromSlp1, toSlp1 } from './translit.js';
import { getWordProsody, normalizeMeterPattern } from './prosody.js';

const GENDER_LABELS = {
  m:   { deva: 'पुं',      abbr: 'm.' },
  f:   { deva: 'स्त्री',    abbr: 'f.' },
  n:   { deva: 'नपुं',     abbr: 'n.' },
  a:   { deva: 'त्रि',     abbr: 'adj.' },
  ind: { deva: 'अव्य',     abbr: 'ind.' },
  v:   { deva: 'क्रि',      abbr: 'verb' },
  mn:  { deva: 'पुं-नपुं',  abbr: 'm./n.' },
  mf:  { deva: 'पुं-स्त्री', abbr: 'm./f.' },
  fn:  { deva: 'स्त्री-नपुं', abbr: 'f./n.' },
  md:  { deva: 'पुं-द्वि',  abbr: 'm.du.' },
  mp:  { deva: 'पुं-बहु',  abbr: 'm.pl.' },
  fp:  { deva: 'स्त्री-बहु', abbr: 'f.pl.' },
  ni:  { deva: 'नपुं-अव्य', abbr: 'n./ind.' }
};

function stripDiacritics(str) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Normalize casual English phonetic spellings of Sanskrit words so searches like
 * "shreshtham", "shiva", "vishnu", "chandra", "ganesha", "krishna" match cleanly.
 */
function fuzzyPhonetic(str) {
  return stripDiacritics(str)
    .replace(/shh|sh/g, 's')
    .replace(/chh|ch/g, 'c')
    .replace(/aa/g, 'a')
    .replace(/ee|ii/g, 'i')
    .replace(/oo|uu/g, 'u')
    .replace(/ri(?=[sntd])/g, 'r'); // krishna -> krsna, amrita -> amrta
}

// Live store populated by loadFullAmarakosha()
let corpusLoaded = false;
let corpusMeta = { synsets: 0, words: 0, source: 'Loading Amarakośa…' };
let vargasList = [{ id: 'all', label: 'All Vargas (Loading…)' }];
let vargaLookup = new Map();
let fullEntries = [];

/**
 * Load the complete compiled Amarakośa JSON dataset (all 3 Kāṇḍas, 24 lexical Vargas).
 */
export async function loadFullAmarakosha() {
  if (corpusLoaded) return getAmarakoshaStats();
  try {
    const res = await fetch('data/viracitam-kosha.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    corpusMeta = data.meta || { synsets: data.entries.length, words: 0 };
    const slokaMap = data.slokas || {};

    vargaLookup = new Map();
    vargasList = [
      { id: 'all', label: `All 24 Lexical Vargas (${corpusMeta.words.toLocaleString()} words)` },
      ...data.vargas.map(v => {
        const obj = {
          id: v.id,
          kanda: v.kanda,
          deva: v.deva,
          iast: v.iast,
          label: `Kāṇḍa ${v.kanda} • ${v.deva} (${v.iast}, ${v.count})`
        };
        vargaLookup.set(v.id, obj);
        return obj;
      })
    ];

    // Pre-index lightweight search keys once (~20ms) while keeping display rendering lazy
    fullEntries = data.entries.map(e => {
      const vObj = vargaLookup.get(e.v);
      const enLower = (e.en || '').toLowerCase();
      const enFirst = enLower.split(/[;•]/)[0] || '';
      const hiPlain = stripDiacritics(e.hi || '');
      const hiFuzzy = fuzzyPhonetic(e.hi || '');

      const words = e.w.map(([slp, g, pat]) => {
        const iast = fromSlp1(slp, 'iast');
        const plain = stripDiacritics(iast);
        const fuzzy = fuzzyPhonetic(iast);
        const closedPat = pat.length > 0 && pat.endsWith('L')
          ? pat.slice(0, -1) + 'G'
          : pat;
        const matras = [...pat].reduce((a, c) => a + (c === 'G' ? 2 : 1), 0);
        return {
          slp,
          slpLower: slp.toLowerCase(),
          iast,
          plain,
          fuzzy,
          g,
          pattern: pat,
          closedPattern: closedPat,
          syllables: pat.length,
          matras,
          isHead: false
        };
      });

      // Ensure a clean single-word synset headword (e.g. श्रेष्ठम् -> श्रेष्ठ, गणेशः -> गणेश,
      // आकाशः -> आकाश, कामदेवः -> कामदेव) is ALSO available as a clickable/meter-filtered synonym chip!
      const hdClean = (e.hd || '').trim();
      const isSingleWordHead = hdClean && !/[\s_\-–,;/()]/.test(hdClean);
      if (isSingleWordHead) {
        const headSlp = toSlp1(hdClean, 'devanagari');
        const headStem = headSlp.replace(/[HMm]$/, '');
        if (headStem.length >= 2 && headStem.length <= 16) {
          const existing = new Set(words.map(w => w.slpLower));
          const morphAlts = [headSlp.toLowerCase(), headStem.toLowerCase()];
          if (headSlp.endsWith('A')) morphAlts.push((headSlp.slice(0, -1) + 'an').toLowerCase(), (headSlp.slice(0, -1) + 'f').toLowerCase());
          if (headSlp.endsWith('I')) morphAlts.push((headSlp.slice(0, -1) + 'in').toLowerCase());
          if (headSlp.endsWith('H')) morphAlts.push((headStem + 's').toLowerCase(), (headStem + 'as').toLowerCase());

          if (!morphAlts.some(a => existing.has(a))) {
            const pros = getWordProsody(headStem);
            if (pros.pattern && pros.syllables <= 6) {
              const iast = fromSlp1(headStem, 'iast');
              const closedPat = pros.pattern.endsWith('L')
                ? pros.pattern.slice(0, -1) + 'G'
                : pros.pattern;
              const inferredGender = headSlp.endsWith('m') || headSlp.endsWith('M')
                ? 'n'
                : (headSlp.endsWith('A') || headSlp.endsWith('I') ? 'f' : (words[0]?.g || 'm'));
              words.unshift({
                slp: headStem,
                slpLower: headStem.toLowerCase(),
                iast,
                plain: stripDiacritics(iast),
                fuzzy: fuzzyPhonetic(iast),
                g: inferredGender,
                pattern: pros.pattern,
                closedPattern: closedPat,
                syllables: pros.syllables,
                matras: pros.matras,
                isHead: true
              });
            }
          }
        }
      }

      return {
        id: e.id,
        varga: e.v,
        kanda: e.k,
        ref: e.r,
        vargaDeva: vObj?.deva || '',
        vargaIast: vObj?.iast || '',
        vargaPlain: stripDiacritics(vObj?.iast || ''),
        headDeva: e.hd,
        headIast: e.hi,
        headPlain: hiPlain,
        headFuzzy: hiFuzzy,
        en: e.en || '',
        enLower,
        enFirst,
        te: e.te || '',
        verse: e.vs || slokaMap[e.sk || e.r] || '',
        words
      };
    });

    corpusLoaded = true;
    return getAmarakoshaStats();
  } catch (err) {
    console.warn('[Viracitam] Failed to load data/viracitam-kosha.json:', err);
    return getAmarakoshaStats();
  }
}

export function getAmarakoshaVargas() {
  return vargasList;
}

export function getAmarakoshaStats() {
  return {
    loaded: corpusLoaded,
    synsets: corpusMeta.synsets,
    words: corpusMeta.words,
    vargas: Math.max(0, vargasList.length - 1),
    source: corpusMeta.source
  };
}

/**
 * Check if a word's Guru/Laghu pattern matches a required meter slice (with X wildcards).
 */
export function matchWordToPattern(word, requiredPattern) {
  if (!requiredPattern) return 'exact';
  const req = requiredPattern.toUpperCase().replace(/[^GLX]/g, '');
  if (!req) return 'exact';
  if (!word.pattern || word.pattern.length > req.length) return null;

  const fits = (wPat) => {
    for (let i = 0; i < wPat.length; i++) {
      if (req[i] !== 'X' && req[i] !== wPat[i]) return false;
    }
    return true;
  };

  if (fits(word.pattern)) return 'exact';
  if (word.closedPattern !== word.pattern && fits(word.closedPattern)) return 'closed';
  return null;
}

/**
 * Hydrate a word entry with Devanagari & Telugu text only for rendered results (fast!).
 */
function hydrateWordForDisplay(w, fit) {
  return {
    slp: w.slp,
    deva: fromSlp1(w.slp, 'devanagari'),
    iast: w.iast,
    telugu: fromSlp1(w.slp, 'telugu'),
    gender: GENDER_LABELS[w.g] || GENDER_LABELS.m,
    pattern: w.pattern,
    closedPattern: w.closedPattern,
    syllables: w.syllables,
    matras: w.matras,
    isHead: Boolean(w.isHead),
    fit
  };
}

/**
 * Search the entire Amarakośa (4,509 synsets / 11,562 words across 24 lexical Vargas) by:
 *  - English meaning (e.g. "monkey", "lotus", "moon", "lion", "bear", "water")
 *  - Sanskrit word in Devanagari, IAST, Telugu, or plain ASCII (e.g. "kapi", "कपि", "కపి", "vanara", "markata")
 *  - Reference or Varga name (e.g. "2.5.3", "simhadi")
 *  - Guru-Laghu meter pattern filter (e.g. "GLL", "LGL", or remaining pāda slots!)
 */
export function searchAmarakosha({ query = '', varga = 'all', meterPattern = '', maxResults = 35 } = {}) {
  if (!fullEntries.length) return [];

  const qRaw = query.trim();
  const qLower = qRaw.toLowerCase();
  const qPlain = stripDiacritics(qRaw);
  const qFuzzy = fuzzyPhonetic(qRaw);
  const qFuzzyStem = qFuzzy.replace(/[mh]$/, '');
  const qSlp = qRaw ? toSlp1(qRaw, 'auto') : '';
  const qSlpLower = qSlp.toLowerCase();
  const cleanMeter = normalizeMeterPattern(meterPattern);

  // Escape regex for whole-word English boundary boost & direct head-definition boost
  const escapedPlain = qPlain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordBoundaryRe = qPlain && /^[a-z0-9\- ]+$/.test(qPlain)
    ? new RegExp(`\\b${escapedPlain}\\b`, 'i')
    : null;
  const directDefRe = wordBoundaryRe
    ? new RegExp(`^(?:a |an |the )?${escapedPlain}(?:\\b|$)`, 'i')
    : null;

  const scored = [];

  for (let i = 0; i < fullEntries.length; i++) {
    const e = fullEntries[i];
    if (varga !== 'all' && e.varga !== varga) continue;

    let score = 0;

    if (!qLower) {
      // Browse mode: prefer richer synsets (3+ synonyms) with English glosses
      score = (e.words.length >= 3 ? 5 : 1) + (e.en ? 2 : 0) + Math.min(e.words.length, 12) * 0.1;
    } else {
      // 1. Exact or prefix match on any Sanskrit synonym (SLP1, IAST, diacritic-free ASCII, Devanagari, Telugu)
      let exactWordHit = false;
      let partialWordHit = false;
      for (const w of e.words) {
        if (
          w.plain === qPlain ||
          w.fuzzy === qFuzzy ||
          (qFuzzyStem.length >= 2 && w.fuzzy === qFuzzyStem) ||
          w.iast === qLower ||
          w.slp === qSlp ||
          w.slpLower === qSlpLower
        ) {
          exactWordHit = true;
          break;
        }
        if (
          (qPlain.length >= 2 && w.plain.startsWith(qPlain)) ||
          (qFuzzy.length >= 3 && w.fuzzy.startsWith(qFuzzy)) ||
          (qSlpLower.length >= 2 && w.slpLower.startsWith(qSlpLower))
        ) {
          partialWordHit = true;
        }
      }

      if (exactWordHit) score += 65;
      else if (partialWordHit) score += 18;

      // 2. Headword match (exact match heavily preferred over substring match!)
      const headStemDeva = e.headDeva.replace(/[ःम्]$/, '');
      const headFuzzyStem = e.headFuzzy.replace(/[mh]$/, '');
      if (
        e.headDeva === qRaw ||
        headStemDeva === qRaw ||
        e.headPlain === qPlain ||
        e.headPlain === qPlain + 'h' ||
        e.headFuzzy === qFuzzy ||
        (qFuzzyStem.length >= 2 && headFuzzyStem === qFuzzyStem)
      ) {
        score += 60;
      } else if (
        e.headDeva.includes(qRaw) ||
        (qPlain.length >= 2 && e.headPlain.includes(qPlain)) ||
        (qFuzzy.length >= 3 && e.headFuzzy.includes(qFuzzy))
      ) {
        score += 14;
      }

      // 3. Original Amarakośa śloka match (Devanagari search like "कपि" or "प्लवग")
      if (qRaw.length >= 2 && e.verse && e.verse.includes(qRaw)) {
        score += 18;
      }

      // 4. English meaning match (direct definition "A king..." > primary clause > secondary gloss)
      if (e.enLower) {
        if (wordBoundaryRe) {
          const firstSegs = e.enFirst.split(',').map(s => s.trim());
          if (directDefRe && firstSegs.some(seg => directDefRe.test(seg))) score += 52;
          else if (wordBoundaryRe.test(e.enFirst)) score += 32;
          else if (wordBoundaryRe.test(e.enLower)) score += 16;
          else if (qPlain.length >= 3 && e.enFirst.includes(qPlain)) score += 14;
          else if (qPlain.length >= 3 && e.enLower.includes(qPlain)) score += 7;
        } else if (e.enLower.includes(qLower)) {
          score += 14;
        }
      }

      // 5. Telugu meaning match
      if (e.te && e.te.includes(qRaw)) {
        score += 28;
      }

      // 6. Reference or Varga name match (e.g. "2.5.3", "simhadi", "सिंहादि")
      if (e.ref.includes(qRaw) || (qPlain.length >= 3 && e.vargaPlain.includes(qPlain)) || e.vargaDeva.includes(qRaw)) {
        score += 12;
      }

      // 7. Substring match inside longer compound synonyms if nothing stronger hit
      if (score === 0 && qPlain.length >= 3) {
        if (e.words.some(w => w.plain.includes(qPlain) || w.slpLower.includes(qSlpLower))) {
          score += 9;
        }
      }

      if (score === 0) continue;

      // Slight preference for rich synsets (multiple synonyms) over singletons when tied
      score += Math.min(e.words.length, 15) * 0.25;
      // Prefer Kāṇḍa 1 & 2 synonym groups slightly over Kāṇḍa 3 Nānārtha homonyms on ties
      if (e.kanda <= 2) score += 1.5;
    }

    // Apply Guru-Laghu meter filter if active
    let matchedWords;
    if (cleanMeter) {
      matchedWords = [];
      for (const w of e.words) {
        const fit = matchWordToPattern(w, cleanMeter);
        if (fit !== null) matchedWords.push({ w, fit });
      }
      if (matchedWords.length === 0) continue;
      matchedWords.sort((a, b) => {
        if (a.fit !== b.fit) return a.fit === 'exact' ? -1 : 1;
        return b.w.syllables - a.w.syllables;
      });
    } else {
      matchedWords = e.words.map(w => ({ w, fit: 'exact' }));
    }

    scored.push({ entry: e, matchedWords, score });
  }

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, maxResults).map(({ entry, matchedWords }) => {
    const titlePart = entry.en
      ? `${entry.headDeva} (${entry.headIast}) — ${entry.en}`
      : `${entry.headDeva} (${entry.headIast})`;
    return {
      id: entry.id,
      concept: titlePart,
      headDeva: entry.headDeva,
      headIast: entry.headIast,
      headTelugu: entry.headDeva ? fromSlp1(toSlp1(entry.headDeva, 'devanagari'), 'telugu') : '',
      headSingleWord: Boolean(entry.headDeva && !/[\s_\-–,;/()]/.test(entry.headDeva.trim())),
      english: entry.en,
      teluguGloss: entry.te,
      source: `Amarakośa ${entry.ref} • ${entry.vargaDeva}`,
      verse: entry.verse,
      words: matchedWords.map(({ w, fit }) => hydrateWordForDisplay(w, fit))
    };
  });
}
