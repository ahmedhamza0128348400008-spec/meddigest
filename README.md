# الديجست الطبي

موقع على GitHub Pages: كل الأقسام مكدّسة تحت بعض، كل قسم بيفتح على أيامه، وكل يوم بيفتح على نقط اليوم ده. زرار واحد فوق بيحوّل الصفحة كلها بين العربي والإنجليزي (بالعناوين والتواريخ والنصايح).

اللينك: https://ahmedhamza0128348400008-spec.github.io/meddigest/

## شكل الملفات

```
index.html                 الصفحة (مش محتاجة تعديل)
style.css                  الشكل
app.js                     بيقرأ البيانات ويرسم الصفحة (مش محتاج تعديل)
digests/specialties.json   الأقسام: الاسم بالعربي والإنجليزي واللون والأيقونة
digests/index.json         فهرس الأيام: {"days": [...]}
digests/YYYY-MM-DD.json    محتوى يوم واحد
```

## إضافة يوم جديد (خطوتين بس)

1. اعمل ملف جديد `digests/YYYY-MM-DD.json` بالشكل اللي تحت.
2. ضيف التاريخ في أول مصفوفة `days` في `digests/index.json`.

لو النهاردة `2026-12-17`:

```json
{
  "days": ["2026-12-17", "2026-12-16"],
  "updated": "2026-12-17"
}
```

بعد الـ commit، GitHub Pages بينشر في خلال دقيقة تقريبًا. مفيش أي تعديل في التصميم أو الكود.

## قالب ملف اليوم

```json
{
  "date": "2026-12-17",
  "items": {
    "cardiac": [
      {
        "title": {"ar": "عنوان بالعربي", "en": "Title in English"},
        "meta": {"ar": "JACC · ١٧ ديسمبر ٢٠٢٦", "en": "JACC · 17 December 2026"},
        "blocks": [
          {"label": {"ar": "المشكلة", "en": "The problem"},
           "text": {"ar": "شرح بالعربي.", "en": "Explanation in English."}},
          {"label": {"ar": "النتايج", "en": "The results"},
           "text": {"ar": "الأرقام بالعربي.", "en": "The numbers in English."}}
        ],
        "why": {"ar": "ليه يهمك، سطر واحد.", "en": "Why it matters, one line."},
        "source": {"label": {"ar": "PubMed", "en": "PubMed"}, "url": "https://pubmed.ncbi.nlm.nih.gov/..."}
      }
    ],
    "ortho": []
  },
  "tip": {
    "title": {"ar": "PPH: humility", "en": "PPH: humility"},
    "paragraphs": [
      {"ar": "الفقرة الأولى.", "en": "First paragraph."},
      {"ar": "الفقرة التانية.", "en": "Second paragraph."}
    ]
  }
}
```

## قواعد الملف

- `items` مفتاحه `id` القسم من `digests/specialties.json` (`cardiac`, `ortho`, `neurosurgery`, `general-surgery`, `internal-medicine`, `pediatrics`, `obgyn`, `urology`). القسم اللي مش في الملف بيظهر في الصفحة ومكتوب جنبه "لسه فاضي".
- كل نص لازم يكون `{"ar": "...", "en": "..."}`. لو واحدة ناقصة، الصفحة بتعرض اللي موجودة.
- `blocks` مصفوفة بالترتيب اللي تحبه، و`label` اختياري (لو فاضي، الفقرة بتطلع من غير عنوان).
- `why` بيطلع في بوكس ملون تحت الشرح.
- `source.url` بيطلع زرار في آخر الكارت.
- `tip` اختياري، مرة واحدة لكل يوم (مش لكل قسم) وبيظهر في آخر الصفحة.

## إضافة قسم جديد

ضيف عنصر في `digests/specialties.json`:

```json
{"id": "derma", "name": {"ar": "الجلدية", "en": "Dermatology"}, "accent": "#8b5cf6", "icon": "🧴"}
```

الترتيب في الملف = الترتيب في الصفحة، و`accent` أي لون hex (بيستخدم للشريط والكروت والأزرار).

## ملاحظات

- الصفحة بتقرأ ملفات كل الأيام عشان تعرف عدد أيام كل قسم وعدد نقط كل يوم. لو الأرشيف كبر جدًا، الحل إننا نضيف ملخص صغير في `index.json`.
- اختيار اللغة بيتحفظ في نفس الجلسة، و`?lang=en` بيفتح إنجليزي على طول.
- لينك مباشر لأي يوم: `#cardiac/2026-12-16`، ولأي قسم: `#ortho`.
