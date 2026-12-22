# الموقع الرسمي لتطبيق «مُحَاسَبَتِي» (Muhasabati)

موقع إسلامي تعريفي متكامل ومجاني ١٠٠٪ يستضيفه **GitHub Pages** على الرابط الرسمي:  
`https://muhasabati.github.io/`

ويحمل نفس هوية التصميم البصرية لتطبيق **مُحَاسَبَتِي** (السمات الأربع، الخطوط العربية الأصيلة، الزخرفة الإسلامية الثمانية، واللون الذهبي `#D4AF37`).

---

## أبرز المميزات التقنية للموقع
- **السمات الأربع الأصلية للتطبيق:** راحة العين (الافتراضية)، الفاتح، الداكن، وAMOLED مع حفظ تلقائي لتفضيل الزائر.
- **موسوعة شاملة لـ ١١ محوراً:** تغطي كل ميزة في التطبيق مع ٢١ إطاراً جاهزاً للقطات الشاشة وعارض تكبير (Lightbox) ومعرض سُلّم المقامات العشرة.
- **ربط تلقائي مباشر بمستودع الإصدارات `Muhasabati-Releases`:**
  - يجلب أحدث إصدار APK تلقائياً مع حجم الملف وسجل التغييرات.
  - يعرض **العداد الحقيقي لإجمالي التحميلات** عبر جميع الإصدارات.
  - يتضمن GitHub Action مدمجة (`.github/workflows/sync-releases.yml`) تُحدّث `data/releases.json` تلقائياً كل ٦ ساعات كنسخة احتياطية دائمة.
- **خارطة طريق تفاعلية:** من ملف `data/roadmap.json` سهل التعديل في أي وقت.
- **نموذج تواصل مباشر مجاني + صفحة سياسة خصوصية مستقلة (`privacy.html`).**

---

## خطوات نشر الموقع مجاناً على GitHub Pages (٥ دقائق فقط)

### ١) إنشاء المستودع ورفع مجلد `website`
1. ادخل إلى حسابك على GitHub وأنشئ مستودعاً عاماً جديداً باسم: **`muhasabati`**  
   (ليصبح الرابط: `https://github.com/amralimokhtar-creator/muhasabati`).
2. من داخل مجلد `website` على جهازك، نفّذ الأوامر التالية:
   ```powershell
   cd d:\Programming\App\MuhasabatiApp\stitch_\muhasabti\website
   git init
   git branch -M main
   git add .
   git commit -m "Launch official Muhasabati website"
   git remote add origin https://github.com/amralimokhtar-creator/muhasabati.git
   git push -u origin main
   ```
3. افتح إعدادات المستودع على GitHub ← **Settings** ← **Pages**:
   - تحت **Source** اختر **Deploy from a branch**.
   - اختر الفرع **`main`** والمجلد **`/ (root)`** ثم اضغط **Save**.
4. خلال دقيقة واحدة سيعمل الموقع تلقائياً بشهادة HTTPS مجانية على:  
   **`https://muhasabati.github.io/`**

---

### ٢) تفعيل نموذج التواصل المباشر عبر Web3Forms (٣٠ ثانية ومجاني للأبد)
1. افتح [https://web3forms.com](https://web3forms.com) وأدخل بريدك `amralimokhtar@gmail.com` للحصول على **Access Key** مجاني يصلك فوراً على البريد.
2. افتح الملف `js/contact.js` واستبدل القيمة في السطر 8:
   ```js
   const WEB3FORMS_ACCESS_KEY = 'YOUR_WEB3FORMS_ACCESS_KEY';
   ```
   بالمفتاح الذي وصلك، ثم ارفع التعديل (`git push`).
> ملاحظة: حتى قبل وضع المفتاح، يعمل النموذج بسلاسة عبر فتح بريد الزائر مباشرة موجّهاً إلى `amralimokhtar@gmail.com`.

---

### ٣) إضافة لقطات الشاشة الـ ٢١
- راجع الملف [SCREENSHOTS_GUIDE.md](./SCREENSHOTS_GUIDE.md).
- ضع الصور داخل مجلد `assets/screenshots/` بالأسماء المحددة بصيغة `.webp` أو `.png` أو `.jpg` وارفعها؛ سيُظهرها الموقع تلقائياً.

---

### ٤) تحديث خارطة الطريق المستقبلية
لتحديث ما تعمل عليه الآن أو المزايا القادمة، عدّل الملف `data/roadmap.json` مباشرة من GitHub أو من جهازك.

---

### ٥) (اختياري) إشعار فوري من مستودع `Muhasabati-Releases`
يعمل الموقع بالفعل بالتحديث اللحظي من GitHub API + مزامنة مجدولة كل ٦ ساعات.  
وإذا أردت تحديث ملف الكاش `data/releases.json` في **نفس اللحظة** التي تنشر فيها Release جديداً في `Muhasabati-Releases`، يمكنك إضافة Workflow صغير في `Muhasabati-Releases` يرسل `repository_dispatch` بحدث `new-release` إلى مستودع `muhasabati`.
