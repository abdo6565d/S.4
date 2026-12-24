# حزمة Mindivora + Supabase + الدومين — النسخة المصححة v2

ارفع محتويات الـ zip على ريبو `abdo6565d/mindforge-website` بنفس مسارات الملفات، مرة واحدة.

## إيه اللي اتصلح عن النسخة اللي فاتت
- الموقع بقى مظبوط على الدومين الخاص **mindivora.online** من الجذر: شلنا الـ basePath ‏(`/mindforge-website`) من خطوة البيلد في `.github/workflows/deploy-pages.yml`، لأنها كانت بتكسر الصور والروابط على الدومين الجديد.
- ضفنا ملف `public/CNAME` فيه `mindivora.online` عشان GitHub Pages يربط الدومين تلقائيًا مع كل ديبلوي.
- باقي الحزمة زي ما هي: ريبراند Mindivora باللوجو الجديد + Supabase بإعدادات فاضية ووضع احتياطي، والحجز على Google Sheet + إيميل ومن غير واتساب، والأسعار 980 بدل 1,400.

## ملحوظة مهمة عن ملف الـ workflow
لو أداة الرفع طلعت خطأ على ملف `.github/workflows/deploy-pages.yml` بس (ده بيحصل لو التوكن من غير صلاحية workflow)، كمل رفع باقي الملفات، وبعدين عدّل الملف ده يدويًا من موقع GitHub: افتحه، دوس قلم التعديل، وامسح سطور `env:` و`NEXT_PUBLIC_BASE_PATH` من خطوة Build static export وخليها `run: npm run build` بس، واحفظ.

## بعد الرفع
1. استنى GitHub Actions يخلص أخضر، وافتح https://mindivora.online واتأكد إن الاسم واللوجو Mindivora والصور شغالة.
2. من Spaceship: سجلات A الأربعة على @ بقيم 185.199.108.153 و185.199.109.153 و185.199.110.153 و185.199.111.153، وسجل CNAME باسم www وقيمته abdo6565d.github.io.
3. من GitHub: Settings → Pages → Custom domain اكتب mindivora.online، وبعد ما فحص الـDNS يبقى صح فعّل Enforce HTTPS.
4. Supabase بعدين على مهلك: مشروع مجاني باسم mindivora، تشغيل supabase/schema.sql، مستخدم أدمن وقفل التسجيل العام، ثم لصق Project URL ومفتاح anon/public في config/site.config.ts ورفع الملف ده بس. التفاصيل في supabase/README-AR.md.
