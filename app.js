/* الديجست الطبي — يقرأ digests/specialties.json و digests/index.json و digests/YYYY-MM-DD.json */
(function () {
  var INDEX_URL = 'digests/index.json';
  var SPEC_URL = 'digests/specialties.json';
  var DAY_URL = function (iso) { return 'digests/' + iso + '.json'; };

  var T = {
    ar: {
      kicker: 'ديجست طبي · يومي',
      title: 'الديجست الطبي',
      hint: 'اضغط على أي قسم تشوف الأيام اللي فيه، وبعدين اضغط على اليوم.',
      loading: 'جارٍ التحميل…',
      noDays: 'لسه مفيش أيام في القسم ده',
      emptySpec: 'لسه فاضي',
      why: 'ليه يهمك',
      source: 'المصدر',
      tipKicker: 'نصيحة اليوم',
      tipFrom: 'من ديجست',
      foot: 'ديجست شخصي · مراجعة يومية',
      err: 'مش لاقي البيانات. جرّب تحديث الصفحة.',
      loadErr: 'مش لاقي ملف اليوم ده في digests/. لو لسه مضاف، جرّب تحديث الصفحة بعد شوية.',
      items: 'نقط',
      langBtn: 'English'
    },
    en: {
      kicker: 'Medical digest · daily',
      title: 'Medical digest',
      hint: 'Tap a specialty to see its days, then tap a day.',
      loading: 'Loading…',
      noDays: 'No days in this section yet',
      emptySpec: 'empty',
      why: 'Why it matters',
      source: 'Source',
      tipKicker: "Today's tip",
      tipFrom: 'from the digest of',
      foot: 'Personal digest · daily review',
      err: "Couldn't load the data. Try refreshing the page.",
      loadErr: "Couldn't find that day's file in digests/. If it was just added, refresh in a moment.",
      items: 'items',
      langBtn: 'العربية'
    }
  };

  var state = {
    lang: 'ar',
    specs: [],
    days: [],
    byDay: {},
    openSpec: null,
    openDay: null,
    tipDay: null
  };

  /* ---------- helpers ---------- */
  function t() { return T[state.lang]; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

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

  function dayLabel(iso) {
    /* built by hand: some Intl builds add the weekday to ar day+month */
    return num(parseISO(iso).getDate()) + ' ' + fmt(iso, { month: 'long' });
  }

  function fullDate(iso) {
    return fmt(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function daysLabel(n) {
    if (state.lang === 'ar') {
      if (!n) return t().emptySpec;
      if (n === 1) return 'يوم واحد';
      if (n === 2) return 'يومين';
      if (n <= 10) return num(n) + ' أيام';
      return num(n) + ' يوم';
    }
    if (!n) return t().emptySpec;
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

  /* hex colour helpers (no color-mix, so older phones work) */
  function toRGB(hex) {
    var h = String(hex || '#666666').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mix(hex, target, amount) {
    var a = toRGB(hex), b = toRGB(target), out = [];
    for (var i = 0; i < 3; i++) out.push(Math.round(a[i] + (b[i] - a[i]) * amount));
    return 'rgb(' + out.join(',') + ')';
  }
  function rgba(hex, alpha) {
    var a = toRGB(hex);
    return 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',' + alpha + ')';
  }

  function bust(url) {
    return url + (url.indexOf('?') === -1 ? '?' : '&') + 't=' + Date.now();
  }

  function getJSON(url, fresh) {
    return fetch(fresh ? bust(url) : url, { cache: fresh ? 'no-store' : 'default' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
      return r.json();
    });
  }

  function daysFor(specId) {
    var out = [];
    state.days.forEach(function (iso) {
      var d = state.byDay[iso];
      var items = d && d.items && d.items[specId];
      if (items && items.length) out.push(iso);
    });
    return out; /* newest first, index.json is already sorted */
  }

  function itemsFor(iso, specId) {
    var d = state.byDay[iso];
    var items = d && d.items && d.items[specId];
    return items && items.length ? items : null;
  }

  /* ---------- rendering ---------- */
  function renderChrome() {
    var s = t();
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.body.setAttribute('data-lang', state.lang);
    document.title = s.title + ' · ' + s.kicker.split('·')[0].trim();
    document.getElementById('kicker').textContent = s.kicker;
    document.getElementById('title').textContent = s.title;
    document.getElementById('hint').textContent = s.hint;
    document.getElementById('footText').textContent = s.foot;
    var btn = document.getElementById('langBtn');
    btn.textContent = s.langBtn;
    btn.setAttribute('lang', state.lang === 'ar' ? 'en' : 'ar');
    btn.setAttribute('aria-label', state.lang === 'ar' ? 'Switch to English' : 'التحويل للعربي');
  }

  function stateBox(text) {
    return el('div', 'state-box', text);
  }

  function specSection(spec) {
    var days = daysFor(spec.id);
    var sec = el('section', 'sp');
    sec.setAttribute('data-spec', spec.id);
    sec.style.setProperty('--accent', spec.accent || '#2f6df6');
    sec.style.setProperty('--accent-soft', mix(spec.accent || '#2f6df6', '#ffffff', 0.86));
    sec.style.setProperty('--accent-wash', mix(spec.accent || '#2f6df6', '#ffffff', 0.93));
    sec.style.setProperty('--accent-ink', mix(spec.accent || '#2f6df6', '#000000', 0.22));
    sec.style.setProperty('--accent-shadow', rgba(spec.accent || '#2f6df6', 0.28));

    var head = el('button', 'sp-head');
    head.type = 'button';
    head.setAttribute('aria-expanded', 'false');

    var icon = el('span', 'sp-emoji', spec.icon || '•');
    icon.setAttribute('aria-hidden', 'true');
    head.appendChild(icon);

    head.appendChild(el('span', 'sp-name', pick(spec.name) || spec.id));

    var meta = el('span', 'sp-meta' + (days.length ? '' : ' is-empty'), daysLabel(days.length));
    head.appendChild(meta);

    var chev = el('span', 'sp-chev');
    chev.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
    chev.setAttribute('aria-hidden', 'true');
    if (days.length) head.appendChild(chev);
    else {
      sec.classList.add('is-empty');
      head.setAttribute('aria-disabled', 'true');
    }

    var body = el('div', 'sp-body');
    var inner = el('div', 'sp-inner');
    var pad = el('div', 'sp-pad');

    if (days.length) {
      var grid = el('div', 'dates');
      days.forEach(function (iso) {
        var count = itemsFor(iso, spec.id).length;
        var card = el('button', 'date-card');
        card.type = 'button';
        card.setAttribute('data-date', iso);
        card.appendChild(el('span', 'dc-date', dayLabel(iso)));
        card.appendChild(el('span', 'dc-count', itemsLabel(count)));
        card.addEventListener('click', function () { openDate(spec.id, iso, true); });
        grid.appendChild(card);
      });
      pad.appendChild(grid);

      var panel = el('div', 'day-panel');
      panel.appendChild(el('div', 'day-inner')).appendChild(el('div', 'day-pad'));
      pad.appendChild(panel);
    } else {
      pad.appendChild(el('p', 'hint', t().noDays));
    }

    inner.appendChild(pad);
    body.appendChild(inner);
    sec.appendChild(head);
    sec.appendChild(body);

    if (days.length) head.addEventListener('click', function () { toggleSpec(spec.id); });

    if (state.openSpec === spec.id) {
      sec.classList.add('is-open');
      head.setAttribute('aria-expanded', 'true');
    }
    return sec;
  }

  function itemCard(item, index, spec) {
    var card = el('article', 'item');

    var top = el('div', 'item-top');
    top.appendChild(el('span', 'item-num', num(index + 1)));
    top.appendChild(el('h3', null, pick(item.title)));
    card.appendChild(top);

    var meta = pick(item.meta);
    if (meta) card.appendChild(el('p', 'item-meta', meta));

    (item.blocks || []).forEach(function (b) {
      var wrap = el('div', 'block');
      var label = pick(b.label);
      if (label) wrap.appendChild(el('span', 'bl-label', label));
      wrap.appendChild(el('p', null, pick(b.text)));
      card.appendChild(wrap);
    });

    var why = pick(item.why);
    if (why) {
      var w = el('div', 'why');
      w.appendChild(el('span', 'why-label', t().why));
      w.appendChild(el('p', null, why));
      card.appendChild(w);
    }

    if (item.source && item.source.url) {
      var a = el('a', 'src', (pick(item.source.label) || t().source) + ' ↗');
      a.href = item.source.url;
      a.target = '_blank';
      a.rel = 'noopener';
      card.appendChild(a);
    }
    return card;
  }

  function fillDayPanel(spec, iso) {
    var sec = document.querySelector('.sp[data-spec="' + spec.id + '"]');
    if (!sec) return;
    var pad = sec.querySelector('.day-pad');
    var panel = sec.querySelector('.day-panel');
    if (!pad || !panel) return;
    pad.innerHTML = '';

    var items = itemsFor(iso, spec.id);
    if (!items) {
      pad.appendChild(stateBox(t().loadErr));
      return;
    }

    var head = el('div', 'day-head');
    head.appendChild(el('span', 'day-title', fullDate(iso)));
    head.appendChild(el('span', 'day-badge', itemsLabel(items.length)));
    pad.appendChild(head);

    items.forEach(function (item, i) { pad.appendChild(itemCard(item, i, spec)); });

    sec.querySelectorAll('.date-card').forEach(function (c) {
      c.classList.toggle('is-on', c.getAttribute('data-date') === iso);
    });
    panel.classList.add('is-open');
  }

  function closeAllDates(exceptSpec) {
    document.querySelectorAll('.sp').forEach(function (sec) {
      if (exceptSpec && sec.getAttribute('data-spec') === exceptSpec) return;
      var panel = sec.querySelector('.day-panel');
      if (panel) panel.classList.remove('is-open');
      sec.querySelectorAll('.date-card').forEach(function (c) { c.classList.remove('is-on'); });
    });
  }

  function openDate(specId, iso, animate) {
    var spec = specById(specId);
    if (!spec) return;
    var sec = document.querySelector('.sp[data-spec="' + specId + '"]');
    if (!sec) return;

    var already = state.openDay === iso && state.openSpec === specId;
    if (already) {
      /* نفس اليوم: اقفله */
      var panel = sec.querySelector('.day-panel');
      if (panel) panel.classList.remove('is-open');
      sec.querySelectorAll('.date-card').forEach(function (c) { c.classList.remove('is-on'); });
      state.openDay = null;
      setHash(state.openSpec);
      return;
    }

    closeAllDates(specId);
    state.openSpec = specId;
    state.openDay = iso;
    state.tipDay = iso;

    if (!sec.classList.contains('is-open')) {
      sec.classList.add('is-open');
      var h = sec.querySelector('.sp-head');
      if (h) h.setAttribute('aria-expanded', 'true');
    }

    fillDayPanel(spec, iso);
    renderTip();
    setHash(specId + '/' + iso);

    if (animate) {
      var active = sec.querySelector('.date-card.is-on');
      if (active && active.scrollIntoView) {
        setTimeout(function () {
          try { active.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
        }, 220);
      }
    }
  }

  function toggleSpec(specId) {
    var sec = document.querySelector('.sp[data-spec="' + specId + '"]');
    if (!sec) return;
    var open = sec.classList.contains('is-open');
    var head = sec.querySelector('.sp-head');

    if (open) {
      sec.classList.remove('is-open');
      if (head) head.setAttribute('aria-expanded', 'false');
      if (state.openSpec === specId) {
        state.openSpec = null;
        var panel = sec.querySelector('.day-panel');
        if (panel) panel.classList.remove('is-open');
        sec.querySelectorAll('.date-card').forEach(function (c) { c.classList.remove('is-on'); });
        state.openDay = null;
        setHash(null);
      }
    } else {
      sec.classList.add('is-open');
      if (head) head.setAttribute('aria-expanded', 'true');
      state.openSpec = specId;
      setHash(specId + (state.openDay ? '/' + state.openDay : ''));
    }
  }

  function renderTip() {
    var box = document.getElementById('tip');
    var iso = state.tipDay || state.days[0];
    var day = iso ? state.byDay[iso] : null;
    var tip = day && day.tip;
    if (!tip) { box.hidden = true; box.innerHTML = ''; return; }

    box.innerHTML = '';
    var kickerText = t().tipKicker;
    box.appendChild(el('span', 'tip-kicker', kickerText));

    var title = pick(tip.title);
    if (title.indexOf(kickerText) === 0) {
      title = title.slice(kickerText.length).replace(/^[\s\u00b7:\-\u2013\u2014]+/, '');
    }
    if (title) box.appendChild(el('h2', null, title));
    (tip.paragraphs || []).forEach(function (p) {
      var text = pick(p);
      if (text) box.appendChild(el('p', null, text));
    });
    if (iso) box.appendChild(el('div', 'tip-from', t().tipFrom + ' ' + dayLabel(iso)));
    box.hidden = false;
  }

  function render() {
    renderChrome();
    var box = document.getElementById('sections');
    box.innerHTML = '';
    if (!state.specs.length) {
      box.appendChild(stateBox(t().err));
      return;
    }
    state.specs.forEach(function (spec) { box.appendChild(specSection(spec)); });
    if (state.openSpec && state.openDay) {
      var spec = specById(state.openSpec);
      if (spec && itemsFor(state.openDay, state.openSpec)) fillDayPanel(spec, state.openDay);
    }
    renderTip();
  }

  function specById(id) {
    for (var i = 0; i < state.specs.length; i++) if (state.specs[i].id === id) return state.specs[i];
    return null;
  }

  function setHash(value) {
    try {
      var url = location.pathname + location.search + (value ? '#' + value : '');
      history.replaceState(null, '', url);
    } catch (e) {}
  }

  function readHash() {
    var h = (location.hash || '').replace(/^#\/?/, '').trim();
    if (!h) return null;
    var parts = h.split('/');
    var spec = parts[0] || null;
    var iso = parts[1] && /^\d{4}-\d{2}-\d{2}$/.test(parts[1]) ? parts[1] : null;
    return spec ? { spec: spec, iso: iso } : null;
  }

  function setLang(lang) {
    state.lang = lang;
    try { sessionStorage.setItem('meddigest.lang', lang); } catch (e) {}
    render();
  }

  /* ---------- boot ---------- */
  function boot() {
    var qs = new URLSearchParams(location.search).get('lang');
    var stored = null;
    try { stored = sessionStorage.getItem('meddigest.lang'); } catch (e) {}
    state.lang = (qs === 'en' || qs === 'ar') ? qs : (stored === 'en' ? 'en' : 'ar');

    document.getElementById('langBtn').addEventListener('click', function () {
      setLang(state.lang === 'ar' ? 'en' : 'ar');
    });

    Promise.all([getJSON(SPEC_URL, true), getJSON(INDEX_URL, true)])
      .then(function (res) {
        var specs = res[0] && res[0].specialties ? res[0].specialties : [];
        var idx = res[1] || {};
        state.specs = specs;
        state.days = (idx.days || []).slice().sort().reverse();

        return Promise.all(state.days.map(function (iso) {
          return getJSON(DAY_URL(iso)).then(function (d) { return { iso: iso, data: d }; })
            .catch(function () { return { iso: iso, data: null }; });
        }));
      })
      .then(function (days) {
        (days || []).forEach(function (d) { if (d && d.data) state.byDay[d.iso] = d.data; });
        state.tipDay = state.days.filter(function (iso) {
          return state.byDay[iso] && state.byDay[iso].tip;
        })[0] || state.days[0] || null;

        var fromHash = readHash();
        if (fromHash && specById(fromHash.spec)) {
          state.openSpec = fromHash.spec;
          if (fromHash.iso && itemsFor(fromHash.iso, fromHash.spec)) state.openDay = fromHash.iso;
        }
        render();
      })
      .catch(function (err) {
        console.error(err);
        var box = document.getElementById('sections');
        box.innerHTML = '';
        box.appendChild(stateBox(t().err));
      });
  }

  window.addEventListener('hashchange', function () {
    var h = readHash();
    if (!h || !specById(h.spec)) return;
    if (state.openSpec === h.spec && state.openDay === h.iso) return;
    if (h.iso && itemsFor(h.iso, h.spec)) {
      openDate(h.spec, h.iso, false);
      return;
    }
    var sec = document.querySelector('.sp[data-spec="' + h.spec + '"]');
    if (sec && !sec.classList.contains('is-open')) toggleSpec(h.spec);
  });

  boot();
})();
