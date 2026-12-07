# تركيب الشاشة على سامسونج QLED 65 (Tizen)

تحتاج: كمبيوتر على نفس شبكة التلفزيون، وحساب سامسونج مجاني.

## ١. جهّز الكمبيوتر
1. نزّل **Tizen Studio** من developer.tizen.org وركّبه.
2. من **Package Manager** ركّب: **Samsung TV Extensions** و**Samsung Certificate Extension**.

## ٢. جهّز التلفزيون
1. افتح **Apps** في التلفزيون، واضغط بالريموت **1 2 3 4 5**.
2. شغّل **Developer mode**، واكتب IP الكمبيوتر، ثم أعد تشغيل التلفزيون (افصله من الكهرباء ٣٠ ثانية).

## ٣. اربط ووقّع
1. في Tizen Studio افتح **Device Manager** ← Remote Device Manager ← أضف IP التلفزيون واتصل.
2. افتح **Certificate Manager** ← أنشئ شهادة جديدة من نوع **Samsung** ← **TV** ← سجّل دخول بحساب سامسونج. الأداة تضيف رقم التلفزيون (DUID) تلقائيًا لأنه متصل.

## ٤. ركّب
```bash
unzip tvscreen-tizen-unsigned.zip -d tvscreen
tizen package -t wgt -s اسم_الشهادة -- tvscreen
tizen install -n TvScreen.wgt -t اسم_الجهاز_من_sdb_devices -- tvscreen
```
الملف المضغوط تلقاه في صفحة Releases في المستودع (آخر نسخة).

بعد التركيب يظهر "شاشة البيت" في التطبيقات. حرّكه لأول الشريط عشان تفتحه بضغطة.
