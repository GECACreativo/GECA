/* GECA Learning Journeys · Constructor › Participantes
 * Solo administradores de GECA (el servidor lo exige en cada función).
 * - Lista de participantes de la organización dueña del curso, con cédula completa (cifrada en el servidor).
 * - Agregar / editar, importar Excel o CSV (revisión previa en el servidor, luego aplicar), activar / desactivar.
 * - Reiniciar intentos de una evaluación o todo el curso, con motivo obligatorio y registro en el historial.
 * LJPeople.render(pane, ctx) · ctx = { slug, rpc, el, I, esc, fmt, toast, modal, field }
 */
(function () {
  'use strict';
  var XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  var STATUS = {
    aprobado: { label: 'Aprobado', color: 'var(--s-aprobado)', icon: 'check' },
    aprobado_refuerzo: { label: 'Aprobado por refuerzo', color: 'var(--s-refuerzo-ok)', icon: 'award' },
    en_curso: { label: 'En curso', color: 'var(--s-curso)', icon: 'clock' },
    en_curso_refuerzo_aprobado: { label: 'En curso · refuerzo aprobado', color: 'var(--s-curso)', icon: 'clock' },
    en_refuerzo: { label: 'En refuerzo', color: 'var(--s-refuerzo)', icon: 'book' },
    no_aprobado: { label: 'No aprobado', color: 'var(--s-no)', icon: 'x' },
    sin_iniciar: { label: 'Sin iniciar', color: 'var(--s-sin)', icon: 'play' }
  };
  var ACTION = { crear: 'Creado', editar: 'Editado', importar: 'Importación', desactivar: 'Desactivado', activar: 'Activado',
    reiniciar_evaluacion: 'Reinicio de evaluación', reiniciar_curso: 'Reinicio del curso' };
  var ERR = {
    lj_email_exists: 'Ya existe un participante con ese correo en esta organización.',
    lj_cedula_exists: 'Ya existe un participante con esa cédula en esta organización.',
    lj_invalid_email: 'Revisa el correo: el formato no es válido.',
    lj_invalid_cedula: 'La cédula debe tener entre 5 y 15 dígitos.',
    lj_invalid_nombre: 'Escribe el nombre completo (2 a 120 caracteres).',
    lj_reason_required: 'Escribe el motivo (al menos 5 caracteres). Queda en el historial.',
    lj_nothing_to_reset: 'No hay intentos ni avance que reiniciar.',
    lj_no_enrollment: 'Esta persona todavía no ha iniciado el curso.',
    lj_no_participant: 'No se encontró el participante.',
    lj_too_many_rows: 'El archivo tiene más de 2.000 filas. Divídelo en partes.',
    lj_forbidden: 'Solo los administradores de GECA pueden gestionar participantes.'
  };
  var C, S;   // contexto y estado de la sección

  function err(e) {
    var m = (e && (e.message || e.error_description)) || String(e || '');
    var k = Object.keys(ERR).filter(function (x) { return m.indexOf(x) > -1; })[0];
    if (k) return ERR[k];
    if (/fetch|network|Failed/i.test(m)) return 'Sin conexión. Revisa tu internet e inténtalo de nuevo.';
    if (/JWT|auth/i.test(m)) return 'Tu sesión terminó. Vuelve a ingresar.';
    return 'Ocurrió un error: ' + m;
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function chip(c) {
    var s = STATUS[c] || STATUS.sin_iniciar;
    return '<span class="pn-st"><i style="background:' + s.color + '">' + C.I(s.icon) + '</i>' + C.esc(s.label) + '</span>';
  }
  function cedHTML(p) {
    return p.cedula ? '<span class="pn-mono">' + C.esc(p.cedula) + '</span>'
      : '<span class="pn-mono bp-ced-miss" title="Falta la cédula completa: edítala o vuelve a importar el archivo">•••• ' + C.esc(p.cedula_last4 || '') + ' ' + C.I('info') + '</span>';
  }
  // Calificación global: promedio de los mejores puntajes en los desafíos presentados (sin la evaluación de refuerzo).
  function gradeOf(x, quizzes) {
    var main = quizzes.filter(function (q) { return !q.reinforcement; }), rq = quizzes.filter(function (q) { return q.reinforcement; })[0];
    var qs = x.quizzes || {}, ref = rq && qs[rq.id], refOk = ref && ref.passed ? (ref.best || 0) : null;
    var sum = 0, n = 0, used = 0;
    main.forEach(function (q) {
      var r = qs[q.id]; if (!r || !r.attempts) return;
      var v = r.best || 0;
      // Si aprobó la ruta de refuerzo, ese puntaje reemplaza el de los desafíos que no aprobó.
      if (!r.passed && refOk != null && refOk > v) { v = refOk; used++; }
      sum += v; n++;
    });
    return { value: n ? Math.round(sum / n) : null, n: n, of: main.length, ref: used };
  }
  var ST_ORDER = ['aprobado', 'aprobado_refuerzo', 'en_curso_refuerzo_aprobado', 'en_curso', 'en_refuerzo', 'no_aprobado', 'sin_iniciar'];
  function quizShort(q) { return q.reinforcement ? 'Refuerzo' : (q.module_id || '').replace(/^m/i, 'M'); }

  /* ---------- carga ---------- */
  function load() {
    S.loading = true; draw();
    return Promise.all([C.rpc('lj_admin_participants', { p_slug: C.slug }), C.rpc('lj_admin_audit_list', { p_slug: C.slug })])
      .then(function (r) { S.data = r[0]; S.audit = r[1] || []; S.loading = false; S.error = null; draw(); })
      .catch(function (e) { S.loading = false; S.error = err(e); draw(); });
  }

  /* ---------- vista principal ---------- */
  function render(pane, ctx) {
    C = ctx; S = { pane: pane, tab: 'list', q: '', f: '', data: null, audit: [], loading: true, sort: (S && S.sort) || { key: 'nombre', dir: 1 } };
    load();
  }
  function draw() {
    var p = S.pane, el = C.el, I = C.I; if (!p || !p.isConnected) return;
    p.innerHTML = '';
    var d = S.data, empresa = d ? d.course.empresa : '';
    p.appendChild(el('div', { class: 'bd-head' }, [
      el('div', {}, [el('small', { text: 'Personas' }), el('h2', { text: 'Participantes' }),
        el('p', { text: 'Personas' + (empresa ? ' de ' + empresa : '') + ' que pueden ingresar a este curso con su cédula y correo. Cada cambio queda en el historial.' })]),
      el('div', { class: 'bd-head__act' }, [
        el('button', { class: 'pn-btn', onclick: template, html: I('download') + '<span>Plantilla Excel</span>' }),
        el('button', { class: 'pn-btn', onclick: importDialog, html: I('refresh') + '<span>Importar Excel o CSV</span>' }),
        el('button', { class: 'pn-btn pn-btn--dark', onclick: function () { editDialog(null); }, html: I('userPlus') + '<span>Agregar participante</span>' })])]));
    if (S.loading && !d) { p.appendChild(el('div', { class: 'pn-loading bp-loading', text: 'Cargando participantes…' })); return; }
    if (S.error) { p.appendChild(el('div', { class: 'pn-empty' }, [el('span', { html: I('info') }), el('div', {}, [el('b', { text: 'No se pudo cargar' }), el('p', { text: S.error }),
      el('button', { class: 'pn-btn', onclick: load, html: I('refresh') + '<span>Reintentar</span>' })])])); return; }

    var all = d.participants, act = all.filter(function (x) { return x.activo && !x.es_prueba; });
    var miss = all.filter(function (x) { return !x.cedula; }).length;
    p.appendChild(el('div', { class: 'bp-kpis' }, [
      kpi(act.length, 'Activos'), kpi(all.filter(function (x) { return !x.activo; }).length, 'Inactivos'),
      kpi(all.filter(function (x) { return x.es_prueba; }).length, 'De prueba'),
      kpi(act.filter(function (x) { return x.enrollment; }).length, 'Ya ingresaron al curso')]));
    if (miss) p.appendChild(el('div', { class: 'pn-empty bp-warn' }, [el('span', { html: I('info') }), el('div', {}, [
      el('b', { text: miss + (miss === 1 ? ' participante sin cédula completa' : ' participantes sin cédula completa') }),
      el('p', { text: 'Se cargaron antes de guardar la cédula cifrada. Edítalos o vuelve a importar el archivo con sus cédulas para completarla.' })])]));

    p.appendChild(el('div', { class: 'bp-tabs', role: 'tablist' }, [
      tab('list', 'Participantes', String(all.length)), tab('audit', 'Historial de cambios', String(S.audit.length))]));
    if (S.tab === 'audit') { p.appendChild(auditTable(S.audit, true)); return; }

    var search = el('input', { type: 'search', placeholder: 'Buscar por nombre, correo, cédula, cargo o área', value: S.q, 'aria-label': 'Buscar participantes' });
    search.addEventListener('input', function () { S.q = search.value; drawRows(); });
    var filt = el('select', { 'aria-label': 'Filtrar' }, [['', 'Todos'], ['activos', 'Activos'], ['inactivos', 'Inactivos'], ['prueba', 'De prueba'], ['sincedula', 'Sin cédula completa'], ['intentos', 'Con intentos agotados sin aprobar']].map(function (o) {
      var op = el('option', { value: o[0], text: o[1] }); if (o[0] === S.f) op.selected = true; return op; }));
    filt.addEventListener('change', function () { S.f = filt.value; drawRows(); });
    p.appendChild(el('div', { class: 'pn-filters bp-filters' }, [el('label', { class: 'pn-search' }, [el('span', { html: I('search') }), search]), filt]));
    var wrap = el('div', { class: 'pn-tablewrap' }); p.appendChild(wrap);
    var count = el('p', { class: 'bp-count' }); p.appendChild(count);
    function exhausted(x) {
      return d.quizzes.some(function (q) { var r = x.quizzes[q.id]; return r && !r.passed && r.attempts >= q.max_attempts; });
    }
    function drawRows() {
      var q = norm(S.q);
      var rows = all.filter(function (x) {
        if (S.f === 'activos' && !x.activo) return false;
        if (S.f === 'inactivos' && x.activo) return false;
        if (S.f === 'prueba' && !x.es_prueba) return false;
        if (S.f === 'sincedula' && x.cedula) return false;
        if (S.f === 'intentos' && !exhausted(x)) return false;
        return !q || norm([x.nombre, x.email, x.cedula, x.cedula_last4, x.cargo, x.area].join(' ')).indexOf(q) > -1;
      });
      count.textContent = rows.length + ' de ' + all.length + ' participantes';
      rows.forEach(function (x) { if (!x._g) x._g = gradeOf(x, d.quizzes); });
      var k = S.sort.key, dir = S.sort.dir;
      var val = function (x) {
        if (k === 'nombre') return norm(x.nombre); if (k === 'email') return norm(x.email);
        if (k === 'cedula') return String(x.cedula || x.cedula_last4 || '');
        if (k === 'estado') { var c = x.enrollment ? x.enrollment.compliance : 'sin_iniciar'; return ST_ORDER.indexOf(c) * 1000 - (x.enrollment ? x.enrollment.progress_pct : 0); }
        if (k === 'evals') return d.quizzes.filter(function (q) { var r = x.quizzes[q.id]; return r && r.passed; }).length * 100 + d.quizzes.filter(function (q) { var r = x.quizzes[q.id]; return r && r.attempts; }).length;
        if (k === 'nota') return x._g.value;
        return '';
      };
      rows.sort(function (a, b) {
        var x = val(a), y = val(b);
        if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
        if (typeof x === 'string') return dir * x.localeCompare(y, 'es', { numeric: true });
        return x < y ? -dir : x > y ? dir : 0;
      });
      wrap.innerHTML = '';
      if (!rows.length) { wrap.appendChild(el('p', { class: 'bp-none', text: all.length ? 'Ningún participante coincide con la búsqueda.' : 'Aún no hay participantes. Agrégalos uno a uno o importa un archivo.' })); return; }
      var tb = el('tbody');
      rows.forEach(function (x) {
        var e = x.enrollment;
        var quizzes = d.quizzes.map(function (qz) {
          var r = x.quizzes[qz.id]; if (!r || (!r.attempts && !r.open)) return '';
          var cls = r.passed ? 'is-ok' : r.attempts >= qz.max_attempts ? 'is-ko' : 'is-mid';
          return '<span class="bp-q ' + cls + '" title="' + C.esc(qz.title) + '">' + C.esc(quizShort(qz)) + ' · ' + r.attempts + '/' + qz.max_attempts + (r.best != null ? ' · ' + r.best + '%' : '') + (r.open ? ' · abierto' : '') + '</span>';
        }).join('');
        var tr = el('tr', { tabindex: '0', class: x.activo ? '' : 'is-off', onclick: function () { detail(x.id); },
          onkeydown: function (ev) { if (ev.key === 'Enter') detail(x.id); } }, [
          el('td', { html: '<b>' + C.esc(x.nombre) + '</b>' + (x.es_prueba ? ' <span class="bd-status is-pending">PRUEBA</span>' : '') + (!x.activo ? ' <span class="bd-status">Inactivo</span>' : '') +
            ((x.cargo || x.area) ? '<small class="bp-sub">' + C.esc([x.cargo, x.area].filter(Boolean).join(' · ')) + '</small>' : '') }),
          el('td', { text: x.email }), el('td', { html: cedHTML(x) }),
          el('td', { html: e ? chip(e.compliance) + '<small class="bp-sub">' + e.progress_pct + ' % de avance</small>' : chip('sin_iniciar') }),
          el('td', { html: quizzes || '<span class="bp-dim">—</span>' }),
          el('td', { class: 'num', html: x._g.value == null ? '<span class="bp-dim">—</span>' : '<span class="bp-grade ' + (x._g.value >= 80 ? 'is-ok' : 'is-low') + '">' + x._g.value + ' %</span><small class="bp-sub bp-nowrap">' + x._g.n + ' de ' + x._g.of + ' desafíos' + (x._g.ref ? ' · con refuerzo' : '') + '</small>' }),
          el('td', { class: 'num' }, [el('button', { class: 'pn-btn', html: C.I('settings') + '<span>Gestionar</span>', onclick: function (ev) { ev.stopPropagation(); detail(x.id); } })])]);
        tb.appendChild(tr);
      });
      var sh = function (key, label, cls) {
        var on = S.sort.key === key;
        return '<th' + (cls ? ' class="' + cls + '"' : '') + ' aria-sort="' + (on ? (S.sort.dir > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" data-sort="' + key + '">' + label + '<span class="bp-sort">' + (on ? (S.sort.dir > 0 ? '↑' : '↓') : '↕') + '</span></button></th>';
      };
      var head = el('thead', { html: '<tr>' + sh('nombre', 'Participante') + sh('email', 'Correo') + sh('cedula', 'Cédula') + sh('estado', 'Estado') + sh('evals', 'Evaluaciones') + sh('nota', 'Calificación global', 'num') + '<th></th></tr>' });
      head.querySelectorAll('[data-sort]').forEach(function (b) { b.onclick = function () {
        var key = b.getAttribute('data-sort'); S.sort = { key: key, dir: S.sort.key === key ? -S.sort.dir : (key === 'nota' || key === 'evals' ? -1 : 1) }; drawRows(); }; });
      wrap.appendChild(el('table', { class: 'pn-t bp-t' }, [head, tb]));
    }
    drawRows();
  }
  function kpi(n, l) { return C.el('div', { class: 'bp-kpi' }, [C.el('b', { text: String(n) }), C.el('span', { text: l })]); }
  function tab(id, label, n) {
    var on = S.tab === id;
    return C.el('button', { class: 'bp-tab' + (on ? ' is-on' : ''), role: 'tab', 'aria-selected': on ? 'true' : 'false', onclick: function () { S.tab = id; draw(); } },
      [C.el('span', { text: label }), C.el('em', { text: n })]);
  }
  function auditTable(list, withName) {
    var el = C.el;
    if (!list.length) return el('p', { class: 'bp-none', text: 'Todavía no hay cambios registrados.' });
    return el('div', { class: 'pn-tablewrap' }, [el('table', { class: 'pn-t bp-audit' }, [
      el('thead', { html: '<tr><th>Fecha</th><th>Acción</th>' + (withName ? '<th>Participante</th>' : '') + '<th>Detalle</th><th>Motivo</th><th>Por</th></tr>' }),
      el('tbody', {}, list.map(function (a) {
        var ch = a.changes ? Object.keys(a.changes).map(function (k) { var v = a.changes[k]; return k + ': ' + (v[0] == null ? '—' : v[0]) + ' → ' + (v[1] == null ? '—' : v[1]); }).join(' · ') : '';
        return el('tr', { class: 'is-static' }, [el('td', { class: 'bp-nowrap', text: C.fmt(a.at) }), el('td', { html: '<span class="bp-act bp-act--' + a.action + '">' + C.esc(ACTION[a.action] || a.action) + '</span>' }),
          withName ? el('td', { text: a.participant || '—' }) : null,
          el('td', { text: (a.summary || '') + (ch ? ' (' + ch + ')' : '') }), el('td', { text: a.reason || '—' }), el('td', { text: a.actor || '—' })]);
      }))])]);
  }

  /* ---------- detalle de un participante ---------- */
  function find(id) { return S.data.participants.filter(function (x) { return x.id === id; })[0]; }
  function detail(id) {
    var x = find(id); if (!x) return;
    var el = C.el, I = C.I, d = S.data, e = x.enrollment;
    var body = el('div', { class: 'bp-detail' });
    body.appendChild(el('dl', { class: 'pn-dl' }, [
      el('dt', { text: 'Correo' }), el('dd', { text: x.email }), el('dt', { text: 'Cédula' }), el('dd', { html: cedHTML(x) }),
      el('dt', { text: 'Cargo · Área' }), el('dd', { text: [x.cargo, x.area].filter(Boolean).join(' · ') || '—' }),
      el('dt', { text: 'Estado' }), el('dd', { html: e ? chip(e.compliance) + ' · ' + e.progress_pct + ' % (' + e.lessons_done + ' de ' + d.course.total_lessons + ' lecciones)' : chip('sin_iniciar') }),
      el('dt', { text: 'Último ingreso' }), el('dd', { text: C.fmt(x.last_login_at) }),
      el('dt', { text: 'Cuenta' }), el('dd', { text: (x.activo ? 'Activa' : 'Inactiva: no puede ingresar') + (x.es_prueba ? ' · participante de prueba' : '') })]));

    body.appendChild(el('h3', { class: 'bp-h3', text: 'Evaluaciones' }));
    var list = el('ul', { class: 'bp-quizzes' });
    d.quizzes.forEach(function (q) {
      var r = x.quizzes[q.id] || {}, has = r.attempts || r.open;
      var state = !has ? 'Sin intentos' : r.passed ? 'Aprobada' : r.attempts >= q.max_attempts ? 'Intentos agotados sin aprobar' : 'En curso';
      list.appendChild(el('li', { class: 'bp-quiz' + (r.passed ? ' is-ok' : has && r.attempts >= q.max_attempts ? ' is-ko' : '') }, [
        el('div', {}, [el('b', { text: q.title }), el('small', { text: (q.module_title || '') + ' · ' + state + (has ? ' · ' + (r.attempts || 0) + ' de ' + q.max_attempts + ' intentos' + (r.best != null ? ' · mejor ' + r.best + ' %' : '') + (r.open ? ' · un intento abierto' : '') : '') })]),
        has ? el('button', { class: 'pn-btn', html: I('refresh') + '<span>Reiniciar intentos</span>', onclick: function () { m.close(); resetQuizDialog(x, q, r); } }) : null]));
    });
    if (x.reinforcement) body.appendChild(el('p', { class: 'bp-note', html: I('book') + ' Ruta de refuerzo: <b>' + C.esc(x.reinforcement.status) + '</b>' + ((x.reinforcement.failed_quizzes || []).length ? ' · por ' + C.esc(x.reinforcement.failed_quizzes.join(', ')) : '') }));
    body.appendChild(list);

    var hist = S.audit.filter(function (a) { return a.participant_id === x.id; });
    body.appendChild(el('h3', { class: 'bp-h3', text: 'Historial de este participante' }));
    body.appendChild(auditTable(hist, false));

    var m = C.modal(x.nombre, body, [
      el('button', { class: 'pn-btn bp-danger', disabled: !e, title: e ? '' : 'Todavía no ha iniciado el curso', html: I('refresh') + '<span>Reiniciar todo el curso</span>', onclick: function () { m.close(); resetCourseDialog(x); } }),
      el('button', { class: 'pn-btn', html: I(x.activo ? 'lock' : 'check') + '<span>' + (x.activo ? 'Desactivar' : 'Activar') + '</span>', onclick: function () { m.close(); activeDialog(x); } }),
      el('button', { class: 'pn-btn pn-btn--dark', html: I('edit') + '<span>Editar datos</span>', onclick: function () { m.close(); editDialog(x); } })]);
    m.box.classList.add('bp-modal--wide');
  }

  /* ---------- agregar / editar ---------- */
  function editDialog(x) {
    var el = C.el, I = C.I;
    var nombre = el('input', { type: 'text', value: x ? x.nombre : '', autocomplete: 'off', maxlength: 120 });
    var email = el('input', { type: 'email', value: x ? x.email : '', autocomplete: 'off' });
    var ced = el('input', { type: 'text', inputmode: 'numeric', value: x ? (x.cedula || '') : '', autocomplete: 'off', placeholder: x && !x.cedula ? 'Termina en ' + x.cedula_last4 + ' · escríbela completa' : '' });
    var cargo = el('input', { type: 'text', value: x ? (x.cargo || '') : '' }), area = el('input', { type: 'text', value: x ? (x.area || '') : '' });
    var test = el('input', { type: 'checkbox', class: 'bd-switch' }); test.checked = !!(x && x.es_prueba);
    var msg = el('p', { class: 'pn-msg', role: 'alert' });
    var body = el('div', { class: 'bd-form' }, [
      C.field('Nombre completo', nombre), C.field('Correo', email, 'Con este correo y la cédula ingresa al curso.'),
      C.field('Cédula', ced, x ? 'Si la cambias, la persona debe ingresar con la nueva cédula.' : 'Solo números (5 a 15 dígitos). Se guarda cifrada.'),
      el('div', { class: 'bd-row2' }, [C.field('Cargo (opcional)', cargo), C.field('Área (opcional)', area)]),
      el('label', { class: 'bd-f bd-f--bool' }, [test, el('span', {}, [el('span', { class: 'bd-f__l', text: 'Participante de prueba' }), el('small', { class: 'bd-f__h', text: 'No aparece en los reportes de la organización y sus correos solo llegan a GECA.' })])]),
      msg]);
    var btn = el('button', { class: 'pn-btn pn-btn--dark', html: I('save') + '<span>' + (x ? 'Guardar cambios' : 'Agregar participante') + '</span>', onclick: function () {
      msg.textContent = ''; btn.disabled = true;
      C.rpc('lj_admin_save_participant', { p_slug: C.slug, p_id: x ? x.id : null, p_nombre: nombre.value, p_email: email.value, p_cedula: ced.value,
        p_cargo: cargo.value, p_area: area.value, p_es_prueba: test.checked })
        .then(function () { m.close(); C.toast(x ? 'Datos actualizados.' : 'Participante agregado. Ya puede ingresar con su cédula y correo.'); load(); })
        .catch(function (e) { msg.textContent = err(e); btn.disabled = false; });
    } });
    var m = C.modal(x ? 'Editar participante' : 'Agregar participante', body, [el('button', { class: 'pn-btn', text: 'Cancelar', onclick: function () { m.close(); } }), btn]);
  }

  /* ---------- activar / desactivar ---------- */
  function activeDialog(x) {
    var el = C.el, I = C.I, off = x.activo;
    var reason = el('textarea', { rows: 2, placeholder: off ? 'Ej.: retiro de la empresa' : 'Ej.: reintegro' });
    var msg = el('p', { class: 'pn-msg', role: 'alert' });
    var body = el('div', { class: 'bd-form' }, [
      el('p', { text: off ? 'No podrá ingresar al curso ni aparecerá en el panel de la organización. Sus resultados se conservan y puedes activarlo de nuevo cuando quieras.'
        : 'Podrá volver a ingresar con su cédula y correo, y aparecerá de nuevo en el panel con los resultados que tenía.' }),
      C.field('Motivo (opcional)', reason), msg]);
    var btn = el('button', { class: 'pn-btn pn-btn--dark', html: I(off ? 'lock' : 'check') + '<span>' + (off ? 'Desactivar' : 'Activar') + '</span>', onclick: function () {
      btn.disabled = true;
      C.rpc('lj_admin_set_participant_active', { p_slug: C.slug, p_id: x.id, p_active: !off, p_reason: reason.value })
        .then(function () { m.close(); C.toast(off ? 'Participante desactivado.' : 'Participante activado.'); load(); })
        .catch(function (e) { msg.textContent = err(e); btn.disabled = false; });
    } });
    var m = C.modal((off ? 'Desactivar a ' : 'Activar a ') + x.nombre, body, [el('button', { class: 'pn-btn', text: 'Cancelar', onclick: function () { m.close(); } }), btn]);
  }

  /* ---------- reinicios ---------- */
  function confirmBlock(text) {
    var el = C.el;
    var reason = el('textarea', { rows: 3, placeholder: 'Ej.: solicitud de Conecty por falla de conexión durante la evaluación' });
    var ok = el('input', { type: 'checkbox', class: 'bd-switch' });
    return { reason: reason, ok: ok, node: el('div', { class: 'bd-form' }, [
      C.field('Motivo (obligatorio)', reason, 'Queda en el historial junto con tu usuario y la fecha.'),
      el('label', { class: 'bd-f bd-f--bool' }, [ok, el('span', {}, [el('span', { class: 'bd-f__l', text: text })])])]) };
  }
  function resetQuizDialog(x, q, r) {
    var el = C.el, I = C.I;
    var effects = q.reinforcement
      ? ['Se borran sus ' + (r.attempts || 0) + ' intento(s) de la evaluación integral y vuelve a tener ' + q.max_attempts + '.', 'Su ruta de refuerzo vuelve a quedar pendiente.']
      : ['Se borran sus ' + (r.attempts || 0) + ' intento(s)' + (r.open ? ' (incluido el que tenía abierto)' : '') + ' y vuelve a tener ' + q.max_attempts + ' intentos.',
         'La lección de este desafío vuelve a quedar pendiente; al aprobarla recupera la insignia y el certificado de su destino.',
         'Si la ruta de refuerzo se activó solo por este desafío, se retira. Si hay otros desafíos pendientes, sigue activa.',
         'Las demás lecciones, evaluaciones e insignias no cambian.'];
    var cb = confirmBlock('Entiendo que los intentos anteriores se archivan en el historial y dejan de contar.');
    var msg = el('p', { class: 'pn-msg', role: 'alert' });
    var body = el('div', {}, [el('p', { class: 'bp-lead', html: 'Vas a reiniciar <b>' + C.esc(q.title) + '</b> para <b>' + C.esc(x.nombre) + '</b>.' }),
      el('ul', { class: 'bp-effects' }, effects.map(function (t) { return el('li', { text: t }); })), cb.node, msg]);
    var btn = el('button', { class: 'pn-btn pn-btn--dark', html: I('refresh') + '<span>Reiniciar intentos</span>', onclick: function () {
      msg.textContent = '';
      if (!cb.ok.checked) { msg.textContent = 'Marca la casilla de confirmación.'; return; }
      btn.disabled = true;
      C.rpc('lj_admin_reset_quiz', { p_slug: C.slug, p_participant: x.id, p_quiz: q.id, p_reason: cb.reason.value })
        .then(function (res) { m.close(); C.toast('Intentos reiniciados.' + (res && res.reinforcement ? ' ' + res.reinforcement + '.' : '')); load().then(function () { detail(x.id); }); })
        .catch(function (e) { msg.textContent = err(e); btn.disabled = false; });
    } });
    var m = C.modal('Reiniciar intentos', body, [el('button', { class: 'pn-btn', text: 'Cancelar', onclick: function () { m.close(); } }), btn]);
  }
  function resetCourseDialog(x) {
    var el = C.el, I = C.I, e = x.enrollment;
    var cb = confirmBlock('Entiendo que empezará el curso desde cero. Lo anterior queda archivado en el historial.');
    var msg = el('p', { class: 'pn-msg', role: 'alert' });
    var body = el('div', {}, [el('p', { class: 'bp-lead', html: 'Vas a reiniciar <b>todo el curso</b> para <b>' + C.esc(x.nombre) + '</b>.' }),
      el('ul', { class: 'bp-effects' }, ['Se borran su avance (' + e.progress_pct + ' %), todas sus evaluaciones, insignias, certificados y la ruta de refuerzo.',
        'En su próximo ingreso empieza el recorrido desde la bienvenida, con la versión publicada vigente.',
        'Sus datos de ingreso (cédula y correo) no cambian.'].map(function (t) { return el('li', { text: t }); })), cb.node, msg]);
    var btn = el('button', { class: 'pn-btn pn-btn--dark bp-danger', html: I('refresh') + '<span>Reiniciar todo el curso</span>', onclick: function () {
      msg.textContent = '';
      if (!cb.ok.checked) { msg.textContent = 'Marca la casilla de confirmación.'; return; }
      btn.disabled = true;
      C.rpc('lj_admin_reset_course', { p_slug: C.slug, p_participant: x.id, p_reason: cb.reason.value })
        .then(function () { m.close(); C.toast('Curso reiniciado desde cero.'); load(); })
        .catch(function (e2) { msg.textContent = err(e2); btn.disabled = false; });
    } });
    var m = C.modal('Reiniciar todo el curso', body, [el('button', { class: 'pn-btn', text: 'Cancelar', onclick: function () { m.close(); } }), btn]);
  }

  /* ---------- importar ---------- */
  var XLSX_P = null;
  function loadXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (XLSX_P) return XLSX_P;
    XLSX_P = new Promise(function (ok, ko) {
      var s = document.createElement('script'); s.src = XLSX_URL; s.onload = function () { ok(window.XLSX); };
      s.onerror = function () { XLSX_P = null; ko(new Error('No se pudo cargar la librería de Excel. Revisa tu conexión.')); };
      document.head.appendChild(s);
    });
    return XLSX_P;
  }
  var COLS = { nombre: ['nombre', 'nombres', 'nombre completo', 'nombres y apellidos', 'colaborador', 'name'], email: ['correo', 'email', 'e-mail', 'correo electronico', 'mail'],
    cedula: ['cedula', 'documento', 'numero de documento', 'identificacion', 'cc', 'no. documento', 'numero de cedula'], cargo: ['cargo', 'puesto'], area: ['area', 'dependencia', 'departamento'] };
  function key(h) { return norm(h).replace(/[^a-z0-9 .-]/g, '').trim(); }
  function mapRows(aoa) {
    // busca la fila de encabezados en las primeras 10 filas
    for (var hi = 0; hi < Math.min(10, aoa.length); hi++) {
      var heads = (aoa[hi] || []).map(key), idx = {};
      Object.keys(COLS).forEach(function (k) { var j = heads.findIndex(function (h) { return COLS[k].indexOf(h) > -1; }); if (j > -1) idx[k] = j; });
      if (idx.nombre != null && idx.email != null && idx.cedula != null) {
        var rows = [];
        for (var i = hi + 1; i < aoa.length; i++) {
          var r = aoa[i] || [], o = {}, empty = true;
          Object.keys(idx).forEach(function (k) { var v = r[idx[k]]; v = v == null ? '' : String(v).trim(); if (v) empty = false; o[k] = v; });
          if (!empty) { o._fila = i + 1; rows.push(o); }
        }
        return { rows: rows, found: Object.keys(idx) };
      }
    }
    return { rows: null, heads: (aoa.find(function (r) { return r && r.some(function (c) { return c != null && String(c).trim(); }); }) || []).map(String) };
  }
  function importDialog() {
    var el = C.el, I = C.I;
    var file = el('input', { type: 'file', accept: '.xlsx,.xls,.csv' });
    var msg = el('p', { class: 'pn-msg', role: 'alert' });
    var out = el('div', { class: 'bp-imp' });
    var rows = null;
    var body = el('div', { class: 'bd-form' }, [
      el('p', { html: 'El archivo debe tener una fila de encabezados con las columnas <b>Nombre</b>, <b>Correo</b> y <b>Cédula</b>; <b>Cargo</b> y <b>Área</b> son opcionales. Si un correo ya existe, se actualizan sus datos. Nadie se elimina.' }),
      C.field('Archivo Excel o CSV', file), msg, out]);
    var go = el('button', { class: 'pn-btn pn-btn--dark', disabled: true, html: I('check') + '<span>Importar</span>', onclick: apply });
    var m = C.modal('Importar participantes', body, [el('button', { class: 'pn-btn', text: 'Cancelar', onclick: function () { m.close(); } }), go]);
    m.box.classList.add('bp-modal--wide');
    file.addEventListener('change', function () {
      msg.textContent = ''; out.innerHTML = ''; go.disabled = true; rows = null;
      var f = file.files[0]; if (!f) return;
      out.appendChild(el('p', { class: 'bp-dim', text: 'Leyendo el archivo…' }));
      loadXlsx().then(function (X) { return f.arrayBuffer().then(function (buf) {
        var wb = X.read(buf, { type: 'array', raw: false });
        var ws = wb.Sheets[wb.SheetNames[0]];
        return X.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      }); }).then(function (aoa) {
        var r = mapRows(aoa);
        if (!r.rows) { out.innerHTML = ''; msg.textContent = 'No encontré las columnas Nombre, Correo y Cédula. Encabezados leídos: ' + (r.heads || []).filter(Boolean).join(', '); return; }
        if (!r.rows.length) { out.innerHTML = ''; msg.textContent = 'El archivo no tiene filas con datos.'; return; }
        rows = r.rows;
        return C.rpc('lj_admin_import_participants', { p_slug: C.slug, p_rows: rows, p_apply: false }).then(review);
      }).catch(function (e) { out.innerHTML = ''; msg.textContent = err(e); });
    });
    function review(res) {
      out.innerHTML = '';
      var k = res.counts, ok = k.nuevo + k.actualizar;
      out.appendChild(el('div', { class: 'bp-kpis bp-kpis--sm' }, [kpi(k.nuevo, 'Nuevos'), kpi(k.actualizar, 'Se actualizan'), kpi(k.sin_cambios, 'Sin cambios'), kpi(k.error, 'Con error')]));
      var LBL = { nuevo: 'Nuevo', actualizar: 'Se actualiza', sin_cambios: 'Sin cambios', error: 'Error' };
      var order = { error: 0, nuevo: 1, actualizar: 2, sin_cambios: 3 };
      var list = res.rows.slice().sort(function (a, b) { return order[a.action] - order[b.action] || a.n - b.n; });
      out.appendChild(el('div', { class: 'pn-tablewrap bp-impt' }, [el('table', { class: 'pn-t' }, [
        el('thead', { html: '<tr><th>Fila</th><th>Resultado</th><th>Nombre</th><th>Correo</th><th>Cédula</th><th>Detalle</th></tr>' }),
        el('tbody', {}, list.map(function (r) {
          return el('tr', { class: 'is-static bp-r--' + r.action }, [el('td', { class: 'num', text: String((rows[r.n - 1] && rows[r.n - 1]._fila) || r.n) }), el('td', { html: '<span class="bp-res bp-res--' + r.action + '">' + LBL[r.action] + '</span>' }),
            el('td', { text: r.nombre || '—' }), el('td', { text: r.email || '—' }), el('td', { class: 'pn-mono', text: r.cedula_last4 ? '…' + r.cedula_last4 : '—' }),
            el('td', { text: r.msg || (r.was_inactive ? 'Estaba inactivo: se reactiva' : '') })]);
        }))])]));
      if (k.error) out.appendChild(el('p', { class: 'bp-note', html: I('info') + ' Las filas con error no se importan. Corrígelas en el archivo y vuelve a cargarlo, o importa ahora las demás.' }));
      go.disabled = !ok;
      go.querySelector('span').textContent = ok ? 'Importar ' + ok + (ok === 1 ? ' participante' : ' participantes') : 'No hay cambios para importar';
    }
    function apply() {
      if (!rows) return; go.disabled = true; msg.textContent = '';
      C.rpc('lj_admin_import_participants', { p_slug: C.slug, p_rows: rows, p_apply: true })
        .then(function (res) { m.close(); C.toast('Importación lista: ' + res.counts.nuevo + ' nuevos y ' + res.counts.actualizar + ' actualizados.'); load(); })
        .catch(function (e) { msg.textContent = err(e); go.disabled = false; });
    }
  }
  function template() {
    loadXlsx().then(function (X) {
      var ws = X.utils.aoa_to_sheet([['Nombre', 'Correo', 'Cédula', 'Cargo', 'Área'], ['Nombre Apellido', 'nombre.apellido@empresa.com', '1234567890', 'Cargo (opcional)', 'Área (opcional)']]);
      ws['!cols'] = [{ wch: 32 }, { wch: 34 }, { wch: 16 }, { wch: 24 }, { wch: 22 }];
      var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Participantes');
      X.writeFile(wb, 'plantilla-participantes.xlsx');
    }).catch(function (e) { C.toast(err(e), 'error'); });
  }

  window.LJPeople = { render: render, _mapRows: mapRows };
})();
