(function () {
  var T = window.PM_TREE, PM = window.PM;
  var NW = 168, NH = 56, CG = 48, RG = 18, PAD = 18, HEAD = 48, M = 24, ROWGAP = 60, SG = 36;
  var ROWS = [['idea'], ['disc'], ['delv'], ['res']];
  var COLORS = { idea: 'var(--c-idea)', disc: 'var(--c-disc)', delv: 'var(--c-delv)', res: 'var(--c-res)' };
  var vp = document.getElementById('vp'), world = document.getElementById('world'), panel = document.getElementById('panel');
  var W = 0, H = 0, s = 1, tx = 0, ty = 0, cur = null, started = false;
  var rowOf = {};

  (function layout() {
    var y = M;
    ROWS.forEach(function (row, ri) {
      var maxR = 0;
      row.forEach(function (sid) {
        var st = PM.stageOf[sid], cols = [];
        rowOf[sid] = ri;
        T.nodes.forEach(function (n) { if (n.stage === sid) (cols[n.col] = cols[n.col] || []).push(n); });
        st.cols = cols;
        cols.forEach(function (c) { maxR = Math.max(maxR, c.length); });
      });
      var h = HEAD + maxR * NH + (maxR - 1) * RG + PAD;
      var x = M;
      row.forEach(function (sid) {
        var st = PM.stageOf[sid], nc = st.cols.length;
        st.x = x; st.y = y; st.h = h; st.w = nc * NW + (nc - 1) * CG + 2 * PAD;
        st.cols.forEach(function (list, ci) {
          var colH = list.length * NH + (list.length - 1) * RG;
          var y0 = y + HEAD + (h - HEAD - PAD - colH) / 2;
          list.forEach(function (n, i) { n.x = x + PAD + ci * (NW + CG); n.y = y0 + i * (NH + RG); });
        });
        x += st.w + SG;
      });
      W = Math.max(W, x - SG);
      y += h + ROWGAP;
    });
    T.stages.forEach(function (st) { st.w = W - M; });
    W += M + 30; H = y - ROWGAP + M;
  })();

  function blocked(n, below) {
    return T.nodes.some(function (m) {
      return m !== n && m.stage === n.stage && m.col === n.col && (below ? m.y > n.y : m.y < n.y);
    });
  }
  function edgePath(a, b) {
    if (a.stage === b.stage) {
      var x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x - 3, y2 = b.y + NH / 2, dx = Math.max(24, (x2 - x1) / 2);
      return 'M' + x1 + ' ' + y1 + 'C' + (x1 + dx) + ' ' + y1 + ',' + (x2 - dx) + ' ' + y2 + ',' + x2 + ' ' + y2;
    }
    var sa = PM.stageOf[a.stage], sb = PM.stageOf[b.stage], yb = sa.y + sa.h, yt = sb.y, d, cx, ex, tail;
    if (blocked(a, true)) {
      cx = a.x + NW + 14;
      d = 'M' + (a.x + NW) + ' ' + (a.y + NH / 2) + 'Q' + cx + ' ' + (a.y + NH / 2) + ',' + cx + ' ' + (a.y + NH / 2 + 14) + 'L' + cx + ' ' + yb;
    } else {
      cx = a.x + NW / 2;
      d = 'M' + cx + ' ' + (a.y + NH) + 'L' + cx + ' ' + yb;
    }
    if (blocked(b, false)) {
      ex = b.x - 14;
      tail = 'L' + ex + ' ' + (b.y + NH / 2 - 14) + 'Q' + ex + ' ' + (b.y + NH / 2) + ',' + (b.x - 3) + ' ' + (b.y + NH / 2);
    } else {
      ex = b.x + NW / 2;
      tail = 'L' + ex + ' ' + (b.y - 3);
    }
    var dy = Math.max(24, (yt - yb) / 2);
    return d + 'C' + cx + ' ' + (yb + dy) + ',' + ex + ' ' + (yt - dy) + ',' + ex + ' ' + yt + tail;
  }

  (function build() {
    var h = '', sv = '<svg width="' + W + '" height="' + H + '"><defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">' +
      '<path d="M1 1L9 5L1 9z" fill="context-stroke"/></marker></defs>';
    T.nodes.forEach(function (n) {
      n.needs.forEach(function (d) {
        var a = PM.byId[d];
        sv += '<path class="edge" marker-end="url(#ah)" data-f="' + d + '" data-t="' + n.id + '" style="--ec:' + COLORS[a.stage] + '" d="' + edgePath(a, n) + '"/>';
      });
    });
    var L = PM.byId.loop, I = PM.stageOf.idea, xr = W - 16, xi = PM.byId.intake.x + NW / 2;
    sv += '<path class="edge loop" marker-end="url(#ah)" data-f="loop" data-t="intake" style="--ec:var(--c-res)" stroke-linejoin="round" d="M' +
      (L.x + NW) + ' ' + (L.y + NH / 2) + 'H' + xr + 'V10H' + xi + 'V' + (I.y - 4) + '"/></svg>';
    T.stages.forEach(function (st) {
      h += '<section class="band" style="left:' + st.x + 'px;top:' + st.y + 'px;width:' + st.w + 'px;height:' + st.h + 'px;--c:' + COLORS[st.id] + '">' +
        '<header><span>0' + st.n + '</span><b>' + st.title + '</b><em>' + st.q + '</em></header></section>';
    });
    h += sv;
    T.nodes.forEach(function (n) {
      h += '<button type="button" class="node' + (n.tm ? '' : ' tm0') + '" data-id="' + n.id + '" style="left:' + n.x + 'px;top:' + n.y + 'px;--c:' + COLORS[n.stage] + '">' +
        '<span class="n-t">' + n.title + '</span><span class="n-m"><i class="ring"></i><span class="n-p"></span></span></button>';
    });
    world.style.width = W + 'px'; world.style.height = H + 'px';
    world.innerHTML = h;
    var chips = '';
    T.stages.forEach(function (st) {
      chips += '<button type="button" class="chip" data-st="' + st.id + '" style="--c:' + COLORS[st.id] + '">' + st.title + '</button>';
    });
    document.getElementById('chips').innerHTML = chips;
  })();

  var nodeEls = {};
  world.querySelectorAll('.node').forEach(function (el) { nodeEls[el.dataset.id] = el; });
  var edgeEls = world.querySelectorAll('.edge');

  function apply(anim) {
    world.classList.toggle('anim', !!anim);
    world.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function topInset(width) {
    // На узком холсте первый ряд должен начинаться ниже кнопок масштаба.
    if (width >= 620) return 0;
    var controls = document.querySelector('.canvas .zoom');
    return controls.offsetTop + controls.offsetHeight;
  }
  function fit(anim) {
    var r = vp.getBoundingClientRect(), inset = topInset(r.width);
    s = clamp(Math.min(r.width / W, (r.height - inset) / H), 0.1, 1);
    tx = (r.width - W * s) / 2; ty = inset + Math.max(0, (r.height - inset - H * s) / 2);
    apply(anim);
  }
  function start() {
    var r = vp.getBoundingClientRect();
    s = clamp(r.width / W, 0.62, 1);
    tx = Math.max(0, (r.width - W * s) / 2); ty = topInset(r.width);
    apply(false);
  }
  function zoomAt(cx, cy, f) {
    var ns = clamp(s * f, Math.min(s, 0.3), 1.8);
    tx = cx - (cx - tx) * ns / s; ty = cy - (cy - ty) * ns / s; s = ns; apply(false);
  }
  function centerOn(x, y) {
    var r = vp.getBoundingClientRect();
    if (s < 0.7) s = 0.85;
    tx = r.width / 2 - x * s; ty = r.height / 2 - y * s; apply(true);
  }

  function setFocus(id) {
    world.classList.toggle('focus', !!id);
    var n = id && PM.byId[id];
    Object.keys(nodeEls).forEach(function (k) {
      var rel = n && (k === id || n.needs.indexOf(k) >= 0 || n.outs.indexOf(k) >= 0 || (id === 'loop' && k === 'intake') || (id === 'intake' && k === 'loop'));
      nodeEls[k].classList.toggle('rel', !!rel);
    });
    edgeEls.forEach(function (e) { e.classList.toggle('on', !!id && (e.dataset.f === id || e.dataset.t === id)); });
  }

  function intro() {
    panel.innerHTML = '<div class="intro"><span class="c-stage">Как читать карту</span><h2>От идеи до результата</h2>' +
      '<p class="c-ess">Четыре слоя — этапы работы над продуктом. Узел — тема, которую нужно понимать. Линия значит: результат одного узла нужен другому.</p>' +
      '<ul><li>Наведи на узел, чтобы увидеть его связи.</li><li>Нажми на узел, чтобы открыть карточку и отметить, что знаешь.</li>' +
      '<li>Двигай карту мышью, масштаб — кнопками или щипком.</li><li>«ПМ» оставляет яркими темы пути проджекта.</li></ul>' +
      '<h3>Статус узла</h3><div class="legend">' +
      '<div class="node" style="position:static;width:auto;height:auto;flex-direction:row;gap:8px;align-items:center"><i class="ring"></i>не начат</div>' +
      '<div class="node s-part" style="position:static;width:auto;height:auto;flex-direction:row;gap:8px;align-items:center"><i class="ring"></i>часть отмечена</div>' +
      '<div class="node s-done" style="position:static;width:auto;height:auto;flex-direction:row;gap:8px;align-items:center"><i class="ring"></i>знаю и есть пример</div></div></div>';
    panel.classList.remove('open');
  }

  function refresh() {
    T.nodes.forEach(function (n) {
      var el = nodeEls[n.id], p = PM.prog(n), st = PM.state(n);
      el.classList.toggle('s-part', st === 'part'); el.classList.toggle('s-done', st === 'done');
      el.querySelector('.n-p').textContent = p.d + '/' + p.t;
    });
    var t = PM.total(PM.tm);
    document.getElementById('tm').setAttribute('aria-pressed', PM.tm);
    document.getElementById('pbar').style.width = (t.t ? 100 * t.d / t.t : 0) + '%';
    document.getElementById('ptxt').textContent = t.d + ' из ' + t.t;
  }

  function select(id, center) {
    if (cur) nodeEls[cur].classList.remove('sel');
    cur = id;
    if (!id) { intro(); setFocus(null); return; }
    var n = PM.byId[id], top = panel.scrollTop;
    nodeEls[id].classList.add('sel');
    panel.innerHTML = PM.card(n);
    panel.classList.add('open');
    panel.scrollTop = center === 'keep' ? top : 0;
    setFocus(id);
    if (center === true) centerOn(n.x + NW / 2, n.y + NH / 2);
  }

  var drag = null, moved = false;
  vp.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty }; moved = false;
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
    moved = true; vp.classList.add('drag');
    tx = drag.tx + dx; ty = drag.ty + dy; apply(false);
  });
  window.addEventListener('pointerup', function () { drag = null; vp.classList.remove('drag'); });
  window.addEventListener('pointercancel', function () { drag = null; vp.classList.remove('drag'); });
  vp.addEventListener('wheel', function (e) {
    e.preventDefault();
    var r = vp.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.01));
    else { tx -= e.deltaX; ty -= e.deltaY; apply(false); }
  }, { passive: false });

  world.addEventListener('click', function (e) {
    if (moved) { moved = false; return; }
    var el = e.target.closest('.node');
    if (el) select(el.dataset.id === cur ? null : el.dataset.id);
  });
  world.addEventListener('mouseover', function (e) {
    var el = e.target.closest('.node'); if (el && !drag) setFocus(el.dataset.id);
  });
  world.addEventListener('mouseout', function (e) {
    if (e.target.closest('.node')) setFocus(cur);
  });
  world.addEventListener('focusin', function (e) {
    var el = e.target.closest('.node'); if (el) setFocus(el.dataset.id);
  });

  panel.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act],[data-go]');
    if (!b) return;
    if (b.dataset.go) { select(b.dataset.go, true); return; }
    var a = b.dataset.act;
    if (a === 'close') { select(null); return; }
    if (a === 'k' || a === 'e') PM.toggle(a, cur);
    if (a === 'c') PM.toggle('c', cur + ':' + b.dataset.i);
    PM.refreshAll(); select(cur, 'keep');
  });

  document.getElementById('chips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-st]'); if (!b) return;
    var st = PM.stageOf[b.dataset.st];
    centerOn(st.x + st.w / 2, st.y + st.h / 2);
  });
  document.getElementById('tm').addEventListener('click', function () {
    PM.setTm(!PM.tm);
  });
  function vc() { var r = vp.getBoundingClientRect(); return [r.width / 2, r.height / 2]; }
  document.getElementById('zin').addEventListener('click', function () { var c = vc(); zoomAt(c[0], c[1], 1.25); });
  document.getElementById('zout').addEventListener('click', function () { var c = vc(); zoomAt(c[0], c[1], 0.8); });
  document.getElementById('zfit').addEventListener('click', function () { fit(true); });

  PM.views.push(refresh);
  PM.showGraph = function () { if (!started) { started = true; start(); } };
  PM.selectGraph = function (id) { if (PM.byId[id]) select(id, true); };
  intro(); refresh();
})();
