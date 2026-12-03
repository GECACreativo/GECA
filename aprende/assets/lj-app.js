/* GECA Learning Journeys — aplicación del participante */
(function () {
  'use strict';
  var I = window.LJIcon, B = LJ.blocks, esc = B.esc;
  var app = document.getElementById('app');
  var J = null, session = null, COURSE_ID = new URLSearchParams(location.search).get('curso') || 'conecty-sst-2026';

  /* ---------- utilidades ---------- */
  LJ.motionOk = function () { return !window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  LJ.sparkle = function (node) {
    if (!node || !LJ.motionOk()) return;
    node.classList.remove('lj-pop'); void node.offsetWidth; node.classList.add('lj-pop');
  };
  LJ.confetti = function () {
    if (!LJ.motionOk()) return;
    var box = document.createElement('div'); box.className = 'lj-confetti'; box.setAttribute('aria-hidden', 'true');
    var colors = (J && J.course.theme && J.course.theme.confetti) || ['#FF888F', '#FFEF8F', '#211C1D', '#8FD3C0', '#F6C945'];
    for (var k = 0; k < 46; k++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() * 100) + '%';
      s.style.background = colors[k % colors.length];
      s.style.animationDelay = (Math.random() * 0.25) + 's';
      s.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      s.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 1900);
  };
  LJ.printPoster = function (posterNode, title, orientation) {
    var w = window.open('', '_blank');
    if (!w) { alert('Permite las ventanas emergentes para descargar la pieza gráfica.'); return; }
    var css = new URL('assets/lj.css', location.href).href;
    w.document.write('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>' + esc(title) + ' — GECA Learning Journeys</title>' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800&family=Open+Sans:wght@400;600&display=swap">' +
      (J && J.course.theme && J.course.theme.fonts && J.course.theme.fonts.href ? '<link rel="stylesheet" href="' + J.course.theme.fonts.href + '">' : '') +
      '<link rel="stylesheet" href="' + css + '"><style>:root{' + document.documentElement.getAttribute('style') + '}body{background:#fff;padding:24px}.lj-poster{max-width:900px;margin:auto}@page{size:A4 ' + (orientation || 'landscape') + ';margin:10mm}</style></head><body class="lj-print">' +
      posterNode.outerHTML + '<script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>');
    w.document.close();
  };
  function h(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function firstName() { return (session && session.name || '').split(' ')[0] || 'viajero'; }

  /* ---------- sesión ----------
   * Participantes: cédula + correo (Supabase).
   * Vista previa de GECA (?vista=previa): curso desde archivo y avance solo en este navegador. */
  var PREVIEW = new URLSearchParams(location.search).get('vista') === 'previa';
  var PANEL = false; // acceso al panel de seguimiento (administradores de la organización y GECA)
  // Borrador abierto en el constructor (mismo navegador): ?vista=previa&borrador=<curso>. Navegación libre entre lecciones.
  var DRAFT = PREVIEW ? new URLSearchParams(location.search).get('borrador') : null;
  function loadDraft() {
    try { var c = JSON.parse(localStorage.getItem('lj:draft:' + DRAFT)); if (c && c.stages) { c.sequential = false; return c; } } catch (e) {}
    return null;
  }
  function loadPreviewSession() { try { return JSON.parse(localStorage.getItem('lj:preview-session')); } catch (e) { return null; } }
  function savePreviewSession(s) { try { localStorage.setItem('lj:preview-session', JSON.stringify(s)); } catch (e) {} }

  /* ---------- tema del curso: identidad gráfica del cliente bajo el banner de GECA ---------- */
  var THEME_VARS = { primary: '--t-primary', onPrimary: '--t-on-primary', accent: '--t-accent', accentStrong: '--t-accent-strong',
    accentSoft: '--t-accent-soft', accentText: '--t-accent-text', highlight: '--t-highlight', soft: '--t-soft', bg: '--t-bg',
    text: '--t-text', muted: '--t-muted', success: '--t-success' };
  function applyTheme(course) {
    var root = document.documentElement, t = course.theme || {};
    root.removeAttribute('style');
    Object.keys(THEME_VARS).forEach(function (k) { if (t.colors && t.colors[k]) root.style.setProperty(THEME_VARS[k], t.colors[k]); });
    if (t.fonts) {
      if (t.fonts.heading) root.style.setProperty('--f-h', t.fonts.heading);
      if (t.fonts.body) root.style.setProperty('--f-b', t.fonts.body);
      if (t.fonts.href && !document.querySelector('link[data-lj-font]')) {
        var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = t.fonts.href; l.setAttribute('data-lj-font', '1'); document.head.appendChild(l);
      }
    }
    if (t.buttons === 'caps') { root.style.setProperty('--t-btn-case', 'uppercase'); root.style.setProperty('--t-btn-track', '.07em'); }
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta && t.colors && t.colors.primary) meta.setAttribute('content', '#FFFFFF');
  }
  function clearTheme() { document.documentElement.removeAttribute('style'); }

  function startJourney() {
    if (PREVIEW) {
      var slug = (session.name || 'invitado').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-');
      var src = DRAFT ? Promise.resolve(loadDraft()).then(function (c) { if (!c) throw new Error('No se encontró el borrador. Ábrelo de nuevo desde el constructor.'); return c; })
        : fetch('cursos/' + COURSE_ID + '.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('No se encontró el curso'); return r.json(); });
      return src
        .then(function (course) {
          applyTheme(course);
          J = new LJ.Journey(course, new LJ.LocalStore('preview:' + (DRAFT ? 'draft:' : '') + course.id + ':' + slug));
          return J.init();
        });
    }
    return LJ.Auth.myCourses().then(function (list) {
      if (!list || !list.length) throw new Error('No tienes cursos asignados en este momento.');
      var pick = list.filter(function (c) { return c.slug === COURSE_ID; })[0] || list[0];
      return LJ.Auth.getJourney(pick.slug);
    }).then(function (data) {
      session.name = data.participant.nombre;
      applyTheme(data.course);
      var store = new LJ.RemoteStore(data.course.id);
      store.onStatus = saveStatus;
      J = new LJ.Journey(data.course, store, LJ.fromServer(data.course, data.state));
      return LJ.Auth.panelAccess().then(function (ok) { PANEL = ok; return J; });
    });
  }
  /* Indicador de guardado (solo con servidor) */
  function saveStatus(st) {
    var n = document.getElementById('ljSave'); if (!n) return;
    n.className = 'lj-save is-' + st;
    n.innerHTML = st === 'saving' ? I('refresh') + '<span>Guardando…</span>' : st === 'error' ? I('info') + '<span>Sin conexión: reintentando</span>' : I('check') + '<span>Avance guardado</span>';
  }

  /* ---------- shell ---------- */
  function header(active) {
    var p = J.progress(), t = J.course.theme || {}, brand = t.brand || {};
    var nav = function (href, icon, label, key) { return '<a href="' + href + '"' + (active === key ? ' aria-current="page"' : '') + '>' + I(icon) + '<span>' + label + '</span></a>'; };
    return '' +
      /* 1. Banner de plataforma: GECA Creativo, siempre visible */
      '<header class="lj-geca"><div class="lj-geca__in">' +
      '<a class="lj-geca__brand" href="#/inicio" aria-label="GECA Learning Journeys, ir a mi recorrido"><img src="../Logo%20GECA.png" alt="GECA Creativo"><span class="lj-geca__name"><b>GECA</b><span>Learning Journeys</span></span></a>' +
      '<nav class="lj-geca__nav" aria-label="Navegación principal">' + nav('#/inicio', 'map', 'Mi recorrido', 'inicio') + nav('#/logros', 'award', 'Logros y recursos', 'logros') + (J.state.reinforcement ? nav('#/refuerzo', 'book', 'Refuerzo', 'refuerzo') : '') +
        (PANEL ? '<a href="panel/" title="Seguimiento de tu organización (ingresa con tu cuenta del Portal GECA)">' + I('clipboard') + '<span>Panel de seguimiento</span></a>' : '') +
      '<button class="lj-geca__user" id="ljUser" aria-label="Cerrar sesión de ' + esc(session.name) + '"><span class="lj-avatar">' + esc((session.name || '?').charAt(0).toUpperCase()) + '</span>' + I('logout') + '</button></nav>' +
      '</div></header>' +
      (PREVIEW ? '<div class="lj-testbar" role="note">' + I('info') + '<span><strong>' + (DRAFT ? 'Borrador del constructor' : 'Vista previa de GECA') + ':</strong> ' + (DRAFT ? 'navegación libre entre lecciones; recarga la página para ver los últimos cambios guardados.' : 'el avance se guarda solo en este navegador y no aparece en los reportes.') + '</span><button id="ljReset">Reiniciar avance</button></div>' : '') +
      /* 2. Barra del curso: identidad gráfica del cliente */
      '<section class="lj-coursebar" aria-label="Curso">' + (t.motif === 'line' ? lineBand() : '') + '<div class="lj-coursebar__in">' +
      (brand.logoOnDark ? '<img class="lj-coursebar__logo" src="' + esc(brand.logoOnDark) + '" alt="' + esc(brand.name || J.course.organization.name) + '">' : '<span class="lj-coursebar__orgname">' + esc(J.course.organization.name) + '</span>') +
      '<div class="lj-coursebar__title"><small>' + esc(J.course.modality || 'Ruta de aprendizaje') + '</small><b>' + esc(J.course.shortTitle) + '</b></div>' +
      (PREVIEW ? '' : '<span class="lj-save is-saved" id="ljSave" role="status">' + I('check') + '<span>Avance guardado</span></span>') +
      '<div class="lj-coursebar__progress" title="Avance real sobre las actividades publicadas"><div class="lj-minibar"><span style="width:' + p.pct + '%"></span></div><span>' + p.pct + '%</span></div>' +
      '</div></section>';
  }
  function lineBand() {
    return '<svg class="lj-coursebar__line" viewBox="0 0 1400 70" preserveAspectRatio="none" aria-hidden="true"><path class="lj-draw" style="--len:1500" d="M520 -10 L600 52 Q612 62 626 52 L760 -10 M1080 80 L1180 12 Q1192 4 1204 14 L1300 80"/><circle cx="520" cy="-2" r="5"/></svg>';
  }
  function goalName() {
    var last = J.idx.stages[J.idx.stages.length - 1], b = last && J.badge(last.ref.badge);
    return b ? b.name : 'Ruta completa';
  }
  function gecaFoot() {
    return '<footer class="lj-geca-foot">GECA Learning Journeys · una plataforma de <a href="../">GECA Creativo</a></footer>';
  }
  function bindShell() {
    var u = document.getElementById('ljUser');
    if (u) u.onclick = function () {
      if (!confirm('¿Cerrar sesión? Tu avance queda guardado.')) return;
      if (PREVIEW) { localStorage.removeItem('lj:preview-session'); session = null; J = null; go('#/'); return; }
      J.store.flush().then(function () { return LJ.Auth.logout(); }).then(function () { session = null; J = null; go('#/'); });
    };
    var r = document.getElementById('ljReset');
    if (r) r.onclick = function () { if (confirm('Esto borra el avance de la vista previa en este navegador. ¿Continuar?')) { J.store.reset().then(function () { return startJourney(); }).then(function () { go('#/bienvenida'); }); } };
  }

  /* ---------- pantalla de ingreso ---------- */
  function viewLogin() {
    document.title = 'GECA Learning Journeys';
    clearTheme();
    app.innerHTML =
      '<main class="lj-login">' +
      '<div class="lj-login__art" aria-hidden="true">' + pathArt() + '<p class="lj-login__quote"><span>GECA Creativo</span>Un espacio donde las organizaciones transforman sus conocimientos en experiencias de aprendizaje.</p></div>' +
      '<section class="lj-login__card">' +
      '<a href="../" class="lj-back">' + I('arrowLeft') + ' gecacreativo.com</a>' +
      '<img class="lj-login__logo" src="../Logo%20GECA.png" alt="GECA Creativo">' +
      '<p class="lj-eyebrow">GECA Learning Journeys</p><h1 class="lj-h1">Aprender también puede ser un viaje.</h1>' +
      '<p class="lj-lead">Ingresa para comenzar o continuar tu recorrido de aprendizaje.</p>' +
      (PREVIEW ? previewForm() : loginForm()) + '</section></main>';
    var f = document.getElementById('ljLogin'), err = document.getElementById('ljErr');
    f.onsubmit = function (e) {
      e.preventDefault();
      err.textContent = '';
      var btn = f.querySelector('button[type=submit]');
      var done = function () { go(J.state.startedAt ? '#/inicio' : '#/bienvenida'); };
      var fail = function (x) { btn.disabled = false; btn.innerHTML = I('arrowRight') + '<span>Entrar a mi recorrido</span>'; err.textContent = x.message; };
      if (PREVIEW) {
        var name = document.getElementById('ljName').value.trim();
        if (name.length < 2) { err.textContent = 'Escribe un nombre de al menos 2 letras.'; return; }
        session = { name: name, mode: 'local' }; savePreviewSession(session);
        startJourney().then(done, fail); return;
      }
      var ced = document.getElementById('ljCed').value.replace(/[^0-9]/g, ''), mail = document.getElementById('ljMail').value.trim();
      if (ced.length < 5) { err.textContent = 'Escribe tu número de cédula (solo números).'; document.getElementById('ljCed').focus(); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { err.textContent = 'Escribe un correo electrónico válido.'; document.getElementById('ljMail').focus(); return; }
      btn.disabled = true; btn.innerHTML = I('refresh') + '<span>Validando…</span>';
      LJ.Auth.login(ced, mail).then(function () { session = { name: '', mode: 'remote' }; return startJourney(); })
        .then(done).catch(function (x) { LJ.Auth.logout().catch(function () {}); session = null; J = null; fail(x); });
    };
  }
  function loginForm() {
    return '<form id="ljLogin" class="lj-form" novalidate>' +
      '<label for="ljCed">Número de cédula</label><input id="ljCed" inputmode="numeric" autocomplete="off" placeholder="Solo números" required maxlength="15">' +
      '<label for="ljMail">Correo electrónico</label><input id="ljMail" type="email" autocomplete="email" placeholder="tucorreo@empresa.com" required maxlength="160">' +
      '<button class="lj-btn lj-btn--primary lj-btn--block" type="submit">' + I('arrowRight') + '<span>Entrar a mi recorrido</span></button>' +
      '<p class="lj-err" id="ljErr" role="alert"></p>' +
      '<p class="lj-login__help">' + I('info') + '<span>Usa la cédula y el correo registrados por tu organización. Si no puedes ingresar, comunícate con el área de Talento Humano o SST de tu empresa.</span></p></form>';
  }
  function previewForm() {
    return '<form id="ljLogin" class="lj-form" novalidate>' +
      '<div class="lj-alert">' + I('info') + '<span><strong>Vista previa de GECA.</strong> Recorre el curso sin cuenta. El avance se guarda solo en este navegador y no aparece en los reportes.</span></div>' +
      '<label for="ljName">Nombre para la vista previa</label><input id="ljName" autocomplete="name" placeholder="Ej.: Equipo GECA" required maxlength="60">' +
      '<button class="lj-btn lj-btn--primary lj-btn--block" type="submit">' + I('arrowRight') + '<span>Entrar a mi recorrido</span></button>' +
      '<p class="lj-err" id="ljErr" role="alert"></p></form>';
  }

  function pathArt() {
    return '<svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF888F"/><stop offset="1" stop-color="#FFEF8F"/></linearGradient></defs>' +
      '<path class="lj-art-path" d="M40 560 C 160 520, 60 420, 180 380 S 340 300, 240 220 S 120 120, 300 60" fill="none" stroke="url(#g1)" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 22"/>' +
      '<circle cx="40" cy="560" r="14" fill="#FF888F"/><circle cx="180" cy="380" r="12" fill="#FFEF8F"/><circle cx="240" cy="220" r="12" fill="#8FD3C0"/><circle cx="300" cy="60" r="18" fill="#FFEF8F" stroke="#211C1D" stroke-width="4"/></svg>';
  }

  /* ---------- bienvenida ---------- */
  function viewWelcome() {
    var c = J.course, p = J.progress();
    app.innerHTML = header('inicio') +
      '<main class="lj-welcome lj-wrap">' +
      '<section class="lj-welcome__hero lj-rise">' + ((J.course.theme || {}).motif === 'line' ? LJ.blocks.motif('hero', 'lj-hero-line') : '') + '<p class="lj-eyebrow">Hola, ' + esc(firstName()) + ' 👋</p><h1 class="lj-h1">' + esc(c.title) + '</h1><p class="lj-lead">' + esc(c.tagline) + '</p>' +
      '<div class="lj-meta">' + (c.estimatedMinutes ? '<span>' + I('clock') + 'Aprox. ' + Math.round(c.estimatedMinutes / 6) / 10 + ' h</span>' : '') + '<span>' + I('map') + c.stages.length + ' etapas · ' + J.idx.modules.length + ' módulos</span><span>' + I('user') + esc(c.modality) + '</span></div>' +
      '<div class="lj-objective"><span>' + I('target') + '</span><div><p class="lj-detail__label">Objetivo del aprendizaje</p><p>' + esc(c.objective) + '</p></div></div>' +
      '<button class="lj-btn lj-btn--primary lj-btn--lg" id="ljStart">' + I('play') + '<span>' + (p.done ? 'Continuar mi recorrido' : 'Comenzar mi recorrido') + '</span></button></section>' +
      '<section class="lj-welcome__route lj-rise" style="--d:.1s"><h2 class="lj-h3">Así será tu recorrido</h2><ol class="lj-preview">' +
      c.stages.map(function (s, i) {
        return '<li style="--c:' + s.color + ';--sink:' + s.ink + ';--i:' + i + '"><span class="lj-preview__dot">' + I(s.icon) + '</span><div><p class="lj-preview__n">Etapa ' + s.number + '</p><p class="lj-preview__t">' + esc(s.title) + '</p><p class="lj-muted">' + s.modules.map(function (m) { return 'Módulo ' + m.number + ' · ' + esc(m.experience); }).join('<br>') + '</p></div></li>';
      }).join('') + '<li class="lj-preview__goal"><span class="lj-preview__dot">' + I('flag') + '</span><div><p class="lj-preview__t">Meta: ' + esc(goalName()) + '</p></div></li></ol></section></main>' + gecaFoot();
    bindShell();
    document.getElementById('ljStart').onclick = function () { J.touch(); go('#/leccion/' + J.nextLesson().ref.id); };
  }

  /* ---------- mapa del viaje (dashboard) ---------- */
  function journeyMap() {
    var stages = J.idx.stages;
    var html = '<div class="lj-jmap" id="ljMap"><svg viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden="true">' +
      '<path id="ljRoad" d="M30 170 C 150 170, 170 60, 300 70 S 470 180, 560 150 S 720 40, 820 60 S 940 120, 975 90" fill="none" class="lj-road"/>' +
      '<path d="M30 170 C 150 170, 170 60, 300 70 S 470 180, 560 150 S 720 40, 820 60 S 940 120, 975 90" fill="none" class="lj-road-fill" id="ljRoadFill" pathLength="100"/><circle class="lj-road-start" cx="30" cy="170" r="9"/></svg>';
    stages.forEach(function (s, i) {
      var sp = J.stageProgress(s);
      var state = sp.comingSoon ? 'soon' : (sp.total && sp.done === sp.total ? 'done' : (sp.done ? 'current' : 'todo'));
      html += '<div class="lj-station is-' + state + '" data-t="' + (0.12 + i * 0.25) + '" style="--c:' + s.ref.color + ';--sink:' + s.ref.ink + '">' +
        '<span class="lj-station__dot">' + I(state === 'done' ? 'check' : s.ref.icon) + '</span><span class="lj-station__label"><b>Etapa ' + s.ref.number + '</b>' + esc(s.ref.title) + '</span></div>';
    });
    html += '<div class="lj-station lj-station--goal' + (J.state.completedAt ? ' is-done' : '') + '" data-t="1"><span class="lj-station__dot">' + I('flag') + '</span><span class="lj-station__label"><b>Meta</b>Ruta completa</span></div></div>';
    return html;
  }
  function layoutMap() {
    var map = document.getElementById('ljMap'), road = document.getElementById('ljRoad');
    if (!map || !road) return;
    var L = road.getTotalLength(), box = map.getBoundingClientRect();
    map.querySelectorAll('.lj-station').forEach(function (st) {
      var pt = road.getPointAtLength(L * parseFloat(st.getAttribute('data-t')));
      st.style.left = (pt.x / 1000 * 100) + '%'; st.style.top = (pt.y / 220 * box.height) + 'px';
    });
    // avance a lo largo del camino: cada etapa ocupa un tramo de 25 %
    var frac = 0;
    J.idx.stages.forEach(function (s, i) { var sp = J.stageProgress(s); frac += (sp.comingSoon && !sp.total ? 0 : sp.pct / 100) * (i === 0 ? 12 : 25); });
    var fill = document.getElementById('ljRoadFill');
    var target = Math.min(100, frac);
    fill.style.strokeDasharray = '100'; fill.style.strokeDashoffset = '100';
    requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.strokeDashoffset = String(100 - target); }); });
  }

  function viewDashboard() {
    var p = J.progress(), next = J.nextLesson(), c = J.course;
    var allDone = p.total > 0 && p.done === p.total;
    var stagesDone = J.idx.stages.filter(function (s) { var sp = J.stageProgress(s); return !sp.comingSoon && sp.total && sp.done === sp.total; }).length;
    var badges = (c.badges || []).map(function (b) { var got = J.badgeAt(b.id); return '<li class="lj-badge' + (got ? ' is-got' : '') + '" title="' + esc(b.description) + '"><span>' + I(got ? b.icon : 'lock') + '</span><p>' + esc(b.name) + '</p></li>'; }).join('');
    var quizzes = [];
    J.idx.lessons.forEach(function (l) { l.ref.blocks.forEach(function (b) { if (b.type === 'quiz') quizzes.push({ b: b, l: l }); }); });
    var qhtml = quizzes.map(function (q) {
      var r = J.quizRecord(q.b.id) || {}, tries = (r.attempts || []).length, st = quizStatus(q.b, r);
      return '<li class="is-' + st.cls + '"><span class="lj-qdot">' + I(st.icon) + '</span><span>Módulo ' + q.l.module.ref.number +
        (tries ? '<small>' + tries + ' intento' + (tries > 1 ? 's' : '') + ' · mejor ' + (r.best || 0) + ' %</small>' : '') + '</span><b>' + st.label + '</b></li>';
    }).join('');
    J.idx.modules.forEach(function (m) { if (m.ref.comingSoon) qhtml += '<li class="is-soon"><span class="lj-qdot">' + I('construction') + '</span><span>Módulo ' + m.ref.number + '</span><b>Próximamente</b></li>'; });

    app.innerHTML = header('inicio') +
      '<main class="lj-dash lj-wrap">' +
      '<section class="lj-dash__hello lj-rise"><div><p class="lj-eyebrow">' + esc(c.organization.name) + ' · ' + esc(c.shortTitle) + '</p><h1 class="lj-h1">Hola, ' + esc(firstName()) + '.</h1><p class="lj-lead">' + (p.done ? (p.pct === 100 ? '¡Completaste todo el contenido publicado!' : 'Vas muy bien. Tu próxima estación te espera.') : 'Tu viaje está a punto de comenzar.') + '</p>' + complianceChip() + '</div>' +
      '<button class="lj-btn lj-btn--primary lj-btn--lg" id="ljContinue">' + I(allDone ? 'refresh' : 'play') + '<span>' + (allDone ? 'Repasar mi recorrido' : 'Continuar mi recorrido') + '</span></button></section>' +
      reinforcementCard() +
      '<section class="lj-card-s lj-rise" style="--d:.05s"><div class="lj-row"><h2 class="lj-h3">Tu mapa de viaje</h2><span class="lj-muted">' + p.done + ' de ' + p.total + ' actividades publicadas completadas</span></div>' + journeyMap() + '</section>' +
      '<section class="lj-stats">' +
      stat('lj-stat--accent', '<div class="lj-ring lj-ring--sm" style="--p:' + p.pct + '"><span>' + p.pct + '%</span></div>', 'Avance de la ruta', p.done + ' / ' + p.total + ' actividades', 0) +
      stat('', '<span class="lj-stat__big">' + stagesDone + '<small>/' + c.stages.length + '</small></span>', 'Etapas completadas', 'Cada etapa otorga una insignia', 1) +
      stat('', '<span class="lj-stat__icon">' + I('book') + '</span>', 'Módulo actual', allDone ? 'Contenido publicado completado' : 'Módulo ' + next.module.ref.number + ' · ' + esc(next.module.ref.experience), 2) +
      stat('', '<span class="lj-stat__icon">' + I(allDone ? 'construction' : 'arrowRight') + '</span>', 'Próxima actividad', allDone ? (J.hasComingSoon() ? 'Nuevos módulos en preparación' : 'Recorrido finalizado') : esc(next.ref.title), 3) +
      '</section>' +
      '<section class="lj-two">' +
      '<div class="lj-card-s lj-rise" style="--d:.15s"><h2 class="lj-h3">Insignias</h2><ul class="lj-badges">' + badges + '</ul></div>' +
      '<div class="lj-card-s lj-rise" style="--d:.2s"><h2 class="lj-h3">Evaluaciones</h2><ul class="lj-qlist">' + qhtml + '</ul></div>' +
      '</section></main>' + gecaFoot();
    bindShell();
    document.getElementById('ljContinue').onclick = function () { go('#/leccion/' + (allDone ? J.idx.lessons[0].ref.id : next.ref.id)); };
    layoutMap();
    window.onresize = layoutMap;
    function stat(cls, visual, label, value, i) { return '<div class="lj-stat ' + cls + ' lj-rise" style="--d:' + (0.08 + i * 0.04) + 's">' + visual + '<div><p class="lj-stat__label">' + label + '</p><p class="lj-stat__value">' + value + '</p></div></div>'; }
  }

  var COMPLIANCE = {
    aprobado: ['ok', 'award', 'Aprobado'], aprobado_refuerzo: ['ok', 'award', 'Aprobado por refuerzo'],
    en_curso_refuerzo_aprobado: ['ok', 'check', 'Refuerzo aprobado · termina tu recorrido'],
    no_aprobado: ['ko', 'info', 'No aprobado'], en_refuerzo: ['warn', 'book', 'En refuerzo'],
    en_curso: ['todo', 'play', 'En curso'], sin_iniciar: ['todo', 'flag', 'Sin iniciar']
  };
  function complianceChip() {
    var c = COMPLIANCE[J.compliance()] || COMPLIANCE.en_curso;
    return '<span class="lj-status is-' + c[0] + '">' + I(c[1]) + '<span>' + c[2] + '</span></span>';
  }
  function reinforcementCard() {
    var r = J.state.reinforcement; if (!r) return '';
    var msg = r.status === 'aprobado' ? '¡Aprobaste la ruta de refuerzo! Tu estado es <b>Aprobado por refuerzo</b>.'
      : r.status === 'no_aprobado' ? 'No alcanzaste el criterio en la evaluación de refuerzo. Tu estado quedó como <b>No aprobado</b>.'
      : 'Tienes una ruta de refuerzo activa: repasa la guía con todos los contenidos y presenta la evaluación integral (85 %, 2 intentos).';
    var open = r.status !== 'aprobado' && r.status !== 'no_aprobado';
    return '<section class="lj-reinf-card lj-rise is-' + r.status + '"><span class="lj-reinf-card__icon">' + I(r.status === 'aprobado' ? 'award' : 'book') + '</span>' +
      '<div><p class="lj-eyebrow">Ruta de refuerzo</p><p class="lj-reinf-card__msg">' + msg + '</p></div>' +
      (open ? '<a class="lj-btn lj-btn--primary" href="#/refuerzo">' + I('arrowRight') + '<span>Ir a mi refuerzo</span></a>' : '<a class="lj-btn lj-btn--ghost" href="#/refuerzo">Ver detalle</a>') + '</section>';
  }

  /* Estado de una evaluación para el participante */
  function quizStatus(block, r) {
    var pass = block.settings && block.settings.passingScore, tries = (r.attempts || []).length;
    if (r.open) return { cls: 'open', icon: 'refresh', label: 'En curso' };
    if (!tries) return { cls: 'todo', icon: 'clipboard', label: 'Pendiente' };
    if (pass == null || r.passed) return { cls: 'ok', icon: 'check', label: 'Aprobada' };
    var left = J.quizAttemptsLeft(block);
    if (left > 0) return { cls: 'warn', icon: 'refresh', label: left === Infinity ? 'Puede reintentar' : (left === 1 ? 'Le queda 1 intento' : 'Le quedan ' + left + ' intentos') };
    return { cls: 'ko', icon: 'info', label: 'No aprobada · refuerzo' };
  }

  /* ---------- línea de tiempo (mapa del recorrido) ---------- */
  function timeline(currentId) {
    var html = '<nav class="lj-tl" aria-label="Mapa del recorrido">';
    J.idx.stages.forEach(function (s) {
      var sp = J.stageProgress(s);
      var sDone = !sp.comingSoon && sp.total && sp.done === sp.total;
      html += '<section class="lj-tl__stage' + (sDone ? ' is-done' : '') + '" style="--c:' + s.ref.color + ';--sink:' + s.ref.ink + ';--fill:' + sp.pct + '%">' +
        '<header class="lj-tl__head"><span class="lj-tl__badge">' + I(sDone ? 'check' : s.ref.icon) + '</span><div><p class="lj-tl__n">Etapa ' + s.ref.number + (sp.total ? ' · ' + sp.pct + '%' : '') + '</p><p class="lj-tl__t">' + esc(s.ref.title) + '</p></div></header>';
      s.modules.forEach(function (m) {
        html += '<div class="lj-tl__mod"><p class="lj-tl__mt">Módulo ' + m.ref.number + ' · ' + esc(m.ref.experience) + '</p>';
        if (m.ref.comingSoon) { html += '<p class="lj-tl__soon">' + I('construction') + 'Próximamente</p></div>'; return; }
        html += '<ol class="lj-tl__list"><span class="lj-tl__rail"><span style="height:' + J.moduleProgress(m).pct + '%"></span></span>';
        m.lessonIds.forEach(function (id) {
          var l = J.idx.byId[id], done = J.isLessonDone(id), open = J.isLessonUnlocked(id), cur = id === currentId;
          var cls = done ? 'is-done' : (open ? 'is-open' : 'is-locked');
          var icon = done ? 'check' : (open ? (l.ref.kind === 'quiz' ? 'award' : (l.ref.kind === 'resource' ? 'download' : 'play')) : 'lock');
          html += '<li class="lj-tl__item ' + cls + (cur ? ' is-current' : '') + '">' +
            (open ? '<a href="#/leccion/' + id + '"' + (cur ? ' aria-current="step"' : '') + '>' : '<span aria-disabled="true">') +
            '<span class="lj-tl__node">' + I(icon) + '</span><span class="lj-tl__label">' + esc(l.ref.title) + '</span>' + (open ? '</a>' : '</span>') + '</li>';
        });
        html += '</ol></div>';
      });
      html += '</section>';
    });
    return html + '<div class="lj-tl__goal' + (J.state.completedAt ? ' is-done' : '') + '">' + I('flag') + '<span>Meta · ' + esc(goalName()) + '</span></div></nav>';
  }

  /* ---------- vista de aprendizaje ---------- */
  function viewLesson(id) {
    var l = J.idx.byId[id];
    if (!l) { go('#/inicio'); return; }
    if (!J.isLessonUnlocked(id)) { toast('Completa primero la actividad anterior para desbloquear esta.', 'lock'); go('#/leccion/' + J.nextLesson().ref.id); return; }
    J.setCurrent(id);
    var m = l.module, s = l.stage, pos = m.lessonIds.indexOf(id);
    var prev = J.idx.lessons[l.index - 1], next = J.idx.lessons[l.index + 1];
    document.title = l.ref.title + ' · ' + J.course.shortTitle;

    app.innerHTML = header() +
      '<div class="lj-learn" style="--c:' + s.ref.color + ';--sink:' + s.ref.ink + '">' +
      '<aside class="lj-learn__side" id="ljSide"><div class="lj-learn__sidehead"><p class="lj-h3">Mi ruta</p><button class="lj-icon-btn" id="ljCloseSide" aria-label="Cerrar mapa">' + I('x') + '</button></div>' + timeline(id) + '</aside>' +
      '<main class="lj-learn__main" id="ljMain" tabindex="-1">' +
      '<div class="lj-crumbs"><button class="lj-chipbtn" id="ljOpenSide">' + I('map') + '<span>Mi ruta</span></button><span class="lj-crumbs__stage">Etapa ' + s.ref.number + '</span><span>' + I('arrowRight') + '</span><span>Módulo ' + m.ref.number + ' · ' + esc(m.ref.title) + '</span></div>' +
      '<div class="lj-lessonbar"><div class="lj-lessonbar__dots" aria-label="Actividad ' + (pos + 1) + ' de ' + m.lessonIds.length + ' del módulo">' +
      m.lessonIds.map(function (x, k) { return '<span class="' + (J.isLessonDone(x) ? 'is-done' : '') + (x === id ? ' is-current' : '') + '"></span>'; }).join('') +
      '</div><span class="lj-muted">Actividad ' + (pos + 1) + ' de ' + m.lessonIds.length + (l.ref.minutes ? ' · ' + I('clock') + l.ref.minutes + ' min' : '') + '</span></div>' +
      (pos === 0 ? '<p class="lj-modobj">' + I('target') + '<span><b>Objetivo del módulo:</b> ' + esc(m.ref.objective) + '</span></p>' : '') +
      '<h1 class="lj-h1 lj-lesson-title">' + esc(l.ref.title) + '</h1>' +
      '<div class="lj-blocks" id="ljBlocks"></div>' +
      '<footer class="lj-learn__foot"><div>' + (prev ? '<a class="lj-btn lj-btn--ghost" href="#/leccion/' + prev.ref.id + '">' + I('arrowLeft') + '<span>Anterior</span></a>' : '') + '</div>' +
      '<p class="lj-req" id="ljReq" aria-live="polite"></p>' +
      '<button class="lj-btn lj-btn--primary" id="ljNext"></button></footer>' +
      '</main></div>';
    bindShell();

    var wrap = document.getElementById('ljBlocks');
    var btn = document.getElementById('ljNext');
    var ready = false;   // los bloques pueden guardar estado mientras se construyen; la UI se refresca al final
    l.ref.blocks.forEach(function (b, i) {
      var key = J.blockKey(id, b, i);
      var ctx = {
        journey: J, course: J.course, lessonId: id, key: key, state: J.getBlock(key),
        save: function (data, done) { J.setBlock(key, { data: data, done: !!done || !!(J.getBlock(key) || {}).done }); if (ready) { refreshFoot(); refreshSide(); } },
        notify: function () { if (ready) { refreshFoot(); refreshSide(); } }
      };
      var node = B.render(b, ctx);
      node.style.setProperty('--d', (i * 0.06) + 's');
      node.classList.add('lj-rise');
      wrap.appendChild(node);
    });

    function refreshFoot() {
      var pending = J.requiredPending(id);
      var isLast = !next;
      var nextSoon = !next && J.hasComingSoon();
      btn.innerHTML = '<span>' + (isLast ? (nextSoon ? 'Finalizar contenido disponible' : 'Finalizar recorrido') : (pos === m.lessonIds.length - 1 ? 'Completar módulo' : 'Continuar')) + '</span>' + I('arrowRight');
      btn.disabled = pending.length > 0;
      document.getElementById('ljReq').innerHTML = pending.length ? I('lock') + 'Completa la actividad interactiva para continuar.' : (J.isLessonDone(id) ? I('check') + 'Actividad completada' : '');
    }
    function refreshSide() {
      var side = document.getElementById('ljSide');
      var tl = side.querySelector('.lj-tl'); tl.outerHTML = timeline(id);
      var p = J.progress();
      var mb = document.querySelector('.lj-minibar span'); if (mb) mb.style.width = p.pct + '%';
      var mt = document.querySelector('.lj-coursebar__progress > span'); if (mt) mt.textContent = p.pct + '%';
    }
    ready = true;
    refreshFoot();
    btn.onclick = function () {
      if (btn.disabled) return;
      btn.disabled = true; var label = btn.innerHTML; btn.innerHTML = '<span>Guardando…</span>';
      J.completeLesson(id).then(function (ev) {
        if (!ev) { btn.innerHTML = label; refreshFoot(); return; }
        var after = function () { if (next) go('#/leccion/' + next.ref.id); else go('#/inicio'); };
        if (ev.stage) celebrateStage(ev, after);
        else if (ev.module) celebrateModule(ev.module, after);
        else after();
      }, function (e) {
        btn.innerHTML = label; btn.disabled = false;
        toast(e.message || 'No pudimos guardar tu avance. Inténtalo de nuevo.', 'info');
      });
    };
    document.getElementById('ljOpenSide').onclick = function () { document.body.classList.add('lj-side-open'); document.getElementById('ljCloseSide').focus(); };
    document.getElementById('ljCloseSide').onclick = function () { document.body.classList.remove('lj-side-open'); };
    document.body.classList.remove('lj-side-open');
    var cur = document.querySelector('.lj-tl__item.is-current'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'center' });
    window.scrollTo(0, 0);
    document.getElementById('ljMain').focus({ preventScroll: true });
  }

  /* ---------- logros y recursos ---------- */
  function viewAchievements() {
    var c = J.course;
    var res = [];
    J.idx.lessons.forEach(function (l) { l.ref.blocks.forEach(function (b) { if (b.type === 'infographic') res.push({ b: b, l: l }); }); });
    app.innerHTML = header('logros') + '<main class="lj-wrap lj-ach">' +
      '<section class="lj-rise"><p class="lj-eyebrow">Tus logros</p><h1 class="lj-h1">Insignias del recorrido</h1><p class="lj-lead">Cada etapa completada desbloquea una insignia. Avanza a tu ritmo: aquí no se premia la velocidad.</p>' +
      '<ul class="lj-badges lj-badges--big">' + (c.badges || []).map(function (b) { var got = J.badgeAt(b.id); return '<li class="lj-badge' + (got ? ' is-got' : '') + '"><span>' + I(got ? b.icon : 'lock') + '</span><p>' + esc(b.name) + '</p><small>' + esc(b.description) + (got ? '<br><b>Obtenida el ' + new Date(got).toLocaleDateString('es-CO') + '</b>' : '') + '</small></li>'; }).join('') + '</ul></section>' +
      '<section class="lj-rise" style="--d:.1s"><h2 class="lj-h2">Recursos de consulta</h2><p class="lj-muted">Piezas gráficas de síntesis de cada módulo. Se habilitan al llegar a ellas en la ruta.</p><ul class="lj-res">' +
      res.map(function (r) { var open = J.isLessonUnlocked(r.l.ref.id); return '<li class="' + (open ? '' : 'is-locked') + '"><span class="lj-res__icon">' + I(open ? 'download' : 'lock') + '</span><div><p class="lj-res__t">' + esc(r.b.title) + '</p><p class="lj-muted">Módulo ' + r.l.module.ref.number + ' · ' + esc(r.l.module.ref.experience) + '</p></div>' + (open ? '<a class="lj-btn lj-btn--ghost lj-btn--sm" href="#/leccion/' + r.l.ref.id + '">Ver</a>' : '') + '</li>'; }).join('') +
      '</ul></section></main>' + gecaFoot();
    bindShell();
  }

  /* ---------- ruta de refuerzo ---------- */
  function viewReinforcement() {
    var rf = J.course.reinforcement, r = J.state.reinforcement;
    document.title = 'Ruta de refuerzo · ' + J.course.shortTitle;
    if (!rf || !r) {
      app.innerHTML = header('refuerzo') + '<main class="lj-wrap lj-soon"><span class="lj-modal__icon">' + I('book') + '</span><h1 class="lj-h1">No tienes una ruta de refuerzo activa</h1><p class="lj-lead">La ruta de refuerzo se activa cuando una evaluación no alcanza el criterio de aprobación después de todos sus intentos.</p><a class="lj-btn lj-btn--primary" href="#/inicio">Volver a mi recorrido</a></main>' + gecaFoot();
      bindShell(); return;
    }
    var failed = (r.failedQuizzes || []).map(function (id) {
      var m = null; J.idx.lessons.forEach(function (l) { l.ref.blocks.forEach(function (b) { if (b.id === id) m = l.module.ref; }); });
      return m ? 'Módulo ' + m.number + ' · ' + m.experience : id;
    });
    app.innerHTML = header('refuerzo') + '<main class="lj-wrap lj-reinf">' +
      '<section class="lj-reinf__hero lj-rise"><div><p class="lj-eyebrow">' + esc(J.course.shortTitle) + '</p><h1 class="lj-h1">' + esc(rf.title) + '</h1><p class="lj-lead">' + esc(rf.intro) + '</p>' +
      '<div class="lj-meta"><span>' + I('award') + esc(rf.criteria) + '</span>' + (failed.length ? '<span>' + I('info') + 'Activada por: ' + esc(failed.join(' · ')) + '</span>' : '') + '</div></div>' +
      '<div id="ljReinfStatus">' + complianceChip() + '</div></section>' +
      '<div class="lj-blocks" id="ljBlocks"></div></main>' + gecaFoot();
    bindShell();
    var wrap = document.getElementById('ljBlocks');
    [rf.guide, rf.quiz].forEach(function (b, i) {
      var key = 'refuerzo/' + b.id;
      var ctx = { journey: J, course: J.course, lessonId: 'refuerzo', key: key, state: J.getBlock(key),
        save: function (data, done) { J.setBlock(key, { data: data, done: !!done || !!(J.getBlock(key) || {}).done }); },
        notify: function () {
          document.getElementById('ljReinfStatus').innerHTML = complianceChip();
          var st = J.state.reinforcement && J.state.reinforcement.status;
          if (st === 'aprobado') { LJ.confetti(); }
        } };
      var node = B.render(b, ctx); node.style.setProperty('--d', (i * 0.08) + 's'); node.classList.add('lj-rise'); wrap.appendChild(node);
    });
    window.scrollTo(0, 0);
  }

  /* ---------- celebraciones ---------- */
  function modal(html, onClose) {
    var prevFocus = document.activeElement;
    var m = h('<div class="lj-modal" role="dialog" aria-modal="true" aria-labelledby="ljModalT"><div class="lj-modal__box">' + html + '</div></div>');
    document.body.appendChild(m);
    var btn = m.querySelector('[data-close]');
    btn.focus();
    function close() { m.classList.add('is-out'); setTimeout(function () { m.remove(); if (prevFocus && prevFocus.focus) prevFocus.focus(); onClose && onClose(); }, LJ.motionOk() ? 220 : 0); }
    btn.onclick = close;
    m.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); if (e.key === 'Tab') { e.preventDefault(); btn.focus(); } });
  }
  function celebrateModule(mod, after) {
    LJ.confetti();
    modal('<span class="lj-modal__icon">' + I('sparkle') + '</span><p class="lj-eyebrow">Módulo ' + mod.number + ' completado</p><h2 class="lj-h2" id="ljModalT">' + esc(mod.experience) + '</h2><p>Completaste todas las actividades de este módulo. ¡Sigue avanzando en tu recorrido!</p><button class="lj-btn lj-btn--primary" data-close>Continuar ' + I('arrowRight') + '</button>', after);
  }
  function celebrateStage(ev, after) {
    LJ.confetti();
    var nextStage = J.idx.stages[J.idx.stages.findIndex(function (s) { return s.ref.id === ev.stage.id; }) + 1];
    modal('<div class="lj-medal" style="--c:' + ev.stage.color + '">' + I(ev.badge ? ev.badge.icon : 'award') + '</div>' +
      '<p class="lj-eyebrow">¡Etapa ' + ev.stage.number + ' superada!</p><h2 class="lj-h2" id="ljModalT">' + (ev.badge ? esc(ev.badge.name) : esc(ev.stage.title)) + '</h2>' +
      '<p>' + (ev.badge ? esc(ev.badge.description) : '') + '</p>' +
      (nextStage ? '<p class="lj-muted">Siguiente estación: <b>Etapa ' + nextStage.ref.number + ' · ' + esc(nextStage.ref.title) + '</b></p>' : '') +
      '<button class="lj-btn lj-btn--primary" data-close>' + (nextStage ? 'Ir a la siguiente etapa' : 'Ver mi recorrido') + ' ' + I('arrowRight') + '</button>', after);
  }
  function toast(msg, icon) {
    var t = h('<div class="lj-toast" role="status">' + I(icon || 'info') + '<span>' + esc(msg) + '</span></div>');
    document.body.appendChild(t); setTimeout(function () { t.classList.add('is-out'); setTimeout(function () { t.remove(); }, 300); }, 2600);
  }

  /* ---------- próximamente (módulos aún no construidos) ---------- */
  function viewSoon() {
    app.innerHTML = header() + '<main class="lj-wrap lj-soon"><span class="lj-modal__icon">' + I('construction') + '</span><h1 class="lj-h1">Próximas estaciones en construcción</h1><p class="lj-lead">Los Módulos 3, 4 y 5 se publicarán en el Paso 3.</p><a class="lj-btn lj-btn--primary" href="#/inicio">Volver a mi recorrido</a></main>';
    bindShell();
  }

  /* ---------- enrutador ---------- */
  function render() {
    var hash = location.hash || '#/';
    window.onresize = null;
    if (!session || !J) { viewLogin(); return; }
    var m;
    if (hash === '#/' || hash === '#/inicio') viewDashboard();
    else if (hash === '#/bienvenida') viewWelcome();
    else if (hash === '#/logros') viewAchievements();
    else if (hash === '#/refuerzo') viewReinforcement();
    else if (hash === '#/proximamente') viewSoon();
    else if ((m = hash.match(/^#\/leccion\/([\w-]+)$/))) viewLesson(m[1]);
    else viewDashboard();
  }
  window.addEventListener('hashchange', render);

  function boot() {
    if (PREVIEW) {
      session = loadPreviewSession();
      if (session) startJourney().then(render).catch(function () { session = null; render(); });
      else render();
      return;
    }
    app.innerHTML = '<div class="lj-loading" role="status">' + I('refresh') + '<span>Cargando tu recorrido…</span></div>';
    LJ.Auth.session().then(function (sess) {
      if (!sess) { render(); return; }
      session = { name: '', mode: 'remote' };
      return startJourney().then(render, function (e) {
        session = null; J = null;
        return LJ.Auth.logout().catch(function () {}).then(function () { render(); var er = document.getElementById('ljErr'); if (er) er.textContent = e.message; });
      });
    }).catch(function (e) { render(); var er = document.getElementById('ljErr'); if (er) er.textContent = e.message; });
  }
  boot();
})();
