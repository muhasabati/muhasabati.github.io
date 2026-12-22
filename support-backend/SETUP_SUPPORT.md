# دليل تفعيل نظام التذاكر والردود ثنائي الاتجاه (Google Sheets + Apps Script)

يوفّر هذا النظام تواصلاً كاملاً داخل **الموقع الرسمي** وداخل **تطبيق الأندرويد** مع حفظ التذاكر، والرد عليها من لوحة المطوّر السرية (`admin.html`) أو من Google Sheets مباشرة، وإرسال إشعار أندرويد للمستخدم فور ردّك — **مجاني ١٠٠٪ ودون كشف بريدك الإلكتروني في أي مكان**.

---

## الخطوة ١: إنشاء جدول Google Sheets وربط السكربت (دقيقتان)
1. افتح [Google Sheets](https://sheets.google.com) وأنشئ جدولاً جديداً باسم **`Muhasabati Support`**.
2. من القائمة العلوية اختر **Extensions** ← **Apps Script**.
3. امسح أي كود موجود والصق محتوى الملف [`Code.gs`](./Code.gs) كاملاً ثم احفظ (`Ctrl + S`).

---

## الخطوة ٢: تعيين كلمة مرور لوحة المطوّر السرية (`ADMIN_SECRET`)
1. داخل صفحة Apps Script افتح **Project Settings (أيقونة الترس ⚙)** من القائمة الجانبية.
2. انزل إلى **Script Properties** واضغط **Add script property**.
3. أدخل:
   - **Property:** `ADMIN_SECRET`
   - **Value:** اختر كلمة سر قوية خاصة بك (ستستخدمها لفتح `admin.html` والرد على المستخدمين).
4. اضغط **Save script properties**.

---

## الخطوة ٣: نشر الـ Web App
1. اضغط **Deploy** ← **New deployment**.
2. تحت **Select type** اختر **Web app**.
3. اضبط الإعدادات كالتالي:
   - **Description:** `Muhasabati Support API v1`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. اضغط **Deploy**، ثم وافق على الصلاحيات لجدول البيانات وإرسال تنبيه وصول التذكرة لك.
5. انسخ **Web app URL** (ينتهي بـ `/exec`).

---

## الخطوة ٤: لصق الرابط في الموقع والتطبيق
1. **في الموقع:** افتح `website/js/contact.js` وضع الرابط مكان `'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL'` في المتغير `SUPPORT_API_URL`.
2. **في لوحة المطوّر السرية:** افتح `website/admin.html` وضع نفس الرابط مكان `'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL'`.
3. **في التطبيق:** افتح `app/src/main/java/com/example/muhasabti/features/support/SupportTicketRepository.kt` وضع نفس الرابط مكان `"YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL"`.

---

> **تحديث هام عند تعديل `Code.gs`:** إذا قمت بنسخ نسخة جديدة من `Code.gs` (مثل إضافة الأرشفة والحذف)، اضغط داخل Apps Script على **Deploy ← Manage deployments ← أيقونة القلم (Edit) ← Version: New version ← Deploy** ليتم تفعيل المزايا الجديدة على نفس الرابط بدون تغييره.

---

## كيف ترد على المستخدمين في أي وقت؟
- **الطريقة الأسهل:** افتح رابط لوحة المطوّر السرية على موقعك `https://muhasabati.github.io/admin.html` ← أدخل `ADMIN_SECRET` ← شاهد جميع رسائل الموقع والتطبيق واكتب ردك مباشرة.
- **أو من Google Sheets مباشرة:** اكتب الرد في عمود `admin_reply` وغيّر عمود `status` إلى `replied` واكتب التاريخ في `replied_at`.
- بمجرد ردّك، يظهر الرد تلقائياً داخل تبويب **«متابعة ردود المطوّر»** في الموقع، ويلتقطه التطبيق تلقائياً في الخلفية ليُظهر للمستخدم **إشعار أندرويد** بأن المطوّر ردّ على رسالته!
