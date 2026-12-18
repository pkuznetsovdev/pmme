(function () {
  var T = window.PM_TREE, PM = window.PM, MD = window.PM_MD;
  var D = window.PM_DOCS || { general: [], nodes: {} };
  var COLORS = { idea: 'var(--c-idea)', disc: 'var(--c-disc)', delv: 'var(--c-delv)', res: 'var(--c-res)' };
  var KEY = 'pm-tree-doc';
  var side = document.getElementById('d-side'), body = document.getElementById('d-body');
  var list = [], byId = {}, links = {}, cur = null;

  function split(title) {
    var i = title.indexOf(': ');
    if (i < 0) return { name: title, sub: '' };
    var sub = title.slice(i + 2);
    return { name: title.slice(0, i), sub: sub.charAt(0).toUpperCase() + sub.slice(1) };
  }
  function add(d) { d.t = split(d.title); byId[d.id] = d; list.push(d); }

  D.general.forEach(function (g) { add({ id: g.id, title: g.title, md: g.md, node: null }); });
  T.stages.forEach(function (st) {
    T.nodes.forEach(function (n) {
      var d = D.nodes[n.id];
      if (n.stage === st.id && d) add({ id: n.id, title: d.title, md: d.md, node: n });
    });
  });

  function link(d) {
    return '<a href="#docs-' + d.id + '" data-doc="' + d.id + '"><span>' + MD.esc(d.node ? d.node.title : d.t.name) + '</span>' +
      (d.node ? '<i class="ring"></i>' : '') + '</a>';
  }

  (function build() {
    var h = '<div class="d-sec"><span class="d-cap">Общее</span>';
    list.forEach(function (d) { if (!d.node) h += link(d); });
    h += '</div><span class="d-cap">Этапы</span>';
    T.stages.forEach(function (st) {
      var items = list.filter(function (d) { return d.node && d.node.stage === st.id; });
      if (!items.length) return;
      h += '<details class="d-st" data-st="' + st.id + '" style="--c:' + COLORS[st.id] + '"><summary><span>0' + st.n + '</span><b>' + st.title + '</b><em>' + items.length + '</em></summary>' +
        items.map(link).join('') + '</details>';
    });
    side.innerHTML = h;
    side.querySelectorAll('a[data-doc]').forEach(function (a) { links[a.dataset.doc] = a; });
  })();

  function nav(d, dir) {
    if (!d) return '<span></span>';
    return '<a class="' + (dir > 0 ? 'next' : 'prev') + '" href="#docs-' + d.id + '"><small>' + (dir > 0 ? 'Дальше' : 'Назад') + '</small>' +
      MD.esc(d.node ? d.node.title : d.t.name) + '</a>';
  }

  function show(id) {
    if (!list.length) { body.innerHTML = '<article class="d-art"><p>Документов нет. Положи .md в папку docs и запусти node build-docs.js.</p></article>'; return; }
    if (!byId[id]) { try { id = localStorage.getItem(KEY); } catch (_) {} }
    if (!byId[id]) id = list[0].id;
    var d = byId[id], i = list.indexOf(d), st = d.node && PM.stageOf[d.node.stage];
    if (cur && links[cur]) links[cur].removeAttribute('aria-current');
    cur = id;
    links[id].setAttribute('aria-current', 'page');
    var box = links[id].closest('details');
    if (box) box.open = true;
    links[id].scrollIntoView({ block: 'nearest' });

    body.style.setProperty('--c', st ? COLORS[st.id] : 'var(--muted)');
    body.innerHTML = '<article class="d-art"><header class="d-head">' +
      '<div class="d-meta"><span class="c-stage">' + (st ? 'Этап ' + st.n + ' · ' + st.title : 'Общее') + '</span>' +
      (d.node ? '<a class="d-map" href="#graph-' + d.id + '">Открыть на карте</a>' : '') + '</div>' +
      '<h1>' + MD.esc(d.t.name) + '</h1>' + (d.t.sub ? '<p class="d-sub">' + MD.esc(d.t.sub) + '</p>' : '') + '</header>' +
      '<div class="md">' + MD.render(d.md) + '</div>' +
      '<nav class="d-nav">' + nav(list[i - 1], -1) + nav(list[i + 1], 1) + '</nav></article>';

    // «Что пригодится» — итог страницы, выделяем блоком
    body.querySelectorAll('.md h2').forEach(function (h2) {
      if (h2.textContent.trim().indexOf('Что пригодится') !== 0) return;
      var sec = document.createElement('section'), n = h2.nextSibling, next;
      sec.className = 'd-take';
      h2.parentNode.insertBefore(sec, h2);
      sec.appendChild(h2);
      while (n && n.nodeName !== 'H2') { next = n.nextSibling; sec.appendChild(n); n = next; }
    });
    body.scrollTop = 0;
    try { localStorage.setItem(KEY, id); } catch (_) {}
  }

  function refresh() {
    list.forEach(function (d) {
      if (!d.node) return;
      var s = PM.state(d.node);
      links[d.id].classList.toggle('s-part', s === 'part');
      links[d.id].classList.toggle('s-done', s === 'done');
    });
  }

  PM.views.push(refresh);
  PM.showDoc = show;
  refresh();
})();
