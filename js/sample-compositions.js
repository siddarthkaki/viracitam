/**
 * Viracitam — Preloaded Classic Example Compositions
 * Demonstrates Devanagari, IAST, Telugu Lipi, and diverse Chandas meters.
 */

export const SAMPLE_COMPOSITIONS = [
  {
    id: 'sample-saraswati',
    title: 'सरस्वती वन्दना (Sarasvatī Vandanā)',
    author: 'Traditional',
    notes: 'Classic 19-syllable Śārdūlavikrīḍita invocation to Goddess Sarasvatī — notice the yati (caesura) at syllable 12 in every pāda.',
    script: 'devanagari',
    stanzas: [
      {
        id: 'st-1',
        chandasId: 'shardulavikridita',
        padas: [
          'या कुन्देन्दुतुषारहारधवला या शुभ्रवस्त्रावृता',
          'या वीणावरदण्डमण्डितकरा या श्वेतपद्मासना ।',
          'या ब्रह्माच्युतशङ्करप्रभृतिभिर्देवैः सदा पूजिता',
          'सा मां पातु सरस्वती भगवती निःशेषजाड्यापहा ॥'
        ],
        meaning: 'May Goddess Sarasvatī — fair as jasmine, moon, and snow-garland, clad in pure white, holding the splendid vīṇā, seated on a white lotus, ever worshipped by Brahmā, Viṣṇu, and Śiva — protect me and dispel all dullness.'
      }
    ]
  },
  {
    id: 'sample-meghaduta',
    title: 'मेघदूतम् — प्रथमः श्लोकः (Meghadūta v.1)',
    author: 'Mahākavi Kālidāsa',
    notes: 'Mandākrāntā (17 syllables, yatis at 4 and 10) — the signature meter of longing and rainclouds.',
    script: 'devanagari',
    stanzas: [
      {
        id: 'st-1',
        chandasId: 'mandakranta',
        padas: [
          'कश्चित्कान्ताविरहगुरुणा स्वाधिकारात्प्रमत्तः',
          'शापेनास्तङ्गमितमहिमा वर्षभोग्येण भर्तुः ।',
          'यक्षश्चक्रे जनकतनयास्नानपुण्योदकेषु',
          'स्निग्धच्छायातरुषु वसतिं रामगिर्याश्रमेषु ॥'
        ],
        meaning: 'A certain Yakṣa, remiss in his duty and stripped of glory for a year by his master’s curse, made his abode in the shady groves of Rāmagiri, whose waters were hallowed by Sītā’s bathing.'
      }
    ]
  },
  {
    id: 'sample-bhartrhari',
    title: 'धीरप्रशंसा (Steadfastness of the Wise)',
    author: 'Bhartṛhari (Nītiśataka)',
    notes: 'Vasantatilakā (14 syllables: त भ ज ज ग ग) in IAST script.',
    script: 'iast',
    stanzas: [
      {
        id: 'st-1',
        chandasId: 'vasantatilaka',
        padas: [
          'nindantu nītinipuṇā yadi vā stuvantu',
          'lakṣmīḥ samāviśatu gacchatu vā yatheṣṭam ।',
          'adyaiva vā maraṇamastu yugāntare vā',
          'nyāyyātpathaḥ pravicalanti padaṃ na dhīrāḥ ॥'
        ],
        meaning: 'Let experts in policy praise or blame; let Fortune enter or depart at will; let death come today or after an age — the steadfast never stray a single step from the righteous path.'
      }
    ]
  },
  {
    id: 'sample-ganesha-anustubh',
    title: 'गणेशप्रार्थना (Gaṇeśa Prārthanā)',
    author: 'Traditional',
    notes: 'Anuṣṭubh (Śloka) — 8 syllables per pāda with canonical Pathyā cadence.',
    script: 'devanagari',
    stanzas: [
      {
        id: 'st-1',
        chandasId: 'anustubh',
        padas: [
          'वक्रतुण्ड महाकाय',
          'सूर्यकोटि समप्रभ ।',
          'निर्विघ्नं कुरु मे देव',
          'सर्वकार्येषु सर्वदा ॥'
        ],
        meaning: 'O curved-trunked, mighty-bodied Lord of the radiance of ten million suns, make all my undertakings ever free from obstacles.'
      }
    ]
  },
  {
    id: 'sample-telugu-utpalamala',
    title: 'ఉత్పలమాల — విష్ణుస్తుతి (Telugu Lipi Vṛtta)',
    author: 'Classical Sanskrit-Telugu Style',
    notes: 'Utpalamālā (20 syllables: భ ర న భ భ ర ల గ, yati at 10) composed in Telugu lipi.',
    script: 'telugu',
    stanzas: [
      {
        id: 'st-1',
        chandasId: 'utpalamala',
        padas: [
          'శ్రీరమణీయ రూప శుభ శీల గుణాకర లోకపాలకా',
          'నీరజనేత్ర నిత్య నిజ నిర్మల చిన్మయ దివ్యనాయకా ।',
          'వారిధిశాయి వేదనుత వాసవవందిత దీనరక్షకా',
          'తారకనామ దేవ హరి తాపము బాపుము నాదు మానసా ॥'
        ],
        meaning: 'O Lord of radiant beauty, ocean of virtues, lotus-eyed, eternal, resting on the ocean, worshipped by the Vedas — dispel the sorrow of my heart.'
      }
    ]
  },
  {
    id: 'sample-bhajan-acyutam',
    title: 'शिवभजनम् (Śiva Bhajan to Acyutaṁ Keśavam Tune)',
    author: 'Viracitam Bhajan Example',
    notes: 'Original Sanskrit Śiva bhajan lyrics composed to the popular "Acyutaṁ Keśavam" bhajan dhun (Keherwa 8-beat tāla) — matches melodic mātrās & singability without strict classical chandas.',
    script: 'devanagari',
    stanzas: [
      {
        id: 'st-1',
        mode: 'bhajan',
        chandasId: 'anustubh',
        bhajanTuneId: 'acyutam-keshavam',
        bhajanTalaId: 'keherwa',
        bhajanFlexMode: 'singable',
        padas: ['', '', '', ''],
        bhajanLines: [
          { section: 'Pallavi 1', ref: 'अच्युतं केशवं कृष्णदामोदरं', lyric: 'शङ्करं शशिनं नीलकण्ठं विभुं' },
          { section: 'Pallavi 2', ref: 'राम नारायणं जानकीवल्लभम्', lyric: 'शूलिनं पावनं पार्वतीवल्लभम्' },
          { section: 'Caraṇam 1', ref: 'कः वदति भगवान् न आगच्छति', lyric: 'यः स्मरति गिरिशं सदा भक्तिमान्' },
          { section: 'Caraṇam 2', ref: 'भक्तमीरा यथा न आह्वयति', lyric: 'नित्यमभयं ददाति शङ्करः' }
        ],
        meaning: 'I adore Śaṅkara, moon-crested, blue-throated, all-pervading, trident-bearing, pure, beloved of Pārvatī; in the heart of whoever remembers the Lord of the mountain with devotion, the compassionate One ever dwells.'
      }
    ]
  }
];
