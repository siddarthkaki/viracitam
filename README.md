# विरचितम् • Viracitam

**Viracitam** is a **100% client-side, zero-dependency, MIT-licensed** Sanskrit & Telugu-Sanskrit śloka and bhajan composition studio with real-time **Chandas (prosody) verification**, an interactive **Guru-Laghu template**, **Bhajan Tune Mode** with reference-aligned singability & Tāla pulse, a clean **24-Varga Amarakośa lexicon** (2,000 synonyms across all 3 Kāṇḍas), multi-script writing (**Devanagari**, **IAST**, **Telugu Lipi**, and **English phonetic → Devanagari / IAST / Telugu**), and full file save/reload support.

## Quick Start (Local)

```bash
python3 server.py
# or: python3 -m http.server 8080
```

Then open **http://127.0.0.1:8080** in your browser.

## Deploy Anywhere (Static Hosting)

Because Viracitam runs entirely in the browser with no backend server or build step, you can publish this directory directly to **GitHub Pages**, **Cloudflare Pages**, **Netlify**, or **Vercel** (publish directory `.`, no build command).

## Features

- **Chandas Selector & Advisor (30+ Meters + Custom Builder)**
  - Covers *Anuṣṭubh* (with *Pathyā* & *Vipulā* rules), *Samavṛttas* (*Indravajrā*, *Upendravajrā*, *Upajāti*, *Vaṁśastha*, *Bhujaṅgaprayāta*, *Drutavilambita*, *Toṭaka*, *Vasantatilakā*, *Mālinī*, *Pañcacāmara*, *Śikhariṇī*, *Mandākrāntā*, *Pṛthvī*, *Hariṇī*, *Śārdūlavikrīḍita*, *Sragdharā*, etc.), *Ardhasamavṛttas* (*Puṣpitāgrā*, *Viyoginī*, *Aparavaktra*), *Mātrāvṛttas* (*Āryā*, *Gīti*), and classic *Telugu-Sanskrit Vṛttas* (*Utpalamālā*, *Campakamālā*, *Mattebhavikrīḍita*).
  - Filter by category or poetic mood (*rasa*), auto-detect the closest meter from typed text, or define a custom Guru-Laghu / gaṇa template.
- **Live Guru-Laghu Scansion & Verification**
  - Visual syllable-by-syllable alignment directly beneath every pāda, with trika gaṇas (`य म त र ज भ न स`), yati (caesura) dividers, cross-word conjunct cluster (*saṁyoga*) detection, and toggleable *pādānta-guru*.
- **Bhajan Tune Mode (Non-Chandas / Melodic Dhun Composition)**
  - Compose new Sanskrit or Telugu devotional lyrics to existing bhajan tunes (*Acyutaṁ Keśavam*, *Ayi Giri Nandini*, *Bhaja Govindam*, *Raghupati Rāghava*, *Gaṇeśa Pañcaratnam*, *Madhurāṣṭakam*, *Carnatic / Telugu Kīrtana*), or paste **any existing bhajan's lyrics** to extract a reusable custom tune template.
  - Aligns your new syllables directly beneath the original reference tune syllables, scores **mātrā & melodic singability**, supports editable sections (*Pallavi*, *Anupallavi*, *Caraṇam*) and arbitrary line counts, and includes a built-in **Web Audio Tāla Beat Pulse**.
- **24-Varga Meter-Aware Amarakośa Lexicon (2,000 Words, MIT / Public Domain)**
  - Covers all 3 Kāṇḍas & 24 Vargas with classic Amarakośa verses, crisp English glosses, clickable headwords & synonyms, casual phonetic search (`shreshtham`, `kapi`, `monkey`, `king`, `ganesha`), and one-click **"Fit Pāda"** Guru-Laghu filtering.
- **Multi-Script Local Engine (Offline-Ready)**
  - Write directly in **Devanagari**, **IAST**, or **Telugu Lipi**, or compose phonetically (**En → देवनागरी**, **En → IAST**, **En → తెలుగు**) using ITRANS/Natural or Harvard-Kyoto schemes, with natural Telugu *sunna* (`ం`) orthography and instant synchronized multi-script preview.
- **Save Progress, Reload Files & Export**
  - Save multi-section compositions to `.viracitam.json` files (`Save File` / `Ctrl+S`), reload via `Open File` or drag-and-drop, auto-save drafts in browser storage, and export formatted `.md` / `.txt` with multi-script text and scansion.

## License & Credits

Released under the **MIT License** — see [LICENSE](LICENSE) and [CREDITS.md](CREDITS.md). Zero third-party copyleft or non-commercial data dependencies.
