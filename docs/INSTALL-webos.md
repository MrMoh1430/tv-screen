# تركيب الشاشة على تلفزيون webOS (MTC 75)

تحتاج: كمبيوتر على نفس شبكة التلفزيون، وNode.js، وحساب مطوّر LG مجاني من developer.lge.com.

## ١. جهّز التلفزيون
1. افتح متجر التطبيقات في التلفزيون وابحث عن **Developer Mode** وركّبه. إذا ما لقيته، استخدم الحل البديل في آخر الصفحة.
2. افتح Developer Mode وسجّل دخول بحساب مطوّر LG.
3. فعّل **Dev Mode Status** (التلفزيون يعيد التشغيل)، ثم افتح التطبيق مرة ثانية وفعّل **Key Server**.
4. سجّل عنوان IP اللي يظهر في التطبيق، والرمز المكوّن من ٦ أحرف تحت.

## ٢. من الكمبيوتر
```bash
npm i -g @webos-tools/cli
ares-setup-device --add tv -i "host=IP_التلفزيون" -i "port=9922" -i "username=prisoner"
ares-novacom --device tv --getkey        # اكتب الرمز اللي ظهر على التلفزيون
ares-install --device tv com.mrmoh.tvscreen_0.1.0_all.ipk
ares-launch --device tv com.mrmoh.tvscreen
```
ملف `.ipk` تلقاه في صفحة Releases في المستودع (آخر نسخة)، أو تبنيه بنفسك بـ `./scripts/build.sh`.

## ٣. خلّه يبقى شغال
- جلسة وضع المطوّر تصل لـ ١٠٠٠ ساعة (قرابة ٤١ يوم). قبل ما تخلص اضغط **EXTEND** في تطبيق Developer Mode، أو من الكمبيوتر:
  `ares-launch com.palmdts.devmode -p extend=true -d tv`
- إذا خلصت الجلسة ينحذف التطبيق، وتعيد خطوة ٢.

## الحل البديل
افتح متصفح التلفزيون على رابط الشاشة واحفظه في المفضلة.
