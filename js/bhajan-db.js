/**
 * Viracitam — Bhajan Tune (Dhun / Varṇamettu) Library & Singability Analyzer
 *
 * Supports composing new Sanskrit/devotional lyrics to existing bhajan tunes
 * that follow melodic/mātrā/tāla cadence rather than strict classical Chandas.
 */

import { scanPada } from './prosody.js';
import { transliterate, detectScript } from './translit.js';

export const TALA_PRESETS = [
  { id: 'keherwa', name: 'Keherwa / Bhajani (8 beats)', beats: 8, accents: [0, 4], defaultBpm: 96, pattern: 'Dha Ge Na Ti | Na Ka Dhi Na' },
  { id: 'adi', name: 'Ādi Tāla (8 beats: 4+2+2)', beats: 8, accents: [0, 4, 6], defaultBpm: 92, pattern: '1 2 3 4 | 5 6 | 7 8' },
  { id: 'dadra', name: 'Dadra / Rūpaka (6 beats: 3+3)', beats: 6, accents: [0, 3], defaultBpm: 100, pattern: 'Dha Dhi Na | Dha Tu Na' },
  { id: 'rupaka_c', name: 'Carnatic Rūpaka (3 beats)', beats: 3, accents: [0], defaultBpm: 88, pattern: '1 | 2 3' },
  { id: 'misra', name: 'Miśra Chāpu (7 beats: 3+2+2)', beats: 7, accents: [0, 3, 5], defaultBpm: 112, pattern: 'Ta Ki Ta | Ta Ka | Dhi Mi' },
  { id: 'khanda', name: 'Khaṇḍa Chāpu (5 beats: 2+3)', beats: 5, accents: [0, 2], defaultBpm: 110, pattern: 'Ta Ka | Ta Ki Ta' },
  { id: 'jhaptal', name: 'Jhaptal (10 beats: 2+3+2+3)', beats: 10, accents: [0, 2, 5, 7], defaultBpm: 96, pattern: 'Dhi Na | Dhi Dhi Na | Ti Na | Dhi Dhi Na' },
  { id: 'free', name: 'Free / Unmetered Melodic Cadence', beats: 0, accents: [], defaultBpm: 84, pattern: 'Flexible bhajan flow' }
];

export const BHAJAN_TUNES_DB = [
  {
    id: 'raghupati-raghava',
    name: 'Raghupati Rāghava (Nāmāvali Dhun)',
    deva: 'रघुपति राघव राजाराम',
    telugu: 'రఘుపతి రాఘవ రాజారామ్',
    talaId: 'keherwa',
    raga: 'Miśra Pīlu / Yaman',
    description: 'Simple, universally sung 8-beat call-and-response dhun — forgiving on exact Guru-Laghu, driven by balanced 2-phrase symmetry.',
    lines: [
      { section: 'Refrain 1', ref: 'रघुपति राघव राजाराम' },
      { section: 'Refrain 2', ref: 'पतितपावन सीताराम' },
      { section: 'Antarā 1', ref: 'सुन्दरविग्रह मेघश्याम' },
      { section: 'Antarā 2', ref: 'गङ्गातुलसी शालग्राम' }
    ]
  },
  {
    id: 'bhavayami-kirtana',
    name: 'Carnatic / Telugu Kīrtana (Pallavi–Anupallavi–Caraṇam)',
    deva: 'कीर्तनम् (पल्लवी-अनुपल्लवी-चरणम्)',
    telugu: 'కీర్తనము (పల్లవి-అనుపల్లవి-చరణము)',
    talaId: 'adi',
    raga: 'Māyāmāḷavagauḷa / Mohanam',
    description: 'Traditional South Indian devotional kīrtana structure (like Annamācārya / Tyāgarāja / Purandara Dāsa) with Pallavi, Anupallavi, and Caraṇam.',
    lines: [
      { section: 'Pallavi', ref: 'भावयामि रघुरामं भव्यसुगुणारामम्' },
      { section: 'Anupallavi', ref: 'भावुकवितरणपरं पावनचरितं वरम्' },
      { section: 'Caraṇam 1', ref: 'दिनकरकुलतिलकं दिव्यगुणनिकेतनम्' },
      { section: 'Caraṇam 2', ref: 'मुनिजनहृदयनिवासं मन्दहाससुन्दरम्' }
    ]
  },
  {
    id: 'namavali-sankirtana',
    name: 'Nāmāvali Saṅkīrtana (Jaya Rādhā Mādhava)',
    deva: 'नामावली सङ्कीर्तनम्',
    telugu: 'నామావళీ సంకీర్తనము',
    talaId: 'keherwa',
    raga: 'Yaman / Khamāj',
    description: 'Congregational call-and-response nāmāvali bhajan in 8-beat Bhajani / Keherwa tāla with open, melodic epithets.',
    lines: [
      { section: 'Pallavi 1', ref: 'जय राधामाधव कुञ्जविहारिन्' },
      { section: 'Pallavi 2', ref: 'जय गोपीजनवल्लभ गिरिधर' },
      { section: 'Caraṇam 1', ref: 'नन्दनन्दन ब्रजजनरञ्जन' },
      { section: 'Caraṇam 2', ref: 'यमुनातीरविहारिन् माधव' }
    ]
  },
  {
    id: 'dasarapada-bhajan',
    name: 'Dāsarapada / Sankeertana (6-Beat Sway)',
    deva: 'सङ्कीर्तनम् (दासरपदम्)',
    telugu: 'సంకీర్తనము (దాసరపదము)',
    talaId: 'dadra',
    raga: 'Bhūpālī / Mohanam',
    description: 'Lyrical 6-beat (Dadra / Rūpaka) devotional song structure inspired by Haridāsa and Annamācārya saṅkīrtanas with Pallavi and Caraṇam.',
    lines: [
      { section: 'Pallavi', ref: 'भज रे मानस रघुनन्दनम्' },
      { section: 'Anupallavi', ref: 'दशरथनन्दनमुदारगुणम्' },
      { section: 'Caraṇam 1', ref: 'करुणासागरं कमलाकारम्' },
      { section: 'Caraṇam 2', ref: 'शरणागतजनपालनपरम्' }
    ]
  }
];

export function getTalaById(talaId) {
  return TALA_PRESETS.find(t => t.id === talaId) || TALA_PRESETS[0];
}

export function getBhajanTuneById(id, customTune = null) {
  if (id === 'custom' && customTune) return customTune;
  return BHAJAN_TUNES_DB.find(t => t.id === id) || BHAJAN_TUNES_DB[0];
}

/**
 * Create a custom Bhajan Tune template from pasted existing bhajan lyrics.
 * Automatically preserves section labels if formatted as "Pallavi: ..." or defaults cleanly.
 */
export function buildCustomBhajanTune({
  name = 'Custom Bhajan Tune',
  talaId = 'keherwa',
  raga = '',
  rawLinesText = ''
}) {
  const rawLines = rawLinesText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);

  const lines = rawLines.length > 0
    ? rawLines.map((line, idx) => {
        const colonMatch = line.match(/^([^:]{1,22}):\s*(.+)$/);
        if (colonMatch) {
          return { section: colonMatch[1].trim(), ref: colonMatch[2].trim() };
        }
        return { section: idx === 0 ? 'Pallavi / Line 1' : `Line ${idx + 1}`, ref: line };
      })
    : [
        { section: 'Pallavi 1', ref: '' },
        { section: 'Pallavi 2', ref: '' }
      ];

  return {
    id: 'custom',
    name: name.trim() || 'Custom Bhajan Tune',
    deva: name.trim() || 'स्वभजनधुनः',
    telugu: name.trim() || 'స్వభజన రాగము',
    talaId,
    raga: raga.trim(),
    description: 'Custom bhajan tune extracted from your reference lyrics.',
    lines
  };
}

/**
 * Analyze one lyric line against a Bhajan Reference Tune Line.
 *
 * Unlike strict Chandas, Bhajan Tune matching evaluates musical singability:
 *  - Syllable-by-syllable Guru/Laghu alignment against the reference tune line
 *  - Mātrā (duration/beat) closeness: in singing, ±1–2 mātrās can often be bridged
 *    via vowel elongation (karvai/melisma) or brisk pronunciation!
 *  - Flexibility mode:
 *      * 'singable' (default): short vowel in a Guru slot counts as 'stretch' (singable via elongation),
 *        and ±2 mātrās difference with similar length is marked "Singable ~"
 *      * 'close': tighter Guru-Laghu adherence to original tune contour
 */
export function analyzeBhajanLine({
  lyricText = '',
  refText = '',
  section = 'Line',
  lineIndex = 0,
  displayScript = null,
  flexMode = 'singable'
}) {
  const refDisplayScript = displayScript || (refText ? detectScript(refText) : 'devanagari');
  const refScanned = scanPada(refText, 'auto', refDisplayScript === 'phonetic' ? 'devanagari' : refDisplayScript);
  const userScanned = scanPada(lyricText, 'auto', displayScript);

  const refSyls = refScanned.syllables;
  const userSyls = userScanned.syllables;
  const hasRef = refSyls.length > 0;
  const isEmpty = userSyls.length === 0;

  const maxSlots = hasRef ? Math.max(refSyls.length, userSyls.length) : userSyls.length;
  const slots = [];
  let exactMatches = 0;
  let stretchMatches = 0;
  let mismatches = 0;

  for (let i = 0; i < maxSlots; i++) {
    const r = refSyls[i] || null;
    const u = userSyls[i] || null;

    if (!hasRef) {
      slots.push({ index: i, refSyl: null, userSyl: u, status: 'free', note: u ? `${u.weight === 'G' ? 'Guru (2m)' : 'Laghu (1m)'}` : '' });
      continue;
    }

    if (r && !u) {
      slots.push({
        index: i,
        refSyl: r,
        userSyl: null,
        status: 'empty',
        note: `Tune slot ${i + 1}: "${r.text}" (${r.weight === 'G' ? 'Guru —' : 'Laghu ⏑'})`
      });
      continue;
    }

    if (!r && u) {
      mismatches++;
      slots.push({
        index: i,
        refSyl: null,
        userSyl: u,
        status: 'extra',
        note: `Extra syllable "${u.text}" beyond reference tune (${refSyls.length} syllables).`
      });
      continue;
    }

    // Both ref and user syllable exist
    if (r.weight === u.weight) {
      exactMatches++;
      slots.push({
        index: i,
        refSyl: r,
        userSyl: u,
        status: 'match',
        note: `Matches tune beat "${r.text}" (${r.weight === 'G' ? 'Guru —' : 'Laghu ⏑'})`
      });
    } else if (flexMode === 'singable' && r.weight === 'G' && u.weight === 'L') {
      // Short syllable in a long musical slot -> can be elongated while singing!
      stretchMatches++;
      slots.push({
        index: i,
        refSyl: r,
        userSyl: u,
        status: 'alt',
        note: `Singable elongation: "${u.text}" (⏑) can be held slightly longer to match "${r.text}" (—)`
      });
    } else {
      mismatches++;
      slots.push({
        index: i,
        refSyl: r,
        userSyl: u,
        status: flexMode === 'singable' ? 'warn' : 'mismatch',
        note: `Rhythm shift vs "${r.text}": tune has ${r.weight === 'G' ? 'Guru (—)' : 'Laghu (⏑)'}, lyric has ${u.weight === 'G' ? 'Guru (—)' : 'Laghu (⏑)'}`
      });
    }
  }

  // Compute Mātrā & Overall Singability Score
  const refMatras = refScanned.matras;
  const userMatras = userScanned.matras;
  const matraDiff = hasRef ? userMatras - refMatras : 0;
  const sylDiff = hasRef ? userSyls.length - refSyls.length : 0;

  let fitScore = 100;
  let status = 'empty';
  const notes = [];

  if (!isEmpty && !hasRef) {
    status = 'free';
    fitScore = 100;
  } else if (!isEmpty && hasRef) {
    // Score combines mātrā closeness (55%) + syllable contour alignment (45%)
    const matraScore = Math.max(0, 1 - Math.abs(matraDiff) / Math.max(4, refMatras * 0.5));
    const compared = Math.max(refSyls.length, userSyls.length);
    const contourScore = compared > 0
      ? (exactMatches + stretchMatches * 0.85) / compared
      : 1;
    fitScore = Math.round((matraScore * 0.55 + contourScore * 0.45) * 100);

    const isComplete = userSyls.length >= refSyls.length || Math.abs(matraDiff) <= 1;

    if (!isComplete && userSyls.length < refSyls.length) {
      status = 'in_progress';
      notes.push(`In progress: ${userSyls.length}/${refSyls.length} syllables (${userMatras}/${refMatras} mātrās).`);
    } else if (Math.abs(matraDiff) <= 1 && Math.abs(sylDiff) <= 1 && fitScore >= 82) {
      status = 'valid';
    } else if (flexMode === 'singable' && Math.abs(matraDiff) <= 2 && Math.abs(sylDiff) <= 2 && fitScore >= 65) {
      status = 'singable';
      if (matraDiff !== 0) {
        notes.push(`Singable (~${fitScore}% fit): ${Math.abs(matraDiff)} mātrā ${matraDiff > 0 ? 'longer' : 'shorter'} than reference — adjust phrasing slightly in singing.`);
      } else {
        notes.push(`Singable (~${fitScore}% fit): same total mātrās (${userMatras}) with minor internal Guru/Laghu shifts.`);
      }
    } else {
      status = 'drift';
      if (Math.abs(matraDiff) > 2) {
        notes.push(`Mātrā drift: ${userMatras} mātrās vs reference ${refMatras} (${matraDiff > 0 ? '+' : ''}${matraDiff}).`);
      }
      if (Math.abs(sylDiff) > 2) {
        notes.push(`Syllable count differs: ${userSyls.length} vs reference ${refSyls.length}.`);
      }
    }
  }

  // Remaining pattern for Amarakośa meter-aware suggestions!
  const remainingPattern = hasRef && userSyls.length < refSyls.length
    ? refScanned.pattern.slice(userSyls.length)
    : '';
  const remainingMatras = hasRef ? Math.max(0, refMatras - userMatras) : 0;

  return {
    lineIndex,
    section,
    refText,
    refScanned,
    userScanned,
    slots,
    hasRef,
    isEmpty,
    status, // 'empty' | 'free' | 'in_progress' | 'valid' | 'singable' | 'drift'
    fitScore,
    refMatras,
    userMatras,
    matraDiff,
    remainingPattern,
    remainingMatras,
    notes
  };
}

/**
 * Analyze an entire Bhajan stanza (flexible array of lines paired with reference lines).
 */
export function verifyBhajanStanza(linesData, { displayScript = null, flexMode = 'singable' } = {}) {
  const results = linesData.map((item, idx) =>
    analyzeBhajanLine({
      lyricText: item.lyric || '',
      refText: item.ref || '',
      section: item.section || `Line ${idx + 1}`,
      lineIndex: idx,
      displayScript,
      flexMode
    })
  );

  const nonEmpty = results.filter(r => !r.isEmpty);
  const goodCount = results.filter(r => r.status === 'valid' || r.status === 'singable' || r.status === 'free').length;
  const driftCount = results.filter(r => r.status === 'drift').length;
  const avgFit = nonEmpty.length
    ? Math.round(nonEmpty.reduce((acc, r) => acc + r.fitScore, 0) / nonEmpty.length)
    : 0;

  let overallStatus = 'empty';
  if (nonEmpty.length > 0) {
    if (goodCount === results.length) overallStatus = 'valid';
    else if (driftCount > 0) overallStatus = 'invalid';
    else overallStatus = 'in_progress';
  }

  return {
    lines: results,
    overallStatus,
    goodCount,
    totalLines: results.length,
    nonEmptyCount: nonEmpty.length,
    avgFit
  };
}

/**
 * Helper to render a reference tune line in the user's current target script for easier reading.
 */
export function renderRefInScript(refText, targetScript) {
  if (!refText) return '';
  const src = detectScript(refText);
  if (src === targetScript) return refText;
  return transliterate(refText, src, targetScript);
}
