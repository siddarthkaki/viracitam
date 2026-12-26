# विरचितम् • Viracitam — Sahityam Composition Studio

**Live App:** [viracitam.siddarthkaki.com](https://viracitam.siddarthkaki.com/)

**Viracitam** is a **100% browser-local, zero-build, GPL-3.0-licensed** Sanskrit & Telugu-Sanskrit padyam and bhajan composition studio with real-time **Chandas (prosody) verification** (**Padyam Mode**), an interactive **Guru-Laghu template**, **Bhajan Mode** with reference-aligned singability & Tāla pulse, a meter-aware **Lexicon** (the complete **11,562-word Amarakośa** across all 24 lexical Vargas + **Kriyāpadāni poetic verbs**), interactive **Grammar tools** (**Pāṇinian Vibhakti declensions** via local WebAssembly + **Pāṇinian Sandhi joiner**), selectable target script (**Devanagari**, **IAST**, or **Telugu Lipi** with optional English phonetic input), light/dark themes, self-hosted fonts (zero external network requests), and full local file save/reload support.

## Quick Start (Local)

```bash
python3 server.py
# or: python3 -m http.server 8080
```

Then open **http://127.0.0.1:8080** in your browser.

## Features

- **Chandas Selector & Advisor — Padyam Mode (30+ Meters + Custom Builder)**
  - Covers *Itihāsa–Purāṇa* meters (*Anuṣṭubh* with *Pathyā* & *Vipulā* rules, *Triṣṭubh*, *Jagatī*), *Samavṛttas* (*Indravajrā*, *Upendravajrā*, *Upajāti*, *Vaṁśastha*, *Bhujaṅgaprayāta*, *Drutavilambita*, *Toṭaka*, *Vasantatilakā*, *Mālinī*, *Pañcacāmara*, *Śikhariṇī*, *Mandākrāntā*, *Pṛthvī*, *Hariṇī*, *Śārdūlavikrīḍita*, *Sragdharā*, etc.), *Ardhasamavṛttas* (*Puṣpitāgrā*, *Viyoginī*, *Aparavaktra*), *Mātrāvṛttas* (*Āryā*, *Gīti*), and classic *Telugu-Sanskrit Vṛttas* (*Utpalamālā*, *Campakamālā*, *Mattebhavikrīḍita*).
  - Displays classical Chandas family (*Jāti*) tags (e.g. `Triṣṭubh • 11 syl`, `Jagatī • 12 syl`, `Atyaṣṭi • 17 syl`), plain-English category descriptions, Mood / Rasa filtering (based on Kṣemendra’s *Suvṛttatilaka*), meter auto-detection, and a custom Guru-Laghu / gaṇa template builder.
- **Live Guru-Laghu Scansion & Verification**
  - Visual syllable-by-syllable alignment directly beneath every pāda, with trika gaṇas (`य म त र ज भ न स`), yati dividers, cross-word conjunct cluster (*saṁyoga*) detection, and toggleable *pādānta-guru*.
- **Bhajan Mode (Melodic Tune / Dhun Composition)**
  - Compose new Sanskrit or Telugu devotional lyrics to non-chandas bhajan & kīrtana tunes (*Raghupati Rāghava* Nāmāvali, *Carnatic / Telugu Kīrtana*, *Nāmāvali Saṅkīrtana*, *Dāsarapada / Sankeertana*), or paste **any existing bhajan's lyrics** to extract a reusable custom tune template.
  - Aligns your new syllables directly beneath the original reference tune syllables, scores **mātrā & melodic singability**, supports editable sections (*Pallavi*, *Anupallavi*, *Caraṇam*) and arbitrary line counts, and includes a built-in **Web Audio Tāla Beat Pulse**.
- **Meter-Aware Lexicon (`कोशः Lexicon` — Amarakośa Nouns & Kriyāpadāni Verbs)**
  - **Amarakośa Nouns:** Complete 3-Kāṇḍa, 24-lexical-Varga Amarakośa (**11,562 words**, **4,509 synsets**, **1,448 ślokas**, via University of Hyderabad’s *Samsaadhanii* dataset; excluding the 25th grammatical *Liṅgādisaṅgrahavarga* of gender rules) with classic Amarakośa verses, layered English glosses, clickable headwords & synonyms, casual phonetic search (`shreshtham`, `kapi`, `monkey`, `king`, `ganesha`), and one-click `विभक्ति` jump to declensions.
  - **Kriyāpadāni Verbs:** 15 poetic verb groups (~180 classical forms from *Dhātupāṭha* & *Ākhyātacandrikā*, e.g. `पातु`, `अवतु`, `नमामि`, `वन्दे`, `राजते`, `जयतु`) with dhātu root, lakāra, gloss, and Guru–Laghu marks.
  - Both nouns and verbs support one-click **"Fit Pāda"** Guru-Laghu filtering and click-to-insert into your active line.
- **Interactive Grammar Tools (`व्याकरणम् Grammar` — Vibhakti & Sandhi)**
  - **Vibhakti Table (Śabdarūpa):** Generates all 8 Vibhaktis × 3 Vacanas for Sanskrit nouns and pronouns across vowel stems (`-a`, `-ā`, `-i`, `-ī`, `-u`, `-ū`, `-ṛ`), consonant stems (`-in`, `-an`, `-as`, `-vat`/`-mat`, halanta), and pronouns (`अस्मद्`, `युष्मद्`, `तद्`), including Pāṇinian *ṇatva* (`रामेण`, `रामाणाम्`). Highlights declined forms that fit your active pāda’s remaining meter slots and inserts on click.
  - **Sandhi Joiner:** Joins any two Sanskrit words across Svara, Visarga, and Vyañjana sandhi rules, displaying the Pāṇini sūtra, before/after syllable & mātrā comparison, click-to-insert, and a quick Sandhi reference sheet.
- **Guide, Glossary & Classical Sources (`परिचयः Guide`)**
  - Searchable glossary of Sanskrit prosody, grammar, and bhajan terms (also accessible via inline tooltips and the `?` button), phonetic typing cheat sheet, Guru–Laghu rules, Trika Gaṇas, Chandas & Rasa pairings, and classical source references.
- **Selectable Target Script & Local Transliteration (Zero External Requests)**
  - Choose **Devanagari**, **IAST**, or **Telugu Lipi** as your active target script across banners, meters, tunes, lexicon, grammar, and loaded examples, with toggleable **En Phonetic** typing (ITRANS/Natural or Harvard-Kyoto), natural Telugu *sunna* (`ం`) orthography, synchronized multi-script preview, and self-hosted SIL OFL 1.1 fonts.
- **Responsive Mobile GUI & Interactive First-Time Tour**
  - Dedicated mobile app-shell layout (`<= 900px`) with compact header, action drawer, and fixed-height 6-tab bottom navigation bar, plus a 5-step guided tour replayable anytime via **`? Tour`**.
- **Save Progress, Reload Files & Export**
  - Save multi-section compositions to `.viracitam.json` files (`Save File` / `Ctrl+S`), reload via `Open File` or drag-and-drop, auto-save drafts in browser storage, and export formatted `.md` / `.txt` with multi-script text and scansion.

## Copyright, License & Credits

Copyright © 2026 **Siddarth Kaki**.

Released under the **GNU General Public License v3.0 (GPL-3.0)** — see [LICENSE](LICENSE) and [CREDITS.md](CREDITS.md) for full upstream attributions (including University of Hyderabad *Samsaadhanii*, Ambuda *vidyut-prakriya*, and SIL OFL 1.1 self-hosted fonts).
