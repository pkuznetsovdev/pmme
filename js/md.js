(function () {
  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function inline(s) {
    return esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }
  function cells(line) {
    var t = line.trim().replace(/^\|/, '').replace(/\|$/, ''), out = [], cur = '';
    for (var i = 0; i < t.length; i++) {
      if (t[i] === '\\' && t[i + 1] === '|') { cur += '|'; i++; }
      else if (t[i] === '|') { out.push(cur); cur = ''; }
      else cur += t[i];
    }
    out.push(cur);
    return out.map(function (c) { return inline(c.trim()); });
  }
  var UL = /^\s*[-*]\s+/, OL = /^\s*\d+\.\s+/, H = /^(#{1,4})\s+(.*)$/, SEP = /^\|?\s*:?-{3,}/;
  function isBlock(l) { return !l.trim() || H.test(l) || l.charAt(0) === '|' || UL.test(l) || OL.test(l); }

  function render(md) {
    var L = md.replace(/\r/g, '').split('\n'), h = '', i = 0, m, tag, re;
    while (i < L.length) {
      var l = L[i];
      if (!l.trim()) { i++; continue; }
      if ((m = l.match(H))) { h += '<h' + m[1].length + '>' + inline(m[2].trim()) + '</h' + m[1].length + '>'; i++; continue; }
      if (l.charAt(0) === '|') {
        var rows = [];
        while (i < L.length && L[i].charAt(0) === '|') { rows.push(L[i]); i++; }
        h += '<div class="md-table"><table><thead><tr>' + cells(rows[0]).map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>';
        rows.slice(1).forEach(function (r) {
          if (SEP.test(r)) return;
          h += '<tr>' + cells(r).map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>';
        });
        h += '</tbody></table></div>';
        continue;
      }
      if (UL.test(l) || OL.test(l)) {
        tag = UL.test(l) ? 'ul' : 'ol'; re = tag === 'ul' ? UL : OL;
        h += '<' + tag + '>';
        while (i < L.length && re.test(L[i])) { h += '<li>' + inline(L[i].replace(re, '')) + '</li>'; i++; }
        h += '</' + tag + '>';
        continue;
      }
      var p = [];
      while (i < L.length && !isBlock(L[i])) { p.push(L[i].trim()); i++; }
      h += '<p>' + inline(p.join(' ')) + '</p>';
    }
    return h;
  }

  window.PM_MD = { render: render, esc: esc };
})();
