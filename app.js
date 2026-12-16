/* الديجست الطبي — الصفحة الرئيسية: قايمة الأقسام */
(function () {
  'use strict';
  var MD = window.MD;
  var SPEC_URL = 'digests/specialties.json';
  var INDEX_URL = 'digests/index.json';
  var DAY_URL = function (iso) { return 'digests/' + iso + '.json'; };

  var state = { specs: [], days: [], byDay: {} };

  /* one page per specialty: /specialty/<id>.html, with a generic fallback
     so a specialty added without its own page still works */
  function linkFor(spec, hasPage) {
    var q = MD.langQuery();
    var base = hasPage
      ? 'specialty/' + spec.id + '.html'
      : 'specialty.html?s=' + encodeURIComponent(spec.id);
    return q ? base + (base.indexOf('?') === -1 ? '?' : '&') + 'lang=' + q : base;
  }

  function hasPage(id) {
    return fetch('specialty/' + id + '.html', { method: 'HEAD' })
      .then(function (r) { return r.ok; })
      .catch(function () { return false; });
  }

  function daysFor(id) {
    return state.days.filter(function (iso) {
      var d = state.byDay[iso];
      return d && d.items && d.items[id] && d.items[id].length;
    });
  }
  function itemsFor(id) {
    var n = 0;
    daysFor(id).forEach(function (iso) { n += state.byDay[iso].items[id].length; });
    return n;
  }

  function row(spec, page) {
    var days = daysFor(spec.id);
    var a = MD.el('a', 'spec-row');
    a.href = page;
    MD.applyJewel(a, spec.accent);

    var icon = MD.el('span', 'spec-icon');
    icon.appendChild(MD.iconEl(spec).firstChild || MD.el('span', 'emoji', spec.icon || '◆'));
    a.appendChild(icon);

    var text = MD.el('div', 'spec-text');
    text.appendChild(MD.el('span', 'spec-name', MD.pick(spec.name) || spec.id));
    var sub = MD.el('span', 'spec-sub');
    if (days.length) sub.textContent = MD.daysLabel(days.length) + ' · ' + MD.itemsLabel(itemsFor(spec.id));
    else { sub.textContent = MD.t().empty; sub.classList.add('is-empty'); }
    text.appendChild(sub);
    a.appendChild(text);
    a.appendChild(MD.chev());
    return a;
  }

  function renderTip() {
    var box = document.getElementById('tip');
    var iso = state.days.filter(function (d) {
      return state.byDay[d] && state.byDay[d].tip;
    })[0];
    var tip = iso ? state.byDay[iso].tip : null;
    box.innerHTML = '';
    if (!tip) { box.hidden = true; return; }

    var s = MD.t();
    box.appendChild(MD.el('span', 'tip-kicker', s.tipKicker));
    var title = MD.pick(tip.title) || '';
    if (title.indexOf(s.tipKicker) === 0) title = title.slice(s.tipKicker.length).replace(/^[\s\u00b7:\-\u2013\u2014]+/, '');
    if (title) box.appendChild(MD.el('h2', null, title));
    (tip.paragraphs || []).forEach(function (p) {
      var txt = MD.pick(p);
      if (txt) box.appendChild(MD.el('p', null, txt));
    });
    box.appendChild(MD.el('div', 'tip-from', s.tipFrom + ' ' + MD.dayLabel(iso)));
    box.hidden = false;
  }

  function render() {
    MD.paintHeader({});
    document.title = MD.t().title;
    var list = document.getElementById('list');
    list.innerHTML = '';
    if (!state.specs.length) {
      list.appendChild(MD.el('div', 'state-box', MD.t().err));
      return;
    }
    var rows = state.specs.map(function (spec) {
      var a = row(spec, linkFor(spec, true));
      list.appendChild(a);
      return { spec: spec, node: a };
    });
    /* point the row at the generic page if this specialty has no page of its own */
    rows.forEach(function (r) {
      hasPage(r.spec.id).then(function (ok) {
        if (!ok) r.node.href = linkFor(r.spec, false);
      });
    });
    renderTip();
  }

  function boot() {
    MD.readStoredLang();
    document.getElementById('langBtn').addEventListener('click', function () {
      MD.setLang(MD.lang() === 'ar' ? 'en' : 'ar');
      render();
    });

    Promise.all([MD.getJSON(MD.bust(SPEC_URL)), MD.getJSON(MD.bust(INDEX_URL))])
      .then(function (res) {
        state.specs = (res[0] && res[0].specialties) || [];
        var idx = res[1] || {};
        state.days = (idx.days || []).slice().sort().reverse();
        return Promise.all(state.days.map(function (iso) {
          return MD.getJSON(DAY_URL(iso))
            .then(function (d) { return { iso: iso, data: d }; })
            .catch(function () { return { iso: iso, data: null }; });
        }));
      })
      .then(function (days) {
        (days || []).forEach(function (d) { if (d && d.data) state.byDay[d.iso] = d.data; });
        render();
      })
      .catch(function (err) {
        console.error(err);
        var list = document.getElementById('list');
        list.innerHTML = '';
        list.appendChild(MD.el('div', 'state-box', MD.t().err));
      });
  }

  boot();
})();
