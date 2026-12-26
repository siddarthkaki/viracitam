# Credits & Licensing

Copyright © 2026 **Siddarth Kaki**.

**Viracitam** is free software distributed under the **GNU General Public License v3.0 (GPL-3.0)** — see [LICENSE](LICENSE). Third-party libraries, datasets, and fonts included in this repository retain their respective copyrights and compatible open licenses listed below.

## Classical & Open-Source References
- **Amarakośa (*Nāmaliṅgānuśāsanam*, Amarasiṁha) via University of Hyderabad *Samsaadhanii*** — Complete 3-Kāṇḍa, 24-lexical-Varga dataset (11,562 lexical entries, 4,509 synsets, and 1,448 ślokas; excluding the 25th grammatical *Liṅgādisaṅgrahavarga* of gender rules) compiled into `data/viracitam-kosha.json` (`scripts/generate_kosha.py`) from the official **Samsaadhanii (`samsaadhanii/scl`)** upstream data (`vendor/samsaadhanii/all_kANdas` and `amara.wx`, commit `7ed0d494`, [github.com/samsaadhanii/scl](https://github.com/samsaadhanii/scl)). Copyright © 2006–2011 Shivaja Nair and 2006–2026 Amba Kulkarni (Department of Sanskrit Studies, University of Hyderabad), licensed under **GNU GPL v2 or later** (`GPL-2.0-or-later`), incorporated into Viracitam under **GNU GPL v3.0**. Layered English glosses authored for Viracitam.
- **Kriyāpadāni (*Dhātupāṭha* of Pāṇini & *Ākhyātacandrikā* of Bhaṭṭamalla)** — Classical Public Domain treatises. Poetic verb groups and dhātu references compiled in `js/kriyapada-db.js`.
- **Vyākaraṇa (*Aṣṭādhyāyī* of Pāṇini)** — Classical Public Domain treatise. 100% of nominal declensions (*Subanta* / Vibhakti) are powered locally in WebAssembly by **Ambuda’s official `vidyut-prakriya`** build ([ambuda-org/vidyut](https://github.com/ambuda-org/vidyut), official WebAssembly build from [ambuda-org/ambuda-org.github.io](https://github.com/ambuda-org/ambuda-org.github.io) `vidyullekha/static/wasm/` in `vendor/vidyut/`, **MIT License**, Copyright © 2022 ambuda.org — see [vendor/vidyut/LICENSE-MIT](vendor/vidyut/LICENSE-MIT)), paired with Viracitam's built-in Pāṇinian Sandhi joiner in `js/grammar.js`.
- **Classical Chandas & Prosody** (*Chandaḥśāstra* of Piṅgala, *Vṛttaratnākara* of Kedārabhaṭṭa, *Chandomañjarī* of Gaṅgādāsa, *Suvṛttatilaka* of Kṣemendra for meter–rasa conventions, and Telugu *Candassu* tradition for Telugu-Sanskrit vṛttas) — Classical Public Domain works.
- **Classical Example Verses & Traditional Bhajan Tunes** (Kālidāsa's *Meghadūta*, Bhartṛhari's *Nītiśataka*, Ādi Śaṅkarācārya's *Saundaryalaharī*, *Sarasvatī Vandanā*, *Gaṇeśa Prārthanā*, *Raghupati Rāghava* Nāmāvali, and traditional Kīrtana / Saṅkīrtana structures) — traditional Public Domain works.

## Typography (Self-Hosted)
- **Noto Serif**, **Noto Sans**, **JetBrains Mono**, **Noto Serif Devanagari**, and **Noto Serif Telugu** — self-hosted locally in `fonts/` (`fonts/fonts.css`) under the **SIL Open Font License 1.1 (OFL-1.1)** (see [fonts/OFL-1.1.txt](fonts/OFL-1.1.txt)), requiring zero external font requests.
