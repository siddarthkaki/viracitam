/**
 * Viracitam — Sanskrit & Telugu Multi-Script Transliteration & Phonetic Engine
 *
 * Canonical internal pivot: Extended SLP1 (1-char-per-phoneme)
 *   Vowels: a A i I u U f F x X ê e E ô o O
 *           (ê = Telugu short ఎ, e = ए/ఏ, ô = Telugu short ఒ, o = ओ/ఓ)
 *   Yogavahas: M (anusvāra), H (visarga), ~ (candrabindu)
 *   Consonants: k K g G N | c C j J Y | w W q Q R | t T d D n | p P b B m | y r l v S z s h L Z
 *   Special: ' (avagraha), | (daṇḍa), || (double daṇḍa)
 */

export const VOWELS_SLP = new Set([
  'a', 'A', 'i', 'I', 'u', 'U', 'f', 'F', 'x', 'X', 'ê', 'e', 'E', 'ô', 'o', 'O'
]);

export const LONG_VOWELS_SLP = new Set([
  'A', 'I', 'U', 'F', 'X', 'e', 'E', 'o', 'O'
]);

export const SHORT_VOWELS_SLP = new Set([
  'a', 'i', 'u', 'f', 'x', 'ê', 'ô'
]);

export const CONSONANTS_SLP = new Set([
  'k', 'K', 'g', 'G', 'N',
  'c', 'C', 'j', 'J', 'Y',
  'w', 'W', 'q', 'Q', 'R',
  't', 'T', 'd', 'D', 'n',
  'p', 'P', 'b', 'B', 'm',
  'y', 'r', 'l', 'v', 'S', 'z', 's', 'h', 'L', 'Z'
]);

export const YOGAVAHAS_SLP = new Set(['M', 'H', '~']);

// ---------------------------------------------------------------------------
// Devanagari Maps
// ---------------------------------------------------------------------------
const DEVA_INDEP_VOWELS = {
  'अ': 'a', 'आ': 'A', 'इ': 'i', 'ई': 'I', 'उ': 'u', 'ऊ': 'U',
  'ऋ': 'f', 'ॠ': 'F', 'ऌ': 'x', 'ॡ': 'X',
  'ए': 'e', 'ऐ': 'E', 'ओ': 'o', 'औ': 'O',
  'ऎ': 'ê', 'ऒ': 'ô'
};

const DEVA_MATRAS = {
  'ा': 'A', 'ि': 'i', 'ी': 'I', 'ु': 'u', 'ू': 'U',
  'ृ': 'f', 'ॄ': 'F', 'ॢ': 'x', 'ॣ': 'X',
  'े': 'e', 'ै': 'E', 'ो': 'o', 'ौ': 'O',
  'ॆ': 'ê', 'ॊ': 'ô'
};

const DEVA_CONSONANTS = {
  'क': 'k', 'ख': 'K', 'ग': 'g', 'घ': 'G', 'ङ': 'N',
  'च': 'c', 'छ': 'C', 'ज': 'j', 'झ': 'J', 'ञ': 'Y',
  'ट': 'w', 'ठ': 'W', 'ड': 'q', 'ढ': 'Q', 'ण': 'R',
  'त': 't', 'थ': 'T', 'द': 'd', 'ध': 'D', 'न': 'n',
  'प': 'p', 'फ': 'P', 'ब': 'b', 'भ': 'B', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v',
  'श': 'S', 'ष': 'z', 'स': 's', 'ह': 'h',
  'ळ': 'L', 'ऱ': 'Z'
};

const DEVA_DIGITS = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
const SLP_TO_DEVA_DIGITS = Object.fromEntries(Object.entries(DEVA_DIGITS).map(([k, v]) => [v, k]));

const SLP_TO_DEVA_VOWEL = {
  a: 'अ', A: 'आ', i: 'इ', I: 'ई', u: 'उ', U: 'ऊ',
  f: 'ऋ', F: 'ॠ', x: 'ऌ', X: 'ॡ',
  ê: 'ए', e: 'ए', E: 'ऐ', ô: 'ओ', o: 'ओ', O: 'औ'
};

const SLP_TO_DEVA_MATRA = {
  a: '', A: 'ा', i: 'ि', I: 'ी', u: 'ु', U: 'ू',
  f: 'ृ', F: 'ॄ', x: 'ॢ', X: 'ॣ',
  ê: 'े', e: 'े', E: 'ै', ô: 'ो', o: 'ो', O: 'ौ'
};

const SLP_TO_DEVA_CONS = Object.fromEntries(
  Object.entries(DEVA_CONSONANTS).map(([k, v]) => [v, k])
);

const DEVA_VIRAMA = '\u094D';

// ---------------------------------------------------------------------------
// Telugu Maps
// ---------------------------------------------------------------------------
const TELUGU_INDEP_VOWELS = {
  'అ': 'a', 'ఆ': 'A', 'ఇ': 'i', 'ఈ': 'I', 'ఉ': 'u', 'ఊ': 'U',
  'ఋ': 'f', 'ౠ': 'F', 'ఌ': 'x', 'ౡ': 'X',
  'ఎ': 'ê', 'ఏ': 'e', 'ఐ': 'E', 'ఒ': 'ô', 'ఓ': 'o', 'ఔ': 'O'
};

const TELUGU_MATRAS = {
  'ా': 'A', 'ి': 'i', 'ీ': 'I', 'ు': 'u', 'ూ': 'U',
  'ృ': 'f', 'ౄ': 'F', 'ౢ': 'x', 'ౣ': 'X',
  'ె': 'ê', 'ే': 'e', 'ై': 'E', 'ొ': 'ô', 'ో': 'o', 'ౌ': 'O'
};

const TELUGU_CONSONANTS = {
  'క': 'k', 'ఖ': 'K', 'గ': 'g', 'ఘ': 'G', 'ఙ': 'N',
  'చ': 'c', 'ఛ': 'C', 'జ': 'j', 'ఝ': 'J', 'ఞ': 'Y',
  'ట': 'w', 'ఠ': 'W', 'డ': 'q', 'ఢ': 'Q', 'ణ': 'R',
  'త': 't', 'థ': 'T', 'ద': 'd', 'ధ': 'D', 'న': 'n',
  'ప': 'p', 'ఫ': 'P', 'బ': 'b', 'భ': 'B', 'మ': 'm',
  'య': 'y', 'ర': 'r', 'ల': 'l', 'వ': 'v',
  'శ': 'S', 'ష': 'z', 'స': 's', 'హ': 'h',
  'ళ': 'L', 'ఱ': 'Z'
};

const SLP_TO_TELUGU_VOWEL = {
  a: 'అ', A: 'ఆ', i: 'ఇ', I: 'ఈ', u: 'ఉ', U: 'ఊ',
  f: 'ఋ', F: 'ౠ', x: 'ఌ', X: 'ౡ',
  ê: 'ఎ', e: 'ఏ', E: 'ఐ', ô: 'ఒ', o: 'ఓ', O: 'ఔ'
};

const SLP_TO_TELUGU_MATRA = {
  a: '', A: 'ా', i: 'ి', I: 'ీ', u: 'ు', U: 'ూ',
  f: 'ృ', F: 'ౄ', x: 'ౢ', X: 'ౣ',
  ê: 'ె', e: 'ే', E: 'ై', ô: 'ొ', o: 'ో', O: 'ౌ'
};

const SLP_TO_TELUGU_CONS = Object.fromEntries(
  Object.entries(TELUGU_CONSONANTS).map(([k, v]) => [v, k])
);

const TELUGU_VIRAMA = '\u0C4D';

// ---------------------------------------------------------------------------
// IAST Maps
// ---------------------------------------------------------------------------
const SLP_TO_IAST = {
  a: 'a', A: 'ā', i: 'i', I: 'ī', u: 'u', U: 'ū',
  f: 'ṛ', F: 'ṝ', x: 'ḷ', X: 'ḹ',
  ê: 'e', e: 'e', E: 'ai', ô: 'o', o: 'o', O: 'au',
  M: 'ṃ', H: 'ḥ', '~': 'm̐',
  k: 'k', K: 'kh', g: 'g', G: 'gh', N: 'ṅ',
  c: 'c', C: 'ch', j: 'j', J: 'jh', Y: 'ñ',
  w: 'ṭ', W: 'ṭh', q: 'ḍ', Q: 'ḍh', R: 'ṇ',
  t: 't', T: 'th', d: 'd', D: 'dh', n: 'n',
  p: 'p', P: 'ph', b: 'b', B: 'bh', m: 'm',
  y: 'y', r: 'r', l: 'l', v: 'v',
  S: 'ś', z: 'ṣ', s: 's', h: 'h',
  L: 'ḻ', Z: 'ṟ',
  "'": "'"
};

const IAST_TOKENS = [
  ['ai', 'E'], ['au', 'O'],
  ['kh', 'K'], ['gh', 'G'], ['ch', 'C'], ['jh', 'J'],
  ['ṭh', 'W'], ['ḍh', 'Q'], ['th', 'T'], ['dh', 'D'],
  ['ph', 'P'], ['bh', 'B'],
  ['m̐', '~'], ['||', '||'],
  ['ā', 'A'], ['ī', 'I'], ['ū', 'U'], ['ṝ', 'F'], ['ṛ', 'f'],
  ['ḹ', 'X'], ['ḷ', 'x'], ['ĕ', 'ê'], ['ŏ', 'ô'],
  ['a', 'a'], ['i', 'i'], ['u', 'u'], ['e', 'e'], ['o', 'o'],
  ['ṃ', 'M'], ['ṁ', 'M'], ['ḥ', 'H'],
  ['ṅ', 'N'], ['ñ', 'Y'], ['ṭ', 'w'], ['ḍ', 'q'], ['ṇ', 'R'],
  ['ś', 'S'], ['ṣ', 'z'], ['ḻ', 'L'], ['ṟ', 'Z'],
  ['k', 'k'], ['g', 'g'], ['c', 'c'], ['j', 'j'],
  ['t', 't'], ['d', 'd'], ['n', 'n'], ['p', 'p'], ['b', 'b'], ['m', 'm'],
  ['y', 'y'], ['r', 'r'], ['l', 'l'], ['v', 'v'], ['w', 'v'], ['s', 's'], ['h', 'h'],
  ['|', '|'], ['।', '|'], ['॥', '||'], ["'", "'"], ['’', "'"]
];

// ---------------------------------------------------------------------------
// English Phonetic (ITRANS + Natural) & Harvard-Kyoto Maps
// ---------------------------------------------------------------------------
const PHONETIC_TOKENS = [
  // Multi-char Sanskrit & ITRANS sequences (longest first)
  ['RRi', 'f'], ['RRI', 'F'], ['R^i', 'f'], ['R^I', 'F'],
  ['LLi', 'x'], ['LLI', 'X'], ['L^i', 'x'], ['L^I', 'X'],
  ['kSh', 'kz'], ['chh', 'C'], ['shh', 'z'], ['j~n', 'jY'], ['dny', 'jY'],
  ['AUM', 'oM'], ['aum', 'oM'], ['OM', 'oM'],
  ['aa', 'A'], ['ii', 'I'], ['ee', 'I'], ['uu', 'U'], ['oo', 'U'],
  ['ai', 'E'], ['au', 'O'],
  ['kh', 'K'], ['gh', 'G'], ['~N', 'N'], ['N^', 'N'],
  ['Ch', 'C'], ['ch', 'c'], ['jh', 'J'], ['~n', 'Y'], ['JN', 'Y'], ['GY', 'jY'],
  ['Th', 'W'], ['Dh', 'Q'], ['th', 'T'], ['dh', 'D'],
  ['ph', 'P'], ['bh', 'B'],
  ['Sh', 'z'], ['sh', 'S'],
  ['.m', 'M'], ['.n', 'M'], ['.h', 'H'], ['.N', '~'], ['.a', "'"],
  ['.t', 'w'], ['.d', 'q'], ['.r', 'f'],
  ['||', '||'], ['|', '|'],
  // Single chars
  ['A', 'A'], ['I', 'I'], ['U', 'U'], ['R', 'f'],
  ['a', 'a'], ['i', 'i'], ['u', 'u'], ['e', 'e'], ['o', 'o'],
  ['M', 'M'], ['H', 'H'],
  ['T', 'w'], ['D', 'q'], ['N', 'R'], ['S', 'z'], ['L', 'L'],
  ['k', 'k'], ['g', 'g'], ['c', 'c'], ['j', 'j'],
  ['t', 't'], ['d', 'd'], ['n', 'n'], ['p', 'p'], ['f', 'P'], ['b', 'b'], ['m', 'm'],
  ['y', 'y'], ['r', 'r'], ['l', 'l'], ['v', 'v'], ['w', 'v'], ['s', 's'], ['h', 'h'],
  ['x', 'kz'], ['z', 'S'], ["'", "'"]
];

const HK_TOKENS = [
  ['lRR', 'X'], ['RR', 'F'], ['lR', 'x'],
  ['ai', 'E'], ['au', 'O'],
  ['kh', 'K'], ['gh', 'G'], ['ch', 'C'], ['jh', 'J'],
  ['Th', 'W'], ['Dh', 'Q'], ['th', 'T'], ['dh', 'D'],
  ['ph', 'P'], ['bh', 'B'],
  ['||', '||'], ['|', '|'],
  ['A', 'A'], ['I', 'I'], ['U', 'U'], ['R', 'f'],
  ['a', 'a'], ['i', 'i'], ['u', 'u'], ['e', 'e'], ['o', 'o'],
  ['M', 'M'], ['H', 'H'],
  ['G', 'N'], ['J', 'Y'], ['T', 'w'], ['D', 'q'], ['N', 'R'],
  ['z', 'S'], ['S', 'z'], ['L', 'L'],
  ['k', 'k'], ['g', 'g'], ['c', 'c'], ['j', 'j'],
  ['t', 't'], ['d', 'd'], ['n', 'n'], ['p', 'p'], ['b', 'b'], ['m', 'm'],
  ['y', 'y'], ['r', 'r'], ['l', 'l'], ['v', 'v'], ['s', 's'], ['h', 'h'],
  ["'", "'"]
];

// Helpful natural-English Sanskrit spelling suggestions for the Phonetic IME bar
export const PHONETIC_HINTS = {
  krishna: 'kfzRa',
  krishnaa: 'kfzRA',
  vishnu: 'vizRu',
  ganesha: 'gaReSa',
  shiva: 'Siva',
  rama: 'rAma',
  seeta: 'sItA',
  sita: 'sItA',
  lakshmi: 'lakzmI',
  saraswati: 'sarasvatI',
  sarasvati: 'sarasvatI',
  parvati: 'pArvatI',
  durga: 'durgA',
  devi: 'devI',
  surya: 'sUrya',
  chandra: 'candra',
  amrita: 'amfta',
  hridaya: 'hfdaya',
  prithvi: 'pfTvI',
  rishi: 'fzi',
  sanskrit: 'saMskfta',
  samskrita: 'saMskfta',
  shloka: 'Sloka',
  brahma: 'brahma',
  brahman: 'brahman',
  atman: 'Atman',
  atma: 'AtmA',
  narayana: 'nArAyaRa',
  govinda: 'govinda',
  madhava: 'mADava',
  keshava: 'keSava',
  vasudeva: 'vAsudeva',
  hanuman: 'hanumAn',
  ganga: 'gaNgA',
  yamuna: 'yamunA',
  bharata: 'BArata',
  dharma: 'Darma',
  karma: 'karma',
  moksha: 'mokza',
  shanti: 'SAnti',
  shantih: 'SAntiH',
  namah: 'namaH',
  namaste: 'namaste',
  pranama: 'praRAma',
  mangala: 'maNgala',
  om: 'oM',
  vande: 'vande',
  mataram: 'mAtaram',
  gurave: 'gurave',
  pushpa: 'puzpa',
  vritta: 'vftta',
  chandas: 'Candas'
};

// ---------------------------------------------------------------------------
// Script Auto-Detection
// ---------------------------------------------------------------------------
export function detectScript(text) {
  if (!text) return 'devanagari';
  let deva = 0, telugu = 0, iastDiacritic = 0, latin = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    // Exclude shared pan-Indic punctuation । (0x0964) and ॥ (0x0965) from Devanagari letter count
    if (cp === 0x0964 || cp === 0x0965) continue;
    if (cp >= 0x0900 && cp <= 0x097F) deva++;
    else if (cp >= 0x0C00 && cp <= 0x0C7F) telugu++;
    else if ('āīūṛṝḷḹṃṁḥṅñṭḍṇśṣḻṟĀĪŪṚṜḶḸṂṀḤṄÑṬḌṆŚṢ'.includes(ch)) iastDiacritic++;
    else if ((cp >= 65 && cp <= 90) || (cp >= 97 && cp <= 122)) latin++;
  }
  const latinTotal = iastDiacritic + latin;
  if (deva >= telugu && deva >= latinTotal && deva > 0) return 'devanagari';
  if (telugu >= deva && telugu >= latinTotal && telugu > 0) return 'telugu';
  if (iastDiacritic > 0) return 'iast';
  if (latin > 0) return 'phonetic';
  return 'devanagari';
}

// ---------------------------------------------------------------------------
// Converters TO SLP1
// ---------------------------------------------------------------------------
export function devanagariToSlp1(text) {
  let out = '';
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === 'ॐ') {
      out += 'oM';
      continue;
    }
    if (ch === 'ऽ') { out += "'"; continue; }
    if (ch === '।') { out += '|'; continue; }
    if (ch === '॥') { out += '||'; continue; }
    if (ch === 'ं') { out += 'M'; continue; }
    if (ch === 'ः') { out += 'H'; continue; }
    if (ch === 'ँ') { out += '~'; continue; }
    if (DEVA_DIGITS[ch]) { out += DEVA_DIGITS[ch]; continue; }
    if (DEVA_INDEP_VOWELS[ch]) {
      out += DEVA_INDEP_VOWELS[ch];
      continue;
    }
    if (DEVA_CONSONANTS[ch]) {
      out += DEVA_CONSONANTS[ch];
      const next = chars[i + 1];
      if (next === DEVA_VIRAMA) {
        i++; // consume virama, no inherent 'a'
      } else if (next && DEVA_MATRAS[next]) {
        out += DEVA_MATRAS[next];
        i++;
      } else {
        out += 'a';
      }
      continue;
    }
    if (ch === DEVA_VIRAMA || ch === '\u200C' || ch === '\u200D') {
      continue;
    }
    out += ch;
  }
  return out;
}

export function teluguToSlp1(text) {
  let out = '';
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === 'ఽ') { out += "'"; continue; }
    if (ch === 'ం') { out += 'M'; continue; }
    if (ch === 'ః') { out += 'H'; continue; }
    if (ch === 'ఁ') { out += '~'; continue; }
    if (TELUGU_INDEP_VOWELS[ch]) {
      out += TELUGU_INDEP_VOWELS[ch];
      continue;
    }
    if (TELUGU_CONSONANTS[ch]) {
      out += TELUGU_CONSONANTS[ch];
      const next = chars[i + 1];
      if (next === TELUGU_VIRAMA) {
        i++;
      } else if (next && TELUGU_MATRAS[next]) {
        out += TELUGU_MATRAS[next];
        i++;
      } else {
        out += 'a';
      }
      continue;
    }
    if (ch === TELUGU_VIRAMA || ch === '\u200C' || ch === '\u200D') {
      continue;
    }
    out += ch;
  }
  return out;
}

function matchTokensToSlp1(text, tokens, lowercase = false) {
  const src = lowercase ? text.toLowerCase() : text;
  let out = '';
  let i = 0;
  while (i < src.length) {
    let matched = false;
    for (const [pat, rep] of tokens) {
      if (src.startsWith(pat, i)) {
        out += rep;
        i += pat.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += src[i];
      i++;
    }
  }
  return out;
}

export function iastToSlp1(text) {
  return matchTokensToSlp1(text.normalize('NFC'), IAST_TOKENS, true);
}

const NATURAL_NASAL_NEXT = {
  k: 'N', K: 'N', g: 'N', G: 'N',
  c: 'Y', C: 'Y', j: 'Y', J: 'Y',
  w: 'R', W: 'R', q: 'R', Q: 'R',
  S: 'M', z: 'M', s: 'M', h: 'M'
};
const SIBILANT_OR_H = new Set(['S', 'z', 's', 'h']);

/**
 * In natural/ITRANS phonetic typing, assimilate word-internal nasals before
 * stops and sibilants (e.g. sanjaya -> सञ्जय, pancha -> पञ्च, shankara -> शङ्कर,
 * simha -> सिंह, sanskRta -> संस्कृत). Skipped in strict Harvard-Kyoto mode.
 */
function assimilateNaturalNasals(slp) {
  if (!slp || slp.length < 3) return slp;
  let out = '';
  for (let i = 0; i < slp.length; i++) {
    const ch = slp[i];
    const prev = i > 0 ? slp[i - 1] : '';
    const next = i + 1 < slp.length ? slp[i + 1] : '';
    if (ch === 'n' && VOWELS_SLP.has(prev) && NATURAL_NASAL_NEXT[next]) {
      out += NATURAL_NASAL_NEXT[next];
    } else if (ch === 'm' && VOWELS_SLP.has(prev) && SIBILANT_OR_H.has(next)) {
      out += 'M';
    } else {
      out += ch;
    }
  }
  return out;
}

export function phoneticToSlp1(text, scheme = 'itrans', { assimilate = true } = {}) {
  if (scheme === 'hk') {
    return matchTokensToSlp1(text, HK_TOKENS, false);
  }
  const raw = matchTokensToSlp1(text, PHONETIC_TOKENS, false);
  return assimilate ? assimilateNaturalNasals(raw) : raw;
}

/**
 * Convert arbitrary input text (explicit or auto-detected script) to canonical SLP1.
 */
export function toSlp1(text, sourceScript = 'auto') {
  if (!text) return '';
  const script = sourceScript === 'auto' ? detectScript(text) : sourceScript;
  switch (script) {
    case 'devanagari': return devanagariToSlp1(text);
    case 'telugu': return teluguToSlp1(text);
    case 'iast': return iastToSlp1(text);
    case 'hk': return phoneticToSlp1(text, 'hk');
    case 'phonetic':
    case 'itrans':
      return phoneticToSlp1(text, 'itrans');
    case 'slp1':
      return text;
    default:
      return devanagariToSlp1(text);
  }
}

// ---------------------------------------------------------------------------
// Converters FROM SLP1
// ---------------------------------------------------------------------------
export function slp1ToDevanagari(slp, { dandaStyle = true, devaDigits = false } = {}) {
  let out = '';
  let i = 0;
  while (i < slp.length) {
    const ch = slp[i];

    // Special double danda / danda
    if (dandaStyle && slp.startsWith('||', i)) {
      out += '॥';
      i += 2;
      continue;
    }
    if (dandaStyle && ch === '|') {
      out += '।';
      i++;
      continue;
    }
    if (ch === "'") {
      out += 'ऽ';
      i++;
      continue;
    }
    if (ch === 'M') { out += 'ं'; i++; continue; }
    if (ch === 'H') { out += 'ः'; i++; continue; }
    if (ch === '~') { out += 'ँ'; i++; continue; }

    // Consonant
    if (CONSONANTS_SLP.has(ch)) {
      out += SLP_TO_DEVA_CONS[ch];
      const next = slp[i + 1];
      if (next && VOWELS_SLP.has(next)) {
        out += SLP_TO_DEVA_MATRA[next];
        i += 2;
      } else {
        out += DEVA_VIRAMA;
        i++;
      }
      continue;
    }

    // Standalone vowel
    if (VOWELS_SLP.has(ch)) {
      out += SLP_TO_DEVA_VOWEL[ch];
      i++;
      continue;
    }

    if (devaDigits && SLP_TO_DEVA_DIGITS[ch]) {
      out += SLP_TO_DEVA_DIGITS[ch];
      i++;
      continue;
    }

    out += ch;
    i++;
  }
  return out;
}

// Homorganic nasal -> sunna (ం) pairs for natural Telugu Lipi orthography
const TELUGU_SUNNA_PAIRS = {
  N: new Set(['k', 'K', 'g', 'G']),
  Y: new Set(['c', 'C', 'j', 'J']),
  R: new Set(['w', 'W', 'q', 'Q']),
  n: new Set(['t', 'T', 'd', 'D']),
  m: new Set(['p', 'P', 'b', 'B'])
};

export function slp1ToTelugu(slp, { useSunna = true } = {}) {
  let out = '';
  let i = 0;
  while (i < slp.length) {
    const ch = slp[i];

    if (slp.startsWith('||', i)) {
      out += '॥';
      i += 2;
      continue;
    }
    if (ch === '|') {
      out += '।';
      i++;
      continue;
    }
    if (ch === "'") {
      out += 'ఽ';
      i++;
      continue;
    }
    if (ch === 'M') { out += 'ం'; i++; continue; }
    if (ch === 'H') { out += 'ః'; i++; continue; }
    if (ch === '~') { out += 'ఁ'; i++; continue; }

    // Natural Telugu orthography: homorganic nasal + stop -> sunna (ం) + stop
    // e.g. vakratuRqa -> వక్రతుండ, SaNkara -> శంకర, candra -> చంద్ర
    if (useSunna && TELUGU_SUNNA_PAIRS[ch] && TELUGU_SUNNA_PAIRS[ch].has(slp[i + 1])) {
      // Only convert to sunna when preceded by a vowel (medial/post-vocalic nasal)
      const prev = i > 0 ? slp[i - 1] : '';
      if (VOWELS_SLP.has(prev)) {
        out += 'ం';
        i++;
        continue;
      }
    }

    if (CONSONANTS_SLP.has(ch)) {
      out += SLP_TO_TELUGU_CONS[ch];
      const next = slp[i + 1];
      if (next && VOWELS_SLP.has(next)) {
        out += SLP_TO_TELUGU_MATRA[next];
        i += 2;
      } else {
        out += TELUGU_VIRAMA;
        i++;
      }
      continue;
    }

    if (VOWELS_SLP.has(ch)) {
      out += SLP_TO_TELUGU_VOWEL[ch];
      i++;
      continue;
    }

    out += ch;
    i++;
  }
  return out;
}

export function slp1ToIast(slp) {
  let out = '';
  let i = 0;
  while (i < slp.length) {
    if (slp.startsWith('||', i)) {
      out += '॥';
      i += 2;
      continue;
    }
    const ch = slp[i];
    if (ch === '|') {
      out += '।';
      i++;
      continue;
    }
    if (SLP_TO_IAST[ch] !== undefined) {
      out += SLP_TO_IAST[ch];
    } else {
      out += ch;
    }
    i++;
  }
  return out;
}

export function fromSlp1(slp, targetScript) {
  switch (targetScript) {
    case 'devanagari': return slp1ToDevanagari(slp);
    case 'telugu': return slp1ToTelugu(slp);
    case 'iast': return slp1ToIast(slp);
    case 'slp1': return slp;
    default: return slp1ToDevanagari(slp);
  }
}

export function transliterate(text, fromScript, toScript) {
  if (!text) return '';
  if (fromScript === toScript && fromScript !== 'auto') return text;
  const slp = toSlp1(text, fromScript);
  return fromSlp1(slp, toScript);
}

/**
 * Given a single ASCII word typed in English phonetic mode, return live
 * conversion candidates (exact phonetic rule + optional common Sanskrit hint).
 */
export function getPhoneticCandidates(asciiWord, targetScript = 'devanagari', scheme = 'itrans') {
  if (!asciiWord) return [];
  const results = [];
  const lower = asciiWord.toLowerCase();

  // Check if there's a natural Sanskrit spelling hint (e.g., "krishna" -> कृष्ण)
  if (scheme === 'itrans' && PHONETIC_HINTS[lower]) {
    const hintSlp = PHONETIC_HINTS[lower];
    const hintOut = fromSlp1(hintSlp, targetScript);
    results.push({
      slp: hintSlp,
      text: hintOut,
      label: 'Sanskrit',
      isHint: true
    });
  }

  const directSlp = phoneticToSlp1(asciiWord, scheme);
  const directOut = fromSlp1(directSlp, targetScript);
  if (!results.some(r => r.text === directOut)) {
    results.push({
      slp: directSlp,
      text: directOut,
      label: scheme === 'hk' ? 'HK' : 'Direct',
      isHint: false
    });
  }

  // In ITRANS/Natural mode, if nasal assimilation changed the spelling, also keep the literal form selectable
  if (scheme === 'itrans') {
    const literalSlp = phoneticToSlp1(asciiWord, 'itrans', { assimilate: false });
    if (literalSlp !== directSlp) {
      const literalOut = fromSlp1(literalSlp, targetScript);
      if (!results.some(r => r.text === literalOut)) {
        results.push({
          slp: literalSlp,
          text: literalOut,
          label: 'Literal',
          isHint: false
        });
      }
    }
  }

  return results;
}
