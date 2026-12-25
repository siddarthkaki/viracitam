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
// Classical Pāṇinian External Sandhi Joiner (Clean-Room Implementation)
//
// Derived directly from Pāṇini's Aṣṭādhyāyī (public domain) across all three
// sandhi domains: Svara (Ac), Visarga / Ru, and Vyañjana (Hal), including
// optional classical vikalpa alternates with sūtra citations.
// ---------------------------------------------------------------------------
const SHORT_VOWELS = new Set(['a', 'i', 'u', 'f', 'x']);
const VOICED_CONS = new Set(['g', 'G', 'N', 'j', 'J', 'Y', 'q', 'Q', 'R', 'd', 'D', 'n', 'b', 'B', 'm', 'y', 'r', 'l', 'v', 'h']);
const VOICELESS_CONS = new Set(['k', 'K', 'c', 'C', 'w', 'W', 't', 'T', 'p', 'P', 'S', 'z', 's']);
const VOICED_OR_VOWEL = new Set([...VOWELS_SLP, ...VOICED_CONS]);
const NASAL_CONS = new Set(['N', 'Y', 'R', 'n', 'm']);
const AM_PRATYAHARA = new Set([...VOWELS_SLP, 'h', 'y', 'v', 'r', 'l', 'Y', 'm', 'N', 'R', 'n']);
const AT_PRATYAHARA = new Set([...VOWELS_SLP, 'h', 'y', 'v', 'r']);

const DIRGHA_VOWEL = { a: 'A', A: 'A', i: 'I', I: 'I', u: 'U', U: 'U', f: 'F', F: 'F', x: 'X', X: 'X' };

// Articulation-point stop classes (velar, retroflex, dental, labial; padānta palatals map to velar via 8.2.30 चोः कुः)
const STOP_VARGA = {
  k: { car: 'k', jash: 'g', jhash: 'G', nasal: 'N', isPalatal: false },
  K: { car: 'k', jash: 'g', jhash: 'G', nasal: 'N', isPalatal: false },
  g: { car: 'k', jash: 'g', jhash: 'G', nasal: 'N', isPalatal: false },
  G: { car: 'k', jash: 'g', jhash: 'G', nasal: 'N', isPalatal: false },
  c: { car: 'k', jash: 'g', jhash: 'G', nasal: 'N', isPalatal: true },
  C: { car: 'k', jash: 'g', jhash: 'G', nasal: 'N', isPalatal: true },
  j: { car: 'k', jash: 'g', jhash: 'G', nasal: 'N', isPalatal: true },
  J: { car: 'k', jash: 'g', jhash: 'G', nasal: 'N', isPalatal: true },
  w: { car: 'w', jash: 'q', jhash: 'Q', nasal: 'R', isPalatal: false },
  W: { car: 'w', jash: 'q', jhash: 'Q', nasal: 'R', isPalatal: false },
  q: { car: 'w', jash: 'q', jhash: 'Q', nasal: 'R', isPalatal: false },
  Q: { car: 'w', jash: 'q', jhash: 'Q', nasal: 'R', isPalatal: false },
  t: { car: 't', jash: 'd', jhash: 'D', nasal: 'n', isPalatal: false },
  T: { car: 't', jash: 'd', jhash: 'D', nasal: 'n', isPalatal: false },
  d: { car: 't', jash: 'd', jhash: 'D', nasal: 'n', isPalatal: false },
  D: { car: 't', jash: 'd', jhash: 'D', nasal: 'n', isPalatal: false },
  p: { car: 'p', jash: 'b', jhash: 'B', nasal: 'm', isPalatal: false },
  P: { car: 'p', jash: 'b', jhash: 'B', nasal: 'm', isPalatal: false },
  b: { car: 'p', jash: 'b', jhash: 'B', nasal: 'm', isPalatal: false },
  B: { car: 'p', jash: 'b', jhash: 'B', nasal: 'm', isPalatal: false }
};

// Indeclinables & vocatives whose visarga reflects an underlying repha (-r)
const REPHA_VISARGA_WORDS = new Set(['punaH', 'prAtaH', 'antaH', 'svaH', 'pitaH', 'mAtaH', 'BrAtaH']);
// Pragṛhya nipātas & pronouns that resist vowel sandhi (1.1.12, 1.1.14, 1.1.15)
const PRAGRHYA_WORDS = new Set(['aho', 'amI', 'amU', 'a', 'i', 'I', 'u', 'U', 'e', 'o']);
// Vocative particles ending in -oḥ (8.3.17 भोभगोअघोअपूर्वस्य योऽशि)
const BHO_VISARGA_WORDS = new Set(['BoH', 'BagoH', 'aGoH', 'Bos', 'Bagos', 'aGos']);
// i/u-penultimate upasarga/avyaya words taking ṣatva before k/kh/p/ph (8.3.41 इदुदुपधस्य चाप्रत्ययस्य)
const IDUD_SHATVA_WORDS = new Set(['niH', 'duH', 'bahiH', 'AviH', 'prAduH', 'catuH', 'nis', 'dus', 'bahis', 'Avis', 'prAdus', 'catus']);

/**
 * Evaluate classical visarga / final-s sandhi (shared by padānta `ः` and `स्`).
 */
function applyVisargaSandhi(s1, s2, stem1, prev1, start2, rest2) {
  const beforeH = stem1.slice(0, -1);
  const visargaDisplay = stem1 + 'H';
  const altList = [];

  // 1. सः / एषः before any consonant drops visarga (6.1.132)
  if ((s1 === 'saH' || s1 === 'ezaH' || s1 === 'sas' || s1 === 'ezas') && CONSONANTS_SLP.has(start2)) {
    return {
      joined: stem1 + ' ' + s2,
      ruleName: 'Visarga Lopa of सः / एषः before consonant',
      sutra: 'एतत्तदोः सुलोपोऽकोरनञ्समासे हलि (6.1.132)',
      altList
    };
  }

  // 2. भोः / भगोः / अघोः before vowel or voiced consonant (8.3.17 + 8.3.22)
  if (BHO_VISARGA_WORDS.has(s1) && VOICED_OR_VOWEL.has(start2)) {
    if (VOWELS_SLP.has(start2)) {
      altList.push({ slp: stem1 + 'y' + s2, label: 'without Śākalya y-lopa (8.3.17)' });
    }
    return {
      joined: stem1 + ' ' + s2,
      ruleName: 'Visarga Lopa of भोः / भगोः / अघोः before voiced sound',
      sutra: 'भोभगोअघोअपूर्वस्य योऽशि (8.3.17) + हलि सर्वेषाम् (8.3.22)',
      altList
    };
  }

  // 3. Underlying -r visarga words (पुनः, प्रातः, अन्तः, स्वः, पितः, मातः, भ्रातः)
  if (REPHA_VISARGA_WORDS.has(visargaDisplay) && VOICED_OR_VOWEL.has(start2)) {
    if (start2 === 'r') {
      const longV = DIRGHA_VOWEL[prev1] || prev1;
      return {
        joined: beforeH + longV + ' ' + s2,
        ruleName: 'Repha Lopa + Dīrgha (underlying r + r → vowel lengthened)',
        sutra: 'रो रि (8.3.14) + ढ्रलोपे पूर्वस्य दीर्घोऽणः (6.3.111)',
        altList
      };
    }
    return {
      joined: stem1 + 'r' + s2,
      ruleName: 'Repha Sandhi (underlying r-final word + voiced/vowel → r)',
      sutra: 'ससजुषो रुः (8.2.66) — रेफान्तपदम्',
      altList
    };
  }

  // 4. निः / दुः / बहिः / आविः / प्रादुः / चतुः + क/ख/प/फ (8.3.41)
  if (IDUD_SHATVA_WORDS.has(s1) && (start2 === 'k' || start2 === 'K' || start2 === 'p' || start2 === 'P')) {
    altList.push({ slp: visargaDisplay + ' ' + s2, label: 'retained visarga (8.3.37)' });
    return {
      joined: stem1 + 'z' + s2,
      ruleName: 'Visarga → Ṣa after i/u-prefix before k/kh/p/ph',
      sutra: 'इदुदुपधस्य चाप्रत्ययस्य (8.3.41)',
      altList
    };
  }

  // 5. Visarga before voiceless palatal / retroflex / dental stops
  if (start2 === 'c' || start2 === 'C') {
    return {
      joined: stem1 + 'S' + s2,
      ruleName: 'Visarga → Śa (ः + c/ch → ś)',
      sutra: 'विसर्जनीयस्य सः (8.3.34) + स्तोः श्चुना श्चुः (8.4.40)',
      altList
    };
  }
  if (start2 === 'w' || start2 === 'W') {
    return {
      joined: stem1 + 'z' + s2,
      ruleName: 'Visarga → Ṣa (ः + ṭ/ṭh → ṣ)',
      sutra: 'विसर्जनीयस्य सः (8.3.34) + ष्टुना ष्टुः (8.4.41)',
      altList
    };
  }
  if (start2 === 't' || start2 === 'T') {
    return {
      joined: stem1 + 's' + s2,
      ruleName: 'Visarga → Sa (ः + t/th → s)',
      sutra: 'विसर्जनीयस्य सः (8.3.34)',
      altList
    };
  }

  // 6. Visarga before sibilants ś/ṣ/s (8.3.36 वा शरि — optional assimilation vs retention)
  if (start2 === 'S' || start2 === 'z' || start2 === 's') {
    const labelMap = { S: 'Śa (श)', z: 'Ṣa (ष)', s: 'Sa (स)' };
    altList.push({ slp: visargaDisplay + ' ' + s2, label: 'vā śari — visarga retained (8.3.36)' });
    return {
      joined: stem1 + start2 + s2,
      ruleName: `Visarga → ${labelMap[start2]} before sibilant (optional)`,
      sutra: 'वा शरि (8.3.36) + विसर्जनीयस्य सः (8.3.34)',
      altList
    };
  }

  // 7. Visarga after short a (अः)
  if (prev1 === 'a' && start2 === 'a') {
    return {
      joined: beforeH + "o'" + rest2,
      ruleName: 'Visarga Uttva + Pūrvarūpa (aḥ + a → oऽ)',
      sutra: 'अतो रोरप्लुतादप्लुते (6.1.113) + एङः पदान्तादति (6.1.109)',
      altList
    };
  }
  if (prev1 === 'a' && VOICED_CONS.has(start2)) {
    return {
      joined: beforeH + 'o ' + s2,
      ruleName: 'Visarga Uttva (aḥ + voiced consonant → o)',
      sutra: 'हशि च (6.1.114)',
      altList
    };
  }
  if (prev1 === 'a' && VOWELS_SLP.has(start2)) {
    return {
      joined: stem1 + ' ' + s2,
      ruleName: 'Visarga Lopa (aḥ + non-a vowel → a + vowel)',
      sutra: 'लोपः शाकल्यस्य (8.3.19)',
      altList
    };
  }

  // 8. Visarga after long ā (आः)
  if (prev1 === 'A' && VOICED_OR_VOWEL.has(start2)) {
    return {
      joined: stem1 + ' ' + s2,
      ruleName: 'Visarga Lopa (āḥ + voiced/vowel → ā)',
      sutra: 'भोभगोअघोअपूर्वस्य योऽशि (8.3.17) + हलि सर्वेषाम् (8.3.22)',
      altList
    };
  }

  // 9. Visarga after any other vowel (i/ī/u/ū/ṛ/e/ai/o/au) before voiced/vowel → r (or r-lopa + lengthening before r)
  if (VOICED_OR_VOWEL.has(start2)) {
    if (start2 === 'r') {
      const longV = DIRGHA_VOWEL[prev1] || prev1;
      return {
        joined: beforeH + longV + ' ' + s2,
        ruleName: 'Repha Lopa + Dīrgha (iḥ/uḥ + r → ī/ū r)',
        sutra: 'रो रि (8.3.14) + ढ्रलोपे पूर्वस्य दीर्घोऽणः (6.3.111)',
        altList
      };
    }
    return {
      joined: stem1 + 'r' + s2,
      ruleName: 'Visarga Rattva (iḥ/uḥ/eḥ/oḥ + voiced/vowel → r)',
      sutra: 'ससजुषो रुः (8.2.66)',
      altList
    };
  }

  // 10. Visarga before k/kh/p/ph → retained (8.3.37)
  return {
    joined: visargaDisplay + ' ' + s2,
    ruleName: 'Visarga retained (before k/kh/p/ph)',
    sutra: 'कुप्वोः ≍क≍पौ च (8.3.37)',
    altList
  };
}

export function joinSandhi(word1Raw, word2Raw, targetScript = 'devanagari') {
  const s1 = toSlp1(word1Raw.trim(), 'auto').replace(/\s+/g, '');
  const s2 = toSlp1(word2Raw.trim(), 'auto').replace(/\s+/g, '');
  if (!s1 || !s2) return null;

  const end1 = s1[s1.length - 1];
  const prev1 = s1.length >= 2 ? s1[s1.length - 2] : '';
  const start2 = s2[0];
  const next2 = s2.length >= 2 ? s2[1] : '';
  const stem1 = s1.slice(0, -1);
  const rest2 = s2.slice(1);

  let joined = `${s1} ${s2}`;
  let ruleName = 'No change (Prakṛtibhāva / no sandhi triggered)';
  let sutra = '';
  let altList = [];

  // ----- A. SVARA SANDHI (Vowel + Vowel) & TUGĀGAMA BEFORE छ -----
  if (VOWELS_SLP.has(end1) && VOWELS_SLP.has(start2)) {
    const aSet = new Set(['a', 'A']);
    const iSet = new Set(['i', 'I']);
    const uSet = new Set(['u', 'U']);
    const fSet = new Set(['f', 'F']);
    const xSet = new Set(['x', 'X']);

    if (PRAGRHYA_WORDS.has(s1)) {
      joined = `${s1} ${s2}`;
      ruleName = 'Prakṛtibhāva (Pragṛhya / Nipāta — no vowel sandhi)';
      sutra = 'प्लुतप्रगृह्या अचि नित्यम् (6.1.125)';
    } else if (aSet.has(end1) && aSet.has(start2)) {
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
    } else if ((fSet.has(end1) && (fSet.has(start2) || xSet.has(start2))) || (xSet.has(end1) && (xSet.has(start2) || fSet.has(start2)))) {
      joined = stem1 + 'F' + rest2;
      ruleName = 'Savarṇadīrgha Sandhi (ṛ/ḷ + ṛ/ḷ → ṝ)';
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
      sutra = 'आद्गुणः (6.1.87) + उरण् रपरः (1.1.51)';
    } else if (aSet.has(end1) && xSet.has(start2)) {
      joined = stem1 + 'al' + rest2;
      ruleName = 'Guṇa Sandhi (a/ā + ḷ → al)';
      sutra = 'आद्गुणः (6.1.87) + उरण् रपरः (1.1.51)';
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
    } else if (xSet.has(end1)) {
      joined = stem1 + 'l' + s2;
      ruleName = 'Yaṇ Sandhi (ḷ + dissimilar vowel → l)';
      sutra = 'इको यणचि (6.1.77)';
    } else if ((end1 === 'e' || end1 === 'o') && start2 === 'a') {
      joined = s1 + "'" + rest2;
      ruleName = 'Pūrvarūpa Sandhi (e/o + a → e/o + avagraha ऽ)';
      sutra = 'एङः पदान्तादति (6.1.109)';
    } else if (end1 === 'e') {
      joined = stem1 + 'a ' + s2;
      altList.push({ slp: stem1 + 'ay' + s2, label: 'without Śākalya y-lopa (6.1.78)' });
      ruleName = 'Padānta Ayādi + Śākalya Lopa (e + vowel → a + vowel)';
      sutra = 'एचोऽयवायावः (6.1.78) + लोपः शाकल्यस्य (8.3.19)';
    } else if (end1 === 'o') {
      joined = stem1 + 'a ' + s2;
      altList.push({ slp: stem1 + 'av' + s2, label: 'without Śākalya v-lopa (6.1.78)' });
      ruleName = 'Padānta Ayādi + Śākalya Lopa (o + vowel → a + vowel)';
      sutra = 'एचोऽयवायावः (6.1.78) + लोपः शाकल्यस्य (8.3.19)';
    } else if (end1 === 'E') {
      joined = stem1 + 'A ' + s2;
      altList.push({ slp: stem1 + 'Ay' + s2, label: 'without Śākalya y-lopa (6.1.78)' });
      ruleName = 'Padānta Ayādi + Śākalya Lopa (ai + vowel → ā + vowel)';
      sutra = 'एचोऽयवायावः (6.1.78) + लोपः शाकल्यस्य (8.3.19)';
    } else if (end1 === 'O') {
      joined = stem1 + 'Av' + s2;
      altList.push({ slp: stem1 + 'A ' + s2, label: 'with Śākalya v-lopa (8.3.19)' });
      ruleName = 'Ayādi Sandhi (au + vowel → āv)';
      sutra = 'एचोऽयवायावः (6.1.78)';
    }
  } else if (VOWELS_SLP.has(end1) && start2 === 'C') {
    if (SHORT_VOWELS.has(end1) || s1 === 'A' || s1 === 'mA') {
      joined = s1 + 'c' + s2;
      ruleName = 'Tugāgama (short vowel / आ / मा + छ → च्छ)';
      sutra = SHORT_VOWELS.has(end1) ? 'छे च (6.1.73)' : 'आङ्माङोश्च (6.1.74)';
    } else {
      joined = s1 + 'c' + s2;
      altList.push({ slp: `${s1} ${s2}`, label: 'optional without tuk (6.1.76)' });
      ruleName = 'Tugāgama (long vowel + छ → च्छ, optional)';
      sutra = 'पदान्ताद्वा (6.1.76)';
    }
  }
  // ----- B. VISARGA & UNDERLYING -s / -r SANDHI -----
  else if (end1 === 'H' || end1 === 's') {
    const vRes = applyVisargaSandhi(s1, s2, stem1, prev1, start2, rest2);
    joined = vRes.joined;
    ruleName = vRes.ruleName;
    sutra = vRes.sutra;
    altList = vRes.altList;
  } else if (end1 === 'r') {
    if (start2 === 'r') {
      const longV = DIRGHA_VOWEL[prev1] || prev1;
      joined = stem1.slice(0, -1) + longV + ' ' + s2;
      ruleName = 'Repha Lopa + Dīrgha (r + r → vowel lengthened)';
      sutra = 'रो रि (8.3.14) + ढ्रलोपे पूर्वस्य दीर्घोऽणः (6.3.111)';
    } else if (VOICELESS_CONS.has(start2)) {
      const vRes = applyVisargaSandhi(stem1 + 'H', s2, stem1, prev1, start2, rest2);
      joined = vRes.joined;
      ruleName = `Repha → Visarga + ${vRes.ruleName}`;
      sutra = `खरवसानयोर्विसर्जनीयः (8.3.15) + ${vRes.sutra}`;
      altList = vRes.altList;
    } else {
      joined = s1 + s2;
      ruleName = 'Repha Join (r + voiced/vowel → direct join)';
      sutra = 'अच्/हश्-संयोगः';
    }
  }
  // ----- C. VYAÑJANA SANDHI (Anusvāra, Nasals & Stops) -----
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
    // C1. Padānta म् (m)
    if (end1 === 'm' && CONSONANTS_SLP.has(start2)) {
      joined = stem1 + 'M ' + s2;
      ruleName = 'Anusvāra Sandhi (m + consonant → ṃ)';
      sutra = 'मोऽनुस्वारः (8.3.23)';
    } else if (end1 === 'm' && VOWELS_SLP.has(start2)) {
      joined = s1 + s2;
      ruleName = 'Halanta + Vowel merge (m + vowel → m-vowel)';
      sutra = 'अच्-संयोगः';
    }
    // C2. ङमुडागम (8.3.32): short vowel + ङ्/ण्/न् + vowel → doubled nasal
    else if ((end1 === 'N' || end1 === 'R' || end1 === 'n') && VOWELS_SLP.has(start2)) {
      if (SHORT_VOWELS.has(prev1)) {
        joined = s1 + end1 + s2;
        ruleName = 'Ṅamuḍāgama (short vowel + ṅ/ṇ/n + vowel → doubled nasal)';
        sutra = 'ङमो ह्रस्वादचि ङमुण्नित्यम् (8.3.32)';
      } else {
        joined = s1 + s2;
        ruleName = 'Halanta + Vowel merge';
        sutra = 'अच्-संयोगः';
      }
    }
    // C3. Padānta न् (n) + consonants
    else if (end1 === 'n') {
      const amFollows = !next2 || AM_PRATYAHARA.has(next2);
      if (s1 !== 'praSAn' && amFollows && (start2 === 'c' || start2 === 'C')) {
        joined = stem1 + 'MS' + s2;
        altList.push({ slp: stem1 + '~S' + s2, label: 'with anunāsika (ँ) (8.3.2)' });
        ruleName = 'Nakāra → Ru + Ścutva (n + c/ch → ṃś-c/ch)';
        sutra = 'नश्छव्यप्रशान् (8.3.7) + स्तोः श्चुना श्चुः (8.4.40)';
      } else if (s1 !== 'praSAn' && amFollows && (start2 === 'w' || start2 === 'W')) {
        joined = stem1 + 'Mz' + s2;
        altList.push({ slp: stem1 + '~z' + s2, label: 'with anunāsika (ँ) (8.3.2)' });
        ruleName = 'Nakāra → Ru + Ṣṭutva (n + ṭ/ṭh → ṃṣ-ṭ/ṭh)';
        sutra = 'नश्छव्यप्रशान् (8.3.7) + ष्टुना ष्टुः (8.4.41)';
      } else if (s1 !== 'praSAn' && amFollows && (start2 === 't' || start2 === 'T')) {
        joined = stem1 + 'Ms' + s2;
        altList.push({ slp: stem1 + '~s' + s2, label: 'with anunāsika (ँ) (8.3.2)' });
        ruleName = 'Nakāra → Ru + Sa (n + t/th → ṃs-t/th)';
        sutra = 'नश्छव्यप्रशान् (8.3.7) + विसर्जनीयस्य सः (8.3.34)';
      } else if (start2 === 'j' || start2 === 'J') {
        joined = stem1 + 'Y' + s2;
        ruleName = 'Ścutva Sandhi (n + j/jh → ñj/ñjh)';
        sutra = 'स्तोः श्चुना श्चुः (8.4.40)';
      } else if (start2 === 'q' || start2 === 'Q') {
        joined = stem1 + 'R' + s2;
        ruleName = 'Ṣṭutva Sandhi (n + ḍ/ḍh → ṇḍ/ṇḍh)';
        sutra = 'ष्टुना ष्टुः (8.4.41)';
      } else if (start2 === 'S') {
        joined = stem1 + 'Y' + s2;
        if (!next2 || AT_PRATYAHARA.has(next2)) {
          altList.push({ slp: stem1 + 'YC' + rest2, label: 'with tuk + chatva (8.3.31 + 8.4.63)' });
        }
        ruleName = 'Ścutva Sandhi (n + ś → ñś / ñch)';
        sutra = 'स्तोः श्चुना श्चुः (8.4.40) + शि तुक् (8.3.31)';
      } else if (start2 === 'l') {
        joined = stem1 + '~l' + s2;
        altList.push({ slp: stem1 + 'Ml' + s2, label: 'anusvāra orthography (ंल्ल)' });
        ruleName = 'Torli Sandhi (n + l → anunāsika ँल्ल)';
        sutra = 'तोर्लि (8.4.60)';
      }
    }
    // C4. Dental Stops (त् / थ् / द् / ध्) — Ścutva, Ṣṭutva, Torli, Chatva, Pūrvasavarṇa, Anunāsika, Cartva, Jaśtva
    else if (end1 === 't' || end1 === 'T' || end1 === 'd' || end1 === 'D') {
      if (start2 === 'c' || start2 === 'C') {
        joined = stem1 + 'c' + s2;
        ruleName = 'Ścutva Sandhi (t/d + c/ch → cc/cch)';
        sutra = 'स्तोः श्चुना श्चुः (8.4.40)';
      } else if (start2 === 'j' || start2 === 'J') {
        joined = stem1 + 'j' + s2;
        ruleName = 'Ścutva Sandhi (t/d + j/jh → jj/jjh)';
        sutra = 'स्तोः श्चुना श्चुः (8.4.40)';
      } else if (start2 === 'w' || start2 === 'W') {
        joined = stem1 + 'w' + s2;
        ruleName = 'Ṣṭutva Sandhi (t/d + ṭ/ṭh → ṭṭ/ṭṭh)';
        sutra = 'ष्टुना ष्टुः (8.4.41)';
      } else if (start2 === 'q' || start2 === 'Q') {
        joined = stem1 + 'q' + s2;
        ruleName = 'Ṣṭutva Sandhi (t/d + ḍ/ḍh → ḍḍ/ḍḍh)';
        sutra = 'ष्टुना ष्टुः (8.4.41)';
      } else if (start2 === 'l') {
        joined = stem1 + 'l' + s2;
        ruleName = 'Torli Sandhi (t/d + l → ll)';
        sutra = 'तोर्लि (8.4.60)';
      } else if (start2 === 'S') {
        if (!next2 || AT_PRATYAHARA.has(next2)) {
          joined = stem1 + 'cC' + rest2;
          altList.push({ slp: stem1 + 'c' + s2, label: 'without chatva (8.4.40)' });
          ruleName = 'Ścutva + Chatva (t/d + ś → cch)';
          sutra = 'स्तोः श्चुना श्चुः (8.4.40) + शश्छोऽटि (8.4.63)';
        } else {
          joined = stem1 + 'c' + s2;
          ruleName = 'Ścutva Sandhi (t/d + ś → cś)';
          sutra = 'स्तोः श्चुना श्चुः (8.4.40)';
        }
      } else if (start2 === 'h') {
        joined = stem1 + 'dD' + rest2;
        altList.push({ slp: stem1 + 'd' + s2, label: 'without pūrvasavarṇa (8.2.39)' });
        ruleName = 'Pūrvasavarṇa Sandhi (t/d + h → ddh)';
        sutra = 'झलां जशोऽन्ते (8.2.39) + झयो होऽन्यतरस्याम् (8.4.62)';
      } else if (NASAL_CONS.has(start2)) {
        joined = stem1 + 'n' + s2;
        altList.push({ slp: stem1 + 'd' + s2, label: 'without anunāsika (8.2.39)' });
        ruleName = 'Anunāsika Sandhi (t/d + nasal → n + nasal)';
        sutra = 'यरोऽनुनासिकेऽनुनासिको वा (8.4.45)';
      } else if (VOICELESS_CONS.has(start2)) {
        joined = stem1 + 't' + s2;
        ruleName = 'Cartva Sandhi (t/d + voiceless consonant → t)';
        sutra = 'खरि च (8.4.55)';
      } else if (VOICED_OR_VOWEL.has(start2)) {
        joined = stem1 + 'd' + s2;
        ruleName = 'Jaśtva Sandhi (t/d + voiced/vowel → d)';
        sutra = 'झलां जशोऽन्ते (8.2.39)';
      }
    }
    // C5. Velar, Palatal (→ velar via 8.2.30), Retroflex, Labial Stops
    else if (STOP_VARGA[end1]) {
      const v = STOP_VARGA[end1];
      const kutvaNote = v.isPalatal ? 'चोः कुः (8.2.30) + ' : '';
      if (start2 === 'h') {
        joined = stem1 + v.jash + v.jhash + rest2;
        altList.push({ slp: stem1 + v.jash + s2, label: 'without pūrvasavarṇa (8.2.39)' });
        ruleName = `Pūrvasavarṇa Sandhi (${fromSlp1(end1, 'iast')} + h → ${fromSlp1(v.jash + v.jhash, 'iast')})`;
        sutra = `${kutvaNote}झलां जशोऽन्ते (8.2.39) + झयो होऽन्यतरस्याम् (8.4.62)`;
      } else if (NASAL_CONS.has(start2)) {
        joined = stem1 + v.nasal + s2;
        altList.push({ slp: stem1 + v.jash + s2, label: 'without anunāsika (8.2.39)' });
        ruleName = `Anunāsika Sandhi (${fromSlp1(end1, 'iast')} + nasal → ${fromSlp1(v.nasal, 'iast')})`;
        sutra = `${kutvaNote}यरोऽनुनासिकेऽनुनासिको वा (8.4.45)`;
      } else if (VOICELESS_CONS.has(start2)) {
        joined = stem1 + v.car + s2;
        ruleName = `Cartva Sandhi (${fromSlp1(end1, 'iast')} + voiceless → ${fromSlp1(v.car, 'iast')})`;
        sutra = `${kutvaNote}खरि च (8.4.55)`;
      } else if (VOICED_OR_VOWEL.has(start2)) {
        joined = stem1 + v.jash + s2;
        ruleName = `Jaśtva Sandhi (${fromSlp1(end1, 'iast')} + voiced/vowel → ${fromSlp1(v.jash, 'iast')})`;
        sutra = `${kutvaNote}झलां जशोऽन्ते (8.2.39)`;
      }
    }
    // C6. Any other consonant + Vowel
    else if (VOWELS_SLP.has(start2)) {
      joined = s1 + s2;
      ruleName = 'Consonant + Vowel merge';
      sutra = '';
    }
  }

  const pBefore = getWordProsody(`${s1} ${s2}`);
  const pAfter = getWordProsody(joined);
  const alternates = altList.map(a => ({
    slp: a.slp,
    text: fromSlp1(a.slp, targetScript),
    deva: fromSlp1(a.slp, 'devanagari'),
    iast: fromSlp1(a.slp, 'iast'),
    label: a.label,
    prosody: getWordProsody(a.slp)
  }));

  return {
    word1: fromSlp1(s1, targetScript),
    word2: fromSlp1(s2, targetScript),
    joinedSlp: joined,
    joinedText: fromSlp1(joined, targetScript),
    joinedDeva: fromSlp1(joined, 'devanagari'),
    joinedIast: fromSlp1(joined, 'iast'),
    ruleName,
    sutra,
    alternates,
    beforeProsody: pBefore,
    afterProsody: pAfter
  };
}
