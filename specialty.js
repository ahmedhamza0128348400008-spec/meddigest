/* الديجست الطبي — صفحة قسم: تواريخ القسم، وكل تاريخ بيفتح نقط يومه */
(function () {
  'use strict';
  var MD = window.MD;
  var CFG = window.MEDDIGEST || {};
  var BASE = CFG.base || '';            /* '' على الصفحة العامة، '../' في specialty/<id>.html */
  var INDEX_URL = BASE + 'digests/index.json';
  var SPEC_URL = BASE + 'digests/specialties.json';
  var DAY_URL = function (iso) { return BASE + 'digests/' + iso + '.json'; };
  var ROOT = BASE === '' ? 'index.html' : BASE + 'index.html';

  var state = { id: '', spec: null, specs: [], days: [], byDay: {}, day: null };

  function isoOK(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v || ''); }

  function urlFor(iso) {
    var p = new URLSearchParams();
    if (iso) p.set('d', iso);
    if (MD.langQuery()) p.set('lang', 'en');
    var q = p.toString();
    return location.pathname + (q ? '?' + q : '');
  }

  function daysFor(id) {
    return state.days.filter(function (iso) {
      var d = state.byDay[iso];
      return d && d.items && d.items[id] && d.items[id].length;
    });
  }
  function itemsFor(iso, id) {
    var d = state.byDay[iso];
    var items = d && d.items && d.items[id];
    return items && items.length ? items : null;
  }

  function backLink(label, onClick) {
    var n;
    if (onClick) {
      n = MD.el('button', 'back');
      n.type = 'button';
      n.addEventListener('click', onClick);
    } else {
      n = MD.el('a', 'back');
      n.href = ROOT + (MD.langQuery() ? '?lang=' + MD.langQuery() : '');
    }
    n.insertBefore(MD.arrowBack(), n.firstChild);
    n.appendChild(MD.el('span', null, label));
    return n;
  }

  function hero() {
    var box = MD.el('div', 'hero');
    var inner = MD.el('div', 'hero-in');
    var icon = MD.el('span', 'hero-icon');
    icon.appendChild(MD.iconEl(state.spec).firstChild || MD.el('span', 'emoji', state.spec.icon || '◆'));
    inner.appendChild(icon);

    var txt = MD.el('div');
    txt.appendChild(MD.el('h2', 'hero-name', MD.pick(state.spec.name) || state.id));
    var days = daysFor(state.id);
    var count = 0;
    days.forEach(function (iso) { count += itemsFor(iso, state.id).length; });
    txt.appendChild(MD.el('p', 'hero-sub', days.length
      ? MD.daysLabel(days.length) + ' · ' + MD.itemsLabel(count)
      : MD.t().empty));
    inner.appendChild(txt);
    box.appendChild(inner);
    return box;
  }

  function dateCard(iso) {
    var a = MD.el('a', 'date-card');
    a.href = urlFor(iso);
    a.appendChild(MD.el('span', 'dc-day', MD.num(MD.parseISO(iso).getDate())));
    a.appendChild(MD.el('span', 'dc-month', MD.monthLabel(iso)));
    a.appendChild(MD.el('span', 'dc-wd', MD.weekday(iso)));
    a.appendChild(MD.el('span', 'dc-count', MD.itemsLabel(itemsFor(iso, state.id).length)));
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      openDay(iso);
    });
    return a;
  }

  function itemCard(item, i) {
    var card = MD.el('article', 'item');
    var top = MD.el('div', 'item-top');
    top.appendChild(MD.el('span', 'item-num', MD.num(i + 1)));
    top.appendChild(MD.el('h3', null, MD.pick(item.title)));
    card.appendChild(top);

    var meta = MD.pick(item.meta);
    if (meta) card.appendChild(MD.el('p', 'item-meta', meta));

    (item.blocks || []).forEach(function (b) {
      var wrap = MD.el('div', 'block');
      var label = MD.pick(b.label);
      if (label) wrap.appendChild(MD.el('span', 'bl-label', label));
      wrap.appendChild(MD.el('p', null, MD.pick(b.text)));
      card.appendChild(wrap);
    });

    var why = MD.pick(item.why);
    if (why) {
      var w = MD.el('div', 'why');
      w.appendChild(MD.el('span', 'why-label', MD.t().why));
      w.appendChild(MD.el('p', null, why));
      card.appendChild(w);
    }

    var rb = roundBlock(item);
    if (rb) card.appendChild(rb);

    if (item.source && item.source.url) {
      var a = MD.el('a', 'src', (MD.pick(item.source.label) || MD.t().source) + ' ↗');
      a.href = item.source.url;
      a.target = '_blank';
      a.rel = 'noopener';
      card.appendChild(a);
    }
    return card;
  }


  /* بلوك «اشرحلي زي الراوند»: شرح عميق مقفول، بيتفتح باللمس (عربي بس) */
  function roundBlock(item) {
    var r = item && item.round;
    if (!r || MD.lang() !== 'ar') return null;
    var d = MD.el('details', 'rnd');
    var s = MD.el('summary');
    s.appendChild(MD.el('span', 'rnd-lab', r.title || 'اشرحلي زي الراوند'));
    d.appendChild(s);
    var body = MD.el('div', 'rnd-body');
    (r.parts || []).forEach(function (part) {
      var w = MD.el('div', 'rnd-part');
      if (part.h) w.appendChild(MD.el('p', 'rnd-h', part.h));
      var ps = part.p;
      if (typeof ps === 'string') ps = [ps];
      (ps || []).forEach(function (t) { if (t) w.appendChild(MD.el('p', null, t)); });
      body.appendChild(w);
    });
    if (r.foot) body.appendChild(MD.el('p', 'rnd-foot', r.foot));
    d.appendChild(body);
    return d;
  }

  function tipBox(iso) {
    var tip = state.byDay[iso] && state.byDay[iso].tip;
    if (!tip) return null;
    var s = MD.t();
    var box = MD.el('section', 'tip');
    box.appendChild(MD.el('span', 'tip-kicker', s.tipKicker));
    var title = MD.pick(tip.title) || '';
    if (title.indexOf(s.tipKicker) === 0) title = title.slice(s.tipKicker.length).replace(/^[\s\u00b7:\-\u2013\u2014]+/, '');
    if (title) box.appendChild(MD.el('h2', null, title));
    (tip.paragraphs || []).forEach(function (p) {
      var txt = MD.pick(p);
      if (txt) box.appendChild(MD.el('p', null, txt));
    });
    box.appendChild(MD.el('div', 'tip-from', s.tipFrom + ' ' + MD.dayLabel(iso)));
    return box;
  }

  function app() { return document.getElementById('app'); }
  function clear() { app().innerHTML = ''; }

  function name() { return MD.pick(state.spec && state.spec.name) || state.id; }

  function render() {
    MD.paintHeader({});
    document.documentElement.style.setProperty('--jewel', state.spec.accent || '#c9a86a');
    MD.applyJewel(document.documentElement, state.spec.accent);
    document.querySelector('meta[name="theme-color"]').setAttribute('content', '#070a0f');
    clear();
    if (state.day) renderDay(state.day); else renderDates();
  }

  function renderDates() {
    document.title = name() + ' · ' + MD.t().title;
    var node = app();
    node.appendChild(backLink(MD.t().back, null));
    node.appendChild(hero());

    var days = daysFor(state.id);
    if (!days.length) {
      node.appendChild(MD.el('div', 'state-box', MD.t().empty));
      return;
    }
    var grid = MD.el('div', 'dates');
    days.forEach(function (iso) { grid.appendChild(dateCard(iso)); });
    node.appendChild(grid);
  }

  function renderDay(iso) {
    var items = itemsFor(iso, state.id);
    var node = app();
    node.appendChild(backLink(MD.t().backDates, closeDay));

    if (!items) {
      document.title = name() + ' · ' + MD.t().title;
      node.appendChild(MD.el('div', 'state-box', MD.t().err));
      return;
    }
    document.title = MD.dayLabel(iso) + ' · ' + name();

    var head = MD.el('div', 'day-head');
    head.appendChild(MD.el('h2', 'day-title', MD.fullDate(iso)));
    head.appendChild(MD.el('span', 'day-badge', MD.itemsLabel(items.length)));
    node.appendChild(head);

    items.forEach(function (item, i) { node.appendChild(itemCard(item, i)); });
    var tip = tipBox(iso);
    if (tip) node.appendChild(tip);
  }

  function openDay(iso) {
    if (!itemsFor(iso, state.id)) return;
    state.day = iso;
    history.pushState({ md: 'day', d: iso }, '', urlFor(iso));
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeDay() {
    if (history.state && history.state.md === 'day') { history.back(); return; }
    state.day = null;
    render();
  }

  window.addEventListener('popstate', function (e) {
    var d = e.state && e.state.d;
    state.day = isoOK(d) && itemsFor(d, state.id) ? d : null;
    render();
  });

  function fail(text) {
    clear();
    var node = app();
    node.appendChild(backLink(MD.t().back, null));
    node.appendChild(MD.el('div', 'state-box', text));
  }

  function boot() {
    MD.readStoredLang();
    var params = new URLSearchParams(location.search);
    state.id = CFG.spec || params.get('s') || '';

    document.getElementById('langBtn').addEventListener('click', function () {
      MD.setLang(MD.lang() === 'ar' ? 'en' : 'ar');
      history.replaceState(history.state, '', urlFor(state.day));
      if (state.spec) render();
      else boot2();
    });

    /* a real list entry sits under every day view, so Back always lands on the dates */
    var initial = params.get('d');
    if (!isoOK(initial)) initial = null;
    history.replaceState({ md: 'list' }, '', urlFor(null));
    if (initial) history.pushState({ md: 'day', d: initial }, '', urlFor(initial));

    Promise.all([MD.getJSON(MD.bust(SPEC_URL)), MD.getJSON(MD.bust(INDEX_URL))])
      .then(function (res) {
        state.specs = (res[0] && res[0].specialties) || [];
        var idx = res[1] || {};
        state.days = (idx.days || []).slice().sort().reverse();
        state.spec = state.specs.filter(function (s) { return s.id === state.id; })[0] || null;
        if (!state.spec) throw new Error('unknown specialty: ' + state.id);
        return Promise.all(state.days.map(function (iso) {
          return MD.getJSON(DAY_URL(iso))
            .then(function (d) { return { iso: iso, data: d }; })
            .catch(function () { return { iso: iso, data: null }; });
        }));
      })
      .then(function (days) {
        (days || []).forEach(function (d) { if (d && d.data) state.byDay[d.iso] = d.data; });
        state.day = (initial && itemsFor(initial, state.id)) ? initial : null;
        render();
      })
      .catch(function (err) {
        console.error(err);
        fail(state.spec === null && state.id ? MD.t().notFound : MD.t().err);
      });
  }

  /* re-run the load after a language switch that happened before data arrived */
  function boot2() {
    MD.paintHeader({});
    clear();
    app().appendChild(MD.el('div', 'state-box', MD.t().loading));
  }

  boot();
})();
