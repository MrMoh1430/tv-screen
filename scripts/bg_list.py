# يولّد web/bg/list.js من كل الصور الموجودة في المجلد (jpg وpng وwebp)
# الصور اللي لها حقوق في credits.json تاخذ اسمها منه، والباقي ياخذ اسم الملف
import json, os, sys
d = sys.argv[1]
cr = {}
try:
    cr = {c["file"]: c for c in json.load(open(os.path.join(d, "credits.json")))}
except Exception:
    pass
out = []
for f in sorted(os.listdir(d)):
    if not f.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
        continue
    c = cr.get(f, {})
    out.append({"file": f, "name": c.get("name") or os.path.splitext(f)[0].replace("-", " ").replace("_", " "),
                "by": (c.get("author") or "")[:40], "lic": c.get("license") or ""})
with open(os.path.join(d, "list.js"), "w", encoding="utf-8") as fh:
    fh.write("// يتولد تلقائيًا من الصور الموجودة في هذا المجلد (scripts/bg_list.py)\nwindow.BG_LIST = " + json.dumps(out, ensure_ascii=False) + ";\n")
print(len(out), "backgrounds")
