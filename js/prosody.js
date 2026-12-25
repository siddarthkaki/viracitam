/**
 * Viracitam — Sanskrit & Telugu Prosody (Chandas-Śāstra) Analysis Engine
 *
 * Performs:
 *  - Akṣara (syllable) segmentation preserving word boundaries & scripts
 *  - Accurate Guru (—) / Laghu (⏑) weight calculation including:
 *      * Long vowels (dīrgha)
 *      * Anusvāra (ṃ) and Visarga (ḥ)
 *      * Cross-word conjunct clusters (saṁyogapūrva) within a pāda
 *      * Final closed halanta syllables
 *      * Telugu short e (ఎ) / short o (ఒ) as Laghu
 *  - Trika Gaṇa decomposition (य म त र ज भ न स + ल ग)
 *  - Mātrā counting (Laghu = 1, Guru = 2)
 */

import {
  VOWELS_SLP,
  LONG_VOWELS_SLP,
  CONSONANTS_SLP,
  YOGAVAHAS_SLP,
  toSlp1,
  fromSlp1,
  detectScript
} from './translit.js';

export const SCRIPT_PROSODY_MARKS = {
  devanagari: { G: 'ऽ', L: '।', X: '○', name: 'Devanagari (ऽ / ।)' },
  iast:       { G: '—', L: '⏑', X: '○', name: 'IAST (— / ⏑)' },
  telugu:     { G: 'U', L: '।', X: '○', name: 'Telugu (U / ।)' }
};

export function getProsodyMarks(script = 'devanagari') {
  return SCRIPT_PROSODY_MARKS[script] || SCRIPT_PROSODY_MARKS.devanagari;
}

export function formatPatternMarks(pattern, script = 'devanagari', sep = '\u2009') {
  const m = getProsodyMarks(script);
  const map = { G: m.G, L: m.L, X: m.X };
  const chars = Array.from(String(pattern || '')).map(ch => map[ch] ?? ch);
  return sep ? chars.join(sep) : chars.join('');
}

/**
 * Normalize user-entered Guru/Laghu patterns across all script notations:
 * G / S / ऽ / U / — -> G;  L / I / । / | / ⏑ -> L;  X / ○ / ◯ -> X
 */
export function normalizeMeterPattern(input) {
  return String(input || '')
    .trim()
    .replace(/[ऽ—]/g, 'G')
    .replace(/[।|⏑]/g, 'L')
    .replace(/[○◯]/g, 'X')
    .toUpperCase()
    .replace(/[SU]/g, 'G')
    .replace(/I/g, 'L')
    .replace(/[^GLX]/g, '');
}

/**
 * Localize prose containing canonical IAST prosody symbols (— / ⏑ / ◯)
 * into the active script's Guru/Laghu marks without altering English em-dashes.
 */
export function localizeProsodyProse(text, script = 'devanagari') {
  if (!text) return text;
  const m = getProsodyMarks(script);
  if (script === 'iast') {
    return String(text).replace(/◯/g, m.X);
  }
  return String(text)
    .replace(/Guru \(—\)/g, `Guru (${m.G})`)
    .replace(/Laghu \(⏑\)/g, `Laghu (${m.L})`)
    .replace(/Guru —/g, `Guru ${m.G}`)
    .replace(/Laghu ⏑/g, `Laghu ${m.L}`)
    .replace(/\(—\)/g, `(${m.G})`)
    .replace(/\(⏑\)/g, `(${m.L})`)
    .replace(/(?:[—⏑○◯](?:\s+(?=[—⏑○◯]))?)+/g, run => {
      if (run === '—') return run;
      return run.replace(/—/g, m.G).replace(/⏑/g, m.L).replace(/[○◯]/g, m.X);
    })
    .replace(/⏑/g, m.L)
    .replace(/◯/g, m.X);
}

export const GANA_MAP = {
  LGG: { name: 'य', iast: 'ya', telugu: 'య' },
  GGG: { name: 'म', iast: 'ma', telugu: 'మ' },
  GGL: { name: 'त', iast: 'ta', telugu: 'త' },
  GLG: { name: 'र', iast: 'ra', telugu: 'ర' },
  LGL: { name: 'ज', iast: 'ja', telugu: 'జ' },
  GLL: { name: 'भ', iast: 'bha', telugu: 'భ' },
  LLL: { name: 'न', iast: 'na', telugu: 'న' },
  LLG: { name: 'स', iast: 'sa', telugu: 'స' }
};

export const GANA_PATTERNS = {
  'य': 'LGG', 'య': 'LGG', ya: 'LGG',
  'म': 'GGG', 'మ': 'GGG', ma: 'GGG',
  'त': 'GGL', 'త': 'GGL', ta: 'GGL',
  'र': 'GLG', 'ర': 'GLG', ra: 'GLG',
  'ज': 'LGL', 'జ': 'LGL', ja: 'LGL',
  'भ': 'GLL', 'భ': 'GLL', bha: 'GLL',
  'न': 'LLL', 'న': 'LLL', na: 'LLL',
  'स': 'LLG', 'స': 'LLG', sa: 'LLG',
  'ल': 'L', 'ల': 'L', la: 'L', L: 'L',
  'ग': 'G', 'గ': 'G', ga: 'G', G: 'G'
};

/**
 * Convert a space-separated gaṇa formula (e.g. "म स ज स त त ग") or G/L/S/I/U/I string to a G/L string.
 */
export function ganasToPattern(formula) {
  return formula
    .trim()
    .split(/[\s,\-–]+/)
    .filter(Boolean)
    .map(tok => GANA_PATTERNS[tok] ?? normalizeMeterPattern(tok))
    .join('');
}

/**
 * Decompose a G/L pattern string into trika gaṇas + trailing ल/ग.
 */
export function patternToGanas(pattern) {
  const clean = pattern.replace(/[^GL]/g, '');
  const ganas = [];
  let i = 0;
  while (i + 3 <= clean.length) {
    const tri = clean.slice(i, i + 3);
    ganas.push(GANA_MAP[tri] || { name: tri, iast: tri, telugu: tri });
    i += 3;
  }
  while (i < clean.length) {
    if (clean[i] === 'G') ganas.push({ name: 'ग', iast: 'ga', telugu: 'గ' });
    else ganas.push({ name: 'ल', iast: 'la', telugu: 'ల' });
    i++;
  }
  return ganas;
}

/**
 * Segment a single pāda (line) into akṣaras (syllables) and compute Guru/Laghu.
 *
 * @param {string} lineText Raw text of one pāda in Devanagari, Telugu, IAST, or ASCII
 * @param {string} [sourceScript='auto']
 * @param {string} [displayScript] Script to render each syllable in (defaults to detected script)
 */
export function scanPada(lineText, sourceScript = 'auto', displayScript = null) {
  const detected = sourceScript === 'auto' ? detectScript(lineText) : sourceScript;
  const outScript = displayScript || (detected === 'phonetic' || detected === 'itrans' || detected === 'hk' ? 'devanagari' : detected);
  const slp = toSlp1(lineText, detected);

  // Extract ordered phoneme tokens, tagging whether a word boundary preceded each token
  const tokens = [];
  let spaceBefore = false;
  for (let i = 0; i < slp.length; i++) {
    const ch = slp[i];
    if (/\s/.test(ch) || ch === '-' || ch === '–' || ch === '—') {
      spaceBefore = true;
      continue;
    }
    if (VOWELS_SLP.has(ch)) {
      tokens.push({ type: 'V', ch, spaceBefore });
      spaceBefore = false;
    } else if (CONSONANTS_SLP.has(ch)) {
      tokens.push({ type: 'C', ch, spaceBefore });
      spaceBefore = false;
    } else if (YOGAVAHAS_SLP.has(ch)) {
      tokens.push({ type: 'Y', ch, spaceBefore: false });
    }
    // Punctuation, avagraha ('), danda (|), digits are ignored for prosody
  }

  // Locate vowel indices
  const vowelIndices = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type === 'V') vowelIndices.push(i);
  }

  if (vowelIndices.length === 0) {
    return {
      raw: lineText,
      slp,
      syllables: [],
      pattern: '',
      matras: 0,
      ganas: [],
      script: outScript
    };
  }

  // Assign every consonant/yogavāha token to a syllable cleanly for visual display
  // Rule:
  //  - Leading consonants before vowel 0 belong to syllable 0.
  //  - Yogavāhas immediately following vowel k belong to syllable k.
  //  - Consonants between vowel k and vowel k+1:
  //      * Any consonants BEFORE a word boundary (spaceBefore on a subsequent token) stay as coda of syllable k (e.g., अहम् नमामि -> हम् | न)
  //      * Consonants AT or AFTER a word boundary (or if no word boundary, all of them) become onset of syllable k+1 (e.g., वक्र -> व | क्र)
  //  - Trailing consonants after the last vowel attach as coda of the last syllable (e.g., नारायणम् -> णम्)
  const sylRanges = vowelIndices.map((vIdx, sIdx) => ({
    vowelIdx: vIdx,
    tokens: [],
    wordStart: false
  }));

  // Before first vowel -> syllable 0
  for (let i = 0; i < vowelIndices[0]; i++) {
    sylRanges[0].tokens.push(tokens[i]);
  }
  sylRanges[0].tokens.push(tokens[vowelIndices[0]]);

  for (let s = 0; s < vowelIndices.length; s++) {
    const vIdx = vowelIndices[s];
    const nextVIdx = s + 1 < vowelIndices.length ? vowelIndices[s + 1] : tokens.length;

    // Collect immediate yogavāhas after vowel s
    let ptr = vIdx + 1;
    while (ptr < nextVIdx && tokens[ptr].type === 'Y') {
      sylRanges[s].tokens.push(tokens[ptr]);
      ptr++;
    }

    if (s + 1 === vowelIndices.length) {
      // Last syllable: absorb all remaining trailing consonants
      while (ptr < nextVIdx) {
        sylRanges[s].tokens.push(tokens[ptr]);
        ptr++;
      }
    } else {
      // Between vowel s and vowel s+1: check if there's a space boundary
      let boundaryPos = -1;
      for (let k = ptr; k <= nextVIdx; k++) {
        if (tokens[k].spaceBefore) {
          boundaryPos = k;
          break;
        }
      }

      if (boundaryPos !== -1) {
        // Consonants before boundaryPos stay as coda of syllable s
        for (let k = ptr; k < boundaryPos; k++) {
          sylRanges[s].tokens.push(tokens[k]);
        }
        // Consonants from boundaryPos to nextVIdx become onset of syllable s+1
        sylRanges[s + 1].wordStart = true;
        for (let k = boundaryPos; k < nextVIdx; k++) {
          sylRanges[s + 1].tokens.push(tokens[k]);
        }
      } else {
        // Same word: all consonants form onset of syllable s+1
        for (let k = ptr; k < nextVIdx; k++) {
          sylRanges[s + 1].tokens.push(tokens[k]);
        }
      }
      sylRanges[s + 1].tokens.push(tokens[nextVIdx]);
    }
  }

  // Compute Guru / Laghu for each syllable strictly from the phonemic stream
  const syllables = sylRanges.map((sr, s) => {
    const vIdx = sr.vowelIdx;
    const vChar = tokens[vIdx].ch;
    const nextVIdx = s + 1 < vowelIndices.length ? vowelIndices[s + 1] : tokens.length;

    let hasAnusvaraOrVisarga = false;
    let consonantsAfter = 0;
    for (let k = vIdx + 1; k < nextVIdx; k++) {
      if (tokens[k].type === 'Y' && (tokens[k].ch === 'M' || tokens[k].ch === 'H')) {
        hasAnusvaraOrVisarga = true;
      } else if (tokens[k].type === 'C') {
        consonantsAfter++;
      }
    }

    const isLast = s === vowelIndices.length - 1;
    let weight = 'L';
    let reason = 'Short vowel (hrasva)';

    if (LONG_VOWELS_SLP.has(vChar)) {
      weight = 'G';
      reason = 'Long vowel (dīrgha)';
    } else if (hasAnusvaraOrVisarga) {
      weight = 'G';
      reason = 'Anusvāra (ṃ) or Visarga (ḥ)';
    } else if (!isLast && consonantsAfter >= 2) {
      weight = 'G';
      reason = 'Followed by conjunct cluster (saṁyoga)';
    } else if (isLast && consonantsAfter >= 1) {
      weight = 'G';
      reason = 'Closed final syllable (halanta)';
    }

    const sylSlp = sr.tokens.map(t => t.ch).join('');
    return {
      index: s,
      slp: sylSlp,
      text: fromSlp1(sylSlp, outScript),
      devanagari: fromSlp1(sylSlp, 'devanagari'),
      iast: fromSlp1(sylSlp, 'iast'),
      telugu: fromSlp1(sylSlp, 'telugu'),
      weight, // 'G' or 'L'
      matra: weight === 'G' ? 2 : 1,
      reason,
      wordStart: sr.wordStart
    };
  });

  const pattern = syllables.map(s => s.weight).join('');
  const matras = syllables.reduce((acc, s) => acc + s.matra, 0);
  const ganas = patternToGanas(pattern);

  return {
    raw: lineText,
    slp,
    syllables,
    pattern,
    matras,
    ganas,
    script: outScript
  };
}

/**
 * Compute just the Guru/Laghu pattern of a single standalone Sanskrit word
 * (used for Amarakosha meter-aware filtering).
 * Note: For a stem ending in a short vowel (e.g. kamala), its last syllable is L,
 * while its nominative/accusative with visarga/anusvāra (kamalaḥ / kamalam) is G.
 */
export function getWordProsody(slpWord) {
  const scanned = scanPada(slpWord, 'slp1', 'devanagari');
  return {
    pattern: scanned.pattern,
    syllables: scanned.syllables.length,
    matras: scanned.matras
  };
}
