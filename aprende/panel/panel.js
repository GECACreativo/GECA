/* GECA Learning Journeys · Panel de seguimiento
 * - Ingreso con la cuenta del Portal GECA (correo + contraseña).
 * - Los datos vienen solo de la función lj_dashboard (Supabase), que valida el rol:
 *   GECA (admins) ve todo y puede incluir usuarios de prueba; el administrador del cliente
 *   (lj_org_admins) ve solo su organización y nunca ve usuarios de prueba.
 * - Sin datos simulados: si no hay participantes, el panel lo dice.
 */
(function () {
  'use strict';
  var CFG = {
    url: 'https://aynfjhepnsidssrxblat.supabase.co',
    key: 'sb_publishable_WdFUbarKlUsg-de3J0vnAg_TQkQWGfq'
  };
  var I = function (n, c) { return window.LJIcon ? window.LJIcon(n, c) : ''; };
  var app = document.getElementById('app');
  var tip = document.getElementById('pnTip');

  var STATUS = [
    { key: 'aprobado', label: 'Aprobado', color: 'var(--s-aprobado)', icon: 'check' },
    { key: 'aprobado_refuerzo', label: 'Aprobado por refuerzo', color: 'var(--s-refuerzo-ok)', icon: 'award' },
    { key: 'en_curso', label: 'En curso', color: 'var(--s-curso)', icon: 'clock' },
    { key: 'en_refuerzo', label: 'En refuerzo', color: 'var(--s-refuerzo)', icon: 'book' },
    { key: 'no_aprobado', label: 'No aprobado', color: 'var(--s-no)', icon: 'x' },
    { key: 'sin_iniciar', label: 'Sin iniciar', color: 'var(--s-sin)', icon: 'play' }
  ];
  var SBY = {}; STATUS.forEach(function (s) { SBY[s.key] = s; });
  // estado detallado -> grupo del gráfico
  function bucket(c) { return c === 'en_curso_refuerzo_aprobado' ? 'en_curso' : (SBY[c] ? c : 'sin_iniciar'); }
  // cédula completa (GECA y administración del cliente); si aún no está cifrada, solo los últimos 4 dígitos
  function cedText(p) { return p.cedula ? esc(p.cedula) : '•••• ' + esc(p.cedula_last4 || ''); }
  function cedExport(p) { return p.cedula || '****' + (p.cedula_last4 || ''); }
  function statusLabel(c) { return c === 'en_curso_refuerzo_aprobado' ? 'En curso · refuerzo aprobado' : (SBY[c] ? SBY[c].label : c); }

  var S = { sb: null, user: null, courses: [], slug: null, data: null, includeTest: false, loading: false,
            f: { q: '', estado: '', area: '', pend: '' }, sort: { key: 'nombre', dir: 1 } };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtDate(d, withTime) {
    if (!d) return '—';
    try { return new Date(d).toLocaleString('es-CO', withTime === false ? { dateStyle: 'medium', timeZone: 'America/Bogota' } : { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' }); }
    catch (e) { return d; }
  }
  function pct(a, b) { return b ? Math.round(a * 100 / b) : 0; }
  // Calificación global: promedio de los mejores puntajes en los desafíos del curso que la persona ya presentó (sin la evaluación de refuerzo).
  function gradeOf(p, quizzes) {
    var main = quizzes.filter(function (q) { return !q.reinforcement; }), rq = quizzes.filter(function (q) { return q.reinforcement; })[0];
    var qs = p.quizzes || {}, ref = rq && qs[rq.id], refOk = ref && ref.passed ? (ref.best || 0) : null;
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
  function gradeCls(v) { return v == null ? '' : v >= 80 ? ' is-ok' : ' is-low'; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  /* ---------------- conexión ---------------- */
  function client() {
    if (S.sb) return S.sb;
    if (!window.supabase) throw new Error('No se pudo cargar la librería de conexión. Revisa tu internet.');
    // Misma sesión del Portal GECA (mismo dominio): quien ya ingresó al portal no tiene que volver a ingresar.
    S.sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true } });
    return S.sb;
  }
  function friendly(err) {
    var m = (err && (err.message || err.error_description)) || '';
    if (/Invalid login/i.test(m)) return 'Correo o contraseña incorrectos.';
    if (/lj_forbidden/.test(m)) return 'Tu usuario no tiene permiso para ver el seguimiento de este curso.';
    if (/lj_no_course/.test(m)) return 'El curso no existe o fue retirado.';
    if (/lj_auth_required|JWT/i.test(m)) return 'Tu sesión terminó. Vuelve a ingresar.';
    if (/fetch|network|Failed/i.test(m)) return 'Sin conexión. Revisa tu internet e inténtalo de nuevo.';
    return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
  }

  /* ---------------- ingreso ---------------- */
  function viewLogin(msg) {
    app.innerHTML =
      '<main class="pn-login"><div class="pn-login__card">' +
      '<img src="../../Logo%20GECA.png" alt="GECA Creativo">' +
      '<div class="pn-eyebrow">GECA Learning Journeys</div>' +
      '<h1>Panel de seguimiento</h1>' +
      '<p>Consulta en tiempo real el avance y los resultados de los participantes de tus rutas de aprendizaje.</p>' +
      '<form class="pn-form" id="pnLogin" novalidate>' +
      '<label>Correo<input type="email" name="email" autocomplete="username" required></label>' +
      '<label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label>' +
      '<p class="pn-msg" id="pnMsg" role="alert">' + esc(msg || '') + '</p>' +
      '<button class="pn-btn pn-btn--dark" type="submit">' + I('lock') + '<span>Ingresar</span></button>' +
      '</form>' +
      '<p class="pn-note">Usa la misma cuenta del Portal de clientes de GECA. Si no tienes acceso, escríbenos a mentescreativas@gecacreativo.com.</p>' +
      '</div></main>';
    var f = document.getElementById('pnLogin');
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var email = f.email.value.trim(), pw = f.password.value, out = document.getElementById('pnMsg'), btn = f.querySelector('button');
      if (!email || !pw) { out.textContent = 'Escribe tu correo y tu contraseña.'; return; }
      btn.disabled = true; out.textContent = '';
      client().auth.signInWithPassword({ email: email, password: pw }).then(function (r) {
        if (r.error) throw r.error;
        S.user = r.data.user; return start();
      }).catch(function (e) { out.textContent = friendly(e); btn.disabled = false; });
    };
  }

  /* ---------------- arranque ---------------- */
  function boot() {
    try { client(); } catch (e) { app.innerHTML = emptyBox('info', 'No se pudo abrir el panel', e.message, true); return; }
    S.sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) return viewLogin();
      S.user = s.user; return start();
    }).catch(function () { viewLogin(); });
  }
  function start() {
    app.innerHTML = '<div class="pn-loading">Cargando panel…</div>';
    return S.sb.rpc('lj_dashboard_courses').then(function (r) {
      if (r.error) throw r.error;
      S.courses = r.data || [];
      if (!S.courses.length) {
        app.innerHTML = shellTop() + '<main class="pn-main">' + emptyBox('lock', 'Tu usuario no tiene paneles de seguimiento asignados',
          'Si eres administrador de una organización, pide a GECA Creativo que habilite tu acceso.', true) + '</main>' + foot();
        bindTop(); return;
      }
      var want = (location.hash.match(/curso=([\w-]+)/) || [])[1];
      S.slug = (S.courses.filter(function (c) { return c.slug === want; })[0] || S.courses[0]).slug;
      return load();
    }).catch(function (e) {
      if (/JWT|auth/i.test((e && e.message) || '')) { return S.sb.auth.signOut().then(function () { viewLogin('Tu sesión terminó. Vuelve a ingresar.'); }); }
      app.innerHTML = shellTop() + '<main class="pn-main">' + emptyBox('info', 'No se pudo cargar el panel', friendly(e), true) + '</main>' + foot(); bindTop();
    });
  }
  function load() {
    S.loading = true;
    var btn = document.getElementById('pnRefresh'); if (btn) btn.disabled = true;
    return S.sb.rpc('lj_dashboard', { p_slug: S.slug, p_include_test: S.includeTest }).then(function (r) {
      if (r.error) throw r.error;
      S.data = prepare(r.data); S.loading = false; render();
    }).catch(function (e) {
      S.loading = false;
      app.innerHTML = shellTop() + '<main class="pn-main">' + emptyBox('info', 'No se pudo cargar el seguimiento', friendly(e), true) + '</main>' + foot(); bindTop();
    });
  }

  /* ---------------- datos ---------------- */
  function prepare(d) {
    var mods = d.modules || [], quizzes = d.quizzes || [];
    (d.participants || []).forEach(function (p) {
      p.bucket = bucket(p.compliance);
      p.mod = {};
      mods.forEach(function (m) {
        var n = (p.modules && p.modules[m.id]) || 0;
        p.mod[m.id] = n >= m.lessons && m.lessons > 0 ? 'done' : (n > 0 ? 'part' : 'none');
      });
      p.q = p.quizzes || {};
      var g = gradeOf(p, quizzes); p.grade = g.value; p.gradeN = g.n; p.gradeOf = g.of; p.gradeRef = g.ref;
      p._search = norm([p.nombre, p.email, p.cedula || p.cedula_last4, p.cargo, p.area].join(' '));
    });
    d.areas = Array.from(new Set((d.participants || []).map(function (p) { return p.area; }).filter(Boolean))).sort();
    d.modTitle = {}; mods.forEach(function (m, i) { m.n = i + 1; d.modTitle[m.id] = 'Módulo ' + (i + 1) + ' · ' + m.title; });
    d.quizzes = quizzes;
    return d;
  }
  function filtered() {
    var f = S.f, q = norm(f.q).trim();
    var rows = S.data.participants.filter(function (p) {
      if (q && p._search.indexOf(q) < 0) return false;
      if (f.estado && p.bucket !== f.estado) return false;
      if (f.area && p.area !== f.area) return false;
      if (f.pend && p.mod[f.pend] === 'done') return false;
      return true;
    });
    var k = S.sort.key, dir = S.sort.dir, order = {}; STATUS.forEach(function (s, i) { order[s.key] = i; });
    rows.sort(function (a, b) {
      var x, y;
      if (k === 'estado') { x = order[a.bucket]; y = order[b.bucket]; }
      else if (k === 'avance') { x = a.progress_pct; y = b.progress_pct; }
      else if (k === 'nota') { if (a.grade == null || b.grade == null) return a.grade == null ? (b.grade == null ? 0 : 1) : -1; x = a.grade; y = b.grade; }
      else if (k === 'actividad') { x = a.last_activity_at || ''; y = b.last_activity_at || ''; }
      else { return dir * norm(a[k]).localeCompare(norm(b[k]), 'es', { numeric: true }); }
      return x < y ? -dir : x > y ? dir : 0;
    });
    return rows;
  }
  function summary(list) {
    var n = list.length, c = {};
    STATUS.forEach(function (s) { c[s.key] = 0; });
    list.forEach(function (p) { c[p.bucket]++; });
    return {
      n: n, counts: c,
      logged: list.filter(function (p) { return p.first_login_at; }).length,
      started: list.filter(function (p) { return p.started_at || p.lessons_done > 0; }).length,
      finished: list.filter(function (p) { return p.completed_at; }).length,
      approved: c.aprobado + c.aprobado_refuerzo,
      avg: n ? Math.round(list.reduce(function (a, p) { return a + (p.progress_pct || 0); }, 0) / n) : 0,
      graded: list.filter(function (p) { return p.grade != null; }).length,
      gradeAvg: (function () { var g = list.filter(function (p) { return p.grade != null; }); return g.length ? Math.round(g.reduce(function (a, p) { return a + p.grade; }, 0) / g.length) : null; })(),
      gradeOk: list.filter(function (p) { return p.grade != null && p.grade >= 80; }).length
    };
  }

  /* ---------------- vista ---------------- */
  function shellTop() {
    var d = S.data, role = d ? d.viewer.role : (S.courses[0] && S.courses[0].can_see_tests ? 'geca' : 'cliente');
    return '<header class="pn-geca"><div class="pn-geca__in">' +
      '<a class="pn-geca__brand" href="../../" aria-label="GECA Creativo"><img src="../../Logo%20GECA.png" alt="GECA Creativo"><span class="pn-geca__name"><b>GECA</b><span>Learning Journeys</span></span></a>' +
      '<nav class="pn-topnav" aria-label="Herramientas">' +
        '<a href="./" aria-current="page">' + I('clipboard') + '<span>Seguimiento</span></a>' +
        (role === 'geca' ? '<a href="../constructor/">' + I('construction') + '<span>Constructor</span></a>' : '') +
        '<a href="../" title="Abre la ruta del participante (ingreso con cédula y correo)">' + I('map') + '<span>Ver el curso</span></a>' +
      '</nav>' +
      '<div class="pn-geca__right">' +
      (S.courses.length ? '<span class="pn-role' + (role === 'geca' ? '' : ' pn-role--cliente') + '">' + (role === 'geca' ? 'Administrador GECA' : 'Administrador cliente') + '</span>' : '') +
      '<span class="pn-who">' + esc(S.user && S.user.email) + '</span>' +
      '<button class="pn-out" id="pnOut">' + I('logout') + '<span>Salir</span></button></div>' +
      '</div></header>';
  }
  function foot() { return '<footer class="pn-foot">GECA Learning Journeys · una plataforma de GECA Creativo</footer>'; }
  function bindTop() {
    var o = document.getElementById('pnOut');
    if (o) o.onclick = function () { S.sb.auth.signOut().then(function () { S.data = null; S.courses = []; viewLogin(); }); };
  }
  function emptyBox(icon, title, text, isErr) {
    return '<div class="pn-empty' + (isErr ? ' pn-error' : '') + '" role="status">' + I(icon) + '<div><b>' + esc(title) + '</b><p>' + esc(text) + '</p></div></div>';
  }
  function chip(c) {
    var s = SBY[bucket(c)];
    return '<span class="pn-st"><i style="background:' + s.color + '">' + I(s.icon) + '</i>' + esc(statusLabel(c)) + '</span>';
  }

  function render() {
    var d = S.data, c = d.course, th = (c.theme || {}), col = th.colors || {}, brand = th.brand || {};
    var all = d.participants, sm = summary(all), isGeca = d.viewer.role === 'geca';
    document.documentElement.style.setProperty('--c-primary', col.primary || '#211C1D');
    document.documentElement.style.setProperty('--c-on', col.onPrimary || '#fff');
    document.title = 'Seguimiento · ' + (c.short_title || c.title) + ' · GECA Learning Journeys';

    var courseSel = S.courses.length > 1 ? '<select id="pnCourse" aria-label="Curso">' + S.courses.map(function (x) {
      return '<option value="' + esc(x.slug) + '"' + (x.slug === S.slug ? ' selected' : '') + '>' + esc((x.empresa ? x.empresa + ' · ' : '') + x.title) + '</option>'; }).join('') + '</select>' : '';

    var html = shellTop() +
      '<section class="pn-course" aria-label="Curso"><div class="pn-course__in">' +
      (brand.logoOnDark ? '<img class="pn-course__logo" src="' + esc(/^https?:/i.test(brand.logoOnDark) ? brand.logoOnDark : '../' + brand.logoOnDark) + '" alt="' + esc(brand.name || c.empresa) + '">' : '') +
      '<div class="pn-course__t"><small>Panel de seguimiento · ' + esc(c.empresa || '') + '</small><b>' + esc(c.title) + '</b></div>' + courseSel +
      '</div></section>' +
      '<main class="pn-main" id="pnMain">' +
      '<div class="pn-toolbar">' +
      '<span class="pn-live"><i aria-hidden="true"></i>Datos reales de la plataforma</span>' +
      '<span>Actualizado ' + esc(fmtDate(d.generated_at)) + ' · versión publicada ' + esc(c.published_version) + '</span>' +
      '<span class="pn-spacer"></span>' +
      (isGeca ? '<label class="pn-toggle"><input type="checkbox" id="pnTest"' + (S.includeTest ? ' checked' : '') + '> Incluir usuarios de prueba (solo GECA)</label>' : '') +
      '<button class="pn-btn" id="pnRefresh">' + I('refresh') + '<span>Actualizar</span></button>' +
      '<button class="pn-btn" id="pnCsv"' + (all.length ? '' : ' disabled') + '>' + I('download') + '<span>CSV</span></button>' +
      '<button class="pn-btn" id="pnCsvAns"' + (all.length ? '' : ' disabled') + ' title="Cada pregunta de cada evaluación: respuesta elegida, respuesta correcta y resultado">' + I('download') + '<span>CSV respuestas</span></button>' +
      '<button class="pn-btn pn-btn--dark" id="pnXlsx"' + (all.length ? '' : ' disabled') + '>' + I('download') + '<span>Excel</span></button>' +
      '</div>';

    if (!all.length) {
      html += emptyBox('user', 'Aún no hay participantes cargados en este curso',
        'Cuando se cargue el listado de colaboradores, su ingreso, avance y resultados aparecerán aquí automáticamente.' +
        (isGeca ? ' Puedes activar "Incluir usuarios de prueba" para revisar el panel con las cuentas de prueba de GECA.' : ''));
    }

    html += kpis(sm) +
      '<div class="pn-grid2">' +
      '<section class="pn-card" aria-labelledby="hCum"><h2 id="hCum">Estado de cumplimiento</h2><p class="pn-sub">Aprobación con 80 % y máximo 2 intentos por evaluación. Toca un estado para filtrar la tabla.</p>' + stackChart(sm) + '</section>' +
      '<section class="pn-card" aria-labelledby="hMod"><h2 id="hMod">Avance por módulo</h2><p class="pn-sub">Participantes que completaron todas las actividades de cada módulo.</p>' + moduleChart(all) + '</section>' +
      '</div>' +
      '<section class="pn-card" aria-labelledby="hEv"><h2 id="hEv">Resultados por evaluación</h2><p class="pn-sub">Mejor puntaje de cada participante. "Sin aprobar tras 2 intentos" activa la ruta de refuerzo.</p>' + quizTable(all) + '</section>' +
      '<section class="pn-card" aria-labelledby="hPart"><h2 id="hPart">Seguimiento individual</h2><p class="pn-sub">Toca una fila para ver el detalle.</p>' +
      filtersBar(d) + '<div id="pnTable"></div></section>' +
      '</main>' + foot();
    app.innerHTML = html;
    bindTop(); bindMain(); renderTable();
  }

  function kpis(sm) {
    var t = function (label, val, sub, cls) { return '<div class="pn-kpi' + (cls ? ' ' + cls : '') + '"><small>' + label + '</small><b>' + val + '</b><span>' + sub + '</span></div>'; };
    var meter = function (v) { return '<i class="pn-kpi__bar"><span style="width:' + (v || 0) + '%"></span></i>'; };
    return '<section class="pn-kpis" aria-label="Indicadores">' +
      t('Participación', pct(sm.logged, sm.n) + ' %', sm.logged + ' de ' + sm.n + ' ingresaron al curso' + meter(pct(sm.logged, sm.n)), 'pn-kpi--hero') +
      t('Calificación promedio', sm.gradeAvg == null ? '—' : sm.gradeAvg + ' %', sm.graded ? 'de ' + sm.graded + ' con desafíos presentados' + meter(sm.gradeAvg) : 'aún nadie presenta desafíos', 'pn-kpi--grade') +
      t('Cumplimiento', pct(sm.approved, sm.n) + ' %', sm.approved + ' de ' + sm.n + ' aprobados') +
      t('Calificación ≥ 80 %', sm.graded ? pct(sm.gradeOk, sm.graded) + ' %' : '—', sm.gradeOk + ' de ' + sm.graded + ' calificados') +
      t('Avance promedio', sm.avg + ' %', 'de las actividades') +
      t('Terminaron la ruta', sm.finished, pct(sm.finished, sm.n) + ' % · iniciaron ' + sm.started) +
      '</section>';
  }
  function stackChart(sm) {
    var segs = STATUS.filter(function (s) { return sm.counts[s.key] > 0; }).map(function (s) {
      return '<div style="width:' + (sm.counts[s.key] * 100 / sm.n) + '%;background:' + s.color + '" data-tip="<b>' + esc(s.label) + '</b>' + sm.counts[s.key] + ' participantes · ' + pct(sm.counts[s.key], sm.n) + ' %" data-estado="' + s.key + '"></div>';
    }).join('');
    return '<div class="pn-stack" role="img" aria-label="Distribución por estado de cumplimiento">' + (sm.n ? segs : '') + '</div>' +
      '<ul class="pn-legend">' + STATUS.map(function (s) {
        return '<li><button data-estado="' + s.key + '" aria-pressed="' + (S.f.estado === s.key) + '"><i style="background:' + s.color + '"></i><span>' + esc(s.label) + '</span><span class="n">' + sm.counts[s.key] + '</span><span class="p">' + pct(sm.counts[s.key], sm.n) + ' %</span></button></li>';
      }).join('') + '</ul>';
  }
  function moduleChart(all) {
    var n = all.length;
    return '<div class="pn-bars">' + S.data.modules.map(function (m, i) {
      var done = all.filter(function (p) { return p.mod[m.id] === 'done'; }).length;
      var part = all.filter(function (p) { return p.mod[m.id] === 'part'; }).length;
      var v = pct(done, n);
      return '<div class="pn-bar"><div class="pn-bar__label"><b title="' + esc(m.title) + '">Módulo ' + (i + 1) + ' · ' + esc(m.title) + '</b></div>' +
        '<div class="pn-bar__track"><div class="pn-bar__area"><div class="pn-bar__fill" style="width:' + v + '%" data-tip="<b>Módulo ' + (i + 1) + '</b>' + done + ' de ' + n + ' completaron · ' + part + ' en curso"></div></div><span class="pn-bar__val">' + v + ' % · ' + done + ' de ' + n + '</span></div>' +
        (part ? '<div class="pn-bar__partial">' + part + ' en curso</div>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function quizTable(all) {
    var rows = S.data.quizzes.map(function (q) {
      var took = 0, ok = 0, sum = 0, out = 0;
      all.forEach(function (p) {
        var r = p.q[q.id]; if (!r || !r.attempts) return;
        took++; sum += r.best || 0; if (r.passed) ok++; else if (r.attempts >= q.max_attempts) out++;
      });
      return '<tr><td>' + esc(q.title) + (q.reinforcement ? ' <span class="pn-muted">(refuerzo)</span>' : '') + '</td><td class="num">' + took + '</td><td class="num">' + ok + (took ? ' <span class="pn-muted">(' + pct(ok, took) + ' %)</span>' : '') + '</td><td class="num">' + (took ? Math.round(sum / took) + ' %' : '—') + '</td><td class="num">' + out + '</td></tr>';
    }).join('');
    return '<div class="pn-tablewrap"><table class="pn-t"><thead><tr><th>Evaluación</th><th class="num">Presentaron</th><th class="num">Aprobaron</th><th class="num">Promedio del mejor puntaje</th><th class="num">Sin aprobar tras 2 intentos</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function filtersBar(d) {
    var opt = function (v, l, cur) { return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>'; };
    return '<div class="pn-filters">' +
      '<label class="pn-search">' + I('search') + '<input id="pnQ" type="search" placeholder="Buscar por nombre, correo, cédula, cargo o área" value="' + esc(S.f.q) + '" aria-label="Buscar participante"></label>' +
      '<select id="pnEstado" aria-label="Filtrar por estado">' + opt('', 'Todos los estados', S.f.estado) + STATUS.map(function (s) { return opt(s.key, s.label, S.f.estado); }).join('') + '</select>' +
      '<select id="pnArea" aria-label="Filtrar por área">' + opt('', 'Todas las áreas', S.f.area) + d.areas.map(function (a) { return opt(a, a, S.f.area); }).join('') + '</select>' +
      '<select id="pnPend" aria-label="Filtrar por módulo pendiente">' + opt('', 'Cualquier avance', S.f.pend) + d.modules.map(function (m, i) { return opt(m.id, 'Pendiente: Módulo ' + (i + 1), S.f.pend); }).join('') + '</select>' +
      '<button class="pn-reset" id="pnClear">Limpiar filtros</button>' +
      '<span class="pn-count" id="pnCount" role="status"></span></div>';
  }
  function renderTable() {
    var rows = filtered(), d = S.data, box = document.getElementById('pnTable');
    document.getElementById('pnCount').textContent = 'Mostrando ' + rows.length + ' de ' + d.participants.length;
    var sh = function (k, l, cls) { var on = S.sort.key === k; return '<th' + (cls ? ' class="' + cls + '"' : '') + ' aria-sort="' + (on ? (S.sort.dir > 0 ? 'ascending' : 'descending') : 'none') + '"><button data-sort="' + k + '">' + l + (on ? (S.sort.dir > 0 ? ' ↑' : ' ↓') : '') + '</button></th>'; };
    if (!rows.length) { box.innerHTML = d.participants.length ? emptyBox('search', 'Ningún participante coincide con los filtros', 'Ajusta la búsqueda o limpia los filtros.') : ''; return; }
    box.innerHTML = '<div class="pn-tablewrap"><table class="pn-t"><thead><tr>' +
      sh('nombre', 'Participante') + '<th>Cédula</th>' + sh('area', 'Área') + sh('cargo', 'Cargo') + sh('avance', 'Avance') + sh('nota', 'Calificación global', 'num') + '<th>Módulos</th>' + sh('estado', 'Estado') + sh('actividad', 'Última actividad') +
      '</tr></thead><tbody>' + rows.map(function (p) {
        return '<tr tabindex="0" data-id="' + p.id + '">' +
          '<td class="pn-name"><b>' + esc(p.nombre) + (p.es_prueba ? '<span class="pn-test">PRUEBA</span>' : '') + '</b><small>' + esc(p.email) + '</small></td>' +
          '<td class="pn-mono">' + cedText(p) + '</td>' +
          '<td>' + esc(p.area || '—') + '</td><td>' + esc(p.cargo || '—') + '</td>' +
          '<td><div class="pn-prog"><i><span style="width:' + (p.progress_pct || 0) + '%"></span></i><b>' + (p.progress_pct || 0) + ' %</b></div></td>' +
          '<td class="num">' + (p.grade == null ? '<span class="pn-muted">—</span>' : '<span class="pn-grade' + gradeCls(p.grade) + '">' + p.grade + ' %</span>') + '<small class="pn-gsub">' + p.gradeN + ' de ' + p.gradeOf + ' desafíos' + (p.gradeRef ? ' · con refuerzo' : '') + '</small></td>' +
          '<td><div class="pn-mods">' + d.modules.map(function (m, i) {
            var st = p.mod[m.id]; return '<i class="' + (st === 'done' ? 'is-done' : st === 'part' ? 'is-part' : '') + '" title="Módulo ' + (i + 1) + ': ' + (st === 'done' ? 'completo' : st === 'part' ? 'en curso' : 'pendiente') + '"></i>'; }).join('') + '</div></td>' +
          '<td>' + chip(p.compliance) + '</td>' +
          '<td class="pn-muted">' + esc(fmtDate(p.last_activity_at)) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    box.querySelectorAll('[data-sort]').forEach(function (b) { b.onclick = function () {
      var k = b.getAttribute('data-sort'); S.sort = { key: k, dir: S.sort.key === k ? -S.sort.dir : (k === 'nota' || k === 'avance' ? -1 : 1) }; renderTable(); }; });
    box.querySelectorAll('tbody tr').forEach(function (tr) {
      var open = function () { drawer(tr.getAttribute('data-id')); };
      tr.onclick = open; tr.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
    });
  }

  function drawer(id) {
    var d = S.data, p = d.participants.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var last = document.activeElement;
    var mods = d.modules.map(function (m, i) {
      var n = (p.modules && p.modules[m.id]) || 0, st = p.mod[m.id];
      return '<li><span>Módulo ' + (i + 1) + ' · ' + esc(m.title) + '</span><b>' + (st === 'done' ? 'Completo' : st === 'part' ? 'En curso' : 'Pendiente') + '</b><small>' + n + ' de ' + m.lessons + ' actividades</small></li>';
    }).join('');
    var qs = d.quizzes.filter(function (q) { return !q.reinforcement || p.reinforcement; }).map(function (q) {
      var r = p.q[q.id];
      var res = !r || (!r.attempts && !r.open) ? '<span class="pn-muted">Sin presentar</span>' :
        (r.passed ? 'Aprobada · ' + r.best + ' %' : (r.attempts >= q.max_attempts ? 'No aprobada · ' + (r.best || 0) + ' %' : (r.attempts ? 'Mejor: ' + (r.best || 0) + ' %' : 'En curso')));
      return '<div class="pn-qrow"><div>' + esc(q.title) + '<small>Intentos: ' + ((r && r.attempts) || 0) + ' de ' + q.max_attempts + (r && r.open ? ' · intento abierto' : '') + (r && r.last_at ? ' · ' + esc(fmtDate(r.last_at)) : '') + '</small></div><b>' + res + '</b></div>';
    }).join('');
    var rf = p.reinforcement ? '<h4>Ruta de refuerzo</h4><dl class="pn-dl"><dt>Estado</dt><dd>' + esc(p.reinforcement.status === 'aprobado' ? 'Aprobado' : p.reinforcement.status === 'no_aprobado' ? 'No aprobado' : 'En curso') + '</dd>' +
      '<dt>Activado</dt><dd>' + esc(fmtDate(p.reinforcement.created_at)) + '</dd>' +
      '<dt>Por</dt><dd>' + esc((p.reinforcement.failed_quizzes || []).map(function (qid) { var q = d.quizzes.filter(function (x) { return x.id === qid; })[0]; return q ? q.title : qid; }).join(', ') || '—') + '</dd>' +
      (p.reinforcement.result_score != null ? '<dt>Puntaje</dt><dd>' + p.reinforcement.result_score + ' %</dd>' : '') +
      (p.reinforcement.resolved_at ? '<dt>Resuelto</dt><dd>' + esc(fmtDate(p.reinforcement.resolved_at)) + '</dd>' : '') + '</dl>' : '';
    var el = document.createElement('div');
    el.className = 'pn-drawer';
    el.innerHTML = '<aside class="pn-drawer__in" role="dialog" aria-modal="true" aria-labelledby="pnDrTitle">' +
      '<div class="pn-drawer__head"><div><h3 id="pnDrTitle">' + esc(p.nombre) + (p.es_prueba ? '<span class="pn-test">PRUEBA</span>' : '') + '</h3><p>' + esc([p.cargo, p.area].filter(Boolean).join(' · ') || '—') + '</p><p style="margin-top:.5rem">' + chip(p.compliance) + '</p></div>' +
      '<button class="pn-close" aria-label="Cerrar detalle">' + I('x') + '</button></div>' +
      '<dl class="pn-dl"><dt>Correo</dt><dd>' + esc(p.email) + '</dd><dt>Cédula</dt><dd class="pn-mono">' + cedText(p) + '</dd>' +
      '<dt>Avance</dt><dd>' + (p.progress_pct || 0) + ' % · ' + (p.lessons_done || 0) + ' de ' + d.course.total_lessons + ' actividades</dd>' +
      '<dt>Calificación global</dt><dd>' + (p.grade == null ? 'Sin desafíos presentados' : p.grade + ' % · promedio de ' + p.gradeN + ' de ' + p.gradeOf + ' desafíos' + (p.gradeRef ? ' (el refuerzo aprobado reemplaza ' + p.gradeRef + (p.gradeRef > 1 ? ' desafíos no aprobados)' : ' desafío no aprobado)') : '')) + '</dd>' +
      '<dt>Primer ingreso</dt><dd>' + esc(fmtDate(p.first_login_at)) + '</dd><dt>Último ingreso</dt><dd>' + esc(fmtDate(p.last_login_at)) + '</dd>' +
      '<dt>Inició la ruta</dt><dd>' + esc(fmtDate(p.started_at)) + '</dd><dt>Última actividad</dt><dd>' + esc(fmtDate(p.last_activity_at)) + '</dd>' +
      '<dt>Terminó la ruta</dt><dd>' + esc(fmtDate(p.completed_at)) + '</dd>' +
      (p.course_version ? '<dt>Versión del curso</dt><dd>' + p.course_version + '</dd>' : '') + '</dl>' +
      '<h4>Módulos</h4><ul class="pn-modlist">' + mods + '</ul>' +
      '<h4>Evaluaciones</h4>' + qs + rf + '</aside>';
    document.body.appendChild(el);
    var close = function () { el.remove(); document.removeEventListener('keydown', onKey); if (last && last.focus) last.focus(); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    el.onclick = function (e) { if (e.target === el) close(); };
    el.querySelector('.pn-close').onclick = close;
    document.addEventListener('keydown', onKey);
    el.querySelector('.pn-close').focus();
  }

  function bindMain() {
    var on = function (id, ev, fn) { var n = document.getElementById(id); if (n) n[ev] = fn; };
    on('pnRefresh', 'onclick', function () { load(); });
    on('pnTest', 'onchange', function (e) { S.includeTest = e.target.checked; load(); });
    on('pnCourse', 'onchange', function (e) { S.slug = e.target.value; S.f = { q: '', estado: '', area: '', pend: '' }; location.hash = 'curso=' + S.slug; load(); });
    on('pnCsv', 'onclick', exportCsv);
    on('pnXlsx', 'onclick', exportXlsx);
    on('pnCsvAns', 'onclick', exportCsvAnswers);
    var t; on('pnQ', 'oninput', function (e) { clearTimeout(t); t = setTimeout(function () { S.f.q = e.target.value; renderTable(); }, 150); });
    on('pnEstado', 'onchange', function (e) { setEstado(e.target.value); });
    on('pnArea', 'onchange', function (e) { S.f.area = e.target.value; renderTable(); });
    on('pnPend', 'onchange', function (e) { S.f.pend = e.target.value; renderTable(); });
    on('pnClear', 'onclick', function () { S.f = { q: '', estado: '', area: '', pend: '' }; ['pnQ', 'pnEstado', 'pnArea', 'pnPend'].forEach(function (i) { document.getElementById(i).value = ''; }); setEstado(''); });
    document.querySelectorAll('[data-estado]').forEach(function (b) {
      b.addEventListener('click', function () { var k = b.getAttribute('data-estado'); setEstado(S.f.estado === k ? '' : k); var s = document.getElementById('pnPart') || document.getElementById('hPart'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    });
    // tooltips (hover y foco)
    document.querySelectorAll('[data-tip]').forEach(function (n) {
      n.addEventListener('mousemove', function (e) { tip.innerHTML = n.getAttribute('data-tip'); tip.hidden = false;
        var x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8), y = e.clientY + 16; tip.style.left = x + 'px'; tip.style.top = y + 'px'; });
      n.addEventListener('mouseleave', function () { tip.hidden = true; });
    });
  }
  function setEstado(k) {
    S.f.estado = k;
    var sel = document.getElementById('pnEstado'); if (sel) sel.value = k;
    document.querySelectorAll('.pn-legend [data-estado]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-estado') === k)); });
    renderTable();
  }

  /* ---------------- exportación (datos reales, filtro aplicado) ---------------- */
  function participantSheet(rows) {
    var d = S.data, isGeca = d.viewer.role === 'geca';
    var head = ['Nombre', 'Correo', 'Cédula', 'Cargo', 'Área', 'Estado de cumplimiento', 'Avance %', 'Calificación global %', 'Desafíos presentados', 'Actividades completadas']
      .concat(d.modules.map(function (m, i) { return 'Módulo ' + (i + 1); }))
      .concat([].concat.apply([], d.quizzes.map(function (q) { var t = q.reinforcement ? 'Refuerzo' : 'Eval. M' + (d.modules.filter(function (m) { return m.id === q.module_id; })[0] || {}).n; return [t + ' · mejor %', t + ' · intentos', t + ' · aprobada']; })))
      .concat(['Estado del refuerzo', 'Primer ingreso', 'Última actividad', 'Terminó la ruta'])
      .concat(isGeca && d.viewer.include_test ? ['Usuario de prueba'] : []);
    var body = rows.map(function (p) {
      return [p.nombre, p.email, cedExport(p), p.cargo || '', p.area || '', statusLabel(p.compliance), p.progress_pct || 0, p.grade == null ? '' : p.grade, p.gradeN + ' de ' + p.gradeOf, p.lessons_done || 0]
        .concat(d.modules.map(function (m) { return { done: 'Completo', part: 'En curso', none: 'Pendiente' }[p.mod[m.id]]; }))
        .concat([].concat.apply([], d.quizzes.map(function (q) { var r = p.q[q.id]; return r && r.attempts ? [r.best || 0, r.attempts, r.passed ? 'Sí' : 'No'] : ['', 0, '']; })))
        .concat([p.reinforcement ? ({ aprobado: 'Aprobado', no_aprobado: 'No aprobado' }[p.reinforcement.status] || 'En curso') : '', fmtDate(p.first_login_at), fmtDate(p.last_activity_at), fmtDate(p.completed_at)])
        .concat(isGeca && d.viewer.include_test ? [p.es_prueba ? 'Sí' : 'No'] : []);
    });
    return { head: head, body: body };
  }
  function fileBase() {
    var d = S.data, day = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
    return (window.gecaSlug ? gecaSlug((d.course.empresa || '') + ' ' + (d.course.short_title || 'curso')) : 'seguimiento') + '_seguimiento_' + day;
  }
  function filterText() {
    var f = S.f, parts = [];
    if (f.q) parts.push('búsqueda "' + f.q + '"');
    if (f.estado) parts.push('estado ' + SBY[f.estado].label);
    if (f.area) parts.push('área ' + f.area);
    if (f.pend) parts.push('pendiente ' + S.data.modTitle[f.pend]);
    return parts.length ? parts.join(' · ') : 'Sin filtros (todos los participantes)';
  }
  // Detalle de respuestas: se consulta al exportar (cada pregunta de cada intento terminado).
  function loadAnswers() {
    return S.sb.rpc('lj_dashboard_answers', { p_slug: S.slug, p_include_test: S.includeTest }).then(function (r) {
      if (r.error) throw r.error;
      var keep = {}; filtered().forEach(function (p) { keep[String(p.email).toLowerCase()] = true; });
      return ((r.data && r.data.rows) || []).filter(function (x) { return keep[String(x.email).toLowerCase()]; });
    });
  }
  function busy(id, on) { var b = document.getElementById(id); if (b) { b.disabled = on; b.classList.toggle('is-busy', on); } }
  function answerSheet(ans) {
    var head = ['Nombre', 'Correo', 'Cédula', 'Cargo', 'Área', 'Evaluación', 'Intento', 'Fecha del intento', 'Puntaje del intento %', 'Intento aprobado',
      'N.º pregunta', 'Tema', 'Pregunta', 'Respuesta elegida', 'Respuesta correcta', 'Resultado', 'Puntos'];
    var body = ans.map(function (x) {
      return [x.nombre, x.email, cedExport(x), x.cargo || '', x.area || '', (x.reinforcement ? 'Refuerzo · ' : '') + (x.quiz_title || x.quiz_id), x.attempt, fmtDate(x.finished_at),
        x.score, x.passed ? 'Sí' : 'No', x.n, x.tag || '', x.question || '', x.answer || '', x.correct_answer || '', x.is_correct ? 'Correcta' : 'Incorrecta', x.is_correct ? 1 : 0];
    });
    return { head: head, body: body };
  }
  function questionSheet(ans) {
    var m = {}, order = [];
    ans.forEach(function (x) {
      var k = x.quiz_id + '|' + x.n;
      if (!m[k]) { m[k] = { quiz: (x.reinforcement ? 'Refuerzo · ' : '') + (x.quiz_title || x.quiz_id), n: x.n, tag: x.tag || '', q: x.question || '', ok: 0, tot: 0, first: 0, firstOk: 0 }; order.push(k); }
      m[k].tot++; if (x.is_correct) m[k].ok++;
      if (x.attempt === 1) { m[k].first++; if (x.is_correct) m[k].firstOk++; }
    });
    return [['Evaluación', 'N.º pregunta', 'Tema', 'Pregunta', 'Respuestas (todos los intentos)', 'Correctas', '% de aciertos', '% de aciertos en el 1.er intento']]
      .concat(order.map(function (k) { var r = m[k]; return [r.quiz, r.n, r.tag, r.q, r.tot, r.ok, pct(r.ok, r.tot) + ' %', r.first ? pct(r.firstOk, r.first) + ' %' : '—']; }));
  }
  function exportCsvAnswers() {
    if (!window.gecaExportCSV) { alert('No se pudo cargar la utilidad de exportación.'); return; }
    busy('pnCsvAns', true);
    loadAnswers().then(function (ans) {
      busy('pnCsvAns', false);
      if (!ans.length) { alert('Aún no hay evaluaciones presentadas por los participantes del filtro actual.'); return; }
      var t = answerSheet(ans); gecaExportCSV(fileBase() + '_respuestas.csv', t.head, t.body);
    }).catch(function (e) { busy('pnCsvAns', false); alert('No se pudo descargar el detalle de respuestas. ' + ((e && e.message) || '')); });
  }
  function exportCsv() {
    var t = participantSheet(filtered());
    if (!window.gecaExportCSV) { alert('No se pudo cargar la utilidad de exportación.'); return; }
    gecaExportCSV(fileBase() + '.csv', t.head, t.body);
  }
  function exportXlsx() {
    if (!window.XLSX) { alert('No se pudo cargar la librería de Excel. Revisa tu conexión y vuelve a intentarlo.'); return; }
    busy('pnXlsx', true);
    loadAnswers().then(function (ans) { busy('pnXlsx', false); buildXlsx(ans); })
      .catch(function () { busy('pnXlsx', false); if (confirm('No se pudo cargar el detalle de respuestas. ¿Descargar el Excel sin esa hoja?')) buildXlsx(null); });
  }
  function buildXlsx(ans) {
    var d = S.data, rows = filtered(), sm = summary(rows), t = participantSheet(rows), wb = XLSX.utils.book_new();
    var add = function (name, aoa, widths) { var ws = XLSX.utils.aoa_to_sheet(aoa); if (widths) ws['!cols'] = widths.map(function (w) { return { wch: w }; }); XLSX.utils.book_append_sheet(wb, ws, window.gecaSheetName ? gecaSheetName(name) : name); };
    add('Resumen', [
      ['GECA Learning Journeys · Panel de seguimiento'], [],
      ['Organización', d.course.empresa || ''], ['Curso', d.course.title], ['Versión publicada', d.course.published_version],
      ['Generado', fmtDate(new Date().toISOString())], ['Datos actualizados', fmtDate(d.generated_at)], ['Filtro aplicado', filterText()],
      ['Usuarios de prueba', d.viewer.include_test ? 'Incluidos' : 'Excluidos'], [],
      ['Indicador', 'Valor'], ['Participantes', sm.n], ['Participación (ingresaron)', pct(sm.logged, sm.n) + ' %'], ['Han ingresado', sm.logged], ['Iniciaron la ruta', sm.started], ['Terminaron la ruta', sm.finished],
      ['Cumplimiento (aprobados + aprobados por refuerzo)', pct(sm.approved, sm.n) + ' %'], ['Avance promedio', sm.avg + ' %'], ['Calificación promedio (desafíos presentados)', sm.gradeAvg == null ? '—' : sm.gradeAvg + ' %'], ['Participantes con calificación ≥ 80 %', sm.gradeOk + ' de ' + sm.graded], [],
      ['Estado de cumplimiento', 'Participantes', '%']
    ].concat(STATUS.map(function (s) { return [s.label, sm.counts[s.key], pct(sm.counts[s.key], sm.n) + ' %']; })), [46, 40, 10]);
    add('Participantes', [t.head].concat(t.body), t.head.map(function (h, i) { return i < 2 ? 30 : Math.max(12, Math.min(28, h.length + 2)); }));
    var ev = [['Nombre', 'Correo', 'Cédula', 'Evaluación', 'Intentos', 'Mejor puntaje %', 'Aprobada', 'Último intento']];
    rows.forEach(function (p) { d.quizzes.forEach(function (q) { var r = p.q[q.id]; if (r && r.attempts) ev.push([p.nombre, p.email, cedExport(p), q.title, r.attempts, r.best || 0, r.passed ? 'Sí' : 'No', fmtDate(r.last_at)]); }); });
    add('Evaluaciones', ev, [30, 30, 14, 44, 10, 14, 10, 22]);
    var mod = [['Módulo', 'Actividades', 'Completaron', 'En curso', 'Pendientes', '% completaron']];
    d.modules.forEach(function (m, i) {
      var c = { done: 0, part: 0, none: 0 }; rows.forEach(function (p) { c[p.mod[m.id]]++; });
      mod.push(['Módulo ' + (i + 1) + ' · ' + m.title, m.lessons, c.done, c.part, c.none, pct(c.done, rows.length) + ' %']);
    });
    add('Avance por módulo', mod, [56, 12, 12, 10, 12, 14]);
    if (ans) {
      var at = answerSheet(ans);
      add('Detalle de respuestas', [at.head].concat(at.body), [28, 28, 14, 22, 16, 40, 8, 20, 12, 10, 10, 22, 60, 50, 50, 12, 8]);
      add('Resultados por pregunta', questionSheet(ans), [40, 10, 22, 70, 14, 10, 12, 14]);
    }
    XLSX.writeFile(wb, fileBase() + '.xlsx');
  }

  boot();
})();
