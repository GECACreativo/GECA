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
  // Sala de embarque: bienvenida y reglas del juego de la ruta, antes del primer destino (course.narrative.boarding)
  function boardingOn() { return !!(NAR() && NAR().boarding && LJ.Boarding); }
  function isBoarded() { return !boardingOn() || !!(J.getBlock('embarque/check-in') || {}).done || J.progress().done > 0; }
  function startHash() { return isBoarded() ? '#/leccion/' + J.nextLesson().ref.id : '#/embarque'; }
  function certOn() { return !!(NAR() && LJ.Cert && LJ.Cert.enabled(J)); }
  function certOpts() { return { name: (session && session.name) || '' }; }
  function certFor(key) { return certOn() ? LJ.Cert.list(J).filter(function (x) { return x.key === key; })[0] : null; }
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
      '<div class="lj-coursebar__title"><small>' + esc(NAR() ? J.course.shortTitle : (J.course.modality || 'Ruta de aprendizaje')) + '</small><b>' + esc(NAR() ? NAR().title : J.course.shortTitle) + '</b></div>' +
      (PREVIEW ? '' : '<span class="lj-save is-saved" id="ljSave" role="status">' + I('check') + '<span>Avance guardado</span></span>') +
      (NAR() && LJ.Sound && LJ.Sound.supported ? LJ.Sound.button() : '') +
      '<div class="lj-coursebar__progress" title="Avance real sobre las actividades publicadas"><div class="lj-minibar"><span style="width:' + p.pct + '%"></span></div><span>' + p.pct + '%</span></div>' +
      '</div></section>';
  }
  function lineBand() {
    return '<svg class="lj-coursebar__line" viewBox="0 0 1400 70" preserveAspectRatio="none" aria-hidden="true"><path class="lj-draw" style="--len:1500" d="M520 -10 L600 52 Q612 62 626 52 L760 -10 M1080 80 L1180 12 Q1192 4 1204 14 L1300 80"/><circle cx="520" cy="-2" r="5"/></svg>';
  }
  /* ---------- capa narrativa (solo si el curso declara un personaje guía) ---------- */
  function NAR() { return J && J.course.guide && J.course.narrative ? J.course.narrative : null; }
  function stageNar(s) { var n = NAR(); return (n && n.stages && n.stages[s.id]) || {}; }
  function modNick(m) { var n = NAR(); return (n && n.modules && n.modules[m.id] && n.modules[m.id].nick) || ('Módulo ' + m.number); }
  function stageIdx(s) { var k = -1; J.idx.stages.forEach(function (x, i) { if (x.ref.id === s.id) k = i; }); return k; }
  function rumboSay(pose, html, title, cls) { return LJ.Rumbo.bubble({ pose: pose, say: html, title: title, cls: cls }); }
  function goalName() {
    var last = J.idx.stages[J.idx.stages.length - 1], b = last && J.badge(last.ref.badge);
    return b ? b.name : 'Ruta completa';
  }
  function gecaFoot() {
    return '<footer class="lj-geca-foot">GECA Learning Journeys · una plataforma de <a href="../">GECA Creativo</a></footer>';
  }
  function bindShell() {
    if (LJ.Sound) LJ.Sound.bind(document);
    if (certOn()) LJ.Cert.bind(document, J, certOpts());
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
  /* ---------- ingreso: "El conocimiento se transforma cuando lo vives" ----------
   * Solo cambia la presentación. Se conservan los campos (ljCed, ljMail, ljName), las validaciones,
   * LJ.Auth.login, la sesión y la navegación posterior.
   */
  function viewLogin() {
    document.title = 'GECA Learning Journeys';
    clearTheme();
    app.innerHTML =
      '<main class="lj-gate">' +
      '<div class="lj-gate__bg" aria-hidden="true"><span class="lj-blob lj-blob--coral"></span><span class="lj-blob lj-blob--mint"></span><span class="lj-blob lj-blob--sun"></span></div>' +
      '<header class="lj-gate__top">' +
        '<a class="lj-gate__brand" href="../" aria-label="GECA Creativo, ir a gecacreativo.com"><img src="../Logo%20GECA.png" alt="GECA Creativo"></a>' +
        '<a href="../" class="lj-gate__back">' + I('arrowLeft') + '<span>gecacreativo.com</span></a>' +
      '</header>' +
      '<section class="lj-gate__intro" aria-labelledby="ljGateTitle">' +
        '<p class="lj-gate__tag lj-in" style="--d:1"><i></i>GECA Learning Journeys</p>' +
        '<h1 id="ljGateTitle" class="lj-gate__title lj-in" style="--d:2">El conocimiento se transforma cuando <em>lo vives.</em></h1>' +
        '<p class="lj-gate__lead lj-in" style="--d:3">Explora nuevas ideas, descubre habilidades y construye tu propio camino de aprendizaje.</p>' +
      '</section>' +
      '<figure class="lj-gate__art" aria-hidden="true">' + journeyWide() + journeyArt() + '</figure>' +
      '<section class="lj-gate__card lj-in" style="--d:4" aria-labelledby="ljGateHello">' +
        '<div class="lj-gate__cardtop"><span class="lj-gate__wave">👋</span><span class="lj-gate__steps"><i></i><i></i><i></i></span></div>' +
        '<h2 id="ljGateHello">¡Qué bueno tenerte aquí!</h2>' +
        '<p class="lj-gate__sub">' + (PREVIEW ? 'Recorre el curso como lo verá un participante.' : 'Ingresa para continuar tu recorrido de aprendizaje.') + '</p>' +
        (PREVIEW ? previewForm() : loginForm()) +
      '</section>' +
      '<p class="lj-gate__foot lj-in" style="--d:6">Aprender también puede ser un viaje · <b>GECA Creativo</b></p>' +
      '</main>';
    var f = document.getElementById('ljLogin'), err = document.getElementById('ljErr');
    var idle = '<span>Comenzar mi recorrido</span>' + I('arrowRight');
    // estados visuales de los campos (válido / con error)
    f.querySelectorAll('.lj-field input').forEach(function (inp) {
      var box = inp.closest('.lj-field');
      var check = function () {
        var v = inp.value.trim(), ok = inp.id === 'ljCed' ? v.replace(/[^0-9]/g, '').length >= 5 : inp.id === 'ljMail' ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) : v.length >= 2;
        box.classList.toggle('is-filled', v.length > 0); box.classList.toggle('is-ok', ok); box.classList.remove('is-bad');
      };
      if (inp.id === 'ljCed') inp.addEventListener('input', function () { var c = inp.value.replace(/[^0-9]/g, ''); if (c !== inp.value) inp.value = c; });
      inp.addEventListener('input', function () { check(); if (err.textContent) err.textContent = ''; }); inp.addEventListener('blur', check);
    });
    var mark = function (id) { var n = document.getElementById(id); if (n) { n.closest('.lj-field').classList.add('is-bad'); n.focus(); } };
    f.onsubmit = function (e) {
      e.preventDefault();
      err.textContent = ''; f.classList.remove('is-shake');
      var btn = f.querySelector('button[type=submit]');
      var done = function () { go(J.state.startedAt ? '#/inicio' : '#/bienvenida'); };
      var fail = function (x) { btn.disabled = false; btn.classList.remove('is-loading'); btn.innerHTML = idle; err.textContent = x.message; void f.offsetWidth; f.classList.add('is-shake'); };
      var loading = function () { btn.disabled = true; btn.classList.add('is-loading'); btn.innerHTML = '<span class="lj-spin" aria-hidden="true"></span><span>Validando tu ingreso…</span>'; };
      if (PREVIEW) {
        var name = document.getElementById('ljName').value.trim();
        if (name.length < 2) { err.textContent = 'Escribe un nombre de al menos 2 letras.'; mark('ljName'); return; }
        session = { name: name, mode: 'local' }; savePreviewSession(session);
        loading(); startJourney().then(done, fail); return;
      }
      var ced = document.getElementById('ljCed').value.replace(/[^0-9]/g, ''), mail = document.getElementById('ljMail').value.trim();
      if (ced.length < 5) { err.textContent = 'Escribe tu número de cédula (solo números).'; mark('ljCed'); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { err.textContent = 'Escribe un correo electrónico válido.'; mark('ljMail'); return; }
      loading();
      LJ.Auth.login(ced, mail).then(function () { session = { name: '', mode: 'remote' }; return startJourney(); })
        .then(done).catch(function (x) { LJ.Auth.logout().catch(function () {}); session = null; J = null; fail(x); });
    };
  }
  function gateField(id, label, attrs, icon) {
    return '<div class="lj-field"><label for="' + id + '">' + label + '</label><div class="lj-field__box">' + icon +
      '<input id="' + id + '" ' + attrs + '><span class="lj-field__ok" aria-hidden="true">' + I('check') + '</span></div></div>';
  }
  var ICON_ID = '<svg class="lj-field__ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/></svg>';
  var ICON_MAIL = '<svg class="lj-field__ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="m4 7.5 8 6 8-6"/></svg>';
  var ICON_USER = '<svg class="lj-field__ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="3.6"/><path d="M5 19.5c1.2-3.3 3.8-5 7-5s5.8 1.7 7 5"/></svg>';
  function loginForm() {
    return '<form id="ljLogin" class="lj-gate__form" novalidate>' +
      gateField('ljCed', 'Número de cédula', 'inputmode="numeric" autocomplete="off" placeholder="Solo números" required maxlength="15"', ICON_ID) +
      gateField('ljMail', 'Correo electrónico', 'type="email" autocomplete="email" placeholder="tucorreo@empresa.com" required maxlength="160"', ICON_MAIL) +
      '<button class="lj-gate__btn" type="submit"><span>Comenzar mi recorrido</span>' + I('arrowRight') + '</button>' +
      '<p class="lj-err" id="ljErr" role="alert"></p>' +
      '<p class="lj-gate__help">' + I('info') + '<span>Utiliza los datos registrados por tu organización. Si necesitas ayuda para ingresar, comunícate con tu equipo de Talento Humano.</span></p></form>';
  }
  function previewForm() {
    return '<form id="ljLogin" class="lj-gate__form" novalidate>' +
      '<div class="lj-gate__note">' + I('info') + '<span><strong>Vista previa de GECA.</strong> Recorre el curso sin cuenta. El avance se guarda solo en este navegador y no aparece en los reportes.</span></div>' +
      gateField('ljName', 'Nombre para la vista previa', 'autocomplete="name" placeholder="Ej.: Equipo GECA" required maxlength="60"', ICON_USER) +
      '<button class="lj-gate__btn" type="submit"><span>Comenzar mi recorrido</span>' + I('arrowRight') + '</button>' +
      '<p class="lj-err" id="ljErr" role="alert"></p></form>';
  }

  /* Ilustración protagonista: un paisaje abstracto con un camino que se ilumina y cuatro estaciones
   * (punto de partida · descubrir · comprender · transformar). SVG puro, sin librerías. */
  function journeyArt() {
    var road = 'M70 452 C 170 452, 190 372, 268 360 S 392 384, 420 300 S 392 196, 486 168 S 610 150, 612 70';
    return '<svg class="lj-journey lj-journey--card" viewBox="0 0 680 520" role="presentation">' +
      '<defs>' +
        '<linearGradient id="jgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6E6"/><stop offset="1" stop-color="#FFE9E2"/></linearGradient>' +
        '<linearGradient id="jgRoad" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FF888F"/><stop offset=".55" stop-color="#FFB27A"/><stop offset="1" stop-color="#FFE27A"/></linearGradient>' +
        '<linearGradient id="jgHill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFEBDD"/><stop offset="1" stop-color="#9FDCC8"/></linearGradient>' +
        '<linearGradient id="jgHill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD3CF"/><stop offset="1" stop-color="#FFB8B5"/></linearGradient>' +
        '<radialGradient id="jgGlow"><stop offset="0" stop-color="#FFEF8F" stop-opacity=".95"/><stop offset="1" stop-color="#FFEF8F" stop-opacity="0"/></radialGradient>' +
        '<filter id="jgSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>' +
      '</defs>' +
      '<rect x="18" y="18" width="644" height="484" rx="44" fill="url(#jgSky)"/>' +
      // sol y nubes
      '<g class="lj-j-float lj-j-f1"><circle cx="560" cy="96" r="58" fill="url(#jgGlow)"/><circle cx="560" cy="96" r="30" fill="#FFEF8F"/></g>' +
      '<g class="lj-j-float lj-j-f2" fill="#fff" opacity=".9"><rect x="96" y="92" width="120" height="30" rx="15"/><rect x="130" y="74" width="62" height="30" rx="15"/></g>' +
      '<g class="lj-j-float lj-j-f3" fill="#fff" opacity=".75"><rect x="300" y="64" width="92" height="24" rx="12"/></g>' +
      // colinas por capas (profundidad)
      '<path class="lj-j-layer lj-j-l1" d="M18 300 C 140 240, 250 290, 360 250 S 560 200, 662 240 V 502 H 18 Z" fill="url(#jgHill2)" opacity=".75"/>' +
      '<path class="lj-j-layer lj-j-l2" d="M18 380 C 120 330, 230 380, 330 352 S 520 300, 662 340 V 502 H 18 Z" fill="url(#jgHill1)"/>' +
      '<path class="lj-j-layer lj-j-l3" d="M18 440 C 150 410, 260 450, 380 432 S 560 400, 662 420 V 502 H 18 Z" fill="#FFF8EE"/>' +
      // camino: base tenue + trazo que se ilumina + puntos de recorrido
      '<path d="' + road + '" fill="none" stroke="#211C1D" stroke-opacity=".08" stroke-width="30" stroke-linecap="round"/>' +
      '<path class="lj-j-road" d="' + road + '" fill="none" stroke="url(#jgRoad)" stroke-width="14" stroke-linecap="round" pathLength="1"/>' +
      '<path class="lj-j-dash" d="' + road + '" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 16" opacity=".9"/>' +
      // viajero que recorre el camino
      '<g class="lj-j-traveler"><circle r="15" fill="#FFEF8F" opacity=".55" filter="url(#jgSoft)"/><circle r="8" fill="#211C1D"/><circle r="3.2" fill="#FFEF8F"/>' +
        '<animateMotion dur="9s" begin="2.4s" repeatCount="indefinite" path="' + road + '" keyPoints="0;1" keyTimes="0;1" calcMode="linear"/></g>' +
      // estaciones
      station(70, 452, 1, '#FF888F', '<circle r="9" fill="#fff"/>') +
      station(268, 360, 2, '#8FD8C2', '<path d="M-10 -6 h9 a3 3 0 0 1 3 3 v13 a3 3 0 0 0 -3 -3 h-9z M10 -6 h-9 a3 3 0 0 0 -3 3 v13 a3 3 0 0 1 3 -3 h9z" fill="#fff"/>') +
      station(420, 300, 3, '#FFE27A', '<path d="M0 -11 a8 8 0 0 1 5 14 v3 h-10 v-3 a8 8 0 0 1 5 -14z" fill="#211C1D"/><rect x="-4" y="8" width="8" height="3" rx="1.5" fill="#211C1D"/>') +
      station(612, 70, 4, '#211C1D', '<path d="M-5 9 V-10 l13 5 -13 5" fill="none" stroke="#FFEF8F" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>') +
      // formas con personalidad
      '<g class="lj-j-float lj-j-f2"><circle cx="150" cy="250" r="16" fill="none" stroke="#FF888F" stroke-width="5"/></g>' +
      '<g class="lj-j-float lj-j-f3"><rect x="520" y="300" width="54" height="18" rx="9" fill="#8FD8C2" transform="rotate(-18 547 309)"/></g>' +
      '<g class="lj-j-float lj-j-f1"><path d="M340 180 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6z" fill="#211C1D"/></g>' +
      '<g class="lj-j-float lj-j-f2"><path d="M200 430 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4z" fill="#FF888F"/></g>' +
    '</svg>';
  }
  /* Versión panorámica (escritorio): el paisaje ocupa todo el ancho y el camino termina en la tarjeta de acceso. */
  function journeyWide() {
    var road = 'M40 548 C 170 540, 230 452, 360 440 S 520 420, 610 384 S 720 318, 800 300 S 930 262, 1040 250';
    var sym = function (n) { return [
      '<circle r="9" fill="#fff"/>',
      '<path d="M-10 -6 h9 a3 3 0 0 1 3 3 v13 a3 3 0 0 0 -3 -3 h-9z M10 -6 h-9 a3 3 0 0 0 -3 3 v13 a3 3 0 0 1 3 -3 h9z" fill="#fff"/>',
      '<path d="M0 -11 a8 8 0 0 1 5 14 v3 h-10 v-3 a8 8 0 0 1 5 -14z" fill="#211C1D"/><rect x="-4" y="8" width="8" height="3" rx="1.5" fill="#211C1D"/>',
      '<path d="M-5 9 V-10 l13 5 -13 5" fill="none" stroke="#FFEF8F" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'][n]; };
    return '<svg class="lj-journey lj-journey--wide" viewBox="0 0 1440 580" preserveAspectRatio="xMinYMax slice" role="presentation">' +
      '<defs>' +
        '<linearGradient id="jwRoad" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FF888F"/><stop offset=".6" stop-color="#FFB27A"/><stop offset="1" stop-color="#FFE27A"/></linearGradient>' +
        '<linearGradient id="jwH1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD9D4"/><stop offset="1" stop-color="#FFC2BE"/></linearGradient>' +
        '<linearGradient id="jwH2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C6EEE1"/><stop offset="1" stop-color="#A3DFCB"/></linearGradient>' +
        '<radialGradient id="jwGlow"><stop offset="0" stop-color="#FFEF8F" stop-opacity=".9"/><stop offset="1" stop-color="#FFEF8F" stop-opacity="0"/></radialGradient>' +
        '<filter id="jwSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>' +
      '</defs>' +
      '<g class="lj-j-float lj-j-f1"><circle cx="720" cy="150" r="80" fill="url(#jwGlow)"/><circle cx="720" cy="150" r="38" fill="#FFEF8F"/></g>' +
      '<g class="lj-j-float lj-j-f2" fill="#fff" opacity=".85"><rect x="520" y="96" width="132" height="32" rx="16"/><rect x="556" y="76" width="66" height="32" rx="16"/></g>' +
      '<path class="lj-j-layer lj-j-l1" d="M-40 360 C 200 290, 400 350, 620 312 S 1000 220, 1480 270 V 600 H -40 Z" fill="url(#jwH1)" opacity=".8"/>' +
      '<path class="lj-j-layer lj-j-l2" d="M-40 450 C 200 398, 420 452, 640 420 S 1040 350, 1480 392 V 600 H -40 Z" fill="url(#jwH2)"/>' +
      '<path class="lj-j-layer lj-j-l3" d="M-40 530 C 240 498, 520 548, 780 522 S 1180 478, 1480 506 V 600 H -40 Z" fill="#FFF8EE"/>' +
      '<path d="' + road + '" fill="none" stroke="#211C1D" stroke-opacity=".08" stroke-width="32" stroke-linecap="round"/>' +
      '<path class="lj-j-road" d="' + road + '" fill="none" stroke="url(#jwRoad)" stroke-width="15" stroke-linecap="round" pathLength="1"/>' +
      '<path class="lj-j-dash" d="' + road + '" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 16" opacity=".9"/>' +
      '<g class="lj-j-traveler"><circle r="16" fill="#FFEF8F" opacity=".55" filter="url(#jwSoft)"/><circle r="8" fill="#211C1D"/><circle r="3.2" fill="#FFEF8F"/>' +
        '<animateMotion dur="11s" begin="2.4s" repeatCount="indefinite" path="' + road + '"/></g>' +
      station(120, 534, 1, '#FF888F', sym(0)) + station(360, 440, 2, '#8FD8C2', sym(1)) + station(610, 384, 3, '#FFE27A', sym(2)) + station(800, 300, 4, '#211C1D', sym(3)) +
      '<g class="lj-j-float lj-j-f2"><circle cx="250" cy="372" r="18" fill="none" stroke="#FF888F" stroke-width="5"/></g>' +
      '<g class="lj-j-float lj-j-f3"><path d="M480 300 l7 16 16 7 -16 7 -7 16 -7 -16 -16 -7 16 -7z" fill="#211C1D"/></g>' +
      '<g class="lj-j-float lj-j-f1"><path d="M210 500 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" fill="#FF888F"/></g>' +
      '<g class="lj-j-float lj-j-f3"><rect x="660" y="470" width="58" height="18" rx="9" fill="#8FD8C2" transform="rotate(-16 689 479)"/></g>' +
    '</svg>';
  }
  function station(x, y, n, color, glyph) {
    return '<g class="lj-j-station" style="--n:' + n + '" transform="translate(' + x + ' ' + y + ')">' +
      '<ellipse cx="0" cy="22" rx="24" ry="6" fill="#211C1D" opacity=".1"/>' +
      '<g class="lj-j-pop"><circle r="26" fill="' + color + '"/><circle r="26" fill="none" stroke="#fff" stroke-width="5"/>' + glyph + '</g></g>';
  }

  /* ---------- bienvenida ---------- */
  function viewWelcome() {
    if (NAR()) return viewWelcomeTrip();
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

  /* Bienvenida narrativa: RUMBO presenta el viaje y los cuatro destinos */
  function viewWelcomeTrip() {
    var c = J.course, n = NAR(), p = J.progress();
    app.innerHTML = header('inicio') +
      '<main class="lj-trip lj-wrap">' +
      '<section class="lj-trip__hero lj-rise"><div class="lj-trip__copy">' +
        '<p class="lj-eyebrow">' + esc(c.organization.name) + ' · ' + esc(c.shortTitle) + '</p>' +
        '<h1 class="lj-trip__title">' + esc(n.title) + '</h1>' +
        '<p class="lj-lead">' + esc(n.subtitle) + '</p>' +
        '<p class="lj-trip__concept">' + I('heart') + '<span>' + esc(n.concept) + '</span></p>' +
        '<div class="lj-meta">' + (c.estimatedMinutes ? '<span>' + I('clock') + 'Aprox. ' + Math.round(c.estimatedMinutes / 6) / 10 + ' h</span>' : '') + '<span>' + I('map') + c.stages.length + ' destinos · ' + J.idx.modules.length + ' escalas</span><span>' + I('user') + esc(c.modality) + '</span></div>' +
        '<button class="lj-btn lj-btn--primary lj-btn--lg" id="ljStart">' + I('play') + '<span>' + (p.done ? 'Continuar mi viaje' : '¡Despeguemos!') + '</span></button>' +
      '</div><div class="lj-trip__pilot">' + rumboSay(n.welcome.pose || 'saluda', esc(n.welcome.say).replace(/^(¡Hola!)/, '¡Hola, ' + esc(firstName()) + '!'), J.course.guide.role, 'rb-say--hero') + '</div></section>' +
      '<section class="lj-trip__plan lj-rise" style="--d:.1s"><div class="lj-row"><h2 class="lj-h2">Tu plan de vuelo</h2><span class="lj-muted">' + I('target') + esc(c.objective) + '</span></div>' +
      destinationCards() + '</section></main>' + gecaFoot();
    bindShell();
    document.getElementById('ljStart').onclick = function () { J.touch(); go(startHash()); };
  }
  function destinationCards() {
    var stages = J.idx.stages;
    var code = function (i) { return i < 0 ? 'INI' : 'D0' + (i + 1); };
    return '<ol class="lj-dests lj-passes">' + stages.map(function (s, i) {
      var sn = stageNar(s.ref), sp = J.stageProgress(s), done = sp.total && sp.done === sp.total, b = J.badge(s.ref.badge), got = !!J.badgeAt(s.ref.badge);
      var prevName = i ? (stageNar(stages[i - 1].ref).nick || 'Destino ' + i) : 'Inicio del viaje';
      var nLessons = 0, mins = 0;
      s.modules.forEach(function (m) { m.lessonIds.forEach(function (id) { nLessons++; mins += +(J.idx.byId[id].ref.minutes || 0); }); });
      var state = done ? 'is-done' : (sp.done ? 'is-current' : 'is-todo');
      var status = done ? I('check') + 'Aterrizado' : (sp.done ? 'En vuelo · ' + sp.pct + ' %' : 'Por despegar');
      return '<li class="lj-pass ' + state + '" style="--c:' + s.ref.color + ';--i:' + i + '">' +
        '<div class="lj-pass__top"><div class="lj-pass__row"><span class="lj-pass__brand"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" fill="currentColor" transform="rotate(45 12 12)"/></svg>Pase de abordar</span><span class="lj-pass__status">' + status + '</span></div>' +
          '<div class="lj-pass__route"><span class="lj-pass__city"><b>' + code(i - 1) + '</b><small>' + esc(prevName) + '</small></span>' +
          '<span class="lj-pass__flight" aria-hidden="true"><i></i><svg viewBox="0 0 24 24"><path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" fill="currentColor" transform="rotate(90 12 12)"/></svg></span>' +
          '<span class="lj-pass__city lj-pass__city--to"><b>' + code(i) + '</b><small>' + esc(sn.nick || ('Destino ' + (i + 1))) + '</small></span></div></div>' +
        '<div class="lj-pass__art">' + LJ.Journeyart.dest(i + 1) + '</div>' +
        '<div class="lj-pass__body"><p class="lj-pass__nick">' + esc(sn.nick || ('Etapa ' + s.ref.number)) + '</p><p class="lj-pass__t">' + esc(s.ref.title) + '</p>' +
          '<dl class="lj-pass__info"><div><dt>Escalas</dt><dd>' + s.modules.length + '</dd></div><div><dt>Paradas</dt><dd>' + nLessons + '</dd></div><div><dt>Vuelo</dt><dd>' + (mins ? '~' + mins + ' min' : '—') + '</dd></div></dl>' +
          '<ul class="lj-pass__legs">' + s.modules.map(function (m) { var mp = J.moduleProgress(m), md = mp.total && mp.done === mp.total; return '<li class="' + (md ? 'is-done' : (mp.done ? 'is-going' : '')) + '"><span class="lj-pass__leg">' + (md ? I('check') : '') + '</span><span><b>' + esc(modNick(m.ref)) + '</b> · ' + esc(m.ref.experience) + '</span><i style="--w:' + mp.pct + '%"></i></li>'; }).join('') + '</ul></div>' +
        '<div class="lj-pass__tear" aria-hidden="true"></div>' +
        '<div class="lj-pass__stub">' + LJ.Journeyart.medal(b, s.ref.color, got, 'pass') +
          '<div class="lj-pass__seal"><small>' + (got ? 'Sello obtenido' : 'Sello del destino') + '</small><strong>' + esc(b ? b.name : '') + '</strong>' +
          (b && b.competence ? '<span>' + esc(b.competence) + '</span>' : '') +
          '<em class="' + (got ? 'is-got' : '') + '">' + (got ? I('check') + '¡Sellado en tu pasaporte!' : I('lock') + 'Por sellar · ' + sp.pct + ' %') + '</em>' +
          (function () { var ct = got && certFor(s.ref.id); return ct && ct.ready ? '<button type="button" class="lj-pass__cert" data-cert="' + s.ref.id + '">' + I('award') + '<span>Mi certificado</span></button>' : ''; })() +
          '</div></div></li>';
    }).join('') + '</ol>';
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
        '<span class="lj-station__dot">' + I(state === 'done' ? 'check' : s.ref.icon) + '</span><span class="lj-station__label"><b>' + (NAR() ? 'Destino ' + s.ref.number + ' · ' + esc(stageNar(s.ref).nick || '') : 'Etapa ' + s.ref.number) + '</b>' + esc(s.ref.title) + '</span></div>';
    });
    html += '<div class="lj-station lj-station--goal' + (J.state.completedAt ? ' is-done' : '') + '" data-t="1"><span class="lj-station__dot">' + I('flag') + '</span><span class="lj-station__label"><b>Meta</b>Ruta completa</span></div>' +
      (NAR() ? '<div class="lj-jmap__plane" id="ljPlane" title="Aquí vas">' + LJ.Rumbo.svg(J.state.completedAt ? 'celebra' : 'vuela', { label: 'RUMBO: tu posición en el viaje' }) + '</div>' : '') + '</div>';
    return html;
  }
  /* ---------- mapa de vuelo ilustrado (cursos con narrativa) ---------- */
  // Puntos fijos en un lienzo de 1000 x 380: despegue, 4 destinos y meta. Cada tramo i lleva al destino i.
  var FM = {
    start: [70, 300], goal: [952, 128],
    dest: [[250, 250], [455, 172], [665, 262], [865, 182]],
    legs: ['M70 300 C 140 300, 170 258, 250 250', 'M250 250 C 340 240, 360 172, 455 172', 'M455 172 C 560 172, 570 262, 665 262', 'M665 262 C 770 262, 770 182, 865 182', 'M865 182 C 905 182, 930 156, 952 128'],
    labelUp: [false, true, false, true]
  };
  function tripMap() {
    var stages = J.idx.stages, cur = 0;
    var legPct = stages.map(function (s) { var sp = J.stageProgress(s); return sp.total ? sp.pct : 0; });
    legPct.push(J.state.completedAt ? 100 : 0);
    var svg = '<svg class="lj-fmap__svg" viewBox="0 0 1000 380" aria-hidden="true"><defs>' +
      '<linearGradient id="fmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDF2FC"/><stop offset="1" stop-color="#F7FCFF"/></linearGradient>' +
      '<pattern id="fmGrid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#5BC2E7" stroke-width=".8" opacity=".22"/></pattern>' +
      '<linearGradient id="fmTrail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5BC2E7"/><stop offset="1" stop-color="#1F5FA8"/></linearGradient></defs>' +
      '<rect width="1000" height="380" rx="22" fill="url(#fmSky)"/><rect width="1000" height="380" rx="22" fill="url(#fmGrid)"/>' +
      // tierra lejana y mar
      '<path d="M0 330 C 120 310, 220 340, 340 322 S 560 300, 700 326 S 900 312, 1000 330 V380 H0Z" fill="#CFEFE6" opacity=".7"/>' +
      '<path d="M0 352 C 160 340, 300 364, 480 350 S 820 340, 1000 356 V380 H0Z" fill="#B7E3F3" opacity=".7"/>' +
      // rosa de los vientos
      '<g transform="translate(64 64)" opacity=".85"><circle r="30" fill="#fff" stroke="#BFE3F3" stroke-width="2"/><path d="M0 -24 L5 -5 L24 0 L5 5 L0 24 L-5 5 L-24 0 L-5 -5Z" fill="#001E62" opacity=".85"/><path d="M0 -24 L5 -5 L0 0 L-5 -5Z" fill="#FF6F73"/><text y="-34" text-anchor="middle" font-family="Montserrat,Arial" font-weight="800" font-size="11" fill="#001E62">N</text></g>' +
      // nubes
      '<g class="lj-fmap__clouds" fill="#fff"><g class="lj-fmap__cloud" style="--d:0s"><ellipse cx="330" cy="58" rx="46" ry="15"/><ellipse cx="352" cy="46" rx="24" ry="17"/><ellipse cx="312" cy="50" rx="18" ry="12"/></g>' +
      '<g class="lj-fmap__cloud" style="--d:-9s"><ellipse cx="740" cy="70" rx="40" ry="13"/><ellipse cx="760" cy="60" rx="20" ry="14"/></g>' +
      '<g class="lj-fmap__cloud" style="--d:-4s"><ellipse cx="560" cy="300" rx="34" ry="11"/><ellipse cx="576" cy="292" rx="17" ry="11"/></g></g>' +
      // pista de despegue
      '<g transform="translate(' + FM.start[0] + ' ' + FM.start[1] + ')"><path d="M-46 14 L30 14 L44 -2 L-32 -2Z" fill="#4A5A75"/><path d="M-30 6 h10 M-10 6 h10 M10 6 h10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>' +
      '<rect x="-46" y="-30" width="10" height="28" rx="2" fill="#E3EDF5" stroke="#001E62" stroke-width="2"/><rect x="-50" y="-38" width="18" height="10" rx="3" fill="#5BC2E7" stroke="#001E62" stroke-width="2"/></g>';
    // tramos: recorrido (sólido) y por recorrer (punteado)
    FM.legs.forEach(function (d, i) {
      svg += '<path d="' + d + '" class="lj-fmap__ahead"/><path d="' + d + '" pathLength="100" class="lj-fmap__done" data-leg="' + i + '" data-pct="' + legPct[i] + '" style="stroke-dasharray:100;stroke-dashoffset:100"/>';
    });
    // islas de cada destino con su ilustración
    stages.forEach(function (s, i) {
      var pt = FM.dest[i];
      svg += '<g class="lj-fmap__isle" transform="translate(' + (pt[0] - 66) + ' ' + (pt[1] - 74) + ') scale(.55)">' + LJ.Journeyart.dest(i + 1).replace('<svg class="lj-dest" viewBox="0 0 240 196" aria-hidden="true">', '<svg width="240" height="196" viewBox="0 0 240 196">') + '</g>';
    });
    // meta: cumbre con bandera
    svg += '<g transform="translate(' + FM.goal[0] + ' ' + FM.goal[1] + ')"><path d="M-30 22 L0 -6 L30 22Z" fill="#9EB5E2"/><path d="M-12 22 L0 -6 L12 22Z" fill="#C9D7F2"/><path d="M0 -6 V-44" stroke="#001E62" stroke-width="3" stroke-linecap="round"/><path class="lj-fmap__flag" d="M0 -44 L24 -36 L0 -28Z" fill="' + (J.state.completedAt ? '#FFD23F' : '#FF6F73') + '"/></g></svg>';

    var html = '<div class="lj-fmap__scroll"><div class="lj-fmap" id="ljMap">' + svg;
    // pines y tarjetas de cada destino (HTML encima del lienzo)
    stages.forEach(function (s, i) {
      var sp = J.stageProgress(s), sn = stageNar(s.ref), pt = FM.dest[i];
      var st = sp.total && sp.done === sp.total ? 'done' : (sp.done ? 'current' : 'todo');
      if (st === 'current' || (st === 'todo' && !cur)) cur = cur || i + 1;
      var status = st === 'done' ? I('check') + 'Aterrizado' : (st === 'current' ? 'En vuelo · ' + sp.pct + ' %' : 'Por despegar');
      var inStage = J.idx.lessons.filter(function (l) { return l.stage === s; });
      var target = inStage.filter(function (l) { return J.isLessonUnlocked(l.ref.id) && !J.isLessonDone(l.ref.id); })[0] || (st === 'done' ? inStage[0] : null);
      var tagOpen = target ? '<a class="lj-fmap__pin is-' + st + (FM.labelUp[i] ? ' is-up' : '') + '" href="#/leccion/' + esc(target.ref.id) + '"' : '<span class="lj-fmap__pin is-' + st + (FM.labelUp[i] ? ' is-up' : '') + '"';
      html += tagOpen + ' style="left:' + (pt[0] / 10) + '%;top:' + (pt[1] / 3.8) + '%;--c:' + s.ref.color + '" aria-label="Destino ' + s.ref.number + ': ' + esc(sn.nick || s.ref.title) + ' (' + (st === 'done' ? 'aterrizado' : st === 'current' ? 'en vuelo' : 'por despegar') + ')">' +
        '<span class="lj-fmap__marker"><span>' + (st === 'done' ? I('check') : s.ref.number) + '</span></span>' +
        '<span class="lj-fmap__tag"><b>Destino ' + s.ref.number + '</b><strong>' + esc(sn.nick || s.ref.title) + '</strong><em>' + status + '</em></span>' + (target ? '</a>' : '</span>');
    });
    html += '<span class="lj-fmap__lbl lj-fmap__lbl--start" style="left:' + (FM.start[0] / 10) + '%;top:' + (FM.start[1] / 3.8) + '%">Despegue</span>' +
      '<span class="lj-fmap__lbl lj-fmap__lbl--goal' + (J.state.completedAt ? ' is-done' : '') + '" style="left:' + (FM.goal[0] / 10) + '%;top:' + (FM.goal[1] / 3.8) + '%">Meta</span>' +
      '<div class="lj-fmap__plane" id="ljPlane">' + LJ.Rumbo.svg(J.state.completedAt ? 'celebra' : 'vuela', { label: 'RUMBO: tu posición en el viaje' }) + '</div>';
    return html + '</div></div><ul class="lj-fmap__legend"><li class="is-done"><i></i>Tramo recorrido</li><li><i></i>Por recorrer</li><li class="is-plane"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" fill="currentColor" transform="rotate(90 12 12)"/></svg>RUMBO marca dónde vas</li><li class="lj-fmap__swipe">Desliza para ver todo el mapa →</li></ul>';
  }
  function layoutTripMap() {
    var map = document.getElementById('ljMap'); if (!map) return;
    var legs = map.querySelectorAll('.lj-fmap__done'), plane = document.getElementById('ljPlane');
    var at = null;
    legs.forEach(function (leg) {
      var pct = +leg.getAttribute('data-pct');
      requestAnimationFrame(function () { requestAnimationFrame(function () { leg.style.strokeDashoffset = String(100 - pct); }); });
      if (at === null && pct < 100) at = { leg: leg, pct: pct };
    });
    if (!plane) return;
    var pt;
    if (at === null) pt = { x: 940, y: 262 };
    else { var L = at.leg.getTotalLength(); pt = at.leg.getPointAtLength(L * Math.max(0.04, at.pct / 100)); }
    plane.style.left = (pt.x / 10) + '%'; plane.style.top = (pt.y / 3.8) + '%';
    // en móvil, desplaza el mapa para que RUMBO quede a la vista
    var sc = map.parentNode; if (sc && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = Math.max(0, pt.x / 1000 * sc.scrollWidth - sc.clientWidth / 2);
  }
  function layoutMap() {
    if (NAR()) return layoutTripMap();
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
    var target = J.state.completedAt ? 100 : Math.min(100, frac);
    var planeAt = J.state.completedAt ? 96 : target;
    fill.style.strokeDasharray = '100'; fill.style.strokeDashoffset = '100';
    var plane = document.getElementById('ljPlane');
    if (plane) { var pp = road.getPointAtLength(L * Math.max(0.02, Math.min(1, planeAt / 100))); plane.style.left = (pp.x / 1000 * 100) + '%'; plane.style.top = (pp.y / 220 * box.height) + 'px'; }
    requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.strokeDashoffset = String(100 - target); }); });
  }

  function viewDashboard() {
    var p = J.progress(), next = J.nextLesson(), c = J.course;
    var allDone = p.total > 0 && p.done === p.total;
    var stagesDone = J.idx.stages.filter(function (s) { var sp = J.stageProgress(s); return !sp.comingSoon && sp.total && sp.done === sp.total; }).length;
    var badges = (c.badges || []).map(function (b) { var got = J.badgeAt(b.id);
      if (NAR()) { var st = J.idx.stages.filter(function (s) { return s.ref.badge === b.id; })[0]; return '<li class="lj-badge lj-badge--medal' + (got ? ' is-got' : '') + '" title="' + esc(b.description) + '">' + LJ.Journeyart.medal(b, st ? st.ref.color : null, !!got) + '<p>' + esc(b.name) + '</p>' + (b.competence ? '<small>' + esc(b.competence) + '</small>' : '') + '</li>'; }
      return '<li class="lj-badge' + (got ? ' is-got' : '') + '" title="' + esc(b.description) + '"><span>' + I(got ? b.icon : 'lock') + '</span><p>' + esc(b.name) + '</p></li>'; }).join('');
    var quizzes = [];
    J.idx.lessons.forEach(function (l) { l.ref.blocks.forEach(function (b) { if (b.type === 'quiz') quizzes.push({ b: b, l: l }); }); });
    var qhtml = quizzes.map(function (q) {
      var r = J.quizRecord(q.b.id) || {}, tries = (r.attempts || []).length, st = quizStatus(q.b, r);
      return '<li class="is-' + st.cls + '"><span class="lj-qdot">' + I(st.icon) + '</span><span>' + (NAR() ? 'Desafío · ' + esc(modNick(q.l.module.ref)) : 'Módulo ' + q.l.module.ref.number) +
        (tries ? '<small>' + tries + ' intento' + (tries > 1 ? 's' : '') + ' · mejor ' + (r.best || 0) + ' %</small>' : '') + '</span><b>' + st.label + '</b></li>';
    }).join('');
    J.idx.modules.forEach(function (m) { if (m.ref.comingSoon) qhtml += '<li class="is-soon"><span class="lj-qdot">' + I('construction') + '</span><span>Módulo ' + m.ref.number + '</span><b>Próximamente</b></li>'; });

    app.innerHTML = header('inicio') +
      '<main class="lj-dash lj-wrap">' +
      (NAR() ? dashHello(p, next, allDone) :
      '<section class="lj-dash__hello lj-rise"><div><p class="lj-eyebrow">' + esc(c.organization.name) + ' · ' + esc(c.shortTitle) + '</p><h1 class="lj-h1">Hola, ' + esc(firstName()) + '.</h1><p class="lj-lead">' + (p.done ? (p.pct === 100 ? '¡Completaste todo el contenido publicado!' : 'Vas muy bien. Tu próxima estación te espera.') : 'Tu viaje está a punto de comenzar.') + '</p>' + complianceChip() + '</div>') +
      '<button class="lj-btn lj-btn--primary lj-btn--lg" id="ljContinue">' + I(allDone ? 'refresh' : 'play') + '<span>' + (allDone ? (NAR() ? 'Repasar mi viaje' : 'Repasar mi recorrido') : (NAR() ? (p.done ? 'Continuar mi viaje' : '¡Despeguemos!') : 'Continuar mi recorrido')) + '</span></button></section>' +
      reinforcementCard() +
      (NAR() ? '<section class="lj-card-s lj-rise lj-fmapcard" style="--d:.05s"><div class="lj-row"><div><p class="lj-eyebrow">Carta de navegación</p><h2 class="lj-h3">Tu mapa de viaje</h2></div><div class="lj-fmap__tools">' + (LJ.Sound && LJ.Sound.supported ? LJ.Sound.musicButton() : '') + '<span class="lj-fmap__count"><b>' + p.done + '</b> de ' + p.total + ' paradas completadas</span></div></div>' + tripMap() + '</section>' : '<section class="lj-card-s lj-rise" style="--d:.05s"><div class="lj-row"><h2 class="lj-h3">Tu mapa de viaje</h2><span class="lj-muted">' + p.done + ' de ' + p.total + ' actividades completadas</span></div>' + journeyMap() + '</section>') +
      (NAR() ? '<section class="lj-rise" style="--d:.08s"><h2 class="lj-h3 lj-dests__h">Tu plan de vuelo</h2>' + destinationCards() + '</section>' : '') +
      '<section class="lj-stats">' +
      stat('lj-stat--accent', '<div class="lj-ring lj-ring--sm" style="--p:' + p.pct + '"><span>' + p.pct + '%</span></div>', 'Avance de la ruta', p.done + ' / ' + p.total + ' actividades', 0) +
      stat('', '<span class="lj-stat__big">' + stagesDone + '<small>/' + c.stages.length + '</small></span>', NAR() ? 'Destinos alcanzados' : 'Etapas completadas', NAR() ? 'Cada destino otorga una insignia' : 'Cada etapa otorga una insignia', 1) +
      stat('', '<span class="lj-stat__icon">' + I('book') + '</span>', NAR() ? 'Escala actual' : 'Módulo actual', allDone ? (NAR() ? 'Todas las escalas completadas' : 'Contenido publicado completado') : (NAR() ? esc(modNick(next.module.ref)) : 'Módulo ' + next.module.ref.number) + ' · ' + esc(next.module.ref.experience), 2) +
      stat('', '<span class="lj-stat__icon">' + I(allDone ? 'construction' : 'arrowRight') + '</span>', 'Próxima actividad', allDone ? (J.hasComingSoon() ? 'Nuevos módulos en preparación' : 'Recorrido finalizado') : esc(next.ref.title), 3) +
      '</section>' +
      '<section class="lj-two">' +
      '<div class="lj-card-s lj-rise" style="--d:.15s"><h2 class="lj-h3">Insignias</h2><ul class="lj-badges">' + badges + '</ul></div>' +
      (NAR() ? challengeLog(quizzes) : '<div class="lj-card-s lj-rise" style="--d:.2s"><h2 class="lj-h3">Evaluaciones</h2><ul class="lj-qlist">' + qhtml + '</ul></div>') +
      '</section></main>' + gecaFoot();
    bindShell();
    document.getElementById('ljContinue').onclick = function () { go(allDone ? '#/leccion/' + J.idx.lessons[0].ref.id : startHash()); };
    layoutMap();
    window.onresize = layoutMap;
    function stat(cls, visual, label, value, i) { return '<div class="lj-stat ' + cls + ' lj-rise" style="--d:' + (0.08 + i * 0.04) + 's">' + visual + '<div><p class="lj-stat__label">' + label + '</p><p class="lj-stat__value">' + value + '</p></div></div>'; }
  }

  function dashHello(p, next, allDone) {
    var n = NAR(), d = n.dashboard || {}, say, pose;
    if (allDone) { say = esc(d.done); pose = 'felicita'; }
    else if (!p.done) { say = esc(d.start); pose = 'saluda'; }
    else { var sn = stageNar(next.stage.ref); say = esc(d.going).replace('{destino}', '<b>' + esc((sn.nick || 'Etapa ' + next.stage.ref.number)) + '</b> (' + esc(modNick(next.module.ref)) + ')').replace('{actividad}', '<b>' + esc(next.ref.title) + '</b>'); pose = 'explora'; }
    return '<section class="lj-dash__hello lj-dash__hello--trip lj-rise"><div class="lj-dash__hellocopy"><p class="lj-eyebrow">' + esc(n.title) + ' · ' + esc(J.course.organization.name) + '</p>' +
      '<h1 class="lj-h1">Hola, ' + esc(firstName()) + '.</h1>' + complianceChip() + '</div>' + rumboSay(pose, say, J.course.guide.role, 'rb-say--dash');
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
      : 'Tienes una ruta de refuerzo activa: repasa la guía con todos los contenidos y presenta la evaluación integral (80 %, 2 intentos).';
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

  /* ---------- bitácora de desafíos (cursos con narrativa) ---------- */
  function challengeLog(quizzes) {
    var ok = 0;
    var items = quizzes.map(function (q, k) {
      var b = q.b, r = J.quizRecord(b.id) || {}, att = r.attempts || [], st = quizStatus(b, r);
      var set = b.settings || {}, max = set.maxAttempts || 0, pass = set.passingScore;
      var open = J.isLessonUnlocked(q.l.ref.id), last = k === quizzes.length - 1;
      var state = st.cls === 'todo' && !open ? 'locked' : st.cls;
      if (state === 'ok') ok++;
      var rf = J.state.reinforcement, rfs = state === 'ko' && rf ? rf.status : null;
      var label = { locked: 'Aún no llegas', todo: 'Listo para despegar', open: 'En curso', ok: 'Superado', warn: 'Un intento más', ko: rfs === 'aprobado' ? 'Superado por refuerzo' : (rfs === 'no_aprobado' ? 'No aprobado' : 'Refuerzo activo') }[state];
      var icon = { locked: 'lock', todo: 'play', open: 'refresh', ok: 'check', warn: 'refresh', ko: 'book' }[state];
      var href = '#/leccion/' + esc(q.l.ref.id), act = '';
      if (state === 'todo') act = '<a class="lj-chk__go" href="' + href + '">Presentar ' + I('arrowRight') + '</a>';
      else if (state === 'open') act = '<a class="lj-chk__go" href="' + href + '">Continuar ' + I('arrowRight') + '</a>';
      else if (state === 'warn') act = '<a class="lj-chk__go" href="' + href + '">Reintentar ' + I('arrowRight') + '</a>';
      else if (state === 'ko') act = '<a class="lj-chk__go lj-chk__go--soft" href="#/refuerzo">' + (rfs === 'aprobado' || rfs === 'no_aprobado' ? 'Ver mi refuerzo' : 'Ir a mi refuerzo') + ' ' + I('arrowRight') + '</a>';
      else if (state === 'ok') act = '<a class="lj-chk__go lj-chk__go--soft" href="' + href + '">Repasar</a>';
      var dots = ''; for (var d = 0; d < max; d++) { var a = att[d]; dots += '<i class="' + (a ? (a.passed ? 'is-ok' : 'is-ko') : (r.open && d === att.length ? 'is-open' : '')) + '" title="Intento ' + (d + 1) + (a ? ': ' + a.score + ' %' : '') + '"></i>'; }
      var bar = att.length ? '<div class="lj-chk__score" title="Mejor resultado ' + (r.best || 0) + ' %"><span style="--w:' + (r.best || 0) + '%"></span>' + (pass != null ? '<em style="--p:' + pass + '%"></em>' : '') + '</div><b class="lj-chk__best">' + (r.best || 0) + ' %</b>' : '';
      return '<li class="lj-chk__item is-' + state + (rfs === 'aprobado' ? ' is-rfok' : '') + '" style="--c:' + q.l.stage.ref.color + '">' +
        '<span class="lj-chk__gate"><small>' + (last ? 'Final' : 'Escala') + '</small><b>' + (last ? I('flag') : q.l.module.ref.number) + '</b></span>' +
        '<div class="lj-chk__main"><p class="lj-chk__t">' + esc(q.l.module.ref.experience) + '</p>' +
          '<p class="lj-chk__meta"><span>' + b.questions.length + ' preguntas</span>' + (pass != null ? '<span>Meta ' + pass + ' %</span>' : '') + (max ? '<span class="lj-chk__dots" aria-label="' + att.length + ' de ' + max + ' intentos usados">' + dots + '</span>' : '') + '</p>' +
          (bar ? '<div class="lj-chk__res">' + bar + '</div>' : '') + '</div>' +
        '<div class="lj-chk__side"><span class="lj-chk__pill">' + I(icon) + label + '</span>' + act + '</div></li>';
    }).join('');
    var seg = quizzes.map(function (q) { var r = J.quizRecord(q.b.id) || {}; var c = quizStatus(q.b, r).cls; return '<i class="is-' + c + '"></i>'; }).join('');
    return '<div class="lj-card-s lj-rise lj-chkcard" style="--d:.2s"><div class="lj-chk__head"><div><p class="lj-eyebrow">Bitácora de vuelo</p><h2 class="lj-h3">Desafíos</h2></div>' +
      '<div class="lj-chk__sum"><span><b>' + ok + '</b> de ' + quizzes.length + ' superados</span><span class="lj-chk__segs" aria-hidden="true">' + seg + '</span></div></div>' +
      (function () { var st0 = (quizzes[0] && quizzes[0].b.settings) || {}; return st0.passingScore != null ? '<p class="lj-chk__intro">' + I('award') + 'Cada escala cierra con un desafío. La meta es ' + st0.passingScore + ' %' + (st0.maxAttempts ? ' y tienes ' + st0.maxAttempts + ' intento' + (st0.maxAttempts > 1 ? 's' : '') : '') + (J.course.reinforcement ? '; si no lo logras, se activa tu ruta de refuerzo.' : '.') + '</p>' : ''; })() +
      '<ol class="lj-chk">' + items + '</ol></div>';
  }

  /* ---------- línea de tiempo (mapa del recorrido) ---------- */
  function timeline(currentId) {
    var html = '<nav class="lj-tl" aria-label="Mapa del recorrido">';
    J.idx.stages.forEach(function (s) {
      var sp = J.stageProgress(s);
      var sDone = !sp.comingSoon && sp.total && sp.done === sp.total;
      html += '<section class="lj-tl__stage' + (sDone ? ' is-done' : '') + '" style="--c:' + s.ref.color + ';--sink:' + s.ref.ink + ';--fill:' + sp.pct + '%">' +
        '<header class="lj-tl__head"><span class="lj-tl__badge">' + I(sDone ? 'check' : s.ref.icon) + '</span><div><p class="lj-tl__n">' + (NAR() ? 'Destino ' + s.ref.number : 'Etapa ' + s.ref.number) + (sp.total ? ' · ' + sp.pct + '%' : '') + '</p><p class="lj-tl__t">' + esc(NAR() ? (stageNar(s.ref).nick || s.ref.title) : s.ref.title) + '</p></div></header>';
      s.modules.forEach(function (m) {
        html += '<div class="lj-tl__mod"><p class="lj-tl__mt">' + (NAR() ? esc(modNick(m.ref)) : 'Módulo ' + m.ref.number) + ' · ' + esc(m.ref.experience) + '</p>';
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

  /* ---------- "Mi ruta" del viaje: línea de tiempo vertical (cursos con narrativa) ---------- */
  var CHEV = '<svg class="lj-ts__chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function tripTimeline(currentId) {
    var cur = J.idx.byId[currentId], p = J.progress();
    var html = '<nav class="lj-ts" aria-label="Mapa del recorrido"><div class="lj-ts__sum"><span>' + p.done + ' de ' + p.total + ' actividades</span><i style="--w:' + (p.total ? Math.round(p.done * 100 / p.total) : 0) + '%"></i></div><ol class="lj-ts__stages">';
    if (boardingOn()) {
      var bd = isBoarded(), bHere = currentId === 'embarque';
      html += '<li class="lj-ts__stage lj-ts__board ' + (bd ? 'is-done' : 'is-current') + (bHere ? ' is-here' : '') + '"><a class="lj-ts__head" href="#/embarque"' + (bHere ? ' aria-current="step"' : '') + '><span class="lj-ts__dot">' + (bd ? I('check') : I('flag')) + '</span>' +
        '<span class="lj-ts__txt"><b>Antes de despegar</b><strong>' + esc(NAR().boarding.nick || 'Sala de embarque') + '</strong><small>' + esc(NAR().boarding.sub || 'Bienvenida y reglas del juego') + '</small></span></a></li>';
    }
    J.idx.stages.forEach(function (s) {
      var sp = J.stageProgress(s), sn = stageNar(s.ref);
      var sDone = !sp.comingSoon && sp.total && sp.done === sp.total;
      var here = cur && cur.stage && cur.stage.ref === s.ref;
      var st = sDone ? 'is-done' : (here ? 'is-current' : (sp.done ? 'is-going' : 'is-todo'));
      html += '<li class="lj-ts__stage ' + st + '" style="--c:' + s.ref.color + '"><details' + (here ? ' open' : '') + '>' +
        '<summary class="lj-ts__head"><span class="lj-ts__dot">' + (sDone ? I('check') : '') + '</span>' +
        '<span class="lj-ts__txt"><b>Destino ' + s.ref.number + (sp.total ? ' · ' + sp.pct + ' %' : '') + '</b><strong>' + esc(sn.nick || s.ref.title) + '</strong><small>' + esc(s.ref.title) + '</small></span>' + CHEV + '</summary><ul class="lj-ts__mods">';
      s.modules.forEach(function (m) {
        var mp = J.moduleProgress(m), mDone = mp.total && mp.done === mp.total, mHere = cur && cur.module && cur.module.ref === m.ref;
        html += '<li class="lj-ts__mod' + (mHere ? ' is-current' : '') + (mDone ? ' is-done' : '') + '"><details' + (mHere ? ' open' : '') + '>' +
          '<summary><span class="lj-ts__mdot">' + I(mDone ? 'check' : (mHere ? 'play' : (mp.done ? 'play' : 'map'))) + '</span><span class="lj-ts__mtxt"><b>' + esc(modNick(m.ref)) + '</b><span>' + esc(m.ref.experience) + '</span></span>' + CHEV + '</summary>';
        if (m.ref.comingSoon) { html += '<p class="lj-ts__soon">Próximamente</p></details></li>'; return; }
        html += '<ol class="lj-ts__lessons">';
        m.lessonIds.forEach(function (id) {
          var l = J.idx.byId[id], done = J.isLessonDone(id), open = J.isLessonUnlocked(id), isCur = id === currentId;
          var cls = done ? 'is-done' : (open ? 'is-open' : 'is-locked');
          var icon = done ? 'check' : (open ? (l.ref.kind === 'quiz' ? 'award' : (l.ref.kind === 'resource' ? 'download' : 'play')) : 'lock');
          html += '<li class="lj-ts__l ' + cls + (isCur ? ' is-current' : '') + '">' + (open ? '<a href="#/leccion/' + id + '"' + (isCur ? ' aria-current="step"' : '') + '>' : '<span aria-disabled="true">') +
            '<span class="lj-ts__ln">' + I(icon) + '</span><span class="lj-ts__lt">' + esc(l.ref.title) + '</span>' + (open ? '</a>' : '</span>') + '</li>';
        });
        html += '</ol></details></li>';
      });
      html += '</ul></details></li>';
    });
    html += '<li class="lj-ts__stage lj-ts__goal' + (J.state.completedAt ? ' is-done' : '') + '"><div class="lj-ts__head"><span class="lj-ts__dot">' + I('flag') + '</span><span class="lj-ts__txt"><b>Meta</b><strong>' + esc(goalName()) + '</strong></span></div></li>';
    return html + '</ol><div class="lj-ts__deco" aria-hidden="true"></div></nav>';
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
    var boarding = !!(NAR() && LJ.Boarding && l.index === 0 && l.ref.kind === 'intro');

    app.innerHTML = header() +
      '<div class="lj-learn" style="--c:' + s.ref.color + ';--sink:' + s.ref.ink + '">' +
      '<aside class="lj-learn__side' + (NAR() ? ' lj-learn__side--trip' : '') + '" id="ljSide"><div class="lj-learn__sidehead"><p class="lj-h3">Mi ruta</p><button class="lj-icon-btn" id="ljCloseSide" aria-label="Cerrar mapa">' + I('x') + '</button></div>' + (NAR() ? tripTimeline(id) : timeline(id)) + '</aside>' +
      '<main class="lj-learn__main" id="ljMain" tabindex="-1">' +
      '<div class="lj-crumbs"><button class="lj-chipbtn" id="ljOpenSide">' + I('map') + '<span>Mi ruta</span></button><span class="lj-crumbs__stage">' + (NAR() ? 'Destino ' + s.ref.number + ' · ' + esc(stageNar(s.ref).nick || '') : 'Etapa ' + s.ref.number) + '</span><span>' + I('arrowRight') + '</span><span>' + (NAR() ? esc(modNick(m.ref)) + ' · ' + esc(m.ref.experience) : 'Módulo ' + m.ref.number + ' · ' + esc(m.ref.title)) + '</span></div>' +
      '<div class="lj-lessonbar"><div class="lj-lessonbar__dots" aria-label="Actividad ' + (pos + 1) + ' de ' + m.lessonIds.length + ' del módulo">' +
      m.lessonIds.map(function (x, k) { return '<span class="' + (J.isLessonDone(x) ? 'is-done' : '') + (x === id ? ' is-current' : '') + '"></span>'; }).join('') +
      '</div><span class="lj-muted">Actividad ' + (pos + 1) + ' de ' + m.lessonIds.length + (l.ref.minutes ? ' · ' + I('clock') + l.ref.minutes + ' min' : '') + '</span></div>' +
      (pos === 0 ? '<p class="lj-modobj">' + I('target') + '<span><b>Objetivo del módulo:</b> ' + esc(m.ref.objective) + '</span></p>' : '') +
      (boarding || (NAR() && LJ.Scene && l.ref.kind === 'intro' && (l.ref.blocks || []).some(function (b) { return b.type === 'intro'; })) ? '' : lessonGuide(l, s, m, pos)) +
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
    var sceneSpec = (!boarding && NAR() && LJ.Scene && l.ref.kind === 'intro') ? LJ.Scene.fromLesson(l.ref, m.ref, { calm: l.ref.tone === 'sensible', closing: l.ref.rumbo && l.ref.rumbo.say, dests: m === J.idx.modules[J.idx.modules.length - 1] ? J.idx.stages.map(function (st) { return { nick: stageNar(st.ref).nick || st.ref.title, color: st.ref.color }; }) : null }) : null;
    if (sceneSpec) { var snode = LJ.Scene.render(sceneSpec); snode.classList.add('lj-rise', 'lj-block'); wrap.appendChild(snode); }
    if (boarding) {
      var nStages = J.idx.stages.map(function (st, k) { var sp = J.stageProgress(st); return { code: 'D0' + (k + 1), nick: stageNar(st.ref).nick || st.ref.title, color: st.ref.color, state: sp.total && sp.done === sp.total ? 'done' : (sp.done || k === 0 ? 'current' : 'todo') }; });
      var bnode = LJ.Boarding.render(l.ref, { name: (session && session.name) || firstName(), flight: J.course.shortTitle, stages: nStages, escalas: J.idx.modules.length, courseId: J.course.id });
      bnode.classList.add('lj-rise'); wrap.appendChild(bnode);
    }
    (boarding ? [] : l.ref.blocks).forEach(function (b, i) {
      if (sceneSpec && b.type === 'intro') return;
      var key = J.blockKey(id, b, i);
      var ctx = {
        journey: J, course: J.course, lessonId: id, key: key, state: J.getBlock(key), tone: l.ref.tone,
        save: function (data, done) { J.setBlock(key, { data: data, done: !!done || !!(J.getBlock(key) || {}).done }); if (ready) { refreshFoot(); refreshSide(); } },
        notify: function () { if (ready) { refreshFoot(); refreshSide(); } }
      };
      var node = B.render(b, ctx);
      node.style.setProperty('--d', (i * 0.06) + 's');
      node.classList.add('lj-rise');
      wrap.appendChild(node);
    });

    if (NAR() && LJ.TripBlocks && !boarding) LJ.TripBlocks.enhance(wrap, { tone: l.ref.tone, riskOrder: (function () { var o = []; J.idx.lessons.some(function (x) { return x.ref.blocks.some(function (b) { if (b.type === 'riskgrid') { o = b.items.map(function (it) { return it.name; }); return true; } return false; }); }); return o; })() });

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
      var tl = side.querySelector('.lj-tl, .lj-ts'); if (tl) { var wasOpen = [].map.call(tl.querySelectorAll('details'), function (d) { return d.open; }); tl.outerHTML = NAR() ? tripTimeline(id) : timeline(id); var now = side.querySelectorAll('.lj-ts details'); if (now.length === wasOpen.length) [].forEach.call(now, function (d, k) { d.open = wasOpen[k]; }); }
      var p = J.progress();
      var mb = document.querySelector('.lj-minibar span'); if (mb) mb.style.width = p.pct + '%';
      var mt = document.querySelector('.lj-coursebar__progress > span'); if (mt) mt.textContent = p.pct + '%';
    }
    ready = true;
    refreshFoot();
    if (NAR()) LJ.Copilot.mount(document.getElementById('ljMain'), { pose: l.ref.tone === 'sensible' ? 'explica' : 'anima', help: l.ref.help,
      where: 'Destino ' + s.ref.number + ' · ' + esc(stageNar(s.ref).nick || s.ref.title) + ' — ' + esc(modNick(m.ref)) + ', actividad ' + (pos + 1) + ' de ' + m.lessonIds.length });
    btn.onclick = function () {
      if (btn.disabled) return;
      btn.disabled = true; var label = btn.innerHTML; btn.innerHTML = '<span>Guardando…</span>';
      J.completeLesson(id).then(function (ev) {
        if (!ev) { btn.innerHTML = label; refreshFoot(); return; }
        var after = function () { if (next) go('#/leccion/' + next.ref.id); else go('#/inicio'); };
        if (ev.stage) celebrateStage(ev, after);
        else if (ev.module) celebrateModule(ev.module, after);
        else if (pos === m.lessonIds.length - 1 && certReminder(s, !next, after)) return;   // módulo ya completado: vuelve a ofrecer el certificado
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

  /* RUMBO al inicio de la lección: aterrizaje en un nuevo destino o mensaje de la lección */
  function lessonGuide(l, s, m, pos) {
    if (!NAR()) return '';
    var firstOfStage = s.modules[0].ref.id === m.ref.id && pos === 0, sn = stageNar(s.ref);
    if (firstOfStage && sn.arrive) {
      return '<section class="lj-arrive lj-rise" style="--c:' + s.ref.color + '"><div class="lj-arrive__art">' + LJ.Journeyart.dest(stageIdx(s.ref) + 1) + '</div>' +
        '<div class="lj-arrive__copy"><p class="lj-arrive__n">' + I('flag') + 'Destino ' + s.ref.number + ' de ' + J.idx.stages.length + '</p><h2 class="lj-arrive__t">' + esc(sn.nick) + '</h2><p class="lj-arrive__off">' + esc(s.ref.title) + '</p></div>' +
        '<div class="lj-arrive__pilot">' + rumboSay(sn.pose || 'aterriza', esc(sn.arrive) + (l.ref.rumbo ? '<p>' + esc(l.ref.rumbo.say) + '</p>' : ''), 'Aterrizamos') + '</div></section>';
    }
    return l.ref.rumbo ? '<div class="lj-lessonguide lj-rise">' + rumboSay(l.ref.rumbo.pose, esc(l.ref.rumbo.say), l.ref.tone === 'sensible' ? null : J.course.guide.role) + '</div>' : '';
  }

  /* ---------- logros y recursos ---------- */
  function viewAchievements() {
    var c = J.course;
    var res = [];
    J.idx.lessons.forEach(function (l) { l.ref.blocks.forEach(function (b) { if (b.type === 'infographic') res.push({ b: b, l: l }); }); });
    app.innerHTML = header('logros') + '<main class="lj-wrap lj-ach">' +
      '<section class="lj-rise"><p class="lj-eyebrow">Tus logros</p><h1 class="lj-h1">Insignias del recorrido</h1><p class="lj-lead">Cada etapa completada desbloquea una insignia. Avanza a tu ritmo: aquí no se premia la velocidad.</p>' +
      '<ul class="lj-badges lj-badges--big">' + (c.badges || []).map(function (b) { var got = J.badgeAt(b.id);
        var st = J.idx.stages.filter(function (s) { return s.ref.badge === b.id; })[0];
        var vis = NAR() ? LJ.Journeyart.medal(b, st ? st.ref.color : null, !!got, 'lg') : '<span>' + I(got ? b.icon : 'lock') + '</span>';
        return '<li class="lj-badge' + (NAR() ? ' lj-badge--medal' : '') + (got ? ' is-got' : '') + '">' + vis + '<p>' + esc(b.name) + '</p>' + (NAR() && b.competence ? '<p class="lj-badge__comp">' + esc(b.competence) + '</p>' : '') + '<small>' + esc(NAR() && st && stageNar(st.ref).badgeStory ? stageNar(st.ref).badgeStory : b.description) + (got ? '<br><b>Obtenida el ' + new Date(got).toLocaleDateString('es-CO') + '</b>' : '') + '</small></li>'; }).join('') + '</ul></section>' +
      (certOn() ? '<section class="lj-rise lj-certsec" style="--d:.05s"><h2 class="lj-h2">Mis certificados</h2><p class="lj-muted">Cada destino aprobado suma un certificado a tu pasaporte. Descárgalo en PDF o como imagen.</p><ul class="lj-certs">' + LJ.Cert.list(J).map(function (it) { return LJ.Cert.card(J, it); }).join('') + '</ul></section>' : '') +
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
    m.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); if (e.key === 'Tab') { var f = [].slice.call(m.querySelectorAll('button,a[href]')), k = f.indexOf(document.activeElement); e.preventDefault(); f[(k + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); } });
    if (certOn()) LJ.Cert.bind(m, J, certOpts());
  }
  function celebrateModule(mod, after) {
    LJ.confetti();
    if (NAR() && LJ.Sound && LJ.Sound.announce) LJ.Sound.announce();   // aviso de aeropuerto al cerrar una escala
    if (NAR()) {
      var msgs = NAR().moduleDone || [], k = (mod.number - 1) % (msgs.length || 1);
      modal('<div class="lj-modal__pilot">' + LJ.Rumbo.svg('celebra') + '</div><p class="lj-eyebrow">' + esc(modNick(mod)) + ' completada</p><h2 class="lj-h2" id="ljModalT">' + esc(mod.experience) + '</h2><p>' + esc(msgs[k] || '¡Escala completada!') + '</p><button class="lj-btn lj-btn--primary" data-close>Seguir el viaje ' + I('arrowRight') + '</button>', after);
      return;
    }
    modal('<span class="lj-modal__icon">' + I('sparkle') + '</span><p class="lj-eyebrow">Módulo ' + mod.number + ' completado</p><h2 class="lj-h2" id="ljModalT">' + esc(mod.experience) + '</h2><p>Completaste todas las actividades de este módulo. ¡Sigue avanzando en tu recorrido!</p><button class="lj-btn lj-btn--primary" data-close>Continuar ' + I('arrowRight') + '</button>', after);
  }
  function celebrateStage(ev, after) {
    LJ.confetti();
    if (NAR() && LJ.Sound) LJ.Sound.plane();
    // música del destino: solo si la persona obtuvo su certificado
    var withCert = certOn() && (certFor(ev.stage.id) || {}).ready;
    if (withCert && LJ.Sound && LJ.Sound.celebrate) { LJ.Sound.celebrate(); var prevAfter = after; after = function () { LJ.Sound.endCelebrate(); if (prevAfter) prevAfter(); }; }
    var nextStage = J.idx.stages[J.idx.stages.findIndex(function (s) { return s.ref.id === ev.stage.id; }) + 1];
    if (NAR()) {
      var sn = stageNar(ev.stage), nn = nextStage ? stageNar(nextStage.ref) : null, fin = NAR().finale || {};
      modal('<div class="lj-modal__award">' + LJ.Journeyart.medal(ev.badge, ev.stage.color, true, 'xl') + '<div class="lj-modal__pilot lj-modal__pilot--side">' + LJ.Rumbo.svg(nextStage ? 'celebra' : 'felicita') + '</div></div>' +
        '<p class="lj-eyebrow">' + (nextStage ? '¡Destino ' + ev.stage.number + ' superado!' : esc(fin.title || '¡Llegamos a la meta!')) + '</p>' +
        '<h2 class="lj-h2" id="ljModalT">' + (ev.badge ? esc(ev.badge.name) : esc(ev.stage.title)) + '</h2>' +
        '<p>' + esc(sn.badgeStory || (ev.badge ? ev.badge.description : '')) + '</p>' +
        (function () {
          if (!certOn()) return '';
          var ct = certFor(ev.stage.id), fc = !nextStage && certFor('final'), out = '';
          if (ct && ct.ready) out += '<button type="button" class="lj-btn lj-btn--ghost" data-cert="' + ev.stage.id + '">' + I('award') + '<span>Ver mi certificado del destino ' + ev.stage.number + '</span></button>';
          if (fc && fc.ready) out += '<button type="button" class="lj-btn lj-btn--ghost" data-cert="final">' + I('award') + '<span>Certificado de la travesía</span></button>';
          if (ct && !ct.ready) return '<p class="lj-muted lj-cert-note">' + I('info') + ' ' + esc(ct.reason) + '</p>';
          return out ? '<div class="lj-cert-cta">' + out + '</div>' : '';
        })() +
        (nextStage ? '<div class="lj-nextdest">' + LJ.Rumbo.svg('vuela', { cls: 'lj-nextdest__plane' }) + '<p><small>Próximo destino</small><b>Destino ' + nextStage.ref.number + ' · ' + esc(nn.nick || nextStage.ref.title) + '</b></p></div>' : '<p class="lj-finale">' + esc(fin.say || '') + '</p>') +
        '<button class="lj-btn lj-btn--primary" data-close>' + (nextStage ? '¡Despeguemos! ' : 'Ver mi viaje ') + I('arrowRight') + '</button>', after);
      return;
    }
    modal('<div class="lj-medal" style="--c:' + ev.stage.color + '">' + I(ev.badge ? ev.badge.icon : 'award') + '</div>' +
      '<p class="lj-eyebrow">¡Etapa ' + ev.stage.number + ' superada!</p><h2 class="lj-h2" id="ljModalT">' + (ev.badge ? esc(ev.badge.name) : esc(ev.stage.title)) + '</h2>' +
      '<p>' + (ev.badge ? esc(ev.badge.description) : '') + '</p>' +
      (nextStage ? '<p class="lj-muted">Siguiente estación: <b>Etapa ' + nextStage.ref.number + ' · ' + esc(nextStage.ref.title) + '</b></p>' : '') +
      '<button class="lj-btn lj-btn--primary" data-close>' + (nextStage ? 'Ir a la siguiente etapa' : 'Ver mi recorrido') + ' ' + I('arrowRight') + '</button>', after);
  }
  /* Destino ya completado: al cerrar de nuevo un módulo se vuelve a ofrecer el certificado */
  function certReminder(st, isEnd, after) {
    if (!certOn()) return false;
    var ct = certFor(st.ref.id); if (!ct || !ct.ready) return false;
    var fc = certFor('final'), b = J.badge(st.ref.badge), sn = stageNar(st.ref);
    var showFinal = fc && fc.ready && (isEnd || st.ref.number === J.idx.stages.length);
    modal('<div class="lj-modal__award">' + (b ? LJ.Journeyart.medal(b, st.ref.color, true, 'xl') : '') + '</div>' +
      '<p class="lj-eyebrow">Destino ' + st.ref.number + ' · ' + esc(sn.nick || st.ref.title) + '</p>' +
      '<h2 class="lj-h2" id="ljModalT">Tu certificado te espera</h2>' +
      '<p>Ya completaste este destino. Puedes ver y descargar tu certificado cuando quieras; también está en <a href="#/logros">Logros</a>.</p>' +
      '<div class="lj-cert-cta"><button type="button" class="lj-btn lj-btn--primary" data-cert="' + st.ref.id + '">' + I('award') + '<span>Ver mi certificado del destino ' + st.ref.number + '</span></button>' +
      (showFinal ? '<button type="button" class="lj-btn lj-btn--ghost" data-cert="final">' + I('award') + '<span>Certificado de la travesía</span></button>' : '') + '</div>' +
      '<button class="lj-btn lj-btn--ghost" data-close>Continuar ' + I('arrowRight') + '</button>', after);
    return true;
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

  /* ---------- sala de embarque (antes del primer destino) ---------- */
  function viewBoarding() {
    var bd = NAR().boarding, s1 = J.idx.stages[0].ref;
    document.title = (bd.nick || 'Sala de embarque') + ' · ' + J.course.shortTitle;
    app.innerHTML = header() +
      '<div class="lj-learn lj-learn--board" style="--c:' + s1.color + ';--sink:' + s1.ink + '">' +
      '<aside class="lj-learn__side lj-learn__side--trip" id="ljSide"><div class="lj-learn__sidehead"><p class="lj-h3">Mi ruta</p><button class="lj-icon-btn" id="ljCloseSide" aria-label="Cerrar mapa">' + I('x') + '</button></div>' + tripTimeline('embarque') + '</aside>' +
      '<main class="lj-learn__main" id="ljMain" tabindex="-1">' +
      '<div class="lj-crumbs"><button class="lj-chipbtn" id="ljOpenSide">' + I('map') + '<span>Mi ruta</span></button><span class="lj-crumbs__stage">Antes de despegar</span><span>' + I('arrowRight') + '</span><span>' + esc(bd.nick || 'Sala de embarque') + '</span></div>' +
      '<h1 class="lj-h1 lj-lesson-title">' + esc(bd.title) + '</h1>' +
      '<div class="lj-blocks" id="ljBlocks"></div>' +
      '<footer class="lj-learn__foot"><div><a class="lj-btn lj-btn--ghost" href="#/inicio">' + I('map') + '<span>Mi recorrido</span></a></div>' +
      '<p class="lj-req" id="ljReq" aria-live="polite"></p>' +
      '<button class="lj-btn lj-btn--primary" id="ljNext"></button></footer>' +
      '</main></div>';
    bindShell();
    document.getElementById('ljOpenSide').onclick = function () { document.body.classList.add('lj-side-open'); document.getElementById('ljCloseSide').focus(); };
    document.getElementById('ljCloseSide').onclick = function () { document.body.classList.remove('lj-side-open'); };
    document.body.classList.remove('lj-side-open'); window.scrollTo(0, 0);
    var nStages = J.idx.stages.map(function (st, k) { var sp = J.stageProgress(st); return { code: 'D0' + (k + 1), nick: stageNar(st.ref).nick || st.ref.title, color: st.ref.color, state: sp.total && sp.done === sp.total ? 'done' : ((sp.done || k === 0) ? 'current' : 'todo') }; });
    var btn = document.getElementById('ljNext'), req = document.getElementById('ljReq');
    function foot() {
      var ok = isBoarded();
      btn.disabled = !ok;
      btn.innerHTML = '<span>' + esc(bd.go || 'Despegar al primer destino') + '</span>' + I('arrowRight');
      req.innerHTML = ok ? '' : I('info') + '<span>Revisa las reglas del juego y toca <b>¡Abordar!</b> para continuar.</span>';
    }
    var node = LJ.Boarding.render(bd, { name: (session && session.name) || firstName(), flight: J.course.shortTitle, stages: nStages, escalas: J.idx.modules.length, courseId: J.course.id,
      boarded: isBoarded(), onBoard: function () { J.setBlock('embarque/check-in', { done: true, data: { at: new Date().toISOString() } }); foot(); } });
    node.classList.add('lj-rise'); document.getElementById('ljBlocks').appendChild(node);
    btn.onclick = function () { if (!isBoarded()) return; J.touch(); go('#/leccion/' + J.nextLesson().ref.id); };
    foot();
  }

  /* ---------- enrutador ---------- */
  function render() {
    var hash = location.hash || '#/';
    window.onresize = null;
    if (LJ.Sound && LJ.Sound.atLogin) { if (!session || !J) LJ.Sound.atLogin(); else LJ.Sound.inSession(); }
    if (!session || !J) { viewLogin(); return; }
    var m;
    if (hash === '#/' || hash === '#/inicio') viewDashboard();
    else if (hash === '#/bienvenida') viewWelcome();
    else if (hash === '#/embarque' && boardingOn()) viewBoarding();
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
