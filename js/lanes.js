(function () {
  var T = window.PM_TREE, PM = window.PM;
  var LANES = [
    { id: 'value', title: 'Ценность', sub: 'зачем', ids: ['goal', 'intake', 'hypo', 'metric', 'prio', 'bcase', 'gate', 'meas', 'loop'] },
    { id: 'scope', title: 'Объём', sub: 'что', ids: ['reqs', 'scope', 'tick', 'chng', 'qual', 'launch'] },
    { id: 'plan', title: 'План', sub: 'как и когда', ids: ['chart', 'method', 'est', 'risk', 'sched', 'track', 'close'] },
    { id: 'people', title: 'Люди', sub: 'кто и с кем', ids: ['stake', 'comm', 'retro'] }
  ];
  var plan = document.getElementById('plan'), panel = document.getElementById('l-panel');
  var cur = null, els = {};

  (function build() {
    var h = '<div class="corner">Гейты:</div>';
    T.stages.forEach(function (st, i) {
      h += '<div class="ph"><b>' + st.title + '</b><em>' + st.q + '</em>' +
        (i < 3 ? '<i class="gate"><span>' + (i + 1) + '</span></i>' : '') + '</div>';
    });
    LANES.forEach(function (ln) {
      h += '<div class="lane-l"><b>' + ln.title + '</b><em>' + ln.sub + '</em></div>';
      T.stages.forEach(function (st, i) {
        h += '<div class="cell' + (i === 3 ? ' last' : '') + '">';
        ln.ids.forEach(function (id) {
          var n = PM.byId[id];
          if (n.stage !== st.id) return;
          h += '<button type="button" class="chev' + (n.tm ? '' : ' tm0') + '" data-id="' + id + '"><b>' + n.title + '</b><small></small></button>';
        });
        h += '</div>';
      });
    });
    h += '<div class="note"><span><b>◆ 1</b> стоит ли проверять идею</span><span><b>◆ 2</b> go / kill: делаем или нет</span>' +
      '<span><b>◆ 3</b> go / no-go перед запуском</span>' +
      '<span><i class="key"></i>не начато</span><span><i class="key p"></i>часть отмечена</span><span><i class="key d"></i>знаю и есть пример</span></div>';
    plan.innerHTML = h;
    plan.querySelectorAll('.chev').forEach(function (el) { els[el.dataset.id] = el; });
  })();

  function intro() {
    panel.innerHTML = '<div class="intro"><span class="c-stage">Как читать карту</span><h2>От идеи до результата</h2>' +
      '<p>Этапы идут слева направо. Ромб между этапами — гейт: точка, где решают, идти ли дальше. Дорожка показывает, о чём тема: ценность, объём, план или люди.</p>' +
      '<ul><li>Нажми на блок, чтобы открыть карточку темы.</li><li>В карточке отметь, что знаешь и на что есть пример из опыта.</li>' +
      '<li>Пустая клетка значит, что на этом этапе в дорожке нет работы.</li><li>«ПМ» оставляет яркими темы пути проджекта.</li></ul></div>';
  }
  function refresh() {
    T.nodes.forEach(function (n) {
      var el = els[n.id], p = PM.prog(n), st = PM.state(n);
      el.classList.toggle('s-part', st === 'part'); el.classList.toggle('s-done', st === 'done');
      el.querySelector('small').textContent = p.d + ' из ' + p.t;
    });
  }
  function select(id, mode) {
    if (cur) els[cur].classList.remove('sel');
    cur = id;
    if (!id) { intro(); return; }
    var top = panel.scrollTop;
    els[id].classList.add('sel');
    panel.innerHTML = PM.card(PM.byId[id]);
    panel.scrollTop = mode === 'keep' ? top : 0;
    if (mode === 'go') els[id].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }

  plan.addEventListener('click', function (e) {
    var el = e.target.closest('.chev');
    if (el) select(el.dataset.id === cur ? null : el.dataset.id);
  });
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act],[data-go]');
    if (!b) return;
    if (b.dataset.go) { select(b.dataset.go, 'go'); return; }
    var a = b.dataset.act;
    if (a === 'close') { select(null); return; }
    if (a === 'k' || a === 'e') PM.toggle(a, cur);
    if (a === 'c') PM.toggle('c', cur + ':' + b.dataset.i);
    PM.refreshAll(); select(cur, 'keep');
  });

  PM.views.push(refresh);
  intro(); refresh();
})();
