/**
 * Viracitam (विरचितम्) — Main Composition Studio Controller
 * Supports both strict Chandas Prosody Mode and flexible Bhajan Tune Mode.
 * Copyright (C) 2026 Siddarth Kaki — Licensed under GNU GPL v3.0.
 */

import {
  transliterate,
  detectScript,
  getPhoneticCandidates
} from './translit.js';

import {
  getProsodyMarks,
  formatPatternMarks as formatMarksForScript,
  localizeProsodyProse
} from './prosody.js';

import {
  CHANDAS_DB,
  CHANDAS_CATEGORIES,
  RASA_MOODS,
  getChandasById,
  getChandasPadaCount,
  getChandasFamily,
  buildCustomChandas,
  verifyStanza,
  detectChandas
} from './chandas-db.js';

import {
  TALA_PRESETS,
  BHAJAN_TUNES_DB,
  getTalaById,
  getBhajanTuneById,
  buildCustomBhajanTune,
  verifyBhajanStanza,
  renderRefInScript
} from './bhajan-db.js';

import {
  loadFullAmarakosha,
  getAmarakoshaVargas,
  getAmarakoshaStats,
  searchAmarakosha,
  matchWordToPattern
} from './amarakosha-db.js';

import {
  searchKriyapadani,
  getKriyapadaStats
} from './kriyapada-db.js';

import {
  generateVibhaktiTable,
  joinSandhi,
  loadVidyutGrammar,
  isVidyutLoaded
} from './grammar.js';

import { SAMPLE_COMPOSITIONS } from './sample-compositions.js';

// ---------------------------------------------------------------------------
// Constants & Storage Keys
// ---------------------------------------------------------------------------
const STORAGE_DRAFTS_KEY = 'viracitam.drafts.v1';
const STORAGE_ACTIVE_KEY = 'viracitam.activeId.v1';
const STORAGE_TUTORIAL_KEY = 'viracitam.tutorialSeen.v1';
const STORAGE_SCRIPT_KEY = 'viracitam.targetScript.v1';
const STORAGE_THEME_KEY = 'viracitam.theme.v1';

const TUTORIAL_STEPS = [
  {
    title: 'Welcome to विरचितम् Viracitam',
    pos: 'center',
    lightBackdrop: false,
    body: `
      <p>Your local, browser-based <strong>Sahityam Composition Studio</strong> for crafting Sanskrit &amp; Telugu-Sanskrit padyas (metered verses) and devotional bhajans — everything runs locally in your browser and <strong>no data is stored in the cloud</strong>.</p>
      <ul>
        <li><strong>पद्यम् Padyam Mode:</strong> Live Guru–Laghu scansion against 30+ meters (ślokas, stotras, and vṛttas).</li>
        <li><strong>भजनम् Bhajan Mode:</strong> Write lyrics aligned to existing bhajan melodies with a Tāla beat pulse.</li>
      </ul>
      <p>Let’s take a quick 5-step look around — or click <strong>Skip</strong> and reopen it anytime via the <strong>? Tour</strong> button.</p>
    `
  },
  {
    title: 'Choose a Meter or Bhajan Tune',
    pos: 'left',
    lightBackdrop: true,
    sideTab: 'chandas',
    highlightSelector: '.sidebar-pane',
    body: `
      <p>Browse meters in <strong>छन्दः Meter</strong> by category, classical <em>Chandas</em> family (e.g. <code>Triṣṭubh</code>, <code>Jagatī</code>), or <strong>Mood / Rasa</strong> — or switch to <strong>भजनम् Tunes</strong> for melodic bhajan templates.</p>
      <p>Click <strong>Load Example</strong> in the meter banner to hear and inspect a classic verse, or <strong>?</strong> anytime to open the Glossary.</p>
    `
  },
  {
    title: 'Compose in Any Script with Live Scansion',
    pos: 'right',
    lightBackdrop: true,
    highlightSelector: '.workspace-pane',
    body: `
      <p>Pick your target script (<code>देवनागरी</code>, <code>IAST</code>, or <code>తెలుగు</code>) and leave <strong>En Phonetic</strong> checked to type phonetically in English (press <kbd>Space</kbd> to convert), or uncheck it to type directly.</p>
      <p>Every syllable is scanned live into <strong>Guru (—)</strong> and <strong>Laghu (⏑)</strong> beneath each pāda, with synchronized multi-script preview below.</p>
    `
  },
  {
    title: 'Find Meter-Fitting Nouns & Verbs',
    pos: 'left',
    lightBackdrop: true,
    sideTab: 'amarakosha',
    highlightSelector: '.sidebar-pane',
    body: `
      <p>Search 2,000 <strong>Amarakośa</strong> noun synonyms and <strong>Kriyāpadāni</strong> poetic verbs in <strong>कोशः Lexicon</strong> by English meaning or Sanskrit word.</p>
      <p>Click <strong>Fit Pāda</strong> (or <strong>Find Words →</strong> on any line) to filter words matching your remaining Guru–Laghu slots, then click any chip to insert it.</p>
    `
  },
  {
    title: 'Decline, Join Sandhi & Save Your Work',
    pos: 'top-left',
    lightBackdrop: true,
    sideTab: 'grammar',
    grammarView: 'vibhakti',
    highlightSelector: '.sidebar-pane',
    body: `
      <p>Open <strong>व्याकरणम् Grammar</strong> to decline any noun across all <strong>Vibhaktis</strong> (with meter-matching cells highlighted in green) or join words with the <strong>Sandhi</strong> tool.</p>
      <p>Drafts auto-save locally in your browser (nothing is stored in the cloud). Use <strong>Save File</strong> (<kbd>Ctrl+S</kbd>) to download <code>.viracitam.json</code> backups, or click <strong>Browse Samples</strong> to explore classic padyas &amp; bhajans.</p>
    `
  }
];

const IAST_QUICK_CHARS = ['ā', 'ī', 'ū', 'ṛ', 'ṝ', 'ḷ', 'ṃ', 'ḥ', 'ṅ', 'ñ', 'ṭ', 'ḍ', 'ṇ', 'ś', 'ṣ'];
const SCRIPT_MARKS = {
  devanagari: ['।', '॥', 'ऽ', 'ॐ', 'ं', 'ः', '्'],
  iast:       ['।', '॥', '’', 'oṃ', 'ḥ', 'ṃ'],
  telugu:     ['।', '॥', 'ऽ', 'ఓం', 'ం', 'ః', '్']
};

const GLOSSARY_TERMS = [
  { term: 'Padyam', deva: 'पद्यम्', def: 'Metered poetic verse governed by Chandas (prosody) — encompasses Anuṣṭubh ślokas, stotras, classical Sanskrit vṛttas, and Telugu padyas.' },
  { term: 'Chandas', deva: 'छन्दः', def: 'Poetic meter — the rhythmic pattern of heavy (Guru) and light (Laghu) syllables or beats (mātrās) that governs a verse.' },
  { term: 'Samavṛtta', deva: 'समवृत्तम्', def: 'An "equal meter" where all 4 lines (pādas) follow the exact same Guru–Laghu pattern (e.g. Indravajrā, Vasantatilakā, Śārdūlavikrīḍita).' },
  { term: 'Ardhasamavṛtta', deva: 'अर्धसमवृत्तम्', def: 'A "half-equal meter" where odd lines (1 & 3) share one pattern and even lines (2 & 4) share a different pattern (e.g. Puṣpitāgrā, Viyoginī).' },
  { term: 'Mātrāvṛtta', deva: 'मात्रावृत्तम्', def: 'A beat-count (moraic) meter governed by total mātrās per line rather than fixed syllable positions (e.g. Āryā: 12+18 / 12+15 mātrās).' },
  { term: 'Pāda', deva: 'पादः', def: 'One quarter-verse or line of a śloka (most classical ślokas have 4 pādas).' },
  { term: 'Akṣara', deva: 'अक्षरम्', def: 'A single vowel-centered syllable (e.g. व-क्र-तु-ण्ड has 4 akṣaras). Trailing halanta consonants close the preceding syllable without adding a new one.' },
  { term: 'Guru (—)', deva: 'गुरुः', def: 'A heavy/long syllable worth 2 mātrās (beats): long vowel, anusvāra (ṃ), visarga (ḥ), or a short vowel before a conjunct cluster (saṁyoga).' },
  { term: 'Laghu (⏑)', deva: 'लघुः', def: 'A light/short syllable worth 1 mātrā (beat): a short vowel (a, i, u, ṛ, ḷ) not followed by a conjunct cluster, anusvāra, or visarga.' },
  { term: 'Mātrā', deva: 'मात्रा', def: 'A unit of rhythmic duration / beat: Laghu = 1 mātrā, Guru = 2 mātrās.' },
  { term: 'Gaṇa (Trika)', deva: 'गणः', def: 'A 3-syllable rhythmic foot used to write meter formulas succinctly via the mnemonic यमाताराजभानसलगाम् (य, म, त, र, ज, भ, न, स + ल, ग).' },
  { term: 'Yati', deva: 'यतिः', def: 'Caesura — the natural breathing pause inside a longer line (e.g. after syllable 12 in Śārdūlavikrīḍita), ideally falling at a word boundary.' },
  { term: 'Pādānta-guru', deva: 'पादान्तगुरुः', def: 'Traditional poetic license (pādānta-vikalpa) allowing a short final syllable at the very end of a line to count as Guru due to the natural pause.' },
  { term: 'Pathyā & Vipulā', deva: 'पथ्या / विपुला', def: 'In Anuṣṭubh (Śloka), Pathyā is the standard odd-line ending ⏑—— on syllables 5–7; Vipulās (Na, Bha, Ra, Ma) are classical permitted variations.' },
  { term: 'Lakṣaṇa', deva: 'लक्षणम्', def: 'The traditional Sanskrit defining verse of a meter — often composed in that very meter itself so you can hear its rhythm while memorizing the rule.' },
  { term: 'Chandas Family (Jāti)', deva: 'छन्दोजातिः', def: 'Classical grouping of equal meters by syllables per line: 8 = Anuṣṭubh, 11 = Triṣṭubh, 12 = Jagatī, 14 = Śakvarī, 17 = Atyaṣṭi, 19 = Atidhṛti, 20 = Kṛti, 21 = Prakṛti.' },
  { term: 'Saṁyoga', deva: 'संयोगः', def: 'A consonant cluster (2+ consonants with no intervening vowel, e.g. क्र, क्ष, ण्ड, even across spaces within a line), which makes the preceding short vowel Guru.' },
  { term: 'Anusvāra & Visarga', deva: 'अनुस्वारः / विसर्गः', def: 'Anusvāra (ं / ṃ, nasal resonance) and Visarga (ः / ḥ, breathy echo) both make their syllable heavy (Guru).' },
  { term: 'Avagraha (ऽ)', deva: 'अवग्रहः', def: 'Elision sign (like an apostrophe) marking a dropped initial "a" after sandhi (e.g. तेऽत्र); it adds no syllable of its own.' },
  { term: 'Daṇḍa (। / ॥)', deva: 'दण्डः', def: 'Traditional Sanskrit punctuation: single daṇḍa (।) ends a half-verse (after pāda 2), double daṇḍa (॥) ends a complete śloka (after pāda 4).' },
  { term: 'Bhāvārtha', deva: 'भावार्थः', def: 'The inner meaning, purport, or translation notes for your verse.' },
  { term: 'Rasa', deva: 'रसः', def: 'Poetic mood or aesthetic flavor (e.g. Śṛṅgāra love/beauty, Vīra heroism, Karuṇa pathos, Bhakti devotion, Śānta serenity).' },
  { term: 'Amarakośa (Kāṇḍa / Varga)', deva: 'अमरकोशः', def: 'Classic Sanskrit thesaurus by Amarasiṁha organized into 3 books (Kāṇḍas) and 25 chapters (Vargas): 24 thematic lexical Vargas of synonyms plus the 25th grammatical Liṅgādisaṅgrahavarga of gender rules.' },
  { term: 'Kriyāpadāni & Dhātu', deva: 'क्रियापदानि / धातुः', def: 'Conjugated verbs (e.g. पातु, नमामि, राजते) derived from verbal roots (dhātus) in Pāṇini’s Dhātupāṭha and Bhaṭṭamalla’s Ākhyātacandrikā.' },
  { term: 'Vibhakti (Śabdarūpa)', deva: 'विभक्तिः', def: 'Grammatical case endings of a Sanskrit noun/pronoun across 8 cases (Prathamā–Sambodhana) and 3 numbers (singular, dual, plural).' },
  { term: 'Sandhi', deva: 'सन्धिः', def: 'Euphonic sound-blending where two words meet (Svara vowel, Visarga ः, or Vyañjana consonant sandhi) — often reducing syllable count to fit a meter.' },
  { term: 'Pallavi / Anupallavi / Caraṇam', deva: 'पल्लवी / चरणम्', def: 'Song sections in bhajans and kīrtanas: Pallavi is the main refrain, Anupallavi is the second refrain/bridge, and Caraṇam are the stanzas.' },
  { term: 'Tāla & Sam', deva: 'तालः / समम्', def: 'Tāla is the repeating musical beat cycle (e.g. Keherwa 8 beats, Ādi 8, Dadra 6); Sam (beat 1, accented) is the focal anchor beat of each cycle.' }
];

// ---------------------------------------------------------------------------
// Application State
// ---------------------------------------------------------------------------
const state = {
  targetScript: 'devanagari',
  phoneticEnabled: true,
  phoneticScheme: 'itrans',
  allowPadanta: true,
  editingBhajanRefs: false,
  activePadaIndex: 0,
  msPreviewScript: 'devanagari',
  koshaScope: 'all',
  grammarView: 'vibhakti',
  activeSideTab: 'chandas',
  mobilePane: 'write',
  tourIndex: 0,
  tourOpen: false,
  composition: null,
  drafts: [],
  lastVerification: null,
  lastBhajanAnalysis: null,
  saveTimer: null,
  talaPlayer: {
    running: false,
    timerId: null,
    audioCtx: null,
    beatIndex: 0,
    bpm: 96
  }
};

// ---------------------------------------------------------------------------
// DOM Helpers
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);

function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg, durationMs = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), durationMs);
}

function formatPatternMarks(pat, script = getCurrentTargetScript(), sep = '\u2009') {
  return formatMarksForScript(pat, script, sep);
}

const FLEX_DOT_SVG = '<svg class="pat-dot-svg" width="8" height="8" viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="3.4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

function renderUniformPatternHtml(pattern, script = getCurrentTargetScript()) {
  const m = getProsodyMarks(script);
  const map = { G: m.G, L: m.L, X: m.X };
  return Array.from(String(pattern || ''))
    .map(ch => {
      if (ch === 'X') {
        return `<span class="pat-ch pat-X" aria-label="Flexible">${FLEX_DOT_SVG}</span>`;
      }
      return `<span class="pat-ch pat-${ch}">${escapeHtml(map[ch] ?? ch)}</span>`;
    })
    .join('');
}

function fuzzySearchNorm(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/shh|sh/g, 's')
    .replace(/chh|ch/g, 'c')
    .replace(/aa/g, 'a')
    .replace(/ee|ii/g, 'i')
    .replace(/oo|uu/g, 'u')
    .replace(/ri(?=[sntdv])/g, 'r')
    .replace(/tubh|tup/g, 'tubh');
}

// ---------------------------------------------------------------------------
// Local Client-Side Transliteration Helper (100% Offline, Zero Latency)
// ---------------------------------------------------------------------------
function localTransliterate(text, source, target) {
  if (!text || !text.trim()) return text;
  return transliterate(text, source, target);
}

// ---------------------------------------------------------------------------
// Web Audio Tāla Beat Pulse (Gentle Synthesized Percussion)
// ---------------------------------------------------------------------------
function playTalaClick(kind) {
  try {
    if (!state.talaPlayer.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      state.talaPlayer.audioCtx = new AudioCtx();
    }
    const ctx = state.talaPlayer.audioCtx;
    if (ctx.state === 'suspended') ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const freq = kind === 'sam' ? 660 : (kind === 'accent' ? 490 : 340);
    const vol = kind === 'sam' ? 0.16 : (kind === 'accent' ? 0.11 : 0.06);

    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  } catch (_) {
    // AudioContext blocked or unsupported
  }
}

function stopTalaPulse() {
  state.talaPlayer.running = false;
  clearInterval(state.talaPlayer.timerId);
  state.talaPlayer.timerId = null;
  state.talaPlayer.beatIndex = 0;
  const btn = $('btn-tala-play');
  if (btn) btn.textContent = '▶ Tāla Pulse';
  document.querySelectorAll('.tala-beat-dot').forEach(d => d.classList.remove('now'));
}

function startTalaPulse() {
  const st = getActiveStanza();
  if (!st || st.mode !== 'bhajan') return;
  const tala = getTalaById(st.bhajanTalaId || 'keherwa');
  if (tala.beats <= 0) {
    showToast('Select a metered Tāla (e.g. Keherwa or Ādi) to play a beat pulse.');
    return;
  }

  stopTalaPulse();
  state.talaPlayer.running = true;
  $('btn-tala-play').textContent = '■ Stop Tāla';

  const tick = () => {
    const curTala = getTalaById(getActiveStanza()?.bhajanTalaId || 'keherwa');
    if (!curTala.beats) { stopTalaPulse(); return; }
    const b = state.talaPlayer.beatIndex % curTala.beats;
    const kind = b === 0 ? 'sam' : (curTala.accents.includes(b) ? 'accent' : 'beat');
    playTalaClick(kind);

    document.querySelectorAll('.tala-beat-dot').forEach((dot, i) => {
      dot.classList.toggle('now', i === b);
    });
    state.talaPlayer.beatIndex = (b + 1) % curTala.beats;
  };

  tick();
  const intervalMs = Math.round(60000 / Math.max(40, state.talaPlayer.bpm));
  state.talaPlayer.timerId = setInterval(tick, intervalMs);
}

function toggleTalaPulse() {
  if (state.talaPlayer.running) stopTalaPulse();
  else startTalaPulse();
}

// ---------------------------------------------------------------------------
// Composition Data Model & Persistence (localStorage + File Save/Load)
// ---------------------------------------------------------------------------
function makeDefaultBhajanLines(tune) {
  return (tune.lines || []).map(l => ({
    section: l.section || 'Line',
    ref: l.ref || '',
    lyric: ''
  }));
}

function normalizeStanza(s) {
  const mode = s.mode === 'bhajan' ? 'bhajan' : 'chandas';
  const tuneId = s.bhajanTuneId || 'raghupati-raghava';
  const customTune = s.customTune || null;
  const tune = getBhajanTuneById(tuneId, customTune);

  const bhajanLines = Array.isArray(s.bhajanLines) && s.bhajanLines.length > 0
    ? s.bhajanLines.map((l, idx) => ({
        section: typeof l.section === 'string' ? l.section : `Line ${idx + 1}`,
        ref: typeof l.ref === 'string' ? l.ref : '',
        lyric: typeof l.lyric === 'string' ? l.lyric : ''
      }))
    : makeDefaultBhajanLines(tune);

  return {
    id: s.id || uid('st'),
    mode,
    chandasId: s.chandasId || 'anustubh',
    customChandas: s.customChandas || null,
    padas: Array.isArray(s.padas) && s.padas.length >= 4
      ? s.padas.map(p => (typeof p === 'string' ? p : ''))
      : [s.padas?.[0] || '', s.padas?.[1] || '', s.padas?.[2] || '', s.padas?.[3] || ''],
    bhajanTuneId: tuneId,
    customTune,
    bhajanTalaId: s.bhajanTalaId || tune.talaId || 'keherwa',
    bhajanFlexMode: s.bhajanFlexMode === 'close' ? 'close' : 'singable',
    bhajanLines,
    meaning: typeof s.meaning === 'string' ? s.meaning : ''
  };
}

function createBlankComposition({ mode = 'chandas', chandasId = 'anustubh', bhajanTuneId = 'raghupati-raghava' } = {}) {
  const tune = getBhajanTuneById(bhajanTuneId);
  return {
    id: uid('comp'),
    version: 2,
    title: '',
    author: '',
    updatedAt: new Date().toISOString(),
    activeStanzaIndex: 0,
    stanzas: [
      normalizeStanza({
        id: uid('st'),
        mode,
        chandasId,
        bhajanTuneId,
        bhajanTalaId: tune.talaId,
        bhajanLines: makeDefaultBhajanLines(tune),
        padas: ['', '', '', ''],
        meaning: ''
      })
    ]
  };
}

function getActiveStanza() {
  const comp = state.composition;
  if (!comp || !comp.stanzas.length) return null;
  if (comp.activeStanzaIndex >= comp.stanzas.length) comp.activeStanzaIndex = 0;
  return comp.stanzas[comp.activeStanzaIndex];
}

function isBhajanMode(st = getActiveStanza()) {
  return st?.mode === 'bhajan';
}

function getActiveChandas() {
  const st = getActiveStanza();
  if (!st) return CHANDAS_DB[0];
  return getChandasById(st.chandasId, st.customChandas);
}

function getActiveTune() {
  const st = getActiveStanza();
  if (!st) return BHAJAN_TUNES_DB[0];
  return getBhajanTuneById(st.bhajanTuneId, st.customTune);
}

function loadDraftsFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_DRAFTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    state.drafts = Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    state.drafts = [];
  }
}

function persistDraftsToStorage() {
  try {
    state.composition.updatedAt = new Date().toISOString();
    const idx = state.drafts.findIndex(d => d.id === state.composition.id);
    const snapshot = structuredClone(state.composition);
    if (idx >= 0) state.drafts[idx] = snapshot;
    else state.drafts.unshift(snapshot);
    localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(state.drafts));
    localStorage.setItem(STORAGE_ACTIVE_KEY, state.composition.id);

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    $('autosave-status').textContent = `Auto-saved ${time}`;
  } catch (err) {
    console.warn('Auto-save failed:', err);
  }
}

function scheduleAutoSave() {
  $('autosave-status').textContent = 'Saving…';
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(persistDraftsToStorage, 450);
}

function saveCompositionToFile() {
  persistDraftsToStorage();
  const payload = {
    app: 'Viracitam',
    formatVersion: 2,
    exportedAt: new Date().toISOString(),
    composition: state.composition
  };
  const safeName = (state.composition.title || 'composition')
    .replace(/[^\p{L}\p{M}\p{N}\-_ ]/gu, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 48) || 'viracitam_composition';

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.viracitam.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast(`Saved "${safeName}.viracitam.json"`);
}

function loadCompositionFromJsonObject(parsed) {
  const comp = parsed?.composition || parsed;
  if (!comp || !Array.isArray(comp.stanzas) || comp.stanzas.length === 0) {
    throw new Error('File does not contain valid Viracitam composition stanzas.');
  }

  const normalized = {
    id: comp.id || uid('comp'),
    version: 2,
    title: typeof comp.title === 'string' ? comp.title : 'Loaded Composition',
    author: typeof comp.author === 'string' ? comp.author : '',
    updatedAt: new Date().toISOString(),
    activeStanzaIndex: Number.isInteger(comp.activeStanzaIndex) ? comp.activeStanzaIndex : 0,
    stanzas: comp.stanzas.map(normalizeStanza)
  };

  setActiveComposition(normalized);
  persistDraftsToStorage();
  showToast(`Loaded "${normalized.title}" (${normalized.stanzas.length} section${normalized.stanzas.length === 1 ? '' : 's'})`);
}

function handleFileUpload(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      loadCompositionFromJsonObject(parsed);
    } catch (err) {
      showToast(`Could not open file: ${err.message}`, 4000);
    }
  };
  reader.readAsText(file, 'utf-8');
}

function openSampleComposition(sample) {
  const copy = {
    id: uid('comp'),
    version: 2,
    title: sample.title,
    author: sample.author || '',
    updatedAt: new Date().toISOString(),
    activeStanzaIndex: 0,
    stanzas: sample.stanzas.map(s => normalizeStanza({ ...s, id: uid('st') }))
  };

  if (sample.script === 'iast') setTargetScript('iast', { persist: false, convertContent: false });
  else if (sample.script === 'telugu') setTargetScript('telugu', { persist: false, convertContent: false });
  else setTargetScript('devanagari', { persist: false, convertContent: false });

  setActiveComposition(copy);
  persistDraftsToStorage();
  closeModal('library-modal');
  if (copy.stanzas[0]?.mode === 'bhajan') {
    switchSidebarTab('tunes', { revealOnMobile: false });
  }
  setMobilePane('write');
  showToast(`Opened sample: ${sample.title}`);
}

function setActiveComposition(comp) {
  stopTalaPulse();
  state.composition = comp;
  state.composition.stanzas = comp.stanzas.map(normalizeStanza);
  state.activePadaIndex = 0;
  state.editingBhajanRefs = false;
  $('comp-title').value = comp.title || '';
  $('comp-author').value = comp.author || '';
  renderStanzaTabs();
  buildLineEditors();
  renderAllForActiveStanza();
  renderChandasList();
  renderTunesList();
}

function setStanzaCompositionMode(mode) {
  const st = getActiveStanza();
  if (!st || st.mode === mode) return;
  if (mode !== 'bhajan') stopTalaPulse();
  st.mode = mode;
  state.activePadaIndex = 0;
  state.editingBhajanRefs = false;

  if (mode === 'bhajan') {
    switchSidebarTab('tunes', { revealOnMobile: false });
    showToast(`Switched to Bhajan Mode (${getActiveTune().name})`);
  } else {
    switchSidebarTab('chandas', { revealOnMobile: false });
    showToast(`Switched to Padyam Mode (${getActiveChandas().name})`);
  }

  renderStanzaTabs();
  buildLineEditors();
  renderAllForActiveStanza();
  renderChandasList();
  renderTunesList();
  scheduleAutoSave();
}

// ---------------------------------------------------------------------------
// Target Script & Live Phonetic Typing
// ---------------------------------------------------------------------------
function getCurrentTargetScript() {
  return state.targetScript || 'devanagari';
}

function isPhoneticMode() {
  return Boolean(state.phoneticEnabled);
}

function updateScriptUiState() {
  const target = getCurrentTargetScript();
  const phonetic = isPhoneticMode();

  document.querySelectorAll('[data-target-script]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.targetScript === target);
  });

  const phoneticToggle = $('toggle-phonetic');
  if (phoneticToggle) phoneticToggle.checked = phonetic;
  $('phonetic-scheme').classList.toggle('hidden', !phonetic);
  $('phonetic-bar').classList.toggle('hidden', !phonetic);

  if (target === 'iast' && !phonetic) {
    $('quick-chars-bar').classList.remove('hidden');
  }

  document.querySelectorAll('.pada-input').forEach(inp => {
    inp.classList.remove('script-devanagari', 'script-iast', 'script-telugu');
    inp.classList.add(`script-${target}`);
  });

  // Sync default multi-script preview tab to active target script
  state.msPreviewScript = target;
  document.querySelectorAll('.ms-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.ms === target);
  });

  renderQuickMarksForScript(target);
  if (isBhajanMode()) {
    buildLineEditors();
  }
  renderAllForActiveStanza();
  renderChandasList();
  renderTunesList();
  renderAmarakoshaResults();
  renderVibhaktiTable();
  renderSandhiResult();
  renderGuideProsodyNotation();
  renderGlossary();
  if (state.tourOpen) renderTutorialStep();
  updatePhoneticBarFromActiveInput();
}

function convertLineTextToScript(line, prevScript, targetScript) {
  if (!line || !line.trim()) return line;
  const scheme = state.phoneticScheme === 'hk' ? 'hk' : 'itrans';
  return line.replace(/\S+/g, (token) => {
    const detected = detectScript(token);
    if (detected === targetScript) return token;
    let src = detected;
    if (detected === 'phonetic') {
      if (prevScript === 'iast') {
        src = 'iast';
      } else if (targetScript === 'iast' && !isPhoneticMode()) {
        return token;
      } else {
        src = scheme;
      }
    }
    return localTransliterate(token, src, targetScript);
  });
}

function convertCompositionSahityamToScript(prevScript, targetScript) {
  if (!state.composition?.stanzas) return false;
  let changed = false;

  for (const st of state.composition.stanzas) {
    if (st.mode === 'bhajan' && Array.isArray(st.bhajanLines)) {
      for (const item of st.bhajanLines) {
        if (!item?.lyric || !item.lyric.trim()) continue;
        const next = convertLineTextToScript(item.lyric, prevScript, targetScript);
        if (next !== item.lyric) {
          item.lyric = next;
          changed = true;
        }
      }
    } else if (Array.isArray(st.padas)) {
      st.padas = st.padas.map((line) => {
        if (!line || !line.trim()) return line;
        const next = convertLineTextToScript(line, prevScript, targetScript);
        if (next !== line) changed = true;
        return next;
      });
    }
  }

  if (changed) {
    const active = getActiveStanza();
    if (active && active.mode !== 'bhajan') {
      document.querySelectorAll('.pada-input').forEach((inp, idx) => {
        inp.value = active.padas[idx] || '';
      });
    }
  }
  return changed;
}

function setTargetScript(script, { persist = true, convertContent = true } = {}) {
  if (!['devanagari', 'iast', 'telugu'].includes(script)) return;
  const prevScript = state.targetScript || 'devanagari';
  state.targetScript = script;
  if (persist) {
    try {
      localStorage.setItem(STORAGE_SCRIPT_KEY, script);
    } catch (_) {
      // Ignore storage errors
    }
  }
  const converted = (convertContent && prevScript !== script)
    ? convertCompositionSahityamToScript(prevScript, script)
    : false;
  updateScriptUiState();
  if (converted) {
    scheduleAutoSave();
  }
}

function setPhoneticEnabled(enabled) {
  state.phoneticEnabled = Boolean(enabled);
  updateScriptUiState();
}

function getAsciiTokenAtCaret(inputEl) {
  const pos = inputEl.selectionStart ?? inputEl.value.length;
  const before = inputEl.value.slice(0, pos);
  const m = before.match(/([A-Za-z~^'.|]+)$/);
  if (!m) return null;
  return {
    token: m[1],
    start: pos - m[1].length,
    end: pos
  };
}

function updatePhoneticBarFromActiveInput() {
  const preview = $('phonetic-preview');
  if (!isPhoneticMode()) return;
  const activeInput = document.querySelector(`.pada-input[data-pada="${state.activePadaIndex}"]`);
  if (!activeInput) return;

  const found = getAsciiTokenAtCaret(activeInput);
  if (!found || !/[A-Za-z|']/.test(found.token)) {
    preview.innerHTML = 'Type English phonetics (e.g. <code>shloka</code>, <code>kRShNa</code>, <code>dharmaH</code>) — press <kbd>Space</kbd> or <kbd>Enter</kbd> to convert';
    return;
  }

  const target = getCurrentTargetScript();
  const candidates = getPhoneticCandidates(found.token, target, state.phoneticScheme);
  preview.innerHTML = `<span class="mono">${escapeHtml(found.token)}</span> → ` +
    candidates.map((c, idx) =>
      `<button type="button" class="phonetic-chip" data-cand-idx="${idx}" data-cand-text="${escapeHtml(c.text)}">
         ${escapeHtml(c.text)} <small>${c.label}</small>
       </button>`
    ).join('');

  preview.querySelectorAll('.phonetic-chip').forEach(chip => {
    chip.addEventListener('mousedown', (e) => {
      e.preventDefault();
      commitPhoneticToken(activeInput, chip.dataset.candText, ' ');
    });
  });
}

function setLineTextOnStanza(st, lineIdx, value) {
  if (st.mode === 'bhajan') {
    if (st.bhajanLines[lineIdx]) st.bhajanLines[lineIdx].lyric = value;
  } else {
    st.padas[lineIdx] = value;
  }
}

function getStanzaLinesArray(st) {
  if (st.mode === 'bhajan') {
    return st.bhajanLines.map(l => l.lyric || '');
  }
  const ch = getChandasById(st.chandasId, st.customChandas);
  return st.padas.slice(0, getChandasPadaCount(ch));
}

function commitPhoneticToken(inputEl, replacementText, suffix = '') {
  const found = getAsciiTokenAtCaret(inputEl);
  if (!found) return false;
  const val = inputEl.value;
  const nextVal = val.slice(0, found.start) + replacementText + suffix + val.slice(found.end);
  const nextCaret = found.start + replacementText.length + suffix.length;

  inputEl.value = nextVal;
  inputEl.setSelectionRange(nextCaret, nextCaret);

  const pIdx = Number(inputEl.dataset.pada);
  const st = getActiveStanza();
  if (st) {
    setLineTextOnStanza(st, pIdx, nextVal);
    onLineTextChanged(pIdx);
  }
  updatePhoneticBarFromActiveInput();
  return true;
}

function insertTextIntoActivePada(textToInsert) {
  const inputEl = document.querySelector(`.pada-input[data-pada="${state.activePadaIndex}"]`);
  if (!inputEl) return;
  inputEl.focus();

  const start = inputEl.selectionStart ?? inputEl.value.length;
  const end = inputEl.selectionEnd ?? inputEl.value.length;
  const val = inputEl.value;

  const needsLeadingSpace =
    textToInsert.length > 1 &&
    start > 0 &&
    !/\s/.test(val[start - 1]);
  const insertStr = (needsLeadingSpace ? ' ' : '') + textToInsert;

  const nextVal = val.slice(0, start) + insertStr + val.slice(end);
  const nextPos = start + insertStr.length;

  inputEl.value = nextVal;
  inputEl.setSelectionRange(nextPos, nextPos);

  const st = getActiveStanza();
  if (st) {
    setLineTextOnStanza(st, state.activePadaIndex, nextVal);
    onLineTextChanged(state.activePadaIndex);
  }
}

function convertActiveStanzaToTargetScript() {
  const st = getActiveStanza();
  if (!st) return;
  const target = getCurrentTargetScript();
  const scheme = state.phoneticScheme === 'hk' ? 'hk' : 'itrans';

  const currentLines = getStanzaLinesArray(st);
  const converted = currentLines.map((line) => {
    if (!line.trim()) return line;
    const detected = detectScript(line);
    const src = detected === 'phonetic' ? scheme : detected;
    return localTransliterate(line, src, target);
  });

  if (st.mode === 'bhajan') {
    converted.forEach((txt, i) => {
      if (st.bhajanLines[i]) st.bhajanLines[i].lyric = txt;
    });
  } else {
    st.padas = converted;
  }

  document.querySelectorAll('.pada-input').forEach((inp, idx) => {
    inp.value = converted[idx] || '';
  });
  renderAllForActiveStanza();
  scheduleAutoSave();
  showToast(`Converted stanza to ${target.toUpperCase()}`);
}

// ---------------------------------------------------------------------------
// Chandas Banner & Master Template Rendering
// ---------------------------------------------------------------------------
function renderMasterTemplateRow(label, pattern, yati = []) {
  if (!pattern) return '';
  const target = getCurrentTargetScript();
  const marks = getProsodyMarks(target);
  const yatiSet = new Set(yati);
  let html = `<div class="template-row">`;
  if (label) html += `<span class="template-row-label">${escapeHtml(label)}</span>`;

  const isAnustubh = pattern.includes('XXXX');
  let i = 0;
  while (i < pattern.length) {
    if (!isAnustubh && i + 3 <= pattern.length && !pattern.slice(i, i + 3).includes('X')) {
      const tri = pattern.slice(i, i + 3);
      const ganaByScript = {
        devanagari: { LGG: 'य', GGG: 'म', GGL: 'त', GLG: 'र', LGL: 'ज', GLL: 'भ', LLL: 'न', LLG: 'स' },
        iast:       { LGG: 'ya', GGG: 'ma', GGL: 'ta', GLG: 'ra', LGL: 'ja', GLL: 'bha', LLL: 'na', LLG: 'sa' },
        telugu:     { LGG: 'య', GGG: 'మ', GGL: 'త', GLG: 'ర', LGL: 'జ', GLL: 'భ', LLL: 'న', LLG: 'స' }
      };
      const ganaNames = ganaByScript[target] || ganaByScript.devanagari;
      html += `<span class="tpl-gana-group"><span class="tpl-gana-tag">${ganaNames[tri] || ''}</span>`;
      for (let k = 0; k < 3; k++) {
        const ch = pattern[i + k];
        const sym = ch === 'G' ? marks.G : marks.L;
        html += `<span class="tpl-mark ${ch}" title="Syllable ${i + k + 1}: ${ch === 'G' ? `Guru (${marks.G})` : `Laghu (${marks.L})`}">${sym}</span>`;
        if (yatiSet.has(i + k + 1)) {
          html += `</span><span class="tpl-yati" title="Yati after syllable ${i + k + 1}">| यति</span>`;
          if (k < 2) html += `<span class="tpl-gana-group">`;
        }
      }
      if (!yatiSet.has(i + 3)) html += `</span>`;
      i += 3;
    } else {
      const ch = pattern[i];
      const sym = ch === 'G' ? marks.G : (ch === 'L' ? marks.L : FLEX_DOT_SVG);
      const tip = ch === 'G' ? `Guru (${marks.G})` : (ch === 'L' ? `Laghu (${marks.L})` : `Flexible (${marks.X})`);
      html += `<span class="tpl-mark ${ch}" title="Syllable ${i + 1}: ${tip}">${sym}</span>`;
      if (yatiSet.has(i + 1)) {
        html += `<span class="tpl-yati" title="Yati after syllable ${i + 1}">| यति</span>`;
      }
      i++;
    }
  }
  html += `</div>`;
  return html;
}

function renderChandasBanner(verification) {
  const chandas = getActiveChandas();
  const target = getCurrentTargetScript();
  $('active-chandas-name').textContent = chandas.name;
  const scriptEl = $('active-chandas-scripts');
  scriptEl.className = `chandas-scripts script-${target}`;
  if (target === 'telugu') {
    scriptEl.textContent = chandas.telugu || '';
  } else if (target === 'devanagari') {
    scriptEl.textContent = chandas.deva || '';
  } else {
    scriptEl.textContent = '';
  }

  const fam = getChandasFamily(chandas);
  const famNative = fam
    ? (target === 'telugu' ? localTransliterate(fam.deva, 'devanagari', 'telugu') : (target === 'devanagari' ? fam.deva : ''))
    : '';
  const famText = fam ? `${fam.name}${famNative ? ` (${famNative})` : ''} • ` : '';
  const yatiText = chandas.yati && chandas.yati.length
    ? ` • Yati: ${chandas.yati.join(', ')}`
    : '';
  const unitLabel = (chandas.type === 'matravrtta' || typeof chandas.syllablesPerPada === 'string')
    ? ''
    : ' syllables/pāda';
  const ganaDisplay = localizeProsodyProse(
    target === 'devanagari'
      ? chandas.ganaFormula
      : localTransliterate(chandas.ganaFormula, 'devanagari', target),
    target
  );
  $('active-chandas-meta').textContent =
    `${famText}${chandas.syllablesPerPada}${unitLabel} • Gaṇas: ${ganaDisplay}${yatiText}`;

  const laksanaEl = $('active-chandas-laksana');
  laksanaEl.className = `chandas-laksana script-${target}`;
  laksanaEl.textContent = chandas.laksana
    ? (target === 'devanagari' ? chandas.laksana : localTransliterate(chandas.laksana, 'devanagari', target))
    : '';

  const marks = getProsodyMarks(target);
  const tplEl = $('master-template');
  if (chandas.type === 'matravrtta') {
    tplEl.innerHTML = `<div class="template-row">
      <span class="template-row-label">Mātrās:</span>
      ${chandas.targetMatras.map((m, idx) =>
        `<span class="tpl-gana-group">Pāda ${idx + 1}: <strong>${m}</strong> mātrās</span>`
      ).join('')}
      <span style="font-size:11.5px;color:var(--ink-muted);margin-left:6px;">(Laghu ${marks.L} = 1, Guru ${marks.G} = 2; odd 4-mātrā gaṇas avoid ${marks.L}${marks.G}${marks.L})</span>
    </div>`;
  } else if (chandas.type === 'anustubh' || chandas.type === 'ardhasama') {
    const yOdd = chandas.yatiPerPada ? chandas.yatiPerPada[0] : chandas.yati;
    const yEven = chandas.yatiPerPada ? chandas.yatiPerPada[1] : chandas.yati;
    tplEl.innerHTML =
      renderMasterTemplateRow('Pāda 1 & 3:', chandas.patterns[0], yOdd) +
      renderMasterTemplateRow('Pāda 2 & 4:', chandas.patterns[1], yEven);
  } else if (new Set(chandas.patterns).size > 1) {
    // Asymmetric Vedic meters (e.g. Uṣṇik 8+8+12, Kakubh 8+12+8, Bṛhatī 8+8+12+8, Satobṛhatī 12+8+12+8)
    tplEl.innerHTML = chandas.patterns
      .map((pat, idx) => renderMasterTemplateRow(`Pāda ${idx + 1} (${pat.length}):`, pat, chandas.yati))
      .join('');
  } else {
    const pCount = chandas.patterns.length;
    const label = pCount !== 4 ? `Pāda 1–${pCount}:` : 'Template:';
    tplEl.innerHTML = renderMasterTemplateRow(label, chandas.patterns[0], chandas.yati);
  }

  const badge = $('stanza-overall-badge');
  badge.className = 'status-badge';
  if (!verification || verification.overallStatus === 'empty') {
    badge.classList.add('badge-neutral');
    badge.textContent = 'Ready to compose';
  } else if (verification.overallStatus === 'valid') {
    badge.classList.add('badge-valid');
    badge.textContent = `✓ Chandas Met (${verification.validCount}/${verification.totalPadas} pādas)`;
  } else if (verification.overallStatus === 'invalid') {
    badge.classList.add('badge-invalid');
    badge.textContent = `✕ Meter Mismatch (${verification.validCount}/${verification.totalPadas} valid)`;
  } else {
    badge.classList.add('badge-progress');
    badge.textContent = `In Progress (${verification.validCount}/${verification.totalPadas} complete)`;
  }
}

// ---------------------------------------------------------------------------
// Bhajan Tune Banner & Tāla Beat Display
// ---------------------------------------------------------------------------
function renderBhajanBanner(analysis) {
  const st = getActiveStanza();
  const tune = getActiveTune();
  const tala = getTalaById(st.bhajanTalaId || tune.talaId);
  const target = getCurrentTargetScript();

  $('active-tune-name').textContent = tune.name;
  const tuneScriptEl = $('active-tune-scripts');
  tuneScriptEl.className = `chandas-scripts script-${target}`;
  if (target === 'telugu') {
    tuneScriptEl.textContent = tune.telugu && tune.telugu !== tune.name ? tune.telugu : '';
  } else if (target === 'devanagari') {
    tuneScriptEl.textContent = tune.deva && tune.deva !== tune.name ? tune.deva : '';
  } else {
    tuneScriptEl.textContent = '';
  }

  const ragaPart = tune.raga ? `Rāga: ${tune.raga} • ` : '';
  $('active-tune-meta').textContent = `${ragaPart}${tala.name} • ${st.bhajanLines.length} lines • Flexible singability guide`;

  $('bhajan-tala-select').value = tala.id;
  $('bhajan-flex-select').value = st.bhajanFlexMode || 'singable';
  $('btn-toggle-ref-edit').textContent = state.editingBhajanRefs ? '✓ Done Editing Ref' : '✎ Edit Ref Tune';

  // Tāla beat dots
  const beatsEl = $('tala-beats-display');
  if (tala.beats > 0) {
    beatsEl.innerHTML = Array.from({ length: tala.beats }, (_, i) => {
      const cls = i === 0 ? 'sam' : (tala.accents.includes(i) ? 'accent' : '');
      return `<span class="tala-beat-dot ${cls}">${i + 1}</span>`;
    }).join('');
  } else {
    beatsEl.innerHTML = `<span style="font-size:12px;color:var(--ink-muted);">Free / unmetered cadence</span>`;
  }
  $('tala-pattern-text').textContent = tala.pattern;

  const badge = $('bhajan-overall-badge');
  badge.className = 'status-badge';
  if (!analysis || analysis.overallStatus === 'empty') {
    badge.classList.add('badge-neutral');
    badge.textContent = 'Ready to compose';
  } else if (analysis.overallStatus === 'valid') {
    badge.classList.add('badge-valid');
    badge.textContent = `♪ Tune Fits (${analysis.avgFit}% singability)`;
  } else if (analysis.overallStatus === 'invalid') {
    badge.classList.add('badge-progress');
    badge.textContent = `~ Rhythm Drift (${analysis.avgFit}% fit)`;
  } else {
    badge.classList.add('badge-singable');
    badge.textContent = `In Progress (${analysis.goodCount}/${analysis.totalLines} lines)`;
  }
}

// ---------------------------------------------------------------------------
// Stanza Tabs & Line Editors (Chandas 4-Pāda OR Bhajan Multi-Line)
// ---------------------------------------------------------------------------
function renderStanzaTabs() {
  const comp = state.composition;
  const container = $('stanza-tabs');
  container.innerHTML = comp.stanzas.map((st, idx) => {
    let status = 'empty';
    let label = `Padyam ${idx + 1}`;
    if (st.mode === 'bhajan') {
      const an = verifyBhajanStanza(st.bhajanLines, { flexMode: st.bhajanFlexMode });
      status = an.overallStatus;
      label = `♪ Bhajan ${idx + 1}`;
    } else {
      const ch = getChandasById(st.chandasId, st.customChandas);
      const v = verifyStanza(st.padas, ch, { allowPadanta: state.allowPadanta });
      status = v.overallStatus;
    }
    const active = idx === comp.activeStanzaIndex ? 'active' : '';
    return `<button class="stanza-tab ${active}" data-stanza-idx="${idx}" role="tab">
      <span class="stanza-dot ${status}"></span>
      ${label}
    </button>`;
  }).join('');

  container.querySelectorAll('.stanza-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      stopTalaPulse();
      comp.activeStanzaIndex = Number(btn.dataset.stanzaIdx);
      state.activePadaIndex = 0;
      state.editingBhajanRefs = false;
      renderStanzaTabs();
      buildLineEditors();
      renderAllForActiveStanza();
      renderChandasList();
      renderTunesList();
    });
  });

  $('btn-del-stanza').disabled = comp.stanzas.length <= 1;
}

function wireLyricInputEvents(container) {
  container.querySelectorAll('.pada-input').forEach(inp => {
    const idx = Number(inp.dataset.pada);

    inp.addEventListener('focus', () => {
      state.activePadaIndex = idx;
      document.querySelectorAll('.pada-card').forEach(c => {
        c.classList.toggle('active-pada', Number(c.dataset.padaCard) === idx);
      });
      updatePhoneticBarFromActiveInput();
      renderVibhaktiTable();
    });

    inp.addEventListener('keyup', () => updatePhoneticBarFromActiveInput());
    inp.addEventListener('click', () => updatePhoneticBarFromActiveInput());

    inp.addEventListener('keydown', (e) => {
      if (isPhoneticMode() && (e.key === ' ' || e.key === 'Enter' || e.key === 'Tab')) {
        const found = getAsciiTokenAtCaret(inp);
        if (found && /[A-Za-z|']/.test(found.token)) {
          const cands = getPhoneticCandidates(found.token, getCurrentTargetScript(), state.phoneticScheme);
          if (cands.length > 0) {
            if (e.key === ' ') {
              commitPhoneticToken(inp, cands[0].text, '');
              return;
            }
            e.preventDefault();
            commitPhoneticToken(inp, cands[0].text, '');
            return;
          }
        }
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const nextInp = document.querySelector(`.pada-input[data-pada="${idx + 1}"]`);
        if (nextInp) nextInp.focus();
      }
    });

    inp.addEventListener('input', () => {
      const current = getActiveStanza();
      if (!current) return;
      setLineTextOnStanza(current, idx, inp.value);
      onLineTextChanged(idx);
    });
  });

  container.querySelectorAll('.pada-fit-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.fitPada);
      state.activePadaIndex = idx;
      fitAmarakoshaToPada(idx);
    });
  });
}

function buildLineEditors() {
  const st = getActiveStanza();
  const target = getCurrentTargetScript();
  const container = $('padas-container');

  // Toggle banners & mode switch UI
  const bhajan = isBhajanMode(st);
  $('chandas-banner').classList.toggle('hidden', bhajan);
  $('bhajan-banner').classList.toggle('hidden', !bhajan);
  $('btn-mode-chandas').classList.toggle('active', !bhajan);
  $('btn-mode-bhajan').classList.toggle('active', bhajan);

  if (!bhajan) {
    // CHANDAS MODE (supports 3-pāda Gāyatrī/Uṣṇik/Kakubh, 4-pāda standard, 5-pāda Paṅkti!)
    const chandas = getActiveChandas();
    const padaCount = getChandasPadaCount(chandas);
    while (st.padas.length < padaCount) st.padas.push('');
    if (state.activePadaIndex >= padaCount) state.activePadaIndex = 0;

    container.innerHTML = Array.from({ length: padaCount }, (_, idx) => `
      <div class="pada-card ${idx === state.activePadaIndex ? 'active-pada' : ''}" data-pada-card="${idx}">
        <div class="pada-header">
          <div class="pada-label">
            <span>Pāda ${idx + 1}</span>
            <span id="pada-badge-${idx}" class="status-badge badge-neutral">0</span>
          </div>
          <div class="pada-stats">
            <span id="pada-ganas-${idx}" class="mono" style="color:var(--ink-muted);font-size:11.5px;"></span>
            <button type="button" class="btn-link pada-fit-btn" data-fit-pada="${idx}" title="Find Lexicon nouns & verbs fitting remaining slots">
              Find Words →
            </button>
          </div>
        </div>
        <input
          type="text"
          class="pada-input script-${target}"
          data-pada="${idx}"
          value="${escapeHtml(st.padas[idx] || '')}"
          placeholder="Compose pāda ${idx + 1} here…"
          autocomplete="off"
          spellcheck="false"
        />
        <div id="pada-grid-${idx}" class="syllable-grid"></div>
        <div id="pada-notes-${idx}" class="pada-notes"></div>
      </div>
    `).join('');
  } else {
    // BHAJAN TUNE MULTI-LINE MODE
    container.innerHTML = st.bhajanLines.map((item, idx) => {
      const renderedRef = item.ref ? renderRefInScript(item.ref, target) : '';
      const refHtml = state.editingBhajanRefs
        ? `<div class="bhajan-ref-strip">
             <span class="bhajan-ref-label">Ref Tune:</span>
             <input type="text" class="bhajan-ref-input" data-ref-idx="${idx}" value="${escapeHtml(item.ref)}" placeholder="Paste original bhajan line for tune rhythm…" />
             <span id="bhajan-ref-meta-${idx}" class="bhajan-ref-meta"></span>
           </div>`
        : (item.ref
            ? `<div class="bhajan-ref-strip">
                 <span class="bhajan-ref-label">Tune Ref:</span>
                 <span class="bhajan-ref-text script-${target}">${escapeHtml(renderedRef)}</span>
                 <span id="bhajan-ref-meta-${idx}" class="bhajan-ref-meta"></span>
               </div>`
            : `<div class="bhajan-ref-strip">
                 <span class="bhajan-ref-label">Free Line:</span>
                 <span class="bhajan-ref-text" style="color:var(--ink-muted);font-family:var(--font-ui);font-size:12px;">No reference lyric set — click "Edit Ref Tune" to add one, or compose freely.</span>
                 <span id="bhajan-ref-meta-${idx}" class="bhajan-ref-meta"></span>
               </div>`);

      return `
        <div class="pada-card ${idx === state.activePadaIndex ? 'active-pada' : ''}" data-pada-card="${idx}">
          <div class="pada-header">
            <div class="pada-label">
              <input type="text" class="bhajan-section-input" data-sec-idx="${idx}" value="${escapeHtml(item.section || `Line ${idx + 1}`)}" aria-label="Section label" />
              <span id="pada-badge-${idx}" class="status-badge badge-neutral">0</span>
            </div>
            <div class="pada-stats">
              <span id="pada-ganas-${idx}" class="mono" style="color:var(--ink-muted);font-size:11.5px;"></span>
              <button type="button" class="btn-link pada-fit-btn" data-fit-pada="${idx}" title="Find Lexicon nouns & verbs fitting remaining tune slots">
                Find Words →
              </button>
              ${st.bhajanLines.length > 1
                ? `<button type="button" class="btn-link danger-text" data-del-bhajan-line="${idx}" title="Remove line">✕</button>`
                : ''}
            </div>
          </div>
          ${refHtml}
          <input
            type="text"
            class="pada-input script-${target}"
            data-pada="${idx}"
            value="${escapeHtml(item.lyric || '')}"
            placeholder="Write your new lyrics for ${escapeHtml(item.section || `Line ${idx + 1}`)}…"
            autocomplete="off"
            spellcheck="false"
          />
          <div id="pada-grid-${idx}" class="syllable-grid"></div>
          <div id="pada-notes-${idx}" class="pada-notes"></div>
        </div>
      `;
    }).join('');

    // Wire Bhajan-specific section/ref/delete controls
    container.querySelectorAll('.bhajan-section-input').forEach(inp => {
      inp.addEventListener('input', () => {
        const i = Number(inp.dataset.secIdx);
        if (st.bhajanLines[i]) {
          st.bhajanLines[i].section = inp.value;
          scheduleAutoSave();
          scheduleMultiScriptPreview();
        }
      });
    });

    container.querySelectorAll('.bhajan-ref-input').forEach(inp => {
      inp.addEventListener('input', () => {
        const i = Number(inp.dataset.refIdx);
        if (st.bhajanLines[i]) {
          st.bhajanLines[i].ref = inp.value;
          renderAllForActiveStanza();
          scheduleAutoSave();
        }
      });
    });

    container.querySelectorAll('[data-del-bhajan-line]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.delBhajanLine);
        if (st.bhajanLines.length <= 1) return;
        st.bhajanLines.splice(i, 1);
        state.activePadaIndex = Math.max(0, Math.min(state.activePadaIndex, st.bhajanLines.length - 1));
        buildLineEditors();
        renderAllForActiveStanza();
        scheduleAutoSave();
      });
    });
  }

  wireLyricInputEvents(container);
  $('stanza-meaning').value = st.meaning || '';
}

function renderPadaScansion(padaResult, chandas) {
  const idx = padaResult.padaIndex;
  const badgeEl = $(`pada-badge-${idx}`);
  const ganasEl = $(`pada-ganas-${idx}`);
  const gridEl = $(`pada-grid-${idx}`);
  const notesEl = $(`pada-notes-${idx}`);
  if (!badgeEl || !gridEl) return;

  badgeEl.className = 'status-badge';
  if (chandas.type === 'matravrtta') {
    const label = `${padaResult.actualMatras}/${padaResult.targetMatras} mātrās`;
    if (padaResult.isEmpty) { badgeEl.classList.add('badge-neutral'); badgeEl.textContent = label; }
    else if (padaResult.isValid) { badgeEl.classList.add('badge-valid'); badgeEl.textContent = `✓ ${label}`; }
    else if (padaResult.hasErrors) { badgeEl.classList.add('badge-invalid'); badgeEl.textContent = `✕ ${label}`; }
    else { badgeEl.classList.add('badge-progress'); badgeEl.textContent = label; }
  } else {
    const curLen = padaResult.scanned.syllables.length;
    const reqLen = padaResult.expectedPattern.length;
    const extraLabel = padaResult.vipulaName ? ` • ${padaResult.vipulaName}` : '';
    if (padaResult.isEmpty) {
      badgeEl.classList.add('badge-neutral');
      badgeEl.textContent = `0/${reqLen} akṣaras`;
    } else if (padaResult.isValid) {
      badgeEl.classList.add('badge-valid');
      badgeEl.textContent = `✓ ${curLen}/${reqLen}${extraLabel}`;
    } else if (padaResult.hasErrors) {
      badgeEl.classList.add('badge-invalid');
      badgeEl.textContent = `✕ ${curLen}/${reqLen} mismatch`;
    } else {
      badgeEl.classList.add('badge-progress');
      badgeEl.textContent = `${curLen}/${reqLen} akṣaras`;
    }
  }

  const targetScript = getCurrentTargetScript();
  ganasEl.textContent = padaResult.scanned.ganas.length
    ? `Gaṇas: ${padaResult.scanned.ganas.map(g => targetScript === 'telugu' ? g.telugu : (targetScript === 'iast' ? g.iast : g.name)).join(' ')} (${padaResult.scanned.matras}m)`
    : '';

  const marks = getProsodyMarks(targetScript);
  const yatiSet = new Set(padaResult.yati || []);
  const scriptCls = `script-${padaResult.scanned.script || 'devanagari'}`;
  let gridHtml = '';

  for (const slot of padaResult.slots) {
    const syl = slot.syllable;
    const wordGap = syl && syl.wordStart ? 'word-gap' : '';
    const tooltip = localizeProsodyProse(
      slot.note
        || (syl ? `Syllable ${slot.index + 1}: ${syl.devanagari} (${syl.iast}) — ${syl.weight === 'G' ? `Guru (${marks.G})` : `Laghu (${marks.L})`}: ${syl.reason}` : `Slot ${slot.index + 1}: expected ${slot.expected === 'G' ? `Guru (${marks.G})` : slot.expected === 'L' ? `Laghu (${marks.L})` : `Flexible (${marks.X})`}`),
      targetScript
    );

    let weightHtml = '';
    if (syl) {
      const actSym = syl.weight === 'G' ? marks.G : marks.L;
      weightHtml = `<span class="act-${syl.weight}">${actSym}</span>`;
      if (slot.status === 'mismatch' && slot.expected) {
        const expSym = slot.expected === 'G' ? marks.G : marks.L;
        weightHtml += `<span class="exp-hint">≠${expSym}</span>`;
      } else if (slot.status === 'extra') {
        weightHtml += `<span class="exp-hint">+</span>`;
      }
    } else if (slot.expected) {
      const expSym = slot.expected === 'G' ? marks.G : (slot.expected === 'L' ? marks.L : FLEX_DOT_SVG);
      weightHtml = `<span style="color:var(--ink-muted);display:inline-flex;align-items:center;">${expSym}</span>`;
    }

    gridHtml += `<div class="syl-cell status-${slot.status} ${wordGap}" title="${escapeHtml(tooltip)}">
      <span class="syl-idx">${slot.index + 1}</span>
      <span class="syl-text ${scriptCls}">${syl ? escapeHtml(syl.text) : '·'}</span>
      <span class="syl-weight">${weightHtml}</span>
    </div>`;

    if (yatiSet.has(slot.index + 1)) {
      gridHtml += `<div class="yati-sep" title="Yati after syllable ${slot.index + 1}">यति</div>`;
    }
  }
  gridEl.innerHTML = gridHtml;

  if (padaResult.notes && padaResult.notes.length > 0) {
    notesEl.innerHTML = padaResult.notes.map(n => {
      const isInfo = n.startsWith('Valid ') || n.startsWith('Need ') || n.startsWith('Yati advisory');
      return `<div class="pada-note-item ${isInfo ? 'info' : ''}">${escapeHtml(localizeProsodyProse(n, targetScript))}</div>`;
    }).join('');
  } else {
    notesEl.innerHTML = '';
  }
}

function renderBhajanLineAnalysis(lineRes) {
  const idx = lineRes.lineIndex;
  const badgeEl = $(`pada-badge-${idx}`);
  const ganasEl = $(`pada-ganas-${idx}`);
  const refMetaEl = $(`bhajan-ref-meta-${idx}`);
  const gridEl = $(`pada-grid-${idx}`);
  const notesEl = $(`pada-notes-${idx}`);
  if (!badgeEl || !gridEl) return;

  if (refMetaEl) {
    refMetaEl.textContent = lineRes.hasRef
      ? `${lineRes.refScanned.syllables.length} syl • ${lineRes.refMatras} mātrās`
      : '';
  }

  badgeEl.className = 'status-badge';
  if (lineRes.status === 'empty') {
    badgeEl.classList.add('badge-neutral');
    badgeEl.textContent = lineRes.hasRef ? `0/${lineRes.refMatras} mātrās` : 'Empty';
  } else if (lineRes.status === 'free') {
    badgeEl.classList.add('badge-singable');
    badgeEl.textContent = `${lineRes.userScanned.syllables.length} syl • ${lineRes.userMatras}m`;
  } else if (lineRes.status === 'valid') {
    badgeEl.classList.add('badge-valid');
    badgeEl.textContent = `♪ ${lineRes.userMatras}/${lineRes.refMatras}m • ${lineRes.fitScore}% fit`;
  } else if (lineRes.status === 'singable') {
    badgeEl.classList.add('badge-singable');
    badgeEl.textContent = `~ ${lineRes.userMatras}/${lineRes.refMatras}m • Singable (${lineRes.fitScore}%)`;
  } else if (lineRes.status === 'in_progress') {
    badgeEl.classList.add('badge-progress');
    badgeEl.textContent = `${lineRes.userMatras}/${lineRes.refMatras} mātrās`;
  } else {
    badgeEl.classList.add('badge-invalid');
    badgeEl.textContent = `△ ${lineRes.userMatras}/${lineRes.refMatras}m (${lineRes.fitScore}% fit)`;
  }

  ganasEl.textContent = lineRes.hasRef
    ? `${lineRes.userScanned.syllables.length}/${lineRes.refScanned.syllables.length} syl`
    : `${lineRes.userMatras} mātrās`;

  const target = getCurrentTargetScript();
  const marks = getProsodyMarks(target);
  const refScriptCls = `script-${target}`;
  const userScriptCls = `script-${lineRes.userScanned.script || target}`;

  let gridHtml = '';
  for (const slot of lineRes.slots) {
    const r = slot.refSyl;
    const u = slot.userSyl;
    const wordGap = (u && u.wordStart) || (!u && r && r.wordStart) ? 'word-gap' : '';
    const refTextCell = r ? (target === 'telugu' ? r.telugu : (target === 'iast' ? r.iast : r.devanagari)) : '·';

    let weightHtml = '';
    if (u) {
      const uSym = u.weight === 'G' ? marks.G : marks.L;
      weightHtml = `<span class="act-${u.weight}">${uSym}</span>`;
      if (r && r.weight !== u.weight) {
        const rSym = r.weight === 'G' ? marks.G : marks.L;
        const tagColor = slot.status === 'alt' ? 'var(--alt)' : 'var(--warn)';
        weightHtml += `<span style="font-size:10px;color:${tagColor}">/${rSym}</span>`;
      }
    } else if (r) {
      const rSym = r.weight === 'G' ? marks.G : marks.L;
      weightHtml = `<span style="color:var(--ink-muted)">${rSym}</span>`;
    }

    gridHtml += `<div class="syl-cell status-${slot.status} ${wordGap}" title="${escapeHtml(localizeProsodyProse(slot.note, target))}">
      ${lineRes.hasRef ? `<span class="syl-ref-top ${refScriptCls}">${escapeHtml(refTextCell)}</span>` : `<span class="syl-idx">${slot.index + 1}</span>`}
      <span class="syl-text ${userScriptCls}">${u ? escapeHtml(u.text) : '·'}</span>
      <span class="syl-weight">${weightHtml}</span>
    </div>`;
  }
  gridEl.innerHTML = gridHtml;

  if (lineRes.notes && lineRes.notes.length > 0) {
    notesEl.innerHTML = lineRes.notes.map(n => {
      const isInfo = n.startsWith('Singable') || n.startsWith('In progress');
      return `<div class="pada-note-item ${isInfo ? 'info' : ''}">${escapeHtml(localizeProsodyProse(n, target))}</div>`;
    }).join('');
  } else {
    notesEl.innerHTML = '';
  }
}

function renderAllForActiveStanza() {
  const st = getActiveStanza();
  if (!st) return;

  if (isBhajanMode(st)) {
    const analysis = verifyBhajanStanza(st.bhajanLines, {
      displayScript: getCurrentTargetScript(),
      flexMode: st.bhajanFlexMode || 'singable'
    });
    state.lastBhajanAnalysis = analysis;
    state.lastVerification = null;
    renderBhajanBanner(analysis);
    analysis.lines.forEach(renderBhajanLineAnalysis);
  } else {
    const chandas = getActiveChandas();
    const verification = verifyStanza(st.padas, chandas, {
      sourceScript: 'auto',
      allowPadanta: state.allowPadanta
    });
    state.lastVerification = verification;
    state.lastBhajanAnalysis = null;
    renderChandasBanner(verification);
    verification.padas.forEach(pr => renderPadaScansion(pr, chandas));
  }

  updateStanzaTabDot();
  scheduleMultiScriptPreview();
  renderVibhaktiTable();
}

function onLineTextChanged() {
  renderAllForActiveStanza();
  updatePhoneticBarFromActiveInput();
  scheduleAutoSave();
}

function updateStanzaTabDot() {
  const activeIdx = state.composition.activeStanzaIndex;
  const dot = document.querySelector(`.stanza-tab[data-stanza-idx="${activeIdx}"] .stanza-dot`);
  if (!dot) return;
  const status = state.lastBhajanAnalysis?.overallStatus || state.lastVerification?.overallStatus || 'empty';
  dot.className = `stanza-dot ${status}`;
}

// ---------------------------------------------------------------------------
// Live Multi-Script Preview (Devanagari / IAST / Telugu)
// ---------------------------------------------------------------------------
function scheduleMultiScriptPreview() {
  renderMultiScriptPreview();
}

function renderMultiScriptPreview() {
  const st = getActiveStanza();
  const outEl = $('multiscript-output');
  if (!st || !outEl) return;

  const target = state.msPreviewScript;
  outEl.className = `multiscript-output script-${target}`;

  const rawLines = getStanzaLinesArray(st);
  if (!rawLines.join('').trim()) {
    outEl.textContent = 'Your lyrics will appear here simultaneously in Devanagari, IAST, and Telugu Lipi…';
    return;
  }

  const scheme = state.phoneticScheme === 'hk' ? 'hk' : 'itrans';
  const lines = rawLines.map((line, idx) => {
    if (!line.trim()) return '';
    const detected = detectScript(line);
    const src = detected === 'phonetic' ? scheme : detected;
    const converted = localTransliterate(line, src, target);
    if (st.mode === 'bhajan' && st.bhajanLines[idx]?.section) {
      return `[${st.bhajanLines[idx].section}] ${converted}`;
    }
    return converted;
  });

  outEl.textContent = lines.filter(Boolean).join('\n');
}

// ---------------------------------------------------------------------------
// Sidebar Tab 1: Chandas Selector, Advisor & Auto-Detector
// ---------------------------------------------------------------------------
function initChandasFilters() {
  $('chandas-category').innerHTML = CHANDAS_CATEGORIES
    .map(c => `<option value="${c.id}">${c.label}</option>`)
    .join('');

  $('chandas-mood').innerHTML = RASA_MOODS
    .map(m => `<option value="${m.id}">${m.label}</option>`)
    .join('');
}

function renderChandasList() {
  const q = $('chandas-search').value.trim().toLowerCase();
  const qFuzzy = fuzzySearchNorm(q);
  const cat = $('chandas-category').value;
  const mood = $('chandas-mood').value;
  const st = getActiveStanza();
  const activeChandas = getActiveChandas();

  const filtered = CHANDAS_DB.filter(c => {
    if (cat !== 'all' && c.category !== cat) return false;
    if (mood !== 'all' && !(c.moods || []).includes(mood)) return false;
    if (!q) return true;
    const fam = getChandasFamily(c);
    const famStr = fam ? `${fam.name} ${fam.deva}` : '';
    const hay = `${c.name} ${c.deva} ${c.telugu} ${famStr} ${c.syllablesPerPada} ${c.ganaFormula} ${c.description}`.toLowerCase();
    return hay.includes(q) || (qFuzzy && fuzzySearchNorm(hay).includes(qFuzzy));
  });

  const listEl = $('chandas-list');
  if (!filtered.length) {
    listEl.innerHTML = `<div class="empty-state">No meters match your filter. Try clearing the search or defining a Custom Chandas above.</div>`;
    return;
  }

  const target = getCurrentTargetScript();
  listEl.innerHTML = filtered.map(c => {
    const selected = st && !isBhajanMode(st) && c.id === activeChandas.id ? 'selected' : '';
    const patHtml = c.patterns.length
      ? renderUniformPatternHtml(c.patterns[0], target)
      : escapeHtml(localizeProsodyProse(c.ganaFormula, target));
    const patClass = c.patterns.length ? 'chandas-item-pat pat-strip' : 'chandas-item-pat';
    const fam = getChandasFamily(c);
    const sylPart = typeof c.syllablesPerPada === 'string'
      ? c.syllablesPerPada
      : `${c.syllablesPerPada} syl`;
    const sylBadge = fam && c.type !== 'matravrtta' && c.type !== 'ardhasama'
      ? `${fam.name} • ${sylPart}`
      : sylPart;
    const scriptSub = target === 'telugu'
      ? `<div class="chandas-item-deva script-telugu">${escapeHtml(c.telugu)}</div>`
      : (target === 'devanagari'
          ? `<div class="chandas-item-deva">${escapeHtml(c.deva)}</div>`
          : '');
    return `<div class="chandas-item ${selected}" data-select-chandas="${c.id}">
      <div class="chandas-item-head">
        <span class="chandas-item-name">${escapeHtml(c.name)}</span>
        <span class="chandas-item-syl">${escapeHtml(sylBadge)}</span>
      </div>
      ${scriptSub}
      <div class="${patClass}">${patHtml}</div>
      <div class="chandas-item-desc">${escapeHtml(localizeProsodyProse(c.description, target))}</div>
    </div>`;
  }).join('');

  listEl.querySelectorAll('.chandas-item').forEach(el => {
    el.addEventListener('click', () => {
      const id = el.dataset.selectChandas;
      const current = getActiveStanza();
      if (!current) return;
      const prevCount = current.mode === 'chandas' ? getChandasPadaCount(getActiveChandas()) : 0;
      const wasBhajan = current.mode === 'bhajan';
      current.mode = 'chandas';
      current.chandasId = id;
      const nextCount = getChandasPadaCount(getActiveChandas());
      if (wasBhajan || prevCount !== nextCount) {
        stopTalaPulse();
        buildLineEditors();
      }
      renderStanzaTabs();
      renderAllForActiveStanza();
      renderChandasList();
      renderTunesList();
      scheduleAutoSave();
      setMobilePane('write');
      showToast(`Selected chandas: ${getActiveChandas().name}`);
    });
  });
}

function runAutoDetectMeter() {
  const st = getActiveStanza();
  if (!st) return;
  const matches = detectChandas(st.padas, { allowPadanta: state.allowPadanta });
  switchSidebarTab('chandas');

  const box = $('detect-results-box');
  const list = $('detect-results-list');
  box.classList.remove('hidden');

  if (!matches.length) {
    list.innerHTML = `<div style="font-size:12px;color:var(--ink-secondary);">Type at least one pāda to auto-detect matching meters.</div>`;
    return;
  }

  list.innerHTML = matches.map(m => `
    <div class="detect-row" data-apply-detect="${m.chandas.id}">
      <div>
        <strong>${escapeHtml(m.chandas.name)}</strong>
        <span style="color:var(--ink-muted);font-size:11.5px;"> (${escapeHtml(m.chandas.deva)})</span>
      </div>
      <span class="status-badge ${m.score >= 95 ? 'badge-valid' : 'badge-progress'}">${m.score}% match</span>
    </div>
  `).join('');

  list.querySelectorAll('.detect-row').forEach(row => {
    row.addEventListener('click', () => {
      st.mode = 'chandas';
      st.chandasId = row.dataset.applyDetect;
      buildLineEditors();
      renderAllForActiveStanza();
      renderChandasList();
      scheduleAutoSave();
      showToast(`Switched to ${getActiveChandas().name}`);
    });
  });
}

// ---------------------------------------------------------------------------
// Sidebar Tab 2: Bhajan Tunes (Dhun / Varṇamettu) Library & Custom Extractor
// ---------------------------------------------------------------------------
function initTalaSelects() {
  const optionsHtml = TALA_PRESETS
    .map(t => `<option value="${t.id}">${escapeHtml(t.name)}</option>`)
    .join('');
  $('bhajan-tala-select').innerHTML = optionsHtml;
  $('custom-tune-tala').innerHTML = optionsHtml;
}

function applyTuneToActiveStanza(tune, preserveExistingLyrics = true) {
  const st = getActiveStanza();
  if (!st) return;
  stopTalaPulse();

  const existingLyrics = preserveExistingLyrics
    ? st.bhajanLines.map(l => l.lyric || '')
    : [];

  st.mode = 'bhajan';
  st.bhajanTuneId = tune.id;
  st.customTune = tune.id === 'custom' ? structuredClone(tune) : null;
  st.bhajanTalaId = tune.talaId || 'keherwa';
  st.bhajanLines = tune.lines.map((l, idx) => ({
    section: l.section || `Line ${idx + 1}`,
    ref: l.ref || '',
    lyric: existingLyrics[idx] || ''
  }));

  const tala = getTalaById(st.bhajanTalaId);
  state.talaPlayer.bpm = tala.defaultBpm || 96;
  $('tala-bpm').value = state.talaPlayer.bpm;
  $('tala-bpm-label').textContent = `${state.talaPlayer.bpm} BPM`;

  state.activePadaIndex = 0;
  state.editingBhajanRefs = false;
  renderStanzaTabs();
  buildLineEditors();
  renderAllForActiveStanza();
  renderChandasList();
  renderTunesList();
  scheduleAutoSave();
}

function renderTunesList() {
  const q = $('tune-search').value.trim().toLowerCase();
  const qFuzzy = fuzzySearchNorm(q);
  const st = getActiveStanza();
  const activeTune = getActiveTune();

  const filtered = BHAJAN_TUNES_DB.filter(t => {
    if (!q) return true;
    const tala = getTalaById(t.talaId);
    const hay = `${t.name} ${t.deva} ${t.telugu} ${t.raga} ${tala.name} ${t.description} ${t.lines.map(l => l.ref).join(' ')}`.toLowerCase();
    return hay.includes(q) || (qFuzzy && fuzzySearchNorm(hay).includes(qFuzzy));
  });

  const listEl = $('tunes-list');
  if (!filtered.length) {
    listEl.innerHTML = `<div class="empty-state">No bhajan tunes matched. Paste any bhajan lyrics in the Custom Tune builder above!</div>`;
    return;
  }

  const target = getCurrentTargetScript();
  listEl.innerHTML = filtered.map(t => {
    const selected = st && isBhajanMode(st) && t.id === activeTune.id ? 'selected' : '';
    const tala = getTalaById(t.talaId);
    const nativeName = target === 'telugu' ? t.telugu : (target === 'devanagari' ? t.deva : '');
    const subLine = nativeName ? `${nativeName} • ${t.raga || tala.name}` : (t.raga || tala.name);
    const refPreview = t.lines[0]?.ref ? renderRefInScript(t.lines[0].ref, target) : '';
    return `<div class="chandas-item ${selected}" data-select-tune="${t.id}">
      <div class="chandas-item-head">
        <span class="chandas-item-name">♪ ${escapeHtml(t.name)}</span>
        <span class="chandas-item-syl">${tala.beats ? `${tala.beats}-beat` : 'Free'}</span>
      </div>
      <div class="chandas-item-deva script-${target}">${escapeHtml(subLine)}</div>
      <div class="chandas-item-pat script-${target}">${escapeHtml(refPreview)}</div>
      <div class="chandas-item-desc">${escapeHtml(t.description)}</div>
    </div>`;
  }).join('');

  listEl.querySelectorAll('.chandas-item').forEach(el => {
    el.addEventListener('click', () => {
      const tune = getBhajanTuneById(el.dataset.selectTune);
      applyTuneToActiveStanza(tune, true);
      setMobilePane('write');
      showToast(`Selected bhajan tune: ${tune.name}`);
    });
  });
}

// ---------------------------------------------------------------------------
// Sidebar Tab 3: Amarakośa & Classical Synonym Suggester (Meter & Tune-Aware!)
// ---------------------------------------------------------------------------
function initAmarakoshaFilters() {
  const sel = $('kosha-varga');
  const prev = sel.value || 'all';
  sel.innerHTML = getAmarakoshaVargas()
    .map(v => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.label)}</option>`)
    .join('');
  sel.value = prev;
}

function fitAmarakoshaToPada(lineIdx = state.activePadaIndex) {
  switchSidebarTab('amarakosha');

  if (isBhajanMode()) {
    const an = state.lastBhajanAnalysis;
    const lr = an?.lines[lineIdx];
    if (!lr) return;
    if (!lr.hasRef) {
      $('kosha-meter').value = '';
      showToast('Add a reference tune line or type a G/L pattern to filter synonyms.');
      renderAmarakoshaResults();
      return;
    }
    const rem = lr.remainingPattern;
    if (!rem) {
      showToast(`${lr.section} has reached the reference tune length (${lr.refScanned.syllables.length} syl).`);
      return;
    }
    $('kosha-meter').value = rem;
    $('kosha-meter-hint').innerHTML =
      `Matching remaining tune cadence of <strong>${escapeHtml(lr.section)}</strong>: <strong>${formatPatternMarks(rem)}</strong> (<code>${rem}</code>, ~${lr.remainingMatras} mātrās left). Click any word to insert!`;
    renderAmarakoshaResults();
    return;
  }

  const v = state.lastVerification;
  if (!v || !v.padas[lineIdx]) return;

  const pr = v.padas[lineIdx];
  if (v.chandas.type === 'matravrtta') {
    showToast(`Pāda ${lineIdx + 1} needs ${pr.remainingMatras} more mātrās.`);
    $('kosha-meter').value = '';
    renderAmarakoshaResults();
    return;
  }

  const rem = pr.remainingPattern;
  if (!rem) {
    showToast(`Pāda ${lineIdx + 1} is already full! Clear syllables or enter a custom G/L pattern.`);
    return;
  }

  $('kosha-meter').value = rem;
  $('kosha-meter-hint').innerHTML =
    `Showing synonyms fitting Pāda ${lineIdx + 1}'s remaining slots: <strong>${formatPatternMarks(rem)}</strong> (<code>${rem}</code>). Click any word to insert!`;
  renderAmarakoshaResults();
}

function updateKoshaSearchPlaceholder() {
  const input = $('kosha-search');
  if (!input) return;
  if (state.koshaScope === 'verbs') {
    const vStats = getKriyapadaStats();
    input.placeholder = `Search ${vStats.words} poetic verbs (protect, bow, give, shine, pātu, vande)…`;
    return;
  }
  const stats = getAmarakoshaStats();
  if (stats?.words) {
    input.placeholder = `Search ${stats.words.toLocaleString()} Amarakośa words & verbs (e.g. lotus, king, protect, bow)…`;
  } else {
    input.placeholder = 'Search meaning (lotus, protect, bow, shiva) or Sanskrit word…';
  }
}

function setKoshaScope(scope) {
  state.koshaScope = scope;
  document.querySelectorAll('[data-kosha-scope]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.koshaScope === scope);
  });
  const vargaEl = $('kosha-varga');
  if (vargaEl) vargaEl.classList.toggle('hidden', scope === 'verbs');
  updateKoshaSearchPlaceholder();
  renderAmarakoshaResults();
}

function renderAmarakoshaResults() {
  const query = $('kosha-search').value;
  const varga = $('kosha-varga').value;
  const meterPattern = $('kosha-meter').value;
  const targetScript = getCurrentTargetScript();
  const scope = state.koshaScope || 'all';

  let results = [];
  if (scope === 'verbs') {
    results = searchKriyapadani({ query, meterPattern, maxResults: 25 });
  } else if (scope === 'nouns') {
    results = searchAmarakosha({ query, varga, meterPattern, maxResults: 35 });
  } else {
    const nounRes = searchAmarakosha({ query, varga, meterPattern, maxResults: 30 });
    const includeVerbs = varga === 'all';
    const verbRes = includeVerbs ? searchKriyapadani({ query, meterPattern, maxResults: 12 }) : [];
    if (query.trim() || meterPattern.trim()) {
      results = [...nounRes, ...verbRes]
        .sort((a, b) => (b.score || 0) - (a.score || 0))
        .slice(0, 35);
    } else {
      results = [...nounRes.slice(0, 26), ...verbRes.slice(0, 6)];
    }
  }
  const container = $('kosha-results');

  if (!results.length) {
    container.innerHTML = `<div class="empty-state">No entries matched. Try another concept (e.g. <em>lotus, moon, king, protect, bow, give</em>) or clear the Guru-Laghu meter filter.</div>`;
    return;
  }

  const lineLabel = isBhajanMode()
    ? (getActiveStanza()?.bhajanLines[state.activePadaIndex]?.section || `Line ${state.activePadaIndex + 1}`)
    : `Pāda ${state.activePadaIndex + 1}`;

  container.innerHTML = results.map(entry => {
    const headPrimary = targetScript === 'telugu'
      ? (entry.headTelugu || (entry.headDeva ? localTransliterate(entry.headDeva, 'devanagari', 'telugu') : entry.concept))
      : (targetScript === 'iast' ? (entry.headIast || entry.concept) : (entry.headDeva || entry.concept));
    const headSecondary = targetScript === 'iast' ? '' : (entry.headIast || '');
    const headHtml = entry.headSingleWord
      ? `<button type="button" class="kosha-head-btn" data-insert-word="${escapeHtml(headPrimary)}" title="Click to insert headword ${escapeHtml(headPrimary)} into ${lineLabel}">
           <span class="kosha-concept script-${targetScript}">${escapeHtml(headPrimary)}</span>
           ${headSecondary ? `<small class="kosha-head-iast">${escapeHtml(headSecondary)}</small>` : ''}
         </button>`
      : `<span class="kosha-concept script-${targetScript}">${escapeHtml(headPrimary)} ${headSecondary ? `<small class="kosha-head-iast">${escapeHtml(headSecondary)}</small>` : ''}</span>`;

    const rightMeta = entry.isVerbGroup
      ? `<span class="kosha-verb-badge">क्रिया</span>`
      : (entry.headSingleWord
          ? `<button type="button" class="kosha-decl-btn" data-open-vibhakti="${escapeHtml(headPrimary)}" title="Open Vibhakti declension table for ${escapeHtml(headPrimary)}">विभक्ति</button>`
          : '');

    const verseDisplay = entry.verse
      ? (targetScript === 'devanagari' ? entry.verse : localTransliterate(entry.verse, 'devanagari', targetScript))
      : '';
    const extraTeluguGloss = targetScript === 'telugu' && entry.teluguGloss
      ? ` • <span class="script-telugu">${escapeHtml(entry.teluguGloss)}</span>`
      : '';

    return `
    <div class="kosha-card">
      <div class="kosha-card-head">
        ${headHtml}
        <div class="kosha-card-actions">
          ${rightMeta}
          <span class="kosha-source">${escapeHtml(entry.source)}</span>
        </div>
      </div>
      ${entry.english ? `<div class="kosha-english">${escapeHtml(entry.english)}${extraTeluguGloss}</div>` : ''}
      ${verseDisplay ? `<div class="kosha-verse script-${targetScript}">${escapeHtml(verseDisplay)}</div>` : ''}
      <div class="kosha-chips">
        ${entry.words.map(w => {
          const displayWord = targetScript === 'telugu' ? w.telugu : (targetScript === 'iast' ? w.iast : w.deva);
          const fitClass = meterPattern.trim()
            ? (w.fit === 'exact' ? 'fit-exact' : (w.fit === 'closed' ? 'fit-closed' : ''))
            : '';
          const patMark = formatPatternMarks(w.pattern) + (w.fit === 'closed' && meterPattern.trim() ? '*' : '');
          const glossPart = w.gloss ? ` "${w.gloss}"` : '';
          const iastNote = targetScript === 'iast' ? '' : ` • ${w.iast}`;
          const tip = `${displayWord}${iastNote} (${w.gender.abbr})${glossPart} — ${w.syllables} syl, ${w.matras}m (${w.pattern}). Click to insert into ${lineLabel}.`;
          return `<button type="button" class="syn-chip ${fitClass}" data-insert-word="${escapeHtml(displayWord)}" title="${escapeHtml(tip)}">
            <span class="syn-word script-${targetScript}">${escapeHtml(displayWord)}</span>
            <span class="syn-meta">${escapeHtml(patMark)}</span>
          </button>`;
        }).join('')}
      </div>
    </div>
  `;
  }).join('');

  container.querySelectorAll('[data-insert-word]').forEach(btn => {
    btn.addEventListener('click', () => {
      const word = btn.dataset.insertWord;
      insertTextIntoActivePada(word);
      showToast(`Inserted "${word}" into ${lineLabel}`);
    });
  });

  container.querySelectorAll('[data-open-vibhakti]').forEach(btn => {
    btn.addEventListener('click', () => {
      const word = btn.dataset.openVibhakti;
      $('vibhakti-word').value = word;
      $('vibhakti-gender').value = 'auto';
      switchSidebarTab('grammar');
      switchGrammarView('vibhakti');
      renderVibhaktiTable();
    });
  });
}

// ---------------------------------------------------------------------------
// Sidebar Tab 4 & 5: Grammar (Vibhakti & Sandhi) + Guide & Glossary
// ---------------------------------------------------------------------------
function switchGrammarView(viewId) {
  state.grammarView = viewId;
  document.querySelectorAll('[data-grammar-view]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.grammarView === viewId);
  });
  document.querySelectorAll('.grammar-subpanel').forEach(p => {
    p.classList.toggle('active', p.id === `grammar-view-${viewId}`);
  });
}

function getActiveLineRemainingPattern() {
  if (isBhajanMode()) {
    const lr = state.lastBhajanAnalysis?.lines[state.activePadaIndex];
    return lr?.hasRef ? (lr.remainingPattern || '') : '';
  }
  const pr = state.lastVerification?.padas[state.activePadaIndex];
  if (!pr || state.lastVerification?.chandas?.type === 'matravrtta') return '';
  return pr.remainingPattern || '';
}

function ensureVidyutReady() {
  if (isVidyutLoaded()) return;
  loadVidyutGrammar().then(() => {
    renderVibhaktiTable();
  });
}

function renderVibhaktiTable() {
  const outEl = $('vibhakti-output');
  const wordInput = $('vibhakti-word');
  if (!outEl || !wordInput) return;

  const rawWord = wordInput.value.trim();
  const gender = $('vibhakti-gender')?.value || 'auto';
  const targetScript = getCurrentTargetScript();

  if (!rawWord) {
    outEl.innerHTML = `<div class="empty-state" style="padding:12px;">Enter a Sanskrit noun or pronoun stem above (e.g. <em>राम, कमल, नदी, राजन्, मनस्</em>) to see all 8 Vibhaktis.</div>`;
    return;
  }

  const table = generateVibhaktiTable(rawWord, gender, targetScript);
  if (!table) {
    outEl.innerHTML = `<div class="empty-state" style="padding:12px;">Could not parse "${escapeHtml(rawWord)}" as a Sanskrit word.</div>`;
    return;
  }
  if (table.loading) {
    outEl.innerHTML = `<div class="empty-state" style="padding:12px;">Loading Pāṇinian grammar engine…</div>`;
    if (state.activeSideTab === 'grammar') {
      ensureVidyutReady();
    }
    return;
  }
  if (table.failed || table.unsupported) {
    outEl.innerHTML = `<div class="empty-state" style="padding:12px;text-align:left;border:1px dashed var(--border-strong);border-radius:6px;background:var(--bg-surface);">${escapeHtml(table.reason)}</div>`;
    return;
  }

  const remPattern = getActiveLineRemainingPattern();
  const lineLabel = isBhajanMode()
    ? (getActiveStanza()?.bhajanLines[state.activePadaIndex]?.section || `Line ${state.activePadaIndex + 1}`)
    : `Pāda ${state.activePadaIndex + 1}`;

  let fitCount = 0;
  const rowsHtml = table.rows.map(row => {
    const cellsHtml = row.cells.map(cell => {
      if (!cell.slp) {
        return `<td class="vib-cell-empty">—</td>`;
      }
      const allForms = [cell, ...(cell.alternates || [])];
      const buttonsHtml = allForms.map((f, fIdx) => {
        const fit = remPattern ? matchWordToPattern(f, remPattern) : null;
        if (fit) fitCount++;
        const fitClass = fit === 'exact' ? 'fit-exact' : (fit === 'closed' ? 'fit-closed' : '');
        const altClass = fIdx > 0 ? 'vib-cell-alt' : '';
        const patMark = formatPatternMarks(f.pattern) + (fit === 'closed' ? '*' : '');
        const tip = `${f.deva} (${f.iast}) — ${row.vibhakti.name}${fIdx > 0 ? ' (optional vikalpa)' : ''}, ${f.syllables} syl, ${f.matras}m (${f.pattern}). Click to insert into ${lineLabel}.`;
        return `<button type="button" class="vib-cell-btn ${fitClass} ${altClass}" data-vib-insert="${escapeHtml(f.text)}" title="${escapeHtml(tip)}">
          <span class="vib-cell-word script-${targetScript}">${escapeHtml(f.text)}</span>
          <span class="vib-cell-pat">${escapeHtml(patMark)}</span>
        </button>`;
      }).join('');
      return `<td><div class="vib-cell-stack">${buttonsHtml}</div></td>`;
    }).join('');
    return `<tr>
      <td class="vib-row-label" title="${escapeHtml(row.vibhakti.name)}">
        <span class="vib-row-deva">${escapeHtml(row.vibhakti.deva)}</span>
        <span class="vib-row-num">${escapeHtml(row.vibhakti.name.split(' ')[1] || row.vibhakti.key)}</span>
      </td>
      ${cellsHtml}
    </tr>`;
  }).join('');

  outEl.innerHTML = `
    <div class="vibhakti-meta">
      <span class="vibhakti-paradigm">${escapeHtml(table.stemDisplay)} — ${escapeHtml(table.paradigm)}</span>
      ${remPattern && fitCount > 0
        ? `<span class="vibhakti-fit-note" title="Highlighted cells match ${lineLabel}'s remaining pattern ${remPattern}">✦ ${fitCount} fit ${escapeHtml(lineLabel)}</span>`
        : ''}
    </div>
    <table class="vibhakti-table">
      <thead>
        <tr>
          <th>विभक्तिः</th>
          <th>एकवचनम्</th>
          <th>द्विवचनम्</th>
          <th>बहुवचनम्</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;

  outEl.querySelectorAll('[data-vib-insert]').forEach(btn => {
    btn.addEventListener('click', () => {
      const word = btn.dataset.vibInsert;
      insertTextIntoActivePada(word);
      showToast(`Inserted "${word}" into ${lineLabel}`);
    });
  });
}

function renderSandhiResult() {
  const outEl = $('sandhi-output');
  const w1El = $('sandhi-w1');
  const w2El = $('sandhi-w2');
  if (!outEl || !w1El || !w2El) return;

  const w1 = w1El.value.trim();
  const w2 = w2El.value.trim();
  if (!w1 || !w2) {
    outEl.innerHTML = `<div class="empty-state" style="padding:12px;">Enter two Sanskrit words above to join them with Pāṇinian Sandhi rules.</div>`;
    return;
  }

  const targetScript = getCurrentTargetScript();
  const res = joinSandhi(w1, w2, targetScript);
  if (!res) {
    outEl.innerHTML = `<div class="empty-state" style="padding:12px;">Could not parse input words.</div>`;
    return;
  }

  const sylDiff = res.afterProsody.syllables - res.beforeProsody.syllables;
  const matraDiff = res.afterProsody.matras - res.beforeProsody.matras;
  const deltaStr = sylDiff === 0 && matraDiff === 0
    ? 'Same syllable & mātrā count'
    : `${sylDiff > 0 ? '+' : ''}${sylDiff} syl, ${matraDiff > 0 ? '+' : ''}${matraDiff} mātrā`;

  const lineLabel = isBhajanMode()
    ? (getActiveStanza()?.bhajanLines[state.activePadaIndex]?.section || `Line ${state.activePadaIndex + 1}`)
    : `Pāda ${state.activePadaIndex + 1}`;

  const altsHtml = (res.alternates && res.alternates.length)
    ? `<div class="sandhi-alts">
        <span class="sandhi-alts-label">Optional (vikalpa):</span>
        ${res.alternates.map(alt => `
          <button type="button" class="sandhi-alt-btn" data-sandhi-insert="${escapeHtml(alt.text)}" title="${escapeHtml(`${alt.deva} (${alt.iast}) — ${alt.label}; ${alt.prosody.syllables} syl, ${alt.prosody.matras}m. Click to insert into ${lineLabel}.`)}">
            <span class="script-${targetScript}">${escapeHtml(alt.text)}</span>
            <span class="sandhi-alt-pat">${escapeHtml(formatPatternMarks(alt.prosody.pattern))}</span>
          </button>
        `).join('')}
      </div>`
    : '';

  outEl.innerHTML = `
    <div class="sandhi-result-card">
      <div class="sandhi-result-top">
        <span class="sandhi-joined-word script-${targetScript}">${escapeHtml(res.joinedText)}</span>
        <button type="button" class="btn btn-sm btn-primary" id="btn-insert-sandhi" title="Insert joined form into ${escapeHtml(lineLabel)}">＋ Insert</button>
      </div>
      ${altsHtml}
      <div class="sandhi-rule-name">${escapeHtml(res.ruleName)}</div>
      ${res.sutra ? `<div class="sandhi-sutra">पाणिनिसूत्रम्: ${escapeHtml(res.sutra)}</div>` : ''}
      <div class="sandhi-prosody-diff">
        <div class="sandhi-prosody-row">
          <span>Before (${res.beforeProsody.syllables} syl, ${res.beforeProsody.matras}m):</span>
          <span>${formatPatternMarks(res.beforeProsody.pattern)}</span>
        </div>
        <div class="sandhi-prosody-row">
          <span>After (${res.afterProsody.syllables} syl, ${res.afterProsody.matras}m):</span>
          <span>${formatPatternMarks(res.afterProsody.pattern)}</span>
        </div>
        <div class="sandhi-delta">${escapeHtml(deltaStr)}</div>
      </div>
    </div>
  `;

  $('btn-insert-sandhi')?.addEventListener('click', () => {
    insertTextIntoActivePada(res.joinedText);
    showToast(`Inserted "${res.joinedText}" into ${lineLabel}`);
  });
  outEl.querySelectorAll('[data-sandhi-insert]').forEach(btn => {
    btn.addEventListener('click', () => {
      const txt = btn.dataset.sandhiInsert;
      insertTextIntoActivePada(txt);
      showToast(`Inserted "${txt}" into ${lineLabel}`);
    });
  });
}

// ---------------------------------------------------------------------------
// Sidebar Tab 5: Glossary & Script-Aware Prosody Reference Renderer
// ---------------------------------------------------------------------------
function renderGuideProsodyNotation() {
  const target = getCurrentTargetScript();
  const marks = getProsodyMarks(target);

  const glHead = $('guide-gl-heading');
  if (glHead) glHead.textContent = `Guru (${marks.G}) & Laghu (${marks.L}) Rules`;
  const laghuLbl = $('guide-laghu-label');
  if (laghuLbl) laghuLbl.textContent = `Laghu (${marks.L}, 1 mātrā):`;
  const guruLbl = $('guide-guru-label');
  if (guruLbl) guruLbl.textContent = `Guru (${marks.G}, 2 mātrās):`;

  const ganaHead = $('guide-gana-heading');
  if (ganaHead) {
    const mnemonic = target === 'telugu'
      ? 'యమాతారాజభానసలగమ్'
      : (target === 'iast' ? 'yamātārājabhānasalagām' : 'यमाताराजभानसलगाम्');
    ganaHead.textContent = `Trika Gaṇas (${mnemonic})`;
  }

  const ganaTable = $('guide-gana-table');
  if (ganaTable) {
    const rows = [
      ['य', 'య', 'ya',  'LGG'],
      ['म', 'మ', 'ma',  'GGG'],
      ['त', 'త', 'ta',  'GGL'],
      ['र', 'ర', 'ra',  'GLG'],
      ['ज', 'జ', 'ja',  'LGL'],
      ['भ', 'భ', 'bha', 'GLL'],
      ['न', 'న', 'na',  'LLL'],
      ['स', 'స', 'sa',  'LLG']
    ];
    ganaTable.innerHTML = rows.map(([deva, tel, iast, pat]) => {
      const lbl = target === 'telugu' ? `${tel} (${iast})` : (target === 'iast' ? iast : `${deva} (${iast})`);
      const spaced = formatPatternMarks(pat, target, ' ');
      return `<div><strong class="script-${target}">${escapeHtml(lbl)}</strong> <span>${escapeHtml(spaced)}</span></div>`;
    }).join('');
  }
}

function renderGlossary() {
  const container = $('glossary-list');
  if (!container) return;
  const target = getCurrentTargetScript();
  const q = ($('glossary-search')?.value || '').trim().toLowerCase();
  const qFuzzy = fuzzySearchNorm(q);

  const items = GLOSSARY_TERMS.filter(item => {
    if (!q) return true;
    const hay = `${item.term} ${item.deva} ${item.def}`.toLowerCase();
    return hay.includes(q) || (qFuzzy && fuzzySearchNorm(hay).includes(qFuzzy));
  });

  if (!items.length) {
    container.innerHTML = `<div class="empty-state" style="padding:10px;">No glossary term matched "${escapeHtml(q)}".</div>`;
    return;
  }

  container.innerHTML = items.map(item => `
    <div class="glossary-item">
      <div class="glossary-term">${escapeHtml(localizeProsodyProse(item.term, target))}<span class="glossary-deva">${escapeHtml(item.deva)}</span></div>
      <div class="glossary-def">${escapeHtml(localizeProsodyProse(item.def, target))}</div>
    </div>
  `).join('');
}

// ---------------------------------------------------------------------------
// Sidebar Tab Switching & Mobile App Navigation
// ---------------------------------------------------------------------------
function isMobileViewport() {
  return window.matchMedia('(max-width: 900px)').matches;
}

function updateMobileNavActive() {
  const activeKey = state.mobilePane === 'write' ? 'write' : (state.activeSideTab || 'chandas');
  document.querySelectorAll('.mob-nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mobNav === activeKey);
  });
}

function setMobilePane(pane) {
  state.mobilePane = pane === 'sidebar' ? 'sidebar' : 'write';
  document.body.classList.toggle('mobile-pane-sidebar', state.mobilePane === 'sidebar');
  updateMobileNavActive();
  if (isMobileViewport()) {
    document.querySelector('.studio-layout')?.scrollTo({ top: 0, behavior: 'instant' });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

function closeMobileHeaderMenu() {
  const actions = $('topbar-actions');
  const toggle = $('btn-mobile-menu');
  if (actions) actions.classList.remove('mobile-open');
  if (toggle) toggle.setAttribute('aria-expanded', 'false');
}

function switchSidebarTab(tabId, { revealOnMobile = true } = {}) {
  state.activeSideTab = tabId;
  document.querySelectorAll('.side-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.side === tabId);
  });
  document.querySelectorAll('.side-panel').forEach(p => {
    p.classList.toggle('active', p.id === `side-${tabId}`);
  });
  if (tabId === 'grammar') {
    ensureVidyutReady();
  }
  if (revealOnMobile && isMobileViewport()) {
    setMobilePane('sidebar');
  } else {
    updateMobileNavActive();
  }
}

// ---------------------------------------------------------------------------
// First-Time Visitor Guided Tutorial
// ---------------------------------------------------------------------------
function clearTourHighlight() {
  document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
}

function renderTutorialStep() {
  const step = TUTORIAL_STEPS[state.tourIndex];
  if (!step) return;

  clearTourHighlight();

  if (step.sideTab) {
    switchSidebarTab(step.sideTab);
  } else if (step.highlightSelector === '.workspace-pane') {
    setMobilePane('write');
  }
  if (step.grammarView) {
    switchGrammarView(step.grammarView);
  }

  $('tour-step-badge').textContent = `Step ${state.tourIndex + 1} of ${TUTORIAL_STEPS.length}`;
  $('tour-title').textContent = step.title;
  $('tour-body').innerHTML = localizeProsodyProse(step.body, getCurrentTargetScript());

  const card = $('tour-card');
  card.classList.remove('tour-pos-center', 'tour-pos-left', 'tour-pos-right', 'tour-pos-top-left');
  card.classList.add(`tour-pos-${step.pos || 'center'}`);

  const backdrop = $('tour-backdrop');
  backdrop.classList.toggle('light', Boolean(step.lightBackdrop));

  if (step.highlightSelector) {
    const target = document.querySelector(step.highlightSelector);
    if (target) {
      target.classList.add('tour-highlight');
      target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  const dotsEl = $('tour-dots');
  dotsEl.innerHTML = TUTORIAL_STEPS.map((_, idx) =>
    `<button type="button" class="tour-dot ${idx === state.tourIndex ? 'active' : ''}" data-tour-dot="${idx}" aria-label="Go to step ${idx + 1}"></button>`
  ).join('');
  dotsEl.querySelectorAll('[data-tour-dot]').forEach(dot => {
    dot.addEventListener('click', () => {
      state.tourIndex = Number(dot.dataset.tourDot);
      renderTutorialStep();
    });
  });

  const isFirst = state.tourIndex === 0;
  const isLast = state.tourIndex === TUTORIAL_STEPS.length - 1;
  $('btn-tour-prev').classList.toggle('hidden', isFirst);
  $('btn-tour-sample').classList.toggle('hidden', !isLast);
  $('btn-tour-next').textContent = isLast ? 'Start Composing ✓' : 'Next →';
}

function openTutorial(startIdx = 0) {
  state.tourIndex = Math.max(0, Math.min(startIdx, TUTORIAL_STEPS.length - 1));
  state.tourOpen = true;
  $('tutorial-overlay').classList.remove('hidden');
  renderTutorialStep();
}

function closeTutorial({ restoreMeterTab = true } = {}) {
  state.tourOpen = false;
  clearTourHighlight();
  $('tutorial-overlay').classList.add('hidden');
  try {
    localStorage.setItem(STORAGE_TUTORIAL_KEY, '1');
  } catch (_) {
    // Ignore storage errors
  }
  if (restoreMeterTab) {
    switchSidebarTab('chandas', { revealOnMobile: false });
  }
  setMobilePane('write');
}

// ---------------------------------------------------------------------------
// Modals: Drafts & Samples Library + Export
// ---------------------------------------------------------------------------
function openModal(id) { $(id).classList.remove('hidden'); }
function closeModal(id) { $(id).classList.add('hidden'); }

function renderLibraryModal() {
  loadDraftsFromStorage();
  const draftsEl = $('saved-drafts-list');

  if (!state.drafts.length) {
    draftsEl.innerHTML = `<div class="empty-state">No saved drafts in browser storage yet.</div>`;
  } else {
    draftsEl.innerHTML = state.drafts.map(d => {
      const st0 = d.stanzas?.[0];
      const metaName = st0?.mode === 'bhajan'
        ? `♪ ${getBhajanTuneById(st0.bhajanTuneId, st0.customTune).name}`
        : getChandasById(st0?.chandasId, st0?.customChandas).name;
      const when = d.updatedAt ? new Date(d.updatedAt).toLocaleString() : '';
      const isCurrent = d.id === state.composition?.id;
      return `<div class="library-item">
        <div class="library-item-info" data-open-draft="${d.id}">
          <div class="library-item-title">${escapeHtml(d.title || 'Untitled')} ${isCurrent ? '<span class="status-badge badge-valid">Current</span>' : ''}</div>
          <div class="library-item-sub">${d.stanzas?.length || 1} section(s) • ${escapeHtml(metaName)} • ${escapeHtml(when)}</div>
        </div>
        <button class="btn btn-sm btn-ghost danger-text" data-del-draft="${d.id}" title="Delete draft">✕</button>
      </div>`;
    }).join('');

    draftsEl.querySelectorAll('[data-open-draft]').forEach(el => {
      el.addEventListener('click', () => {
        const found = state.drafts.find(d => d.id === el.dataset.openDraft);
        if (found) {
          setActiveComposition(structuredClone(found));
          closeModal('library-modal');
          showToast(`Opened "${found.title}"`);
        }
      });
    });

    draftsEl.querySelectorAll('[data-del-draft]').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.delDraft;
        state.drafts = state.drafts.filter(d => d.id !== id);
        localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(state.drafts));
        renderLibraryModal();
      });
    });
  }

  const samplesEl = $('sample-comps-list');
  samplesEl.innerHTML = SAMPLE_COMPOSITIONS.map(s => {
    const st0 = s.stanzas[0];
    const badgeName = st0.mode === 'bhajan'
      ? `♪ Bhajan Tune: ${getBhajanTuneById(st0.bhajanTuneId).name}`
      : `${getChandasById(st0.chandasId).name} (${getChandasById(st0.chandasId).deva})`;
    return `<div class="library-item">
      <div class="library-item-info" data-open-sample="${s.id}">
        <div class="library-item-title">${escapeHtml(s.title)}</div>
        <div class="library-item-sub">${escapeHtml(badgeName)} • ${escapeHtml(s.notes)}</div>
      </div>
      <button class="btn btn-sm btn-outline" data-open-sample="${s.id}">Open</button>
    </div>`;
  }).join('');

  samplesEl.querySelectorAll('[data-open-sample]').forEach(el => {
    el.addEventListener('click', () => {
      const sample = SAMPLE_COMPOSITIONS.find(s => s.id === el.dataset.openSample);
      if (sample) openSampleComposition(sample);
    });
  });
}

function generateExportText() {
  const comp = state.composition;
  const incDeva = $('exp-deva').checked;
  const incIast = $('exp-iast').checked;
  const incTelugu = $('exp-telugu').checked;
  const incScan = $('exp-scansion').checked;
  const incMeaning = $('exp-meaning').checked;

  const lines = [];
  lines.push(`# ${comp.title || 'Untitled Composition'}`);
  if (comp.author) lines.push(`*Composer: ${comp.author}*`);
  lines.push('');

  for (let i = 0; i < comp.stanzas.length; i++) {
    const st = comp.stanzas[i];

    if (st.mode === 'bhajan') {
      const tune = getBhajanTuneById(st.bhajanTuneId, st.customTune);
      const tala = getTalaById(st.bhajanTalaId);
      const an = verifyBhajanStanza(st.bhajanLines, { flexMode: st.bhajanFlexMode });
      const activeItems = st.bhajanLines.filter(l => (l.lyric || '').trim());

      lines.push(`## Bhajan Section ${i + 1} — Tune: ${tune.name} (${tala.name})`);
      lines.push('');

      const formatBhajanScript = (targetScript) =>
        activeItems
          .map(item => `[${item.section}] ${localTransliterate(item.lyric, detectScript(item.lyric), targetScript)}`)
          .join('\n');

      if (incDeva && activeItems.length) {
        lines.push('**Devanagari:**');
        lines.push(formatBhajanScript('devanagari'));
        lines.push('');
      }
      if (incIast && activeItems.length) {
        lines.push('**IAST:**');
        lines.push(formatBhajanScript('iast'));
        lines.push('');
      }
      if (incTelugu && activeItems.length) {
        lines.push('**Telugu Lipi:**');
        lines.push(formatBhajanScript('telugu'));
        lines.push('');
      }
      if (incScan) {
        lines.push(`**Bhajan Rhythm & Mātrā Fit (${an.avgFit}% average singability):**`);
        an.lines.forEach(lr => {
          if (!lr.isEmpty) {
            const refInfo = lr.hasRef ? ` / ref ${lr.refMatras}m (${lr.fitScore}% fit)` : '';
            lines.push(`- ${lr.section}: \`${formatPatternMarks(lr.userScanned.pattern)}\` (${lr.userScanned.syllables.length} syl, ${lr.userMatras}m${refInfo})`);
          }
        });
        lines.push('');
      }
      if (incMeaning && st.meaning.trim()) {
        lines.push(`**Bhāvārtha / Notes:** ${st.meaning.trim()}`);
        lines.push('');
      }
      continue;
    }

    // Standard Chandas Stanza
    const ch = getChandasById(st.chandasId, st.customChandas);
    const ver = verifyStanza(st.padas, ch, { allowPadanta: state.allowPadanta });
    const rawLines = st.padas.filter(p => p.trim());

    lines.push(`## Padyam ${i + 1} — ${ch.name} (${ch.deva})`);
    lines.push('');

    if (incDeva && rawLines.length) {
      lines.push('**Devanagari:**');
      lines.push(rawLines.map(l => localTransliterate(l, detectScript(l), 'devanagari')).join('\n'));
      lines.push('');
    }
    if (incIast && rawLines.length) {
      lines.push('**IAST:**');
      lines.push(rawLines.map(l => localTransliterate(l, detectScript(l), 'iast')).join('\n'));
      lines.push('');
    }
    if (incTelugu && rawLines.length) {
      lines.push('**Telugu Lipi:**');
      lines.push(rawLines.map(l => localTransliterate(l, detectScript(l), 'telugu')).join('\n'));
      lines.push('');
    }
    if (incScan) {
      lines.push(`**Chandas Scansion (${ver.overallStatus === 'valid' ? 'Valid ✓' : ver.overallStatus}):**`);
      ver.padas.forEach((p, pi) => {
        if (!p.isEmpty) {
          lines.push(`- Pāda ${pi + 1}: \`${formatPatternMarks(p.scanned.pattern)}\` (${p.scanned.syllables.length} syl, ${p.scanned.matras} mātrās)`);
        }
      });
      lines.push('');
    }
    if (incMeaning && st.meaning.trim()) {
      lines.push(`**Bhāvārtha / Notes:** ${st.meaning.trim()}`);
      lines.push('');
    }
  }

  return lines.join('\n');
}

function refreshExportPreview() {
  $('export-preview').textContent = generateExportText();
}

function downloadTextFile(content, ext) {
  const base = (state.composition.title || 'composition')
    .replace(/[^\p{L}\p{M}\p{N}\-_ ]/gu, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 48) || 'viracitam';
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${base}.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Quick Diacritic Character Strip
// ---------------------------------------------------------------------------
function buildQuickButtons(chars, containerId) {
  const el = $(containerId);
  if (!el) return;
  el.innerHTML = chars.map(ch =>
    `<button type="button" class="qc-btn" data-qchar="${ch}">${ch}</button>`
  ).join('');
  el.querySelectorAll('.qc-btn').forEach(btn => {
    btn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      insertTextIntoActivePada(btn.dataset.qchar);
    });
  });
}

function renderQuickMarksForScript(script = 'devanagari') {
  buildQuickButtons(SCRIPT_MARKS[script] || SCRIPT_MARKS.devanagari, 'qc-marks');
}

function initQuickChars() {
  buildQuickButtons(IAST_QUICK_CHARS, 'qc-iast');
  renderQuickMarksForScript(getCurrentTargetScript());
}

// ---------------------------------------------------------------------------
// Event Wiring & Initialization
// ---------------------------------------------------------------------------
function bindEvents() {
  // Title & Author
  $('comp-title').addEventListener('input', (e) => {
    state.composition.title = e.target.value;
    scheduleAutoSave();
  });
  $('comp-author').addEventListener('input', (e) => {
    state.composition.author = e.target.value;
    scheduleAutoSave();
  });

  // Mode switcher should keep user on Write view on mobile
  $('btn-mode-chandas').addEventListener('click', () => setStanzaCompositionMode('chandas'));
  $('btn-mode-bhajan').addEventListener('click', () => setStanzaCompositionMode('bhajan'));

  // Mobile header quick controls & bottom app navigation
  $('btn-mobile-save')?.addEventListener('click', () => {
    closeMobileHeaderMenu();
    saveCompositionToFile();
  });
  $('btn-mobile-menu')?.addEventListener('click', () => {
    const actions = $('topbar-actions');
    const isOpen = actions.classList.toggle('mobile-open');
    $('btn-mobile-menu').setAttribute('aria-expanded', String(isOpen));
  });
  $('topbar-actions')?.addEventListener('click', (e) => {
    if (e.target.closest('button, label')) {
      closeMobileHeaderMenu();
    }
  });
  document.querySelectorAll('.mob-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      closeMobileHeaderMenu();
      const target = btn.dataset.mobNav;
      if (target === 'write') {
        setMobilePane('write');
      } else {
        switchSidebarTab(target, { revealOnMobile: true });
      }
    });
  });

  // Topbar actions
  $('btn-library').addEventListener('click', () => {
    renderLibraryModal();
    openModal('library-modal');
  });
  $('btn-new').addEventListener('click', () => {
    const curMode = isBhajanMode() ? 'bhajan' : 'chandas';
    const comp = createBlankComposition({
      mode: curMode,
      chandasId: getActiveChandas().id,
      bhajanTuneId: getActiveTune().id
    });
    setActiveComposition(comp);
    persistDraftsToStorage();
    showToast(curMode === 'bhajan' ? 'Started a new blank Bhajan' : 'Started a new blank composition');
  });
  $('btn-clear').addEventListener('click', () => {
    $('clear-all-drafts').checked = false;
    openModal('clear-modal');
  });
  $('btn-confirm-clear').addEventListener('click', () => {
    const wipeAll = $('clear-all-drafts').checked;
    const curMode = isBhajanMode() ? 'bhajan' : 'chandas';
    const curChandasId = wipeAll ? 'anustubh' : getActiveChandas().id;
    const curTuneId = wipeAll ? 'raghupati-raghava' : getActiveTune().id;

    clearTimeout(state.saveTimer);
    if (wipeAll) {
      state.drafts = [];
      try {
        localStorage.removeItem(STORAGE_DRAFTS_KEY);
        localStorage.removeItem(STORAGE_ACTIVE_KEY);
      } catch (_) {
        // Ignore storage errors
      }
      setActiveComposition(createBlankComposition({ mode: 'chandas', chandasId: 'anustubh' }));
      $('autosave-status').textContent = 'New draft';
      closeModal('clear-modal');
      showToast('Cleared composition and all auto-saved drafts');
      return;
    }

    const oldId = state.composition?.id;
    const fresh = createBlankComposition({
      mode: curMode,
      chandasId: curChandasId,
      bhajanTuneId: curTuneId
    });
    if (oldId) {
      state.drafts = state.drafts.filter(d => d.id !== oldId);
      try {
        localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(state.drafts));
        localStorage.removeItem(STORAGE_ACTIVE_KEY);
      } catch (_) {
        // Ignore storage errors
      }
    }
    setActiveComposition(fresh);
    $('autosave-status').textContent = 'Cleared';
    closeModal('clear-modal');
    showToast('Cleared current composition');
  });
  $('btn-save-file').addEventListener('click', saveCompositionToFile);
  $('file-open-input').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
    e.target.value = '';
  });
  $('btn-export').addEventListener('click', () => {
    const target = getCurrentTargetScript();
    $('exp-deva').checked = target === 'devanagari' || target === 'iast';
    $('exp-iast').checked = true;
    $('exp-telugu').checked = target === 'telugu';
    openModal('export-modal');
    refreshExportPreview();
  });

  // Drag & drop file loading
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    $('drop-overlay').classList.remove('hidden');
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) $('drop-overlay').classList.add('hidden');
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    $('drop-overlay').classList.add('hidden');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileUpload(file);
  });

  // Keyboard shortcut Ctrl+S / Cmd+S -> Save File, plus tutorial keyboard nav
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveCompositionToFile();
      return;
    }
    if (e.key === 'Escape') {
      if (state.tourOpen) {
        closeTutorial();
        return;
      }
      ['clear-modal', 'library-modal', 'export-modal'].forEach(id => {
        const m = $(id);
        if (m && !m.classList.contains('hidden')) closeModal(id);
      });
      return;
    }
    if (state.tourOpen) {
      if (e.key === 'ArrowRight') {
        if (state.tourIndex < TUTORIAL_STEPS.length - 1) {
          state.tourIndex++;
          renderTutorialStep();
        } else {
          closeTutorial();
        }
      } else if (e.key === 'ArrowLeft' && state.tourIndex > 0) {
        state.tourIndex--;
        renderTutorialStep();
      }
    }
  });

  // Target script pills, En Phonetic toggle & phonetic scheme
  document.querySelectorAll('[data-target-script]').forEach(btn => {
    btn.addEventListener('click', () => setTargetScript(btn.dataset.targetScript));
  });
  $('toggle-phonetic').addEventListener('change', (e) => {
    setPhoneticEnabled(e.target.checked);
  });
  $('phonetic-scheme').addEventListener('change', (e) => {
    state.phoneticScheme = e.target.value;
    updatePhoneticBarFromActiveInput();
  });
  $('btn-convert-stanza').addEventListener('click', convertActiveStanzaToTargetScript);
  $('btn-toggle-chars').addEventListener('click', () => {
    $('quick-chars-bar').classList.toggle('hidden');
  });

  // Chandas banner actions
  $('toggle-padanta').addEventListener('change', (e) => {
    state.allowPadanta = e.target.checked;
    renderAllForActiveStanza();
  });
  $('btn-auto-detect').addEventListener('click', runAutoDetectMeter);
  $('btn-close-detect').addEventListener('click', () => $('detect-results-box').classList.add('hidden'));
  $('btn-load-example').addEventListener('click', () => {
    const ch = getActiveChandas();
    const st = getActiveStanza();
    if (!ch.example || !ch.example.length) {
      showToast('No built-in example for this meter yet.');
      return;
    }
    const target = getCurrentTargetScript();
    const pCount = getChandasPadaCount(ch);
    st.padas = Array.from({ length: pCount }, (_, i) => {
      const raw = ch.example[i] || '';
      if (!raw || target === 'devanagari') return raw;
      return localTransliterate(raw, detectScript(raw), target);
    });
    buildLineEditors();
    renderAllForActiveStanza();
    scheduleAutoSave();
    showToast(`Loaded classic example of ${ch.name}`);
  });

  // Bhajan Banner controls
  $('bhajan-tala-select').addEventListener('change', (e) => {
    const st = getActiveStanza();
    if (!st) return;
    st.bhajanTalaId = e.target.value;
    const tala = getTalaById(st.bhajanTalaId);
    state.talaPlayer.bpm = tala.defaultBpm || 96;
    $('tala-bpm').value = state.talaPlayer.bpm;
    $('tala-bpm-label').textContent = `${state.talaPlayer.bpm} BPM`;
    renderAllForActiveStanza();
    if (state.talaPlayer.running) startTalaPulse();
    scheduleAutoSave();
  });
  $('bhajan-flex-select').addEventListener('change', (e) => {
    const st = getActiveStanza();
    if (!st) return;
    st.bhajanFlexMode = e.target.value;
    renderAllForActiveStanza();
    scheduleAutoSave();
  });
  $('btn-toggle-ref-edit').addEventListener('click', () => {
    state.editingBhajanRefs = !state.editingBhajanRefs;
    buildLineEditors();
    renderAllForActiveStanza();
  });
  $('btn-add-bhajan-line').addEventListener('click', () => {
    const st = getActiveStanza();
    if (!st || st.mode !== 'bhajan') return;
    const nextNum = st.bhajanLines.length + 1;
    st.bhajanLines.push({ section: `Line ${nextNum}`, ref: '', lyric: '' });
    state.activePadaIndex = st.bhajanLines.length - 1;
    buildLineEditors();
    renderAllForActiveStanza();
    scheduleAutoSave();
  });
  $('btn-tala-play').addEventListener('click', toggleTalaPulse);
  $('tala-bpm').addEventListener('input', (e) => {
    state.talaPlayer.bpm = Number(e.target.value);
    $('tala-bpm-label').textContent = `${state.talaPlayer.bpm} BPM`;
    if (state.talaPlayer.running) startTalaPulse();
  });

  // Multi-stanza controls
  $('btn-add-stanza').addEventListener('click', () => {
    stopTalaPulse();
    const comp = state.composition;
    const cur = getActiveStanza();
    const curCh = getActiveChandas();
    const curTune = getActiveTune();
    comp.stanzas.push(normalizeStanza({
      id: uid('st'),
      mode: cur?.mode || 'chandas',
      chandasId: curCh.id,
      customChandas: curCh.id === 'custom' ? structuredClone(curCh) : null,
      bhajanTuneId: curTune.id,
      customTune: curTune.id === 'custom' ? structuredClone(curTune) : null,
      bhajanTalaId: cur?.bhajanTalaId || curTune.talaId,
      bhajanFlexMode: cur?.bhajanFlexMode || 'singable',
      bhajanLines: makeDefaultBhajanLines(curTune),
      padas: ['', '', '', ''],
      meaning: ''
    }));
    comp.activeStanzaIndex = comp.stanzas.length - 1;
    state.activePadaIndex = 0;
    renderStanzaTabs();
    buildLineEditors();
    renderAllForActiveStanza();
    scheduleAutoSave();
  });
  $('btn-dup-stanza').addEventListener('click', () => {
    stopTalaPulse();
    const comp = state.composition;
    const copy = structuredClone(getActiveStanza());
    copy.id = uid('st');
    comp.stanzas.splice(comp.activeStanzaIndex + 1, 0, copy);
    comp.activeStanzaIndex += 1;
    renderStanzaTabs();
    buildLineEditors();
    renderAllForActiveStanza();
    scheduleAutoSave();
  });
  $('btn-del-stanza').addEventListener('click', () => {
    stopTalaPulse();
    const comp = state.composition;
    if (comp.stanzas.length <= 1) return;
    comp.stanzas.splice(comp.activeStanzaIndex, 1);
    comp.activeStanzaIndex = Math.max(0, comp.activeStanzaIndex - 1);
    renderStanzaTabs();
    buildLineEditors();
    renderAllForActiveStanza();
    scheduleAutoSave();
  });

  // Meaning notes
  $('stanza-meaning').addEventListener('input', (e) => {
    const st = getActiveStanza();
    if (st) {
      st.meaning = e.target.value;
      scheduleAutoSave();
    }
  });

  // Multi-script preview tabs
  document.querySelectorAll('.ms-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      state.msPreviewScript = btn.dataset.ms;
      document.querySelectorAll('.ms-tab').forEach(b => b.classList.toggle('active', b === btn));
      scheduleMultiScriptPreview();
    });
  });
  $('btn-copy-ms').addEventListener('click', async () => {
    const txt = $('multiscript-output').textContent;
    if (!txt) return;
    try {
      await navigator.clipboard.writeText(txt);
      showToast('Copied rendered lyrics to clipboard');
    } catch (_) {
      showToast('Copy not permitted in this context');
    }
  });

  // Sidebar tabs
  document.querySelectorAll('.side-tab').forEach(btn => {
    btn.addEventListener('click', () => switchSidebarTab(btn.dataset.side));
  });

  // Chandas search & filters
  $('chandas-search').addEventListener('input', renderChandasList);
  $('chandas-category').addEventListener('change', renderChandasList);
  $('chandas-mood').addEventListener('change', renderChandasList);
  $('btn-open-glossary').addEventListener('click', () => {
    switchSidebarTab('guide');
    const sec = $('glossary-section');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('glossary-search')?.focus();
  });
  $('glossary-search').addEventListener('input', renderGlossary);

  // Grammar sub-tabs (Vibhakti & Sandhi)
  document.querySelectorAll('[data-grammar-view]').forEach(btn => {
    btn.addEventListener('click', () => switchGrammarView(btn.dataset.grammarView));
  });

  // Vibhakti Table events
  $('vibhakti-word').addEventListener('input', () => {
    ensureVidyutReady();
    renderVibhaktiTable();
  });
  $('vibhakti-gender').addEventListener('change', () => {
    ensureVidyutReady();
    renderVibhaktiTable();
  });
  document.querySelectorAll('[data-vib-word]').forEach(btn => {
    btn.addEventListener('click', () => {
      $('vibhakti-word').value = btn.dataset.vibWord;
      $('vibhakti-gender').value = btn.dataset.vibGen || 'auto';
      ensureVidyutReady();
      renderVibhaktiTable();
    });
  });

  // Sandhi Joiner events
  $('sandhi-w1').addEventListener('input', renderSandhiResult);
  $('sandhi-w2').addEventListener('input', renderSandhiResult);
  document.querySelectorAll('[data-s1]').forEach(btn => {
    btn.addEventListener('click', () => {
      $('sandhi-w1').value = btn.dataset.s1;
      $('sandhi-w2').value = btn.dataset.s2;
      renderSandhiResult();
    });
  });
  $('btn-apply-custom').addEventListener('click', () => {
    const custom = buildCustomChandas({
      name: $('custom-name').value.trim() || 'Custom Chandas',
      patternInput: $('custom-pattern').value.trim() || 'GGLGGLLGLGG',
      yatiInput: $('custom-yati').value.trim()
    });
    const st = getActiveStanza();
    st.mode = 'chandas';
    st.chandasId = 'custom';
    st.customChandas = custom;
    buildLineEditors();
    renderStanzaTabs();
    renderAllForActiveStanza();
    renderChandasList();
    scheduleAutoSave();
    showToast(`Applied custom chandas (${custom.syllablesPerPada} syllables)`);
  });

  // Bhajan Tunes search & custom extractor
  $('tune-search').addEventListener('input', renderTunesList);
  $('btn-apply-custom-tune').addEventListener('click', () => {
    const customTune = buildCustomBhajanTune({
      name: $('custom-tune-name').value.trim() || 'Custom Bhajan Tune',
      talaId: $('custom-tune-tala').value || 'keherwa',
      raga: $('custom-tune-raga').value.trim(),
      rawLinesText: $('custom-tune-lines').value
    });
    applyTuneToActiveStanza(customTune, false);
    $('custom-tune-details').open = false;
    showToast(`Extracted tune template: "${customTune.name}" (${customTune.lines.length} lines)`);
  });

  // Amarakośa & Kriyāpadāni scope, search & meter filter
  document.querySelectorAll('[data-kosha-scope]').forEach(btn => {
    btn.addEventListener('click', () => setKoshaScope(btn.dataset.koshaScope));
  });
  $('kosha-search').addEventListener('input', renderAmarakoshaResults);
  $('kosha-varga').addEventListener('change', renderAmarakoshaResults);
  $('kosha-meter').addEventListener('input', () => {
    if (!$('kosha-meter').value.trim()) {
      $('kosha-meter-hint').innerHTML =
        'Tip: Click any synonym chip to insert it into your active line. <code>*</code> = fits when ending becomes Guru (visarga/anusvāra/conjunct).';
    }
    renderAmarakoshaResults();
  });
  $('btn-fit-pada').addEventListener('click', () => fitAmarakoshaToPada(state.activePadaIndex));

  // Modal close buttons
  document.querySelectorAll('[data-close]').forEach(el => {
    el.addEventListener('click', () => closeModal(el.dataset.close));
  });

  // Theme toggle (light / dark)
  $('btn-theme-toggle')?.addEventListener('click', () => {
    const next = getActiveTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next, { persist: true });
    closeMobileHeaderMenu();
    showToast(next === 'dark' ? 'Switched to dark mode' : 'Switched to light mode');
  });

  // Guided tutorial controls
  $('btn-tour-topbar')?.addEventListener('click', () => openTutorial(0));
  $('btn-replay-tour')?.addEventListener('click', () => openTutorial(0));
  $('btn-tour-close')?.addEventListener('click', () => closeTutorial());
  $('btn-tour-skip')?.addEventListener('click', () => closeTutorial());
  $('tour-backdrop')?.addEventListener('click', () => {
    if (state.tourIndex === 0) closeTutorial();
  });
  $('btn-tour-prev')?.addEventListener('click', () => {
    if (state.tourIndex > 0) {
      state.tourIndex--;
      renderTutorialStep();
    }
  });
  $('btn-tour-next')?.addEventListener('click', () => {
    if (state.tourIndex < TUTORIAL_STEPS.length - 1) {
      state.tourIndex++;
      renderTutorialStep();
    } else {
      closeTutorial();
    }
  });
  $('btn-tour-sample')?.addEventListener('click', () => {
    closeTutorial();
    renderLibraryModal();
    openModal('library-modal');
  });

  // Export options
  ['exp-deva', 'exp-iast', 'exp-telugu', 'exp-scansion', 'exp-meaning'].forEach(id => {
    $(id).addEventListener('change', refreshExportPreview);
  });
  $('btn-copy-export').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('export-preview').textContent);
      showToast('Copied export to clipboard');
    } catch (_) {
      showToast('Copy failed');
    }
  });
  $('btn-download-md').addEventListener('click', () => {
    downloadTextFile($('export-preview').textContent, 'md');
    showToast('Downloaded Markdown export');
  });
  $('btn-download-txt').addEventListener('click', () => {
    downloadTextFile($('export-preview').textContent, 'txt');
    showToast('Downloaded text export');
  });
}

function getActiveTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function syncThemeToggleButtons() {
  const isDark = getActiveTheme() === 'dark';
  const icon = isDark ? '☀' : '☾';
  const label = isDark ? 'Light Mode' : 'Dark Mode';
  const title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  const btn = $('btn-theme-toggle');
  if (btn) {
    btn.title = title;
    btn.setAttribute('aria-label', title);
  }
  const iconEl = $('theme-toggle-icon');
  if (iconEl) iconEl.textContent = icon;
  const labelEl = $('theme-toggle-label');
  if (labelEl) labelEl.textContent = label;
}

function applyTheme(theme, { persist = true } = {}) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', normalized);
  if (persist) {
    try {
      localStorage.setItem(STORAGE_THEME_KEY, normalized);
    } catch (_) {
      // Ignore storage errors
    }
  }
  syncThemeToggleButtons();
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_THEME_KEY);
  } catch (_) {
    saved = null;
  }
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  if (saved === 'dark' || saved === 'light') {
    applyTheme(saved, { persist: false });
  } else {
    applyTheme(prefersDark && prefersDark.matches ? 'dark' : 'light', { persist: false });
  }
  if (prefersDark && prefersDark.addEventListener) {
    prefersDark.addEventListener('change', (e) => {
      try {
        if (!localStorage.getItem(STORAGE_THEME_KEY)) {
          applyTheme(e.matches ? 'dark' : 'light', { persist: false });
        }
      } catch (_) {
        // Ignore storage errors
      }
    });
  }
}

async function init() {
  initTheme();
  initQuickChars();
  initChandasFilters();
  initTalaSelects();
  initAmarakoshaFilters();
  renderGlossary();
  bindEvents();

  loadDraftsFromStorage();
  const activeId = localStorage.getItem(STORAGE_ACTIVE_KEY);
  const existing = state.drafts.find(d => d.id === activeId) || state.drafts[0];

  if (existing) {
    setActiveComposition(structuredClone(existing));
  } else {
    setActiveComposition(createBlankComposition({ mode: 'chandas', chandasId: 'anustubh' }));
    $('autosave-status').textContent = 'New draft';
  }

  let savedScript = 'devanagari';
  try {
    const s = localStorage.getItem(STORAGE_SCRIPT_KEY);
    if (s && ['devanagari', 'iast', 'telugu'].includes(s)) savedScript = s;
  } catch (_) {
    // Ignore storage errors
  }
  setTargetScript(savedScript, { persist: false, convertContent: false });

  // Load complete 3-Kāṇḍa Amarakośa JSON dataset locally
  const koshaStats = await loadFullAmarakosha();
  initAmarakoshaFilters();
  renderAmarakoshaResults();
  if (koshaStats?.loaded) {
    updateKoshaSearchPlaceholder();
  }

  // Launch guided tour once for first-time visitors
  let tutorialSeen = false;
  try {
    tutorialSeen = Boolean(localStorage.getItem(STORAGE_TUTORIAL_KEY));
  } catch (_) {
    tutorialSeen = true;
  }
  if (!tutorialSeen && !existing) {
    setTimeout(() => openTutorial(0), 220);
  }
}

init();
