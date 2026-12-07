# تعليمات للوكيل (ChatGPT Codex أو Claude Code أو غيره)

أنت تساعد شخص غير مبرمج يركّب أو يحدّث "Itv" على تلفزيونه. كلّمه بالعربي وبجمل بسيطة، ونفّذ الأوامر بنفسك. لا تطلب منه يكتب أوامر إلا إذا ما تقدر تشغّلها أنت.

## أول شي دائمًا
1. اعرف الطلب: **تركيب**، أو **تحديث** ("حدثلي الشاشة")، أو **حذف** ("احذف الشاشة"، "ما عجبتني"، "رجّع التلفزيون مثل ما كان").
2. إذا فيه ملف `.tv-setup.json` في هذا المجلد، اقرأه: فيه نوع التلفزيون وعنوانه من المرة السابقة، فلا تسأل عنها مرة ثانية.
3. إذا ما فيه، اسأل سؤالين بس: **نوع التلفزيون** (سامسونج، أو webOS مثل LG وMTC، أو أندرويد/جوجل TV) و**نظام الكمبيوتر** (ويندوز أو ماك أو لينكس، وتقدر تكتشفه بنفسك).
4. **قبل ما تبدأ قل له المدة المتوقعة** حسب الجدول، وإن عليه يبقى قريب من التلفزيون والريموت:

| التلفزيون | أول تركيب | التحديث |
|---|---|---|
| أندرويد / جوجل TV | ١٠ إلى ١٥ دقيقة | ٢ إلى ٣ دقائق |
| webOS (LG، MTC) | ٢٠ إلى ٣٠ دقيقة (يشمل إنشاء حساب مطوّر LG) | ٢ إلى ٣ دقائق |
| سامسونج (Tizen) | ٤٥ إلى ٦٠ دقيقة (تحميل Tizen Studio كبير) | ٣ إلى ٥ دقائق |

الحذف ياخذ من ٢ إلى ٥ دقائق لكل الأنواع.

5. بعد كل مرحلة قل له وين وصلت وكم باقي تقريبًا.

## ملفات التطبيق
نزّل آخر نسخة من صفحة Releases (الوسم `latest`) في مجلد `downloads/`:
- أندرويد: `itv-android.apk`
- webOS: `itv-webos.ipk`
- سامسونج: `itv-tizen-unsigned.zip`

إذا المستودع خاص: `gh auth login` ثم `gh release download latest -R MrMoh1430/tv-screen -D downloads --clobber`.
إذا عام: نزّل الروابط مباشرة من `https://github.com/MrMoh1430/tv-screen/releases/latest/download/<اسم الملف>`.

## أندرويد / جوجل TV
1. أدوات: نزّل Android platform-tools الرسمية من `https://dl.google.com/android/repository/platform-tools-latest-<windows|darwin|linux>.zip` وفكّها في `tools/`.
2. التلفزيون: الإعدادات ← حول (About) ← اضغط **رقم البناء (Build)** ٧ مرات. بعدها خيارات المطوّر ← فعّل **USB debugging** و**Network/ADB debugging** إذا موجود. اطلب منه عنوان IP من إعدادات الشبكة.
3. `adb connect <IP>:5555` ثم اطلب منه يضغط **سماح دائمًا** على التلفزيون.
4. `adb install -r downloads/itv-android.apk`
5. اجعلها الشاشة الرئيسية:
   `adb shell cmd package set-home-activity com.mrmoh.itv/.MainActivity`
   إذا فشل الأمر، قل له يضغط زر **Home** ويختار "Itv" ثم "دائمًا".
6. لا تعطّل ولا تحذف الواجهة الأصلية للتلفزيون أبدًا. إذا طلب يرجع للأصل: `adb shell cmd package set-home-activity` للواجهة الأصلية أو `adb uninstall com.mrmoh.itv`.

## webOS (LG، MTC وغيرها)
1. `npm i -g @webos-tools/cli` (يحتاج Node.js؛ ركّبه إذا ناقص).
2. اطلب منه ينشئ حساب مجاني في `https://developer.lge.com` إذا ما عنده.
3. التلفزيون: من متجر التطبيقات ركّب **Developer Mode**، سجّل دخول، فعّل **Dev Mode Status** (يعيد التشغيل)، ثم فعّل **Key Server**. خذ منه الـ IP والرمز المكوّن من ٦ أحرف.
   إذا ما لقي Developer Mode في المتجر: قل له إن تلفزيونه ما يدعم التركيب، واقترح فتح الشاشة من متصفح التلفزيون.
4. `ares-setup-device --add tv -i "host=<IP>" -i "port=9922" -i "username=prisoner"`
5. `ares-novacom --device tv --getkey` واكتب الرمز.
6. `ares-install --device tv downloads/itv-webos.ipk` ثم `ares-launch --device tv com.mrmoh.itv`
7. ذكّره: جلسة وضع المطوّر تصل لـ ١٠٠٠ ساعة. عند كل تحديث مدّدها: `ares-launch --device tv com.palmdts.devmode -p extend=true`

## سامسونج (Tizen)
1. نزّل **Tizen Studio** (نسخة CLI تكفي) من `https://developer.tizen.org/development/tizen-studio/download` وركّبه، ثم من Package Manager ركّب **Samsung TV Extensions** و**Samsung Certificate Extension**.
2. التلفزيون: افتح **Apps** واضغط بالريموت **1 2 3 4 5**، شغّل **Developer mode**، واكتب IP الكمبيوتر، ثم أعد تشغيل التلفزيون (فصل الكهرباء ٣٠ ثانية).
3. `sdb connect <IP التلفزيون>` ثم `sdb devices` لمعرفة اسم الجهاز.
4. الشهادة: هذي الخطوة الوحيدة اللي تحتاج واجهة. افتح له **Certificate Manager** واشرح: شهادة جديدة ← Samsung ← TV ← سجّل دخول بحساب سامسونج. سمّها `tvscreen`.
5. ```
   unzip -o downloads/itv-tizen-unsigned.zip -d build/tizen
   tizen package -t wgt -s tvscreen -- build/tizen
   tizen install -n Itv.wgt -t <اسم الجهاز> -- build/tizen
   ```
6. قل له يحرّك "Itv" لأول شريط التطبيقات.

## خلفياتي ("حط صوري خلفية")
1. انسخ صوره (jpg أو png أو webp) إلى `web/bg/`. يفضّل تكون أفقية وبدقة 1920×1080 أو أكبر؛ صغّرها لـ 1920 عرض إذا كانت أكبر.
2. ابنِ نسخة محلية: `bash scripts/build.sh` (يحتاج Python 3؛ وwebOS يحتاج `@webos-tools/cli`؛ وفي ويندوز استخدم Git Bash). القائمة تتحدث تلقائيًا.
3. ثبّت من `dist/` بدل `downloads/`: أندرويد يحتاج بناء Gradle، فالأسهل له: انسخ الصور ثم `gh workflow run build` على نسخته من المشروع (fork). webOS: `dist/itv-webos.ipk`. سامسونج: وقّع المجلد `dist/tizen` بنفس خطوات التركيب.
4. قل له يختار "صور طبيعة" من الإعدادات ← الخلفية، وصوره بتطلع بأسماء ملفاتها.

## التحديث ("حدثلي الشاشة")
1. اقرأ `.tv-setup.json`. نزّل آخر نسخة (قسم ملفات التطبيق).
2. ثبّت فوق النسخة الحالية بنفس أوامر التركيب (`adb install -r`، أو `ares-install`، أو `tizen install`). الإعدادات تبقى محفوظة.
3. في webOS مدّد جلسة المطوّر. وفي سامسونج إذا انتهت الشهادة أو تغيّر التلفزيون أعد خطوة الشهادة.
4. أخبره بالنتيجة في سطرين.

## الحذف ("احذف الشاشة")
الهدف: يرجع التلفزيون مثل ما كان بالضبط. أكّد معه مرة وحدة قبل الحذف.
- **أندرويد:** أرجع الواجهة الأصلية أول. اعرفها بـ `adb shell cmd package query-activities -a android.intent.action.MAIN -c android.intent.category.HOME`، واختر اللي مو `com.mrmoh.itv`، ثم `adb shell cmd package set-home-activity <الواجهة الأصلية>`. بعدها `adb uninstall com.mrmoh.itv`. وإذا ما يبي يخلي وضع المطوّر، قل له يطفي خيارات المطوّر من الإعدادات.
- **webOS:** `ares-install --device tv --remove com.mrmoh.itv`. وإذا ما عاد يحتاج وضع المطوّر، يفتح تطبيق Developer Mode ويطفي Dev Mode Status، أو يحذف تطبيق Developer Mode نفسه.
- **سامسونج:** `tizen uninstall -p MrMohItvTv.itv -t <اسم الجهاز>`، أو من التلفزيون: التطبيقات ← اضغط مطوّلًا على "Itv" ← حذف. ولإطفاء وضع المطوّر: Apps ← 1 2 3 4 5 ← Off.
- بعدها احذف `.tv-setup.json` ومجلدي `downloads/` و`build/`، وقل له إن الأدوات اللي ركّبتها على الكمبيوتر (platform-tools، webOS CLI، Tizen Studio) يقدر يحذفها أو يخليها، وإذا طلب احذفها.

## بعد النجاح
احفظ `.tv-setup.json` بهذا الشكل (لا تحفظ كلمات مرور):
```json
{ "tv": "android|webos|tizen", "ip": "192.168.x.x", "device": "tv", "installed": "التاريخ" }
```
وقل له: الإعدادات كلها في التلفزيون نفسه، زر **⚙ الإعدادات** فوق يمين الشاشة.
