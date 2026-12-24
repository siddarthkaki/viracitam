/**
 * Viracitam — Sanskrit Vibhakti (Śabdarūpa) Declension & Sandhi Engine
 *
 * Implements classical Pāṇinian nominal declension paradigms (with ṇatva)
 * and Svara / Visarga / Vyañjana Sandhi joining with prosodic comparison.
 */

import { toSlp1, fromSlp1, VOWELS_SLP, CONSONANTS_SLP } from './translit.js';
import { getWordProsody } from './prosody.js';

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

// ---------------------------------------------------------------------------
// Pāṇinian Ṇatva Helper (r / z / f / F -> n becomes R when no intervening c/w/t/l/S/s)
// ---------------------------------------------------------------------------
const NATVA_BLOCKERS = new Set(['c', 'C', 'j', 'J', 'Y', 'w', 'W', 'q', 'Q', 't', 'T', 'd', 'D', 'l', 'S', 's']);

function shouldApplyNatva(stemSlp) {
  let triggered = false;
  for (let i = 0; i < stemSlp.length; i++) {
    const ch = stemSlp[i];
    if (ch === 'r' || ch === 'z' || ch === 'f' || ch === 'F') {
      triggered = true;
    } else if (NATVA_BLOCKERS.has(ch)) {
      triggered = false;
    }
  }
  return triggered;
}

// ---------------------------------------------------------------------------
// Pronoun Irregular Tables
// ---------------------------------------------------------------------------
const PRONOUN_TABLES = {
  asmad: {
    label: 'अस्मद् (I / We — 1st Person Pronoun)',
    rows: [
      ['aham', 'AvAm', 'vayam'],
      ['mAm', 'AvAm', 'asmAn'],
      ['mayA', 'AvAByAm', 'asmABiH'],
      ['mahyam', 'AvAByAm', 'asmaByam'],
      ['mat', 'AvAByAm', 'asmat'],
      ['mama', 'AvayoH', 'asmAkam'],
      ['mayi', 'AvayoH', 'asmAsu'],
      ['—', '—', '—']
    ]
  },
  yuzmad: {
    label: 'युष्मद् (You — 2nd Person Pronoun)',
    rows: [
      ['tvam', 'yuvAm', 'yUyam'],
      ['tvAm', 'yuvAm', 'yuzmAn'],
      ['tvayA', 'yuvAByAm', 'yuzmABiH'],
      ['tuByam', 'yuvAByAm', 'yuzmaByam'],
      ['tvat', 'yuvAByAm', 'yuzmat'],
      ['tava', 'yuvayoH', 'yuzmAkam'],
      ['tvayi', 'yuvayoH', 'yuzmAsu'],
      ['—', '—', '—']
    ]
  },
  tad_m: {
    label: 'तद् (He / That — पुंलिङ्ग)',
    rows: [
      ['saH', 'tO', 'te'],
      ['tam', 'tO', 'tAn'],
      ['tena', 'tAByAm', 'tEH'],
      ['tasmE', 'tAByAm', 'teByaH'],
      ['tasmAt', 'tAByAm', 'teByaH'],
      ['tasya', 'tayoH', 'tezAm'],
      ['tasmin', 'tayoH', 'tezu'],
      ['—', '—', '—']
    ]
  },
  tad_f: {
    label: 'तद् (She / That — स्त्रीलिङ्ग)',
    rows: [
      ['sA', 'te', 'tAH'],
      ['tAm', 'te', 'tAH'],
      ['tayA', 'tAByAm', 'tABiH'],
      ['tasyE', 'tAByAm', 'tAByaH'],
      ['tasyAH', 'tAByAm', 'tAByaH'],
      ['tasyAH', 'tayoH', 'tAsAm'],
      ['tasyAm', 'tayoH', 'tAsu'],
      ['—', '—', '—']
    ]
  },
  tad_n: {
    label: 'तद् (It / That — नपुंसकलिङ्ग)',
    rows: [
      ['tat', 'te', 'tAni'],
      ['tat', 'te', 'tAni'],
      ['tena', 'tAByAm', 'tEH'],
      ['tasmE', 'tAByAm', 'teByaH'],
      ['tasmAt', 'tAByAm', 'teByaH'],
      ['tasya', 'tayoH', 'tezAm'],
      ['tasmin', 'tayoH', 'tezu'],
      ['—', '—', '—']
    ]
  }
};

const KINSHIP_F_STEMS = new Set(['pitf', 'mAtf', 'BrAtf', 'duhitf', 'jAmAtf', 'devf', 'nanAndf']);
const KNOWN_NEUTER_A = new Set(['kamala', 'padma', 'puzpa', 'jala', 'vana', 'Pala', 'gfha', 'geha', 'netra', 'nayana', 'locana', 'muKa', 'vadana', 'SarIra', 'Dana', 'suvarRa', 'ratna', 'mitra', 'satya', 'suKa', 'duHKa', 'jYAna', 'kAvya', 'stotra', 'amfta', 'citta', 'hfdaya', 'gIta', 'Buvana', 'viSva', 'Baya', 'maNgala', 'puRya', 'pApa', 'anna', 'vastra', 'BUzaRa', 'yudDa', 'raRa', 'dAna', 'vrata', 'SaraRa', 'pada', 'vacana', 'smita', 'saroja', 'paNkaja', 'aravinda', 'nalina', 'rAjIva', 'utpala', 'kusuma']);
const KNOWN_FEM_I = new Set(['mati', 'budDi', 'Bakti', 'Sakti', 'mukti', 'SAnti', 'kIrti', 'prIti', 'rati', 'gati', 'nIti', 'Sruti', 'smfti', 'stuti', 'nuti', 'dyuti', 'kAnti', 'rAtri', 'BUmi', 'kfti', 'dfzwi', 'sfzwi', 'vfzwi', 'sidDi', 'fdi', 'BIti', 'vftti', 'ukti', 'kfpA', 'dayA']);
const KNOWN_FEM_U = new Set(['Denu', 'tanu', 'raJju', 'rajju', 'caYcu']);

/**
 * Clean user input word into a canonical SLP1 stem + auto-detected gender.
 */
function normalizeStemInput(rawWord, requestedGender = 'auto') {
  let slp = toSlp1(rawWord.trim(), 'auto').replace(/[^A-Za-z'~]/g, '');
  if (!slp) return { stem: '', gender: 'm' };

  let inferredGender = requestedGender;

  // Strip common nominative endings if user entered a declined nominative like रामः / कमलम् / राजा / नदी
  if (slp === 'aham' || slp === 'asmad') return { stem: 'asmad', gender: 'm' };
  if (slp === 'tvam' || slp === 'yuzmad') return { stem: 'yuzmad', gender: 'm' };
  if (slp === 'saH' || slp === 'tad' || slp === 'tat') {
    const g = requestedGender === 'auto' ? (slp === 'tat' ? 'n' : 'm') : requestedGender;
    return { stem: 'tad', gender: g };
  }
  if (slp === 'sA') return { stem: 'tad', gender: 'f' };

  if (slp.endsWith('H')) {
    const bare = slp.slice(0, -1);
    if (inferredGender === 'auto') {
      if (KNOWN_FEM_I.has(bare)) inferredGender = 'f';
      else if (KNOWN_FEM_U.has(bare)) inferredGender = 'f';
      else if (bare === 'lakzmI' || bare === 'SrI' || bare === 'DI' || bare === 'hrI') inferredGender = 'f';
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
    else if (slp.endsWith('as') && ['manas', 'tejas', 'yaSas', 'cetas', 'payas', 'saras', 'tamas', 'naBas', 'uras', 'vakzas', 'Siras', 'vacas', 'ojas'].includes(slp)) inferredGender = 'n';
    else if (slp === 'mAtf' || slp === 'duhitf' || slp === 'svasf') inferredGender = 'f';
    else if (slp === 'vAri' || slp === 'maDu' || slp === 'akzi' || slp === 'aSru') inferredGender = 'n';
    else inferredGender = 'm';
  }

  return { stem: slp, gender: inferredGender };
}

/**
 * Decline a Sanskrit stem across all 8 Vibhaktis × 3 Vacanas (Sg, Du, Pl).
 */
export function generateVibhaktiTable(rawWord, requestedGender = 'auto', targetScript = 'devanagari') {
  const { stem, gender } = normalizeStemInput(rawWord, requestedGender);
  if (!stem) return null;

  const formatRows = (label, rawRows) => ({
    stemSlp: stem,
    stemDisplay: fromSlp1(stem, targetScript),
    gender,
    paradigm: label,
    rows: rawRows.map((cells, rIdx) => ({
      vibhakti: VIBHAKTI_ROWS[rIdx],
      cells: cells.map(slp => {
        if (slp === '—') return { slp: '', text: '—', pattern: '', closedPattern: '', syllables: 0, matras: 0 };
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
          matras: pros.matras
        };
      })
    }))
  });

  // Pronouns
  if (stem === 'asmad') return formatRows(PRONOUN_TABLES.asmad.label, PRONOUN_TABLES.asmad.rows);
  if (stem === 'yuzmad') return formatRows(PRONOUN_TABLES.yuzmad.label, PRONOUN_TABLES.yuzmad.rows);
  if (stem === 'tad') {
    const t = PRONOUN_TABLES[`tad_${gender}`] || PRONOUN_TABLES.tad_m;
    return formatRows(t.label, t.rows);
  }

  const natva = shouldApplyNatva(stem);
  const N = natva ? 'R' : 'n';
  const b = stem.slice(0, -1); // stem without final vowel/consonant

  // 1. a-ending Masculine (राम / देव) — also handle ā-stem toggled to masculine
  if ((stem.endsWith('a') || stem.endsWith('A')) && gender === 'm') {
    return formatRows('अकारान्त पुंलिङ्ग (a-stem masculine)', [
      [b + 'aH',     b + 'O',       b + 'AH'],
      [b + 'am',     b + 'O',       b + 'An'],
      [b + 'e' + N + 'a', b + 'AByAm', b + 'EH'],
      [b + 'Aya',    b + 'AByAm',   b + 'eByaH'],
      [b + 'At',     b + 'AByAm',   b + 'eByaH'],
      [b + 'asya',   b + 'ayoH',    b + 'A' + N + 'Am'],
      [b + 'e',      b + 'ayoH',    b + 'ezu'],
      [b + 'a',      b + 'O',       b + 'AH']
    ]);
  }

  // 2. a-ending Neuter (फल / कमल)
  if ((stem.endsWith('a') || stem.endsWith('A')) && gender === 'n') {
    return formatRows('अकारान्त नपुंसकलिङ्ग (a-stem neuter)', [
      [b + 'am',     b + 'e',       b + 'A' + N + 'i'],
      [b + 'am',     b + 'e',       b + 'A' + N + 'i'],
      [b + 'e' + N + 'a', b + 'AByAm', b + 'EH'],
      [b + 'Aya',    b + 'AByAm',   b + 'eByaH'],
      [b + 'At',     b + 'AByAm',   b + 'eByaH'],
      [b + 'asya',   b + 'ayoH',    b + 'A' + N + 'Am'],
      [b + 'e',      b + 'ayoH',    b + 'ezu'],
      [b + 'a',      b + 'e',       b + 'A' + N + 'i']
    ]);
  }

  // 3. ā-ending Feminine (रमा / लता / सीता) — also handle a-stem toggled to feminine
  if ((stem.endsWith('A') || stem.endsWith('a')) && gender === 'f') {
    return formatRows('आकारान्त स्त्रीलिङ्ग (ā-stem feminine)', [
      [b + 'A',      b + 'e',       b + 'AH'],
      [b + 'Am',     b + 'e',       b + 'AH'],
      [b + 'ayA',    b + 'AByAm',   b + 'ABiH'],
      [b + 'AyE',    b + 'AByAm',   b + 'AByaH'],
      [b + 'AyAH',   b + 'AByAm',   b + 'AByaH'],
      [b + 'AyAH',   b + 'ayoH',    b + 'A' + N + 'Am'],
      [b + 'AyAm',   b + 'ayoH',    b + 'Asu'],
      [b + 'e',      b + 'e',       b + 'AH']
    ]);
  }

  // 4. i-ending Masculine (हरि / कवि / मुनि)
  if (stem.endsWith('i') && gender === 'm') {
    return formatRows('इकारान्त पुंलिङ्ग (i-stem masculine)', [
      [b + 'iH',     b + 'I',       b + 'ayaH'],
      [b + 'im',     b + 'I',       b + 'In'],
      [b + 'i' + N + 'A', b + 'iByAm', b + 'iBiH'],
      [b + 'aye',    b + 'iByAm',   b + 'iByaH'],
      [b + 'eH',     b + 'iByAm',   b + 'iByaH'],
      [b + 'eH',     b + 'yoH',     b + 'I' + N + 'Am'],
      [b + 'O',      b + 'yoH',     b + 'izu'],
      [b + 'e',      b + 'I',       b + 'ayaH']
    ]);
  }

  // 5. i-ending Feminine (मति / भक्ति / शक्ति)
  if (stem.endsWith('i') && gender === 'f') {
    return formatRows('इकारान्त स्त्रीलिङ्ग (i-stem feminine)', [
      [b + 'iH',     b + 'I',       b + 'ayaH'],
      [b + 'im',     b + 'I',       b + 'IH'],
      [b + 'yA',     b + 'iByAm',   b + 'iBiH'],
      [b + 'aye',    b + 'iByAm',   b + 'iByaH'],
      [b + 'eH',     b + 'iByAm',   b + 'iByaH'],
      [b + 'eH',     b + 'yoH',     b + 'I' + N + 'Am'],
      [b + 'O',      b + 'yoH',     b + 'izu'],
      [b + 'e',      b + 'I',       b + 'ayaH']
    ]);
  }

  // 6. i-ending Neuter (वारि)
  if (stem.endsWith('i') && gender === 'n') {
    return formatRows('इकारान्त नपुंसकलिङ्ग (i-stem neuter)', [
      [b + 'i',      b + 'i' + N + 'I', b + 'I' + N + 'i'],
      [b + 'i',      b + 'i' + N + 'I', b + 'I' + N + 'i'],
      [b + 'i' + N + 'A', b + 'iByAm', b + 'iBiH'],
      [b + 'i' + N + 'e', b + 'iByAm', b + 'iByaH'],
      [b + 'i' + N + 'aH', b + 'iByAm', b + 'iByaH'],
      [b + 'i' + N + 'aH', b + 'i' + N + 'oH', b + 'I' + N + 'Am'],
      [b + 'i' + N + 'i', b + 'i' + N + 'oH', b + 'izu'],
      [b + 'i',      b + 'i' + N + 'I', b + 'I' + N + 'i']
    ]);
  }

  // 7. ī-ending Feminine (नदी / देवी / गौरी / लक्ष्मी)
  if (stem.endsWith('I') && gender === 'f') {
    const nomSg = stem === 'lakzmI' ? 'lakzmIH' : (b + 'I');
    return formatRows('ईकारान्त स्त्रीलिङ्ग (ī-stem feminine)', [
      [nomSg,        b + 'yO',      b + 'yaH'],
      [b + 'Im',     b + 'yO',      b + 'IH'],
      [b + 'yA',     b + 'IByAm',   b + 'IBiH'],
      [b + 'yE',     b + 'IByAm',   b + 'IByaH'],
      [b + 'yAH',    b + 'IByAm',   b + 'IByaH'],
      [b + 'yAH',    b + 'yoH',     b + 'I' + N + 'Am'],
      [b + 'yAm',    b + 'yoH',     b + 'Izu'],
      [b + 'i',      b + 'yO',      b + 'yaH']
    ]);
  }

  // 8. u-ending Masculine (गुरु / भानु / विष्णु)
  if (stem.endsWith('u') && gender === 'm') {
    return formatRows('उकारान्त पुंलिङ्ग (u-stem masculine)', [
      [b + 'uH',     b + 'U',       b + 'avaH'],
      [b + 'um',     b + 'U',       b + 'Un'],
      [b + 'u' + N + 'A', b + 'uByAm', b + 'uBiH'],
      [b + 'ave',    b + 'uByAm',   b + 'uByaH'],
      [b + 'oH',     b + 'uByAm',   b + 'uByaH'],
      [b + 'oH',     b + 'voH',     b + 'U' + N + 'Am'],
      [b + 'O',      b + 'voH',     b + 'uzu'],
      [b + 'o',      b + 'U',       b + 'avaH']
    ]);
  }

  // 9. u-ending Feminine (धेनु / तनु)
  if (stem.endsWith('u') && gender === 'f') {
    return formatRows('उकारान्त स्त्रीलिङ्ग (u-stem feminine)', [
      [b + 'uH',     b + 'U',       b + 'avaH'],
      [b + 'um',     b + 'U',       b + 'UH'],
      [b + 'vA',     b + 'uByAm',   b + 'uBiH'],
      [b + 'ave',    b + 'uByAm',   b + 'uByaH'],
      [b + 'oH',     b + 'uByAm',   b + 'uByaH'],
      [b + 'oH',     b + 'voH',     b + 'U' + N + 'Am'],
      [b + 'O',      b + 'voH',     b + 'uzu'],
      [b + 'o',      b + 'U',       b + 'avaH']
    ]);
  }

  // 10. u-ending Neuter (मधु / अश्रु)
  if (stem.endsWith('u') && gender === 'n') {
    return formatRows('उकारान्त नपुंसकलिङ्ग (u-stem neuter)', [
      [b + 'u',      b + 'u' + N + 'I', b + 'U' + N + 'i'],
      [b + 'u',      b + 'u' + N + 'I', b + 'U' + N + 'i'],
      [b + 'u' + N + 'A', b + 'uByAm', b + 'uBiH'],
      [b + 'u' + N + 'e', b + 'uByAm', b + 'uByaH'],
      [b + 'u' + N + 'aH', b + 'uByAm', b + 'uByaH'],
      [b + 'u' + N + 'aH', b + 'u' + N + 'oH', b + 'U' + N + 'Am'],
      [b + 'u' + N + 'i', b + 'u' + N + 'oH', b + 'uzu'],
      [b + 'u',      b + 'u' + N + 'I', b + 'U' + N + 'i']
    ]);
  }

  // 11. ū-ending Feminine (वधू)
  if (stem.endsWith('U') && gender === 'f') {
    return formatRows('ऊकारान्त स्त्रीलिङ्ग (ū-stem feminine)', [
      [b + 'UH',     b + 'vO',      b + 'vaH'],
      [b + 'Um',     b + 'vO',      b + 'UH'],
      [b + 'vA',     b + 'UByAm',   b + 'UBiH'],
      [b + 'vE',     b + 'UByAm',   b + 'UByaH'],
      [b + 'vAH',    b + 'UByAm',   b + 'UByaH'],
      [b + 'vAH',    b + 'voH',     b + 'U' + N + 'Am'],
      [b + 'vAm',    b + 'voH',     b + 'Uzu'],
      [b + 'u',      b + 'vO',      b + 'vaH']
    ]);
  }

  // 12. ṛ-ending Masculine / Feminine (पितृ / मातृ / दातृ)
  if (stem.endsWith('f')) {
    const isKin = KINSHIP_F_STEMS.has(stem);
    const strong = isKin ? 'ar' : 'Ar';
    const accPl = gender === 'f' ? b + 'FH' : b + 'Fn';
    return formatRows(`ऋकारान्त ${gender === 'f' ? 'स्त्रीलिङ्ग' : 'पुंलिङ्ग'} (ṛ-stem)`, [
      [b + 'A',      b + strong + 'O', b + strong + 'aH'],
      [b + strong + 'am', b + strong + 'O', accPl],
      [b + 'rA',     b + 'fByAm',   b + 'fBiH'],
      [b + 're',     b + 'fByAm',   b + 'fByaH'],
      [b + 'uH',     b + 'fByAm',   b + 'fByaH'],
      [b + 'uH',     b + 'roH',     b + 'FRAm'],
      [b + 'ari',    b + 'roH',     b + 'fzu'],
      [b + 'ar',     b + strong + 'O', b + strong + 'aH']
    ]);
  }

  // 13. -in stems (गुणिन् / योगिन् / पक्षिन् / हस्तिन्)
  if (stem.endsWith('in')) {
    const p = stem.slice(0, -2);
    return formatRows('इन्-अन्त पुंलिङ्ग (-in consonant stem)', [
      [p + 'I',      p + 'inO',     p + 'inaH'],
      [p + 'inam',   p + 'inO',     p + 'inaH'],
      [p + 'inA',    p + 'iByAm',   p + 'iBiH'],
      [p + 'ine',    p + 'iByAm',   p + 'iByaH'],
      [p + 'inaH',   p + 'iByAm',   p + 'iByaH'],
      [p + 'inaH',   p + 'inoH',    p + 'inAm'],
      [p + 'ini',    p + 'inoH',    p + 'izu'],
      [p + 'in',     p + 'inO',     p + 'inaH']
    ]);
  }

  // 14. -an stems (राजन् / आत्मन् / ब्रह्मन् / कर्मन् / नामन्)
  if (stem.endsWith('an')) {
    const p = stem.slice(0, -2);
    if (gender === 'n') {
      const hasCluster = p.length >= 2 && CONSONANTS_SLP.has(p[p.length - 1]) && CONSONANTS_SLP.has(p[p.length - 2]);
      const wk = hasCluster ? (p + 'a' + N) : (p + N);
      return formatRows('अन्-अन्त नपुंसकलिङ्ग (-an neuter stem)', [
        [p + 'a',      wk + 'I',      p + 'A' + N + 'i'],
        [p + 'a',      wk + 'I',      p + 'A' + N + 'i'],
        [wk + 'A',     p + 'aByAm',   p + 'aBiH'],
        [wk + 'e',     p + 'aByAm',   p + 'aByaH'],
        [wk + 'aH',    p + 'aByAm',   p + 'aByaH'],
        [wk + 'aH',    wk + 'oH',     wk + 'Am'],
        [wk + 'i',     wk + 'oH',     p + 'asu'],
        [p + 'a',      wk + 'I',      p + 'A' + N + 'i']
      ]);
    }
    const isRajan = stem === 'rAjan';
    const wk = isRajan ? 'rAjY' : (p + 'an');
    return formatRows('अन्-अन्त पुंलिङ्ग (-an consonant stem)', [
      [p + 'A',      p + 'AnO',     p + 'AnaH'],
      [p + 'Anam',   p + 'AnO',     wk + 'aH'],
      [wk + 'A',     p + 'aByAm',   p + 'aBiH'],
      [wk + 'e',     p + 'aByAm',   p + 'aByaH'],
      [wk + 'aH',    p + 'aByAm',   p + 'aByaH'],
      [wk + 'aH',    wk + 'oH',     wk + 'Am'],
      [wk + 'i',     wk + 'oH',     p + 'asu'],
      [p + 'an',     p + 'AnO',     p + 'AnaH']
    ]);
  }

  // 15. -as stems (मनस् / तेजस् / यशस् / चन्द्रमस्)
  if (stem.endsWith('as')) {
    const p = stem.slice(0, -2);
    if (gender === 'n') {
      return formatRows('अस्-अन्त नपुंसकलिङ्ग (-as neuter stem)', [
        [p + 'aH',     p + 'asI',     p + 'AMsi'],
        [p + 'aH',     p + 'asI',     p + 'AMsi'],
        [p + 'asA',    p + 'oByAm',   p + 'oBiH'],
        [p + 'ase',    p + 'oByAm',   p + 'oByaH'],
        [p + 'asaH',   p + 'oByAm',   p + 'oByaH'],
        [p + 'asaH',   p + 'asoH',    p + 'asAm'],
        [p + 'asi',    p + 'asoH',    p + 'aHsu'],
        [p + 'aH',     p + 'asI',     p + 'AMsi']
      ]);
    }
    return formatRows('अस्-अन्त पुं/स्त्री (-as masculine/feminine stem)', [
      [p + 'AH',     p + 'asO',     p + 'asaH'],
      [p + 'asam',   p + 'asO',     p + 'asaH'],
      [p + 'asA',    p + 'oByAm',   p + 'oBiH'],
      [p + 'ase',    p + 'oByAm',   p + 'oByaH'],
      [p + 'asaH',   p + 'oByAm',   p + 'oByaH'],
      [p + 'asaH',   p + 'asoH',    p + 'asAm'],
      [p + 'asi',    p + 'asoH',    p + 'aHsu'],
      [p + 'aH',     p + 'asO',     p + 'asaH']
    ]);
  }

  // 16. -vat / -mat stems (भगवत् / धीमत् / हनुमत्)
  if (stem.endsWith('vat') || stem.endsWith('mat')) {
    const p = stem.slice(0, -1); // bhagava / dhIma
    return formatRows('वत्/मत्-अन्त पुंलिङ्ग (-vat/-mat stem)', [
      [p.slice(0, -1) + 'An', p + 'ntO', p + 'ntaH'],
      [p + 'ntam',   p + 'ntO',     p + 'taH'],
      [p + 'tA',     p + 'dByAm',   p + 'dBiH'],
      [p + 'te',     p + 'dByAm',   p + 'dByaH'],
      [p + 'taH',    p + 'dByAm',   p + 'dByaH'],
      [p + 'taH',    p + 'toH',     p + 'tAm'],
      [p + 'ti',     p + 'toH',     p + 'tsu'],
      [p + 'n',      p + 'ntO',     p + 'ntaH']
    ]);
  }

  // 17. Generic Consonant stem (मरुत् / सरित् / जगत् / वाच्)
  const softEnd = stem.endsWith('t') ? b + 'd' : (stem.endsWith('c') ? b + 'g' : stem);
  const nomEnd = stem.endsWith('c') ? b + 'k' : stem;
  const locPl = stem.endsWith('c') ? b + 'kzu' : (stem + 'su');
  return formatRows('हलन्त (Consonant stem)', [
    [nomEnd,         stem + 'O',    stem + 'aH'],
    [stem + 'am',    stem + 'O',    stem + 'aH'],
    [stem + 'A',     softEnd + 'ByAm', softEnd + 'BiH'],
    [stem + 'e',     softEnd + 'ByAm', softEnd + 'ByaH'],
    [stem + 'aH',    softEnd + 'ByAm', softEnd + 'ByaH'],
    [stem + 'aH',    stem + 'oH',   stem + 'Am'],
    [stem + 'i',     stem + 'oH',   locPl],
    [nomEnd,         stem + 'O',    stem + 'aH']
  ]);
}

// ---------------------------------------------------------------------------
// Classical Pāṇinian Sandhi Joiner (Svara, Visarga, Vyañjana)
// ---------------------------------------------------------------------------
const SOFT_CONS = new Set(['g', 'G', 'N', 'j', 'J', 'Y', 'q', 'Q', 'R', 'd', 'D', 'n', 'b', 'B', 'm', 'y', 'r', 'l', 'v', 'h']);
const VOICED_OR_VOWEL = new Set([...VOWELS_SLP, ...SOFT_CONS]);
const JASH_MAP = { k: 'g', K: 'g', c: 'j', C: 'j', w: 'q', W: 'q', t: 'd', T: 'd', p: 'b', P: 'b' };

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
      joined = stem1 + 'ay' + s2;
      ruleName = 'Ayādi Sandhi (e + vowel → ay / a)';
      sutra = 'एचोऽयवायावः (6.1.78)';
    } else if (end1 === 'o') {
      joined = stem1 + 'av' + s2;
      ruleName = 'Ayādi Sandhi (o + vowel → av)';
      sutra = 'एचोऽयवायावः (6.1.78)';
    } else if (end1 === 'E') {
      joined = stem1 + 'Ay' + s2;
      ruleName = 'Ayādi Sandhi (ai + vowel → āy)';
      sutra = 'एचोऽयवायावः (6.1.78)';
    } else if (end1 === 'O') {
      joined = stem1 + 'Av' + s2;
      ruleName = 'Ayādi Sandhi (au + vowel → āv)';
      sutra = 'एचोऽयवायावः (6.1.78)';
    }
  }
  // ----- B. VISARGA SANDHI (ः + ...) -----
  else if (end1 === 'H') {
    const beforeH = stem1.slice(0, -1); // everything before vowel+H
    if (start2 === 'c' || start2 === 'C' || start2 === 'S') {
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
