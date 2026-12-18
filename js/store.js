(function () {
  var KEY = 'pm-tree-v1';
  var T = window.PM_TREE;
  var DOCS = (window.PM_DOCS || {}).nodes || {};
  var st = { k: {}, e: {}, c: {} };
  try {
    var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && raw.k && raw.e && raw.c) st = raw;
  } catch (_) {}

  var byId = {}, stageOf = {};
  T.stages.forEach(function (s) { stageOf[s.id] = s; });
  T.nodes.forEach(function (n) { byId[n.id] = n; n.outs = []; });
  T.nodes.forEach(function (n) { n.needs.forEach(function (d) { byId[d].outs.push(n.id); }); });

  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (_) {} }
  function has(t, id) { return !!st[t][id]; }
  function toggle(t, id) { if (st[t][id]) delete st[t][id]; else st[t][id] = 1; save(); }
  function prog(n) {
    var d = 0, t = 2 + n.kids.length;
    if (st.k[n.id]) d++;
    if (st.e[n.id]) d++;
    n.kids.forEach(function (_, i) { if (st.c[n.id + ':' + i]) d++; });
    return { d: d, t: t };
  }
  function total(onlyTm) {
    var d = 0, t = 0;
    T.nodes.forEach(function (n) {
      if (onlyTm && !n.tm) return;
      var p = prog(n); d += p.d; t += p.t;
    });
    return { d: d, t: t };
  }
  function state(n) { var p = prog(n); return p.d === 0 ? 'none' : p.d === p.t ? 'done' : 'part'; }
  function links(ids) {
    return ids.map(function (id) {
      return '<button type="button" class="c-link" data-go="' + id + '">' + byId[id].title + '</button>';
    }).join('');
  }
  function card(n) {
    var s = stageOf[n.stage], p = prog(n);
    var h = '<div class="c-top"><span class="c-stage">Этап ' + s.n + ' · ' + s.title + '</span>' +
      '<button type="button" class="c-close" data-act="close" aria-label="Закрыть карточку">×</button></div>' +
      '<h2>' + n.title + '</h2>' +
      '<p class="c-ess">' + n.essence + '</p>' +
      '<div class="c-gb"><div class="c-good"><b>Хорошо</b><p>' + n.good + '</p></div>' +
      '<div class="c-bad"><b>Плохо</b><p>' + n.bad + '</p></div></div>' +
      '<div class="c-ask"><b>Вопрос на встрече</b><p>' + n.ask + '</p></div>' +
      (DOCS[n.id] ? '<a class="c-doc" href="#docs-' + n.id + '">Документация<span aria-hidden="true">→</span></a>' : '') +
      '<div class="c-checks">' +
      '<button type="button" data-act="k" aria-pressed="' + has('k', n.id) + '"><i></i>Знаю</button>' +
      '<button type="button" data-act="e" aria-pressed="' + has('e', n.id) + '"><i></i>Есть пример из опыта</button></div>' +
      '<h3>Что знать внутри <span>' + p.d + ' из ' + p.t + '</span></h3><ul class="c-kids">';
    n.kids.forEach(function (k, i) {
      h += '<li><button type="button" data-act="c" data-i="' + i + '" aria-pressed="' + has('c', n.id + ':' + i) + '">' +
        '<i></i><span><b>' + k[0] + '</b><em>' + k[1] + '</em></span></button></li>';
    });
    h += '</ul>';
    if (n.needs.length) h += '<h3>Нужно на входе</h3><div class="c-links">' + links(n.needs) + '</div>';
    if (n.outs.length) h += '<h3>Даёт результат для</h3><div class="c-links">' + links(n.outs) + '</div>';
    if (n.id === 'loop') h += '<h3>Цикл</h3><div class="c-links">' + links(['intake']) + '</div>';
    return h;
  }

  window.PM = { tm: false, views: [], refreshAll: function () { this.views.forEach(function (f) { f(); }); },
    setTm: function (v) { this.tm = v; document.body.classList.toggle('tm', v); this.refreshAll(); },
    byId: byId, stageOf: stageOf, has: has, toggle: toggle, prog: prog, total: total, state: state, card: card };
})();
