/**
 * Viracitam — Sanskrit Vibhakti (Śabdarūpa) Declension & Sandhi Engine
 *
 * 100% of Vibhakti (Subanta) nominal declensions are powered locally by
 * Ambuda's MIT-licensed `vidyut-prakriya` WebAssembly Pāṇinian engine
 * (lazy-loaded from `vendor/vidyut/` with zero external network calls).
 * Paired with Viracitam's pure-JS Pāṇinian Sandhi joiner.
 */

import { toSlp1, fromSlp1, VOWELS_SLP, CONSONANTS_SLP } from './translit.js';
import { getWordProsody } from './prosody.js';

// ---------------------------------------------------------------------------
// Lazy-Loaded Ambuda Vidyut WASM Engine (MIT License, 100% Local)
// ---------------------------------------------------------------------------
let vidyutLoadPromise = null;
let vidyutVyakarana = null;
let vidyutLoadFailed = false;

export function isVidyutLoaded() {
  return Boolean(vidyutVyakarana);
}

export function loadVidyutGrammar() {
  if (vidyutVyakarana) return Promise.resolve(true);
  if (vidyutLoadFailed) return Promise.resolve(false);
  if (!vidyutLoadPromise) {
    vidyutLoadPromise = import('../vendor/vidyut/vidyut_prakriya.js')
      .then(async (mod) => {
        const wasmUrl = new URL('../vendor/vidyut/vidyut_prakriya_bg.wasm', import.meta.url);
        await mod.default({ module_or_path: wasmUrl });
        vidyutVyakarana = mod.Vidyut.init();
        return true;
      })
      .catch((err) => {
        console.error('Ambuda Vidyut WASM failed to load:', err);
        vidyutLoadFailed = true;
        return false;
      });
  }
  return vidyutLoadPromise;
}

const VIDYUT_VIBHAKTIS = [
  'Prathama', 'Dvitiya', 'Trtiya', 'Caturthi',
  'Panchami', 'Sasthi', 'Saptami', 'Sambodhana'
];
const VIDYUT_VACANAS = ['Eka', 'Dvi', 'Bahu'];
const VIDYUT_LINGA = { m: 'Pum', f: 'Stri', n: 'Napumsaka' };
const NON_NYAP_I_FEM = new Set(['lakzmI', 'SrI', 'DI', 'hrI', 'BI', 'tantrI', 'tarI']);
const PRONOUN_NO_VOC = new Set(['asmad', 'yuzmad', 'tad', 'idam', 'adas', 'etad', 'kim', 'yad']);

export const VIBHAKTI_ROWS = [
  { key: '1', deva: 'प्रथमा',    name: '1. Nominative (Subj.)' },
  { key: '2', deva: 'द्वितीया',  name: '2. Accusative (Obj.)' },
  { key: '3', deva: 'तृतीया',    name: '3. Instrumental (by/with)' },
  { key: '4', deva: 'चतुर्थी',   name: '4. Dative (to/for)' },
  { key: '5', deva: 'पञ्चमी',    name: '5. Ablative (from)' },
  { key: '6', deva: 'षष्ठी',     name: '6. Genitive (of)' },
  { key: '7', deva: 'सप्तमी',    name: '7. Locative (in/on)' },
  { key: '8', deva: 'सम्बोधनम्', name: '8. Vocative (O …!)' }
];

// Gender-hint lists solely for Auto gender selection & prātipadika normalization
const KNOWN_NEUTER_A = new Set(['kamala', 'padma', 'puzpa', 'jala', 'vana', 'Pala', 'gfha', 'geha', 'netra', 'nayana', 'locana', 'muKa', 'vadana', 'SarIra', 'Dana', 'suvarRa', 'ratna', 'mitra', 'satya', 'suKa', 'duHKa', 'jYAna', 'kAvya', 'stotra', 'amfta', 'citta', 'hfdaya', 'gIta', 'Buvana', 'viSva', 'Baya', 'maNgala', 'puRya', 'pApa', 'anna', 'vastra', 'BUzaRa', 'yudDa', 'raRa', 'dAna', 'vrata', 'SaraRa', 'pada', 'vacana', 'smita', 'saroja', 'paNkaja', 'aravinda', 'nalina', 'rAjIva', 'utpala', 'kusuma']);
const KNOWN_FEM_I = new Set(['mati', 'budDi', 'Bakti', 'Sakti', 'mukti', 'SAnti', 'kIrti', 'prIti', 'rati', 'gati', 'nIti', 'Sruti', 'smfti', 'stuti', 'nuti', 'dyuti', 'kAnti', 'rAtri', 'BUmi', 'kfti', 'dfzwi', 'sfzwi', 'vfzwi', 'sidDi', 'fdi', 'BIti', 'vftti', 'ukti', 'kfpA', 'dayA']);
const KNOWN_FEM_U = new Set(['Denu', 'tanu', 'raJju', 'rajju', 'caYcu']);
const KNOWN_NEUTER_AN = new Set(['nAman', 'karman', 'janman', 'vyoman', 'preman', 'varman', 'carman', 'sAman', 'dAman', 'DAman', 'heman', 'roman', 'veSman', 'sadman', 'vartman']);
const KNOWN_NEUTER_US_IS = new Set(['Danus', 'cakzus', 'Ayus', 'vapus', 'yajus', 'havis', 'jyotis', 'arcis', 'sarpis', 'barhis', 'Socis']);

/**
 * Normalize user input into a canonical SLP1 prātipadika + auto-detected gender
 * before passing it directly to Ambuda's `vidyut-prakriya` WASM engine.
 */
function normalizeStemInput(rawWord, requestedGender = 'auto') {
  let slp = toSlp1(rawWord.trim(), 'auto').replace(/[^A-Za-z'~]/g, '');
  if (!slp) return { stem: '', gender: 'm' };

  let inferredGender = requestedGender;

  // Map common nominative citation inputs (रामः, कमलम्, राजा, अहम्, etc.) to prātipadika
  if (slp === 'aham' || slp === 'asmad') return { stem: 'asmad', gender: 'm' };
  if (slp === 'tvam' || slp === 'yuzmad') return { stem: 'yuzmad', gender: 'm' };
  if (slp === 'saH' || slp === 'tad' || slp === 'tat') {
    const g = requestedGender === 'auto' ? (slp === 'tat' ? 'n' : 'm') : requestedGender;
    return { stem: 'tad', gender: g };
  }
  if (slp === 'sA') return { stem: 'tad', gender: 'f' };
  if (slp === 'gOH' || slp === 'go') return { stem: 'go', gender: requestedGender === 'auto' ? 'f' : requestedGender };
  if (slp === 'nOH' || slp === 'nO') return { stem: 'nO', gender: 'f' };
  if (slp === 'saKA' || slp === 'saKi') return { stem: 'saKi', gender: 'm' };
  if (slp === 'panTAH' || slp === 'paTin') return { stem: 'paTin', gender: 'm' };
  if (slp === 'vidvAn' || slp === 'vidvas') return { stem: 'vidvas', gender: 'm' };
  if (slp === 'dik' || slp === 'diS') return { stem: 'diS', gender: 'f' };
  if (slp === 'vAk' || slp === 'vAc') return { stem: 'vAc', gender: 'f' };
  if (slp === 'pumAn' || slp === 'puMs') return { stem: 'puMs', gender: 'm' };
  if (slp === 'DanuH') return { stem: 'Danus', gender: 'n' };
  if (slp === 'nAma') return { stem: 'nAman', gender: 'n' };
  if (slp === 'karma') return { stem: 'karman', gender: 'n' };
  if (slp === 'ayam' || slp === 'iyam' || slp === 'idam') {
    const g = requestedGender === 'auto' ? (slp === 'iyam' ? 'f' : (slp === 'idam' ? 'n' : 'm')) : requestedGender;
    return { stem: 'idam', gender: g };
  }
  if (slp === 'asO' || slp === 'adas') return { stem: 'adas', gender: requestedGender === 'auto' ? 'm' : requestedGender };
  if (slp === 'strI') return { stem: 'strI', gender: 'f' };
  if (slp === 'SrI' || slp === 'SrIH') return { stem: 'SrI', gender: 'f' };

  if (slp.endsWith('H')) {
    const bare = slp.slice(0, -1);
    if (inferredGender === 'auto') {
      if (KNOWN_FEM_I.has(bare)) inferredGender = 'f';
      else if (KNOWN_FEM_U.has(bare)) inferredGender = 'f';
      else if (NON_NYAP_I_FEM.has(bare)) inferredGender = 'f';
      else inferredGender = 'm';
    }
    slp = bare;
  } else if (slp.endsWith('am') || slp.endsWith('aM')) {
    slp = slp.slice(0, -1); // kamalam -> kamala
    if (inferredGender === 'auto') inferredGender = 'n';
  } else if (slp === 'rAjA') {
    slp = 'rAjan';
    if (inferredGender === 'auto') inferredGender = 'm';
  } else if (slp === 'AtmA') {
    slp = 'Atman';
    if (inferredGender === 'auto') inferredGender = 'm';
  } else if (slp === 'brahmA') {
    slp = 'brahman';
    if (inferredGender === 'auto') inferredGender = 'm';
  }

  if (inferredGender === 'auto') {
    if (slp.endsWith('A') || slp.endsWith('I') || slp.endsWith('U')) inferredGender = 'f';
    else if (slp.endsWith('a') && KNOWN_NEUTER_A.has(slp)) inferredGender = 'n';
    else if (slp.endsWith('i') && KNOWN_FEM_I.has(slp)) inferredGender = 'f';
    else if (slp.endsWith('u') && KNOWN_FEM_U.has(slp)) inferredGender = 'f';
    else if (KNOWN_NEUTER_AN.has(slp)) inferredGender = 'n';
    else if (KNOWN_NEUTER_US_IS.has(slp) || slp.endsWith('us') || slp.endsWith('is')) inferredGender = 'n';
    else if (slp.endsWith('as') && ['manas', 'tejas', 'yaSas', 'cetas', 'payas', 'saras', 'tamas', 'naBas', 'uras', 'vakzas', 'Siras', 'vacas', 'ojas'].includes(slp)) inferredGender = 'n';
    else if (slp === 'mAtf' || slp === 'duhitf' || slp === 'svasf') inferredGender = 'f';
    else if (slp === 'vAri' || slp === 'maDu' || slp === 'akzi' || slp === 'aSru') inferredGender = 'n';
    else inferredGender = 'm';
  }

  return { stem: slp, gender: inferredGender };
}

/**
 * Decline a Sanskrit prātipadika across all 8 Vibhaktis × 3 Vacanas (Sg, Du, Pl)
 * using 100% Ambuda `vidyut-prakriya` WASM (zero handwritten declension tables).
 */
export function generateVibhaktiTable(rawWord, requestedGender = 'auto', targetScript = 'devanagari') {
  const { stem, gender } = normalizeStemInput(rawWord, requestedGender);
  if (!stem) return null;

  const stemDisplay = fromSlp1(stem, targetScript);
  const genderLabel = gender === 'f' ? 'स्त्रीलिङ्ग (f.)' : (gender === 'n' ? 'नपुंसकलिङ्ग (n.)' : 'पुंलिङ्ग (m.)');

  if (!vidyutVyakarana) {
    if (vidyutLoadFailed) {
      return {
        failed: true,
        stemSlp: stem,
        stemDisplay,
        gender,
        reason: 'Could not load the Pāṇinian grammar engine.'
      };
    }
    return {
      loading: true,
      stemSlp: stem,
      stemDisplay,
      gender
    };
  }

  const makeCellFromSlp = (slp) => {
    if (!slp || slp === '—') return { slp: '', text: '—', pattern: '', closedPattern: '', syllables: 0, matras: 0, alternates: [] };
    const pros = getWordProsody(slp);
    const closedPattern = pros.pattern.endsWith('L') ? pros.pattern.slice(0, -1) + 'G' : pros.pattern;
    return {
      slp,
      text: fromSlp1(slp, targetScript),
      deva: fromSlp1(slp, 'devanagari'),
      iast: fromSlp1(slp, 'iast'),
      pattern: pros.pattern,
      closedPattern,
      syllables: pros.syllables,
      matras: pros.matras,
      alternates: []
    };
  };

  try {
    const linga = VIDYUT_LINGA[gender] || 'Pum';
    // In Pāṇini's Aṣṭādhyāyī, feminine -ā and ṅīp/ṅīṣ/ṅīn -ī stems (including strI) take nyap
    const useNyap = gender === 'f' && (
      stem.endsWith('A') ||
      (stem.endsWith('I') && !NON_NYAP_I_FEM.has(stem))
    );
    const pratipadika = useNyap ? { nyap: stem } : { basic: stem };

    let totalFound = 0;
    const rawRows = VIDYUT_VIBHAKTIS.map((vib) => {
      if (vib === 'Sambodhana' && PRONOUN_NO_VOC.has(stem)) {
        return ['—', '—', '—'];
      }
      return VIDYUT_VACANAS.map((vac) => {
        const prakriyas = vidyutVyakarana.deriveSubantas({
          pratipadika,
          linga,
          vibhakti: vib,
          vacana: vac
        });
        const seen = new Set();
        const forms = [];
        for (const p of prakriyas) {
          if (p && p.text && !seen.has(p.text)) {
            seen.add(p.text);
            forms.push(p.text);
          }
        }
        totalFound += forms.length;
        return forms.length ? forms : '—';
      });
    });

    if (totalFound === 0) {
      return {
        unsupported: true,
        stemSlp: stem,
        stemDisplay,
        gender,
        reason: `No Vibhakti forms found for "${stemDisplay}" (${genderLabel}). Try entering the base stem (prātipadika) or changing the gender.`
      };
    }

    return {
      stemSlp: stem,
      stemDisplay,
      gender,
      paradigm: genderLabel,
      engine: 'vidyut',
      rows: rawRows.map((cells, rIdx) => ({
        vibhakti: VIBHAKTI_ROWS[rIdx],
        cells: cells.map(entry => {
          if (Array.isArray(entry)) {
            if (!entry.length) return makeCellFromSlp('—');
            const primary = makeCellFromSlp(entry[0]);
            primary.alternates = entry.slice(1, 3).map(makeCellFromSlp);
            return primary;
          }
          return makeCellFromSlp(entry);
        })
      }))
    };
  } catch (err) {
    console.warn('Ambuda Vidyut deriveSubantas error for', stem, err);
    return {
      unsupported: true,
      stemSlp: stem,
      stemDisplay,
      gender,
      reason: `Could not decline "${stemDisplay}" (${genderLabel}).`
    };
  }
}

// ---------------------------------------------------------------------------
// Classical Pāṇinian Sandhi Joiner (Svara, Visarga, Vyañjana)
// ---------------------------------------------------------------------------
const SOFT_CONS = new Set(['g', 'G', 'N', 'j', 'J', 'Y', 'q', 'Q', 'R', 'd', 'D', 'n', 'b', 'B', 'm', 'y', 'r', 'l', 'v', 'h']);
const VOICED_OR_VOWEL = new Set([...VOWELS_SLP, ...SOFT_CONS]);
const JASH_MAP = { k: 'g', K: 'g', c: 'j', C: 'j', w: 'q', W: 'q', t: 'd', T: 'd', p: 'b', P: 'b' };
const REPHA_VISARGA_WORDS = new Set(['punaH', 'prAtaH', 'antaH', 'svaH', 'pitaH', 'mAtaH', 'BrAtaH', 'ahaH']);

export function joinSandhi(word1Raw, word2Raw, targetScript = 'devanagari') {
  const s1 = toSlp1(word1Raw.trim(), 'auto').replace(/\s+/g, '');
  const s2 = toSlp1(word2Raw.trim(), 'auto').replace(/\s+/g, '');
  if (!s1 || !s2) return null;

  const end1 = s1[s1.length - 1];
  const prev1 = s1.length >= 2 ? s1[s1.length - 2] : '';
  const start2 = s2[0];
  const stem1 = s1.slice(0, -1);
  const rest2 = s2.slice(1);

  let joined = `${s1} ${s2}`;
  let ruleName = 'No change (Prakṛtibhāva / no sandhi triggered)';
  let sutra = '';

  // ----- A. SVARA SANDHI (Vowel + Vowel) -----
  if (VOWELS_SLP.has(end1) && VOWELS_SLP.has(start2)) {
    const aSet = new Set(['a', 'A']);
    const iSet = new Set(['i', 'I']);
    const uSet = new Set(['u', 'U']);
    const fSet = new Set(['f', 'F']);

    if (aSet.has(end1) && aSet.has(start2)) {
      joined = stem1 + 'A' + rest2;
      ruleName = 'Savarṇadīrgha Sandhi (a/ā + a/ā → ā)';
      sutra = 'अकः सवर्णे दीर्घः (6.1.101)';
    } else if (iSet.has(end1) && iSet.has(start2)) {
      joined = stem1 + 'I' + rest2;
      ruleName = 'Savarṇadīrgha Sandhi (i/ī + i/ī → ī)';
      sutra = 'अकः सवर्णे दीर्घः (6.1.101)';
    } else if (uSet.has(end1) && uSet.has(start2)) {
      joined = stem1 + 'U' + rest2;
      ruleName = 'Savarṇadīrgha Sandhi (u/ū + u/ū → ū)';
      sutra = 'अकः सवर्णे दीर्घः (6.1.101)';
    } else if (fSet.has(end1) && fSet.has(start2)) {
      joined = stem1 + 'F' + rest2;
      ruleName = 'Savarṇadīrgha Sandhi (ṛ + ṛ → ṝ)';
      sutra = 'अकः सवर्णे दीर्घः (6.1.101)';
    } else if (aSet.has(end1) && iSet.has(start2)) {
      joined = stem1 + 'e' + rest2;
      ruleName = 'Guṇa Sandhi (a/ā + i/ī → e)';
      sutra = 'आद्गुणः (6.1.87)';
    } else if (aSet.has(end1) && uSet.has(start2)) {
      joined = stem1 + 'o' + rest2;
      ruleName = 'Guṇa Sandhi (a/ā + u/ū → o)';
      sutra = 'आद्गुणः (6.1.87)';
    } else if (aSet.has(end1) && fSet.has(start2)) {
      joined = stem1 + 'ar' + rest2;
      ruleName = 'Guṇa Sandhi (a/ā + ṛ → ar)';
      sutra = 'आद्गुणः + उरण् रपरः';
    } else if (aSet.has(end1) && (start2 === 'e' || start2 === 'E')) {
      joined = stem1 + 'E' + rest2;
      ruleName = 'Vṛddhi Sandhi (a/ā + e/ai → ai)';
      sutra = 'वृद्धिरेचि (6.1.88)';
    } else if (aSet.has(end1) && (start2 === 'o' || start2 === 'O')) {
      joined = stem1 + 'O' + rest2;
      ruleName = 'Vṛddhi Sandhi (a/ā + o/au → au)';
      sutra = 'वृद्धिरेचि (6.1.88)';
    } else if (iSet.has(end1)) {
      joined = stem1 + 'y' + s2;
      ruleName = 'Yaṇ Sandhi (i/ī + dissimilar vowel → y)';
      sutra = 'इको यणचि (6.1.77)';
    } else if (uSet.has(end1)) {
      joined = stem1 + 'v' + s2;
      ruleName = 'Yaṇ Sandhi (u/ū + dissimilar vowel → v)';
      sutra = 'इको यणचि (6.1.77)';
    } else if (fSet.has(end1)) {
      joined = stem1 + 'r' + s2;
      ruleName = 'Yaṇ Sandhi (ṛ + dissimilar vowel → r)';
      sutra = 'इको यणचि (6.1.77)';
    } else if ((end1 === 'e' || end1 === 'o') && start2 === 'a') {
      joined = s1 + "'" + rest2;
      ruleName = 'Pūrvarūpa Sandhi (e/o + a → e/o + avagraha ऽ)';
      sutra = 'एङः पदान्तादति (6.1.109)';
    } else if (end1 === 'e') {
      joined = stem1 + 'ay ' + s2;
      ruleName = `Ayādi Sandhi (padānta e + vowel → ay / a; alt: ${fromSlp1(stem1 + 'a ' + s2, targetScript)})`;
      sutra = 'एचोऽयवायावः (6.1.78) + लोपः शाकल्यस्य (8.3.19)';
    } else if (end1 === 'o') {
      joined = stem1 + 'av ' + s2;
      ruleName = `Ayādi Sandhi (padānta o + vowel → av / a; alt: ${fromSlp1(stem1 + 'a ' + s2, targetScript)})`;
      sutra = 'एचोऽयवायावः (6.1.78) + लोपः शाकल्यस्य (8.3.19)';
    } else if (end1 === 'E') {
      joined = stem1 + 'Ay ' + s2;
      ruleName = `Ayādi Sandhi (padānta ai + vowel → āy / ā; alt: ${fromSlp1(stem1 + 'A ' + s2, targetScript)})`;
      sutra = 'एचोऽयवायावः (6.1.78) + लोपः शाकल्यस्य (8.3.19)';
    } else if (end1 === 'O') {
      joined = stem1 + 'Av' + s2;
      ruleName = 'Ayādi Sandhi (au + vowel → āv)';
      sutra = 'एचोऽयवायावः (6.1.78)';
    }
  }
  // ----- B. VISARGA SANDHI (ः + ...) -----
  else if (end1 === 'H') {
    const beforeH = stem1.slice(0, -1); // everything before vowel+H
    if ((s1 === 'saH' || s1 === 'ezaH') && CONSONANTS_SLP.has(start2)) {
      joined = stem1 + ' ' + s2;
      ruleName = 'Visarga Lopa of सः / एषः before consonant';
      sutra = 'एतत्तदोः सुलोपोऽकोरनञ्समासे हलि (6.1.132)';
    } else if (REPHA_VISARGA_WORDS.has(s1) && start2 === 'r') {
      const longV = { a: 'A', i: 'I', u: 'U' }[prev1] || prev1;
      joined = beforeH + longV + ' ' + s2;
      ruleName = 'Repha Lopa + Dīrgha (underlying r + r → vowel lengthened)';
      sutra = 'रो रि (8.3.14) + ढ्रलोपे पूर्वस्य दीर्घोऽणः (6.3.111)';
    } else if (REPHA_VISARGA_WORDS.has(s1) && VOICED_OR_VOWEL.has(start2)) {
      joined = stem1 + 'r' + s2;
      ruleName = 'Repha Sandhi (underlying r-final word + voiced/vowel → r)';
      sutra = 'ससजुषो रुः (8.2.66) — रेफान्तपदम्';
    } else if (start2 === 'c' || start2 === 'C' || start2 === 'S') {
      joined = stem1 + 'S' + s2;
      ruleName = 'Visarga → Śa (ः + c/ch/ś → ś)';
      sutra = 'विसर्जनीयस्य सः + स्तोः श्चुना श्चुः';
    } else if (start2 === 'w' || start2 === 'W' || start2 === 'z') {
      joined = stem1 + 'z' + s2;
      ruleName = 'Visarga → Ṣa (ः + ṭ/ṭh/ṣ → ṣ)';
      sutra = 'विसर्जनीयस्य सः + ष्टुना ष्टुः';
    } else if (start2 === 't' || start2 === 'T' || start2 === 's') {
      joined = stem1 + 's' + s2;
      ruleName = 'Visarga → Sa (ः + t/th/s → s)';
      sutra = 'विसर्जनीयस्य सः (8.3.34)';
    } else if (prev1 === 'a' && start2 === 'a') {
      joined = beforeH + "o'" + rest2;
      ruleName = 'Visarga Uttva + Pūrvarūpa (aḥ + a → oऽ)';
      sutra = 'अतो रोरप्लुतादप्लुते (6.1.113)';
    } else if (prev1 === 'a' && SOFT_CONS.has(start2)) {
      joined = beforeH + 'o ' + s2;
      ruleName = 'Visarga Uttva (aḥ + voiced consonant → o)';
      sutra = 'हशि च (6.1.114)';
    } else if (prev1 === 'a' && VOWELS_SLP.has(start2)) {
      joined = stem1 + ' ' + s2;
      ruleName = 'Visarga Lopa (aḥ + non-a vowel → a + vowel)';
      sutra = 'लोपः शाकल्यस्य (8.3.19)';
    } else if (prev1 === 'A' && VOICED_OR_VOWEL.has(start2)) {
      joined = stem1 + ' ' + s2;
      ruleName = 'Visarga Lopa (āḥ + voiced/vowel → ā)';
      sutra = 'भोभगोअघोअपूर्वस्य योऽशि (8.3.17)';
    } else if (VOICED_OR_VOWEL.has(start2)) {
      if (start2 === 'r') {
        const longV = { i: 'I', u: 'U', a: 'A' }[prev1] || prev1;
        joined = beforeH + longV + ' ' + s2;
        ruleName = 'Repha Lopa + Dīrgha (iḥ/uḥ + r → ī/ū r)';
        sutra = 'रो रि + ढ्रलोपे पूर्वस्य दीर्घोऽणः';
      } else {
        joined = stem1 + 'r' + s2;
        ruleName = 'Visarga Rattva (iḥ/uḥ/eḥ/oḥ + voiced/vowel → r)';
        sutra = 'ससजुषो रुः (8.2.66)';
      }
    } else {
      joined = s1 + ' ' + s2;
      ruleName = 'Visarga retained (before k/kh/p/ph)';
      sutra = 'कुप्वोः ≍क≍पौ च';
    }
  }
  // ----- C. VYAÑJANA SANDHI (Consonant / Anusvāra + ...) -----
  else if (end1 === 'M') {
    if (VOWELS_SLP.has(start2)) {
      joined = stem1 + 'm' + s2;
      ruleName = 'Anusvāra → m before vowel (ṃ + vowel → m-vowel)';
      sutra = 'अच्-संयोगः';
    } else {
      joined = s1 + ' ' + s2;
      ruleName = 'Anusvāra retained before consonant';
      sutra = 'मोऽनुस्वारः (8.3.23)';
    }
  } else if (CONSONANTS_SLP.has(end1)) {
    if (end1 === 'm' && CONSONANTS_SLP.has(start2)) {
      joined = stem1 + 'M ' + s2;
      ruleName = 'Anusvāra Sandhi (m + consonant → ṃ)';
      sutra = 'मोऽनुस्वारः (8.3.23)';
    } else if (end1 === 'm' && VOWELS_SLP.has(start2)) {
      joined = s1 + s2;
      ruleName = 'Halanta + Vowel merge (m + vowel → m-vowel)';
      sutra = 'अच्-संयोगः';
    } else if ((end1 === 't' || end1 === 'd') && (start2 === 'c' || start2 === 'C')) {
      joined = stem1 + 'c' + s2;
      ruleName = 'Ścutva Sandhi (t/d + c/ch → cc/cch)';
      sutra = 'स्तोः श्चुना श्चुः (8.4.40)';
    } else if ((end1 === 't' || end1 === 'd') && (start2 === 'j' || start2 === 'J')) {
      joined = stem1 + 'j' + s2;
      ruleName = 'Ścutva Sandhi (t/d + j/jh → jj/jjh)';
      sutra = 'स्तोः श्चुना श्चुः (8.4.40)';
    } else if ((end1 === 't' || end1 === 'd') && start2 === 'l') {
      joined = stem1 + 'l' + s2;
      ruleName = 'Torli Sandhi (t/d + l → ll)';
      sutra = 'तोर्लि (8.4.60)';
    } else if ((end1 === 't' || end1 === 'd') && start2 === 'S') {
      joined = stem1 + 'cC' + rest2;
      ruleName = 'Ścutva + Chatva (t/d + ś → cch)';
      sutra = 'शश्छोऽटि (8.4.63)';
    } else if ((end1 === 't' || end1 === 'd') && (start2 === 'n' || start2 === 'm')) {
      joined = stem1 + 'n' + s2;
      ruleName = 'Anunāsika Sandhi (t/d + n/m → nn/nm)';
      sutra = 'यरोऽनुनासिकेऽनुनासिको वा (8.4.45)';
    } else if (JASH_MAP[end1] && VOICED_OR_VOWEL.has(start2)) {
      joined = stem1 + JASH_MAP[end1] + s2;
      ruleName = `Jaśtva Sandhi (${fromSlp1(end1, 'iast')} + voiced/vowel → ${fromSlp1(JASH_MAP[end1], 'iast')})`;
      sutra = 'झलां जशोऽन्ते (8.2.39)';
    } else if (VOWELS_SLP.has(start2)) {
      joined = s1 + s2;
      ruleName = 'Consonant + Vowel merge';
      sutra = '';
    }
  }

  const pBefore = getWordProsody(`${s1} ${s2}`);
  const pAfter = getWordProsody(joined);

  return {
    word1: fromSlp1(s1, targetScript),
    word2: fromSlp1(s2, targetScript),
    joinedSlp: joined,
    joinedText: fromSlp1(joined, targetScript),
    joinedDeva: fromSlp1(joined, 'devanagari'),
    joinedIast: fromSlp1(joined, 'iast'),
    ruleName,
    sutra,
    beforeProsody: pBefore,
    afterProsody: pAfter
  };
}
