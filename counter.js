/* الديجست الطبي — عدّاد الزيارات
 *
 * بدون كوكيز وبدون حساب ولا إيميل: كل اللي بيعمله إنه بيبعت طلب GET لخدمة
 * abacus.jasoncameron.dev، والخدمة بترجّع رقم.
 *
 * الصفحة الرئيسية: بيزوّد العدّاد الكلي (views) وعدّاد اليوم (day-YYYY-MM-DD)،
 * وبيعرض العدّاد الكلي بس، مكتوب جنبه إنه مشاهدات صفحة من يوم الإطلاق
 * (يعني بيتحسب كل تحميل للصفحة، ولو نفس الشخص رجع تاني بيتحسب تاني).
 *
 * صفحة القسم: بيزوّد عدّاد القسم (spec-<id>) وخلاص، من غير أي عرض.
 *
 * لو الخدمة وقعت أو النت قطع: بيسكت خالص. مفيش أي رسالة خطأ، والسطر اللي
 * محجوز للرقم بيفضل فاضي بنفس الارتفاع، فالتصميم مش بيتحرك.
 */
(function () {
  'use strict';

  var NS = 'meddigest-ahmed';                          /* namespace العدادات */
  var API = 'https://abacus.jasoncameron.dev/';

  /* تاريخ القاهرة: عشان "النهاردة" يبقى يومه هو، مش يوم UTC */
  function today() {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit'
      }).format(new Date());
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  /* بيزوّد العدّاد ويرجّع الرقم الجديد، أو null لو حصل أي حاجة */
  function hit(key) {
    if (!key) return Promise.resolve(null);
    return fetch(API + 'hit/' + NS + '/' + encodeURIComponent(key), {
      mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer'
    }).then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (d) {
      return d && typeof d.value === 'number' ? d.value : null;
    }).catch(function () { return null; });
  }

  var views = null;   /* آخر رقم وصل، عشان يتعاد رسمه لما اللغة تتغيّر */

  function label(n) {
    var ar = !window.MD || MD.lang() !== 'en';
    var num = window.MD ? MD.num(n) : String(n);
    return ar
      ? num + ' مشاهدة للصفحة من يوم الإطلاق'
      : num + ' page views since launch';
  }

  function paint() {
    var box = document.getElementById('views');
    if (!box || views === null) return;
    box.textContent = label(views);
    box.setAttribute('data-ready', '1');
  }

  function boot() {
    var spec = (window.MEDDIGEST && window.MEDDIGEST.spec) || '';
    if (spec) {                       /* صفحة قسم: عدّاد القسم بس، من غير عرض */
      hit('spec-' + spec);
      return;
    }

    var box = document.getElementById('views');
    if (!box) return;

    var lang = document.getElementById('langBtn');
    if (lang) {
      lang.addEventListener('click', function () {
        /* app.js بيغيّر اللغة الأول، وبعدين بنعيد الرسم بنفس الرقم */
        window.setTimeout(paint, 0);
      });
    }

    hit('day-' + today());            /* عدّاد اليوم */
    hit('views').then(function (n) {  /* العدّاد الكلي، وهو اللي بيتعرض */
      views = n;
      paint();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
