/* GECA Learning Journeys — biblioteca de bloques de contenido.
 * Cada tipo de bloque se registra con LJ.blocks.register(tipo, render).
 * render(block, ctx) -> HTMLElement.  ctx = { journey, lessonId, key, state, done(data), save(data) }
 * Para añadir un tipo nuevo basta con registrarlo: el reproductor no cambia.
 */
(function () {
  'use strict';
  var I = window.LJIcon;
  var registry = {};
  var LEADS = {};

  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function counter(done, total, label) {
    return '<span class="lj-counter' + (done >= total ? ' is-done' : '') + '">' + (done >= total ? I('check') : '') + done + ' / ' + total + ' ' + esc(label) + '</span>';
  }

  /* Motivo gráfico de línea (p. ej. "Línea Conecty"): trazo con punto hueco de inicio y punto de llegada.
     Usa los colores del tema; se dibuja con animación de trazo y respeta movimiento reducido. */
  var MOTIFS = {
    hero:   { vb: '0 0 300 220', d: 'M40 30 L150 150 Q166 168 184 150 L290 40', a: [40, 30], b: [290, 40], len: 420, w: 5 },
    intro:  { vb: '0 0 200 200', d: 'M28 40 L88 128 Q100 144 114 130 L178 52', a: [28, 40], b: [178, 52], len: 300, w: 5 },
    poster: { vb: '0 0 400 300', d: 'M60 -20 L210 190 Q228 214 250 192 L420 30', a: [60, -20], b: [420, 30], len: 600, w: 6 }
  };
  function motif(kind, cls) {
    var m = MOTIFS[kind] || MOTIFS.hero;
    return '<svg class="lj-motif ' + (cls || '') + '" viewBox="' + m.vb + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<path class="lj-draw" style="--len:' + m.len + '" d="' + m.d + '" stroke="var(--t-primary)" stroke-width="' + m.w + '"/>' +
      '<circle cx="' + m.a[0] + '" cy="' + m.a[1] + '" r="' + (m.w + 4) + '" fill="var(--paper)" stroke="var(--t-primary)" stroke-width="' + m.w + '"/>' +
      '<circle cx="' + m.b[0] + '" cy="' + m.b[1] + '" r="' + (m.w + 3) + '" fill="var(--t-primary)"/></svg>';
  }
  function themeOf(ctx) { return (ctx && ctx.course && ctx.course.theme) || {}; }

  var LJB = {
    motif: motif,
    register: function (type, fn) { registry[type] = fn; },
    has: function (type) { return !!registry[type]; },
    get: function (type) { return registry[type]; },
    render: function (block, ctx) {
      var fn = registry[block.type];
      if (!fn) return el('div', { class: 'lj-block lj-unknown' }, 'Tipo de bloque no soportado: ' + esc(block.type));
      var fr = block.frame, wrap = null;
      if (fr && ctx) {
        // Marco de actividad: título, introducción e instrucción arriba; cierre al completarla.
        var save = ctx.save;
        ctx.save = function (data, done) { save(data, done); if (done && wrap) wrap.classList.add('is-done'); };
      }
      var node = fn(block, ctx);
      node.classList.add('lj-block', 'lj-block--' + block.type);
      if (block.look) node.setAttribute('data-look', block.look);
      if (!fr) return node;
      wrap = el('section', { class: 'lj-act' + (ctx && ctx.state && ctx.state.done ? ' is-done' : '') });
      wrap.innerHTML = '<header class="lj-act__head"><span class="lj-act__tag">' + I('target') + 'Desafío en ruta</span>' +
        (fr.title ? '<h3 class="lj-act__title">' + esc(fr.title) + '</h3>' : '') +
        (fr.intro ? '<p class="lj-act__intro">' + esc(fr.intro) + '</p>' : '') +
        (fr.instruction ? '<p class="lj-act__how">' + I('hand') + '<span>' + esc(fr.instruction) + '</span></p>' : '') + '</header>';
      wrap.appendChild(node);
      if (fr.outro) wrap.appendChild(el('p', { class: 'lj-act__outro' }, I('check') + '<span>' + esc(fr.outro) + '</span>'));
      wrap.classList.add('lj-block');
      return wrap;
    },
    /* Frase inicial de la retroalimentación: varía según la narrativa del curso y avisa al copiloto. */
    lead: function (ok, ctx, fallback) {
      var nar = ctx && ctx.course && ctx.course.narrative, fb = nar && nar.feedback;
      var calm = ctx && ctx.tone === 'sensible';
      var list = fb && fb[(ok ? 'ok' : 'ko') + (calm ? 'Calm' : '')];
      var text = fallback;
      if (list && list.length) { var k = (ok ? 'o' : 'k') + (calm ? 'c' : ''); LEADS[k] = ((LEADS[k] == null ? -1 : LEADS[k]) + 1) % list.length; text = list[LEADS[k]]; }
      try { document.dispatchEvent(new CustomEvent('lj:react', { detail: { ok: ok, text: list ? text : null } })); } catch (e) {}
      return text;
    },
    el: el, esc: esc
  };

  /* ---------------- Bloques de presentación ---------------- */
  LJB.register('intro', function (b, ctx) {
    var t = themeOf(ctx);
    return el('section', { class: 'lj-intro' },
      '<div class="lj-intro__art' + (t.sky ? ' lj-sky' : '') + '" aria-hidden="true">' + (t.motif === 'line' ? motif('intro') : '') + I(b.art || 'sparkle', 'lj-intro__icon') + '</div>' +
      '<div class="lj-intro__copy">' + (b.eyebrow ? '<p class="lj-eyebrow">' + esc(b.eyebrow) + '</p>' : '') +
      '<h2 class="lj-h2">' + esc(b.title) + '</h2><p class="lj-lead">' + esc(b.body) + '</p></div>');
  });

  LJB.register('text', function (b) { return el('div', { class: 'lj-prose' }, b.html); });

  LJB.register('keypoint', function (b) {
    return el('aside', { class: 'lj-keypoint' },
      '<span class="lj-keypoint__icon">' + I(b.icon || 'info') + '</span><div>' +
      (b.title ? '<p class="lj-keypoint__title">' + esc(b.title) + '</p>' : '') + '<p>' + esc(b.text) + '</p></div>');
  });

  LJB.register('steps', function (b) {
    var html = (b.title ? '<h3 class="lj-h3">' + esc(b.title) + '</h3>' : '') + '<ol class="lj-steps">';
    b.items.forEach(function (it, i) {
      html += '<li class="lj-step" style="--i:' + i + '"><span class="lj-step__icon">' + I(it.icon) + '</span><div><p class="lj-step__title">' + esc(it.title) + '</p><p>' + esc(it.text) + '</p></div></li>';
    });
    return el('section', null, html + '</ol>');
  });

  LJB.register('compare', function (b) {
    var html = '<div class="lj-compare" style="--cols:' + b.columns.length + '">';
    b.columns.forEach(function (c, i) {
      html += '<div class="lj-compare__col" style="--i:' + i + '"><div class="lj-compare__head">' + I(c.icon || 'info') + '<h3>' + esc(c.title) + '</h3></div><ul>';
      c.items.forEach(function (it) { html += '<li>' + I('check') + '<span>' + esc(it) + '</span></li>'; });
      html += '</ul></div>';
    });
    return el('section', null, html + '</div>');
  });

  LJB.register('accordion', function (b) {
    var root = el('section', { class: 'lj-accordion' });
    b.items.forEach(function (it, i) {
      var id = 'acc-' + Math.random().toString(36).slice(2, 8);
      var item = el('div', { class: 'lj-acc' },
        '<button class="lj-acc__btn" aria-expanded="false" aria-controls="' + id + '"><span>' + esc(it.title) + '</span>' + I('arrowRight') + '</button>' +
        '<div class="lj-acc__panel" id="' + id + '" hidden>' + it.html + '</div>');
      item.querySelector('button').addEventListener('click', function (e) {
        var open = e.currentTarget.getAttribute('aria-expanded') === 'true';
        e.currentTarget.setAttribute('aria-expanded', String(!open));
        item.querySelector('.lj-acc__panel').hidden = open;
      });
      root.appendChild(item);
    });
    return root;
  });

  /* ---------------- Tarjetas de descubrimiento ---------------- */
  LJB.register('cards', function (b, ctx) {
    var opened = (ctx.state && ctx.state.data && ctx.state.data.opened) || [];
    var root = el('section', { class: 'lj-cards' });
    var head = el('div', { class: 'lj-block-head' });
    var grid = el('div', { class: 'lj-cards__grid' });
    // El contenido de cada tarjeta se abre en un recuadro emergente encima de la tarjeta (no abajo, donde puede pasar inadvertido)
    var detail = el('div', { class: 'lj-cards__detail lj-pop', role: 'dialog', 'aria-modal': 'false', tabindex: '-1', hidden: '' });
    var activeBtn = null;
    function updHead() { head.innerHTML = '<p class="lj-hint">' + I('hand') + esc(b.instructions || 'Explora todas las tarjetas') + '</p>' + counter(opened.length, b.cards.length, 'exploradas'); }
    function place(btn) {
      var rw = root.clientWidth, pw = Math.min(rw, 520);
      var left = Math.max(0, Math.min(rw - pw, btn.offsetLeft + btn.offsetWidth / 2 - pw / 2));
      detail.style.width = pw + 'px'; detail.style.left = left + 'px';
      detail.style.top = Math.max(0, btn.offsetTop + Math.min(28, btn.offsetHeight * 0.25)) + 'px';
    }
    // El recuadro debe quedar completo entre el encabezado fijo y la barra inferior (Anterior / Continuar):
    // si es más alto que ese espacio, se desplaza por dentro; y la página se mueve para mostrarlo entero.
    function bounds() {
      var top = 8, bottom = window.innerHeight - 8;
      var hd = document.querySelector('.lj-geca'); if (hd) { var hr = hd.getBoundingClientRect(); if (hr.bottom > 0) top = Math.max(top, hr.bottom + 10); }
      var ft = document.querySelector('.lj-learn__foot'); if (ft && ft.offsetParent) { var fr = ft.getBoundingClientRect(); if (fr.top < window.innerHeight) bottom = Math.min(bottom, fr.top - 10); }
      return { top: top, bottom: bottom };
    }
    function fit() {
      var box = detail.querySelector('.lj-detail'); if (!box) return;
      box.style.maxHeight = ''; box.style.overflowY = '';
      var bd = bounds(), avail = Math.max(260, bd.bottom - bd.top);
      if (box.offsetHeight > avail) { box.style.maxHeight = avail + 'px'; box.style.overflowY = 'auto'; }
      var r = detail.getBoundingClientRect();
      if (r.top < bd.top || r.bottom > bd.bottom) window.scrollBy({ top: r.top - bd.top, behavior: LJ.motionOk() ? 'smooth' : 'auto' });
      // al final de la página no hay más desplazamiento posible: se recorta el recuadro para no tapar la barra inferior
      setTimeout(function () {
        if (detail.hidden) return;
        var b2 = bounds(), r2 = detail.getBoundingClientRect();
        if (r2.bottom > b2.bottom + 1) { box.style.maxHeight = Math.max(220, box.offsetHeight - (r2.bottom - b2.bottom)) + 'px'; box.style.overflowY = 'auto'; }
      }, LJ.motionOk() ? 480 : 30);
    }
    function close(back) {
      if (detail.hidden) return;
      detail.hidden = true; root.classList.remove('has-pop');
      grid.querySelectorAll('.lj-card').forEach(function (x) { x.classList.remove('is-active'); x.setAttribute('aria-pressed', 'false'); });
      document.removeEventListener('pointerdown', outside, true);
      if (back && activeBtn) activeBtn.focus();
    }
    function outside(e) { if (!detail.contains(e.target) && !(e.target.closest && e.target.closest('.lj-card'))) close(false); }
    detail.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(true); } });
    b.cards.forEach(function (c, i) {
      var btn = el('button', { class: 'lj-card' + (opened.indexOf(i) > -1 ? ' is-seen' : ''), 'aria-pressed': 'false', 'aria-haspopup': 'dialog', style: '--i:' + i },
        '<span class="lj-card__icon">' + I(c.icon) + '</span><span class="lj-card__title">' + esc(c.title) + '</span>' +
        (c.teaser ? '<span class="lj-card__teaser">' + esc(c.teaser) + '</span>' : '') +
        '<span class="lj-card__state">' + I('check') + '</span>');
      btn.addEventListener('click', function () {
        if (activeBtn === btn && !detail.hidden) { close(true); return; }
        grid.querySelectorAll('.lj-card').forEach(function (x) { x.classList.remove('is-active'); x.setAttribute('aria-pressed', 'false'); });
        btn.classList.add('is-active', 'is-seen'); btn.setAttribute('aria-pressed', 'true'); activeBtn = btn;
        var html = '<div class="lj-detail"><button type="button" class="lj-pop__x" aria-label="Cerrar">' + I('x') + '</button><div class="lj-detail__head">' + I(c.icon) + '<h3>' + esc(c.title) + '</h3></div><div class="lj-detail__grid">';
        c.sections.forEach(function (s, k) { html += '<div class="lj-detail__sec" style="--i:' + k + '"><p class="lj-detail__label">' + esc(s.label) + '</p><p>' + esc(s.text) + '</p></div>'; });
        detail.innerHTML = html + '</div>' + (opened.length + (opened.indexOf(i) === -1 ? 1 : 0) < b.cards.length ? '<p class="lj-pop__next">' + I('hand') + 'Cierra este recuadro y abre la siguiente tarjeta.</p>' : '') + '</div>';
        detail.setAttribute('aria-label', c.title);
        detail.querySelector('.lj-pop__x').addEventListener('click', function () { close(true); });
        detail.hidden = false; root.classList.add('has-pop'); place(btn);
        detail.classList.remove('is-in'); void detail.offsetWidth; detail.classList.add('is-in');
        document.addEventListener('pointerdown', outside, true);
        if (opened.indexOf(i) === -1) { opened.push(i); ctx.save({ opened: opened }, opened.length >= b.cards.length); }
        updHead();
        detail.focus({ preventScroll: true });
        fit();
      });
      grid.appendChild(btn);
    });
    window.addEventListener('resize', function () { if (!detail.hidden && activeBtn) { place(activeBtn); var box = detail.querySelector('.lj-detail'); if (box) { box.style.maxHeight = ''; var bd = bounds(); if (box.offsetHeight > bd.bottom - bd.top) { box.style.maxHeight = Math.max(260, bd.bottom - bd.top) + 'px'; box.style.overflowY = 'auto'; } } } });
    updHead();
    root.appendChild(head); root.appendChild(grid); root.appendChild(detail);
    return root;
  });

  /* ---------------- Mapa explorable (nodos alrededor de un centro) ---------------- */
  LJB.register('explorer', function (b, ctx) {
    var visited = (ctx.state && ctx.state.data && ctx.state.data.visited) || [];
    var root = el('section', { class: 'lj-explorer' });
    var head = el('div', { class: 'lj-block-head' });
    var n = b.nodes.length;
    var map = el('div', { class: 'lj-explorer__map', role: 'group', 'aria-label': 'Mapa interactivo' });
    var svg = '<svg class="lj-explorer__lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">';
    var pos = b.nodes.map(function (_, i) {
      var a = (-90 + i * 360 / n) * Math.PI / 180;
      return { x: 50 + 36 * Math.cos(a), y: 50 + 36 * Math.sin(a) };
    });
    pos.forEach(function (p) { svg += '<line x1="50" y1="50" x2="' + p.x + '" y2="' + p.y + '"/>'; });
    if (themeOf(ctx).motif === 'line') pos.forEach(function (p) { var mx = 50 + (p.x - 50) * .55, my = 50 + (p.y - 50) * .55; svg += '<circle cx="' + mx + '" cy="' + my + '" r="1.4"/>'; });
    map.innerHTML = svg + '</svg><div class="lj-explorer__center">' + I(b.center.icon || 'user') + '<span>' + esc(b.center.label) + '</span></div>';
    var panel = el('div', { class: 'lj-explorer__panel', 'aria-live': 'polite' }, '<p class="lj-muted">' + I('hand') + ' Selecciona un grupo del mapa.</p>');
    function updHead() { head.innerHTML = '<p class="lj-hint">' + I('map') + 'Explora todos los nodos del mapa</p>' + counter(visited.length, n, 'explorados'); }
    b.nodes.forEach(function (node, i) {
      var btn = el('button', { class: 'lj-node' + (visited.indexOf(node.id) > -1 ? ' is-seen' : ''), style: 'left:' + pos[i].x + '%;top:' + pos[i].y + '%;--node:' + (node.color || '#FFEF8F') + ';--i:' + i },
        '<span class="lj-node__icon">' + I(node.icon) + '</span><span class="lj-node__title">' + esc(node.title) + '</span><span class="lj-node__check">' + I('check') + '</span>');
      btn.addEventListener('click', function () {
        map.querySelectorAll('.lj-node').forEach(function (x) { x.classList.remove('is-active'); });
        btn.classList.add('is-active', 'is-seen');
        var html = '<div class="lj-detail" style="--node:' + (node.color || '#FFEF8F') + '"><div class="lj-detail__head">' + I(node.icon) + '<div><h3>' + esc(node.title) + '</h3>' + (node.subtitle ? '<p class="lj-muted">' + esc(node.subtitle) + '</p>' : '') + '</div></div><div class="lj-detail__grid">';
        node.sections.forEach(function (s, k) { html += '<div class="lj-detail__sec" style="--i:' + k + '"><p class="lj-detail__label">' + esc(s.label) + '</p><p>' + esc(s.text) + '</p></div>'; });
        html += '</div>' + (node.note ? '<p class="lj-note">' + I('info') + esc(node.note) + '</p>' : '') + '</div>';
        panel.innerHTML = html;
        if (visited.indexOf(node.id) === -1) { visited.push(node.id); ctx.save({ visited: visited }, visited.length >= n); }
        updHead();
      });
      map.appendChild(btn);
    });
    updHead();
    root.appendChild(head); root.appendChild(map); root.appendChild(panel);
    return root;
  });

  /* ---------------- Situaciones de decisión ---------------- */
  /* Orden de las opciones en pantalla. El curso ya trae las respuestas correctas repartidas de forma pareja
     entre A, B y C; aquí se rotan todas las preguntas de un bloque en la misma cantidad (distinta por persona e
     intento), lo que conserva ese reparto. Solo cambia la presentación: se valida con la posición original. */
  LJB.order = function (n, seed, shift) {
    var h = 2166136261; seed = String(seed);
    for (var c = 0; c < seed.length; c++) { h ^= seed.charCodeAt(c); h = Math.imul(h, 16777619); }
    var r = ((h >>> 0) + (shift || 0)) % n, a = [];
    for (var i = 0; i < n; i++) a.push((i + r) % n);
    return a;
  };
  function seedOf(ctx) { var st = ctx.journey && ctx.journey.state; return (st && (st.startedAt || st.createdAt)) || ''; }

  LJB.register('scenarios', function (b, ctx) {
    if (b.look === 'maleta' && b.tools && b.people) return maleta(b, ctx);
    var answers = (ctx.state && ctx.state.data && ctx.state.data.answers) || {};
    var root = el('section', { class: 'lj-scenarios' });
    var head = el('div', { class: 'lj-block-head' });
    function count() { return Object.keys(answers).length; }
    function updHead() { head.innerHTML = '<p class="lj-hint">' + I('target') + 'Responde todas las situaciones</p>' + counter(count(), b.items.length, 'resueltas'); }
    root.appendChild(head);
    b.items.forEach(function (it, i) {
      var card = el('article', { class: 'lj-scn', style: '--i:' + i });
      card.innerHTML = '<p class="lj-scn__n">Situación ' + (i + 1) + '</p><p class="lj-scn__text">' + esc(it.situation) + '</p>';
      var opts = el('div', { class: 'lj-options', role: 'group', 'aria-label': 'Opciones de la situación ' + (i + 1) });
      var fb = el('div', { class: 'lj-feedback', 'aria-live': 'polite' });
      function lock(choice) {
        opts.querySelectorAll('button').forEach(function (btn) {
          var k = +btn.getAttribute('data-k');
          btn.disabled = true;
          if (k === it.correct) btn.classList.add('is-correct');
          if (k === choice && choice !== it.correct) btn.classList.add('is-wrong');
        });
        var ok = choice === it.correct;
        fb.className = 'lj-feedback show ' + (ok ? 'ok' : 'ko');
        fb.innerHTML = I(ok ? 'check' : 'info') + '<div><strong>' + esc(LJB.lead(ok, ctx, ok ? '¡Bien!' : 'No exactamente.')) + '</strong> ' + esc(it.feedback) + '</div>';
      }
      LJB.order(it.options.length, (b.id || 'scn') + ':' + seedOf(ctx)).forEach(function (k) {
        var o = it.options[k];
        var btn = el('button', { class: 'lj-option', 'data-k': k }, '<span class="lj-option__dot"></span><span>' + esc(o) + '</span>');
        btn.addEventListener('click', function () {
          answers[i] = k; lock(k);
          ctx.save({ answers: answers }, count() >= b.items.length); updHead();
          if (k === it.correct) LJ.sparkle(btn);
        });
        opts.appendChild(btn);
      });
      card.appendChild(opts); card.appendChild(fb);
      if (answers[i] != null) lock(answers[i]);
      root.appendChild(card);
    });
    updHead();
    return root;
  });

  /* ---------------- Repaso "¿Qué llevas en la maleta?" (situaciones con look 'maleta') ----------------
   * Dos personas conversan; cada una plantea una situación y la respuesta se saca de la maleta.
   * Datos: tools [{label, icon}], people [{name, role}], items [{situation, who, options (= etiquetas de tools), correct, feedback}].
   * Guarda el mismo estado que un bloque de situaciones: { answers: { i: k } }. */
  function maleta(b, ctx) {
    var answers = (ctx.state && ctx.state.data && ctx.state.data.answers) || {};
    var n = b.items.length;
    var root = el('section', { class: 'lj-maleta' });
    var head = el('div', { class: 'lj-block-head' });
    var cur = 0; while (cur < n - 1 && answers[cur] != null) cur++;
    function count() { return Object.keys(answers).length; }
    function updHead() { head.innerHTML = '<p class="lj-hint">' + I('hand') + esc(b.instructions || 'Escucha a cada persona y saca de la maleta lo que necesita') + '</p>' + counter(count(), n, 'respondidas'); }
    function person(k) {
      var shirt = k === 0 ? '#5BC2E7' : '#FFB23F', hair = k === 0 ? '#3B2A20' : '#1F1A17', skin = k === 0 ? '#F2C7A5' : '#C98E66';
      var long = k === 0;
      return '<svg viewBox="0 0 120 170" class="lj-maleta__p" aria-hidden="true">' +
        (long ? '<path d="M30 52 Q28 20 60 18 Q92 20 90 52 Q92 86 78 92 L42 92 Q28 86 30 52Z" fill="' + hair + '"/>' : '') +
        '<rect x="34" y="96" width="52" height="66" rx="22" fill="' + shirt + '" stroke="#001E62" stroke-width="3"/>' +
        '<path d="M52 96 L60 110 L68 96" fill="none" stroke="#001E62" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<rect x="54" y="80" width="12" height="18" rx="5" fill="' + skin + '"/>' +
        '<circle cx="60" cy="56" r="27" fill="' + skin + '" stroke="#001E62" stroke-width="3"/>' +
        (long ? '<path d="M33 52 Q36 28 60 28 Q84 28 87 52 Q78 38 60 38 Q42 38 33 52Z" fill="' + hair + '"/>' : '<path d="M33 50 Q34 26 60 26 Q86 26 87 50 Q80 36 64 38 Q46 40 33 50Z" fill="' + hair + '"/>') +
        '<circle cx="50" cy="58" r="3.2" fill="#001E62"/><circle cx="70" cy="58" r="3.2" fill="#001E62"/>' +
        '<path d="M51 69 Q60 76 69 69" fill="none" stroke="#001E62" stroke-width="2.6" stroke-linecap="round"/>' +
        '<circle cx="44" cy="66" r="4" fill="#FF8C8C" opacity=".45"/><circle cx="76" cy="66" r="4" fill="#FF8C8C" opacity=".45"/></svg>';
    }
    var stage = el('div', { class: 'lj-maleta__stage' });
    var scene = el('div', { class: 'lj-maleta__scene' });
    var bag = el('div', { class: 'lj-maleta__bag', role: 'group', 'aria-label': 'Maleta: elige lo que necesita la persona' });
    var fb = el('div', { class: 'lj-feedback', 'aria-live': 'polite' });
    var nav = el('div', { class: 'lj-maleta__nav' });
    stage.appendChild(scene); stage.appendChild(bag);
    function draw() {
      var it = b.items[cur], who = it.who === 1 ? 1 : 0, a = answers[cur], done = a != null;
      var ppl = b.people;
      scene.innerHTML = '<div class="lj-maleta__floor" aria-hidden="true"></div>' +
        [0, 1].map(function (k) {
          return '<figure class="lj-maleta__who' + (k === who ? ' is-talking' : '') + '">' + person(k) + '<figcaption><b>' + esc(ppl[k].name) + '</b>' + (ppl[k].role ? '<small>' + esc(ppl[k].role) + '</small>' : '') + '</figcaption></figure>';
        }).join('') +
        '<div class="lj-maleta__bubble is-' + (who ? 'right' : 'left') + '" role="status"><small>' + esc(ppl[who].name) + ' · ' + (cur + 1) + ' de ' + n + '</small><p>' + esc(it.situation) + '</p>' +
          (done ? '<span class="lj-maleta__given' + (a === it.correct ? '' : ' is-ko') + '">' + I(b.tools[a] ? b.tools[a].icon : 'check') + esc(it.options[a]) + '</span>' : '<span class="lj-maleta__ask">' + I('hand') + 'Saca de la maleta lo que necesita</span>') + '</div>';
      bag.innerHTML = '<div class="lj-maleta__lid" aria-hidden="true"><span>' + esc(b.bagLabel || 'Mi maleta') + '</span></div><div class="lj-maleta__items">' +
        b.tools.map(function (t, k) {
          var cls = done ? (k === it.correct ? ' is-correct' : (k === a ? ' is-wrong' : ' is-dim')) : '';
          return '<button type="button" class="lj-maleta__tool' + cls + '" data-k="' + k + '"' + (done ? ' disabled' : '') + ' style="--i:' + k + '"><span class="lj-maleta__ic">' + I(t.icon) + '</span><span>' + esc(t.label) + '</span></button>';
        }).join('') + '</div>';
      [].forEach.call(bag.querySelectorAll('.lj-maleta__tool'), function (btn) {
        btn.addEventListener('click', function () {
          var k = +btn.getAttribute('data-k');
          answers[cur] = k;
          ctx.save({ answers: answers }, count() >= n);
          if (k === it.correct) LJ.sparkle(btn);
          btn.classList.add('is-flying');
          setTimeout(function () { draw(); var nx = nav.querySelector('.lj-maleta__next'); if (nx) nx.focus(); }, LJ.motionOk() ? 380 : 0);
          updHead();
        });
      });
      if (done) {
        var ok = a === it.correct;
        fb.className = 'lj-feedback show ' + (ok ? 'ok' : 'ko');
        fb.innerHTML = I(ok ? 'check' : 'info') + '<div><strong>' + esc(LJB.lead(ok, ctx, ok ? '¡Eso es!' : 'Esa no era.')) + '</strong> ' +
          (ok ? '' : 'Lo que necesitaba era <b>' + esc(it.options[it.correct]) + '</b>. ') + esc(it.feedback) + '</div>';
      } else { fb.className = 'lj-feedback'; fb.innerHTML = ''; }
      var dots = b.items.map(function (x, k) {
        var st = answers[k] == null ? '' : (answers[k] === x.correct ? ' is-ok' : ' is-ko');
        var can = k === 0 || answers[k] != null || answers[k - 1] != null;
        return '<button type="button" class="lj-maleta__dot' + st + (k === cur ? ' is-cur' : '') + '" data-k="' + k + '"' + (can ? '' : ' disabled') + ' aria-label="Pregunta ' + (k + 1) + '"></button>';
      }).join('');
      var next = done && cur < n - 1 ? '<button type="button" class="lj-btn lj-btn--primary lj-maleta__next">Siguiente pregunta ' + I('arrowRight') + '</button>' : '';
      var end = count() >= n ? '<p class="lj-maleta__end">' + I('check') + '¡Maleta lista! ' + esc(b.outro || 'Ya sabes qué llevar en cada situación.') + '</p>' : '';
      nav.innerHTML = '<div class="lj-maleta__dots">' + dots + '</div>' + next + end;
      [].forEach.call(nav.querySelectorAll('.lj-maleta__dot'), function (d) { d.addEventListener('click', function () { cur = +d.getAttribute('data-k'); draw(); }); });
      var nb = nav.querySelector('.lj-maleta__next'); if (nb) nb.addEventListener('click', function () { cur++; draw(); scene.scrollIntoView({ behavior: LJ.motionOk() ? 'smooth' : 'auto', block: 'nearest' }); });
    }
    updHead(); draw();
    root.appendChild(head); root.appendChild(stage); root.appendChild(fb); root.appendChild(nav);
    return root;
  }

  /* ---------------- Clasificación (asociación) ---------------- */
  LJB.register('classify', function (b, ctx) {
    var answers = (ctx.state && ctx.state.data && ctx.state.data.answers) || {};
    var root = el('section', { class: 'lj-classify' });
    var head = el('div', { class: 'lj-block-head' });
    function count() { return Object.keys(answers).length; }
    function updHead() { head.innerHTML = '<p class="lj-hint">' + I('hand') + 'Asocia cada situación con un grupo</p>' + counter(count(), b.items.length, 'asociadas'); }
    root.appendChild(head);
    var catById = {}; b.categories.forEach(function (c) { catById[c.id] = c; });
    b.items.forEach(function (it, i) {
      var card = el('article', { class: 'lj-cls', style: '--i:' + i });
      card.innerHTML = '<p class="lj-cls__text">' + esc(it.text) + '</p>';
      var opts = el('div', { class: 'lj-chips', role: 'group', 'aria-label': 'Elige un grupo' });
      var fb = el('div', { class: 'lj-feedback', 'aria-live': 'polite' });
      function lock(choice) {
        opts.querySelectorAll('button').forEach(function (btn) {
          btn.disabled = true;
          var id = btn.getAttribute('data-id');
          if (id === it.answer) btn.classList.add('is-correct');
          if (id === choice && choice !== it.answer) btn.classList.add('is-wrong');
        });
        var ok = choice === it.answer;
        fb.className = 'lj-feedback show ' + (ok ? 'ok' : 'ko');
        fb.innerHTML = I(ok ? 'check' : 'info') + '<div><strong>' + esc(LJB.lead(ok, ctx, ok ? 'Correcto.' : 'No exactamente.')) + (ok ? '' : ' Corresponde a: ' + esc(catById[it.answer].label) + '.') + '</strong> ' + esc(it.feedback) + '</div>';
      }
      b.categories.forEach(function (c) {
        var btn = el('button', { class: 'lj-chip', 'data-id': c.id }, I(c.icon) + '<span>' + esc(c.label) + '</span>');
        btn.addEventListener('click', function () {
          answers[i] = c.id; lock(c.id);
          ctx.save({ answers: answers }, count() >= b.items.length); updHead();
          if (c.id === it.answer) LJ.sparkle(btn);
        });
        opts.appendChild(btn);
      });
      card.appendChild(opts); card.appendChild(fb);
      if (answers[i] != null) lock(answers[i]);
      root.appendChild(card);
    });
    updHead();
    return root;
  });

  /* ---------------- Pieza gráfica (infografía descargable) ---------------- */
  LJB.register('infographic', function (b, ctx) {
    var root = el('section', { class: 'lj-info' });
    var t = themeOf(ctx), brand = t.brand || {};
    var logo = brand.logoOnDark ? '<img class="lj-poster__logo" src="' + new URL(brand.logoOnDark, location.href).href + '" alt="' + esc(brand.name || ctx.course.organization.name) + '">' : '';
    var poster = '<div class="lj-poster">' + (t.motif === 'line' ? '<svg class="lj-poster__motif" viewBox="0 0 400 150" preserveAspectRatio="xMaxYMin meet" aria-hidden="true"><path d="M70 -10 L170 110 Q184 126 200 112 L330 10" fill="none" stroke="var(--t-accent)" stroke-width="5" stroke-linecap="round"/><circle cx="330" cy="10" r="9" fill="var(--t-accent)"/></svg>' : '') +
      '<div class="lj-poster__top">' + logo + '<h2>' + esc(b.title) + '</h2>' + (b.subtitle ? '<p class="lj-poster__sub">' + esc(b.subtitle) + '</p>' : '') + '</div><div class="lj-poster__grid">';
    b.items.forEach(function (it, i) { poster += '<div class="lj-poster__item" style="--i:' + i + '"><span class="lj-poster__icon">' + I(it.icon) + '</span><h3>' + esc(it.title) + '</h3><p>' + esc(it.text) + '</p></div>'; });
    poster += '</div><div class="lj-poster__foot"><p>' + esc(b.footer || '') + '</p><p class="lj-poster__credit">GECA Learning Journeys · GECA Creativo</p></div></div>';
    root.innerHTML = poster;
    var actions = el('div', { class: 'lj-info__actions' });
    var dl = el('button', { class: 'lj-btn lj-btn--ghost' }, I('download') + '<span>Descargar pieza (PDF)</span>');
    dl.addEventListener('click', function () { LJ.printPoster(root.querySelector('.lj-poster'), b.title); });
    actions.appendChild(dl);
    root.appendChild(actions);
    ctx.save({ viewed: true }, true);
    return root;
  });

  /* ---------------- Cuadrícula de riesgos (presentación) ---------------- */
  LJB.register('riskgrid', function (b) {
    var html = (b.title ? '<h3 class="lj-h3">' + esc(b.title) + '</h3>' : '') + '<ul class="lj-riskgrid">';
    b.items.forEach(function (it, i) { html += '<li style="--i:' + i + '"><span>' + I(it.icon) + '</span>' + esc(it.name) + '</li>'; });
    return el('section', null, html + '</ul>');
  });

  /* ---------------- Oficina interactiva: encontrar peligros por espacio ---------------- */
  LJB.register('office', function (b, ctx) {
    var found = ((ctx.state && ctx.state.data && ctx.state.data.found) || []).slice();
    var total = b.spaces.reduce(function (n, s) { return n + s.hazards.length; }, 0);
    var root = el('section', { class: 'lj-office' });
    var head = el('div', { class: 'lj-block-head' });
    var tabs = el('div', { class: 'lj-office__tabs', role: 'tablist', 'aria-label': 'Espacios de la oficina' });
    var stage = el('div', { class: 'lj-office__stage' });
    var panel = el('div', { class: 'lj-office__panel', 'aria-live': 'polite' });
    var cur = 0;
    var T = Object.assign({ hint: 'Encuentra todos los peligros de la oficina', unit: 'peligros', kinds: 'Riesgos identificados', spot: 'Posible peligro',
      idle: 'Toca los puntos <b>?</b> para revisar cada posible peligro de este espacio.', tip: 'Cómo prevenirlo', tabs: 'Espacios de la oficina' }, b.labels || {});
    tabs.setAttribute('aria-label', T.tabs);
    function spaceDone(s) { return s.hazards.filter(function (h) { return found.indexOf(h.id) > -1; }).length; }
    function riskList() {
      var seen = {}; b.spaces.forEach(function (s) { s.hazards.forEach(function (h) { if (found.indexOf(h.id) > -1) seen[h.risk] = 1; }); });
      return seen;
    }
    function updHead() {
      var seen = riskList(), keys = Object.keys(b.risks);
      head.innerHTML = '<p class="lj-hint">' + I('search') + esc(T.hint) + '</p><div class="lj-office__meta">' +
        '<span class="lj-counter' + (found.length >= total ? ' is-done' : '') + '">' + (found.length >= total ? I('check') : '') + found.length + ' / ' + total + ' ' + esc(T.unit) + '</span>' +
        '<span class="lj-office__risks" aria-label="' + esc(T.kinds) + '">' + keys.map(function (k) { return '<i class="' + (seen[k] ? 'is-on' : '') + '" title="' + esc(b.risks[k].name) + '">' + I(b.risks[k].icon) + '</i>'; }).join('') + '</span></div>';
    }
    function renderTabs() {
      tabs.innerHTML = '';
      b.spaces.forEach(function (s, i) {
        var d = spaceDone(s), t = el('button', { class: 'lj-office__tab' + (i === cur ? ' is-active' : '') + (d === s.hazards.length ? ' is-done' : ''), role: 'tab', 'aria-selected': String(i === cur) },
          '<span>' + esc(s.label) + '</span><small>' + (d === s.hazards.length ? I('check') : d + '/' + s.hazards.length) + '</small>');
        t.addEventListener('click', function () { cur = i; renderTabs(); renderStage(); panel.innerHTML = idle(); });
        tabs.appendChild(t);
      });
    }
    function idle() { return '<p class="lj-muted">' + I('hand') + ' ' + T.idle + '</p>'; }
    function renderStage() {
      var s = b.spaces[cur];
      stage.innerHTML = LJ.scene(s.scene);
      s.hazards.forEach(function (h, k) {
        var on = found.indexOf(h.id) > -1;
        var btn = el('button', { class: 'lj-hotspot' + (on ? ' is-found' : ''), style: 'left:' + h.x + '%;top:' + h.y + '%;--i:' + k, 'aria-label': on ? esc(h.label) : T.spot + ' ' + (k + 1) + ' en ' + esc(s.label) },
          on ? I('check') : '<b>?</b>');
        btn.addEventListener('click', function () {
          stage.querySelectorAll('.lj-hotspot').forEach(function (x) { x.classList.remove('is-active'); });
          btn.classList.add('is-active');
          var r = b.risks[h.risk];
          panel.innerHTML = '<div class="lj-detail lj-hazard"><div class="lj-detail__head">' + I(r.icon) + '<div><p class="lj-eyebrow">' + esc(r.name) + '</p><h3>' + esc(h.label) + '</h3></div></div>' +
            '<p>' + esc(h.text) + '</p><div class="lj-hazard__tip">' + I('shield') + '<div><p class="lj-detail__label">' + esc(T.tip) + '</p><p>' + esc(h.prevent) + '</p></div></div></div>';
          if (found.indexOf(h.id) === -1) {
            found.push(h.id); btn.classList.add('is-found'); btn.innerHTML = I('check'); btn.setAttribute('aria-label', h.label); LJB.lead(true, ctx, '');
            LJ.sparkle(btn);
            ctx.save({ found: found }, found.length >= total);
            updHead(); renderTabs();
          }
          if (window.matchMedia('(max-width: 720px)').matches) panel.scrollIntoView({ behavior: LJ.motionOk() ? 'smooth' : 'auto', block: 'nearest' });
        });
        stage.appendChild(btn);
      });
    }
    updHead(); renderTabs(); renderStage(); panel.innerHTML = idle();
    if (b.spaces.length === 1) root.classList.add('is-single');
    var body = el('div', { class: 'lj-office__body' }); body.appendChild(stage); body.appendChild(panel);
    root.appendChild(head); root.appendChild(tabs); root.appendChild(body);
    return root;
  });

  /* ---------------- Ficha de riesgo: 4 pestañas + compromisos de autocuidado ---------------- */
  LJB.register('risk', function (b, ctx) {
    var data = (ctx.state && ctx.state.data) || {};
    var seen = (data.seen || [0]).slice(), commit = (data.commit || []).slice();
    var TABS = [['¿Qué es?', 'info'], ['En tu día a día', 'search'], ['Consecuencias', 'x'], ['¿Cómo prevenirlo?', 'shield']];
    var root = el('section', { class: 'lj-risk' });
    var uid = 'r' + Math.random().toString(36).slice(2, 7);
    var cur = 0;
    function body(i) {
      if (i === 0) return '<p class="lj-risk__lead">' + esc(b.what) + '</p>';
      if (i === 1) return '<ul class="lj-risk__list">' + b.when.map(function (x) { return '<li>' + I('arrowRight') + '<span>' + esc(x) + '</span></li>'; }).join('') + '</ul>';
      if (i === 2) return '<p class="lj-risk__effects">' + I('info') + '<span>' + esc(b.effects) + '</span></p>';
      return '<p class="lj-muted">Marca los compromisos de autocuidado que ya aplicas o que vas a aplicar:</p><ul class="lj-commit">' +
        b.prevent.map(function (x, k) { return '<li><button class="lj-commit__btn' + (commit.indexOf(k) > -1 ? ' is-on' : '') + '" aria-pressed="' + (commit.indexOf(k) > -1) + '" data-k="' + k + '"><span class="lj-commit__box">' + I('check') + '</span><span>' + esc(x) + '</span></button></li>'; }).join('') + '</ul>';
    }
    function render() {
      root.innerHTML = '<header class="lj-risk__head"><span class="lj-risk__icon">' + I(b.icon) + '</span><h3>' + esc(b.title) + '</h3>' +
        '<span class="lj-counter' + (seen.length >= 4 ? ' is-done' : '') + '">' + (seen.length >= 4 ? I('check') + 'Ficha revisada' : seen.length + ' / 4 secciones') + '</span></header>' +
        '<div class="lj-risk__tabs" role="tablist">' + TABS.map(function (t, i) {
          return '<button role="tab" id="' + uid + 't' + i + '" aria-controls="' + uid + 'p" aria-selected="' + (i === cur) + '" class="' + (i === cur ? 'is-active ' : '') + (seen.indexOf(i) > -1 ? 'is-seen' : '') + '" data-i="' + i + '">' + I(t[1]) + '<span>' + t[0] + '</span></button>';
        }).join('') + '</div><div class="lj-risk__panel" role="tabpanel" id="' + uid + 'p" aria-labelledby="' + uid + 't' + cur + '">' + body(cur) + '</div>';
      root.querySelectorAll('.lj-risk__tabs button').forEach(function (btn) {
        btn.addEventListener('click', function () {
          cur = +btn.getAttribute('data-i');
          if (seen.indexOf(cur) === -1) seen.push(cur);
          ctx.save({ seen: seen, commit: commit }, seen.length >= 4);
          render(); root.querySelector('.lj-risk__tabs [aria-selected="true"]').focus();
        });
      });
      root.querySelectorAll('.lj-commit__btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var k = +btn.getAttribute('data-k'), at = commit.indexOf(k);
          if (at > -1) commit.splice(at, 1); else { commit.push(k); LJ.sparkle(btn); }
          btn.classList.toggle('is-on'); btn.setAttribute('aria-pressed', String(at === -1));
          ctx.save({ seen: seen, commit: commit }, seen.length >= 4);
        });
      });
    }
    render();
    return root;
  });

  /* ---------------- Verdadero o falso ---------------- */
  LJB.register('truefalse', function (b, ctx) {
    var answers = (ctx.state && ctx.state.data && ctx.state.data.answers) || {};
    var root = el('section', { class: 'lj-tf' });
    var head = el('div', { class: 'lj-block-head' });
    function count() { return Object.keys(answers).length; }
    function updHead() { head.innerHTML = '<p class="lj-hint">' + I('target') + esc(b.title || '¿Verdadero o falso?') + '</p>' + counter(count(), b.items.length, 'respondidas'); }
    root.appendChild(head);
    b.items.forEach(function (it, i) {
      var card = el('article', { class: 'lj-tf__item', style: '--i:' + i }, '<p class="lj-tf__st">' + esc(it.statement) + '</p>');
      var opts = el('div', { class: 'lj-tf__opts', role: 'group', 'aria-label': 'Verdadero o falso' });
      var fb = el('div', { class: 'lj-feedback', 'aria-live': 'polite' });
      function lock(v) {
        opts.querySelectorAll('button').forEach(function (btn) {
          btn.disabled = true;
          var bv = btn.getAttribute('data-v') === 'true';
          if (bv === it.answer) btn.classList.add('is-correct');
          if (bv === v && v !== it.answer) btn.classList.add('is-wrong');
        });
        var ok = v === it.answer;
        fb.className = 'lj-feedback show ' + (ok ? 'ok' : 'ko');
        fb.innerHTML = I(ok ? 'check' : 'info') + '<div><strong>' + esc(LJB.lead(ok, ctx, ok ? '¡Bien!' : 'No exactamente.')) + '</strong> ' + esc(it.feedback) + '</div>';
      }
      [[true, 'Verdadero', 'check'], [false, 'Falso', 'x']].forEach(function (o) {
        var btn = el('button', { class: 'lj-tf__btn', 'data-v': String(o[0]) }, I(o[2]) + '<span>' + o[1] + '</span>');
        btn.addEventListener('click', function () {
          answers[i] = o[0]; lock(o[0]);
          ctx.save({ answers: answers }, count() >= b.items.length); updHead();
          if (o[0] === it.answer) LJ.sparkle(btn);
        });
        opts.appendChild(btn);
      });
      card.appendChild(opts); card.appendChild(fb);
      if (answers[i] != null) lock(answers[i]);
      root.appendChild(card);
    });
    updHead();
    return root;
  });

  /* ---------------- Procedimiento por momentos (secuencia) ---------------- */
  LJB.register('process', function (b, ctx) {
    var opened = ((ctx.state && ctx.state.data && ctx.state.data.opened) || []).slice();
    var root = el('section', { class: 'lj-process' });
    var head = el('div', { class: 'lj-block-head' });
    var line = el('ol', { class: 'lj-process__line' });
    var detail = el('div', { class: 'lj-process__detail', 'aria-live': 'polite' }, '<p class="lj-muted">' + I('hand') + ' Selecciona el momento 1 para comenzar.</p>');
    function updHead() { head.innerHTML = '<p class="lj-hint">' + I('map') + 'Recorre los ' + b.steps.length + ' momentos en orden</p>' + counter(opened.length, b.steps.length, 'momentos'); }
    function fill() { line.style.setProperty('--fill-n', opened.length ? Math.max.apply(null, opened) / Math.max(1, b.steps.length - 1) : 0); }
    b.steps.forEach(function (s, i) {
      var li = el('li', { class: 'lj-process__step' + (opened.indexOf(i) > -1 ? ' is-seen' : ''), style: '--i:' + i });
      var btn = el('button', { 'aria-label': 'Momento ' + (i + 1) + ': ' + s.title },
        '<span class="lj-process__n">' + (opened.indexOf(i) > -1 ? I('check') : i + 1) + '</span><span class="lj-process__t">' + esc(s.title) + '</span>');
      btn.addEventListener('click', function () {
        // el orden importa: solo se abre el siguiente momento después del anterior
        if (i > 0 && opened.indexOf(i - 1) === -1) { detail.innerHTML = '<p class="lj-feedback show ko">' + I('lock') + '<span>Revisa primero el momento ' + i + '.</span></p>'; return; }
        line.querySelectorAll('.lj-process__step').forEach(function (x) { x.classList.remove('is-active'); });
        li.classList.add('is-active', 'is-seen');
        btn.querySelector('.lj-process__n').innerHTML = I('check');
        var text = esc(s.text);
        if (s.highlight) text = text.replace(esc(s.highlight), '<mark>' + esc(s.highlight) + '</mark>');
        detail.innerHTML = '<div class="lj-detail"><div class="lj-detail__head">' + I(s.icon) + '<div><p class="lj-eyebrow">Momento ' + (i + 1) + '</p><h3>' + esc(s.title) + '</h3></div></div><p>' + text + '</p>' +
          (s.note ? '<p class="lj-note">' + I('info') + esc(s.note) + '</p>' : '') + '</div>';
        if (opened.indexOf(i) === -1) { opened.push(i); ctx.save({ opened: opened }, opened.length >= b.steps.length); updHead(); fill(); }
      });
      li.appendChild(btn); line.appendChild(li);
    });
    updHead(); fill();
    root.appendChild(head); root.appendChild(line); root.appendChild(detail);
    return root;
  });

  /* ---------------- Guía integral (pieza con todos los contenidos, descargable) ---------------- */
  LJB.register('guide', function (b, ctx) {
    var opened = ((ctx.state && ctx.state.data && ctx.state.data.opened) || []).slice();
    var root = el('section', { class: 'lj-guide' });
    var head = el('div', { class: 'lj-block-head' });
    var t = themeOf(ctx), brand = t.brand || {};
    function updHead() { head.innerHTML = '<p class="lj-hint">' + I('book') + 'Repasa las ' + b.sections.length + ' secciones de la guía</p>' + counter(opened.length, b.sections.length, 'secciones'); }
    var doc = el('div', { class: 'lj-guide__doc' });
    doc.innerHTML = '<header class="lj-guide__cover">' + (t.motif === 'line' ? motif('poster', 'lj-guide__motif') : '') +
      (brand.logoOnDark ? '<img class="lj-poster__logo" src="' + new URL(brand.logoOnDark, location.href).href + '" alt="' + esc(brand.name || '') + '">' : '') +
      '<h2>' + esc(b.title) + '</h2><p>' + esc(b.subtitle || '') + '</p></header>';
    b.sections.forEach(function (sec, i) {
      var id = 'g' + Math.random().toString(36).slice(2, 7);
      var item = el('section', { class: 'lj-guide__sec' + (opened.indexOf(i) > -1 ? ' is-seen' : '') });
      var body = '<div class="lj-guide__body" id="' + id + '"' + (opened.indexOf(i) > -1 ? '' : ' hidden') + '>' + (sec.intro ? '<p class="lj-guide__intro">' + esc(sec.intro) + '</p>' : '') + '<div class="lj-guide__items">';
      sec.items.forEach(function (it) {
        body += '<article class="lj-guide__item"><h4>' + esc(it.title) + '</h4>' + (it.text ? '<p>' + esc(it.text) + '</p>' : '') +
          (it.list ? '<ul>' + it.list.map(function (x) { return '<li>' + I('check') + '<span>' + esc(x) + '</span></li>'; }).join('') + '</ul>' : '') + '</article>';
      });
      body += '</div></div>';
      item.innerHTML = '<button class="lj-guide__toggle" aria-expanded="' + (opened.indexOf(i) > -1) + '" aria-controls="' + id + '"><span class="lj-guide__icon">' + I(sec.icon) + '</span><span class="lj-guide__title">' + esc(sec.title) + '</span><span class="lj-guide__state">' + I(opened.indexOf(i) > -1 ? 'check' : 'arrowRight') + '</span></button>' + body;
      item.querySelector('.lj-guide__toggle').addEventListener('click', function (e) {
        var btn = e.currentTarget, panel = item.querySelector('.lj-guide__body'), open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!open)); panel.hidden = open;
        if (!open && opened.indexOf(i) === -1) {
          opened.push(i); item.classList.add('is-seen'); item.querySelector('.lj-guide__state').innerHTML = I('check');
          ctx.save({ opened: opened }, opened.length >= b.sections.length); updHead();
        }
      });
      doc.appendChild(item);
    });
    if (b.footer) doc.appendChild(el('p', { class: 'lj-guide__foot' }, esc(b.footer) + '<span>GECA Learning Journeys · GECA Creativo</span>'));
    var actions = el('div', { class: 'lj-info__actions' });
    var dl = el('button', { class: 'lj-btn lj-btn--ghost' }, I('download') + '<span>Descargar guía (PDF)</span>');
    dl.addEventListener('click', function () {
      var copy = doc.cloneNode(true);
      copy.querySelectorAll('.lj-guide__body').forEach(function (x) { x.hidden = false; });
      LJ.printPoster(copy, b.title, 'portrait');
    });
    actions.appendChild(dl);
    updHead();
    root.appendChild(head); root.appendChild(doc); root.appendChild(actions);
    return root;
  });

  /* ---------------- Evaluación de selección múltiple ----------------
   * La calificación la hace el motor (en el servidor cuando hay sesión real).
   * La respuesta correcta y la retroalimentación solo llegan DESPUÉS de confirmar.
   */
  LJB.register('quiz', function (b, ctx) {
    var J = ctx.journey;
    var root = el('section', { class: 'lj-quiz', 'aria-live': 'polite' });
    var i = 0, busy = false;

    function settingsText() {
      var s = b.settings || {}, parts = [];
      parts.push(b.questions.length + ' preguntas');
      parts.push(s.maxAttempts == null ? 'Intentos ilimitados' : s.maxAttempts + ' intento' + (s.maxAttempts > 1 ? 's' : ''));
      if (s.passingScore != null) parts.push('Aprobación: ' + s.passingScore + ' %');
      return parts.join(' · ');
    }
    function errorBox(msg) { return '<p class="lj-feedback show ko" role="alert">' + I('info') + '<span>' + esc(msg) + '</span></p>'; }

    function intro(errMsg) {
      var rec = J.quizRecord(b.id) || {};
      var tries = rec.attempts || [];
      if (tries.length && !rec.open && !errMsg) {
        var lt = tries[tries.length - 1];
        result({ score: lt.score != null ? lt.score : Math.round(100 * lt.correct / (lt.total || 1)), correct: lt.correct, total: lt.total, passed: lt.passed }, false);
        return;
      }
      var left = J.quizAttemptsLeft(b);
      var html = '<div class="lj-quiz__intro"><span class="lj-quiz__badge">' + I('award') + '</span><h2 class="lj-h2">' + esc(b.title) + '</h2><p class="lj-muted">' + settingsText() + '</p>';
      if (tries.length) {
        var last = tries[tries.length - 1];
        html += '<div class="lj-quiz__summary"><div><span class="lj-big">' + (rec.best || 0) + '%</span><span class="lj-muted">Mejor resultado</span></div><div><span class="lj-big">' + tries.length + '</span><span class="lj-muted">Intento' + (tries.length > 1 ? 's' : '') + '</span></div><div><span class="lj-big">' + last.correct + '/' + last.total + '</span><span class="lj-muted">Último intento</span></div></div>';
      } else if (rec.open) {
        html += '<p>Tienes una evaluación en curso: respondiste ' + rec.open.answered + ' de ' + b.questions.length + ' preguntas. Puedes continuar donde la dejaste.</p>';
      } else {
        html += '<p>Lee cada situación, elige una opción y confírmala. Recibirás retroalimentación inmediata.</p>';
      }
      html += (errMsg ? errorBox(errMsg) : '') + '</div>';
      root.innerHTML = html;
      var wrap = el('div', { class: 'lj-quiz__actions' });
      if (left > 0) {
        var label = rec.open ? 'Continuar evaluación' : (tries.length ? 'Intentar de nuevo' : 'Comenzar evaluación');
        var go = el('button', { class: 'lj-btn lj-btn--primary' }, I('play') + '<span>' + label + '</span>');
        go.addEventListener('click', function () {
          if (busy) return; busy = true; go.disabled = true;
          J.quizStart(b).then(function (r) { busy = false; i = r.answered || 0; question(); },
            function (e) { busy = false; intro(e.message); });
        });
        wrap.appendChild(go);
      } else {
        wrap.innerHTML = '<p class="lj-muted">' + I('lock') + ' No quedan intentos disponibles.</p>' +
          (!b.reinforcement && !rec.passed && J.state.reinforcement ? '<a class="lj-btn lj-btn--ghost" href="#/refuerzo">' + I('book') + '<span>Ir a mi ruta de refuerzo</span></a>' : '');
      }
      root.querySelector('.lj-quiz__intro').appendChild(wrap);
    }

    function question() {
      var q = b.questions[i], sel = null, confirmed = false;
      var pct = Math.round((i / b.questions.length) * 100);
      root.innerHTML =
        '<div class="lj-quiz__top"><span class="lj-quiz__n">Pregunta ' + (i + 1) + ' de ' + b.questions.length + '</span>' +
        '<div class="lj-quiz__bar" role="progressbar" aria-label="Avance de la evaluación" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></div></div>' +
        '<div class="lj-quiz__q">' + (q.tag ? '<p class="lj-eyebrow">' + esc(q.tag) + '</p>' : '') + '<p class="lj-quiz__prompt" tabindex="-1">' + esc(q.prompt) + '</p></div>';
      var opts = el('div', { class: 'lj-options', role: 'radiogroup', 'aria-label': 'Opciones de respuesta' });
      var letters = 'ABCDEF';
      var recQ = J.quizRecord(b.id) || {}, attemptNo = (recQ.attempts || []).length;
      LJB.order(q.options.length, b.id + ':' + seedOf(ctx), attemptNo).forEach(function (k, d) {
        var o = q.options[k];
        var btn = el('button', { class: 'lj-option', role: 'radio', 'aria-checked': 'false', 'data-k': k }, '<span class="lj-option__letter">' + letters[d] + '</span><span>' + esc(o) + '</span>');
        btn.addEventListener('click', function () {
          if (confirmed || busy) return;
          sel = k;
          opts.querySelectorAll('.lj-option').forEach(function (x) { x.classList.remove('is-selected'); x.setAttribute('aria-checked', 'false'); });
          btn.classList.add('is-selected'); btn.setAttribute('aria-checked', 'true');
          action.disabled = false;
        });
        opts.appendChild(btn);
      });
      var fb = el('div', { class: 'lj-feedback', 'aria-live': 'polite' });
      var action = el('button', { class: 'lj-btn lj-btn--primary', disabled: '' }, '<span>Confirmar respuesta</span>');
      var result = null;
      action.addEventListener('click', function () {
        if (busy) return;
        if (!confirmed) {
          if (sel == null) return;
          busy = true; action.disabled = true; action.innerHTML = '<span>Verificando…</span>';
          J.quizAnswer(b, i, sel).then(function (r) {
            busy = false; confirmed = true; result = r;
            var ok = r.correct;
            opts.querySelectorAll('.lj-option').forEach(function (x) {
              var k = +x.getAttribute('data-k');
              x.disabled = true;
              if (k === r.correctIndex) x.classList.add('is-correct');
              if (k === sel && !ok) x.classList.add('is-wrong');
            });
            fb.className = 'lj-feedback show ' + (ok ? 'ok' : 'ko');
            LJB.lead(ok, ctx, ''); fb.innerHTML = I(ok ? 'check' : 'x') + '<div><strong>' + (ok ? 'Respuesta correcta.' : 'Respuesta incorrecta.') + '</strong> ' + esc(r.feedback || '') + '</div>';
            if (ok) LJ.sparkle(opts.querySelector('.lj-option[data-k="' + sel + '"]'));
            action.disabled = false;
            action.innerHTML = '<span>' + (r.finished ? 'Ver resultado' : 'Siguiente pregunta') + '</span>' + I('arrowRight');
            action.focus();
          }, function (e) {
            busy = false; action.disabled = false; action.innerHTML = '<span>Confirmar respuesta</span>';
            fb.className = 'lj-feedback show ko'; fb.innerHTML = I('info') + '<div>' + esc(e.message) + '</div>';
          });
        } else if (result && result.finished) { finish(result.result); }
        else { i++; question(); root.querySelector('.lj-quiz__prompt').focus(); }
      });
      var foot = el('div', { class: 'lj-quiz__actions' }); foot.appendChild(action);
      root.appendChild(opts); root.appendChild(fb); root.appendChild(foot);
    }

    /* Mensaje según el resultado y los intentos que quedan */
    function resultNote(r, pass) {
      if (pass == null) return '';
      if (b.reinforcement) {
        if (r.passed) return '<p class="lj-quiz__state is-ok">' + I('award') + '<span><b>¡Aprobaste la ruta de refuerzo!</b> Tu estado en la reinducción es <b>Aprobado por refuerzo</b>.</span></p>';
        var leftR = J.quizAttemptsLeft(b);
        if (leftR > 0) return '<p class="lj-quiz__state is-warn">' + I('refresh') + '<span>Aún no alcanzas el ' + pass + ' %. Te queda 1 intento. Repasa la guía integral antes de volver a intentarlo.</span></p>';
        return '<p class="lj-quiz__state is-ko">' + I('info') + '<span><b>No alcanzaste el ' + pass + ' % en el refuerzo.</b> Tu estado en la reinducción quedó como <b>No aprobado</b>. El equipo responsable de tu organización conoce este resultado.</span></p>';
      }
      if (r.passed) return '<p class="lj-quiz__state is-ok">' + I('check') + '<span><b>Evaluación aprobada.</b> Superaste el criterio del ' + pass + ' %.</span></p>';
      var left = J.quizAttemptsLeft(b);
      if (left > 0) return '<p class="lj-quiz__state is-warn">' + I('refresh') + '<span>Aún no alcanzas el ' + pass + ' %. Te queda' + (left === 1 ? ' 1 intento' : 'n ' + left + ' intentos') + '. Repasa los contenidos del módulo antes de volver a intentarlo.</span></p>';
      return '<p class="lj-quiz__state is-ko">' + I('info') + '<span><b>No alcanzaste el ' + pass + ' % en tus intentos.</b> Tu resultado quedó registrado y se activó para ti una <a href="#/refuerzo">ruta de refuerzo</a> con todos los contenidos. Puedes continuar con tu recorrido.</span></p>';
    }

    /* Resumen de intentos: una ficha por intento, con su puntaje */
    function attemptsHTML(rec) {
      var tries = rec.attempts || [], max = b.settings && b.settings.maxAttempts, pass = b.settings && b.settings.passingScore;
      var chips = tries.map(function (t, k) {
        var sc = t.score != null ? t.score : Math.round(100 * t.correct / (t.total || 1));
        var ok = t.passed != null ? t.passed : (pass == null || sc >= pass);
        return '<li class="lj-tries__i ' + (ok ? 'is-ok' : 'is-ko') + '"><span class="lj-tries__n">Intento ' + (k + 1) + '</span><b>' + sc + '%</b><span class="lj-tries__c">' + t.correct + '/' + t.total + '</span></li>';
      });
      if (max != null) for (var k = tries.length; k < max; k++) chips.push('<li class="lj-tries__i is-free"><span class="lj-tries__n">Intento ' + (k + 1) + '</span><b>—</b><span class="lj-tries__c">Disponible</span></li>');
      return '<div class="lj-tries"><p class="lj-tries__h">Resumen de intentos · <b>Mejor resultado: ' + (rec.best || 0) + '%</b></p><ol class="lj-tries__list">' + chips.join('') + '</ol></div>';
    }
    /* Resultado, resumen de intentos y botón para reintentar en un mismo recuadro */
    function result(r, fresh) {
      var pass = b.settings && b.settings.passingScore;
      var rec = J.quizRecord(b.id) || {};
      var left = J.quizAttemptsLeft(b);
      root.innerHTML = '<div class="lj-quiz__result">' +
        '<div class="lj-quiz__res-top"><div class="lj-ring" style="--p:' + r.score + '"><span>' + r.score + '%</span></div>' +
        '<div class="lj-quiz__res-txt"><p class="lj-eyebrow">' + (fresh ? 'Resultado de este intento' : 'Tu último intento') + '</p><h2 class="lj-h2">' + (r.correct === r.total ? '¡Excelente!' : r.passed ? '¡Buen trabajo!' : 'Sigue fortaleciendo tu aprendizaje') + '</h2>' +
        '<p>Respondiste correctamente <strong>' + r.correct + ' de ' + r.total + '</strong> preguntas.</p></div></div>' +
        resultNote(r, pass) + attemptsHTML(rec) + '</div>';
      var wrap = el('div', { class: 'lj-quiz__actions' });
      if (left > 0 && !rec.passed) {
        var go = el('button', { class: 'lj-btn lj-btn--primary lj-quiz__retry' }, I('refresh') + '<span>Intentar de nuevo</span>');
        go.addEventListener('click', function () {
          if (busy) return; busy = true; go.disabled = true;
          J.quizStart(b).then(function (x) { busy = false; i = x.answered || 0; question(); root.querySelector('.lj-quiz__prompt').focus(); },
            function (e2) { busy = false; go.disabled = false; wrap.insertAdjacentHTML('beforeend', errorBox(e2.message)); });
        });
        wrap.appendChild(go);
      } else if (!rec.passed && !b.reinforcement && J.state.reinforcement) {
        wrap.innerHTML = '<a class="lj-btn lj-btn--ghost" href="#/refuerzo">' + I('book') + '<span>Ir a mi ruta de refuerzo</span></a>';
      }
      if (wrap.childNodes.length) root.querySelector('.lj-quiz__result').appendChild(wrap);
    }

    function finish(r) {
      ctx.notify();
      result(r, true);
      if (r.passed && LJ.Sound && LJ.Sound.ding) LJ.Sound.ding();   // campanita de cabina al aprobar
      if (r.correct === r.total) LJ.confetti();
    }

    intro();
    return root;
  });
  window.LJ = window.LJ || {};
  window.LJ.blocks = LJB;
})();
