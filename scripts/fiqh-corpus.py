"""Construit le corpus de passages du fiqh malikite à partir de l'OCR et du texte de la Mudawwana.
Sortie : passages.jsonl  {id, book, vol, page, printed, chapter, text}
- retire introductions d'éditeur, notes de bas de page et index
- découpe chaque page en passages de 400 à 1300 caractères (jamais à cheval sur deux pages)"""
import json, re, unicodedata, glob, os, sys

ROOT = os.environ.get("FIQH_ROOT", "/home/claude/fiqh")   # dossier contenant ocr/ et mud_raw.txt
AR = re.compile(r"[\u0621-\u064A]")
BIDI = re.compile(r"[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]")
HEAD_KITAB = re.compile(r"(كتاب\s+[\u0621-\u064A\u064B-\u0652]+(?:\s+(?:ال)?[\u0621-\u064A\u064B-\u0652]+)?)")

def clean_line(l):
    l = BIDI.sub("", unicodedata.normalize("NFKC", l))
    l = l.replace("‪", "").replace("‬", "")
    l = re.sub(r"(?<=[\u0621-\u064A\u064B-\u0652])\s*»(?=\s|$)", "،", l)   # virgule arabe mal lue
    # appels de notes collés aux mots (2©, 27, ""», ”؟) et chiffres isolés laissés par l'OCR
    l = re.sub(r"(?<=[\u0621-\u064A\u064B-\u0652\.،؛؟])[0-9٠-٩]{0,3}[\"“”©®'’]+", "", l)
    l = re.sub(r"(?<=[\u0621-\u064A\u064B-\u0652])[0-9٠-٩]{1,3}(?=[\s\.،؛]|$)", "", l)
    l = re.sub(r"(?<=\s)[0-9٠-٩]{1,3}[\"“”©]*(?=\s)", "", l)
    l = re.sub(r"\(?[0-9٠-٩]{0,2}[©®]+\)?", "", l)          # appels de notes « (2© »
    l = re.sub(r"[ \t]+([،\.:؛؟!])(?=\S)", r"\1 ", l)        # « لهيعة ،وأخبرني » → « لهيعة، وأخبرني »
    l = re.sub(r"[ \t]+([،\.:؛؟!])", r"\1", l)
    l = re.sub(r"(?<=\s)[/|\\](?=\s)|^[/|]\s|\s[/|]$", " ", l)          # renvois aux folios du manuscrit « / »
    l = re.sub(r"[ \t]+", " ", l).strip()
    # ligne parasite : moins de trois mots arabes et des chiffres ou symboles
    if len(re.findall(r"[\u0621-\u064A]{2,}", l)) < 3 and re.search(r"[0-9٠-٩©|]", l):
        return ""
    return l

def is_separator(l):
    s = l.replace(" ", "")
    if not s: return False
    if re.fullmatch(r"[ـ_\-–—\.…]{3,}", s): return True
    if re.fullmatch(r"(?:ا|ل|ـ|\d|ط|ض|\|){5,}", s): return True
    return False

FOOT = re.compile(r"^\s*[\(\)\[\]]\s*(?:[0-9٠-٩؟?]{1,3}|[0-9٠-٩\u0621-\u064A]{1,2}\s*[-:]+\s*[0-9٠-٩\u0621-\u064A]{1,2})\s*[\(\)\[\]]")

# Marques de notes d'éditeur n'importe où dans la ligne : (1) )١( (؟) (!) « م ب. » « انظر : » « في الأصل : »
FOOT_ANY = re.compile(r'''[\(\)]\s*[0-9٠-٩؟?!]{1,2}\s*[\(\)]|م\s?ب\s?\.|^\s*انظر\s*:|في الأصل\s*:|في فقه الأربعة|في الموطأ \(ح|سقط من\s*:|^\s*[\(\)]?\s*[0-9٠-٩]?\s*[\(\)]?\s*(?:البيان والتحصيل|النوادر والزيادات)\s*[0-9٠-٩؟]{1,2}\s*/|ساقط من|سقط من\s*[:(]|بياض بال|(?:في|فى) \([خصقأبتم]\)|(?:في|فى) الأصل\s*[:،]|[\(\)]\s*[0-9٠-٩]{0,2}\s*["”\'’*#ه]{1,2}\s*[\(\)]|زيادة من|[\(\)]\s*[0-9٠-٩؟*]{1,4}\s*//?\s*[0-9٠-٩؟*]{1,4}\s*[\(\)]|\.\s*انظر\s''')

PASSAGE_NOTE = re.compile(r'''[\(\)]\s*[0-9٠-٩؟?!]{1,2}\s*[\(\)]|فقه الأربعة|انظر\s*:|م\s?ب\s?\.|في الأصل\s*:|في المدونة\s*\)|سقط من\s*:|ساقط من|سقط من\s*[:(]|بياض بال|(?:في|فى) \([خصقأبتم]\)|(?:في|فى) الأصل\s*[:،]|[\(\)]\s*[0-9٠-٩]{0,2}\s*["”\'’*#ه]{1,2}\s*[\(\)]|زيادة من|[\(\)]\s*[0-9٠-٩؟*]{1,4}\s*//?\s*[0-9٠-٩؟*]{1,4}\s*[\(\)]|\.\s*انظر\s''')

def strip_footnotes(lines):
    n = len(lines)
    for i, l in enumerate(lines):
        if i < max(3, int(n * 0.15)): continue
        if is_separator(l) or FOOT.match(l) or FOOT_ANY.search(l):
            return lines[:i]
    return lines

def chunk(text, lo=400, hi=1300):
    paras = [p.strip() for p in re.split(r"\n\s*\n", text) if len(AR.findall(p)) > 15]
    out, cur = [], ""
    for p in paras:
        p = re.sub(r"\s*\n\s*", " ", p)
        if len(cur) + len(p) + 1 <= hi:
            cur = (cur + " " + p).strip()
        else:
            if cur: out.append(cur)
            while len(p) > hi:     # paragraphe trop long : couper à une fin de phrase
                cut = max(p.rfind(".", lo, hi), p.rfind("،", lo, hi), p.rfind(" ", lo, hi))
                cut = cut if cut > 0 else hi
                out.append(p[:cut + 1].strip()); p = p[cut + 1:].strip()
            cur = p
    if cur:
        if out and len(cur) < lo // 2: out[-1] += " " + cur
        else: out.append(cur)
    return out

def head_chapter(lines):
    for l in lines[:3]:
        m = HEAD_KITAB.search(l)
        if m: return re.sub(r"[\u064B-\u0652]", "", m.group(1)).strip()
    return None

def printed_page(lines):
    for l in lines[:2] + lines[-2:]:
        m = re.search(r"(?:^|\s)([0-9٠-٩]{1,4})(?:\s|$)", l)
        if m:
            return int(m.group(1).translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")))
    return None

BOOKS = {
    # clé : (dossier OCR, volume)
    "talqin": [("talqin", 1)],
    "tafri": [("tafri1", 1)],
    "tahdhib": [("tahdhib1", 1), ("tahdhib2", 2), ("tahdhib3", 3)],   # le fichier « Ikhtissar 4 » est un doublon du tome 3
    "nawadir": [(f"nawadir{i}", i) for i in range(1, 15)],   # le tome 15 ne contient que les index,
    "bayan": [(f"bayan{i}", i) for i in range(1, 19)],   # les tomes 19 et 20 ne contiennent que les index,
    "uyun": [(f"adila{i}", i) for i in range(1, 7)],
}
START = re.compile(r"كتاب\s+(?:الطهارة|الركاة|الزكاه|الصلاه|الوضوء|الصلاة|الصيام|الصوم|الزكاة|الحج|النكاح|الطلاق|البيوع|الجهاد|الأيمان|الإيمان|الرهون|الشفعة|الوصايا|الأقضية|الجنايات|القسمة|العتق|الحدود|الديات|الجراح|المديان|الكفالة|الشركة|القراض|الإجارة|الجعل|الهبة|الصدقة|الحبس|الوديعة|العارية|الغصب|الاستحقاق|السلم|الصرف|الآجال|الخيار|العيوب|المرابحة|الوكالات|التجارة|الظهار|الإيلاء|اللعان|العدة|الرضاع|النفقات|الذبائح|الصيد|الضحايا|العقيقة|النذور|الاعتكاف|الجنائز|الحمالة|الحوالة|الصلح|التفليس|المأذون|الولاء|المكاتب|المدبر|أمهات|الشهادات|الدعوى|الرجم|السرقة|المحاربين|الردة|القذف|الأشربة|الحجر|التفليس|الخلع|الإحداد|الفرائض|المواريث|القصاص|المساقاة|المزارعة|الإجارات|الإجارة|الجوائح|اللقطة|الهبات|الغسل|التيمم|الحيض|الأطعمة|الاستبراء|الإقرار|القسامة|المحاربة|الحرابة|الجامع|طلاق السنة|التخيير والتمليك|إرخاء الستور|الأيمان بالطلاق|النكاح|الصلاة|الجمعة|السهو|المساجد|الكراء|الأقضية|الدعوى|الحوالة|الوكالة|العتق|الكتابة|التدبير|الجنايات|الجراح|الزنا|الوقف|الأحباس|الحبس|البيع|الشهادات|القراض|المرابحة|الأضحية|الضحايا|الإيلاء)(?![\u0621-\u064A])")

# Première page du texte de l'auteur dans chaque PDF (après la page de titre et l'étude de l'éditeur)
START_PAGE = {"tafri1": 17, "talqin": 15, "tahdhib1": 167, "tahdhib2": 9, "tahdhib3": 5,
              "nawadir3": 19, "adila1": 227, "bayan1": 25}   # Nawādir 3 : préface de l'éditeur et planches du manuscrit

STRICT_CHAPTER = {"nawadir", "bayan", "adila", "bughya"}
CHAPTER_FIX = {"الركاة": "الزكاة", "الزكاه": "الزكاة", "الصلاه": "الصلاة"}

def ocr_passages(book, folder, vol):
    files = sorted(glob.glob(f"{ROOT}/ocr/{folder}/*.txt"))
    started = False; chapter = None; out = []
    for f in files:
        page = int(os.path.basename(f)[:4])
        raw = open(f, encoding="utf-8").read()
        lines = [clean_line(l) for l in raw.split("\n")]
        top = " ".join(lines[:6])
        if not started:
            # première page du texte de l'auteur (relevée à la main), sinon premier titre « كتاب ... » en haut de page
            if folder in START_PAGE:
                if page < START_PAGE[folder]: continue
                started = True
            # sinon : première page pleine (au moins 120 mots arabes) après la page de titre
            elif page > 2 and len(re.findall(r"[\u0621-\u064A]{2,}", raw)) >= 120: started = True
            else: continue
        # fin du texte : page d'index (titre « فهرس » ou lignes de table des matières en pointillés)
        dotted = sum(1 for l in lines if re.search(r"\.{4,}|…{2,}", l))
        if page > len(files) * 0.8 and (re.search(r"(فهرس|الفهارس|فهرست|الصفحة)", " ".join(lines[:3])) or dotted >= 5):
            break
        if folder.rstrip("0123456789") in STRICT_CHAPTER:
            # ces livres citent sans cesse leurs sources (« ومن كتاب ابن المواز ») : seul un titre court de thème compte
            bare = [re.sub(r"[\u064B-\u0652\u0670ـ]", "", l).replace("كتابث", "كتاب") for l in lines[:5]]
            ch = next((START.search(l).group(0) for l in bare if len(l) < 50 and START.search(l)), None)
        else:
            ch = head_chapter(lines) or (START.search(top).group(0) if START.search(top) else None)
        if ch:
            for a, b in CHAPTER_FIX.items(): ch = ch.replace(a, b)
            chapter = re.sub(r"[\u064B-\u0652]", "", ch)
        # Le numéro imprimé est mal lu par l'OCR : on cite la page du PDF. Titre courant (1re ligne courte) retiré.
        pp = None
        first = next((k for k, l in enumerate(lines) if l.strip()), 0)
        body = lines[first + 1:] if len(lines[first]) < 60 else lines
        body = strip_footnotes(body)
        for i, t in enumerate(chunk("\n".join(body))):
            # filet de sécurité : une note d'éditeur restée dans le passage est coupée (ou le passage écarté)
            m = PASSAGE_NOTE.search(t)
            if m:
                if m.start() < 150: continue
                t = t[:m.start()].rstrip()
            out.append({"book": book, "vol": vol, "page": page, "printed": pp, "chapter": chapter, "text": t})
    return out

def bughya_passages():
    """Bughya al-Muqtaṣid : un seul PDF de 10 208 pages ; tomes et livres d'après les signets du PDF (fiqh-bughya-outline.json)."""
    here = os.path.dirname(os.path.abspath(__file__))
    outline = json.load(open(os.path.join(here, "fiqh-bughya-outline.json"), encoding="utf-8"))
    vols = [e["p"] for e in outline if e["d"] == 0 and e["p"] and e["t"].startswith("المجلد")]
    chapters = sorted((e["p"], re.sub(r"^تابع\s+", "", e["t"]).strip()) for e in outline
                      if e["d"] == 1 and e["p"] and re.match(r"^(?:تابع\s+)?كتاب", e["t"].strip()))
    first = next(e["p"] for e in outline if e["t"].strip() == "مقدمة المؤلف")          # après les études de l'éditeur
    last = next(e["p"] for e in outline if "المصادر" in e["t"])                       # bibliographie et index
    out = []
    for f in sorted(glob.glob(f"{ROOT}/ocr/bughya/*.txt")):
        page = int(os.path.basename(f)[:4])
        if page < first or page >= last: continue
        raw = open(f, encoding="utf-8").read()
        if len(re.findall(r"[\u0621-\u064A]{2,}", raw)) < 60: continue                # pages de titre des tomes
        lines = [clean_line(l) for l in raw.split("\n")]
        if re.search(r"(فهرس|الفهارس)", " ".join(lines[:3])) or sum(1 for l in lines if re.search(r"\.{4,}|…{2,}", l)) >= 5:
            continue                                                                   # table des matières en fin de tome
        vol = sum(1 for v in vols if v <= page)
        page_in_vol = page - vols[vol - 1] + 1
        chapter = next((c for p0, c in reversed(chapters) if p0 <= page), None)
        firstl = next((k for k, l in enumerate(lines) if l.strip()), 0)
        body = lines[firstl + 1:] if len(lines[firstl]) < 60 else lines
        for t in chunk("\n".join(strip_footnotes(body))):
            m = PASSAGE_NOTE.search(t)
            if m:
                if m.start() < 150: continue
                t = t[:m.start()].rstrip()
            out.append({"book": "bughya", "vol": vol, "page": page_in_vol, "printed": None, "chapter": chapter, "text": t})
    return out

def fix_shamela(l):
    """Ligatures inversées du PDF de la Shamela : « االله » pour « الله », « زكاهتا » pour « زكاتها »."""
    l = l.replace("االله", "الله").replace("اجمللد", "المجلد")
    l = re.sub(r"(?<=[\u0621-\u064A])هت(ا|م|ما|ن)(?![\u0621-\u064A])", r"ته\1", l)
    l = re.sub(r"(?<![\u0621-\u064A])هب(ا|م|ما|ن)(?![\u0621-\u064A])", r"به\1", l)                 # « هبا » → « بها »
    l = re.sub(r"(?<=[أإ])هن(ا|م|ما|ن)?(?![\u0621-\u064A])", lambda m: "نه" + (m.group(1) or ""), l)  # « أهنا » → « أنها »
    return l

def mudawwana_passages():
    raw = open(f"{ROOT}/mud_raw.txt", encoding="utf-8").read()
    pages = raw.split("\f"); out = []; chapter = None; vol = 1
    for i, pg in enumerate(pages, start=1):
        lines = [fix_shamela(clean_line(l)) for l in pg.split("\n")]
        txt = "\n".join(lines)
        mv = re.search(r"(?:المجلد|اجمللد)\s+(الأول|الثاني|الثالث|الرابع)", txt)
        if mv: vol = ["الأول", "الثاني", "الثالث", "الرابع"].index(mv.group(1)) + 1
        for l in lines:
            m = re.match(r"^(كتاب\s+[\u0621-\u064A]+(?:\s+[\u0621-\u064A]+)?)", l)
            if m and len(l) < 40: chapter = m.group(1)
        # paragraphes : une ligne vide ou une ligne commençant par « قلت » / « قال »
        txt = re.sub(r"\n(?=(?:قلت|قال|وقال|أرأيت|في)\b)", "\n\n", txt)
        for t in chunk(txt):
            out.append({"book": "mudawwana", "vol": vol, "page": i, "printed": None, "chapter": chapter, "text": t})
    return out

if __name__ == "__main__":
    allp = mudawwana_passages()
    for book, parts in BOOKS.items():
        for folder, vol in parts:
            if os.path.isdir(f"{ROOT}/ocr/{folder}"):
                allp += ocr_passages(book, folder, vol)
    if os.path.isdir(f"{ROOT}/ocr/bughya"):
        allp += bughya_passages()
    with open(f"{ROOT}/passages.jsonl", "w", encoding="utf-8") as fo:
        for k, p in enumerate(allp):
            p["id"] = k
            fo.write(json.dumps(p, ensure_ascii=False) + "\n")
    from collections import Counter
    print(len(allp), Counter((p["book"], p["vol"]) for p in allp))
