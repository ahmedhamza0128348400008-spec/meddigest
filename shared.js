/* الديجست الطبي — shared helpers for the list page and the specialty pages */
window.MD = (function () {
  'use strict';

  var T = {
    ar: {
      kicker: 'ديجست طبي · يومي',
      title: 'الديجست الطبي',
      hint: 'اختر قسم عشان تشوف أيامه.',
      loading: 'جارٍ التحميل…',
      err: 'مش لاقي البيانات. جرّب تحديث الصفحة.',
      empty: 'لسه مفيش أيام',
      notFound: 'القسم ده مش موجود.',
      back: 'كل الأقسام',
      backDates: 'كل التواريخ',
      why: 'ليه يهمك',
      source: 'المصدر',
      tipKicker: 'نصيحة اليوم',
      tipFrom: 'من ديجيست',
      foot: 'ديجست شخصي · مراجعة يومية',
      langBtn: 'English',
      noTip: ''
    },
    en: {
      kicker: 'Medical digest · daily',
      title: 'Medical digest',
      hint: 'Pick a specialty to see its days.',
      loading: 'Loading…',
      err: "Couldn't load the data. Try refreshing the page.",
      empty: 'no days yet',
      notFound: 'That specialty does not exist.',
      back: 'All specialties',
      backDates: 'All dates',
      why: 'Why it matters',
      source: 'Source',
      tipKicker: "Today's tip",
      tipFrom: 'from the digest of',
      foot: 'Personal digest · daily review',
      langBtn: 'العربية',
      noTip: ''
    }
  };

  var state = { lang: 'ar' };

  function t() { return T[state.lang]; }
  function lang() { return state.lang; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function svg(markup) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    n.setAttribute('viewBox', '0 0 24 24');
    n.setAttribute('aria-hidden', 'true');
    n.innerHTML = markup;
    return n;
  }

  function parseISO(iso) {
    var p = String(iso).split('-');
    return new Date(+p[0], (+p[1]) - 1, +p[2]);
  }
  function locale() { return state.lang === 'ar' ? 'ar-EG' : 'en-GB'; }
  function num(n) {
    try { return new Intl.NumberFormat(locale()).format(n); } catch (e) { return String(n); }
  }
  function fmt(iso, opts) {
    try { return new Intl.DateTimeFormat(locale(), opts).format(parseISO(iso)); }
    catch (e) { return iso; }
  }
  /* built by hand: some Intl builds add the weekday to ar day+month */
  function dayLabel(iso) { return num(parseISO(iso).getDate()) + ' ' + fmt(iso, { month: 'long' }); }
  function monthLabel(iso) { return fmt(iso, { month: 'long' }); }
  function weekday(iso) { return fmt(iso, { weekday: 'long' }); }
  function fullDate(iso) { return fmt(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }

  function daysLabel(n) {
    if (state.lang === 'ar') {
      if (!n) return t().empty;
      if (n === 1) return 'يوم واحد';
      if (n === 2) return 'يومين';
      if (n <= 10) return num(n) + ' أيام';
      return num(n) + ' يوم';
    }
    if (!n) return t().empty;
    return n === 1 ? '1 day' : n + ' days';
  }

  function itemsLabel(n) {
    if (state.lang === 'ar') {
      if (n === 1) return 'نقطة واحدة';
      if (n === 2) return 'نقطتين';
      if (n <= 10) return num(n) + ' نقط';
      return num(n) + ' نقطة';
    }
    return n === 1 ? '1 item' : n + ' items';
  }

  /* bilingual value: {ar, en} or a plain string */
  function pick(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'string') return v;
    if (Array.isArray(v)) return v;
    return v[state.lang] || v.ar || v.en || '';
  }

  /* ---------- colour helpers (no color-mix, so older phones work) ---------- */
  function toRGB(hex) {
    var h = String(hex || '#c9a86a').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mix(hex, target, amount) {
    var a = toRGB(hex), b = toRGB(target), out = [];
    for (var i = 0; i < 3; i++) out.push(Math.round(a[i] + (b[i] - a[i]) * amount));
    return 'rgb(' + out.join(',') + ')';
  }
  function rgba(hex, alpha) { var a = toRGB(hex); return 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',' + alpha + ')'; }

  /* paint a node with one specialty's jewel accent */
  function applyJewel(node, accent) {
    var a = accent || '#c9a86a';
    node.style.setProperty('--jewel', a);
    node.style.setProperty('--jewel-soft', rgba(a, 0.14));
    node.style.setProperty('--jewel-line', rgba(a, 0.34));
    node.style.setProperty('--jewel-ink', mix(a, '#ffffff', 0.58));
    node.style.setProperty('--jewel-glow', rgba(a, 0.30));
  }

  /* ---------- icons: thin line marks, one per specialty ---------- */
  var ICONS = {
    cardiac: '<path d="M12 20.2c-.4 0-6.9-4.1-6.9-8.9A3.9 3.9 0 0 1 12 8.6a3.9 3.9 0 0 1 6.9 2.7c0 4.8-6.5 8.9-6.9 8.9Z"/><path d="M7.7 13.2h1.9l1.1-2 1.8 3.6 1.2-2.3h2.3"/>',
    ortho: '<circle cx="7.1" cy="7.1" r="2.4"/><circle cx="16.9" cy="16.9" r="2.4"/><path d="M8.9 8.9 15.1 15.1" stroke-width="2.1"/>',
    neurosurgery: '<path d="M12 6.4a3 3 0 0 0-5.2 1.8 2.6 2.6 0 0 0-.9 4.5 2.6 2.6 0 0 0 1.6 4.3A2.8 2.8 0 0 0 12 18.5a2.8 2.8 0 0 0 4.5-1.5 2.6 2.6 0 0 0 1.6-4.3 2.6 2.6 0 0 0-.9-4.5A3 3 0 0 0 12 6.4Z"/><path d="M12 6.4v12.1"/>',
    'general-surgery': '<path d="M4.8 19.2 9.1 14.9"/><path d="M10.3 13.7 19.2 4.8l-.9 6.3-6.3 6.3z"/>',
    'internal-medicine': '<path d="M6.4 4.6v5.2a3.6 3.6 0 0 0 7.2 0V4.6"/><path d="M10 13.4v2.2a4 4 0 0 0 8 0v-2"/><circle cx="18" cy="10.8" r="2.2"/>',
    pediatrics: '<circle cx="12" cy="8" r="3"/><path d="M6.6 19.8c0-3.6 2.4-6.1 5.4-6.1s5.4 2.5 5.4 6.1"/>',
    obgyn: '<circle cx="12" cy="8.8" r="4.4"/><path d="M12 13.2v7.4M9.4 17.8h5.2"/>',
    urology: '<path d="M12 4.4c0 0 5.2 5.6 5.2 9.2a5.2 5.2 0 0 1-10.4 0C6.8 10 12 4.4 12 4.4Z"/>'
  };

  function iconEl(spec) {
    var wrap = el('span');
    var mark = ICONS[spec.id];
    if (mark) wrap.appendChild(svg(mark));
    else wrap.appendChild(el('span', 'emoji', spec.icon || '◆'));
    return wrap;
  }

  function chev() {
    var c = el('span', 'chev');
    c.appendChild(svg('<path d="M9.5 5.5 16 12l-6.5 6.5"/>'));
    return c;
  }
  function arrowBack() {
    return svg('<path d="M14.5 5.5 8 12l6.5 6.5"/>');
  }

  /* ---------- chrome ---------- */
  function paintHeader(opts) {
    var s = t();
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.body.setAttribute('data-lang', state.lang);
    var k = document.getElementById('kicker');
    var ti = document.getElementById('title');
    var ft = document.getElementById('footText');
    if (k) k.textContent = (opts && opts.kicker) || s.kicker;
    if (ti) ti.textContent = (opts && opts.title) || s.title;
    if (ft) ft.textContent = s.foot;
    var btn = document.getElementById('langBtn');
    if (btn) {
      btn.textContent = s.langBtn;
      btn.setAttribute('lang', state.lang === 'ar' ? 'en' : 'ar');
      btn.setAttribute('aria-label', state.lang === 'ar' ? 'Switch to English' : 'التحويل للعربي');
    }
  }

  function readStoredLang() {
    var qs = new URLSearchParams(location.search).get('lang');
    var stored = null;
    try { stored = sessionStorage.getItem('meddigest.lang'); } catch (e) {}
    state.lang = (qs === 'en' || qs === 'ar') ? qs : (stored === 'en' ? 'en' : 'ar');
    return state.lang;
  }

  function setLang(next) {
    state.lang = next;
    try { sessionStorage.setItem('meddigest.lang', next); } catch (e) {}
  }

  /* language query value used in links, so a shared link keeps its language */
  function langQuery() { return state.lang === 'en' ? 'en' : null; }

  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
      return r.json();
    });
  }

  function bust(url) {
    return url + (url.indexOf('?') === -1 ? '?' : '&') + 'v=' + Date.now();
  }

  /* ---------- PWA: register the service worker (one place for every page) ---------- */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    var mf = document.querySelector('link[rel="manifest"]');
    if (!mf) return;
    var swUrl;
    try { swUrl = new URL('sw.js', mf.href).href; } catch (e) { return; }
    navigator.serviceWorker.register(swUrl).catch(function () {
      /* no service worker (old browser, or opened from a file): the site still works online */
    });
  }
  if (document.readyState === 'complete') registerSW();
  else window.addEventListener('load', registerSW);

  return {
    t: t, lang: lang, setLang: setLang, readStoredLang: readStoredLang, langQuery: langQuery,
    el: el, svg: svg, pick: pick, num: num, fmt: fmt,
    dayLabel: dayLabel, monthLabel: monthLabel, weekday: weekday, fullDate: fullDate,
    daysLabel: daysLabel, itemsLabel: itemsLabel, parseISO: parseISO,
    mix: mix, rgba: rgba, applyJewel: applyJewel,
    iconEl: iconEl, chev: chev, arrowBack: arrowBack,
    paintHeader: paintHeader, getJSON: getJSON, bust: bust
  };
})();
