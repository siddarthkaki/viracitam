/**
 * Viracitam — Kriyāpadāni (क्रियापदानि): Classical Poetic Verbs & Dhātupāṭha Reference
 *
 * Derived from Pāṇini's Dhātupāṭha (c. 5th–4th c. BCE, Public Domain) and
 * Bhaṭṭamalla's Ākhyātacandrikā (c. 12th c. CE, Public Domain).
 * Original compilation & English glosses authored for Viracitam under the MIT License.
 */

import { fromSlp1, toSlp1 } from './translit.js';
import { getWordProsody, normalizeMeterPattern } from './prosody.js';
import { matchWordToPattern } from './amarakosha-db.js';

function stripDiacritics(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function fuzzyPhonetic(str) {
  return stripDiacritics(str)
    .replace(/shh|sh/g, 's')
    .replace(/chh|ch/g, 'c')
    .replace(/aa/g, 'a')
    .replace(/ee|ii/g, 'i')
    .replace(/oo|uu/g, 'u')
    .replace(/ri(?=[sntdv])/g, 'r');
}

// Each verb entry: [slp_form, dhatu_deva, lakara_tag, meaning_note]
const RAW_KRIYAPADA_GROUPS = [
  {
    id: 'v-bow',
    concept: 'Bow / Salute / Adore / Worship',
    deva: 'नमनम् • वन्दनम्',
    dhatus: 'नम्, वन्द्, भज्, अर्च्, पूज्, प्र-पद्',
    tags: ['bow', 'salute', 'worship', 'adore', 'pray', 'refuge', 'namami', 'vande', 'bhaje', 'pranama'],
    source: 'Dhātupāṭha (Bhvādi / Curādi) • Ākhyātacandrikā',
    verbs: [
      ['namAmi', 'नम्', 'लट् 1sg', 'I bow'],
      ['praRamAmi', 'प्र-नम्', 'लट् 1sg', 'I bow humbly'],
      ['vande', 'वन्द्', 'लट् 1sg', 'I salute'],
      ['Baje', 'भज्', 'लट् 1sg', 'I adore / serve'],
      ['BajAmi', 'भज्', 'लट् 1sg', 'I worship'],
      ['namAmaH', 'नम्', 'लट् 1pl', 'we bow'],
      ['namati', 'नम्', 'लट् 3sg', 'bows'],
      ['praRamati', 'प्र-नम्', 'लट् 3sg', 'bows down'],
      ['arcAmi', 'अर्च्', 'लट् 1sg', 'I worship'],
      ['pUjayAmi', 'पूज्', 'लट् 1sg', 'I venerate'],
      ['prapadye', 'प्र-पद्', 'लट् 1sg', 'I take refuge'],
      ['ASraye', 'आ-श्रि', 'लट् 1sg', 'I take shelter'],
      ['namata', 'नम्', 'लोट् 2pl', 'bow ye!'],
      ['Baja', 'भज्', 'लोट् 2sg', 'adore!'],
      ['nOmi', 'नु', 'लट् 1sg', 'I praise / bow']
    ]
  },
  {
    id: 'v-protect',
    concept: 'Protect / Guard / Save / Shelter',
    deva: 'रक्षणम् • पालनम्',
    dhatus: 'पा, रक्ष्, अव्, त्रै, पाल्',
    tags: ['protect', 'guard', 'save', 'shelter', 'preserve', 'patu', 'avatu', 'rakshatu', 'pahi'],
    source: 'Dhātupāṭha (Adādi / Bhvādi) • Ākhyātacandrikā',
    verbs: [
      ['pAtu', 'पा', 'लोट् 3sg', 'may (he/she) protect'],
      ['avatu', 'अव्', 'लोट् 3sg', 'may protect / favor'],
      ['rakzatu', 'रक्ष्', 'लोट् 3sg', 'may guard'],
      ['saMrakzatu', 'सम्-रक्ष्', 'लोट् 3sg', 'may fully protect'],
      ['pAlayatu', 'पाल्', 'लोट् 3sg', 'may cherish / protect'],
      ['trAyatAm', 'त्रै', 'लोट् 3sg', 'may save / rescue'],
      ['pAhi', 'पा', 'लोट् 2sg', 'protect!'],
      ['rakza', 'रक्ष्', 'लोट् 2sg', 'guard!'],
      ['ava', 'अव्', 'लोट् 2sg', 'protect / favor!'],
      ['trAyasva', 'त्रै', 'लोट् 2sg', 'save / rescue!'],
      ['pAlaya', 'पाल्', 'लोट् 2sg', 'protect!'],
      ['pAti', 'पा', 'लट् 3sg', 'protects'],
      ['rakzati', 'रक्ष्', 'लट् 3sg', 'guards'],
      ['gopAyatu', 'गुप्', 'लोट् 3sg', 'may shield']
    ]
  },
  {
    id: 'v-give',
    concept: 'Give / Grant / Bestow / Spread',
    deva: 'दानम् • वितरणम्',
    dhatus: 'दा, तन्, वि-तॄ, धा, दिश्',
    tags: ['give', 'grant', 'bestow', 'confer', 'spread', 'dadatu', 'dehi', 'tanotu', 'yachatu'],
    source: 'Dhātupāṭha (Juhotyādi / Tanādi)',
    verbs: [
      ['dadAtu', 'दा', 'लोट् 3sg', 'may grant'],
      ['pradadAtu', 'प्र-दा', 'लोट् 3sg', 'may bestow'],
      ['dehi', 'दा', 'लोट् 2sg', 'grant / give!'],
      ['pradehi', 'प्र-दा', 'लोट् 2sg', 'bestow!'],
      ['tanotu', 'तन्', 'लोट् 3sg', 'may extend / confer'],
      ['vitanotu', 'वि-तन्', 'लोट् 3sg', 'may spread / grant'],
      ['vitaratu', 'वि-तॄ', 'लोट् 3sg', 'may bestow'],
      ['daDAtu', 'धा', 'लोट् 3sg', 'may confer / hold'],
      ['yacCatu', 'दा (यच्छ्)', 'लोट् 3sg', 'may give'],
      ['diSatu', 'दिश्', 'लोट् 3sg', 'may grant / show'],
      ['dadAti', 'दा', 'लट् 3sg', 'gives'],
      ['dadAmi', 'दा', 'लट् 1sg', 'I offer / give'],
      ['arpayAmi', 'ऋ (णिच्)', 'लट् 1sg', 'I dedicate / offer']
    ]
  },
  {
    id: 'v-remove',
    concept: 'Remove / Dispel / Destroy / Cut',
    deva: 'हरणम् • नाशनम्',
    dhatus: 'हृ, नश्, हन्, छिद्, अप-नी',
    tags: ['remove', 'dispel', 'destroy', 'cut', 'end', 'haratu', 'nashayatu', 'hantu', 'hara'],
    source: 'Dhātupāṭha (Bhvādi / Adādi / Divādi)',
    verbs: [
      ['haratu', 'हृ', 'लोट् 3sg', 'may remove / dispel'],
      ['apaharatu', 'अप-हृ', 'लोट् 3sg', 'may take away'],
      ['hara', 'हृ', 'लोट् 2sg', 'dispel / take away!'],
      ['nASayatu', 'नश् (णिच्)', 'लोट् 3sg', 'may destroy'],
      ['vinASayatu', 'वि-नश्', 'लोट् 3sg', 'may utterly destroy'],
      ['hantu', 'हन्', 'लोट् 3sg', 'may slay / dispel'],
      ['nihantu', 'नि-हन्', 'लोट् 3sg', 'may strike down'],
      ['Cinattu', 'छिद्', 'लोट् 3sg', 'may sever'],
      ['apanayatu', 'अप-नी', 'लोट् 3sg', 'may lead away'],
      ['harati', 'हृ', 'लट् 3sg', 'dispels / captivates'],
      ['naSyatu', 'नश्', 'लोट् 3sg', 'may perish'],
      ['dahatu', 'दह्', 'लोट् 3sg', 'may burn away']
    ]
  },
  {
    id: 'v-shine',
    concept: 'Shine / Resplend / Glow / Adorn',
    deva: 'दीप्तिः • शोभा',
    dhatus: 'भा, राज्, दीप्, स्फुर्, लस्, शुभ्, चकास्',
    tags: ['shine', 'glow', 'radiate', 'gleam', 'adorn', 'bhati', 'rajate', 'shobhate', 'sphurati'],
    source: 'Dhātupāṭha (Adādi / Bhvādi) • Ākhyātacandrikā',
    verbs: [
      ['BAti', 'भा', 'लट् 3sg', 'shines'],
      ['viBAti', 'वि-भा', 'लट् 3sg', 'shines brightly'],
      ['praBAti', 'प्र-भा', 'लट् 3sg', 'radiates'],
      ['rAjate', 'राज्', 'लट् 3sg', 'shines / reigns'],
      ['virAjate', 'वि-राज्', 'लट् 3sg', 'shines resplendently'],
      ['dIpyate', 'दीप्', 'लट् 3sg', 'blazes / glows'],
      ['sPurati', 'स्फुर्', 'लट् 3sg', 'throbs / gleams'],
      ['lasati', 'लस्', 'लट् 3sg', 'shimmers / plays'],
      ['vilasati', 'वि-लस्', 'लट् 3sg', 'gleams gracefully'],
      ['SoBate', 'शुभ्', 'लट् 3sg', 'looks splendid'],
      ['cakAsti', 'चकास्', 'लट् 3sg', 'shines brilliantly'],
      ['dyotate', 'द्युत्', 'लट् 3sg', 'illuminates']
    ]
  },
  {
    id: 'v-praise',
    concept: 'Praise / Sing / Glorify / Chant',
    deva: 'स्तुतिः • गानम्',
    dhatus: 'स्तु, गै, कीर्त्, शंस्, वर्ण्',
    tags: ['praise', 'sing', 'chant', 'glorify', 'extol', 'staumi', 'gayami', 'kirtayami'],
    source: 'Dhātupāṭha (Adādi / Bhvādi / Curādi)',
    verbs: [
      ['stOmi', 'स्तु', 'लट् 1sg', 'I praise'],
      ['stumaH', 'स्तु', 'लट् 1pl', 'we praise'],
      ['gAyAmi', 'गै', 'लट् 1sg', 'I sing'],
      ['pragAyAmi', 'प्र-गै', 'लट् 1sg', 'I sing forth'],
      ['kIrtayAmi', 'कीर्त्', 'लट् 1sg', 'I glorify'],
      ['SaMsAmi', 'शंस्', 'लट् 1sg', 'I extol'],
      ['varRayAmi', 'वर्ण्', 'लट् 1sg', 'I describe / praise'],
      ['stUyate', 'स्तु (कर्मणि)', 'लट् 3sg', 'is praised'],
      ['gIyate', 'गै (कर्मणि)', 'लट् 3sg', 'is sung'],
      ['gAyati', 'गै', 'लट् 3sg', 'sings'],
      ['gAyata', 'गै', 'लोट् 2pl', 'sing ye!']
    ]
  },
  {
    id: 'v-remember',
    concept: 'Remember / Meditate / Contemplate',
    deva: 'स्मरणम् • ध्यानम्',
    dhatus: 'स्मृ, ध्यै, चिन्त्, मन्, भू (णिच्)',
    tags: ['remember', 'meditate', 'think', 'contemplate', 'smarami', 'dhyayami', 'chintayami'],
    source: 'Dhātupāṭha (Bhvādi / Curādi)',
    verbs: [
      ['smarAmi', 'स्मृ', 'लट् 1sg', 'I remember'],
      ['saMsmarAmi', 'सम्-स्मृ', 'लट् 1sg', 'I fondly recall'],
      ['DyAyAmi', 'ध्यै', 'लट् 1sg', 'I meditate upon'],
      ['cintayAmi', 'चिन्त्', 'लट् 1sg', 'I contemplate'],
      ['BAvayAmi', 'भू (णिच्)', 'लट् 1sg', 'I envision / meditate'],
      ['manye', 'मन्', 'लट् 1sg', 'I deem / consider'],
      ['smarati', 'स्मृ', 'लट् 3sg', 'remembers'],
      ['DyAyati', 'ध्यै', 'लट् 3sg', 'meditates'],
      ['smara', 'स्मृ', 'लोट् 2sg', 'remember!'],
      ['DyAya', 'ध्यै', 'लोट् 2sg', 'meditate!'],
      ['smaryate', 'स्मृ (कर्मणि)', 'लट् 3sg', 'is remembered']
    ]
  },
  {
    id: 'v-dwell',
    concept: 'Dwell / Stand / Abide / Rest',
    deva: 'निवासः • स्थितिः',
    dhatus: 'वस्, स्था, आस्, शी, वृत्',
    tags: ['dwell', 'live', 'abide', 'stand', 'rest', 'stay', 'vasati', 'tishthati', 'aste'],
    source: 'Dhātupāṭha (Bhvādi / Adādi)',
    verbs: [
      ['vasati', 'वस्', 'लट् 3sg', 'dwells'],
      ['nivasati', 'नि-वस्', 'लट् 3sg', 'resides'],
      ['vasatu', 'वस्', 'लोट् 3sg', 'may dwell'],
      ['tizWati', 'स्था', 'लट् 3sg', 'stands / abides'],
      ['tizWatu', 'स्था', 'लोट् 3sg', 'may abide'],
      ['aDitizWati', 'अधि-स्था', 'लट् 3sg', 'presides over'],
      ['Aste', 'आस्', 'लट् 3sg', 'sits / abides'],
      ['Sete', 'शी', 'लट् 3sg', 'reclines / rests'],
      ['vartate', 'वृत्', 'लट् 3sg', 'exists / abides'],
      ['vidyate', 'विद्', 'लट् 3sg', 'exists'],
      ['asti', 'अस्', 'लट् 3sg', 'is'],
      ['santi', 'अस्', 'लट् 3pl', 'are']
    ]
  },
  {
    id: 'v-become',
    concept: 'Be / Become / Flourish / Triumph',
    deva: 'भवनम् • जयः',
    dhatus: 'भू, अस्, जि, वृध्, एध्',
    tags: ['be', 'become', 'triumph', 'victory', 'flourish', 'grow', 'bhavatu', 'astu', 'jayati', 'jayatu'],
    source: 'Dhātupāṭha (Bhvādi / Adādi)',
    verbs: [
      ['Bavatu', 'भू', 'लोट् 3sg', 'may it be / become'],
      ['Bavati', 'भू', 'लट् 3sg', 'becomes / is'],
      ['Bavet', 'भू', 'विधिलिङ् 3sg', 'may / should be'],
      ['BUyAt', 'भू', 'आशीर्लिङ् 3sg', 'may it ever be'],
      ['astu', 'अस्', 'लोट् 3sg', 'let there be'],
      ['syAt', 'अस्', 'विधिलिङ् 3sg', 'may be'],
      ['jayati', 'जि', 'लट् 3sg', 'triumphs / is victorious'],
      ['vijayate', 'वि-जि', 'लट् 3sg', 'reigns victorious'],
      ['jayatu', 'जि', 'लोट् 3sg', 'may triumph!'],
      ['varDatAm', 'वृध्', 'लोट् 3sg', 'may flourish'],
      ['varDate', 'वृध्', 'लट् 3sg', 'grows / prospers'],
      ['eDate', 'एध्', 'लट् 3sg', 'prospers']
    ]
  },
  {
    id: 'v-speak',
    concept: 'Speak / Tell / Declare / Teach',
    deva: 'भाषणम् • कथनम्',
    dhatus: 'वद्, ब्रू, वच्, कथ्, भाष्, दिश्',
    tags: ['speak', 'say', 'tell', 'declare', 'teach', 'ask', 'vadati', 'braviti', 'uvacha', 'kathayati'],
    source: 'Dhātupāṭha (Bhvādi / Adādi / Curādi)',
    verbs: [
      ['vadati', 'वद्', 'लट् 3sg', 'speaks'],
      ['vadAmi', 'वद्', 'लट् 1sg', 'I speak / say'],
      ['vada', 'वद्', 'लोट् 2sg', 'speak!'],
      ['bravIti', 'ब्रू', 'लट् 3sg', 'declares / tells'],
      ['Aha', 'ब्रू', 'लिट् 3sg', 'said / declares'],
      ['uvAca', 'वच्', 'लिट् 3sg', 'spoke'],
      ['kaTayati', 'कथ्', 'लट् 3sg', 'narrates / tells'],
      ['BAzate', 'भाष्', 'लट् 3sg', 'speaks'],
      ['ucyate', 'वच् (कर्मणि)', 'लट् 3sg', 'is called / said'],
      ['upadiSati', 'उप-दिश्', 'लट् 3sg', 'teaches / instructs'],
      ['pfcCati', 'प्रच्छ्', 'लट् 3sg', 'asks']
    ]
  },
  {
    id: 'v-see-know',
    concept: 'See / Behold / Know / Realize',
    deva: 'दर्शनम् • ज्ञानम्',
    dhatus: 'दृश्, ईक्ष्, ज्ञा, विद्, बुध्',
    tags: ['see', 'behold', 'look', 'know', 'understand', 'realize', 'pashyati', 'janati', 'vetti'],
    source: 'Dhātupāṭha (Bhvādi / Kryādi / Adādi)',
    verbs: [
      ['paSyati', 'दृश्', 'लट् 3sg', 'sees / beholds'],
      ['paSyAmi', 'दृश्', 'लट् 1sg', 'I behold'],
      ['paSya', 'दृश्', 'लोट् 2sg', 'behold!'],
      ['Ikzate', 'ईक्ष्', 'लट् 3sg', 'gazes upon'],
      ['vIkzate', 'वि-ईक्ष्', 'लट् 3sg', 'beholds'],
      ['jAnAti', 'ज्ञा', 'लट् 3sg', 'knows'],
      ['jAnAmi', 'ज्ञा', 'लट् 1sg', 'I know'],
      ['vetti', 'विद्', 'लट् 3sg', 'knows'],
      ['veda', 'विद्', 'लट्/लिट्', 'knows / I know'],
      ['buDyate', 'बुध्', 'लट् 3sg', 'awakens / understands'],
      ['vindati', 'विद्', 'लट् 3sg', 'finds / realizes']
    ]
  },
  {
    id: 'v-go',
    concept: 'Go / Come / Move / Enter / Reach',
    deva: 'गमनम् • आगमनम्',
    dhatus: 'गम्, या, चर्, व्रज्, इ, चल्, विश्',
    tags: ['go', 'come', 'move', 'walk', 'enter', 'reach', 'gacchati', 'yati', 'charati', 'vrajati'],
    source: 'Dhātupāṭha (Bhvādi / Adādi / Tudādi)',
    verbs: [
      ['gacCati', 'गम्', 'लट् 3sg', 'goes'],
      ['gacCatu', 'गम्', 'लोट् 3sg', 'may go'],
      ['AgacCatu', 'आ-गम्', 'लोट् 3sg', 'may come'],
      ['yAti', 'या', 'लट् 3sg', 'goes / attains'],
      ['prayAti', 'प्र-या', 'लट् 3sg', 'moves forth'],
      ['carati', 'चर्', 'लट् 3sg', 'moves / wanders'],
      ['vicarati', 'वि-चर्', 'लट् 3sg', 'roams gracefully'],
      ['vrajati', 'व्रज्', 'लट् 3sg', 'proceeds / goes'],
      ['eti', 'इ', 'लट् 3sg', 'goes / attains'],
      ['calati', 'चल्', 'लट् 3sg', 'stirs / moves'],
      ['praviSati', 'प्र-विश्', 'लट् 3sg', 'enters'],
      ['samAyAti', 'सम्-आ-या', 'लट् 3sg', 'arrives']
    ]
  },
  {
    id: 'v-do-hold',
    concept: 'Do / Make / Perform / Hold / Bear',
    deva: 'करणम् • धारणम्',
    dhatus: 'कृ, धृ, भृ, वह्, वि-धा',
    tags: ['do', 'make', 'create', 'perform', 'hold', 'bear', 'carry', 'kuru', 'karotu', 'dhatte', 'vahati'],
    source: 'Dhātupāṭha (Tanādi / Juhotyādi / Bhvādi)',
    verbs: [
      ['kuru', 'कृ', 'लोट् 2sg', 'do / make!'],
      ['karotu', 'कृ', 'लोट् 3sg', 'may do / make'],
      ['karoti', 'कृ', 'लट् 3sg', 'does / creates'],
      ['karomi', 'कृ', 'लट् 1sg', 'I do / perform'],
      ['kuryAt', 'कृ', 'विधिलिङ् 3sg', 'may / should do'],
      ['viDatte', 'वि-धा', 'लट् 3sg', 'ordains / creates'],
      ['daDAti', 'धा', 'लट् 3sg', 'holds / bears'],
      ['DArayati', 'धृ', 'लट् 3sg', 'upholds / wears'],
      ['Datte', 'धा', 'लट् 3sg', 'bears / assumes'],
      ['vahati', 'वह्', 'लट् 3sg', 'carries / flows'],
      ['biBarti', 'भृ', 'लट् 3sg', 'sustains / bears'],
      ['Acarati', 'आ-चर्', 'लट् 3sg', 'practices']
    ]
  },
  {
    id: 'v-delight',
    concept: 'Delight / Rejoice / Be Gracious / Please',
    deva: 'प्रमोदः • प्रसादः',
    dhatus: 'रम्, मुद्, हृष्, तुष्, प्र-सद्, नन्द्',
    tags: ['delight', 'rejoice', 'happy', 'please', 'gracious', 'mercy', 'prasida', 'prasidatu', 'ramate', 'modate'],
    source: 'Dhātupāṭha (Bhvādi / Divādi)',
    verbs: [
      ['prasIda', 'प्र-सद्', 'लोट् 2sg', 'be gracious / pleased!'],
      ['prasIdatu', 'प्र-सद्', 'लोट् 3sg', 'may be gracious'],
      ['ramate', 'रम्', 'लट् 3sg', 'delights / sports'],
      ['modate', 'मुद्', 'लट् 3sg', 'rejoices'],
      ['pramodate', 'प्र-मुद्', 'लट् 3sg', 'rejoices deeply'],
      ['hfzyati', 'हृष्', 'लट् 3sg', 'thrills with joy'],
      ['tuzyati', 'तुष्', 'लट् 3sg', 'is pleased / content'],
      ['nandati', 'नन्द्', 'लट् 3sg', 'rejoices'],
      ['prIRAti', 'प्री', 'लट् 3sg', 'delights / pleases'],
      ['raYjayati', 'रञ्ज्', 'लट् 3sg', 'charms / delights']
    ]
  },
  {
    id: 'v-hear-obtain',
    concept: 'Hear / Drink / Obtain / Receive / Bloom / Flow',
    deva: 'श्रवणम् • प्राप्तिः • विकासः',
    dhatus: 'श्रु, पा, लभ्, प्र-आप्, वि-कस्, स्रु, वृष्',
    tags: ['hear', 'listen', 'drink', 'obtain', 'receive', 'bloom', 'flow', 'rain', 'shrunu', 'labhate', 'prapnoti'],
    source: 'Dhātupāṭha (Svādi / Bhvādi)',
    verbs: [
      ['SfRu', 'श्रु', 'लोट् 2sg', 'listen / hear!'],
      ['SfRotu', 'श्रु', 'लोट् 3sg', 'may hear'],
      ['SfRoti', 'श्रु', 'लट् 3sg', 'hears'],
      ['pibati', 'पा', 'लट् 3sg', 'drinks'],
      ['laBate', 'लभ्', 'लट् 3sg', 'obtains / gains'],
      ['prApnoti', 'प्र-आप्', 'लट् 3sg', 'attains'],
      ['gfhRAti', 'ग्रह्', 'लट् 3sg', 'receives / holds'],
      ['udeti', 'उद्-इ', 'लट् 3sg', 'rises'],
      ['vikasati', 'वि-कस्', 'लट् 3sg', 'blooms / blossoms'],
      ['sravati', 'स्रु', 'लट् 3sg', 'flows / streams'],
      ['pravahati', 'प्र-वह्', 'लट् 3sg', 'flows onward'],
      ['varzati', 'वृष्', 'लट् 3sg', 'rains / showers']
    ]
  }
];

export const KRIYAPADA_DB = RAW_KRIYAPADA_GROUPS.map(group => ({
  ...group,
  enLower: `${group.concept} ${group.tags.join(' ')}`.toLowerCase(),
  words: group.verbs.map(([slp, dhatu, lakara, gloss]) => {
    const pros = getWordProsody(slp);
    const iast = fromSlp1(slp, 'iast');
    const closedPat = pros.pattern.endsWith('L') ? pros.pattern.slice(0, -1) + 'G' : pros.pattern;
    return {
      slp,
      slpLower: slp.toLowerCase(),
      deva: fromSlp1(slp, 'devanagari'),
      iast,
      telugu: fromSlp1(slp, 'telugu'),
      plain: stripDiacritics(iast),
      fuzzy: fuzzyPhonetic(iast),
      dhatu,
      lakara,
      gloss,
      gender: { deva: lakara, abbr: `${dhatu} • ${lakara}` },
      pattern: pros.pattern,
      closedPattern: closedPat,
      syllables: pros.syllables,
      matras: pros.matras
    };
  })
}));

export function getKriyapadaStats() {
  const words = KRIYAPADA_DB.reduce((acc, g) => acc + g.words.length, 0);
  return { groups: KRIYAPADA_DB.length, words };
}

/**
 * Search Kriyāpadāni (poetic verbs) by English meaning, Sanskrit form (any script),
 * dhātu root, or Guru-Laghu meter pattern!
 */
export function searchKriyapadani({ query = '', meterPattern = '', maxResults = 25 } = {}) {
  const qRaw = query.trim();
  const qLower = qRaw.toLowerCase();
  const qPlain = stripDiacritics(qRaw);
  const qFuzzy = fuzzyPhonetic(qRaw);
  const qSlp = qRaw ? toSlp1(qRaw, 'auto').toLowerCase() : '';
  const cleanMeter = normalizeMeterPattern(meterPattern);

  const results = [];

  for (const group of KRIYAPADA_DB) {
    let score = 0;
    if (!qLower) {
      score = 1;
    } else {
      if (group.concept.toLowerCase().includes(qLower)) score += 30;
      if (group.tags.some(t => t === qLower || t.includes(qLower) || qLower.includes(t))) score += 26;
      if (group.dhatus.includes(qRaw) || group.deva.includes(qRaw)) score += 25;
      for (const w of group.words) {
        if (
          w.deva === qRaw ||
          w.plain === qPlain ||
          w.fuzzy === qFuzzy ||
          w.slpLower === qSlp
        ) {
          score += 50;
          break;
        }
        if (
          w.deva.includes(qRaw) ||
          w.gloss.toLowerCase().includes(qLower) ||
          (qFuzzy.length >= 3 && w.fuzzy.startsWith(qFuzzy))
        ) {
          score += 18;
        }
      }
      if (score === 0) continue;
    }

    let words = group.words.map(w => ({
      ...w,
      fit: cleanMeter ? matchWordToPattern(w, cleanMeter) : 'exact'
    }));

    if (cleanMeter) {
      words = words.filter(w => w.fit !== null);
      if (words.length === 0) continue;
      words.sort((a, b) => {
        if (a.fit !== b.fit) return a.fit === 'exact' ? -1 : 1;
        return b.syllables - a.syllables;
      });
    }

    results.push({
      id: group.id,
      concept: group.concept,
      headDeva: group.deva,
      headIast: group.concept,
      headSingleWord: false,
      english: `Dhātus: ${group.dhatus}`,
      source: group.source,
      verse: '',
      isVerbGroup: true,
      words,
      score
    });
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, maxResults);
}
