#!/usr/bin/env python3
"""
Viracitam — Clean, Public-Domain-Derived 24-Varga Amarakośa & Classical Kośa Builder
Zero external dependencies (pure Python stdlib).

All Sanskrit lexical entries and classical śloka citations derive strictly from
Amarasiṁha's Amarakośa (Nāmaliṅgānuśāsanam — Public Domain). Original
compilation & English glosses authored for Viracitam under the MIT License.
"""

import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_PATH = os.path.join(ROOT, "data", "viracitam-kosha.json")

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
    while i < len(s):
        ch = s[i]
        if ch == "M": out.append("ं"); i += 1
        elif ch == "H": out.append("ः"); i += 1
        elif ch == "~": out.append("ँ"); i += 1
        elif ch == "'": out.append("ऽ"); i += 1
        elif ch in CONSONANTS:
            out.append(SLP_DEVA_CONS[ch])
            if i + 1 < len(s) and s[i + 1] in VOWELS:
                out.append(SLP_DEVA_MATRA[s[i + 1]])
                i += 2
            else:
                out.append("\u094D")
                i += 1
        elif ch in VOWELS:
            out.append(SLP_DEVA_VOWEL[ch]); i += 1
        else:
            out.append(ch); i += 1
    return "".join(out)


def slp_to_iast(s):
    return "".join(SLP_IAST.get(ch, ch) for ch in s)


def slp_prosody(slp):
    tokens = []
    for ch in slp:
        if ch in VOWELS: tokens.append(("V", ch))
        elif ch in CONSONANTS: tokens.append(("C", ch))
        elif ch in YOGAVAHAS: tokens.append(("Y", ch))
    v_idx = [i for i, t in enumerate(tokens) if t[0] == "V"]
    if not v_idx:
        return ""
    pat = []
    for s, vi in enumerate(v_idx):
        vch = tokens[vi][1]
        nvi = v_idx[s + 1] if s + 1 < len(v_idx) else len(tokens)
        has_mh = any(tokens[k][0] == "Y" and tokens[k][1] in ("M", "H") for k in range(vi + 1, nvi))
        cons_after = sum(1 for k in range(vi + 1, nvi) if tokens[k][0] == "C")
        is_last = s == len(v_idx) - 1
        if vch in LONG_VOWELS or has_mh or (not is_last and cons_after >= 2) or (is_last and cons_after >= 1):
            pat.append("G")
        else:
            pat.append("L")
    return "".join(pat)


def validate_slp(slp):
    valid = VOWELS | CONSONANTS | YOGAVAHAS | {"'"}
    bad = [ch for ch in slp if ch not in valid]
    if bad:
        raise ValueError(f"Invalid SLP1 chars {bad} in '{slp}'")


# ---------------------------------------------------------------------------
# All 24 Traditional Amarakośa Vargas (Kāṇḍas 1–3)
# ---------------------------------------------------------------------------
VARGAS = [
    # Kāṇḍa 1
    ("svargavarga",       1, "स्वर्गवर्गः",      "svargavargaḥ"),
    ("vyomavarga",        1, "व्योमवर्गः",       "vyomavargaḥ"),
    ("digvarga",          1, "दिग्वर्गः",        "digvargaḥ"),
    ("kalavarga",         1, "कालवर्गः",         "kālavargaḥ"),
    ("dhivarga",          1, "धीवर्गः",          "dhīvargaḥ"),
    ("shabdadivarga",     1, "शब्दादिवर्गः",     "śabdādivargaḥ"),
    ("natyavarga",        1, "नाट्यवर्गः",       "nāṭyavargaḥ"),
    ("patalabhogivarga",  1, "पातालभोगिवर्गः",  "pātālabhogivargaḥ"),
    ("narakavarga",       1, "नरकवर्गः",         "narakavargaḥ"),
    ("varivarga",         1, "वारिवर्गः",        "vārivargaḥ"),
    # Kāṇḍa 2
    ("bhumivarga",        2, "भूमिवर्गः",        "bhūmivargaḥ"),
    ("puravarga",         2, "पुरवर्गः",         "puravargaḥ"),
    ("shailavarga",       2, "शैलवर्गः",         "śailavargaḥ"),
    ("vanaushadhivarga",  2, "वनौषधिवर्गः",      "vanauṣadhivargaḥ"),
    ("simhadivarga",      2, "सिंहादिवर्गः",     "siṃhādivargaḥ"),
    ("manushyavarga",     2, "मनुष्यवर्गः",      "manuṣyavargaḥ"),
    ("brahmavarga",       2, "ब्रह्मवर्गः",      "brahmavargaḥ"),
    ("kshatriyavarga",    2, "क्षत्रियवर्गः",    "kṣatriyavargaḥ"),
    ("vaishyavarga",      2, "वैश्यवर्गः",       "vaiśyavargaḥ"),
    ("shudravarga",       2, "शूद्रवर्गः",       "śūdravargaḥ"),
    # Kāṇḍa 3
    ("visheshyanighna",   3, "विशेष्यनिघ्नवर्गः", "viśeṣyanighnavargaḥ"),
    ("sankirnavarga",     3, "सङ्कीर्णवर्गः",    "saṅkīrṇavargaḥ"),
    ("nanarthavarga",     3, "नानार्थवर्गः",     "nānārthavargaḥ"),
    ("avyayavarga",       3, "अव्ययवर्गः",       "avyayavargaḥ"),
]

# Helper to define a synset compactly:
# (varga_id, ref, head_slp, gender_default, english_gloss, verse_deva, words_str)
# words_str: space-separated SLP1 stems; optional ":f" / ":n" / ":m" / ":a" / ":ind" overrides gender.
RAW_SYNSETS = [
    # =========================================================================
    # KĀṆḌA 1 — 1.1 SVARGAVARGA (Heaven, Deities, Elements)
    # =========================================================================
    ("svargavarga", "1.1.6", "svargaH", "m", "Heaven, paradise, celestial abode",
     "स्वरव्ययं स्वर्गनाकत्रिदिवत्रिदशालयाः । सुरलोको द्योदिवौ द्वे स्त्रियां क्लीबे त्रिविष्टपम् ॥",
     "svarga svar:ind nAka tridiva tridaSAlaya suraloka dyo:f div:f trivizwapa:n"),

    ("svargavarga", "1.1.7–9", "devaH", "m", "God, deity, immortal, celestial being",
     "अमरा निर्जरा देवास्त्रिदशा विबुधाः सुराः । सुपर्वाणः सुमनसस्त्रिदिवेशा दिवौकसः ॥",
     "deva amara nirjara tridaSa vibuDa sura suparvan sumanas tridiveSa divOkas Aditeya divizad leKa aditinandana Aditya fBu asvapna amartya amftAnDas barhirmuKa kratuBuj gIrvARa dAnavAri vfndAraka dEvata:n"),

    ("svargavarga", "1.1.12", "asuraH", "m", "Demon, titan, asura, anti-god",
     "असुरा दैत्यदैतेयदनुजेन्द्रारिदानवाः । शुक्रशिष्या दितिसुताः पूर्वदेवाः सुरद्विषः ॥",
     "asura dEtya dEteya danuja indrAri dAnava SukraSizya ditisuta pUrvadeva suradviz"),

    ("svargavarga", "1.1.13–15", "budDaH", "m", "Buddha, enlightened one, awakened sage",
     "सर्वज्ञः सुगतो बुद्धो धर्मराजस्तथागतः । समन्तभद्रो भगवान् मारजिल्लोकजिज्जिनः ॥",
     "budDa sarvajYa sugata DarmarAja taTAgata samantaBadra Bagavat mArajit lokajit jina SAkyamuni gOtama"),

    ("svargavarga", "1.1.16–17", "brahmA", "m", "Brahmā, the Creator, grandfather of worlds",
     "ब्रह्मात्मभूः सुरज्येष्ठः परमेष्ठी पितामहः । हिरण्यगर्भो लोकेशः स्वयम्भूश्चतुराननः ॥",
     "brahman AtmaBU surajyezWa paramezWin pitAmaha hiraRyagarBa lokeSa svayamBU caturAnana DAtf abjayoni druhiRa viriYci kamalAsana srazwf prajApati veDas viDAtf viSvasfj viDi"),

    ("svargavarga", "1.1.18–22", "vizRuH", "m", "Viṣṇu, Nārāyaṇa, Kṛṣṇa, the Preserver",
     "विष्णुर्नारायणः कृष्णो वैकुण्ठो विष्टरश्रवाः । दामोदरो हृषीकेशः केशवो माधवः स्वभूः ॥",
     "vizRu nArAyaRa kfzRa vEkuRWa vizwaraSravas dAmodara hfzIkeSa keSava mADava svaBU dEtyAri puRqarIkAkza govinda garuqaDvaja pItAmbara acyuta SArNgin vizvaksena janArdana upendra cakrapARi caturBuja padmanABa maDuripu vAsudeva trivikrama dEvakInandana SOri SrIpati puruzottama vanamAlin aDokzaja mukunda muramardana"),

    ("svargavarga", "1.1.25–27", "kAmaH", "m", "Kāma, Cupid, god of love and desire",
     "मदनो मन्मथो मारः प्रद्युम्नो मीनकेतनः । कन्दर्पो दर्पकोऽनङ्गः कामः पञ्चशरः स्मरः ॥",
     "kAma madana manmaTa mAra pradyumna mInaketana kandarpa darpaka anaNga paYcaSara smara SambarAri manasija kusumezu ananyaja puzpaDanvan ratipati makaraDvaja"),

    ("svargavarga", "1.1.29", "lakzmIH", "f", "Lakṣmī, Śrī, goddess of fortune, wealth, and beauty",
     "लक्ष्मीः पद्मालया पद्मा कमला श्रीर्हरिप्रिया । इन्दिरा लोकमाता मा क्षीरोदतनया रमा ॥",
     "lakzmI padmAlayA padmA kamalA SrI haripriyA indirA lokamAtf mA kzIrodatanayA ramA"),

    ("svargavarga", "1.1.30", "garuqaH", "m", "Garuḍa, divine eagle, king of birds, mount of Viṣṇu",
     "गरुत्मान् गरुडस्तार्क्ष्यो वैनतेयः खगेश्वरः । नागान्तको विष्णुरथः सुपर्णः पन्नगाशनः ॥",
     "garuqa garutmat tArkzya vEnateya KageSvara nAgAntaka vizRuraTa suparRa pannagASana"),

    ("svargavarga", "1.1.31–35", "SivaH", "m", "Śiva, Maheśvara, Śaṅkara, Rudra, auspicious Lord",
     "शम्भुरीशः पशुपतिः शिवः शूली महेश्वरः । ईश्वरः शर्व ईशानः शङ्करश्चन्द्रशेखरः ॥",
     "Siva SamBu ISa paSupati SUlin maheSvara ISvara Sarva ISAna SaNkara candraSeKara BUteSa KaRqaparaSu girISa giriSa mfqa mftyuYjaya kfttivAsas pinAkin pramaTADipa ugra kapardin SrIkaRWa SitikaRWa kapAlaBft vAmadeva mahAdeva virUpAkza trilocana nIlalohita hara smarahara Barga tryambaka tripurAntaka gaNgADara vyomakeSa Bava sTARu rudra umApati"),

    ("svargavarga", "1.1.36–37", "pArvatI", "f", "Pārvatī, Umā, Gaurī, Durgā, Mother Goddess",
     "उमा कात्यायनी गौरी काली हैमवतीश्वरी । शिवा भवानी रुद्राणी शर्वाणी सर्वमङ्गला ॥",
     "pArvatI umA kAtyAyanI gOrI kAlI hEmavatI ISvarI SivA BavAnI rudrARI SarvARI sarvamaNgalA aparRA durgA mfqAnI caRqikA ambikA AryA dAkzAyaRI girijA"),

    ("svargavarga", "1.1.38", "vinAyakaH", "m", "Vināyaka, Gaṇādhipa, remover of obstacles",
     "विनायको विघ्नराजद्वैमातुरगणाधिपाः । अप्येकदन्तहेरम्बलम्बोदरगजाननाः ॥",
     "vinAyaka viGnarAja dvEmAtura gaRADipa ekadanta heramba lambodara gajAnana"),

    ("svargavarga", "1.1.39–40", "kArtikeyaH", "m", "Kārtikeya, Skanda, Guha, god of war",
     "कार्तिकेयो महासेनः शरजन्मा षडाननः । पार्वतीनन्दनः स्कन्दः सेनानीरग्निभूर्गुहः ॥",
     "kArtikeya mahAsena Sarajanman zaqAnana pArvatInandana skanda senAnI agniBU guha bAhuleya tArakajit viSAKa SiKivAhana kumAra"),

    ("svargavarga", "1.1.42–44", "indraH", "m", "Indra, king of the gods, lord of heaven and rain",
     "इन्द्रो मरुत्वान् मघवा बिडौजाः पाकशासनः । वृद्धश्रवाः सुनासीरः पुरुहूतः पुरन्दरः ॥",
     "indra marutvat maGavan biqOjas pAkaSAsana vfdDaSravas sunAsIra puruhUta purandara jizRu leKarzaBa Sakra Satamanyu divaspati sutrAman vajrin vAsava vftrahan surapati balArAti SacIpati svArAj sahasrAkza"),

    ("svargavarga", "1.1.47", "vajram", "n", "Thunderbolt, diamond, weapon of Indra",
     "ह्रादिनी वज्रमस्त्री स्यात्कुलिशं भिदुरं पविः । शतकोटिः स्वरुः शम्बो दम्भोलिरशनिर्द्वयोः ॥",
     "vajra kuliSa Bidura pavi Satakowi damBoli aSani hrAdinI:f"),

    ("svargavarga", "1.1.48", "amftam", "n", "Nectar, ambrosia, elixir of immortality",
     "पीयूषममृतं सुधा ।",
     "amfta pIyUza suDA:f"),

    ("svargavarga", "1.1.49", "mandAkinI", "f", "Celestial Gaṅgā, Milky Way, heavenly river",
     "मन्दाकिनी वियद्गङ्गा स्वर्णदी सुरदीर्घिका ।",
     "mandAkinI viyadgaNgA svarRadI suradIrGikA"),

    ("svargavarga", "1.1.52–53", "ganDarvaH", "m", "Celestial musician, gandharva, heavenly nymph, apsaras",
     "हाहा हूहूश्चैवमाद्या गन्धर्वास्त्रिदिवौकसः । स्वर्वेश्याश्चाप्सरसः ॥",
     "ganDarva hAhA hUhU apsaras:f svarveSyA:f"),

    ("svargavarga", "1.1.54–57", "agniH", "m", "Fire, Agni, god of fire",
     "अग्निर्वैश्वानरो वह्निर्वीतिहोत्रो धनञ्जयः । कृपीटयोनिर्ज्वलनो जातवेदास्तनूनपात् ॥",
     "agni vESvAnara vahni vItihotra DanaYjaya kfpIwayoni jvalana jAtavedas tanUnapAt barhiHSuzman kfSAnu pAvaka anala rohitASva vAyusaKa SiKAvat ASuSukzaRi hiraRyaretas hutaBuj dahana havyavAhana saptArcis damUnas citraBAnu viBAvasu Suci"),

    ("svargavarga", "1.1.58", "jvAlA", "f", "Flame, blaze, tongue of fire",
     "अर्चिर्हेतिः शिखा स्त्रियाम् । ज्वाला कीला ॥",
     "jvAlA kIlA arcis heti SiKA"),

    ("svargavarga", "1.1.59", "yamaH", "m", "Yama, god of death and justice, Dharma-rāja",
     "धर्मराजः पितृपतिः समवर्ती परेतरट् । कृतान्तो यमुनाभ्राता शमनो यमराड्यमः ॥",
     "yama DarmarAja pitfpati samavartin kftAnta Samana antaka kAla daRqaDara"),

    ("svargavarga", "1.1.62–65", "vAyuH", "m", "Wind, air, breeze, Vāyu",
     "श्वसनः स्पर्शनो वायुर्मातरिश्वा सदागतिः । पृषदश्वो गन्धवहो गन्धवाहोऽनिलाशुगौ ॥",
     "vAyu Svasana sparSana mAtariSvan sadAgati pfzadaSva ganDavaha ganDavAha anila ASuga samIra mAruta marut jagatprARa samIraRa naBasvat vAta pavana pavamAna prabaYjana"),

    ("svargavarga", "1.1.66", "vegaH", "m", "Speed, swiftness, velocity, rapid motion",
     "रंहस्तरसी तु रयः स्यदः । जवो वेगः ।",
     "vega java raMhas:n taras:n raya syada tvaraRA:f"),

    ("svargavarga", "1.1.69", "kuberaH", "m", "Kubera, lord of wealth and yakṣas",
     "त्र्यम्बकसखो यक्षराड् गुह्यकेश्वरः । मनुष्यधर्मा धनदो राजराजो धनाधिपः ॥",
     "kubera Danada rAjarAja DanADipa vESravaRa yakzarAj guhyakeSvara naravAhana SrIda"),

    # =========================================================================
    # 1.2 VYOMAVARGA (Sky, Space, Ether)
    # =========================================================================
    ("vyomavarga", "1.2.1–2", "AkASaH", "n", "Sky, space, ether, firmament, heaven",
     "द्योदिवौ द्वे स्त्रियामभ्रं व्योम पुष्करमम्बरम् । नभोऽन्तरिक्षं गगनमनन्तं सुरवर्त्म खम् ॥",
     "AkASa vyoman aBra puzkara ambara naBas antarikza gagana ananta suravartman Ka viyat vizRupada tArApaTa:m dyo:f div:f"),

    # =========================================================================
    # 1.3 DIGVARGA (Directions, Clouds, Moon, Stars, Sun, Light)
    # =========================================================================
    ("digvarga", "1.3.1", "dik", "f", "Direction, quarter of the sky, horizon",
     "दिशस्तु ककुभः काष्ठा आशाश्च हरितश्च ताः ।",
     "diS kakuB kAzWA ASA harit prAcI pratIcI udIcI avAcI"),

    ("digvarga", "1.3.7–8", "meGaH", "m", "Cloud, raincloud",
     "अभ्रं मेघो वारिवाहः स्तनयित्नुर्बलाहकः । धाराधरो जलधरस्तडित्वान् वारिदोऽम्बुभृत् ॥",
     "meGa aBra:n vArivAha stanayitnu balAhaka DArADara jalaDara taqitvat vArida ambuBft Gana jImUta mudira jalada ambuda payoda payoDara nIrada toyada vArida parjanya"),

    ("digvarga", "1.3.10", "vidyut", "f", "Lightning, flash of lightning",
     "शम्पा शतह्रदा ह्रादिन्यैरावत्यः क्षणप्रभा । तडित्सौदामिनी विद्युच्चञ्चला चपलापि च ॥",
     "vidyut SampA SatahradA hrAdinI ErAvatI kzaRapraBA taqit sOdAminI caYcalA capalA dAminI"),

    ("digvarga", "1.3.11", "vfzwiH", "f", "Rain, shower, downpour, rainbow",
     "वृष्टिर्वर्षं तद्विघातेऽवग्रहावग्रहौ समौ । इन्द्रायुधं शक्रधनुः ।",
     "vfzwi varza:n DArAsampAta:m AsAra:m indrAyuDa:n SakraDanus:n"),

    ("digvarga", "1.3.13–15", "candraH", "m", "Moon, full moon",
     "हिमांशुश्चन्द्रमाश्चन्द्र इन्दुः कुमुदबान्धवः । विधुः सुधांशुः शुभ्रांशुरोषधीशो निशापतिः ॥",
     "candra himAMSu candramas indu kumudabAnDava viDu suDAMSu SuBrAMSu ozaDISa niSApati abja jEvAtfka soma glO mfgANka kalAniDi dvijarAja SaSaDara nakzatreSa kzapAkara niSAkara SItAMSu rAkeSa SaSin SaSANka tArApati"),

    ("digvarga", "1.3.17", "jyotsnA", "f", "Moonlight, moonbeam",
     "चन्द्रिका कौमुदी ज्योत्स्ना ।",
     "jyotsnA candrikA kOmudI"),

    ("digvarga", "1.3.21", "tArA", "f", "Star, constellation, asterism",
     "नक्षत्रमृक्षं भं तारा तारकाप्युडु वा स्त्रियाम् ।",
     "tArA tArakA nakzatra:n fkza:n Ba:n uqu jyotis:n graha:m"),

    ("digvarga", "1.3.28–31", "sUryaH", "m", "Sun, daymaker, solar deity",
     "सूरसूर्यार्यमादित्यद्वादशात्मदिवाकराः । भास्कराहस्करब्रध्नप्रभाकरविभाकराः ॥",
     "sUrya sUra aryaman Aditya divAkara BAskara ahaskara braDna praBAkara viBAkara BAsvat vivasvat saptASva haridaSva uzRaraSmi vikartana arka mArtARqa mihira aruRa pUzan dyumaRi taraRi mitra citraBAnu virocana viBAvasu grahapati tvizAmpati aharpati BAnu haMsa sahasrAMSu tapana savitf ravi dinakara dinamaRi pataNga"),

    ("digvarga", "1.3.34", "kiraRaH", "m", "Ray, sunbeam, beam of light",
     "किरणोस्रमयूखांशुगभस्तिघृणिभानवः । मरीचिः स्त्रीपुंसयोर्दीधितिः स्त्रियाम् ॥",
     "kiraRa usra mayUKa aMSu gaBasti GfRi BAnu marIci dIDiti:f raSmi kara pAda"),

    ("digvarga", "1.3.35–36", "praBA", "f", "Light, radiance, splendor, luster, glow, beauty",
     "प्रभा रुग्रुचित्विड्भा भाश्छविर्द्युतिदीप्तयः ।",
     "praBA ruc ruci tviz BA BAs Cavi dyuti dIpti kAnti SoBA tejas:n jyotis:n Aloka:m prakASa:m SrI"),

    # =========================================================================
    # 1.4 KĀLAVARGA (Time, Day, Night, Seasons, Dharma, Bliss)
    # =========================================================================
    ("kalavarga", "1.4.1", "kAlaH", "m", "Time, period, moment, destiny",
     "कालो दिष्टोऽप्यनेहापि समयोऽप्यथ पक्षतिः ।",
     "kAla dizwa anehas samaya velA:f kzaRa nimeza muhUrta avasara"),

    ("kalavarga", "1.4.2–3", "dinam", "n", "Day, dawn, morning, twilight, evening",
     "घस्रो दिनाहनी वा तु क्लीबे दिवसवासरौ । प्रत्यूषोऽहर्मुखं कल्यमुषःप्रत्युषसी अपि ॥",
     "dina ahan divasa:m vAsara:m Gasra:m uzas:f praBAta pratyUza:m aruRodaya:m prAtar:ind sanDyA:f sAyam:ind pradoza:m"),

    ("kalavarga", "1.4.4–5", "rAtriH", "f", "Night, midnight, dark night",
     "रात्रिः स्याच्छर्वरी निशा । क्षपा क्षणादा यामिन्यो तमी तमिस्रा रजनी विभावरी ॥",
     "rAtri SarvarI niSA kzapA kzaRadA yAminI tamI tamisrA rajanI viBAvarI niSITa:m triyAmA"),

    ("kalavarga", "1.4.18–20", "ftuH", "m", "Season, spring, summer, monsoon, autumn, winter, year",
     "माधवो वसन्तः पुष्पसमयः सुरभिः ।",
     "ftu vasanta maDu mADava suraBi grIzma nidAGa varzA:f Sarad:f hemanta SiSira varza:n vatsara saMvatsara abda yuga:n"),

    ("kalavarga", "1.4.24", "DarmaH", "m", "Dharma, virtue, righteousness, merit, sin, fate",
     "धर्मः पुण्यं श्रेयः सुकृतं वृषः । दैवं दिष्टं भागधेयं भाग्यं स्त्री नियतिर्विधिः ॥",
     "Darma puRya:n Sreyas:n sukfta:n SIla:n nyAya nIti:f dEva:n BAgya:n niyati:f viDi pApa:n aGa:n kalmaza:n enas:n"),

    ("kalavarga", "1.4.25", "AnandaH", "m", "Joy, bliss, happiness, delight, pleasure",
     "मुत्प्रीतिः प्रमदो हर्षः प्रमोदामोदसम्मदाः । स्यादानन्दथुरानन्दः शर्म शातसुखानि च ॥",
     "Ananda mud:f prIti:f pramada harza pramoda Amoda sammada Sarman:n suKa:n toza santoza ullAsa hlAda AhlAda"),

    ("kalavarga", "1.4.26", "maNgalam", "n", "Auspiciousness, blessing, welfare, good fortune",
     "श्वोवसीयं शिवं भद्रं कल्याणं मङ्गलं शुभम् । भावुकं भविकं भव्यं कुशलं क्षेममस्त्रियाम् ॥",
     "maNgala Siva Badra kalyARa SuBa Bavya:a kuSala kzema Sreyas svasti:ind"),

    # =========================================================================
    # 1.5 DHĪVARGA (Mind, Wisdom, Soul, Colors, Fragrance, Taste)
    # =========================================================================
    ("dhivarga", "1.5.1–2", "budDiH", "f", "Intellect, wisdom, understanding, knowledge, consciousness",
     "बुद्धिर्मनीषा धिषणा धीः प्रज्ञा शेमुषी मतिः । प्रेक्षोपलब्धिश्चित्संवित्प्रतिपज्ज्ञप्तिचेतनाः ॥",
     "budDi manIzA DizaRA DI prajYA SemuzI mati meDA jYAna:n vidyA boDa:m viveka:m cit saMvit cetanA smfti"),

    ("dhivarga", "1.5.3", "manas", "n", "Mind, heart, inner self, spirit, soul",
     "चित्तं तु चेतो हृदयं स्वान्तं हृन्मानसं मनः ।",
     "manas citta cetas hfdaya hfd svAnta mAnasa antaHkaraRa Atman:m antarAtman:m jIva:m"),

    ("dhivarga", "1.5.6", "mokzaH", "m", "Liberation, peace, nirvāṇa, serenity, salvation",
     "मुक्तिः कैवल्यनिर्वाणश्रेयोनिःश्रेयसामृतम् । मोक्षोऽपवर्गः ।",
     "mokza mukti:f kEvalya:n nirvARa:n niHSreyasa:n apavarga SAnti:f Sama praSama prasAda"),

    ("dhivarga", "1.5.10–11", "ganDaH", "m", "Fragrance, scent, aroma, perfume",
     "गन्धः सौरभं सुरभिः परिमलः आमोदः ।",
     "ganDa sOraBa:n suraBi parimala Amoda suganDa vAsa"),

    ("dhivarga", "1.5.12", "SuklaH", "a", "White, bright, pure white, dazzling white",
     "शुक्लशुभ्रशुचिश्वेतविशदश्येतपाण्डराः । अवदातः सितो गौरोऽवलक्षो धवलोऽर्जुनः ॥",
     "Sukla SuBra Suci Sveta viSada pARqara avadAta sita gOra Davala arjuna"),

    ("dhivarga", "1.5.13–15", "varRaH", "m", "Color — black, dark, blue, red, yellow, green",
     "कृष्णो नीलोऽसितः श्यामः कालश्यामलमेचकाः । रक्तो लोहितः शोणः पीतो हरितः ॥",
     "kfzRa:a nIla:a asita:a SyAma:a SyAmala:a mecaka:a rakta:a lohita:a SoRa:a aruRa:a pIta:a harita:a kapila:a piNgala:a citra:a"),

    # =========================================================================
    # 1.6 ŚABDĀDIVARGA (Sarasvatī, Speech, Sound, Poetry, Truth, Fame)
    # =========================================================================
    ("shabdadivarga", "1.6.1", "sarasvatI", "f", "Sarasvatī, goddess of speech, learning, and speech itself",
     "ब्राह्मी तु भारती भाषा गीर्वाग्वाणी सरस्वती ।",
     "sarasvatI brAhmI BAratI BAzA gir vAc vARI"),

    ("shabdadivarga", "1.6.1–2", "vacanam", "n", "Speech, word, statement, utterance, voice",
     "व्याहार उक्तिर्लपितं भाषितं वचनं वचः ।",
     "vacana vacas vyAhAra:m ukti:f lapita BAzita Sabda:m pada AlApa:m sUkti:f"),

    ("shabdadivarga", "1.6.3", "vedaH", "m", "Veda, scripture, sacred knowledge, lore",
     "श्रुतिः स्त्री वेद आम्नायस्त्रयी ।",
     "veda Sruti:f AmnAya trayI:f nigama Agama SAstra:n"),

    ("shabdadivarga", "1.6.11", "kIrtiH", "f", "Fame, glory, renown, praise, eulogy",
     "यशः कीर्तिः समज्ञा च । स्तवः स्तोत्रं नुतिः स्तुतिः ॥",
     "kIrti yaSas:n samajYA KyAti mahiman:m praSasti pratApa:m stava:m stotra:n nuti stuti"),

    ("shabdadivarga", "1.6.22", "satyam", "n", "Truth, reality, veracity, falsehood",
     "सत्यं तथ्यमृतं सम्यग् । अनृतं मिथ्या ।",
     "satya taTya fta samyak:ind fju:a anfta miTyA:ind mfzA:ind"),

    ("shabdadivarga", "1.6.25–28", "SabdaH", "m", "Sound, resonance, noise, tone, melody",
     "शब्दे निनादनिस्वनध्वनिध्वानरवस्वनाः ।",
     "Sabda ninAda nisvana Dvani DvAna rava svana nAda Goza nirGoza kUjita:n SiYjita:n"),

    # =========================================================================
    # 1.7 NĀṬYAVARGA (Music, Dance, Emotions, Love, Compassion, Sorrow, Smile)
    # =========================================================================
    ("natyavarga", "1.7.1–6", "saNgItam", "n", "Music, song, dance, drama, poetry, verse",
     "तौर्यत्रिकं नृत्यगीतवाद्यं नाट्यमिदं त्रयम् ।",
     "saNgIta gIta gIti:f gAna nftya nfwwa nAwya vAdya svara:m rAga:m tAla:m vIRA:f veRu:m muraja:m kAvya padya Sloka:m"),

    ("natyavarga", "1.7.17–18", "karuRA", "f", "Compassion, mercy, kindness, grace, pity",
     "कारुण्यं करुणा घृणा । कृपा दयानुकम्पा स्यादनुक्रोशः ।",
     "karuRA kAruRya:n GfRA kfpA dayA anukampA anukroSa:m anugraha:m prasAda:m"),

    ("natyavarga", "1.7.20", "Bayam", "n", "Fear, terror, dread, alarm",
     "दरस्त्रासो भीतिर्भीः साध्वसं भयम् ।",
     "Baya dara:m trAsa:m BIti:f BI:f sADvasa SaNkA:f AtaNka:m"),

    ("natyavarga", "1.7.26", "kroDaH", "m", "Anger, wrath, fury, rage",
     "कोपक्रोधामर्षरोषप्रतिघाः ।",
     "kroDa kopa amarza roza pratiGa manyu"),

    ("natyavarga", "1.7.27", "prema", "n", "Love, affection, devotion, desire, longing",
     "प्रेम स्नेहोऽनुरागश्च भक्तिः श्रद्धा रतिः स्पृहा ।",
     "preman sneha:m anurAga:m rAga:m praRaya:m rati:f prIti:f Bakti:f SradDA:f vAtsalya kAma:m icCA:f spfhA:f kANkzA:f"),

    ("natyavarga", "1.7.36", "smitam", "n", "Smile, laughter, mirth",
     "स्यादच्छोदे स्मितं हासो हसितं विहसितं तथा ।",
     "smita hAsa:m hasita hAsya mandasmita vihasita"),

    ("natyavarga", "1.7.37", "nidrA", "f", "Sleep, slumber, dream, repose",
     "निद्रा शयनं स्वापः स्वप्नः संवेशः ।",
     "nidrA Sayana:n svApa:m svapna:m supti tandra"),

    # =========================================================================
    # 1.8 PĀTĀLABHOGIVARGA (Underworld, Darkness, Serpents, Poison)
    # =========================================================================
    ("patalabhogivarga", "1.8.1–2", "pAtAlam", "n", "Underworld, netherworld, cave, hole, cavity",
     "अधोभुवनपातालं बलिसद्म रसातलम् । कुहरं सुषिरं विवरं बिलं छिद्रम् ॥",
     "pAtAla aDoBuvana balisadman rasAtala nAgaloka:m bila vivara kuhara suzira Cidra ranDra guhA:f"),

    ("patalabhogivarga", "1.8.3", "tamas", "n", "Darkness, gloom, shadow, shade",
     "ध्वान्तं तमिस्रं तिमिरमन्धकारोऽस्त्रियां तमः ।",
     "tamas DvAnta tamisra timira anDakAra:m CAyA:f"),

    ("patalabhogivarga", "1.8.4–7", "sarpaH", "m", "Serpent, snake, cobra, nāga",
     "सर्पः पृदाकुर्भुजगो भुजङ्गोऽहिर्भुजङ्गमः । आशीविषो विषधरश्चक्री व्यालः सरीसृपः ॥",
     "sarpa Bujaga BujaNga ahi BujaNgama ASIviza vizaDara vyAla sarIsfpa uraga pannaga Bogin PaRin nAga kAkodara dvijihva"),

    ("patalabhogivarga", "1.8.10", "vizam", "n", "Poison, venom, toxin",
     "क्ष्वेडस्तु गरलं विषम् । हलाहलः कालकूटः ॥",
     "viza garala kzveqa halAhala:m kAlakUwa:m"),

    # =========================================================================
    # 1.9 NARAKAVARGA (Sorrow, Suffering, Pain)
    # =========================================================================
    ("narakavarga", "1.9.1–3", "duHKam", "n", "Sorrow, grief, pain, suffering, distress, hell",
     "पीडा बाधा व्यथा दुःखमामनस्यं प्रसूतिजम् । स्यात्कष्टं कृच्छ्रमाभीलम् ॥",
     "duHKa pIqA:f bADA:f vyaTA:f Soka:m Keda:m kleSa:m tApa:m santApa:m vizAda:m Arti:f kazwa naraka:m niraya:m"),

    # =========================================================================
    # 1.10 VĀRIVARGA (Ocean, Water, Waves, Rivers, Boats, Fish, Lotuses)
    # =========================================================================
    ("varivarga", "1.10.1–2", "samudraH", "m", "Ocean, sea",
     "समुद्रोऽब्धिरकूपारः पारावारः सरित्पतिः । उदन्वानुदधिः सिन्धुः सरस्वान् सागरोऽर्णवः ॥",
     "samudra abDi akUpAra pArAvAra saritpati udanvat udaDi sinDu sAgara arRava ratnAkara jalaniDi jalaDi ambuDi amBoniDi vAriDi toyaDi payoDi payoniDi apAmpati"),

    ("varivarga", "1.10.3–5", "jalam", "n", "Water",
     "आपः स्त्री भूम्नि वार्वारि सलिलं कमलं जलम् । पयः कीलालममृतं जीवनं भुवनं वनम् ॥",
     "jala ap:f vAr vAri salila payas amfta jIvana udaka pATas puzkara amBas arRas toya pAnIya nIra ambu"),

    ("varivarga", "1.10.5", "taraNgaH", "m", "Wave, billow, ripple, surge",
     "भङ्गस्तरङ्ग ऊर्मिर्वा स्त्रियां वीचिरथ महोर्मिः ।",
     "taraNga BaNga Urmi vIci:f laharI:f kallola ullola"),

    ("varivarga", "1.10.10", "nOkA", "f", "Boat, ship, vessel, raft",
     "उडुपं तु प्लवः कोलः पोतो वहित्रं नौस्तरिः ।",
     "nOkA nO tari taraRi pota:m vahitra:n plava:m uqupa:n"),

    ("varivarga", "1.10.17–18", "matsyaH", "m", "Fish, aquatic creature, tortoise, crocodile, conch, frog",
     "पृथुरोमा झषो मत्स्यो मीनो वैसारिणोऽण्डजः । कच्छपः कमठः कूर्मः । शङ्खः कम्बुः । मण्डूको दर्दुरः ॥",
     "matsya mIna Jaza kUrma kacCapa kamaWa makara nakra SaNKa kambu maRqUka dardura Beka"),

    ("varivarga", "1.10.25–28", "saras", "n", "Lake, pond, pool, tank, well",
     "जलाशया जलाधारास्तत्रागाधजलो ह्रदः । सरसी तडागः पुष्करिणी वापी कूपः ॥",
     "saras sarasI:f taqAga:m puzkariRI:f jalASaya:m hrada:m palvala kAsAra:m vApI:f kUpa:m"),

    ("varivarga", "1.10.30–32", "nadI", "f", "River, stream, Gaṅgā, Yamunā, bank, shore",
     "नदी सरित्तरङ्गिणी तटिन्यपगा निम्नगा । गङ्गा विष्णुपदी जह्नुतनया सुरनिम्नगा ॥",
     "nadI sarit taraNgiRI tawinI apagA nimnagA sravantI vAhinI nirJariRI kUlaNkazA gaNgA jAhnavI BAgIraTI yamunA kAlindI tIra:n tawa:m kUla:n"),

    ("varivarga", "1.10.39–43", "padmam", "n", "Lotus, water lily (white, blue, red, night lily)",
     "वा पुंसि पद्मं नलिनमरविन्दं महोत्पलम् । सहस्रपत्रं कमलं शतपत्रं कुशेशयम् ॥ पङ्केरुहं तामरसं सारसं सरसीरुहम् । बिसप्रसूनराजीवपुष्कराम्भोरुहाणि च ॥",
     "padma kamala nalina aravinda mahotpala sahasrapatra Satapatra kuSeSaya paNkeruha tAmarasa sArasa sarasIruha rAjIva puzkara amBoruha paNkaja saroja sarasija nIraja ambuja vArija jalaja abja kaYja utpala indIvara kuvalaya puRqarIka kokanada kumuda kErava"),

    # =========================================================================
    # KĀṆḌA 2 — 2.1 BHŪMIVARGA (Earth, Land, Path, Dust)
    # =========================================================================
    ("bhumivarga", "2.1.2–5", "BUmiH", "f", "Earth, world, land, ground, soil, universe",
     "भूर्भूमिरचलाऽनन्ता रसा विश्वम्भरा स्थिरा । धरा धरित्री धरणी क्षोणी ज्या काश्यपी क्षितिः ॥ सर्वंसहा वसुमती वसुधोर्वी वसुन्धरा । पृथिवी पृथ्वी क्षमाऽवनिर्मेदिनी मही ॥",
     "BUmi BU acalA anantA rasA viSvamBarA sTirA DarA DaritrI DaraRI kzoRI kziti vasumatI vasuDA urvI vasunDarA pfTivI pfTvI kzmA avani medinI mahI jagat:n viSva:n Buvana:n loka:m deSa:m rAzwra:n"),

    ("bhumivarga", "2.1.15", "mArgaH", "m", "Path, road, way, highway, course",
     "अयनं वर्त्म मार्गाध्वपन्थानः पदवी सृतिः । सरणिः पद्धतिः पद्या वर्तन्येकपदीति च ॥",
     "mArga ayana:n vartman:n aDvan paTin paTa padavI:f sfti:f saraRi:f padDati:f vITi:f gati:f"),

    ("bhumivarga", "2.1.11", "DUliH", "f", "Dust, powder, pollen, mud, clay",
     "रेणुर्द्वयोः स्त्रियां धूलिः पांसुर्ना न द्वयो रजः । पङ्कोऽस्त्री शादकर्दमौ ॥",
     "DUli reRu:m pAMsu:m rajas:n parAga:m paNka:m kardama:m mfttikA mfd"),

    # =========================================================================
    # 2.2 PURAVARGA (City, House, Palace, Temple, Gate, Seat)
    # =========================================================================
    ("puravarga", "2.2.1–2", "puram", "n", "City, town, capital, village",
     "पूः स्त्री पुरी नगरी वा पत्तनं पुटभेदनम् । ग्रामः संवसथः ॥",
     "pura purI:f nagara nagarI:f pattana rAjaDAnI:f grAma:m palli:f"),

    ("puravarga", "2.2.4–6", "gfham", "n", "Home, house, abode, dwelling, palace, temple",
     "गृहं गेहोदवसितं वेश्म सद्म निकेतनम् । निशान्तं वस्त्यसदनं भवनागारमन्दिरम् ॥",
     "gfha geha veSman sadman niketana sadana Bavana AgAra mandira nilaya:m Alaya:m DAman vAsa:m nivAsa:m prAsAda:m harmya sOda"),

    ("puravarga", "2.2.15–17", "dvAram", "n", "Door, gate, window, pillar, wall, courtyard, seat",
     "द्वारं प्रतीहारः । वातायनं गवाक्षः । स्तम्भः स्थूणा । प्राकारो वरणः सालः ॥",
     "dvAra pratIhAra:m gopura vAtAyana gavAkza:m stamBa:m sTURA:f prAkAra:m aNgaRa Asana:n pIWa:n paryaNka:m SayyA:f"),

    # =========================================================================
    # 2.3 ŚAILAVARGA (Mountain, Peak, Cave, Rock, Waterfall)
    # =========================================================================
    ("shailavarga", "2.3.1–3", "parvataH", "m", "Mountain, hill, peak, summit, Himālaya",
     "महीध्रे शिखरिष्माभृदहार्यधरपर्वताः । अद्रिगोत्रगिरिग्रावाचलशैलशिलोच्चयाः ॥",
     "parvata mahIDara SiKarin kzmABft adri giri acala SEla Siloccaya naga BUDara BUBft DaraRIDara himAlaya himAdri SiKara:n SfNga:n kUwa sAnu:n"),

    ("shailavarga", "2.3.4–6", "SilA", "f", "Rock, stone, cave, cavern, waterfall, mountain stream",
     "पाषाणप्रस्तरग्रावोपलाश्मानः शिला दृषत् । दरी तु कन्दरो वा स्त्री । निर्झरः प्रस्रवणः ॥",
     "SilA pAzARa:m prastara:m grAvan:m upala:m aSman:m dfzad darI kandara guhA gahvara:n nirJara:m prasravaRa:m"),

    # =========================================================================
    # 2.4 VANAUṢADHIVARGA (Forest, Garden, Tree, Flower, Fruit, Vine, Sacred Plants)
    # =========================================================================
    ("vanaushadhivarga", "2.4.1–3", "vanam", "n", "Forest, woods, grove, garden, pleasure park, bower",
     "अटव्यरण्यं विपिनं गहनं काननं वनम् । उपवनं कृत्रिमं वनम् ॥",
     "vana awavI:f araRya vipina gahana kAnana kAntAra upavana udyAna ArAma:m nikuYja:m kuYja:m"),

    ("vanaushadhivarga", "2.4.5", "vfkzaH", "m", "Tree",
     "वृक्षो महीरुहः शाखी विटपी पादपस्तरुः । अनोकहः कुटः शालः पलाशी द्रुद्रुमागमाः ॥",
     "vfkza mahIruha SAKin viwapin pAdapa taru anokaha palASin dru druma agama BUruha naga"),

    ("vanaushadhivarga", "2.4.9–14", "latA", "f", "Vine, creeper, branch, leaf, foliage, root, fruit, seed",
     "व्रततिर्वल्लरी वल्ली लता । पत्रं पलाशं छदनं दलं पर्णं छदः । फलं सस्यं बीजम् ॥",
     "latA vallI vallarI vratati mUla:n skanDa:m SAKA patra:n dala:n parRa:n pallava:m kisalaya:n Pala:n bIja:n tfRa:n darBa:m"),

    ("vanaushadhivarga", "2.4.17", "puzpam", "n", "Flower, blossom, bud, garland, wreath",
     "स्त्रियः सुमनसः पुष्पं प्रसूनं कुसुमं सुमम् । कलिका कोरकः मुकुलः । माल्यं माला स्रज् ॥",
     "puzpa kusuma prasUna suma sumanas:f kalikA:f koraka:m mukula kuqmala mAlA:f mAlya sraj:f dAman"),

    ("vanaushadhivarga", "2.4.20–45", "candanaH", "m", "Sacred & poetic trees and flowers (sandal, mango, jasmine, tulsi, aśoka, banyan)",
     "मलयजं श्रीखण्डं चन्दनम् । आम्रश्चूतो रसालः । कुन्दं मल्लिका मालती चम्पकः ॥",
     "candana:n malayaja:n SrIKaRqa:n Amra cUta rasAla nyagroDa vawa aSvatTa pippala aSoka kadamba campaka kunda:n mallikA:f mAlatI:f ketakI:f tulasI:f"),

    # =========================================================================
    # 2.5 SIṀHĀDIVARGA (Animals, Monkey, Lion, Birds, Bees, Flocks)
    # =========================================================================
    ("simhadivarga", "2.5.1", "siMhaH", "m", "Lion, tiger, leopard, king of beasts",
     "सिंहो मृगेन्द्रः पञ्चास्यो हर्यक्षः केसरी हरिः । कण्ठीरवो मृगरिपुर्मृगदृष्टिर्मृगाशनः ॥",
     "siMha mfgendra paYcAsya haryakza kesarin hari kaRWIrava mfgaripu mfgarAja SArdUla vyAGra dvIpin citraka"),

    ("simhadivarga", "2.5.3", "vAnaraH", "m", "Monkey, ape",
     "कपिप्लवङ्गप्लवगशाखामृगवलीमुखाः । मर्कटो वानरः कीशो वनौका अथ भल्लुके ॥",
     "kapi plavaNga plavaga SAKAmfga valImuKa markawa vAnara kISa vanOkas plavaNgama"),

    ("simhadivarga", "2.5.4–6", "BallUkaH", "m", "Bear, boar, buffalo, rhinoceros, wolf, jackal, dog, cat, mouse",
     "ऋक्षाच्छभल्लभल्लूका गण्डके खड्गखड्गिनौ । लुलायो महिषो वाहद्विषत्कासरसैरिभाः ॥",
     "BallUka Balluka fkza Balla varAha sUkara kroqa mahiza lulAya kAsara sEriBa gaRqaka Kaqgin vfka SfgAla jambuka krowf Svan kukkura sArameya mArjAra biqAla mUzika AKu"),

    ("simhadivarga", "2.5.8–11", "mfgaH", "m", "Deer, gazelle, antelope, hare, rabbit",
     "मृगे कुरङ्गवातायुहरिणाजिनयोनयः । ऐणेय एणः सारङ्गः । शशः ॥",
     "mfga kuraNga vAtAyu hariRa eRa sAraNga kfzRasAra SaSa"),

    ("simhadivarga", "2.5.29", "BramaraH", "m", "Bee, bumblebee, black bee, butterfly, ant",
     "मधुव्रतो मधुकरो मधुलिण्मधुपालिनः । द्विरेफपुष्पलिड्भृङ्गषट्पदभ्रमरालयः ॥",
     "Bramara maDuvrata maDukara maDulih maDupa ali dvirePa BfNga zawpada milinda SilImuKa pataNga pipIlikA:f"),

    ("simhadivarga", "2.5.30–31", "mayUraH", "m", "Peacock, cuckoo, swan, crane, parrot, crow, owl, dove",
     "मयूरः बर्हिणो बर्ही नीलकण्ठो भुजङ्गभुक् । शिखावलः शिखी केकी मेघनादानुलास्यपि ॥",
     "mayUra barhiRa barhin nIlakaRWa SiKAvala SiKin kekin kalApin kokila pika parapuzwa haMsa marAla rAjahaMsa sArasa baka Suka kIra kAka vAyasa DvANkza ulUka kOSika kapota pArAvata Syena"),

    ("simhadivarga", "2.5.32–37", "pakzI", "m", "Bird, winged creature, wing, feather, nest",
     "खगे विहङ्गविहगविहङ्गमविहायसः । शकुन्तिपक्षिद्विजशकुनिशकुन्तपतत्रिणः ॥",
     "pakzin Kaga vihaNga vihaga vihaNgama vihAyas dvija Sakuni Sakunta patatrin pataga aRqaja naBasaNgama pakza parRa:n patra:n caYcu:f nIqa:n kulAya"),

    ("simhadivarga", "2.5.39–40", "samUhaH", "m", "Group, multitude, flock, collection, assembly, pair",
     "समूहे निवहव्यूहसन्दोहविसरव्रजाः । स्तोमौघनिकरव्रातवारसङ्घातसञ्चयाः ॥",
     "samUha nivaha vyUha sandoha vraja stoma oGa nikara vrAta saNGAta saYcaya samudAya gaNa vfnda:n kadamba:n yugma:n dvandva:n"),

    # =========================================================================
    # 2.6 MANUṢYAVARGA (People, Family, Body, Clothes, Ornaments, Life)
    # =========================================================================
    ("manushyavarga", "2.6.1", "naraH", "m", "Human, person, man, mortal",
     "मनुष्या मानुषा मर्त्या मनुजा मानवा नराः । स्युः पुमांसः पञ्चजनाः पुरुषाः पूरुषा नरः ॥",
     "nara manuzya mAnuza martya manuja mAnava pumAMs puruza jana nf"),

    ("manushyavarga", "2.6.2–4", "strI", "f", "Woman, lady, maiden, beloved, wife",
     "स्त्री योषिदबला योषा नारी सीमन्तिनी वधूः । वनिता महिला अङ्गना कामिनी रमणी ॥",
     "strI yozit abalA yozA nArI sImantinI vaDU vanitA mahilA aNganA kAminI ramaRI bAlA taruRI kAntA priyA dayitA lalanA sundarI tanvI vAmA pramadA BAryA patnI dArA:m"),

    ("manushyavarga", "2.6.27–33", "putraH", "m", "Child, son, daughter, mother, father, brother, sister, kin",
     "आत्मजस्तनयः सूनुः सुतः पुत्रः । माता जनन्यम्बा । पिता जनकस्तातः । भ्राता सोदरः ॥",
     "putra AtmajA:f Atmaja tanaya sUnu suta nandana vatsa SiSu duhitf:f sutA:f kanyA:f tanayA:f mAtf:f jananI:f ambA:f ambikA:f pitf janaka tAta BrAtf sodara svasf:f BaginI:f banDu bAnDava svajana"),

    ("manushyavarga", "2.6.40–42", "yOvanam", "n", "Youth, childhood, old age, life, breath",
     "बाला शिशुः । तारुण्यं यौवनम् । वार्धकं जरा । असवः प्राणाः जीवितम् ॥",
     "yOvana tAruRya bAlya SESava jarA:f vArDaka prARa:m asu:m jIvita Ayus"),

    ("manushyavarga", "2.6.70", "SarIram", "n", "Body, form, physical frame, limb, figure",
     "कलेवरं गात्रं वपुः संहननं शरीरं वर्ष्म विग्रहः । कायो देहः स्त्रियां मूर्तिस्तनुस्तनूः ॥",
     "SarIra kalevara gAtra vapus varzman vigraha:m kAya:m deha:m mUrti:f tanu:f aNga rUpa Akfti:f"),

    ("manushyavarga", "2.6.71–72", "pAdaH", "m", "Foot, feet, leg, thigh, knee, waist",
     "पादः पच्चरणोऽस्त्री । ऊरुः जङ्घा जानु कटिर्मध्यम् ॥",
     "pAda pad caraRa aNGri jaNGA:f Uru jAnu:n kawi:f maDya:n nitamba"),

    ("manushyavarga", "2.6.80–82", "hastaH", "m", "Hand, palm, arm, shoulder, finger, chest, heart",
     "हस्तः करः शयः पाणिः । भुजबाहू प्रवेष्टो दोः । अङ्गुलिः करशाखा । उरः वक्षः ॥",
     "hasta kara pARi Buja bAhu dos skanDa aMsa aNguli:f naKa uras:n vakzas:n udara:n"),

    ("manushyavarga", "2.6.89–92", "muKam", "n", "Face, mouth, lip, tooth, tongue, cheek, nose, ear, neck, forehead",
     "वक्त्रास्ये वदनं तुण्डमाननं लपनं मुखम् । अधरोष्ठौ दन्तो रदनः जिह्वा रसना नासिका कर्णः श्रोत्रम् ॥",
     "muKa vaktra Asya vadana Anana aDara:m ozWa:m danta:m radana:m daSana:m jihvA:f rasanA:f kapola:m gaRqa:m nAsikA:f GrARa karRa:m Srotra Sruti:f kaRWa:m grIvA:f lalAwa BAla"),

    ("manushyavarga", "2.6.93", "netram", "n", "Eye, glance, gaze, tear",
     "लोचनं नयनं नेत्रमीक्षणं चक्षुरक्षिणी । दृग्दृष्टी चास्रमश्रु च ॥",
     "netra locana nayana IkzaRa cakzus akzi dfS:f dfzwi:f vilocana ambaka apANga:m kawAkza:m aSru bAzpa:m"),

    ("manushyavarga", "2.6.95–96", "Siras", "n", "Head, hair, locks, tresses, braid",
     "उत्तमाङ्गं शिरः शीर्षं मूर्धा ना मस्तकोऽस्त्रियाम् । चिकुरः कुन्तलो वालः कचः केशः शिरोरुहः ॥",
     "Siras uttamANga SIrza mUrDan:m mastaka keSa:m kaca:m kuntala:m cikura:m alaka:m Siroruha:m veRI:f jawA:f"),

    ("manushyavarga", "2.6.102–118", "BUzaRam", "n", "Ornament, jewelry, crown, necklace, bangle, anklet, garment, silk",
     "आभरणं मण्डनं भूषणम् । किरीटं मुकुटम् । हारः । केयूरमङ्गदम् । नूपुरम् । वस्त्रं वसनमम्बरम् ॥",
     "BUzaRa ABaraRa maRqana alaNkAra:m kirIwa mukuwa hAra:m kaNkaRa keyUra aNgada nUpura maYjIra vastra vasana ambara dukUla kOSeya cela:n aMSuka"),

    ("manushyavarga", "2.6.124–130", "OzaDam", "n", "Medicine, cure, health, disease, sandal-paste, camphor, musk, mirror",
     "रुग्रुजोपतापरोगव्याधिगदामयाः । भेषजमौषधम् । कर्पूरः कस्तूरिका दर्पणः ॥",
     "OzaDa Bezaja agada roga:m vyADi:m gada:m Amaya:m karpUra:m kastUrikA:f kuNkuma darpaRa:m mukura:m AdarSa:m Catra cAmara"),

    # =========================================================================
    # 2.7 BRAHMAVARGA (Sage, Scholar, Poet, Guru, Worship, Mantra, Charity)
    # =========================================================================
    ("brahmavarga", "2.7.5–7", "paRqitaH", "m", "Scholar, wise person, poet, sage, guru, teacher, ascetic",
     "विद्वान् विपश्चिद्दोषज्ञः सन्सुधीः कोविदो बुधः । धीरो मनीषी ज्ञः प्राज्ञः सङ्ख्यावान् पण्डितः कविः ॥",
     "paRqita vidvas vipaScit suDI kovida buDa DIra manIzin prAjYa kavi muni fzi yati tapasvin yogin sADu sajjana guru AcArya upADyAya deSika Sizya"),

    ("brahmavarga", "2.7.13–30", "yajYaH", "m", "Sacrifice, worship, prayer, mantra, penance, vow, charity, gift, refuge",
     "यज्ञः सवोऽध्वरो यागः सप्ततन्तुर्मखः क्रतुः । दानं त्यागः । पूजा अर्चना वन्दनम् ॥",
     "yajYa aDvara yAga maKa kratu homa mantra japa tapas:n vrata:n dAna:n tyAga pUjA:f arcana:n arcanA:f upAsanA:f vandana:n praRAma nati:f SaraRa:n ASraya"),

    # =========================================================================
    # 2.8 KṢATRIYAVARGA (King, Emperor, Minister, Army, Elephant, Horse, Weapons, War)
    # =========================================================================
    ("kshatriyavarga", "2.8.1", "kzatriyaH", "m", "Kṣatriya, warrior class, noble",
     "मूर्धाभिषिक्तो राजन्यो बाहुजः क्षत्रियो विराट् ।",
     "kzatriya mUrDABizikta rAjanya bAhuja virAj"),

    ("kshatriyavarga", "2.8.1–3", "rAjA", "m", "King, ruler, sovereign, monarch, emperor, lord",
     "राजा राट् पार्थिवक्ष्माभृन्नृपभूपमहीक्षितः । नराधिपो नरेन्द्रश्च चक्रवर्ती तु सार्वभौमः सम्राट् ॥",
     "rAjan rAj pArTiva kzmABft nfpa BUpa mahIkzit nfpati BUpati BUpAla narADipa narendra mahIpati mahIpAla kzitISa aDipa svAmin nATa aDISvara cakravartin sArvaBOma samrAj"),

    ("kshatriyavarga", "2.8.4–6", "mantrI", "m", "Minister, counselor, royal priest, doorkeeper, messenger, envoy",
     "मन्त्री धीसचिवोऽमात्यः । पुरोधास्तु पुरोहितः । प्रतीहारो द्वारपालः । दूतः सन्देशहरः ॥",
     "mantrin DIsaciva amAtya saciva puroDas purohita pratIhAra dvArapAla dUta sandeSahara cara praRiDi"),

    ("kshatriyavarga", "2.8.10–12", "mitram", "n", "Friend, companion, ally, enemy, foe",
     "अथ मित्रं सखा सुहृत् । शत्रुः रिपुर्वैरी अरिः द्विषन् ॥",
     "mitra saKi:m saKA:m suhfd:m vayasya:m sahacara:m Satru:m ripu:m ari:m vErin:m dviz:m amitra:m vipakza:m"),

    ("kshatriyavarga", "2.8.34–35", "gajaH", "m", "Elephant",
     "दन्ती दन्तावलो हस्ती द्विरदोऽनेकपो द्विपः । मतङ्गजो गजो नागः कुञ्जरो वारणः करी ॥",
     "gaja dantin dantAvala hastin dvirada anekapa dvipa mataNgaja nAga kuYjara vAraRa karin iBa sinDura mAtaNga matteBa"),

    ("kshatriyavarga", "2.8.43–44", "aSvaH", "m", "Horse, steed, stallion",
     "घोटके वीतिः तुरगस्तुरङ्गोऽश्वस्तुरङ्गमः । वाजी वाहाः सप्तिर्हयः सैंधवः ॥",
     "aSva Gowaka turaga turaNga turaNgama vAjin vAha sapti haya sEnDava hari"),

    ("kshatriyavarga", "2.8.51", "raTaH", "m", "Chariot, carriage, vehicle, banner, flag",
     "स्यन्दनो रथः । पताका वैजयन्ती स्यात्केतनं ध्वजमस्त्रियाम् ॥",
     "raTa syandana SatANga yAna:n vAhana:n patAkA:f vEjayantI:f ketana:n Dvaja ketu"),

    ("kshatriyavarga", "2.8.74–79", "vIraH", "m", "Hero, warrior, army, troops, armor, shield",
     "भटा योधाश्च योद्धारः । सेना वाहिनी चमूः अनीकिनी । कवचं वर्म तनुत्रम् ॥",
     "vIra SUra Bawa yoDa yodDf senA:f vAhinI:f camU:f anIkinI:f pftanA:f dala:n kavaca:n varman:n tanutra:n"),

    ("kshatriyavarga", "2.8.83–91", "Danus", "n", "Bow, arrow, sword, weapon, spear, mace, discus",
     "चापधन्वधनुःशरासनकोदण्डकार्मुकाः । बाणः शिलीमुखः शरः । खड्गः कृपाणोऽसिः ॥",
     "Danus cApa:m Danvan SarAsana kodaRqa kArmuka bARa:m Sara:m izu:m sAyaka:m SilImuKa:m viSiKa:m Kaqga:m asi:m kfpARa:m karavAla:m cakra gadA:f SUla kunta:m Sastra astra AyuDa"),

    ("kshatriyavarga", "2.8.101–107", "yudDam", "n", "War, battle, valor, strength, power, victory",
     "युद्धमायोधनं जन्यं प्रधनं प्रविदारणम् । सङ्ग्रामः समरः रणः । पराक्रमो विक्रमः शौर्यम् । जयः विजयः ॥",
     "yudDa AyoDana samara:m saNgrAma:m raRa:m Ahava:m vikrama:m parAkrama:m SOrya bala Sakti:f ojas vIrya jaya:m vijaya:m"),

    # =========================================================================
    # 2.9 VAIŚYAVARGA (Cattle, Dairy, Food, Wealth, Gold, Silver, Gems)
    # =========================================================================
    ("vaishyavarga", "2.9.48–56", "annam", "n", "Food, meal, grain, rice, milk, ghee, butter, honey, cow, bull",
     "अन्नं भक्तं भोज्यम् । पयः क्षीरं दुग्धम् । आज्यं घृतं हविः । मधु माक्षिकम् । गौर्धेनुः सुरभिः ॥",
     "anna Bakta Bojya AhAra:m Danya taRqula:m kzIra dugDa payas Gfta Ajya havis daDi navanIta maDu mAkzika go:f Denu:f suraBi:f vfza:m vfzaBa:m balIvarda:m"),

    ("vaishyavarga", "2.9.90", "Danam", "n", "Wealth, riches, money, prosperity, treasure",
     "द्रव्यं वित्तं स्वापतेयं रिक्थमृक्थं धनं वसु । हिरण्यं द्रविणं द्युम्नमर्थरैविभवा अपि ॥",
     "Dana dravya vitta vasu draviRa arTa:m viBava:m vEBava sampad:f sampatti:f ESvarya SrI:f lakzmI:f niDi:m koSa:m"),

    ("vaishyavarga", "2.9.92", "ratnam", "n", "Jewel, gem, pearl, diamond, ruby, emerald",
     "रत्नं मणिर्मुक्ता मौक्तिकं वज्रं माणिक्यं मरकतम् ।",
     "ratna maRi:m muktA:f mOktika vajra hIraka:m mARikya padmarAga:m marakata indranIla:m pravAla"),

    ("vaishyavarga", "2.9.94–97", "suvarRam", "n", "Gold, silver, copper, iron, metal",
     "स्वर्णं सुवर्णं कनकं हिरण्यं हेम हाटकम् । चामीकरं जातरूपं महारजतकाञ्चने ॥ रूप्यं रजतम् । ताम्रं लोहम् ॥",
     "suvarRa svarRa kanaka hiraRya heman hAwaka tapanIya SAtakumBa cAmIkara jAtarUpa kAYcana rukma rajata rUpya tAmra loha ayas"),

    # =========================================================================
    # 2.10 ŚŪDRAVARGA (Artisans, Crafts, Servants, Rope, Vessel)
    # =========================================================================
    ("shudravarga", "2.10.5–17", "SilpI", "m", "Artisan, craftsman, artist, sculptor, musician, servant, thief",
     "कारुः शिल्पी । तक्षा वर्धकिः । कुलालः कुम्भकारः । भृत्यो दासः किङ्करः । चौरो दस्युः स्तेनः ॥",
     "Silpin kAru citrakAra takzan kumBakAra mAlAkAra Bftya dAsa kiNkara sevaka cOra stena taskara dasyu vyADa DIvara rajju:f pASa:m pAtra:n"),

    # =========================================================================
    # KĀṆḌA 3 — 3.1 VIŚEṢYANIGHNAVARGA (Poetic Adjectives & Qualities)
    # =========================================================================
    ("visheshyanighna", "3.1.52–53", "sundaram", "a", "Beautiful, charming, lovely, handsome, graceful, sweet",
     "सुन्दरं रुचिरं चारु सुषमं साधु शोभनम् । कान्तं मनोरमं रुच्यं मनोज्ञं मञ्जु मञ्जुलम् ॥",
     "sundara rucira cAru suzama sADu SoBana kAnta manorama rucya manojYa maYju maYjula ramya ramaRIya lalita kamra kamanIya suBaga peSala hfdayaNgama komala maDura"),

    ("visheshyanighna", "3.1.55–56", "pavitram", "a", "Pure, sacred, holy, spotless, clean, bright, luminous",
     "पूतं पवित्रं मेध्यं च । विमलं निर्मलं शुद्धम् ॥",
     "pavitra pUta meDya SudDa pAvana vimala nirmala amala Suci puRya ujjvala BAsvara prasanna svacCa"),

    ("visheshyanighna", "3.1.57–58", "SrezWam", "a", "Best, supreme, foremost, chief, excellent, noble",
     "स्यादनुत्तम उत्तमः । प्रवरः श्रेयान् श्रेष्ठो वरेण्यश्च मुख्यवर्यवरेण्याः ॥",
     "SrezWa praDAna pramuKa praveka anuttama uttama muKya varya vareRya pravarha parArDya agra agrya Sreyas sattama atiSoBana parama para vara pravara udAra udAtta Arya"),

    ("visheshyanighna", "3.1.60–61", "mahat", "a", "Great, large, vast, huge, lofty, high, deep",
     "पृथुर्विपुलः स्थूलः बृहत् विशालं महत् । उन्नतमुच्चं तुङ्गम् । गम्भीरं गहनम् ॥",
     "mahat mahA bfhat viSAla vipula pfTu sTUla tuNga unnata ucca udagra gamBIra gahana agADa"),

    ("visheshyanighna", "3.1.62–64", "sarvam", "a", "All, whole, entire, complete, full, abundant, plentiful",
     "सर्वं विश्वमशेषं च कृत्स्नं समग्रमखिलम् । निखिलं सकलं पूर्णं समस्तम् ॥",
     "sarva viSva aSeza kftsna samagra aKila niKila sakala pUrRa samasta paripUrRa niHSeza pracura bahula BUri praBUta"),

    ("visheshyanighna", "3.1.65", "sUkzmam", "a", "Small, subtle, tiny, thin, slender, little",
     "सूक्ष्मं श्लक्ष्णं दभ्रं कृशं तनु । अल्पं क्षुद्रं लघु ॥",
     "sUkzma SlakzRa kfSa tanu alpa kzudra laGu aRu stoka"),

    ("visheshyanighna", "3.1.70–75", "navam", "a", "New, fresh, young, old, ancient, near, far, hard, soft",
     "नवं नवीनं नूतनं प्रत्यग्रम् । पुराणं प्रत्नं प्राचीनम् । अन्तिकं समीपम् । दूरम् । मृदु कोमलम् ॥",
     "nava navIna nUtana pratyagra aBinava purARa pratna prAcIna cirantana samIpa antika nikawa dUra viprakfzwa mfdu komala kaWina kaWora karkaSa"),

    ("visheshyanighna", "3.1.78", "nityam", "a", "Eternal, permanent, immortal, steady, firm, fleeting, transient",
     "ध्रुवं नित्यं शाश्वतं च सनातनमथाव्ययम् । स्थिरमचलम् । क्षणिकमनित्यम् ॥",
     "nitya Druva SASvata sanAtana avyaya akzara amara ajara sTira acala ananta caYcala kzaRika anitya capala"),

    ("visheshyanighna", "3.1.80–85", "SIGram", "a", "Swift, quick, rapid, fierce, gentle, calm, generous, brave, foolish",
     "शीघ्रं द्रुतं क्षिप्रमाशु तूर्णम् । तीक्ष्णं तीव्रम् । सौम्यं शान्तम् । वदान्य उदारः । मूर्खो मूढः ॥",
     "SIGra druta kzipra ASu tvarita tUrRa tIkzRa tIvra ugra caRqa sOmya SAnta dAnta vadAnya dAtf nirBaya aBIta Danya dIna daridra mUrKa mUqa jaqa"),

    ("visheshyanighna", "3.1.90–95", "samam", "a", "Equal, similar, like, first, foremost, last, empty, void",
     "समं तुल्यं सदृशं सन्निभम् । आद्यं प्रथमम् । अन्त्यं चरमम् । शून्यं रिक्तम् ॥",
     "sama tulya sadfSa sanniBa upama Adya praTama pUrva antya carama paScima SUnya rikta tucCa"),

    # =========================================================================
    # 3.2 SAṄKĪRṆAVARGA & 3.3 NĀNĀRTHAVARGA (Key Poetic Multi-Meaning Words)
    # =========================================================================
    ("sankirnavarga", "3.2.1", "kAraRam", "n", "Cause, origin, beginning, end, result, fruit, essence",
     "हेतुर्ना कारणं बीजम् । आदिर्मूलम् । अन्तोऽवसानम् । सारो बलम् ॥",
     "kAraRa hetu:m bIja Adi:m mUla anta:m avasAna Pala sAra:m tattva svaBAva:m prakfti:f"),

    ("nanarthavarga", "3.3.1", "hariH", "m", "Hari (Viṣṇu, lion, sun, moon, horse, monkey, wind, Indra, green/golden)",
     "हरिर्यमानिलेन्द्रार्कचन्द्रविष्णुसिंहांशुवाजिषु । शुककपिमण्डूकेषु च ॥",
     "hari arka kara aja go:f akzara:n arTa guRa rasa BAva yoga kalA:f Darma mitra:n nAga pakza pada:n Pala:n vara Siva SrI:f sat:a"),

    # =========================================================================
    # 3.4 AVYAYAVARGA (Poetic Indeclinables & Adverbs)
    # =========================================================================
    ("avyayavarga", "3.4.1–5", "sadA", "ind", "Always, ever, constantly, now, immediately, again, everywhere",
     "सदा सततमनिशं नित्यम् । अधुना सम्प्रति । सद्यः सपदि । पुनः भूयः । सर्वत्र विश्वतः ॥",
     "sadA satatam aniSam ajasram nityam aDunA samprati idAnIm sadyas sapadi jJawiti punar BUyas muhus sarvatra viSvatas"),

    ("avyayavarga", "3.4.6–15", "namaH", "ind", "Salutation, blessing, alas, wonder, like, without, with, gently, silently, in vain",
     "नमः स्वस्ति । अहो हन्त । यथा इव । विना ऋते । सह सार्धम् । शनैर्मन्दम् । वृथा मुधा । तूष्णीम् ॥",
     "namas svasti aho hanta bata yaTA iva vinA fte saha sArDam samam SanEs mandam uccEs nIcEs vfTA muDA tUzRIm prAtar sAyam api ca vA tu hi Kalu"),
]


def main():
    varga_info = {}
    varga_counts = {v[0]: 0 for v in VARGAS}
    for vid, kanda, deva, iast in VARGAS:
        varga_info[vid] = {"id": vid, "kanda": kanda, "deva": deva, "iast": iast}

    entries = []
    total_words = 0

    for idx, (vid, ref, head_slp, default_g, en, verse, words_str) in enumerate(RAW_SYNSETS):
        if vid not in varga_info:
            raise ValueError(f"Unknown varga: {vid}")
        validate_slp(head_slp)
        kanda = varga_info[vid]["kanda"]

        words = []
        seen = set()
        for tok in words_str.split():
            if ":" in tok:
                w_slp, g = tok.split(":", 1)
            else:
                w_slp, g = tok, default_g
            validate_slp(w_slp)
            if w_slp in seen:
                continue
            seen.add(w_slp)
            pat = slp_prosody(w_slp)
            if not pat:
                raise ValueError(f"Empty prosody for '{w_slp}'")
            words.append([w_slp, g, pat])
            varga_counts[vid] += 1
            total_words += 1

        entries.append({
            "id": idx,
            "v": vid,
            "k": kanda,
            "r": ref,
            "hd": slp_to_deva(head_slp),
            "hi": slp_to_iast(head_slp),
            "en": en,
            "te": "",
            "vs": verse,
            "w": words
        })

    vargas_out = [
        {
            "id": vid,
            "kanda": kanda,
            "deva": deva,
            "iast": iast,
            "count": varga_counts[vid]
        }
        for vid, kanda, deva, iast in VARGAS
    ]

    output = {
        "meta": {
            "source": "Amarakośa (Nāmaliṅgānuśāsanam, Amarasiṁha)",
            "license": "MIT / Public Domain (Amarakośa)",
            "synsets": len(entries),
            "words": total_words
        },
        "vargas": vargas_out,
        "entries": entries
    }

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, separators=(",", ":"))

    kb = os.path.getsize(OUT_PATH) / 1024
    print(f"Generated {OUT_PATH} ({kb:.1f} KB)")
    print(f"Vargas: {len(vargas_out)} | Synsets: {len(entries)} | Words: {total_words}")


if __name__ == "__main__":
    main()
