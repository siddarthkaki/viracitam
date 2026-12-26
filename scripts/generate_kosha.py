#!/usr/bin/env python3
"""
Viracitam — Full Amarakośa (Nāmaliṅgānuśāsanam) Lexicon Compiler
Zero external dependencies (pure Python stdlib).

Compiles the complete 3-Kāṇḍa, 24-lexical-Varga Amarakośa dataset (11,582 lexical
entries, 4,509 synsets, 1,448 ślokas) from the official University of Hyderabad
Samsaadhanii data files staged in `vendor/samsaadhanii/`:
  - `all_kANdas` (https://github.com/samsaadhanii/scl/blob/master/amarakosha/DBM/all_kANdas)
  - `amara.wx`   (https://github.com/samsaadhanii/scl/blob/master/amarakosha/amara.wx)

Upstream Copyright:
  Copyright (C) 2006-2011 Shivaja Nair and (2006-2026) Amba Kulkarni
  (Department of Sanskrit Studies, University of Hyderabad)
  Licensed under GNU GPL v2 or later (incorporated into Viracitam under GNU GPL v3.0).

Viracitam compiler script & layered English glosses:
  Copyright (C) 2026 Siddarth Kaki — Licensed under GNU GPL v3.0.
"""

import json
import os
import re
from collections import OrderedDict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPSTREAM_DIR = os.path.join(ROOT, "vendor", "samsaadhanii")
ALL_KANDAS_PATH = os.path.join(UPSTREAM_DIR, "all_kANdas")
AMARA_WX_PATH = os.path.join(UPSTREAM_DIR, "amara.wx")
OUT_PATH = os.path.join(ROOT, "data", "viracitam-kosha.json")

# ---------------------------------------------------------------------------
# WX -> SLP1 Conversion (Exact Standard Mapping)
# ---------------------------------------------------------------------------
WX_TO_SLP = str.maketrans({
    "q": "f",  # ऋ
    "Q": "F",  # ॠ
    "L": "x",  # ऌ
    "f": "N",  # ङ
    "F": "Y",  # ञ
    "t": "w",  # ट
    "T": "W",  # ठ
    "d": "q",  # ड
    "D": "Q",  # ढ
    "N": "R",  # ण
    "w": "t",  # त
    "W": "T",  # थ
    "x": "d",  # द
    "X": "D",  # ध
    "R": "z",  # ष
    "Z": "'",  # ऽ (avagraha)
    "z": "~",  # ँ (candrabindu)
    ":": "H",  # Fix 3 typo visargas in amara.wx (pramaWA:, RadguNA:, paya:)
})


def wx_to_slp(text):
    # Preserve literal single quotes in headwords (e.g. 'goha') as Unicode quotes
    # before translating WX 'Z' (avagraha) -> SLP1 "'"
    text = text.replace("'", "’")
    return text.translate(WX_TO_SLP)


# ---------------------------------------------------------------------------
# Exact SLP1 -> Devanagari, IAST, and Guru-Laghu Prosody (Stdlib Only)
# ---------------------------------------------------------------------------
LONG_VOWELS = set("AIUFXeEoO")
SHORT_VOWELS = set("aiufx")
VOWELS = LONG_VOWELS | SHORT_VOWELS
CONSONANTS = set("kKgGNcCjJYwWqQRtTdDnpPbBmyrlvSzshL")
YOGAVAHAS = set("MH~")

SLP_DEVA_VOWEL = {
    "a": "अ", "A": "आ", "i": "इ", "I": "ई", "u": "उ", "U": "ऊ",
    "f": "ऋ", "F": "ॠ", "x": "ऌ", "X": "ॡ", "e": "ए", "E": "ऐ", "o": "ओ", "O": "औ"
}
SLP_DEVA_MATRA = {
    "a": "", "A": "ा", "i": "ि", "I": "ी", "u": "ु", "U": "ू",
    "f": "ृ", "F": "ॄ", "x": "ॢ", "X": "ॣ", "e": "े", "E": "ै", "o": "ो", "O": "ौ"
}
SLP_DEVA_CONS = {
    "k": "क", "K": "ख", "g": "ग", "G": "घ", "N": "ङ",
    "c": "च", "C": "छ", "j": "ज", "J": "झ", "Y": "ञ",
    "w": "ट", "W": "ठ", "q": "ड", "Q": "ढ", "R": "ण",
    "t": "त", "T": "थ", "d": "द", "D": "ध", "n": "न",
    "p": "प", "P": "फ", "b": "ब", "B": "भ", "m": "म",
    "y": "य", "r": "र", "l": "ल", "v": "व",
    "S": "श", "z": "ष", "s": "स", "h": "ह", "L": "ळ"
}
SLP_IAST = {
    "a": "a", "A": "ā", "i": "i", "I": "ī", "u": "u", "U": "ū",
    "f": "ṛ", "F": "ṝ", "x": "ḷ", "X": "ḹ", "e": "e", "E": "ai", "o": "o", "O": "au",
    "M": "ṃ", "H": "ḥ", "~": "m̐",
    "k": "k", "K": "kh", "g": "g", "G": "gh", "N": "ṅ",
    "c": "c", "C": "ch", "j": "j", "J": "jh", "Y": "ñ",
    "w": "ṭ", "W": "ṭh", "q": "ḍ", "Q": "ḍh", "R": "ṇ",
    "t": "t", "T": "th", "d": "d", "D": "dh", "n": "n",
    "p": "p", "P": "ph", "b": "b", "B": "bh", "m": "m",
    "y": "y", "r": "r", "l": "l", "v": "v",
    "S": "ś", "z": "ṣ", "s": "s", "h": "h", "L": "ḻ", "'": "'"
}


def slp_to_deva(s):
    out = []
    i = 0
    n = len(s)
    while i < n:
        ch = s[i]
        if ch == "." and i + 1 < n and s[i + 1] == ".":
            out.append("॥")
            i += 2
            continue
        if ch == ".":
            out.append("।")
            i += 1
            continue
        if ch == "'":
            out.append("ऽ")
        elif ch == "M":
            out.append("ं")
        elif ch == "H":
            out.append("ः")
        elif ch == "~":
            out.append("ँ")
        elif ch in CONSONANTS:
            out.append(SLP_DEVA_CONS[ch])
            if i + 1 < n and s[i + 1] in VOWELS:
                out.append(SLP_DEVA_MATRA[s[i + 1]])
                i += 2
                continue
            else:
                out.append("्")
        elif ch in VOWELS:
            out.append(SLP_DEVA_VOWEL[ch])
        else:
            out.append(ch)
        i += 1
    return "".join(out)


def slp_to_iast(s):
    out = []
    i = 0
    n = len(s)
    while i < n:
        ch = s[i]
        if ch == "." and i + 1 < n and s[i + 1] == ".":
            out.append("॥")
            i += 2
            continue
        if ch == ".":
            out.append("।")
            i += 1
            continue
        out.append(SLP_IAST.get(ch, ch))
        i += 1
    return "".join(out)


def slp_prosody(slp):
    """Return Guru ('G') / Laghu ('L') string for an SLP1 stem or phrase."""
    stream = [ch for ch in slp if ch in VOWELS or ch in CONSONANTS or ch in YOGAVAHAS]
    vpos = [i for i, ch in enumerate(stream) if ch in VOWELS]
    if not vpos:
        return ""
    pat = []
    for k, pos in enumerate(vpos):
        v = stream[pos]
        next_v = vpos[k + 1] if k + 1 < len(vpos) else len(stream)
        between = stream[pos + 1:next_v]
        has_yoga = any(c in YOGAVAHAS for c in between)
        cons_count = sum(1 for c in between if c in CONSONANTS)
        is_guru = (v in LONG_VOWELS) or has_yoga or (cons_count >= 2)
        if k == len(vpos) - 1 and cons_count >= 1:
            is_guru = True
        pat.append("G" if is_guru else "L")
    return "".join(pat)


# ---------------------------------------------------------------------------
# All 24 Lexical Amarakośa Vargas in Kāṇḍas 1–3
# (Excludes 3.5 Liṅgādisaṅgrahavarga, which states grammatical gender rules.)
# ---------------------------------------------------------------------------
VARGAS = [
    # Kāṇḍa 1
    ("svargavarga",       "svargavargaH",       1, "स्वर्गवर्गः",      "svargavargaḥ"),
    ("vyomavarga",        "vyomavargaH",        1, "व्योमवर्गः",       "vyomavargaḥ"),
    ("digvarga",          "xigvargaH",          1, "दिग्वर्गः",        "digvargaḥ"),
    ("kalavarga",         "kAlavargaH",         1, "कालवर्गः",         "kālavargaḥ"),
    ("dhivarga",          "XIvargaH",           1, "धीवर्गः",          "dhīvargaḥ"),
    ("shabdadivarga",     "SabxAxivargaH",      1, "शब्दादिवर्गः",     "śabdādivargaḥ"),
    ("natyavarga",        "nAtyavargaH",        1, "नाट्यवर्गः",       "nāṭyavargaḥ"),
    ("patalabhogivarga",  "pAwAlaBogivargaH",   1, "पातालभोगिवर्गः",  "pātālabhogivargaḥ"),
    ("narakavarga",       "narakavargaH",       1, "नरकवर्गः",         "narakavargaḥ"),
    ("varivarga",         "vArivargaH",         1, "वारिवर्गः",        "vārivargaḥ"),
    # Kāṇḍa 2
    ("bhumivarga",        "BUmivargaH",         2, "भूमिवर्गः",        "bhūmivargaḥ"),
    ("puravarga",         "puravargaH",         2, "पुरवर्गः",         "puravargaḥ"),
    ("shailavarga",       "SElavargaH",         2, "शैलवर्गः",         "śailavargaḥ"),
    ("vanaushadhivarga",  "vanORaXivargaH",     2, "वनौषधिवर्गः",      "vanauṣadhivargaḥ"),
    ("simhadivarga",      "siMhAxivargaH",      2, "सिंहादिवर्गः",     "siṃhādivargaḥ"),
    ("manushyavarga",     "manuRyavargaH",      2, "मनुष्यवर्गः",      "manuṣyavargaḥ"),
    ("brahmavarga",       "brahmavargaH",       2, "ब्रह्मवर्गः",       "brahmavargaḥ"),
    ("kshatriyavarga",    "kRawriyavargaH",     2, "क्षत्रियवर्गः",    "kṣatriyavargaḥ"),
    ("vaishyavarga",      "vESyavargaH",        2, "वैश्यवर्गः",       "vaiśyavargaḥ"),
    ("shudravarga",       "SUxravargaH",        2, "शूद्रवर्गः",       "śūdravargaḥ"),
    # Kāṇḍa 3
    ("visheshyanighna",   "viSeRyaniGnavargaH", 3, "विशेष्यनिघ्नवर्गः", "viśeṣyanighnavargaḥ"),
    ("sankirnavarga",     "safkIrNavargaH",     3, "सङ्कीर्णवर्गः",    "saṅkīrṇavargaḥ"),
    ("nanarthavarga",     "nAnArWavargaH",      3, "नानार्थवर्गः",     "nānārthavargaḥ"),
    ("avyayavarga",       "avyayavargaH",       3, "अव्ययवर्गः",       "avyayavargaḥ"),
]

VARGA_WX_TO_ID = {wx: vid for vid, wx, _, _, _ in VARGAS}
VARGA_ID_TO_KANDA = {vid: k for vid, _, k, _, _ in VARGAS}

GENDER_WX_MAP = {
    "puM.": "m",
    "swrI.": "f",
    "napuM.": "n",
    "vi.": "a",
    "avya.": "ind",
    "puM-napuM.": "mn",
    "swrI-puM.": "mf",
    "swrI-napuM.": "fn",
    "puM-xvi.": "md",
    "puM-bahu.": "mp",
    "swrI-bahu.": "fp",
    "napuM-avya.": "ni",
}

# ---------------------------------------------------------------------------
# Curated English Glosses (Original Viracitam glosses layered onto UoH synsets
# by exact (varga_id, head_slp) so English search works cleanly on core concepts)
# ---------------------------------------------------------------------------
ENGLISH_GLOSSES_BY_VH = {
    # Kāṇḍa 1 — Svarga, Vyoma, Dik, Kāla, Dhī, Śabda, Nāṭya, Pātāla, Naraka, Vāri
    ("svargavarga", "svargaH"): "Heaven, paradise, celestial abode",
    ("svargavarga", "devaH"): "God, deity, immortal, celestial being",
    ("svargavarga", "asuraH"): "Demon, titan, asura, anti-god",
    ("svargavarga", "budDaH"): "Buddha, awakened one, enlightened sage",
    ("svargavarga", "brahmA"): "Brahmā, the Creator, lotus-born lord",
    ("svargavarga", "vizRuH"): "Viṣṇu, Nārāyaṇa, Kṛṣṇa, Hari, the Preserver",
    ("svargavarga", "balaBadraH"): "Balarāma, Balabhadra, elder brother of Kṛṣṇa",
    ("svargavarga", "kAmadevaH"): "Kāma, Manmatha, Cupid, god of love and desire",
    ("svargavarga", "lakzmI"): "Lakṣmī, Śrī, goddess of fortune, wealth, and beauty",
    ("svargavarga", "garuqaH"): "Garuḍa, king of birds, mount of Viṣṇu",
    ("svargavarga", "SivaH"): "Śiva, Maheśvara, Śaṅkara, Rudra, auspicious lord",
    ("svargavarga", "pArvatI"): "Pārvatī, Durgā, Umā, Gaurī, Devī, Divine Mother",
    ("svargavarga", "gaReSaH"): "Gaṇeśa, Vināyaka, Gaṇādhipa, remover of obstacles",
    ("svargavarga", "kArtikeyaH"): "Kārtikeya, Skanda, Subrahmaṇya, Guha, Kumāra",
    ("svargavarga", "indraH"): "Indra, king of gods, wielder of the thunderbolt",
    ("svargavarga", "indrasya vajrAyuDam"): "Thunderbolt, vajra, weapon of Indra",
    ("svargavarga", "devagaNgA"): "Celestial Gaṅgā, Mandākinī, Milky Way",
    ("svargavarga", "devayoniH"): "Celestial beings — Vidyādhara, Apsaras, Yakṣa, Gandharva, Kinnara",
    ("svargavarga", "agniH"): "Fire, Agni, the fire deity",
    ("svargavarga", "agnijvAlA"): "Flame, blaze, tongue of fire",
    ("svargavarga", "yamaH"): "Yama, god of death and dharma",
    ("svargavarga", "rAkzasaH"): "Rākṣasa, night-wanderer, ogre, fiend",
    ("svargavarga", "vAyuH"): "Wind, air, breeze, breath, Vāyu",
    ("svargavarga", "SIGram"): "Swift, quick, rapid, fast, immediate",
    ("svargavarga", "atiSayaH"): "Excess, abundance, intensity, exceedingly",
    ("svargavarga", "aviratam"): "Continuous, incessant, perpetual, uninterrupted",
    ("svargavarga", "kuberaH"): "Kubera, lord of wealth and yakṣas",
    ("svargavarga", "viSezaniDiH"): "Nine treasures (nidhi) of Kubera — Padma, Śaṅkha, etc.",
    ("svargavarga", "sidDiH"): "Supernatural powers (siddhi) — aṇimā, mahimā, etc.",
    ("svargavarga", "gaRadevatA"): "Classes of deities — Ādityas, Vasus, Rudras, Maruts, etc.",
    ("svargavarga", "amftam"): "Nectar, ambrosia, elixir of immortality",
    ("vyomavarga", "AkASaH"): "Sky, ether, space, heaven, firmament",
    ("digvarga", "diSA"): "Direction, quarter of the sky, horizon",
    ("digvarga", "meGaH"): "Cloud, rain-cloud, thundercloud",
    ("digvarga", "taqit"): "Lightning, flash of lightning, thunderbolt",
    ("digvarga", "varzam"): "Rain, shower, downpour",
    ("digvarga", "indraDanus"): "Rainbow, bow of Indra",
    ("digvarga", "candraH"): "Moon, lunar orb, cool-rayed lord of night",
    ("digvarga", "jyotsnA"): "Moonlight, moonbeam, cool radiance",
    ("digvarga", "nakzatram"): "Star, constellation, lunar mansion, asterism",
    ("digvarga", "bfhaspatiH"): "Bṛhaspati, Jupiter, preceptor of the gods",
    ("digvarga", "sUryaH"): "Sun, solar orb, day-maker, lord of light",
    ("digvarga", "kiraRaH"): "Ray of light, sunbeam, radiance, splendor",
    ("kalavarga", "samayaH"): "Time, period, duration, age",
    ("kalavarga", "divasaH"): "Day, daytime",
    ("kalavarga", "pratyUzaH"): "Dawn, daybreak, early morning",
    ("kalavarga", "rAtriH"): "Night, darkness of night",
    ("kalavarga", "saMvatsaraH"): "Year, annual cycle",
    ("kalavarga", "SuBam"): "Auspiciousness, blessing, welfare, good fortune",
    ("kalavarga", "DarmaH"): "Dharma, virtue, merit, righteousness",
    ("kalavarga", "pApam"): "Sin, evil, demerit, transgression",
    ("kalavarga", "suKam"): "Happiness, joy, bliss, delight, pleasure",
    ("kalavarga", "duHKam"): "Sorrow, grief, pain, suffering, distress",
    ("kalavarga", "mokzaH"): "Liberation, mokṣa, spiritual freedom, nirvāṇa",
    ("kalavarga", "manas"): "Mind, heart, inner thought, psyche",
    ("kalavarga", "kAraRam"): "Cause, reason, motive, origin",
    ("dhivarga", "budDiH"): "Intellect, wisdom, understanding, discernment",
    ("dhivarga", "SuklavarRaH"): "White, bright, pure, radiant",
    ("dhivarga", "kfzRavarRaH"): "Black, dark, deep blue-black",
    ("dhivarga", "raktavarRaH"): "Red, crimson, scarlet, ruby",
    ("dhivarga", "pItavarRaH"): "Yellow, golden",
    ("dhivarga", "haritavarRaH"): "Green, verdant",
    ("dhivarga", "aNgIkAraH"): "Promise, vow, assent, agreement",
    ("shabdadivarga", "sarasvatI"): "Speech, language, voice, goddess Sarasvatī",
    ("shabdadivarga", "SabdaH"): "Sound, tone, voice, melody, resonance",
    ("shabdadivarga", "satyavacanam"): "Truth, truthful speech, veracity",
    ("shabdadivarga", "yaSas"): "Fame, glory, renown, splendor",
    ("shabdadivarga", "jugupsA"): "Blame, censure, reproach, reviling",
    ("natyavarga", "nftyam"): "Dance, drama, theatrical performance",
    ("natyavarga", "navarasezvekaH"): "The nine poetic rasas (moods) — Śṛṅgāra, Vīra, Karuṇā, etc.",
    ("natyavarga", "karuRarasaH"): "Compassion, mercy, kindness, pathos",
    ("natyavarga", "BayAnakarasaH"): "Fearsome, terrible, dreadful, awe-inspiring",
    ("natyavarga", "hAsyarasaH"): "Laughter, mirth, smile, comic mood",
    ("natyavarga", "kopaH"): "Anger, wrath, fury, rage",
    ("natyavarga", "spfhA"): "Desire, longing, yearning, wish",
    ("natyavarga", "Bayam"): "Fear, dread, terror, alarm",
    ("natyavarga", "kapawaH"): "Deceit, fraud, hypocrisy, pretense",
    ("natyavarga", "pariBavaH"): "Disrespect, insult, humiliation, contempt",
    ("patalabhogivarga", "pAtAlam"): "Netherworld, subterranean realm, underworld",
    ("patalabhogivarga", "bilam"): "Hole, cavity, burrow, hollow",
    ("patalabhogivarga", "anDakAraH"): "Darkness, gloom, deep shadow",
    ("patalabhogivarga", "sarpaH"): "Serpent, snake, cobra, nāga",
    ("patalabhogivarga", "vizam"): "Poison, venom, toxin",
    ("patalabhogivarga", "sTAvaravizaBedAH"): "Deadly poisons — kālakūṭa, halāhala, etc.",
    ("narakavarga", "narakaH"): "Hell, underworld of torment",
    ("varivarga", "samudraH"): "Ocean, sea, vast deep",
    ("varivarga", "jalam"): "Water, stream, nectar-like water",
    ("varivarga", "taraNgaH"): "Wave, billow, ripple, surge",
    ("varivarga", "tIram"): "Shore, bank, coast, beach",
    ("varivarga", "nOkA"): "Boat, ship, vessel, ferry",
    ("varivarga", "matsyaH"): "Fish, aquatic creature",
    ("varivarga", "nadI"): "River, stream, flowing waters",
    ("varivarga", "gaNgA"): "Gaṅgā, sacred river Ganges",
    ("varivarga", "padmam"): "Lotus, water-lily (day-blooming)",
    ("varivarga", "kumudam"): "White water-lily (night-blooming)",
    # Kāṇḍa 2 — Bhūmi, Pura, Śaila, Vanauṣadhi, Siṁhādi, Manuṣya, Brahma, Kṣatriya, Vaiśya, Śūdra
    ("bhumivarga", "pfTvI"): "Earth, ground, land, world",
    ("bhumivarga", "mfd"): "Soil, earth, clay, dust",
    ("bhumivarga", "mArgaH"): "Path, road, way, trail",
    ("puravarga", "nagaram"): "City, town, capital, citadel",
    ("puravarga", "gfham"): "House, home, dwelling, mansion, temple",
    ("puravarga", "dvAram"): "Gate, door, portal, entrance",
    ("shailavarga", "parvataH"): "Mountain, peak, hill, crag",
    ("shailavarga", "pAzARaH"): "Rock, stone, boulder",
    ("vanaushadhivarga", "vanam"): "Forest, grove, woods, garden",
    ("vanaushadhivarga", "vfkzaH"): "Tree, plant, lord of the forest",
    ("vanaushadhivarga", "praPullitavfkzaH"): "Blooming, blossomed, in full flower",
    ("vanaushadhivarga", "latA"): "Creeper, vine, climbing plant",
    ("vanaushadhivarga", "patram"): "Leaf, foliage, petal",
    ("vanaushadhivarga", "puzpam"): "Flower, blossom, bloom",
    ("vanaushadhivarga", "Palam"): "Fruit, berry, harvest, result",
    ("vanaushadhivarga", "veRuH"): "Bamboo, reed, flute-cane",
    ("simhadivarga", "siMhaH"): "Lion, king of beasts",
    ("simhadivarga", "vyAGraH"): "Tiger, leopard, wild predator",
    ("simhadivarga", "varAhaH"): "Boar, wild pig",
    ("simhadivarga", "vAnaraH"): "Monkey, ape, forest-dweller",
    ("simhadivarga", "hariRaH"): "Deer, gazelle, antelope",
    ("simhadivarga", "mfgaBedaH"): "Kinds of deer and antelopes",
    ("simhadivarga", "pakzI"): "Bird, winged creature, sky-goer",
    ("simhadivarga", "mayUraH"): "Peacock, blue-necked bird",
    ("simhadivarga", "kokilaH"): "Cuckoo, koel, spring songbird",
    ("simhadivarga", "haMsaH"): "Swan, wild goose, rājahaṁsa",
    ("simhadivarga", "kAkaH"): "Crow, raven",
    ("simhadivarga", "ulUkaH"): "Owl, night-bird",
    ("simhadivarga", "BramaraH"): "Bee, bumblebee, honey-maker",
    ("simhadivarga", "mUzakaH"): "Mouse, rat",
    ("manushyavarga", "manuzyaH"): "Human, person, man, mortal",
    ("manushyavarga", "strI"): "Woman, lady, maiden, wife",
    ("manushyavarga", "strIviSezaH"): "Graceful woman, beloved lady, fair maiden",
    ("manushyavarga", "putraH"): "Son, child, offspring",
    ("manushyavarga", "pitA"): "Father, sire, parent",
    ("manushyavarga", "jananI"): "Mother, progenitress",
    ("manushyavarga", "dehaH"): "Body, physical frame, form, figure",
    ("manushyavarga", "caraRaH"): "Foot, feet, step",
    ("manushyavarga", "hastaH"): "Hand, palm, arm",
    ("manushyavarga", "vadanam"): "Face, mouth, countenance",
    ("manushyavarga", "netram"): "Eye, gaze, vision",
    ("manushyavarga", "karRaH"): "Ear, hearing",
    ("manushyavarga", "SiraH"): "Head, crown",
    ("manushyavarga", "keSaH"): "Hair, locks, tresses",
    ("manushyavarga", "vastram"): "Garment, cloth, robe, attire",
    ("manushyavarga", "AlaNkAraH"): "Ornament, jewel, adornment",
    ("manushyavarga", "kuNkumam"): "Saffron, kumkuma, fragrant vermilion",
    ("brahmavarga", "brAhmaRaH"): "Brāhmaṇa, twice-born scholar, priest",
    ("brahmavarga", "vidvAn"): "Scholar, wise person, learned sage, paṇḍita",
    ("brahmavarga", "yajYaH"): "Sacrifice, Vedic ritual, yajña, worship",
    ("brahmavarga", "dAnam"): "Charity, gift, generosity, giving",
    ("brahmavarga", "saBA"): "Assembly, council, learned gathering",
    ("brahmavarga", "vaMSaH"): "Lineage, dynasty, family, ancestry",
    ("brahmavarga", "tapas"): "Austerity, penance, spiritual discipline",
    ("kshatriyavarga", "rAjA"): "King, monarch, sovereign, ruler",
    ("kshatriyavarga", "mantrI"): "Minister, counselor, advisor",
    ("kshatriyavarga", "mitram"): "Friend, ally, companion",
    ("kshatriyavarga", "SatruH"): "Enemy, foe, adversary, rival",
    ("kshatriyavarga", "hastiH"): "Elephant, tusker",
    ("kshatriyavarga", "aSvaH"): "Horse, steed, charger",
    ("kshatriyavarga", "raTaH"): "Chariot, war-car",
    ("kshatriyavarga", "senA"): "Army, troops, military host",
    ("kshatriyavarga", "DanuH"): "Bow, archery weapon",
    ("kshatriyavarga", "bARaH"): "Arrow, shaft, dart",
    ("kshatriyavarga", "KaqgaH"): "Sword, scimitar, blade",
    ("kshatriyavarga", "yudDam"): "Battle, war, combat, conflict",
    ("kshatriyavarga", "sAmarTyam"): "Strength, prowess, power, might",
    ("kshatriyavarga", "mAraRam"): "Slaying, killing, destruction",
    ("kshatriyavarga", "maraRam"): "Death, passing away, demise",
    ("vaishyavarga", "vaRik"): "Merchant, trader, caravan leader",
    ("vaishyavarga", "gOH"): "Cow, sacred kine",
    ("vaishyavarga", "vfzaBaH"): "Bull, ox",
    ("vaishyavarga", "sidDAnnam"): "Cooked rice, food, meal",
    ("vaishyavarga", "dravyam"): "Wealth, riches, property, treasure",
    ("vaishyavarga", "suvarRam"): "Gold, precious metal",
    ("vaishyavarga", "ratnam"): "Gem, jewel, precious stone",
    ("shudravarga", "dAsaH"): "Servant, attendant, bondsman",
    ("shudravarga", "vetanam"): "Wages, salary, hire, livelihood",
    ("shudravarga", "coraH"): "Thief, robber, burglar",
    ("shudravarga", "surA"): "Wine, liquor, spirituous drink",
    ("shudravarga", "pratimA"): "Image, statue, likeness, reflection",
    ("shudravarga", "sadfSaH"): "Like, similar, equal, resembling",
    # Kāṇḍa 3 — Viśeṣyanighna, Saṅkīrṇa, Nānārtha, Avyaya
    ("visheshyanighna", "manoramam"): "Beautiful, charming, lovely, graceful",
    ("visheshyanighna", "pavitraH"): "Pure, sacred, holy, spotless",
    ("visheshyanighna", "samagram"): "All, whole, entire, complete",
    ("visheshyanighna", "bahulam"): "Abundant, plentiful, much, profuse",
    ("visheshyanighna", "vistftam"): "Vast, wide, large, great, expansive",
    ("visheshyanighna", "samIpaH"): "Near, close, neighboring, adjacent",
    ("visheshyanighna", "nUtanaH"): "New, fresh, recent, young",
    ("visheshyanighna", "kaWinam"): "Hard, firm, harsh, rigid",
    ("visheshyanighna", "vakram"): "Crooked, curved, bent, winding",
    ("visheshyanighna", "aDamam"): "Low, base, inferior, vile",
    ("visheshyanighna", "stutam"): "Praised, lauded, eulogized, celebrated",
    ("visheshyanighna", "namaskftam"): "Bowed to, saluted, revered, honored",
    ("visheshyanighna", "kuSalaH"): "Skilled, clever, adept, expert",
    ("visheshyanighna", "aDipatiH"): "Lord, master, sovereign, owner",
    ("visheshyanighna", "calanam"): "Moving, trembling, shaking, unsteady",
    ("visheshyanighna", "Bakzitam"): "Eaten, chewed, consumed",
    ("visheshyanighna", "aNgIkftam"): "Accepted, agreed, promised, undertaken",
    ("visheshyanighna", "badDaH"): "Bound, tied, restrained, fastened",
    ("visheshyanighna", "KaRqitam"): "Cut, severed, sliced, broken",
    ("avyayavarga", "tatkzaRam"): "Immediately, instantly, at once, suddenly",
    ("avyayavarga", "sarvasmin kAle"): "Always, ever, at all times",
    ("avyayavarga", "asminkAle"): "Now, at present, nowadays",
    ("avyayavarga", "namaskArArTaH"): "Salutation, bow, obeisance (namaḥ)",
}


def load_slokas(wx_path):
    """Parse `<Sloka_k.v.n>...</Sloka_k.v.n>` blocks from UoH `amara.wx`."""
    raw = open(wx_path, encoding="utf-8").read()
    slokas = {}
    for m in re.finditer(r"<Sloka_([^>]+)>(.*?)</Sloka_\1>", raw, re.S):
        key = m.group(1).strip()
        body = " ".join(line.strip() for line in m.group(2).strip().splitlines() if line.strip())
        slp = wx_to_slp(body)
        slokas[key] = slp_to_deva(slp)
    return slokas


def format_ref_range(sloka_keys):
    """Format sorted 3-part verse keys like ['1.1.7', '1.1.8', '1.1.9'] -> '1.1.7–9'."""
    if not sloka_keys:
        return ""
    if len(sloka_keys) == 1:
        return sloka_keys[0]
    first, last = sloka_keys[0], sloka_keys[-1]
    fp, lp = first.split("."), last.split(".")
    if len(fp) == 3 and len(lp) == 3 and fp[:2] == lp[:2]:
        return f"{first}–{lp[2]}"
    return f"{first}–{last}"


def main():
    if not os.path.exists(ALL_KANDAS_PATH) or not os.path.exists(AMARA_WX_PATH):
        raise FileNotFoundError(
            f"Missing upstream UoH Samsaadhanii files in {UPSTREAM_DIR} (expected all_kANdas and amara.wx)."
        )

    slokas = load_slokas(AMARA_WX_PATH)
    varga_counts = {vid: 0 for vid, _, _, _, _ in VARGAS}

    # Preserve canonical Amarakośa order of synsets by (varga_id, head_slp)
    grouped = OrderedDict()
    total_rows = 0

    with open(ALL_KANDAS_PATH, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("%"):
                continue
            parts = line.split(",")
            if len(parts) < 5:
                continue
            w_wx, ref_full, gen_wx, varga_wx, head_wx = (
                parts[0].strip(),
                parts[1].strip(),
                parts[2].strip(),
                parts[3].strip(),
                parts[4].strip(),
            )
            if varga_wx not in VARGA_WX_TO_ID:
                raise ValueError(f"Unknown varga in all_kANdas: {varga_wx}")
            vid = VARGA_WX_TO_ID[varga_wx]
            head_slp = wx_to_slp(head_wx.replace("_", " "))
            word_slp = wx_to_slp(w_wx.replace("_", " "))
            gender = GENDER_WX_MAP.get(gen_wx, "m")

            # Extract 3-part śloka reference (kanda.varga.sloka) from 5-part ref
            ref_parts = ref_full.split(".")
            sloka_key = ".".join(ref_parts[:3]) if len(ref_parts) >= 3 else ref_full

            key = (vid, head_slp)
            if key not in grouped:
                grouped[key] = {
                    "v": vid,
                    "k": VARGA_ID_TO_KANDA[vid],
                    "head_slp": head_slp,
                    "sloka_keys": [],
                    "words": [],
                    "seen_words": set(),
                }
            bucket = grouped[key]
            if sloka_key and sloka_key not in bucket["sloka_keys"]:
                bucket["sloka_keys"].append(sloka_key)

            # Deduplicate identical (word_slp, gender) pairs within the same synset
            wkey = (word_slp, gender)
            if wkey not in bucket["seen_words"]:
                bucket["seen_words"].add(wkey)
                pat = slp_prosody(word_slp)
                if not pat:
                    continue
                bucket["words"].append([word_slp, gender, pat])
                varga_counts[vid] += 1
                total_rows += 1

    entries = []
    glossed_count = 0
    for idx, bucket in enumerate(grouped.values()):
        vid = bucket["v"]
        head_slp = bucket["head_slp"]
        en = ENGLISH_GLOSSES_BY_VH.get((vid, head_slp), "")
        if en:
            glossed_count += 1

        skeys = bucket["sloka_keys"]
        ref_str = format_ref_range(skeys)
        # Store primary śloka key (resolved via top-level `slokas` map to avoid repeating verses)
        primary_sloka = ""
        for sk in skeys:
            if sk in slokas:
                primary_sloka = sk
                break

        entry = {
            "id": idx,
            "v": vid,
            "k": bucket["k"],
            "r": ref_str,
            "hd": slp_to_deva(head_slp),
            "hi": slp_to_iast(head_slp),
            "w": bucket["words"],
        }
        if en:
            entry["en"] = en
        if primary_sloka and primary_sloka != ref_str:
            entry["sk"] = primary_sloka
        entries.append(entry)

    vargas_out = [
        {
            "id": vid,
            "kanda": kanda,
            "deva": deva,
            "iast": iast,
            "count": varga_counts[vid],
        }
        for vid, _, kanda, deva, iast in VARGAS
    ]

    output = {
        "meta": {
            "source": "Amarakośa (Nāmaliṅgānuśāsanam) via University of Hyderabad Samsaadhanii (samsaadhanii/scl)",
            "license": "GNU GPL v3.0 (derived from UoH Samsaadhanii GPL-2.0-or-later)",
            "synsets": len(entries),
            "words": total_rows,
            "slokas": len(slokas),
            "vargas": len(vargas_out),
        },
        "vargas": vargas_out,
        "slokas": slokas,
        "entries": entries,
    }

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, separators=(",", ":"))

    kb = os.path.getsize(OUT_PATH) / 1024
    print(f"Generated {OUT_PATH} ({kb:.1f} KB)")
    print(f"Vargas: {len(vargas_out)} | Synsets: {len(entries)} | Words: {total_rows} | Slokas: {len(slokas)} | English-glossed synsets: {glossed_count}")


if __name__ == "__main__":
    main()
