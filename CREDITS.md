# Credits & Licensing

All code and compiled data in **Viracitam** are distributed under the **MIT License** (see [LICENSE](LICENSE)), with zero third-party copyleft or non-commercial data dependencies.

## Classical & Public-Domain References
- **Amarakośa (*Nāmaliṅgānuśāsanam*, Amarasiṁha)** — Public Domain. All 24 traditional Vargas, synsets, and classical verse quotations in `data/viracitam-kosha.json` are compiled freshly from the public-domain classical Sanskrit text (`scripts/generate_kosha.py`).
- **Kriyāpadāni (*Dhātupāṭha* of Pāṇini & *Ākhyātacandrikā* of Bhaṭṭamalla)** — Public Domain. Poetic verb groups and dhātu references compiled freshly in `js/kriyapada-db.js`.
- **Vyākaraṇa (*Aṣṭādhyāyī* of Pāṇini)** — Public Domain. 100% of nominal declensions (*Subanta* / Vibhakti) are powered locally in WebAssembly by **Ambuda’s official `vidyut-prakriya`** build ([ambuda-org/vidyut](https://github.com/ambuda-org/vidyut), official WebAssembly build from [ambuda-org/ambuda-org.github.io](https://github.com/ambuda-org/ambuda-org.github.io) `vidyullekha/static/wasm/` in `vendor/vidyut/`, **MIT License**, Copyright © 2022 ambuda.org — see [vendor/vidyut/LICENSE-MIT](vendor/vidyut/LICENSE-MIT)), paired with Viracitam's built-in Sandhi joiner in `js/grammar.js`.
- **Classical Chandas & Prosody** (*Chandaḥśāstra* of Piṅgala, *Vṛttaratnākara* of Kedārabhaṭṭa, *Chandomañjarī* of Gaṅgādāsa, *Suvṛttatilaka* of Kṣemendra for meter–rasa conventions, and Telugu *Candassu* tradition for Telugu-Sanskrit vṛttas) — Public Domain.
- **Classical Example Verses & Traditional Bhajan Tunes** (Kālidāsa's *Meghadūta*, Bhartṛhari's *Nītiśataka*, Ādi Śaṅkarācārya's *Saundaryalaharī* & *Bhaja Govindam*, *Sarasvatī Vandanā*, *Gaṇeśa Prārthanā*, *Mahiṣāsuramardinī Stotram*, *Madhurāṣṭakam*, *Raghupati Rāghava*) — traditional Public Domain works.

## Typography (Self-Hosted)
- **Noto Serif**, **Noto Sans**, **JetBrains Mono**, **Noto Serif Devanagari**, and **Noto Serif Telugu** — self-hosted locally in `fonts/` (`fonts/fonts.css`) under the **SIL Open Font License 1.1 (OFL-1.1)** (see [fonts/OFL-1.1.txt](fonts/OFL-1.1.txt)), requiring zero external font requests.
