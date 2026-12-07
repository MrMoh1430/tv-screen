# يجمع خلفيات طبيعة عالية الجودة ومرخّصة للاستخدام الحر من Wikimedia Commons
# يُشغَّل من GitHub Actions (ملف backgrounds.yml) ويحفظ الصور في web/bg مع ملف الحقوق
import io, json, os, re, sys, urllib.parse, urllib.request
from PIL import Image

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
UA = {"User-Agent": "tv-screen-background-fetcher/1.0 (open-source TV dashboard)"}
AR = {"Padar Island": "جزيرة بادار", "Raja Ampat": "راجا أمبات", "Maldives": "المالديف", "AlUla": "العُلا", "Lofoten": "لوفوتين",
      "Moraine Lake": "بحيرة مورين", "Lake Bled": "بحيرة بليد", "Ha Long Bay": "خليج ها لونغ", "Milford Sound": "ميلفورد ساوند",
      "Wadi Rum": "وادي رم", "Seychelles": "سيشل", "Hallstatt": "هالشتات", "Lake Louise": "بحيرة لويز", "Plitvice": "بليتفيتش",
      "Bora Bora": "بورا بورا", "Rub al Khali": "الربع الخالي", "Matterhorn": "ماترهورن", "Dolomites Seceda": "الدولوميت",
      "Komodo National Park": "كومودو", "Zhangjiajie": "جانغجياجيه"}
QUERIES = ["Padar Island", "Raja Ampat", "Maldives", "AlUla", "Lofoten", "Moraine Lake", "Lake Bled", "Ha Long Bay",
           "Milford Sound", "Wadi Rum", "Seychelles", "Hallstatt", "Lake Louise", "Plitvice", "Bora Bora", "Rub al Khali",
           "Matterhorn", "Dolomites Seceda", "Komodo National Park", "Zhangjiajie"]
OK_LIC = re.compile(r"^(CC0|Public domain|CC BY(-SA)? [0-9.]+)", re.I)

def api(params):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return json.load(r)

def strip(html): return re.sub(r"<[^>]+>", "", html or "").strip()

credits, n = [], 0
for q in QUERIES:
    for cat in ("Featured_pictures_on_Wikimedia_Commons", "Quality_images"):
        j = api({"action": "query", "format": "json", "generator": "search", "gsrnamespace": 6, "gsrlimit": 12,
                 "gsrsearch": f'{q} incategory:{cat} filetype:bitmap', "prop": "imageinfo",
                 "iiprop": "url|size|extmetadata", "iiurlwidth": 1920})
        pages = sorted((j.get("query") or {}).get("pages", {}).values(), key=lambda p: p.get("index", 99))
        pick = None
        for p in pages:
            ii = p["imageinfo"][0]; w, h = ii["width"], ii["height"]
            lic = ii["extmetadata"].get("LicenseShortName", {}).get("value", "")
            if w >= 2400 and 1.45 <= w / h <= 2.1 and OK_LIC.match(lic):
                pick = (p, ii, lic); break
        if pick: break
    if not pick:
        print("skip", q); continue
    p, ii, lic = pick
    with urllib.request.urlopen(urllib.request.Request(ii["thumburl"], headers=UA), timeout=60) as r:
        im = Image.open(io.BytesIO(r.read())).convert("RGB")
    im = im.resize((1920, round(1920 * im.height / im.width)), Image.LANCZOS)
    n += 1; name = f"bg{n:02d}.jpg"
    im.save(f"{OUT}/{name}", quality=80, optimize=True, progressive=True)
    credits.append({"file": name, "place": q, "title": p["title"], "author": strip(ii["extmetadata"].get("Artist", {}).get("value")),
                    "license": lic, "source": ii["descriptionurl"]})
    print("ok", q, p["title"], lic)
json.dump(credits, open(f"{OUT}/credits.json", "w"), ensure_ascii=False, indent=1)

with open(f"{OUT}/list.js", "w") as f:
    f.write("// تُولَّد تلقائيًا: قائمة الخلفيات\nwindow.BG_LIST = " + json.dumps(
        [{"file": c["file"], "name": AR.get(c["place"], c["place"])} for c in credits], ensure_ascii=False) + ";\n")
