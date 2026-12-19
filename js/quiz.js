(function () {
  'use strict';

  const key = 'pm-quiz-v1';
  const bank = new Map(window.PM_QUESTIONS.map(q => [q.id, q]));
  const titles = new Map(window.PM_DOCS.general.map(d => [d.id, d.title.split(':')[0]]));
  const view = document.getElementById('v-quiz');
  const body = document.getElementById('q-body');
  const warning = document.getElementById('q-warning');
  const progress = document.getElementById('q-progress');
  const grid = progress.querySelector('.q-grid');
  const preview = progress.querySelector('.q-preview');
  const labels = { known: 'Знаю', repeat: 'Повторить', pending: 'Без ответа' };
  const esc = window.PM_MD.esc;
  let session;
  let sourceOpen = false;

  function shuffle(items) {
    const copy = Array.from(items);
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function questionState() {
    return { options: shuffle([0, 1, 2, 3]), choice: null, error: false };
  }

  function start(ids, mode, practice = false) {
    return { order: shuffle(ids), index: 0, mode, practice, results: {}, review: [], states: {} };
  }

  function validState(c) {
    return Array.isArray(c?.options) && c.options.slice().sort().join() === '0,1,2,3' &&
      (c.choice === null || c.options.includes(c.choice));
  }

  function restore() {
    try {
      const s = JSON.parse(localStorage.getItem(key));
      if (s && ['cards', 'test'].includes(s.mode) &&
          Array.isArray(s.order) && s.order.length && s.order.every(id => bank.has(id)) &&
          new Set(s.order).size === s.order.length && Number.isInteger(s.index) &&
          s.index >= 0 && s.index <= s.order.length &&
          Array.isArray(s.review) && s.review.every(id => s.order.includes(id)) &&
          s.results && Object.keys(s.results).every(id => s.order.includes(id) && typeof s.results[id] === 'boolean')) {
        // До появления навигации хранились варианты только текущего вопроса.
        if (!s.states && validState(s.current)) {
          const { options, choice, error } = s.current;
          s.states = {};
          if (s.index < s.order.length) s.states[s.order[s.index]] = { options, choice, error };
          delete s.current;
        }
        if (!s.states || !Object.values(s.states).every(validState)) return start(bank.keys(), s.mode);
        return s;
      }
    } catch (_) { /* Нет доступа к хранилищу или данные повреждены. */ }
    return start(bank.keys(), 'cards');
  }

  function status(id) {
    if (session.results[id] === true) return 'known';
    if (session.results[id] === false || session.review.includes(id)) return 'repeat';
    return 'pending';
  }

  function progressButton(label) {
    return '<button type="button" class="q-meta" data-action="progress" aria-haspopup="dialog" aria-controls="q-progress">' +
      '<span>' + label + '</span><span class="q-open"><i aria-hidden="true"></i>Прогресс</span></button>';
  }

  function showPreview(index) {
    const id = session.order[index];
    if (!id) {
      preview.textContent = 'Выберите номер, чтобы открыть вопрос.';
      return;
    }
    preview.innerHTML = '<b>№ ' + (index + 1) + ' · ' + labels[status(id)] + '</b>' + esc(bank.get(id).question);
  }

  function openProgress() {
    const totals = { known: 0, repeat: 0, pending: 0 };
    grid.innerHTML = session.order.map((id, i) => {
      const state = status(id);
      totals[state]++;
      const current = session.index === i ? ' aria-current="step"' : '';
      const name = 'Вопрос ' + (i + 1) + '. ' + labels[state] + '. ' + bank.get(id).question;
      return '<button type="button" data-index="' + i + '" class="' + state + '" aria-label="' +
        esc(name) + '"' + current + '>' + String(i + 1).padStart(2, '0') + '</button>';
    }).join('');
    progress.querySelector('.q-totals').innerHTML = Object.keys(labels).map(state =>
      '<span class="' + state + '"><i aria-hidden="true"></i>' + labels[state] + ' <b>' + totals[state] + '</b></span>'
    ).join('');
    showPreview(session.index);
    progress.showModal();
    grid.scrollTop = 0;
    grid.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }

  function previewTarget(e) {
    if (e.target.matches('button')) showPreview(Number(e.target.dataset.index));
  }
  grid.addEventListener('mouseover', previewTarget);
  grid.addEventListener('focusin', previewTarget);
  grid.addEventListener('mouseleave', () => showPreview(session.index));
  progress.addEventListener('click', e => {
    if (e.target !== progress) return;
    const r = progress.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) progress.close();
  });
  window.addEventListener('hashchange', () => progress.close());

  // После перехода по номеру возвращаемся к пропущенным вопросам, включая начало списка.
  function nextIndex() {
    const { index, order, results } = session;
    for (let offset = 1; offset < order.length; offset++) {
      const i = (index + offset) % order.length;
      if (results[order[i]] === undefined) return i;
    }
    return order.length;
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(session));
      warning.hidden = true;
    } catch (_) {
      warning.hidden = false;
    }
  }

  function source(q, title, withAnswer) {
    return '<aside class="q-source">' +
      (withAnswer ? '<strong>' + esc(q.answer) + '</strong>' : '') +
      '<blockquote>' + esc(q.excerpt) + '</blockquote>' +
      '<footer><a href="#docs-' + esc(q.doc) + '" target="_blank" rel="noopener" title="Открыть в новой вкладке">Открыть документ «' + esc(title) + '» ↗</a>' +
      button('close-source', 'Закрыть', 'q-link') + '</footer></aside>';
  }

  function button(action, label, style = '', disabled = false) {
    return '<button type="button" class="q-action ' + style + '" data-action="' + action + '"' +
      (disabled ? ' disabled' : '') + '>' + label + '</button>';
  }

  function nextButton() {
    const last = nextIndex() === session.order.length;
    return button('next', last ? 'К результатам' : 'Дальше →', 'primary');
  }

  function cards(q, title) {
    const done = session.results[q.id] === true;
    const actions = done ? nextButton() :
      button('unknown', 'Не знаю') + button('known', 'Знаю', 'primary');
    return (done ? '<p class="q-good">Знаю</p>' : '<p class="q-note">Ответьте про себя и оцените свой ответ.</p>') +
      (sourceOpen ? source(q, title, true) : button('reveal', 'Показать ответ', 'q-link')) +
      '<div class="q-actions">' + actions + '</div>';
  }

  function test(q, title) {
    const c = session.states[q.id];
    const done = session.results[q.id] === true;
    const answers = [q.answer, ...q.wrong];
    const options = c.options.map(i => {
      const checked = c.choice === i;
      const status = checked && done ? 'right' : checked && c.error ? 'wrong' : '';
      return '<label class="q-option ' + status + '"><input type="radio" name="answer" value="' + i + '"' +
        (checked ? ' checked' : '') + (done ? ' disabled' : '') + '><span>' + esc(answers[i]) + '</span></label>';
    }).join('');
    let actions;
    if (done) {
      actions = '<strong class="q-good" role="status">' + (c.choice === 0 ? 'Правильно' : 'Знаю') + '</strong>' +
        (sourceOpen ? '' : button('reveal', 'Показать пояснение', 'q-link')) +
        nextButton();
    } else {
      actions = (c.error ? '<strong class="q-bad" role="alert">Неправильный ответ</strong>' : '') +
        (session.review.includes(q.id) && !sourceOpen ? button('reveal', 'Показать подсказку', 'q-link') : '') +
        button('check', 'Проверить', 'primary', c.choice === null || c.error);
    }
    return '<div class="q-options" role="radiogroup" aria-labelledby="q-title">' + options + '</div>' +
      '<div class="q-actions">' + actions + '</div>' + (sourceOpen ? source(q, title, done && c.choice === null) : '');
  }

  function summary() {
    const { results, review, order } = session;
    const known = Object.values(results).filter(Boolean).length;
    return progressButton('Разбор вопросов') + '<section class="q-card"><h2 id="q-title" tabindex="-1">' +
      (session.practice ? 'Повторение завершено' : 'Проверка завершена') + '</h2>' +
      '<p class="q-score">Зачтено ' + known + ' из ' + order.length + '</p>' +
      (review.length ? '<p class="q-note">Можно повторить вопросы, где были ошибки или отметка «Не знаю».</p>' : '') +
      '<div class="q-actions">' + (review.length ? button('review', 'Повторить (' + review.length + ')') : '') +
      button('restart', 'Пройти всё заново', 'primary') + '</div></section>';
  }

  function render(focus) {
    const { order, index, mode, results } = session;
    view.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    const q = bank.get(order[index]);
    view.querySelector('.q-head [data-action="restart"]').hidden = !q;
    if (!q) {
      body.innerHTML = summary();
    } else {
      const title = titles.get(q.doc) || window.PM.byId[q.doc].title;
      const count = order.filter(id => status(id) !== 'pending').length;
      const known = Object.values(results).filter(Boolean).length;
      const content = mode === 'test' ? test(q, title) : cards(q, title);
      body.innerHTML = progressButton((session.practice ? 'Повторение' : 'Вопрос') +
        ' ' + (index + 1) + ' из ' + order.length + ' · Зачтено ' + known) +
        '<progress aria-label="Пройдено" value="' + count + '" max="' + order.length + '"></progress>' +
        '<section class="q-card"><div class="q-topic">' + esc(title) + '</div>' +
        '<h2 id="q-title" tabindex="-1">' + esc(q.question) + '</h2>' + content + '</section>';
    }
    if (focus) {
      const el = body.querySelector(focus);
      if (el) el.focus({ preventScroll: true });
      if (focus === '#q-title') view.scrollTop = 0;
      else if (el) el.scrollIntoView({ block: 'nearest' });
    }
  }

  // Не пересоздаём радиокнопки при выборе, чтобы сохранить управление стрелками.
  body.addEventListener('change', e => {
    if (!e.target.matches('input[name="answer"]')) return;
    const c = session.states[session.order[session.index]];
    c.choice = Number(e.target.value);
    c.error = false;
    body.querySelector('.wrong')?.classList.remove('wrong');
    body.querySelector('.q-bad')?.remove();
    body.querySelector('[data-action="check"]').disabled = false;
    save();
  });

  view.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const { order, index, results, review, mode } = session;
    const id = order[index];
    const current = session.states[id];
    let focus;
    if (b.hasAttribute('data-index')) {
      progress.close();
      session.index = Number(b.dataset.index);
      sourceOpen = false;
      focus = '#q-title';
    } else if (b.dataset.mode) {
      if (mode !== b.dataset.mode) sourceOpen = false;
      session.mode = b.dataset.mode;
    } else {
      switch (b.dataset.action) {
        case 'progress':
          openProgress();
          return;
        case 'close-progress':
          progress.close();
          return;
        case 'reveal':
          sourceOpen = true;
          render('.q-source a');
          return;
        case 'close-source':
          sourceOpen = false;
          render('[data-action="reveal"]');
          return;
        case 'check':
          if (current.choice === null) return;
          current.error = current.choice !== 0;
          // Ошибка добавляет вопрос в повторение, но не уменьшает итоговый балл.
          if (current.error) {
            if (!review.includes(id)) review.push(id);
            focus = 'input:checked';
          } else {
            results[id] = true;
            sourceOpen = true;
            focus = '[data-action="next"]';
          }
          break;
        case 'known':
        case 'unknown':
        case 'next':
          if (b.dataset.action !== 'next') {
            results[id] = b.dataset.action === 'known';
            current.choice = null;
            current.error = false;
          }
          if (!results[id] && !review.includes(id)) review.push(id);
          sourceOpen = false;
          session.index = nextIndex();
          focus = '#q-title';
          break;
        case 'review':
          session = start(review, mode, true);
          focus = '#q-title';
          break;
        case 'restart':
          if (!window.confirm('Начать проверку заново? Результаты проверки сбросятся, а вопросы перемешаются. Отметки на карте сохранятся.')) return;
          sourceOpen = false;
          session = start(bank.keys(), mode);
          focus = '#q-title';
          break;
        default: return;
      }
    }
    update(focus);
  });

  function update(focus) {
    const id = session.order[session.index];
    if (id && !session.states[id]) session.states[id] = questionState();
    save();
    render(focus);
  }

  window.PM.showQuiz = function () {
    if (!session) session = restore();
    update();
  };
})();
