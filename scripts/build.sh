#!/usr/bin/env bash
# يبني نسخة webOS (.ipk) ونسخة Tizen غير موقّعة (مجلد جاهز للتوقيع) من مجلد web/
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/dist"; rm -rf "$OUT"; mkdir -p "$OUT/webos" "$OUT/tizen"

# أي صورة في web/bg تدخل قائمة الخلفيات تلقائيًا
python3 "$ROOT/scripts/bg_list.py" "$ROOT/web/bg"

# webOS
cp -r "$ROOT/web/." "$OUT/webos/"
cp "$ROOT/tv/webos/appinfo.json" "$ROOT/tv/icons/icon-80.png" "$ROOT/tv/icons/icon-130.png" "$OUT/webos/"
if command -v ares-package >/dev/null; then
  ares-package "$OUT/webos" -o "$OUT" --no-minify
  mv "$OUT"/com.mrmoh.itv_*_all.ipk "$OUT/itv-webos.ipk"
fi

# Tizen: نضيف مكتبة سامسونج قبل باقي السكربتات
cp -r "$ROOT/web/." "$OUT/tizen/"
cp "$ROOT/tv/tizen/config.xml" "$ROOT/tv/icons/icon-512.png" "$OUT/tizen/"
sed -i 's#<script src="config.js"></script>#<script src="$WEBAPIS/webapis/webapis.js"></script>\n<script src="config.js"></script>#' "$OUT/tizen/index.html"
(cd "$OUT/tizen" && zip -qr "$OUT/itv-tizen-unsigned.zip" .)
cp "$OUT/itv-tizen-unsigned.zip" "$OUT/itv-tizen.wgt" # ملف wgt غير موقّع، Apps2Samsung يوقّعه ويثبّته
ls -la "$OUT"
