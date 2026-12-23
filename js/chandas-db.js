/**
 * Viracitam — Comprehensive Sanskrit & Telugu-Sanskrit Chandas Database
 * & Prosodic Verification / Auto-Detection Engine
 */

import { ganasToPattern, patternToGanas, scanPada } from './prosody.js';

export const CHANDAS_CATEGORIES = [
  { id: 'all', label: 'All Meters' },
  { id: 'vedic', label: 'Vedic Chandas (वैदिकम्)' },
  { id: 'anustubh', label: 'Anuṣṭubh / Śloka' },
  { id: 'samavrtta', label: 'Samavṛtta' },
  { id: 'ardhasama', label: 'Ardhasamavṛtta' },
  { id: 'matravrtta', label: 'Mātrāvṛtta' },
  { id: 'telugu_classic', label: 'Telugu-Sanskrit Vṛtta' },
  { id: 'custom', label: 'Custom' }
];

export const RASA_MOODS = [
  { id: 'all', label: 'Any Mood / Rasa' },
  { id: 'narrative', label: 'Narrative & Didactic (कथा / नीति)' },
  { id: 'devotional', label: 'Devotional & Stotra (भक्ति / स्तोत्र)' },
  { id: 'heroic', label: 'Heroic & Grand (वीर / अद्भुत)' },
  { id: 'lyrical', label: 'Lyrical & Romantic (शृङ्गार / वसन्त)' },
  { id: 'pathos', label: 'Pathos & Longing (करुण / विप्रलम्भ)' },
  { id: 'swift', label: 'Swift & Playful (द्रुत / चञ्चल)' },
  { id: 'aphoristic', label: 'Aphoristic & Philosophical (सुभाषित / तत्त्व)' }
];

function makeSamavrtta({
  id, name, deva, telugu, ganaFormula, yati = [], moods = [],
  laksana = '', description = '', example = [], category = 'samavrtta',
  overridePattern = null
}) {
  const pat = overridePattern || ganasToPattern(ganaFormula);
  return {
    id,
    name,
    deva,
    telugu,
    type: 'samavrtta',
    category,
    syllablesPerPada: pat.length,
    patterns: [pat, pat, pat, pat],
    ganaFormula,
    yati,
    moods,
    laksana,
    description,
    example
  };
}

function makeArdhasama({
  id, name, deva, telugu, oddGanas, evenGanas, yatiOdd = [], yatiEven = [],
  moods = [], laksana = '', description = '', example = []
}) {
  const oddPat = ganasToPattern(oddGanas);
  const evenPat = ganasToPattern(evenGanas);
  return {
    id,
    name,
    deva,
    telugu,
    type: 'ardhasama',
    category: 'ardhasama',
    syllablesPerPada: `${oddPat.length}/${evenPat.length}`,
    patterns: [oddPat, evenPat, oddPat, evenPat],
    ganaFormula: `Odd: ${oddGanas} | Even: ${evenGanas}`,
    yati: yatiOdd,
    yatiPerPada: [yatiOdd, yatiEven, yatiOdd, yatiEven],
    moods,
    laksana,
    description,
    example
  };
}

export const CHANDAS_DB = [
  // -------------------------------------------------------------------------
  // ANUṢṬUBH (ŚLOKA)
  // -------------------------------------------------------------------------
  {
    id: 'anustubh',
    name: 'Anuṣṭubh (Śloka)',
    deva: 'अनुष्टुभ् (श्लोकः)',
    telugu: 'అనుష్టుప్ (శ్లోకము)',
    type: 'anustubh',
    category: 'anustubh',
    syllablesPerPada: 8,
    // Canonical Pathyā display template (X = flexible, G = guru, L = laghu)
    patterns: [
      'XXXXLGGX',
      'XXXXLGLX',
      'XXXXLGGX',
      'XXXXLGLX'
    ],
    ganaFormula: 'श्लोके षष्ठं गुरु ज्ञेयं सर्वत्र लघु पञ्चमम् (Pathyā + Vipulā)',
    yati: [],
    moods: ['narrative', 'devotional', 'aphoristic'],
    laksana: 'श्लोके षष्ठं गुरु ज्ञेयं सर्वत्र लघु पञ्चमम् । द्विचतुष्पादयोर्ह्रस्वं सप्तमं दीर्घमन्ययोः ॥',
    description: 'The most universal Sanskrit meter (Mahābhārata, Rāmāyaṇa, Bhagavadgītā, Subhāṣitas). 8 syllables per pāda; even pādas end in ⏑ — ⏑ (ja-gaṇa) on syllables 5–7, odd pādas typically end in ⏑ — — (ya-gaṇa) or permitted vipulās.',
    example: [
      'वक्रतुण्ड महाकाय',
      'सूर्यकोटि समप्रभ ।',
      'निर्विघ्नं कुरु मे देव',
      'सर्वकार्येषु सर्वदा ॥'
    ]
  },
  // -------------------------------------------------------------------------
  // VEDIC CHANDAS (SAPTA-CHANDAS + VEDIC VARIANTS)
  // -------------------------------------------------------------------------
  {
    id: 'gayatri',
    name: 'Gāyatrī (Vedic)',
    deva: 'गायत्री',
    telugu: 'గాయత్రి',
    type: 'vedic',
    category: 'vedic',
    syllablesPerPada: '8×3 (24 syl)',
    patterns: [
      'XXXXLGLX',
      'XXXXLGLX',
      'XXXXLGLX'
    ],
    ganaFormula: '24 akṣaras (3 pādas × 8) • Vedic iambic cadence ⏑ — ⏑ ◯ (syl 5–8)',
    yati: [],
    moods: ['devotional', 'aphoristic'],
    laksana: 'त्रिपादा गायत्री चतुर्विंशत्यक्षरा (८ + ८ + ८) ।',
    description: 'First of the seven Vedic meters (Sapta-Chandas): 3 pādas of 8 syllables (24 total), typically closing each pāda with the Vedic cadence ⏑ — ⏑ ◯. Famous from Ṛgveda 1.1.1 and the Sāvitrī Gāyatrī Mantra.',
    example: [
      'अग्निमीळे पुरोहितं',
      'यज्ञस्य देवमृत्विजम् ।',
      'होतारं रत्नधातमम् ॥'
    ]
  },
  {
    id: 'ushnik',
    name: 'Uṣṇik (Vedic)',
    deva: 'उष्णिक् (उष्णिह्)',
    telugu: 'ఉష్ణిక్',
    type: 'vedic',
    category: 'vedic',
    syllablesPerPada: '8+8+12 (28 syl)',
    patterns: [
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXXXXXX'
    ],
    ganaFormula: '28 akṣaras (3 pādas: 8 + 8 + 12) • Vedic akṣara meter',
    yati: [],
    moods: ['devotional', 'heroic'],
    laksana: 'उष्णिक् अष्टाविंशत्यक्षरा (८ + ८ + १२) ।',
    description: 'Second of the seven Vedic meters: 28 syllables arranged as two 8-syllable pādas followed by one 12-syllable Jagatī pāda.',
    example: [
      'य एक इद्विदयते',
      'वसु मर्ताय दाशुषे ।',
      'ईशानो अप्रतिष्कुत इन्द्रो अङ्ग ॥'
    ]
  },
  {
    id: 'kakubh',
    name: 'Kakubh (Vedic Uṣṇik)',
    deva: 'ककुभ्',
    telugu: 'కకుభ్',
    type: 'vedic',
    category: 'vedic',
    syllablesPerPada: '8+12+8 (28 syl)',
    patterns: [
      'XXXXXXXX',
      'XXXXXXXXXXXX',
      'XXXXXXXX'
    ],
    ganaFormula: '28 akṣaras (3 pādas: 8 + 12 + 8) • Vedic akṣara meter',
    yati: [],
    moods: ['devotional', 'lyrical'],
    laksana: 'ककुभ् मध्ये द्वादशाक्षरा (८ + १२ + ८) ।',
    description: 'Symmetrical Vedic 28-syllable meter placing the 12-syllable pāda in the center between two 8-syllable pādas.',
    example: []
  },
  {
    id: 'vedic-anustubh',
    name: 'Anuṣṭubh (Vedic)',
    deva: 'वैदिक-अनुष्टुभ्',
    telugu: 'వైదిక అనుష్టుప్',
    type: 'vedic',
    category: 'vedic',
    syllablesPerPada: '8×4 (32 syl)',
    patterns: [
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXX'
    ],
    ganaFormula: '32 akṣaras (4 pādas × 8) • Free Vedic akṣara cadence',
    yati: [],
    moods: ['devotional', 'narrative', 'aphoristic'],
    laksana: 'चतुष्पादा वैदिकानुष्टुब् द्वात्रिंशदक्षरा (८ × ४) ।',
    description: 'Third of the seven Vedic meters (Puruṣa Sūkta, Ṛgveda hymns): 4 pādas of 8 syllables (32 total) without the later classical Pathyā/Vipulā restrictions.',
    example: [
      'सहस्रशीर्षा पुरुषः',
      'सहस्राक्षः सहस्रपात् ।',
      'स भूमिं विश्वतो वृत्वा',
      'अत्यतिष्ठद्दशाङ्गुलम् ॥'
    ]
  },
  {
    id: 'brhati',
    name: 'Bṛhatī (Vedic)',
    deva: 'बृहती',
    telugu: 'బృహతి',
    type: 'vedic',
    category: 'vedic',
    syllablesPerPada: '8+8+12+8 (36 syl)',
    patterns: [
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXXXXXX',
      'XXXXXXXX'
    ],
    ganaFormula: '36 akṣaras (4 pādas: 8 + 8 + 12 + 8) • Vedic akṣara meter',
    yati: [],
    moods: ['devotional', 'heroic'],
    laksana: 'बृहती षट्त्रिंशदक्षरा तृतीये द्वादश (८ + ८ + १२ + ८) ।',
    description: 'Fourth of the seven Vedic meters: 36 syllables in 4 pādas (8 + 8 + 12 + 8), with an expansive 12-syllable third pāda.',
    example: []
  },
  {
    id: 'pankti',
    name: 'Paṅkti (Vedic)',
    deva: 'पङ्क्तिः',
    telugu: 'పంక్తి',
    type: 'vedic',
    category: 'vedic',
    syllablesPerPada: '8×5 (40 syl)',
    patterns: [
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXX'
    ],
    ganaFormula: '40 akṣaras (5 pādas × 8) • Vedic akṣara meter',
    yati: [],
    moods: ['devotional', 'narrative'],
    laksana: 'पञ्चपादा पङ्क्तिश्चत्वारिंशदक्षरा (८ × ५) ।',
    description: 'Fifth of the seven Vedic meters: 5 pādas of 8 syllables each (40 syllables total).',
    example: []
  },
  {
    id: 'satobrhati',
    name: 'Satobṛhatī (Vedic)',
    deva: 'सतोबृहती',
    telugu: 'సతోబృహతి',
    type: 'vedic',
    category: 'vedic',
    syllablesPerPada: '12+8+12+8 (40 syl)',
    patterns: [
      'XXXXXXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXXXXXX',
      'XXXXXXXX'
    ],
    ganaFormula: '40 akṣaras (4 pādas: 12 + 8 + 12 + 8) • Vedic akṣara meter',
    yati: [],
    moods: ['devotional', 'lyrical'],
    laksana: 'सतोबृहती (१२ + ८ + १२ + ८ = ४० अक्षराणि) ।',
    description: 'Alternating Vedic 40-syllable meter pairing 12-syllable odd pādas with 8-syllable even pādas (often paired with Bṛhatī in Pragātha hymns).',
    example: []
  },
  {
    id: 'virat',
    name: 'Virāṭ / Virāj (Vedic)',
    deva: 'विराट् (विराज्)',
    telugu: 'విరాట్',
    type: 'vedic',
    category: 'vedic',
    syllablesPerPada: '10×4 (40 syl)',
    patterns: [
      'XXXXXXXXXX',
      'XXXXXXXXXX',
      'XXXXXXXXXX',
      'XXXXXXXXXX'
    ],
    ganaFormula: '40 akṣaras (4 pādas × 10) • Vedic akṣara meter',
    yati: [5],
    moods: ['devotional', 'aphoristic'],
    laksana: 'दशाक्षरपादा विराट् (१० × ४ = ४० अक्षराणि) ।',
    description: 'Vedic 40-syllable meter built on four balanced 10-syllable pādas with a central pause at 5.',
    example: []
  },
  {
    id: 'tristubh',
    name: 'Triṣṭubh (Vedic / Epic)',
    deva: 'त्रिष्टुभ् (त्रिष्टुप्)',
    telugu: 'త్రిష్టుప్',
    type: 'vedic',
    category: 'vedic',
    syllablesPerPada: '11×4 (44 syl)',
    patterns: [
      'XXXXXXXGLGX',
      'XXXXXXXGLGX',
      'XXXXXXXGLGX',
      'XXXXXXXGLGX'
    ],
    ganaFormula: '44 akṣaras (4 × 11) • Flexible opening + cadence — ⏑ — ◯ (syl 8–11)',
    yati: [4],
    moods: ['devotional', 'heroic', 'narrative', 'aphoristic'],
    laksana: 'एकादशाक्षरः पादस्त्रिष्टुब् भवति (११ × ४ = ४४ अक्षराणि) ।',
    description: 'Sixth of the seven Vedic meters & premier Epic meter (Ṛgveda, Upaniṣads, Bhagavadgītā Ch. 11). Flexible opening with caesura at 4 or 5 and signature cadence — ⏑ — ◯ on syllables 8–11. Parent family of Indravajrā, Upendravajrā, and Upajāti.',
    example: [
      'त्वमादिदेवः पुरुषः पुराणः',
      'त्वमस्य विश्वस्य परं निधानम् ।',
      'वेत्तासि वेद्यं च परं च धाम',
      'त्वया ततं विश्वमनन्तरूप ॥'
    ]
  },
  {
    id: 'jagati',
    name: 'Jagatī (Vedic / Epic)',
    deva: 'जगती',
    telugu: 'జగతి',
    type: 'vedic',
    category: 'vedic',
    syllablesPerPada: '12×4 (48 syl)',
    patterns: [
      'XXXXXXXGLGLX',
      'XXXXXXXGLGLX',
      'XXXXXXXGLGLX',
      'XXXXXXXGLGLX'
    ],
    ganaFormula: '48 akṣaras (4 × 12) • Flexible opening + cadence — ⏑ — ⏑ ◯ (syl 8–12)',
    yati: [5],
    moods: ['devotional', 'narrative', 'lyrical'],
    laksana: 'द्वादशाक्षरः पादो जगती (१२ × ४ = ४८ अक्षराणि) ।',
    description: 'Seventh of the seven Vedic meters (48 syllables total) with signature cadence — ⏑ — ⏑ ◯ on syllables 8–12. Parent family of Vaṁśastha and Indravaṁśā.',
    example: [
      'श्रियः कुरूणामधिपस्य पालनीं',
      'प्रजासु वृत्तिं यमयुङ्क्त वेदितुम् ।',
      'स वर्णिलिङ्गी विदितः समाययौ',
      'युधिष्ठिरं द्वैतवने वनेचरः ॥'
    ]
  },
  {
    id: 'atijagati',
    name: 'Atijagatī (Vedic Atichandas)',
    deva: 'अतिजगती',
    telugu: 'అతిజగతి',
    type: 'vedic',
    category: 'vedic',
    syllablesPerPada: '13×4 (52 syl)',
    patterns: [
      'XXXXXXXXXXXXX',
      'XXXXXXXXXXXXX',
      'XXXXXXXXXXXXX',
      'XXXXXXXXXXXXX'
    ],
    ganaFormula: '52 akṣaras (4 pādas × 13) • Vedic Atichandas',
    yati: [6],
    moods: ['devotional', 'heroic'],
    laksana: 'त्रयोदशाक्षरपादा अतिजगती (१३ × ४ = ५२ अक्षराणि) ।',
    description: 'First of the Vedic Atichandas (extended meters beyond Jagatī): 52 syllables arranged in four 13-syllable pādas.',
    example: []
  },

  // -------------------------------------------------------------------------
  // 8-SYLLABLE SAMAVṚTTAS
  // -------------------------------------------------------------------------
  makeSamavrtta({
    id: 'vidyunmala',
    name: 'Vidyunmālā',
    deva: 'विद्युन्माला',
    telugu: 'విద్యున్మాల',
    ganaFormula: 'म म ग ग',
    yati: [4],
    moods: ['heroic', 'devotional'],
    laksana: 'मो मो गो गो विद्युन्माला ।',
    description: 'Eight consecutive heavy (Guru) syllables with a caesura at 4 — solemn, resonant, thunder-like cadence.',
    example: [
      'वासांस्यत्र स्वर्णाभानि',
      'क्रीडन्त्येते बालाः सर्वे ।',
      'सौन्दर्येण प्राणाः पूर्णाः',
      'विद्युन्माला भाति व्योम्नि ॥'
    ]
  }),
  makeSamavrtta({
    id: 'pramanika',
    name: 'Pramāṇikā',
    deva: 'प्रमाणिका',
    telugu: 'ప్రమాణిక',
    ganaFormula: 'ज र ल ग',
    yati: [],
    moods: ['swift', 'devotional'],
    laksana: 'प्रमाणिका जरौ लगौ ।',
    description: 'Crisp alternating Laghu–Guru iambic beat (8 syllables). Ideal for energetic hymns and concise invocations.',
    example: [
      'नमामि शारदां परां',
      'दयानिधिं शुभप्रदाम् ।',
      'विशाललोचनां शिवां',
      'समस्तलोकपावनीम् ॥'
    ]
  }),

  // -------------------------------------------------------------------------
  // 11-SYLLABLE SAMAVṚTTAS (TRIṢṬUBH FAMILY)
  // -------------------------------------------------------------------------
  makeSamavrtta({
    id: 'indravajra',
    name: 'Indravajrā',
    deva: 'इन्द्रवज्रा',
    telugu: 'ఇంద్రవజ్ర',
    ganaFormula: 'त त ज ग ग',
    yati: [],
    moods: ['lyrical', 'devotional', 'aphoristic'],
    laksana: 'स्यादिन्द्रवज्रा यदि तौ जगौ गः ।',
    description: 'Noble, balanced 11-syllable meter beginning with two Gurus. Frequently paired with Upendravajrā as Upajāti.',
    example: [
      'अर्थो हि कन्या परकीय एव',
      'तामद्य सम्प्रेष्य परिग्रहीतुः ।',
      'जातो ममायं विशदः प्रकामं',
      'प्रत्यर्पितन्यास इवान्तरात्मा ॥'
    ]
  }),
  makeSamavrtta({
    id: 'upendravajra',
    name: 'Upendravajrā',
    deva: 'उपेन्द्रवज्रा',
    telugu: 'ఉపేంద్రవజ్ర',
    ganaFormula: 'ज त ज ग ग',
    yati: [],
    moods: ['devotional', 'lyrical', 'aphoristic'],
    laksana: 'उपेन्द्रवज्रा जतजास्ततो गौ ।',
    description: 'Identical to Indravajrā except the very first syllable is Laghu — gentle, devotional, and lyrical.',
    example: [
      'त्वमेव माता च पिता त्वमेव',
      'त्वमेव बन्धुश्च सखा त्वमेव ।',
      'त्वमेव विद्या द्रविणं त्वमेव',
      'त्वमेव सर्वं मम देवदेव ॥'
    ]
  }),
  {
    id: 'upajati',
    name: 'Upajāti',
    deva: 'उपजातिः',
    telugu: 'ఉపజాతి',
    type: 'samavrtta',
    category: 'samavrtta',
    syllablesPerPada: 11,
    patterns: [
      'XGLGGLLGLGG',
      'XGLGGLLGLGG',
      'XGLGGLLGLGG',
      'XGLGGLLGLGG'
    ],
    ganaFormula: 'इन्द्रवज्रा + उपेन्द्रवज्रा मिश्रणम् (X = ग वा ल)',
    yati: [],
    moods: ['narrative', 'lyrical', 'devotional', 'aphoristic'],
    laksana: 'अनन्तरोदीरितलक्ष्मभाजौ पादौ यदीयावुपजातयस्ताः ।',
    description: 'Graceful blend of Indravajrā and Upendravajrā: the first syllable of each pāda may be either Guru or Laghu. Beloved by Kālidāsa in Kumārasambhava and Raghuvaṁśa.',
    example: [
      'अस्त्युत्तरस्यां दिशि देवतात्मा',
      'हिमालयो नाम नगाधिराजः ।',
      'पूर्वापरौ तोयनिधी वगाह्य',
      'स्थितः पृथिव्या इव मानदण्डः ॥'
    ]
  },
  makeSamavrtta({
    id: 'shalini',
    name: 'Śālinī',
    deva: 'शालिनी',
    telugu: 'శాలిని',
    ganaFormula: 'म त त ग ग',
    yati: [4],
    moods: ['aphoristic', 'heroic', 'devotional'],
    laksana: 'मात्तौ गौ चेच्छालिनी वेदलोकैः ।',
    description: 'Dignified 11-syllable meter with a stately opening of four Gurus and a pause after the 4th syllable.',
    example: [
      'याच्ञा मोघा वरमधिगुणे नाधमे लब्धकामा',
      'मा भूदेवं सति गुणनिधौ सज्जने वा समग्रे ।'
    ]
  }),
  makeSamavrtta({
    id: 'rathoddhata',
    name: 'Rathoddhatā',
    deva: 'रथोद्धता',
    telugu: 'రథోద్ధత',
    ganaFormula: 'र न र ल ग',
    yati: [],
    moods: ['lyrical', 'swift'],
    laksana: 'रान्नराविह रथोद्धता लगौ ।',
    description: 'Rhythmic 11-syllable meter evoking the lively roll of a chariot; prized for vivid descriptions of nature and dawn.',
    example: [
      'अर्थमाहुरनयेन संचितं',
      'सत्पथेन परिपालितं धनम् ।'
    ]
  }),
  makeSamavrtta({
    id: 'svagata',
    name: 'Svāgatā',
    deva: 'स्वागता',
    telugu: 'స్వాగత',
    ganaFormula: 'र न भ ग ग',
    yati: [],
    moods: ['lyrical', 'devotional'],
    laksana: 'स्वागतेति रनभाद्गुरुयुग्मम् ।',
    description: 'Warm, welcoming 11-syllable meter ending on two long syllables — smooth and melodious.',
    example: [
      'स्वागतं तव महामुनिवर्य'
    ]
  }),
  makeSamavrtta({
    id: 'dodhaka',
    name: 'Dodhaka',
    deva: 'दोधकम्',
    telugu: 'దోధకము',
    ganaFormula: 'भ भ भ ग ग',
    yati: [],
    moods: ['swift', 'devotional'],
    laksana: 'दोधकमिच्छति भत्रितयाद्गौ ।',
    description: 'Bounding dactylic meter (three bha-gaṇas + two gurus), famous in Śaṅkara’s Bhaja Govindam and devotional chants.',
    example: [
      'शङ्करदेशिक मम शरणं त्वम्'
    ]
  }),

  // -------------------------------------------------------------------------
  // 12-SYLLABLE SAMAVṚTTAS (JAGATĪ FAMILY)
  // -------------------------------------------------------------------------
  makeSamavrtta({
    id: 'vamshastha',
    name: 'Vaṁśastha',
    deva: 'वंशस्थम्',
    telugu: 'వంశస్థము',
    ganaFormula: 'ज त ज र',
    yati: [],
    moods: ['narrative', 'lyrical', 'aphoristic'],
    laksana: 'जतौ तु वंशस्थमुदीरितं जरौ ।',
    description: 'Classic 12-syllable epic & kāvya meter (Bhāravi’s Kirātārjunīya, Śākuntala). Flowing, measured, and crystalline.',
    example: [
      'श्रियः कुरूणामधिपस्य पालनीं',
      'प्रजासु वृत्तिं यमयुङ्क्त वेदितुम् ।',
      'स वर्णिलिङ्गी विदितः समाययौ',
      'युधिष्ठिरं द्वैतवने वनेचरः ॥'
    ]
  }),
  makeSamavrtta({
    id: 'indravamsha',
    name: 'Indravaṁśā',
    deva: 'इन्द्रवंशा',
    telugu: 'ఇంద్రవంశ',
    ganaFormula: 'त त ज र',
    yati: [],
    moods: ['narrative', 'heroic'],
    laksana: 'स्यादिन्द्रवंशा ततजै रसंयुतैः ।',
    description: '12-syllable companion to Vaṁśastha beginning with a Guru instead of Laghu.',
    example: [
      'दैवेन देयं यदि वा न देयम्'
    ]
  }),
  makeSamavrtta({
    id: 'bhujangaprayata',
    name: 'Bhujaṅgaprayāta',
    deva: 'भुजङ्गप्रयातम्',
    telugu: 'భుజంగప్రయాతము',
    ganaFormula: 'य य य य',
    yati: [],
    moods: ['devotional', 'heroic', 'swift'],
    laksana: 'भुजङ्गप्रयातं भवेद्यैश्चतुर्भिः ।',
    description: 'Four repeating ya-gaṇas (⏑ — — × 4) evoking the undulating glide of a serpent. Immensely popular in stotras (Śiva, Subrahmaṇya, Gaṇeśa Bhujaṅgam).',
    example: [
      'नमामीशमीशान निर्वाणरूपं',
      'विभुं व्यापकं ब्रह्मवेदस्वरूपम् ।',
      'निजं निर्गुणं निर्विकल्पं निरीहं',
      'चिदाकाशमाकाशवासं भजेऽहम् ॥'
    ]
  }),
  makeSamavrtta({
    id: 'drutavilambita',
    name: 'Drutavilambita',
    deva: 'द्रुतविलम्बितम्',
    telugu: 'ద్రుతవిలంబితము',
    ganaFormula: 'न भ भ र',
    yati: [],
    moods: ['swift', 'lyrical', 'aphoristic'],
    laksana: 'द्रुतविलम्बितमाह नभौ भरौ ।',
    description: '"Swift yet poised" — opens with three quick Laghus and unfolds with dancing lightness.',
    example: [
      'विपदि धैर्यमथाभ्युदये क्षमा',
      'सदसि वाक्पटुता युधि विक्रमः ।',
      'यशसि चाभिरुचिर्व्यसनं श्रुतौ',
      'प्रकृतिसिद्धमिदं हि महात्मनाम् ॥'
    ]
  }),
  makeSamavrtta({
    id: 'totaka',
    name: 'Toṭaka',
    deva: 'तोटकम्',
    telugu: 'తోటకము',
    ganaFormula: 'स स स स',
    yati: [],
    moods: ['devotional', 'swift'],
    laksana: 'वद तोटकमब्धिसकारयुतम् ।',
    description: 'Four anapestic sa-gaṇas (⏑ ⏑ — × 4). Immortalized by Toṭakācārya’s Toṭakāṣṭakam and Madhuraṣṭakam.',
    example: [
      'अधरं मधुरं वदनं मधुरं',
      'नयनं मधुरं हसितं मधुरम् ।',
      'हृदयं मधुरं गमनं मधुरं',
      'मधुराधिपतेरखिलं मधुरम् ॥'
    ]
  }),
  makeSamavrtta({
    id: 'sragvini',
    name: 'Sragviṇī',
    deva: 'स्रग्विणी',
    telugu: 'స్రగ్విణి',
    ganaFormula: 'र र र र',
    yati: [],
    moods: ['devotional', 'heroic'],
    laksana: 'कीर्तिता स्रग्विणी रचतुष्केण सा ।',
    description: 'Four repeating ra-gaṇas (— ⏑ — × 4) — stately, garlands-like cadence (e.g., Śiva Pañcākṣara / Mahiṣāsuramardinī variants).',
    example: [
      'नागराजाङ्गदं नागहारोज्ज्वलम्'
    ]
  }),

  // -------------------------------------------------------------------------
  // 13–16 SYLLABLE SAMAVṚTTAS
  // -------------------------------------------------------------------------
  makeSamavrtta({
    id: 'praharsini',
    name: 'Praharṣiṇī',
    deva: 'प्रहर्षिणी',
    telugu: 'ప్రహర్షిణి',
    ganaFormula: 'म न ज र ग',
    yati: [3],
    moods: ['lyrical', 'swift'],
    laksana: 'म्नौ ज्रौ गस्त्रिदशयतिः प्रहर्षिणीयम् ।',
    description: 'Joyous, exuberant 13-syllable meter: three resonant Gurus followed by a crisp burst of four Laghus (yati at 3).',
    example: [
      'प्रहर्षं जनयति चारुगीतिरेषा'
    ]
  }),
  makeSamavrtta({
    id: 'vasantatilaka',
    name: 'Vasantatilakā',
    deva: 'वसन्ततिलका',
    telugu: 'వసంతతిలక',
    ganaFormula: 'त भ ज ज ग ग',
    yati: [],
    moods: ['lyrical', 'devotional', 'aphoristic', 'heroic'],
    laksana: 'उक्ता वसन्ततिलका तभजा जगौ गः ।',
    description: '"Ornament of Spring" — one of the most beloved 14-syllable meters in all of Sanskrit poetry (Bhartṛhari, Kālidāsa, stotras).',
    example: [
      'निन्दन्तु नीतिनिपुणा यदि वा स्तुवन्तु',
      'लक्ष्मीः समाविशतु गच्छतु वा यथेष्टम् ।',
      'अद्यैव वा मरणमस्तु युगान्तरे वा',
      'न्याय्यात्पथः प्रविचलन्ति पदं न धीराः ॥'
    ]
  }),
  makeSamavrtta({
    id: 'malini',
    name: 'Mālinī',
    deva: 'मालिनी',
    telugu: 'మాలిని',
    ganaFormula: 'न न म य य',
    yati: [8],
    moods: ['lyrical', 'devotional', 'pathos'],
    laksana: 'ननमयययुतेयं मालिनी भोगिलोकैः ।',
    description: 'Graceful 15-syllable meter with a rippling opening of six Laghus and a clear pause (yati) at syllable 8.',
    example: [
      'सरसिजमनुविद्धं शैवलेनापि रम्यं',
      'मलिनमपि हिमांशोर्लक्ष्म लक्ष्मीं तनोति ।',
      'इयमधिकमनोज्ञा वल्कलेनापि तन्वी',
      'किमिव हि मधुराणां मण्डनं नाकृतीनाम् ॥'
    ]
  }),
  makeSamavrtta({
    id: 'pancacamara',
    name: 'Pañcacāmara',
    deva: 'पञ्चचामरम्',
    telugu: 'పంచచామరము',
    ganaFormula: 'ज र ज र ज ग',
    yati: [],
    moods: ['devotional', 'heroic', 'swift'],
    laksana: 'प्रमाणिकापदाद्वयं वदन्ति पञ्चचामरम् ।',
    description: '16-syllable relentless alternating ⏑ — rhythm — famous from Rāvaṇa’s Śiva Tāṇḍava Stotram!',
    example: [
      'जटाटवीगलज्जलप्रवाहपावितस्थले',
      'गलेऽवलम्ब्य लम्बितां भुजङ्गतुङ्गमालिकाम् ।',
      'डमड्डमड्डमड्डमन्निनादवड्डमर्वयं',
      'चकार चण्डताण्डवं तनोतु नः शिवः शिवम् ॥'
    ]
  }),

  // -------------------------------------------------------------------------
  // 17-SYLLABLE SAMAVṚTTAS (ATYAṢṬI FAMILY)
  // -------------------------------------------------------------------------
  makeSamavrtta({
    id: 'shikharini',
    name: 'Śikhariṇī',
    deva: 'शिखरिणी',
    telugu: 'శిఖరిణి',
    ganaFormula: 'य म न स भ ल ग',
    yati: [6],
    moods: ['devotional', 'pathos', 'aphoristic'],
    laksana: 'रसै रुद्रैश्छिन्ना यमनसभलागः शिखरिणी ।',
    description: 'Majestic 17-syllable meter (Saundaryalaharī, Śivamahimna Stotram, Bhartṛhari). Rises steeply then cascades after yati at 6.',
    example: [
      'शिवः शक्त्या युक्तो यदि भवति शक्तः प्रभवितुं',
      'न चेदेवं देवो न खलु कुशलः स्पन्दितुमपि ।',
      'अतस्त्वामाराध्यां हरिहरविरिञ्चादिभिरपि',
      'प्रणन्तुं स्तोतुं वा कथमकृतपुण्यः प्रभवति ॥'
    ]
  }),
  makeSamavrtta({
    id: 'mandakranta',
    name: 'Mandākrāntā',
    deva: 'मन्दाक्रान्ता',
    telugu: 'మందాక్రాంత',
    ganaFormula: 'म भ न त त ग ग',
    yati: [4, 10],
    moods: ['pathos', 'lyrical'],
    laksana: 'मन्दाक्रान्ता जलधिषडगैर्म्भौ नतौ ताद्गुरू चेत् ।',
    description: '"Slow-stepping" — Kālidāsa’s immortal Meghadūta meter (17 syllables, yatis at 4 and 10). Ideal for longing, rain clouds, and solemn reflection.',
    example: [
      'कश्चित्कान्ताविरहगुरुणा स्वाधिकारात्प्रमत्तः',
      'शापेनास्तङ्गमितमहिमा वर्षभोग्येण भर्तुः ।',
      'यक्षश्चक्रे जनकतनयास्नानपुण्योदकेषु',
      'स्निग्धच्छायातरुषु वसतिं रामगिर्याश्रमेषु ॥'
    ]
  }),
  makeSamavrtta({
    id: 'prthvi',
    name: 'Pṛthvī',
    deva: 'पृथ्वी',
    telugu: 'పృథ్వి',
    ganaFormula: 'ज स ज स य ल ग',
    yati: [8],
    moods: ['aphoristic', 'lyrical', 'pathos'],
    laksana: 'जसौ जसयला वसुग्रहयतिश्च पृथ्वी गुरुः ।',
    description: 'Grounded, eloquent 17-syllable meter with yati at 8; much used in Bhartṛhari’s Nītiśataka and classical drama.',
    example: [
      'लभेत सिकतासु तैलमपि यत्नतः पीडयन्',
      'पिबेच्च मृगतृष्णिकासु सलिलं पिपासार्दितः ।',
      'कदाचिदपि पर्यटञ्शशविषाणमासादयेत्',
      'न तु प्रतिनिविष्टमूर्खजनचित्तमाराधयेत् ॥'
    ]
  }),
  makeSamavrtta({
    id: 'harini',
    name: 'Hariṇī',
    deva: 'हरिणी',
    telugu: 'హరిణి',
    ganaFormula: 'न स म र स ल ग',
    yati: [6, 10],
    moods: ['lyrical', 'swift', 'pathos'],
    laksana: 'नसमरसला गः षड्वेदैर्हयैर्हरिणी मता ।',
    description: '"Gazelle-like" — 17-syllable meter bounding forward on five quick Laghus with graceful pauses at 6 and 10.',
    example: [
      'न च खलु वयो यौवनं वा स्थिरं भुवि कस्यचित्'
    ]
  }),

  // -------------------------------------------------------------------------
  // 19–21 SYLLABLE GRAND VṚTTAS & TELUGU-SANSKRIT CLASSICS
  // -------------------------------------------------------------------------
  makeSamavrtta({
    id: 'shardulavikridita',
    name: 'Śārdūlavikrīḍita',
    deva: 'शार्दूलविक्रीडितम्',
    telugu: 'శార్దూలవిక్రీడితము',
    ganaFormula: 'म स ज स त त ग',
    yati: [12],
    moods: ['heroic', 'devotional', 'aphoristic', 'lyrical'],
    laksana: 'सूर्याश्वैर्मसजास्तताः सगुरवः शार्दूलविक्रीडितम् ।',
    description: '"Tiger’s Play" — the regal 19-syllable king of Sanskrit and Telugu vṛttas (yati at 12). Unmatched for grandeur, praise, and dramatic power.',
    example: [
      'या कुन्देन्दुतुषारहारधवला या शुभ्रवस्त्रावृता',
      'या वीणावरदण्डमण्डितकरा या श्वेतपद्मासना ।',
      'या ब्रह्माच्युतशङ्करप्रभृतिभिर्देवैः सदा पूजिता',
      'सा मां पातु सरस्वती भगवती निःशेषजाड्यापहा ॥'
    ]
  }),
  makeSamavrtta({
    id: 'sragdhara',
    name: 'Sragdharā',
    deva: 'स्रग्धरा',
    telugu: 'స్రగ్ధర',
    ganaFormula: 'म र भ न य य य',
    yati: [7, 14],
    moods: ['devotional', 'heroic'],
    laksana: 'म्रभ्नैर्यानां त्रयेण त्रिमुनियतियुता स्रग्धरा कीर्तितेयम् ।',
    description: '"Garland-bearer" — monumental 21-syllable meter with three symmetrical 7-syllable phrases (yatis at 7 and 14). Celebrated in Abhijñānaśākuntala’s opening nāndī.',
    example: [
      'या सृष्टिः स्रष्टुराद्या वहति विधिहुतं या हविर्या च होत्री',
      'ये द्वे कालं विधत्तः श्रुतिविषयगुणा या स्थिता व्याप्य विश्वम् ।',
      'यामाहुः सर्वबीजप्रकृतिरिति यया प्राणिनः प्राणवन्तः',
      'प्रत्यक्षाभिः प्रपन्नस्तनुभिरवतु वस्ताभिरष्टाभिरीशः ॥'
    ]
  }),
  makeSamavrtta({
    id: 'utpalamala',
    name: 'Utpalamālā',
    deva: 'उत्पलमाला',
    telugu: 'ఉత్పలమాల',
    category: 'telugu_classic',
    ganaFormula: 'भ र न भ भ र ल ग',
    yati: [10],
    moods: ['devotional', 'lyrical', 'heroic', 'narrative'],
    laksana: 'भरणभभरलग (20 akṣaras, yati at 10) — ఉత్పలమాల (భ ర న భ భ ర వ).',
    description: 'Beloved 20-syllable classical vṛtta shared across Sanskrit and Telugu Mahākāvyas (Nannaya, Potana, Tikkana), with caesura at the 10th syllable.',
    example: [
      'శ్రీరమణీయ రూప శుభ శీల గుణాకర లోకపాలకా'
    ]
  }),
  makeSamavrtta({
    id: 'campakamala',
    name: 'Campakamālā',
    deva: 'चम्पकमाला',
    telugu: 'చంపకమాల',
    category: 'telugu_classic',
    ganaFormula: 'न ज भ ज ज ज र',
    yati: [11],
    moods: ['devotional', 'lyrical', 'narrative'],
    laksana: 'नजभजजजर (21 akṣaras, yati at 11) — చంపకమాల (న జ భ జ జ జ ర).',
    description: 'Flowing 21-syllable Telugu-Sanskrit classical vṛtta opening with three light syllables (na-gaṇa) and yati at 11.',
    example: [
      'కమలదళాక్ష నీదు పద కంజములన్ మదిలోన నిల్పితిన్'
    ]
  }),
  makeSamavrtta({
    id: 'mattebhavikridita',
    name: 'Mattebhavikrīḍita',
    deva: 'मत्तेभविक्रीडितम्',
    telugu: 'మత్తేభవిక్రీడితము',
    category: 'telugu_classic',
    ganaFormula: 'स भ र न म य ल ग',
    yati: [14],
    moods: ['heroic', 'devotional', 'narrative'],
    laksana: 'सभरणमयलग (20 akṣaras, yati at 14) — మత్తేభము (స భ ర న మ య వ).',
    description: '"Play of the Rutting Elephant" — stately 20-syllable sibling of Śārdūlavikrīḍita, a pillar of classical Telugu & Sanskrit poetry.',
    example: [
      'సరసిజనాభ దేవ భవ సాగర తారక దీనబాంధవా'
    ]
  }),

  // -------------------------------------------------------------------------
  // ARDHASAMAVṚTTA
  // -------------------------------------------------------------------------
  makeArdhasama({
    id: 'puspitagra',
    name: 'Puṣpitāgrā',
    deva: 'पुष्पिताग्रा',
    telugu: 'పుష్పితాగ్ర',
    oddGanas: 'न न र य',
    evenGanas: 'न ज ज र ग',
    moods: ['lyrical', 'devotional'],
    laksana: 'अयुजि नयुगरेफतो यकारो युजि च नजौ जरगाश्च पुष्पिताग्रा ।',
    description: 'Elegant half-equal meter: odd pādas have 12 syllables (न न र य), even pādas have 13 syllables (न ज ज र ग). Used for auspicious finales and floral descriptions.',
    example: [
      'अथ मदनवधूरुपप्लवान्तं',
      'व्यसनकृशा परिपालयाम्बभूव ।',
      'शशिन इव दिवातनस्य लेखा',
      'किरणपरिक्षयधूसरा प्रदोषम् ॥'
    ]
  }),
  makeArdhasama({
    id: 'viyogini',
    name: 'Viyoginī (Sundarī)',
    deva: 'वियोगिनी (सुन्दरी)',
    telugu: 'వియోగిని',
    oddGanas: 'स स ज ग',
    evenGanas: 'स भ र ल ग',
    moods: ['pathos', 'lyrical'],
    laksana: 'विषमे ससजा गुरुः समे सभरालोऽथ गुरुर्वियोगिनी ।',
    description: 'Poignant half-equal meter (10 syllables odd, 11 syllables even), famed for Aja’s lament in Kālidāsa’s Raghuvaṁśa.',
    example: [
      'अयि जीवितनाथ जीवसि',
      'त्वमसि प्रेयसि दूरवर्तिनी ।'
    ]
  }),
  makeArdhasama({
    id: 'aparavaktra',
    name: 'Aparavaktra',
    deva: 'अपरवक्त्रम्',
    telugu: 'అపరవక్త్రము',
    oddGanas: 'न न र ल ग',
    evenGanas: 'न ज ज र',
    moods: ['narrative', 'lyrical'],
    laksana: 'अयुजि ननरला गुरुः समे तदपरवक्त्रमिदं नजौ जरौ ।',
    description: 'Crisp half-equal meter (11 syllables odd, 12 syllables even) often used to conclude cantos in mahākāvyas.',
    example: [
      'तदपरवक्त्रमिदं नजौ जरौ'
    ]
  }),

  // -------------------------------------------------------------------------
  // MĀTRĀVṚTTA (MORAIC METERS)
  // -------------------------------------------------------------------------
  {
    id: 'arya',
    name: 'Āryā',
    deva: 'आर्या',
    telugu: 'ఆర్య',
    type: 'matravrtta',
    category: 'matravrtta',
    syllablesPerPada: '12+18 / 12+15 mātrās',
    targetMatras: [12, 18, 12, 15],
    patterns: [],
    ganaFormula: '12 + 18 + 12 + 15 मात्राः (विषमगणाः न ज-गणाः)',
    yati: [],
    moods: ['aphoristic', 'narrative', 'devotional'],
    laksana: 'यस्याः पादे प्रथमे द्वादश मात्रास्तथा तृतीयेऽपि । अष्टादश द्वितीये चतुर्थके पञ्चदश सार्या ॥',
    description: 'Premier moraic (mātrā-based) meter: 12 mātrās in pādas 1 & 3, 18 in pāda 2, 15 in pāda 4 (total 57 mātrās). Classic in Sāṅkhya-kārikā, Āryabhaṭīya, and Mūkapañcaśatī.',
    example: [
      'यस्याः पादे प्रथमे',
      'द्वादश मात्रास्तथा तृतीयेऽपि ।',
      'अष्टादश द्वितीये',
      'चतुर्थके पञ्चदश सार्या ॥'
    ]
  },
  {
    id: 'giti',
    name: 'Gīti',
    deva: 'गीतिः',
    telugu: 'గీతి',
    type: 'matravrtta',
    category: 'matravrtta',
    syllablesPerPada: '12+18 / 12+18 mātrās',
    targetMatras: [12, 18, 12, 18],
    patterns: [],
    ganaFormula: '12 + 18 + 12 + 18 मात्राः',
    yati: [],
    moods: ['lyrical', 'devotional', 'aphoristic'],
    laksana: 'आर्यापूर्वार्धसमं द्वितीयमपि भवति यत्र सा गीतिः ।',
    description: 'Symmetrical sister of Āryā where both halves carry 12 + 18 = 30 mātrās (60 mātrās total).',
    example: [
      'आर्यापूर्वार्धसमं',
      'द्वितीयमपि भवति यत्र सा गीतिः ।'
    ]
  }
];

export function getChandasById(id, customChandas = null) {
  if (id === 'custom' && customChandas) return customChandas;
  return CHANDAS_DB.find(c => c.id === id) || CHANDAS_DB[0];
}

/**
 * Create a custom Chandas definition from user input (G/L pattern or gaṇa formula).
 */
export function buildCustomChandas({ name = 'Custom Chandas', patternInput = 'GGLGGLLGLGG', yatiInput = '' }) {
  const cleaned = patternInput.trim();
  let pat = '';
  if (/^[GLX\s\-–|]+$/i.test(cleaned)) {
    pat = cleaned.toUpperCase().replace(/[^GLX]/g, '');
  } else {
    pat = ganasToPattern(cleaned);
  }
  if (!pat) pat = 'GGLGGLLGLGG';

  const yati = yatiInput
    .split(/[,\s]+/)
    .map(n => parseInt(n, 10))
    .filter(n => !Number.isNaN(n) && n > 0 && n < pat.length);

  const ganas = patternToGanas(pat).map(g => g.name).join(' ');

  return {
    id: 'custom',
    name: name || 'Custom Chandas',
    deva: name || 'स्वच्छन्दः',
    telugu: name || 'స్వచ్ఛందస్సు',
    type: 'samavrtta',
    category: 'custom',
    syllablesPerPada: pat.length,
    patterns: [pat, pat, pat, pat],
    ganaFormula: ganas,
    yati,
    moods: [],
    laksana: `Custom pattern (${pat.length} syllables): ${ganas}`,
    description: 'User-defined custom Guru-Laghu template.',
    example: []
  };
}

// ---------------------------------------------------------------------------
// Anuṣṭubh (Śloka) Detailed Verifier
// ---------------------------------------------------------------------------
function verifyAnustubhPada(scanned, padaIndex, allowPadanta = true) {
  const isOdd = padaIndex % 2 === 0; // 0, 2 -> odd pāda (1st, 3rd)
  const syls = scanned.syllables;
  const pat = scanned.pattern;
  const expected = isOdd ? 'XXXXLGGX' : 'XXXXLGLX';
  const notes = [];
  let vipulaName = null;

  const slots = [];
  for (let i = 0; i < 8; i++) {
    const exp = expected[i];
    const s = syls[i] || null;
    if (!s) {
      slots.push({ index: i, expected: exp, actual: null, status: 'empty', syllable: null });
      continue;
    }
    let status = 'match';
    if (exp !== 'X' && s.weight !== exp) {
      status = 'mismatch';
    }
    slots.push({ index: i, expected: exp, actual: s.weight, status, syllable: s });
  }

  // Extra syllables beyond 8
  for (let i = 8; i < syls.length; i++) {
    slots.push({ index: i, expected: null, actual: syls[i].weight, status: 'extra', syllable: syls[i] });
  }

  // Check classical Anuṣṭubh Pathyā / Vipulā rules when >= 7 syllables exist
  if (syls.length >= 7) {
    const s234 = pat.slice(1, 4);
    const s567 = pat.slice(4, 7);

    // Syllables 2-3-4 cannot be na-gaṇa (LLL) or sa-gaṇa (LLG) in even pādas, nor ja-gaṇa (LGL) in general
    if (s234 === 'LLL') {
      notes.push('Syllables 2–4 form na-gaṇa (⏑⏑⏑), traditionally avoided in Anuṣṭubh.');
      slots[1].status = 'warn'; slots[2].status = 'warn'; slots[3].status = 'warn';
    } else if (s234 === 'LGL' && !isOdd) {
      notes.push('Syllables 2–4 form ja-gaṇa (⏑—⏑), traditionally avoided in even pādas.');
      slots[1].status = 'warn'; slots[2].status = 'warn'; slots[3].status = 'warn';
    }

    if (isOdd) {
      if (s567 === 'LGG') {
        vipulaName = 'Pathyā (पथ्या)';
        slots[4].status = 'match'; slots[5].status = 'match'; slots[6].status = 'match';
      } else if (s567 === 'LLL') {
        vipulaName = 'Na-vipulā (न-विपुला)';
        slots[4].status = 'alt'; slots[5].status = 'alt'; slots[6].status = 'alt';
        notes.push('Valid Na-vipulā cadence (⏑⏑⏑ on syllables 5–7).');
      } else if (s567 === 'GLL') {
        vipulaName = 'Bha-vipulā (भ-विपुला)';
        slots[4].status = 'alt'; slots[5].status = 'alt'; slots[6].status = 'alt';
        notes.push('Valid Bha-vipulā cadence (—⏑⏑ on syllables 5–7).');
      } else if (s567 === 'GLG') {
        vipulaName = 'Ra-vipulā (र-विपुला)';
        slots[4].status = 'alt'; slots[5].status = 'alt'; slots[6].status = 'alt';
        notes.push('Valid Ra-vipulā cadence (—⏑— on syllables 5–7).');
      } else if (s567 === 'GGG') {
        vipulaName = 'Ma-vipulā (म-विपुला)';
        slots[4].status = 'alt'; slots[5].status = 'alt'; slots[6].status = 'alt';
        notes.push('Valid Ma-vipulā cadence (——— on syllables 5–7).');
      } else {
        notes.push(`Syllables 5–7 are ${s567.replace(/G/g, '—').replace(/L/g, '⏑')}; odd pāda expects ⏑—— (Pathyā) or a valid Vipulā.`);
      }
    } else {
      if (s567 === 'LGL') {
        vipulaName = 'Pathyā (पथ्या)';
        slots[4].status = 'match'; slots[5].status = 'match'; slots[6].status = 'match';
      } else {
        notes.push(`Even pāda syllables 5–7 must be ⏑—⏑ (ja-gaṇa), got ${s567.replace(/G/g, '—').replace(/L/g, '⏑')}.`);
      }
    }
  }

  // Final syllable 8: in even pādas traditionally Guru (or pādānta-guru)
  if (syls.length >= 8 && !isOdd && syls[7].weight === 'L' && allowPadanta) {
    slots[7].status = 'alt';
    slots[7].note = 'Pādānta-guru (final short vowel counts as Guru)';
  }

  const hasErrors = slots.some(s => s.status === 'mismatch' || s.status === 'extra');
  const isComplete = syls.length === 8;
  const isValid = isComplete && !hasErrors;

  return {
    padaIndex,
    scanned,
    expectedPattern: expected,
    slots,
    isEmpty: syls.length === 0,
    isComplete,
    isValid,
    hasErrors,
    vipulaName,
    notes,
    remainingPattern: isComplete ? '' : expected.slice(syls.length),
    yati: []
  };
}

// ---------------------------------------------------------------------------
// Mātrāvṛtta (Āryā / Gīti) Verifier
// ---------------------------------------------------------------------------
function verifyMatravrttaPada(scanned, chandas, padaIndex) {
  const target = chandas.targetMatras[padaIndex % 4];
  const actual = scanned.matras;
  const syls = scanned.syllables;
  const notes = [];

  // Check 4-mātrā gaṇas for Āryā/Gīti (odd gaṇas must not be ja-gaṇa LGL)
  let acc = 0;
  let ganaIdx = 1;
  let curGana = '';
  let jaViolation = false;
  for (const s of syls) {
    acc += s.matra;
    curGana += s.weight;
    if (acc === 4) {
      if (ganaIdx % 2 === 1 && curGana === 'LGL') {
        jaViolation = true;
        notes.push(`Mātrā-gaṇa ${ganaIdx} is ⏑—⏑ (ja-gaṇa), prohibited in odd gaṇas of ${chandas.name}.`);
      }
      acc = 0;
      curGana = '';
      ganaIdx++;
    } else if (acc > 4) {
      notes.push(`Syllable "${s.text}" straddles a 4-mātrā gaṇa boundary.`);
      acc -= 4;
      curGana = s.weight;
      ganaIdx++;
    }
  }

  const diff = actual - target;
  if (syls.length > 0 && diff < 0) {
    notes.push(`Need ${-diff} more mātrā${-diff === 1 ? '' : 's'} (have ${actual}/${target}).`);
  } else if (diff > 0) {
    notes.push(`Exceeds target by ${diff} mātrā${diff === 1 ? '' : 's'} (have ${actual}/${target}).`);
  }

  const slots = syls.map((s, i) => ({
    index: i,
    expected: null,
    actual: s.weight,
    status: actual > target ? 'extra' : (jaViolation ? 'warn' : 'match'),
    syllable: s
  }));

  const isComplete = actual === target;
  const isValid = isComplete && !jaViolation;

  return {
    padaIndex,
    scanned,
    expectedPattern: '',
    targetMatras: target,
    actualMatras: actual,
    slots,
    isEmpty: syls.length === 0,
    isComplete,
    isValid,
    hasErrors: actual > target || jaViolation,
    notes,
    remainingMatras: Math.max(0, target - actual),
    remainingPattern: '',
    yati: []
  };
}

// ---------------------------------------------------------------------------
// Akṣaravṛtta (Samavṛtta / Ardhasamavṛtta / Upajāti / Custom) Verifier
// ---------------------------------------------------------------------------
function verifyVrttaPada(scanned, chandas, padaIndex, allowPadanta = true) {
  const expected = chandas.patterns[padaIndex % chandas.patterns.length];
  const syls = scanned.syllables;
  const yati = chandas.yatiPerPada ? chandas.yatiPerPada[padaIndex % 4] : (chandas.yati || []);
  const notes = [];
  const slots = [];

  for (let i = 0; i < expected.length; i++) {
    const exp = expected[i];
    const s = syls[i] || null;
    if (!s) {
      slots.push({ index: i, expected: exp, actual: null, status: 'empty', syllable: null });
      continue;
    }
    const isLastSlot = i === expected.length - 1;
    let status = 'match';
    let note = null;

    if (exp === 'X') {
      status = 'match';
    } else if (s.weight === exp) {
      status = 'match';
    } else if (isLastSlot && exp === 'G' && s.weight === 'L' && allowPadanta) {
      status = 'alt';
      note = 'Pādānta-guru (optional final lengthening)';
    } else {
      status = 'mismatch';
      const expName = exp === 'G' ? 'Guru (—)' : 'Laghu (⏑)';
      const actName = s.weight === 'G' ? 'Guru (—)' : 'Laghu (⏑)';
      note = `Syllable ${i + 1} (${s.text}): expected ${expName}, got ${actName} (${s.reason}).`;
      notes.push(note);
    }

    slots.push({ index: i, expected: exp, actual: s.weight, status, syllable: s, note });
  }

  for (let i = expected.length; i < syls.length; i++) {
    slots.push({
      index: i,
      expected: null,
      actual: syls[i].weight,
      status: 'extra',
      syllable: syls[i],
      note: `Extra syllable "${syls[i].text}" beyond ${expected.length}.`
    });
  }
  if (syls.length > expected.length) {
    notes.push(`Too many syllables: ${syls.length} found, ${expected.length} required.`);
  }

  // Check yati (caesura) advisory: ideally a word boundary occurs right at yati index
  if (yati.length > 0 && syls.length > 0) {
    for (const y of yati) {
      if (syls.length > y && !syls[y].wordStart) {
        notes.push(`Yati advisory at syllable ${y}: classical caesura prefers a word break before "${syls[y].text}".`);
      }
    }
  }

  const hasErrors = slots.some(s => s.status === 'mismatch' || s.status === 'extra');
  const isComplete = syls.length === expected.length;
  const isValid = isComplete && !hasErrors;

  return {
    padaIndex,
    scanned,
    expectedPattern: expected,
    slots,
    isEmpty: syls.length === 0,
    isComplete,
    isValid,
    hasErrors,
    notes,
    remainingPattern: syls.length < expected.length ? expected.slice(syls.length) : '',
    yati
  };
}

export function getChandasPadaCount(chandas) {
  if (!chandas) return 4;
  if (chandas.type === 'matravrtta') return (chandas.targetMatras || []).length || 4;
  return (chandas.patterns || []).length || 4;
}

/**
 * Verify an entire stanza (array of pāda strings) against a Chandas definition.
 */
export function verifyStanza(padas, chandas, { sourceScript = 'auto', displayScript = null, allowPadanta = true } = {}) {
  const padaCount = getChandasPadaCount(chandas);
  const activePadas = Array.from({ length: padaCount }, (_, i) => padas[i] || '');

  const results = activePadas.map((line, idx) => {
    const scanned = scanPada(line, sourceScript, displayScript);
    if (chandas.type === 'anustubh') {
      return verifyAnustubhPada(scanned, idx, allowPadanta);
    }
    if (chandas.type === 'matravrtta') {
      return verifyMatravrttaPada(scanned, chandas, idx);
    }
    return verifyVrttaPada(scanned, chandas, idx, allowPadanta);
  });

  const nonEmpty = results.filter(r => !r.isEmpty);
  const validCount = results.filter(r => r.isValid).length;
  const errorCount = results.filter(r => r.hasErrors).length;

  let overallStatus = 'empty';
  if (nonEmpty.length > 0) {
    if (validCount === results.length) overallStatus = 'valid';
    else if (errorCount > 0) overallStatus = 'invalid';
    else overallStatus = 'in_progress';
  }

  return {
    chandas,
    padas: results,
    overallStatus,
    validCount,
    totalPadas: results.length,
    nonEmptyCount: nonEmpty.length
  };
}

/**
 * Auto-detect the closest matching Chandas for given stanza lines!
 * Returns top ranked matches with similarity score (0..100).
 */
export function detectChandas(padas, { sourceScript = 'auto', allowPadanta = true } = {}) {
  const nonEmpty = padas.map((p, idx) => ({ text: p.trim(), idx })).filter(x => x.text.length > 0);
  if (nonEmpty.length === 0) return [];

  const scannedList = nonEmpty.map(x => ({
    idx: x.idx,
    scanned: scanPada(x.text, sourceScript)
  }));

  const scores = CHANDAS_DB.map(chandas => {
    let totalScore = 0;
    let totalWeight = 0;

    for (const { idx, scanned } of scannedList) {
      if (chandas.type === 'anustubh') {
        const res = verifyAnustubhPada(scanned, idx, allowPadanta);
        const lenDiff = Math.abs(scanned.syllables.length - 8);
        let s = Math.max(0, 1 - lenDiff * 0.25);
        if (res.isValid) s = 1;
        else if (res.hasErrors) s *= 0.5;
        totalScore += s;
        totalWeight += 1;
      } else if (chandas.type === 'matravrtta') {
        const res = verifyMatravrttaPada(scanned, chandas, idx);
        const target = chandas.targetMatras[idx % 4];
        const diff = Math.abs(scanned.matras - target);
        let s = Math.max(0, 1 - diff / target);
        if (res.hasErrors) s *= 0.7;
        totalScore += s * 0.85; // slightly prefer exact akṣaravṛtta when tied
        totalWeight += 1;
      } else {
        const exp = chandas.patterns[idx % chandas.patterns.length];
        const pat = scanned.pattern;
        const maxLen = Math.max(exp.length, pat.length);
        let matches = 0;
        for (let i = 0; i < Math.min(exp.length, pat.length); i++) {
          const isLast = i === exp.length - 1 && pat.length === exp.length;
          if (exp[i] === 'X' || exp[i] === pat[i] || (isLast && exp[i] === 'G' && pat[i] === 'L' && allowPadanta)) {
            matches++;
          }
        }
        // Length closeness + positional match
        const lenPenalty = Math.abs(exp.length - pat.length) * 0.6;
        const s = Math.max(0, (matches - lenPenalty) / maxLen);
        totalScore += s;
        totalWeight += 1;
      }
    }

    const pct = totalWeight > 0 ? Math.round((totalScore / totalWeight) * 100) : 0;
    return { chandas, score: pct };
  });

  return scores
    .filter(x => x.score >= 35)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
}
