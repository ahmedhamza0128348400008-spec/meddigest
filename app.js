/* ديجست جراحة القلب والعظام — يقرأ ملف JSON لكل يوم من مجلد digests/ */
(function () {
  var INDEX_URL = 'digests/index.json';
  var state = { days: [], current: null, cache: {} };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function parseISO(iso) {
    var p = String(iso).split('-');
    return new Date(+p[0], (+p[1]) - 1, +p[2]);
  }
  function arNum(n) {
    try { return new Intl.NumberFormat('ar-EG').format(n); } catch (e) { return String(n); }
  }
  function fmtFull(iso) {
    try {
      return new Intl.DateTimeFormat('ar-EG', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      }).format(parseISO(iso));
    } catch (e) { return iso; }
  }
  function fmtShort(iso) {
    try {
      return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(parseISO(iso));
    } catch (e) { return iso; }
  }
  function fmtMonthYear(iso) {
    try {
      return new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' }).format(parseISO(iso));
    } catch (e) { return ''; }
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function bust(url) {
    // يخلي المتصفح يجيب نسخة اليوم، وبيستخدم الكاش جوه نفس اليوم
    return url + (url.indexOf('?') === -1 ? '?' : '&') + 'v=' + todayISO().replace(/-/g, '');
  }

  function getJSON(url) {
    return fetch(bust(url), { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
      return r.json();
    });
  }

  function renderChips() {
    var nav = document.getElementById('dates');
    nav.innerHTML = '';
    state.days.forEach(function (iso) {
      var b = el('button', 'tox-cat', iso === todayISO() ? 'اليوم' : fmtShort(iso));
      b.type = 'button';
      if (iso === state.current) b.classList.add('is-on');
      b.addEventListener('click', function () { location.hash = iso; });
      nav.appendChild(b);
    });
  }

  function renderArchive() {
    var box = document.getElementById('archive');
    box.innerHTML = '';
    if (!state.days.length) {
      box.appendChild(el('div', 'tox-empty', 'لسه مفيش أيام في الأرشيف.'));
      return;
    }
    state.days.forEach(function (iso) {
      var d = state.cache[iso];
      var b = el('button', 'tox-arch' + (iso === state.current ? ' is-on' : ''));
      b.type = 'button';
      b.appendChild(el('span', 'ad', fmtFull(iso)));
      var count = d && d.items ? arNum(d.items.length) + ' نقط' : '';
      b.appendChild(el('span', 'ac', count));
      b.addEventListener('click', function () { location.hash = iso; });
      box.appendChild(b);
    });
  }

  function mark(iso) {
    document.getElementById('mark-day').textContent = arNum(parseISO(iso).getDate());
    document.getElementById('mark-month').textContent = fmtMonthYear(iso);
  }

  function renderDay(iso, data) {
    var main = document.getElementById('day');
    main.innerHTML = '';

    var head = el('div', 'tox-dayhead');
    head.appendChild(el('span', 'd', fmtFull(iso)));
    var isToday = iso === todayISO();
    var isNewest = iso === state.days[0];
    head.appendChild(el('span', 'tox-pill' + (isNewest ? '' : ' old'),
      isToday ? 'اليوم' : (isNewest ? 'أحدث إدخال' : 'من الأرشيف')));
    main.appendChild(head);

    if (data.heading) {
      var h = el('p', 'tox-sub');
      h.textContent = data.heading;
      h.style.margin = '0 4px 4px';
      main.appendChild(h);
    }

    var lastSection = null;
    (data.items || []).forEach(function (item) {
      if (item.section && item.section !== lastSection) {
        main.appendChild(el('div', 'tox-group', item.section));
        lastSection = item.section;
      }
      var card = el('article', 'tox-item');
      if (item.section) card.appendChild(el('span', 'tox-sec', item.section));
      var t = el('h3', null, item.title_en || '');
      card.appendChild(t);
      if (item.journal) card.appendChild(el('p', 'tox-journal', item.journal));

      var blocks = el('div', 'tox-blocks');
      (item.blocks || []).forEach(function (bl) {
        var p = el('p');
        if (bl.label) {
          var b = el('b', null, bl.label + ': ');
          p.appendChild(b);
        }
        p.appendChild(document.createTextNode(bl.text || ''));
        blocks.appendChild(p);
      });
      card.appendChild(blocks);

      if (item.why) {
        var w = el('div', 'tox-why');
        w.appendChild(el('b', null, 'ليه يهمك: '));
        w.appendChild(document.createTextNode(item.why));
        card.appendChild(w);
      }

      if (item.source && item.source.url) {
        var a = el('a', 'tox-src', (item.source.label || 'المصدر') + ' ↗');
        a.href = item.source.url;
        a.target = '_blank';
        a.rel = 'noopener';
        card.appendChild(a);
      }
      main.appendChild(card);
    });

    if (data.tip && (data.tip.paragraphs || data.tip.text)) {
      var tip = el('div', 'tox-tip');
      tip.appendChild(el('h3', null, data.tip.title || 'نصيحة اليوم'));
      var paras = data.tip.paragraphs || [data.tip.text];
      paras.forEach(function (p) { if (p) tip.appendChild(el('p', null, p)); });
      main.appendChild(tip);
    }

    if (!(data.items || []).length) {
      main.appendChild(el('div', 'tox-empty', 'اليوم ده مفيش فيه نقط لسه.'));
    }
  }

  function showDay(iso) {
    var main = document.getElementById('day');
    state.current = iso;
    renderChips();
    renderArchive();
    mark(iso);

    if (state.cache[iso]) { renderDay(iso, state.cache[iso]); return; }

    main.innerHTML = '';
    main.appendChild(el('div', 'tox-empty', 'جارٍ التحميل…'));
    getJSON('digests/' + iso + '.json').then(function (data) {
      state.cache[iso] = data;
      if (state.current === iso) {
        renderDay(iso, data);
        renderArchive();
      }
    }).catch(function (err) {
      if (state.current !== iso) return;
      main.innerHTML = '';
      var d = el('div', 'tox-empty',
        'مش لاقي ملف اليوم ' + iso + ' في digests/. لو لسه مضاف، جرّب تحديث الصفحة بعد شوية.');
      main.appendChild(d);
      console.error(err);
    });
  }

  function route() {
    var hash = (location.hash || '').replace(/^#\/?/, '').trim();
    var iso = /^\d{4}-\d{2}-\d{2}$/.test(hash) ? hash : (state.days[0] || null);
    if (!iso) {
      document.getElementById('day').innerHTML = '';
      document.getElementById('day').appendChild(
        el('div', 'tox-empty', 'مفيش أي يوم في digests/index.json لسه.'));
      return;
    }
    if (!state.days.length || state.days.indexOf(iso) === -1) {
      // يوم مش موجود في الفهرس
      showDay(iso);
      return;
    }
    showDay(iso);
  }

  function boot() {
    getJSON(INDEX_URL).then(function (idx) {
      var days = (idx.days || []).slice().sort().reverse();
      state.days = days;
      route();
    }).catch(function (err) {
      document.getElementById('day').innerHTML = '';
      document.getElementById('day').appendChild(
        el('div', 'tox-empty', 'مش لاقي digests/index.json. اتأكد إن الملف موجود في الريبو.'));
      console.error(err);
    });
  }

  window.addEventListener('hashchange', route);
  boot();
})();
