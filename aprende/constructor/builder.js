/* GECA Learning Journeys · Constructor de cursos (solo administradores de GECA)
 * - Los cursos son datos (lj-course@1). Este editor modifica un BORRADOR en el servidor;
 *   los participantes solo ven la versión PUBLICADA.
 * - Guardado automático del borrador, validación en el servidor, vista previa en el reproductor,
 *   publicación con aviso de impacto sobre participantes en curso e historial de versiones.
 */
(function () {
  'use strict';
  var CFG = { url: 'https://aynfjhepnsidssrxblat.supabase.co', key: 'sb_publishable_WdFUbarKlUsg-de3J0vnAg_TQkQWGfq', bucket: 'lj-media' };
  var SC = window.LJB_SCHEMA, BLOCKS = SC.BLOCKS, CS = SC.COURSE;
  var app = document.getElementById('app');
  var I = function (n, c) { return window.LJIcon ? window.LJIcon(n, c) : ''; };

  var B = { sb: null, user: null, courses: [], clientes: [], slug: null, info: null, content: null, pubLessons: {},
            dirty: false, saving: false, savedAt: null, errors: [], sel: { t: 'meta' }, undo: [], redo: [], timer: null, snapArmed: true };

  /* ---------------- utilidades ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'html') n.innerHTML = v; else if (k === 'text') n.textContent = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fmt(d) { if (!d) return '—'; try { return new Date(d).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' }); } catch (e) { return d; } }
  function slugify(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); }
  function rid(prefix) { return prefix + '-' + Math.random().toString(36).slice(2, 6); }
  function plain(html) { var d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').trim(); }
  function short(s, n) { s = plain(s); n = n || 60; return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function assetSrc(p) { return !p ? '' : /^https?:|^data:/i.test(p) ? p : '../' + p; }
  function toast(msg, kind) {
    var t = el('div', { class: 'bd-toast' + (kind ? ' is-' + kind : ''), role: 'status' }, [msg]);
    document.body.appendChild(t); setTimeout(function () { t.classList.add('is-out'); }, 3200); setTimeout(function () { t.remove(); }, 3700);
  }
  function friendly(err) {
    var m = (err && (err.message || err.error_description)) || String(err || '');
    var map = { lj_forbidden: 'Solo los administradores de GECA pueden usar el constructor.', lj_slug_taken: 'Ya existe un curso con ese identificador.',
      lj_bad_slug: 'El identificador solo puede tener minúsculas, números y guiones (3 a 80 caracteres).', lj_no_cliente: 'Elige una organización.',
      lj_no_draft: 'No hay cambios en borrador para publicar.', lj_publish_first: 'Publica una versión antes de marcar el curso como publicado.',
      lj_cannot_discard_only: 'Este curso no tiene versión publicada: el borrador es su única versión.', lj_too_big: 'El curso es demasiado grande para guardarlo.',
      lj_bad_email: 'Revisa los correos: hay uno con formato inválido.', lj_no_title: 'Escribe el título del curso.' };
    var code = Object.keys(map).filter(function (k) { return m.indexOf(k) > -1; })[0];
    if (code) return map[code];
    if (/Invalid login/i.test(m)) return 'Correo o contraseña incorrectos.';
    if (/JWT|auth/i.test(m)) return 'Tu sesión terminó. Vuelve a ingresar.';
    if (/fetch|network|Failed/i.test(m)) return 'Sin conexión. Revisa tu internet e inténtalo de nuevo.';
    return 'Ocurrió un error: ' + m;
  }
  function rpc(name, args) { return B.sb.rpc(name, args || {}).then(function (r) { if (r.error) throw r.error; return r.data; }); }
  function client() {
    if (B.sb) return B.sb;
    if (!window.supabase) throw new Error('No se pudo cargar la librería de conexión.');
    B.sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true } });
    return B.sb;
  }

  /* ---------------- marco GECA ---------------- */
  function top(extra) {
    return el('header', { class: 'pn-geca' }, [el('div', { class: 'pn-geca__in' }, [
      el('a', { class: 'pn-geca__brand', href: '../../', 'aria-label': 'GECA Creativo', html: '<img src="../../Logo%20GECA.png" alt="GECA Creativo"><span class="pn-geca__name"><b>GECA</b><span>Learning Journeys</span></span>' }),
      el('nav', { class: 'bd-topnav', 'aria-label': 'Herramientas' }, [
        el('a', { href: './', 'aria-current': 'page', html: I('construction') + '<span>Constructor</span>' }),
        el('a', { href: '../panel/', html: I('clipboard') + '<span>Seguimiento</span>' }),
        el('a', { href: '../', title: 'Abre la ruta del participante (ingreso con cédula y correo)', html: I('map') + '<span>Ver el curso</span>' })]),
      el('div', { class: 'pn-geca__right' }, [extra || null, el('span', { class: 'pn-role', text: 'Administrador GECA' }), el('span', { class: 'pn-who', text: B.user ? B.user.email : '' }),
        el('button', { class: 'pn-out', onclick: logout, html: I('logout') + '<span>Salir</span>' })])])]);
  }
  function logout() {
    if (B.dirty && !confirm('Hay cambios sin guardar. ¿Salir de todos modos?')) return;
    B.sb.auth.signOut().then(function () { B.dirty = false; viewLogin(); });
  }

  /* ---------------- ingreso ---------------- */
  function viewLogin(msg) {
    app.innerHTML = '<main class="pn-login"><div class="pn-login__card"><img src="../../Logo%20GECA.png" alt="GECA Creativo">' +
      '<div class="pn-eyebrow">GECA Learning Journeys</div><h1>Constructor de cursos</h1>' +
      '<p>Crea y actualiza rutas de aprendizaje sin tocar código. Acceso exclusivo para el equipo de GECA Creativo.</p>' +
      '<form class="pn-form" id="bdLogin" novalidate><label>Correo<input type="email" name="email" autocomplete="username" required></label>' +
      '<label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label>' +
      '<p class="pn-msg" id="bdMsg" role="alert">' + esc(msg || '') + '</p>' +
      '<button class="pn-btn pn-btn--dark" type="submit">' + I('lock') + '<span>Ingresar</span></button></form>' +
      '<p class="pn-note">Usa tu cuenta de administrador del Portal GECA.</p></div></main>';
    var f = document.getElementById('bdLogin');
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var out = document.getElementById('bdMsg'), btn = f.querySelector('button');
      if (!f.email.value || !f.password.value) { out.textContent = 'Escribe tu correo y tu contraseña.'; return; }
      btn.disabled = true; out.textContent = '';
      B.sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value }).then(function (r) {
        if (r.error) throw r.error; B.user = r.data.user; return start();
      }).catch(function (e) { out.textContent = friendly(e); btn.disabled = false; });
    };
  }
  function boot() {
    try { client(); } catch (e) { app.innerHTML = '<div class="pn-loading">' + esc(e.message) + '</div>'; return; }
    B.sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session; if (!s) return viewLogin();
      B.user = s.user; return start();
    }).catch(function () { viewLogin(); });
    window.addEventListener('beforeunload', function (e) { if (B.dirty) { e.preventDefault(); e.returnValue = ''; } });
    window.addEventListener('hashchange', route);
    document.addEventListener('keydown', function (e) {
      if (!B.content) return;
      var mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) { e.preventDefault(); undo(); }
    });
  }
  function start() {
    app.innerHTML = '<div class="pn-loading">Cargando…</div>';
    return Promise.all([rpc('lj_admin_courses'), rpc('lj_admin_clientes')]).then(function (r) {
      B.courses = r[0]; B.clientes = r[1]; route();
    }).catch(function (e) {
      if (/lj_forbidden/.test(e.message || '')) { app.innerHTML = ''; app.appendChild(top()); app.appendChild(el('main', { class: 'pn-main' }, [el('div', { class: 'pn-empty pn-error', html: I('lock') + '<div><b>Sin acceso al constructor</b><p>Solo las cuentas de administrador de GECA pueden crear y editar cursos.</p></div>' })])); return; }
      viewLogin(friendly(e));
    });
  }
  function route() {
    var m = location.hash.match(/^#\/curso\/([\w-]+)/);
    if (m) { if (m[1] !== B.slug || !B.content) openCourse(m[1]); return; }
    if (B.content && B.dirty && !confirm('Hay cambios sin guardar en el borrador. ¿Salir de todos modos?')) { location.hash = '#/curso/' + B.slug; return; }
    B.content = null; B.slug = null; B.dirty = false; viewList();
  }

  /* ---------------- lista de cursos ---------------- */
  function viewList() {
    rpc('lj_admin_courses').then(function (list) { B.courses = list; drawList(); }).catch(function (e) { toast(friendly(e), 'error'); drawList(); });
  }
  function drawList() {
    var ST = { draft: 'Borrador', published: 'Publicado', archived: 'Archivado' };
    app.innerHTML = '';
    app.appendChild(top());
    var main = el('main', { class: 'bd-list' }, [
      el('div', { class: 'bd-list__head' }, [el('div', {}, [el('h1', { text: 'Cursos' }), el('p', { text: 'Cada curso es una ruta configurable: etapas, módulos, lecciones y bloques, con la identidad gráfica de su organización.' })]),
        el('button', { class: 'pn-btn pn-btn--dark', onclick: newCourseDialog, html: I('sparkle') + '<span>Nuevo curso</span>' })]),
      el('div', { class: 'bd-cards' }, B.courses.length ? B.courses.map(function (c) {
        return el('a', { class: 'bd-course', href: '#/curso/' + c.slug }, [
          el('div', { class: 'bd-course__top' }, [el('span', { class: 'bd-status is-' + c.status, text: ST[c.status] || c.status }), c.draft_version ? el('span', { class: 'bd-status is-pending', text: 'Cambios sin publicar' }) : null]),
          el('small', { text: c.empresa || 'Sin organización' }), el('b', { text: c.title }),
          el('dl', {}, [el('dt', { text: 'Versión publicada' }), el('dd', { text: c.published_version ? 'v' + c.published_version : '—' }),
            el('dt', { text: 'Participantes' }), el('dd', { text: String(c.participants) }),
            el('dt', { text: 'Inscritos' }), el('dd', { text: String(c.enrollments) }),
            el('dt', { text: 'Actualizado' }), el('dd', { text: fmt(c.draft_saved_at || c.updated_at) })]),
          el('span', { class: 'bd-course__go', html: 'Abrir ' + I('arrowRight') })]);
      }) : [el('div', { class: 'pn-empty', html: I('info') + '<div><b>Aún no hay cursos</b><p>Crea el primero con el botón "Nuevo curso".</p></div>' })])]);
    app.appendChild(main);
  }

  function modal(title, body, actions) {
    var back = el('div', { class: 'bd-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
    var box = el('div', { class: 'bd-modal__in' }, [el('div', { class: 'bd-modal__head' }, [el('h2', { text: title }), el('button', { class: 'pn-close', 'aria-label': 'Cerrar', html: I('x'), onclick: function () { close(); } })]), body,
      el('div', { class: 'bd-modal__foot' }, actions)]);
    back.appendChild(box); document.body.appendChild(back);
    function close() { back.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    var f = box.querySelector('input,select,textarea,button'); if (f) setTimeout(function () { f.focus(); }, 30);
    return { close: close, box: box };
  }
  function newCourseDialog() {
    var title = el('input', { type: 'text', placeholder: 'Ej.: Inducción corporativa 2027' });
    var slug = el('input', { type: 'text', placeholder: 'induccion-corporativa-2027' }), slugTouched = false;
    title.oninput = function () { if (!slugTouched) slug.value = slugify(title.value); };
    slug.oninput = function () { slugTouched = true; };
    var org = el('select', {}, [el('option', { value: '', text: 'Elige una organización' })].concat(B.clientes.map(function (c) { return el('option', { value: c.id, text: c.empresa }); })));
    var base = el('select', {}, [el('option', { value: 'blank', text: 'En blanco (estructura mínima)' })]
      .concat(B.courses.map(function (c) { return el('option', { value: 'copy:' + c.slug, text: 'Copia de: ' + c.title }); }))
      .concat([el('option', { value: 'file', text: 'Importar archivo JSON' })]));
    var file = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
    base.onchange = function () { file.hidden = base.value !== 'file'; };
    var msg = el('p', { class: 'pn-msg', role: 'alert' });
    var body = el('div', { class: 'bd-form' }, [
      field('Título del curso', title), field('Identificador (para el enlace del curso)', slug, 'Solo minúsculas, números y guiones. No se puede cambiar después.'),
      field('Organización', org, 'La identidad del curso y sus participantes pertenecen a esta organización.'), field('Punto de partida', base), file, msg]);
    var go = el('button', { class: 'pn-btn pn-btn--dark', html: I('check') + '<span>Crear curso</span>' });
    var m = modal('Nuevo curso', body, [go]);
    go.onclick = function () {
      msg.textContent = '';
      if (!title.value.trim()) { msg.textContent = 'Escribe el título.'; return; }
      if (!/^[a-z0-9-]{3,80}$/.test(slug.value)) { msg.textContent = 'Revisa el identificador: minúsculas, números y guiones (3 a 80).'; return; }
      if (!org.value) { msg.textContent = 'Elige la organización.'; return; }
      go.disabled = true;
      var orgName = org.options[org.selectedIndex].text;
      var src;
      if (base.value === 'blank') src = Promise.resolve(SC.blankCourse(title.value.trim(), orgName));
      else if (base.value === 'file') src = readJsonFile(file.files[0]);
      else src = rpc('lj_admin_course', { p_slug: base.value.slice(5) }).then(function (r) { return r.content; });
      src.then(function (content) {
        content = clone(content);
        content.title = title.value.trim(); content.shortTitle = content.shortTitle && base.value === 'file' ? content.shortTitle : title.value.trim();
        content.organization = { id: slug.value, name: orgName };
        if (base.value.indexOf('copy:') === 0) content.reviewNotes = [];
        return rpc('lj_admin_create_course', { p_slug: slug.value, p_title: title.value.trim(), p_cliente: org.value, p_content: content });
      }).then(function () { m.close(); location.hash = '#/curso/' + slug.value; })
        .catch(function (e) { msg.textContent = friendly(e); go.disabled = false; });
    };
  }
  function readJsonFile(f) {
    return new Promise(function (res, rej) {
      if (!f) return rej(new Error('Elige un archivo JSON.'));
      var r = new FileReader();
      r.onload = function () { try { var c = JSON.parse(r.result); if (!c || c.schema !== 'lj-course@1') throw new Error('El archivo no es un curso de Learning Journeys (lj-course@1).'); res(c); } catch (e) { rej(e); } };
      r.onerror = function () { rej(new Error('No se pudo leer el archivo.')); };
      r.readAsText(f);
    });
  }
  function field(label, input, help) { return el('label', { class: 'bd-f' }, [el('span', { class: 'bd-f__l', text: label }), input, help ? el('small', { class: 'bd-f__h', text: help }) : null]); }

  /* ---------------- abrir curso ---------------- */
  function openCourse(slug) {
    app.innerHTML = '<div class="pn-loading">Abriendo el curso…</div>';
    rpc('lj_admin_course', { p_slug: slug }).then(function (info) {
      B.slug = slug; B.info = info; B.content = clone(info.content); B.dirty = false; B.undo = []; B.redo = []; B.errors = []; commit(); B.snapArmed = true;
      B.pubLessons = {}; lessonsOf(info.published_content).forEach(function (l) { B.pubLessons[l.id] = true; });
      B.sel = { t: 'meta' }; drawEditor();
      return rpc('lj_validate_course', { p_content: B.content }).then(function (e) { B.errors = e || []; drawStatus(); });
    }).catch(function (e) { toast(friendly(e), 'error'); location.hash = ''; });
  }
  function lessonsOf(c) { var out = []; ((c && c.stages) || []).forEach(function (s) { (s.modules || []).forEach(function (m) { (m.lessons || []).forEach(function (l) { out.push(l); }); }); }); return out; }

  /* ---------------- cambios, deshacer y guardado ---------------- */
  // Deshacer: se guarda el estado ANTERIOR a cada cambio (B.last es el último estado confirmado).
  function snapshot() { if (B.last) { B.undo.push(B.last); if (B.undo.length > 60) B.undo.shift(); } B.redo = []; }
  function commit() { B.last = JSON.stringify(B.content); }
  function touched(structural) {
    if (structural || B.snapArmed) { snapshot(); B.snapArmed = false; }
    commit();
    B.dirty = true; drawStatus();
    clearTimeout(B.timer); B.timer = setTimeout(save, 2500);
  }
  function armSnap() { B.snapArmed = true; }
  function undo() { if (!B.undo.length) return; B.redo.push(JSON.stringify(B.content)); B.content = JSON.parse(B.undo.pop()); commit(); B.snapArmed = true; B.dirty = true; drawEditor(); clearTimeout(B.timer); B.timer = setTimeout(save, 2500); }
  function redo() { if (!B.redo.length) return; B.undo.push(JSON.stringify(B.content)); B.content = JSON.parse(B.redo.pop()); commit(); B.snapArmed = true; B.dirty = true; drawEditor(); clearTimeout(B.timer); B.timer = setTimeout(save, 2500); }
  function save() {
    clearTimeout(B.timer);
    if (!B.content || B.saving) return Promise.resolve();
    if (!B.dirty) return Promise.resolve();
    B.saving = true; drawStatus();
    var sent = JSON.stringify(B.content);
    return rpc('lj_admin_save_draft', { p_slug: B.slug, p_content: B.content }).then(function (r) {
      B.saving = false; B.savedAt = r.saved_at; B.errors = r.errors || [];
      if (JSON.stringify(B.content) === sent) B.dirty = false;
      B.content.version = r.version; if (!B.dirty) commit();
      B.info.draft = { version: r.version, saved_at: r.saved_at };
      mirrorPreview(); drawStatus(); drawTree();
    }).catch(function (e) { B.saving = false; drawStatus(friendly(e)); });
  }
  function mirrorPreview() { try { localStorage.setItem('lj:draft:' + B.slug, JSON.stringify(B.content)); } catch (e) {} }

  /* ---------------- editor ---------------- */
  function drawEditor() {
    app.innerHTML = '';
    app.appendChild(top());
    var c = B.content, info = B.info;
    var bar = el('div', { class: 'bd-bar' }, [
      el('a', { class: 'bd-back', href: '#/', html: I('arrowLeft') + '<span>Cursos</span>', onclick: function (e) { if (B.dirty) { e.preventDefault(); save().then(function () { location.hash = '#/'; }); } } }),
      el('div', { class: 'bd-bar__t' }, [el('small', { text: (info.course.empresa || '') + ' · ' + B.slug }), el('b', { id: 'bdTitle', text: c.title || 'Sin título' })]),
      el('span', { id: 'bdStatus', class: 'bd-save' }),
      el('div', { class: 'bd-bar__act' }, [
        el('button', { class: 'pn-btn bd-icon', title: 'Deshacer (Ctrl+Z)', 'aria-label': 'Deshacer', onclick: undo, html: '<span class="bd-glyph">↶</span>' }),
        el('button', { class: 'pn-btn bd-icon', title: 'Rehacer', 'aria-label': 'Rehacer', onclick: redo, html: '<span class="bd-glyph">↷</span>' }),
        el('button', { class: 'pn-btn', onclick: function () { save(); }, html: I('save') + '<span>Guardar</span>' }),
        el('button', { class: 'pn-btn', onclick: preview, html: I('play') + '<span>Vista previa</span>' }),
        el('button', { class: 'pn-btn pn-btn--dark', onclick: publishDialog, html: I('flag') + '<span>Publicar</span>' })])]);
    app.appendChild(bar);
    var shell = el('div', { class: 'bd-shell' }, [el('aside', { class: 'bd-tree', id: 'bdTree', 'aria-label': 'Estructura del curso' }), el('main', { class: 'bd-pane', id: 'bdPane' })]);
    app.appendChild(shell);
    drawTree(); drawPane(); drawStatus();
  }
  function drawStatus(err) {
    var n = document.getElementById('bdStatus'); if (!n) return;
    var t = document.getElementById('bdTitle'); if (t) t.textContent = B.content.title || 'Sin título';
    var e = B.errors.length;
    var state = B.saving ? '<span class="is-saving">' + I('refresh') + 'Guardando…</span>'
      : err ? '<span class="is-err">' + I('info') + esc(err) + '</span>'
      : B.dirty ? '<span class="is-dirty">' + I('clock') + 'Cambios sin guardar</span>'
      : B.info.draft ? '<span class="is-ok">' + I('check') + 'Borrador v' + B.info.draft.version + ' guardado</span>'
      : '<span class="is-ok">' + I('check') + 'Sin cambios desde la v' + B.info.course.published_version + '</span>';
    n.innerHTML = state + '<button class="bd-val' + (e ? ' has-err' : '') + '" id="bdVal">' + I(e ? 'info' : 'check') + (e ? e + (e === 1 ? ' pendiente' : ' pendientes') : 'Listo para publicar') + '</button>';
    document.getElementById('bdVal').onclick = function () { B.sel = { t: 'check' }; drawTree(); drawPane(); };
  }

  /* --- árbol --- */
  function drawTree() {
    var tree = document.getElementById('bdTree'); if (!tree) return;
    var c = B.content, s = B.sel;
    var item = function (label, sel, icon, cls, badge) {
      var on = JSON.stringify(sel) === JSON.stringify(s);
      return el('button', { class: 'bd-node ' + (cls || '') + (on ? ' is-on' : ''), 'aria-current': on ? 'true' : null, onclick: function () { select(sel); } },
        [el('span', { html: I(icon || 'menu') }), el('span', { class: 'bd-node__l', text: label }), badge ? el('em', { text: badge }) : null]);
    };
    tree.innerHTML = '';
    tree.appendChild(el('p', { class: 'bd-tree__h', text: 'Curso' }));
    tree.appendChild(item('Ficha del curso', { t: 'meta' }, 'info'));
    tree.appendChild(item('Identidad gráfica', { t: 'theme' }, 'sparkle'));
    tree.appendChild(item('Insignias', { t: 'badges' }, 'award', '', String((c.badges || []).length)));
    tree.appendChild(el('p', { class: 'bd-tree__h', text: 'Ruta' }));
    tree.appendChild(item('Etapas y módulos', { t: 'route' }, 'map'));
    (c.stages || []).forEach(function (st, si) {
      tree.appendChild(item('Etapa ' + (si + 1) + ' · ' + (st.title || ''), { t: 'stage', s: si }, st.icon || 'flag', 'lv1'));
      (st.modules || []).forEach(function (m, mi) {
        tree.appendChild(item('Módulo ' + m.number + ' · ' + (m.title || ''), { t: 'module', s: si, m: mi }, 'book', 'lv2'));
        (m.lessons || []).forEach(function (l, li) {
          tree.appendChild(item((li + 1) + '. ' + (l.title || 'Lección'), { t: 'lesson', s: si, m: mi, l: li }, kindIcon(l.kind), 'lv3', B.pubLessons[l.id] ? null : 'nueva'));
        });
      });
    });
    tree.appendChild(el('p', { class: 'bd-tree__h', text: 'Complementos' }));
    tree.appendChild(item('Ruta de refuerzo', { t: 'reinf' }, 'book', '', c.reinforcement ? null : 'inactiva'));
    tree.appendChild(item('Notas internas', { t: 'notes' }, 'clipboard', '', (c.reviewNotes || []).length ? String(c.reviewNotes.length) : null));
    tree.appendChild(el('p', { class: 'bd-tree__h', text: 'Personas' }));
    tree.appendChild(item('Participantes', { t: 'people' }, 'user'));
    tree.appendChild(el('p', { class: 'bd-tree__h', text: 'Publicación' }));
    tree.appendChild(item('Revisión antes de publicar', { t: 'check' }, 'check', '', B.errors.length ? String(B.errors.length) : null));
    tree.appendChild(item('Ajustes del curso', { t: 'settings' }, 'lock'));
    tree.appendChild(item('Historial de versiones', { t: 'history' }, 'clock'));
    var on = tree.querySelector('.is-on'); if (on && on.scrollIntoViewIfNeeded) on.scrollIntoViewIfNeeded();
  }
  function kindIcon(k) { return { intro: 'sparkle', concept: 'book', explore: 'search', practice: 'target', compare: 'menu', resource: 'download', quiz: 'award' }[k] || 'book'; }
  function select(sel) { B.sel = sel; armSnap(); drawTree(); drawPane(); var p = document.getElementById('bdPane'); if (p) p.scrollTop = 0; window.scrollTo(0, 0); }

  /* --- panel principal --- */
  function drawPane() {
    var pane = document.getElementById('bdPane'); if (!pane) return;
    pane.innerHTML = '';
    var s = B.sel, c = B.content, f = {
      meta: paneMeta, theme: paneTheme, badges: paneBadges, route: paneRoute, stage: paneStage, module: paneModule, lesson: paneLesson,
      reinf: paneReinf, notes: paneNotes, check: paneCheck, settings: paneSettings, history: paneHistory, people: panePeople }[s.t] || paneMeta;
    try { f(pane, c, s); } catch (e) { console.error(e); B.sel = { t: 'route' }; pane.appendChild(el('p', { text: 'No se encontró el elemento seleccionado.' })); }
  }
  function head(eyebrow, title, desc, actions) {
    return el('div', { class: 'bd-head' }, [el('div', {}, [el('small', { text: eyebrow }), el('h2', { text: title }), desc ? el('p', { text: desc }) : null]), actions ? el('div', { class: 'bd-head__act' }, actions) : null]);
  }

  function paneMeta(p, c) {
    p.appendChild(head('Curso', 'Ficha del curso', 'Datos generales que ve el participante en la bienvenida.'));
    p.appendChild(form(CS.meta, c, { root: c, onTitle: true }));
  }
  function paneTheme(p, c) {
    c.theme = c.theme || SC.defaultTheme();
    p.appendChild(head('Curso', 'Identidad gráfica', 'Todo lo que está bajo el banner de GECA usa la identidad de la organización. El banner de GECA no cambia.'));
    var prev = el('div', { class: 'bd-themeprev', 'aria-hidden': 'true' });
    var paint = function () {
      var t = c.theme, k = t.colors || {};
      prev.innerHTML = '<div class="bd-themeprev__geca"><img src="../../Logo%20GECA.png" alt=""><b>GECA</b> · Learning Journeys</div>' +
        '<div class="bd-themeprev__bar" style="background:' + esc(k.primary) + ';color:' + esc(k.onPrimary) + '">' +
        (t.brand && t.brand.logoOnDark ? '<img src="' + esc(assetSrc(t.brand.logoOnDark)) + '" alt="">' : '<b>' + esc((t.brand && t.brand.name) || 'Organización') + '</b>') +
        '<span>' + esc(c.shortTitle || '') + '</span><i style="background:' + esc(k.highlight) + '"></i></div>' +
        '<div class="bd-themeprev__body" style="background:' + esc(k.bg) + ';color:' + esc(k.text) + ';font-family:' + esc((t.fonts || {}).body || 'inherit') + '">' +
        '<h3 style="color:' + esc(k.primary) + ';font-family:' + esc((t.fonts || {}).heading || 'inherit') + '">Así se verán los títulos</h3><p style="color:' + esc(k.muted) + '">Y así los textos de apoyo de cada lección.</p>' +
        '<span class="bd-themeprev__btn" style="background:' + esc(k.primary) + ';color:' + esc(k.onPrimary) + ';text-transform:' + (t.buttons === 'caps' ? 'uppercase' : 'none') + '">Continuar</span>' +
        '<span class="bd-themeprev__chip" style="background:' + esc(k.accentSoft) + ';color:' + esc(k.accentText) + '">Acento</span>' +
        '<span class="bd-themeprev__chip" style="background:' + esc(k.accent) + '"></span><span class="bd-themeprev__chip" style="background:' + esc(k.accentStrong) + '"></span><span class="bd-themeprev__chip" style="background:' + esc(k.success) + '"></span></div>';
    };
    paint();
    var wrap = el('div', { class: 'bd-split' }, [form(CS.theme, c.theme, { root: c.theme, after: paint }), el('div', { class: 'bd-sticky' }, [prev])]);
    p.appendChild(wrap);
  }
  function paneBadges(p, c) {
    c.badges = c.badges || [];
    p.appendChild(head('Curso', 'Insignias', 'Se entregan al completar cada etapa. Asígnalas desde cada etapa.'));
    p.appendChild(listField({ k: 'badges', label: 'Insignias', type: 'list', item: 'Insignia', title: 'name', autoId: 'b', fields: CS.badge }, c, { root: c, onRemove: function (b) {
      (c.stages || []).forEach(function (s) { if (s.badge === b.id) delete s.badge; });
    } }));
  }

  /* --- estructura: etapas, módulos, lecciones --- */
  function renumber() {
    var n = 0;
    (B.content.stages || []).forEach(function (s, i) { s.number = i + 1; (s.modules || []).forEach(function (m) { n++; m.number = n; }); });
  }
  function usedIds() {
    var ids = {};
    (B.content.stages || []).forEach(function (s) { ids[s.id] = 1; (s.modules || []).forEach(function (m) { ids[m.id] = 1; (m.lessons || []).forEach(function (l) { ids[l.id] = 1; (l.blocks || []).forEach(function (b) { if (b.id) ids[b.id] = 1; }); }); }); });
    var r = B.content.reinforcement; if (r) { if (r.quiz && r.quiz.id) ids[r.quiz.id] = 1; if (r.guide && r.guide.id) ids[r.guide.id] = 1; }
    return ids;
  }
  function freshId(prefix, ids) { ids = ids || usedIds(); var k = 1; while (ids[prefix + k]) k++; ids[prefix + k] = 1; return prefix + k; }
  function freshBlockId(type, ids) { ids = ids || usedIds(); var base = (BLOCKS[type] && BLOCKS[type].needsId) || type, id; do { id = rid(base); } while (ids[id]); ids[id] = 1; return id; }
  function reId(node, kind, ids, mod) {
    ids = ids || usedIds();
    if (kind === 'stage') { node.id = freshId('e', ids); (node.modules || []).forEach(function (m) { reId(m, 'module', ids); }); }
    if (kind === 'module') { node.id = freshId('m', ids); (node.lessons || []).forEach(function (l) { reId(l, 'lesson', ids, node); }); }
    if (kind === 'lesson') { node.id = freshId(((mod && mod.id) || 'l') + '-l', ids); (node.blocks || []).forEach(function (b) { if (b.id) b.id = freshBlockId(b.type, ids); }); }
    return node;
  }
  function newStage() { var ids = usedIds(); var mid = freshId('m', ids); return { id: freshId('e', ids), number: 0, title: 'Nueva etapa', purpose: '', color: (B.content.theme && B.content.theme.colors && B.content.theme.colors.accent) || '#FF888F', ink: '#211C1D', icon: 'flag', modules: [newModule(ids, mid)] }; }
  function newModule(ids, id) { ids = ids || usedIds(); id = id || freshId('m', ids); return { id: id, number: 0, title: 'Nuevo módulo', experience: '', objective: '', lessons: [newLesson(ids, id)] }; }
  function newLesson(ids, mid) { ids = ids || usedIds(); return { id: freshId(mid + '-l', ids), title: 'Nueva lección', kind: 'concept', minutes: 3, blocks: [BLOCKS.text.template()] }; }

  function structList(arr, opts) {
    // opts: label(i,x), icon, onOpen(i), make(), kind, removeWarn(x)
    var box = el('div', { class: 'bd-struct' });
    var draw = function () {
      box.innerHTML = '';
      arr.forEach(function (x, i) {
        var row = el('div', { class: 'bd-struct__row' }, [
          el('button', { class: 'bd-struct__open', onclick: function () { opts.onOpen(i); }, html: I(opts.icon(x)) + '<span><b>' + esc(opts.label(i, x)) + '</b><small>' + esc(opts.sub ? opts.sub(x) : '') + '</small></span>' }),
          el('div', { class: 'bd-tools' }, tools(arr, i, opts.kind, opts, draw))]);
        box.appendChild(row);
      });
      box.appendChild(el('button', { class: 'bd-add', onclick: function () { arr.push(opts.make()); renumber(); touched(true); draw(); drawTree(); }, html: I('sparkle') + '<span>Agregar ' + opts.noun + '</span>' }));
    };
    draw(); return box;
  }
  function tools(arr, i, kind, opts, redraw) {
    var mv = function (d) { var j = i + d; if (j < 0 || j >= arr.length) return; var t = arr[i]; arr[i] = arr[j]; arr[j] = t; renumber(); touched(true); redraw(); drawTree(); };
    return [
      el('button', { class: 'bd-tool', title: 'Subir', 'aria-label': 'Subir', disabled: i === 0, onclick: function () { mv(-1); }, html: '↑' }),
      el('button', { class: 'bd-tool', title: 'Bajar', 'aria-label': 'Bajar', disabled: i === arr.length - 1, onclick: function () { mv(1); }, html: '↓' }),
      el('button', { class: 'bd-tool', title: 'Duplicar', 'aria-label': 'Duplicar', onclick: function () {
        var c = clone(arr[i]); if (kind) reId(c, kind, null, opts.parent); if (c.title) c.title += ' (copia)'; arr.splice(i + 1, 0, c); renumber(); touched(true); redraw(); drawTree(); }, html: '⧉' }),
      el('button', { class: 'bd-tool is-danger', title: 'Eliminar', 'aria-label': 'Eliminar', onclick: function () {
        if (arr.length === 1 && opts.min1) { toast('Debe quedar al menos un elemento.', 'error'); return; }
        var warn = opts.removeWarn ? opts.removeWarn(arr[i]) : '';
        if (!confirm('¿Eliminar este elemento?' + (warn ? '\n\n' + warn : ''))) return;
        arr.splice(i, 1); renumber(); touched(true); redraw(); drawTree(); }, html: '✕' })];
  }
  function publishedWarn(lessons) {
    var hit = lessons.filter(function (l) { return B.pubLessons[l.id]; }).length;
    var n = B.info.stats.in_progress;
    return hit && n ? 'Incluye ' + hit + ' lección(es) publicadas. Hay ' + n + ' participante(s) en curso: al publicar, perderán el registro de esas lecciones y verás el detalle antes de confirmar.' : '';
  }
  function paneRoute(p, c) {
    c.stages = c.stages || [];
    p.appendChild(head('Ruta', 'Etapas y módulos', 'Cada etapa agrupa módulos y entrega una insignia. El orden aquí es el orden del recorrido.'));
    p.appendChild(structList(c.stages, { noun: 'etapa', kind: 'stage', min1: true, icon: function (s) { return s.icon || 'flag'; },
      label: function (i, s) { return 'Etapa ' + (i + 1) + ' · ' + (s.title || ''); },
      sub: function (s) { return (s.modules || []).length + ' módulo(s) · ' + (s.modules || []).reduce(function (a, m) { return a + (m.lessons || []).length; }, 0) + ' lecciones'; },
      onOpen: function (i) { select({ t: 'stage', s: i }); }, make: newStage,
      removeWarn: function (s) { var ls = []; (s.modules || []).forEach(function (m) { ls = ls.concat(m.lessons || []); }); return publishedWarn(ls); } }));
  }
  function paneStage(p, c, s) {
    var st = c.stages[s.s]; if (!st) throw new Error('no stage');
    p.appendChild(head('Etapa ' + (s.s + 1), st.title || 'Etapa', null));
    p.appendChild(form(CS.stage, st, { root: st, after: drawTree }));
    p.appendChild(el('h3', { class: 'bd-sub', text: 'Módulos de esta etapa' }));
    st.modules = st.modules || [];
    p.appendChild(structList(st.modules, { noun: 'módulo', kind: 'module', min1: true, icon: function () { return 'book'; },
      label: function (i, m) { return 'Módulo ' + m.number + ' · ' + (m.title || ''); }, sub: function (m) { return (m.lessons || []).length + ' lecciones'; },
      onOpen: function (i) { select({ t: 'module', s: s.s, m: i }); }, make: function () { return newModule(); },
      removeWarn: function (m) { return publishedWarn(m.lessons || []); } }));
  }
  function paneModule(p, c, s) {
    var m = c.stages[s.s].modules[s.m]; if (!m) throw new Error('no module');
    p.appendChild(head('Etapa ' + (s.s + 1) + ' · Módulo ' + m.number, m.title || 'Módulo', null));
    p.appendChild(form(CS.module, m, { root: m, after: drawTree }));
    p.appendChild(el('h3', { class: 'bd-sub', text: 'Lecciones' }));
    m.lessons = m.lessons || [];
    p.appendChild(structList(m.lessons, { noun: 'lección', kind: 'lesson', parent: m, min1: true, icon: function (l) { return kindIcon(l.kind); },
      label: function (i, l) { return (i + 1) + '. ' + (l.title || ''); }, sub: function (l) { return (l.blocks || []).length + ' bloque(s) · ' + (l.minutes || '?') + ' min' + (B.pubLessons[l.id] ? '' : ' · nueva'); },
      onOpen: function (i) { select({ t: 'lesson', s: s.s, m: s.m, l: i }); }, make: function () { return newLesson(null, m.id); },
      removeWarn: function (l) { return publishedWarn([l]); } }));
  }
  function paneLesson(p, c, s) {
    var m = c.stages[s.s].modules[s.m], l = m.lessons[s.l]; if (!l) throw new Error('no lesson');
    p.appendChild(head('Módulo ' + m.number + ' · Lección ' + (s.l + 1), l.title || 'Lección', null, [
      el('button', { class: 'pn-btn', onclick: function () { preview(l.id); }, html: I('play') + '<span>Ver esta lección</span>' })]));
    p.appendChild(form(CS.lesson, l, { root: l, after: drawTree }));
    p.appendChild(el('p', { class: 'bd-idline', text: 'Identificador: ' + l.id + (B.pubLessons[l.id] ? ' · publicada' : ' · nueva') }));
    p.appendChild(el('h3', { class: 'bd-sub', text: 'Bloques' }));
    l.blocks = l.blocks || [];
    p.appendChild(blockList(l.blocks));
  }

  /* --- bloques --- */
  function blockList(blocks) {
    var box = el('div', { class: 'bd-blocks' });
    var draw = function () {
      box.innerHTML = '';
      blocks.forEach(function (b, i) { box.appendChild(blockCard(blocks, i, draw)); });
      box.appendChild(addBlockBar(function (type) {
        var nb = BLOCKS[type].template(); if (BLOCKS[type].needsId) nb.id = freshBlockId(type);
        blocks.push(nb); touched(true); draw();
        var cards = box.querySelectorAll('.bd-block'); var last = cards[cards.length - 1]; if (last) { last.classList.add('is-open'); last.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      }, blocks));
    };
    draw(); return box;
  }
  function addBlockBar(onAdd, blocks) {
    var groups = {}; Object.keys(BLOCKS).forEach(function (k) { var g = BLOCKS[k].group; (groups[g] = groups[g] || []).push(k); });
    var open = false, menu = el('div', { class: 'bd-palette', hidden: true });
    Object.keys(groups).forEach(function (g) {
      menu.appendChild(el('p', { text: g }));
      menu.appendChild(el('div', { class: 'bd-palette__grid' }, groups[g].map(function (k) {
        var hasQuiz = k === 'quiz' && blocks.some(function (b) { return b.type === 'quiz'; });
        return el('button', { disabled: hasQuiz, title: hasQuiz ? 'Una lección solo puede tener una evaluación' : null, onclick: function () { menu.hidden = true; open = false; onAdd(k); }, html: I(BLOCKS[k].icon) + '<span>' + esc(BLOCKS[k].label) + '</span>' });
      })));
    });
    var btn = el('button', { class: 'bd-add', onclick: function () { open = !open; menu.hidden = !open; }, html: I('sparkle') + '<span>Agregar bloque</span>' });
    return el('div', { class: 'bd-addblock' }, [btn, menu]);
  }
  function blockSummary(b) {
    var d = BLOCKS[b.type] || {};
    var s = d.summary && b[d.summary] ? short(b[d.summary], 70) : '';
    if (!s) { var arr = b.items || b.cards || b.nodes || b.steps || b.columns || b.spaces || b.questions || b.sections; if (arr) s = arr.length + ' elemento(s)'; }
    if (b.type === 'quiz') s = short(b.title, 50) + ' · ' + (b.questions || []).length + ' preguntas · ' + ((b.settings || {}).passingScore || '?') + ' % · ' + ((b.settings || {}).maxAttempts || '?') + ' intentos';
    return s;
  }
  function blockCard(blocks, i, redraw) {
    var b = blocks[i], d = BLOCKS[b.type];
    var card = el('section', { class: 'bd-block' });
    var body = el('div', { class: 'bd-block__body' });
    var sum = el('small', { text: d ? blockSummary(b) : '' });
    var headBtn = el('button', { class: 'bd-block__head', 'aria-expanded': 'false', onclick: function () {
      var o = card.classList.toggle('is-open'); headBtn.setAttribute('aria-expanded', String(o)); if (o && !body.firstChild) fill(); } },
      [el('span', { class: 'bd-block__ic', html: I(d ? d.icon : 'info') }), el('span', { class: 'bd-block__t' }, [el('b', { text: (i + 1) + '. ' + (d ? d.label : 'Tipo desconocido: ' + b.type) }), sum])]);
    function fill() {
      if (!d) { body.appendChild(jsonEditor(b, function (nb) { blocks[i] = nb; touched(true); redraw(); })); return; }
      if (b.id) body.appendChild(el('p', { class: 'bd-idline', text: 'Identificador de la actividad: ' + b.id }));
      body.appendChild(form(d.fields, b, { root: b, after: function () { sum.textContent = blockSummary(b); } }));
      var adv = el('details', { class: 'bd-adv' }, [el('summary', { text: 'Avanzado: editar como JSON' })]);
      adv.addEventListener('toggle', function () { if (adv.open && adv.children.length === 1) adv.appendChild(jsonEditor(b, function (nb) { blocks[i] = nb; touched(true); redraw(); })); });
      body.appendChild(adv);
    }
    card.appendChild(el('div', { class: 'bd-block__bar' }, [headBtn, el('div', { class: 'bd-tools' }, tools(blocks, i, null, {
      removeWarn: function (x) { return x.type === 'quiz' ? 'Es una evaluación: si ya hay intentos registrados, se conservan en el historial pero la lección dejará de exigirla.' : ''; } }, function () {
      // duplicar un bloque con identificador exige uno nuevo
      var ids = usedIds(), seen = {};
      blocks.forEach(function (x) { if (x.id) { if (seen[x.id]) { delete ids[x.id]; x.id = freshBlockId(x.type, ids); } seen[x.id] = 1; } });
      redraw(); }))]));
    card.appendChild(body);
    return card;
  }
  function jsonEditor(obj, onApply) {
    var ta = el('textarea', { class: 'bd-json', spellcheck: 'false' }); ta.value = JSON.stringify(obj, null, 2);
    var msg = el('small', { class: 'bd-f__h' });
    var btn = el('button', { class: 'pn-btn', html: I('check') + '<span>Aplicar JSON</span>', onclick: function () {
      try { var v = JSON.parse(ta.value); if (!v || typeof v !== 'object' || !v.type) throw new Error('Debe ser un objeto con "type".'); onApply(v); toast('Bloque actualizado.'); }
      catch (e) { msg.textContent = 'JSON inválido: ' + e.message; } } });
    return el('div', {}, [ta, el('div', { class: 'bd-row' }, [btn, msg])]);
  }

  /* ---------------- motor de formularios ---------------- */
  function form(fields, obj, ctx) {
    var box = el('div', { class: 'bd-form' });
    fields.forEach(function (f) { box.appendChild(renderField(f, obj, ctx)); });
    return box;
  }
  function changed(ctx) { touched(false); if (ctx && ctx.after) ctx.after(); if (ctx && ctx.onTitle) drawStatus(); }
  function renderField(f, obj, ctx) {
    var v = obj[f.k];
    var set = function (val) { if (val === '' || val == null) delete obj[f.k]; else obj[f.k] = val; changed(ctx); };
    var inp;
    switch (f.type) {
      case 'text': inp = el('input', { type: 'text', value: v == null ? '' : v, oninput: function () { set(inp.value); }, onfocus: armSnap }); break;
      case 'area': inp = el('textarea', { rows: 3, oninput: function () { set(inp.value); autosize(inp); }, onfocus: armSnap }); inp.value = v == null ? '' : v; setTimeout(function () { autosize(inp); }); break;
      case 'html': return htmlField(f, obj, ctx);
      case 'int': inp = el('input', { type: 'number', inputmode: 'numeric', min: f.min, max: f.max, value: v == null ? '' : v, onfocus: armSnap,
        oninput: function () { var n = parseInt(inp.value, 10); set(isNaN(n) ? null : n); } }); break;
      case 'bool': inp = el('input', { type: 'checkbox', class: 'bd-switch', onchange: function () { armSnap(); obj[f.k] = inp.checked; changed(ctx); } }); inp.checked = !!v;
        return el('label', { class: 'bd-f bd-f--bool' }, [inp, el('span', {}, [el('span', { class: 'bd-f__l', text: f.label }), f.help ? el('small', { class: 'bd-f__h', text: f.help }) : null])]);
      case 'icon': return iconField(f, obj, ctx);
      case 'color': return colorField(f, obj, ctx);
      case 'select': case 'badgeref': case 'catref':
        var opts = f.type === 'badgeref' ? [['', 'Sin insignia']].concat((B.content.badges || []).map(function (b) { return [b.id, b.name]; }))
          : f.type === 'catref' ? (ctx.root[f.from] || []).map(function (c) { return [c.id, c.label || c.id]; }) : f.options;
        var cur = -1; opts.forEach(function (o, i) { if (o[0] === v || (v == null && o[0] === '')) cur = i; });
        inp = el('select', { onfocus: armSnap, onchange: function () { var i = +inp.value; if (i < 0) return; set(opts[i][0]); } });
        if (cur < 0) inp.appendChild(el('option', { value: '-1', text: v == null || v === '' ? 'Elige una opción' : 'Valor actual: ' + v, selected: true }));
        opts.forEach(function (o, i) { inp.appendChild(el('option', { value: String(i), text: o[1], selected: i === cur })); });
        break;
      case 'strlist': return strList(f, obj, ctx);
      case 'list': return listField(f, obj, ctx);
      case 'obj': if (!obj[f.k] || typeof obj[f.k] !== 'object') obj[f.k] = {};
        return el('fieldset', { class: 'bd-fs' }, [el('legend', { text: f.label }), form(f.fields, obj[f.k], { root: ctx.root, after: ctx.after })]);
      case 'map': return mapField(f, obj, ctx);
      case 'choices': return choicesField(f, obj, ctx);
      case 'image': return imageField(f, obj, ctx);
      case 'point': return pointField(f, obj, ctx);
      default: inp = el('input', { type: 'text', value: v == null ? '' : JSON.stringify(v), disabled: true });
    }
    return field(f.label, inp, f.help);
  }
  function autosize(t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 420) + 'px'; }
  function htmlField(f, obj, ctx) {
    var ta = el('textarea', { rows: 5, class: 'bd-html', onfocus: armSnap, oninput: function () { obj[f.k] = ta.value; changed(ctx); autosize(ta); } }); ta.value = obj[f.k] || '';
    setTimeout(function () { autosize(ta); });
    var wrap = function (a, z) { return function () {
      var s = ta.selectionStart, e = ta.selectionEnd, t = ta.value; armSnap();
      ta.value = t.slice(0, s) + a + t.slice(s, e) + z + t.slice(e); obj[f.k] = ta.value; changed(ctx); ta.focus(); ta.selectionStart = s + a.length; ta.selectionEnd = e + a.length; }; };
    var bar = el('div', { class: 'bd-htmlbar' }, [
      el('button', { type: 'button', onclick: wrap('<strong>', '</strong>'), html: '<b>N</b>', title: 'Negrita' }),
      el('button', { type: 'button', onclick: wrap('<em>', '</em>'), html: '<i>C</i>', title: 'Cursiva' }),
      el('button', { type: 'button', onclick: wrap('<p>', '</p>'), text: 'Párrafo' }),
      el('button', { type: 'button', onclick: wrap('<ul>\n  <li>', '</li>\n</ul>'), text: 'Lista' }),
      el('button', { type: 'button', onclick: wrap('<li>', '</li>'), text: 'Ítem' }),
      el('button', { type: 'button', onclick: function () { pv.hidden = !pv.hidden; pv.innerHTML = ta.value; }, text: 'Ver resultado' })]);
    var pv = el('div', { class: 'bd-htmlpv lj-prose', hidden: true });
    return el('div', { class: 'bd-f' }, [el('span', { class: 'bd-f__l', text: f.label }), bar, ta, pv, el('small', { class: 'bd-f__h', text: 'Texto con formato básico (HTML): párrafos, negrita, cursiva y listas.' })]);
  }
  function iconField(f, obj, ctx) {
    var prev = el('span', { class: 'bd-iconprev', html: I(obj[f.k] || 'info') });
    var sel = el('select', { onfocus: armSnap, onchange: function () { obj[f.k] = sel.value; prev.innerHTML = I(sel.value); changed(ctx); } });
    var list = SC.ICONS.indexOf(obj[f.k]) < 0 && obj[f.k] ? [obj[f.k]].concat(SC.ICONS) : SC.ICONS;
    if (!obj[f.k]) sel.appendChild(el('option', { value: '', text: 'Elige un ícono' }));
    list.forEach(function (n) { var o = el('option', { value: n, text: n }); if (n === obj[f.k]) o.selected = true; sel.appendChild(o); });
    return el('label', { class: 'bd-f' }, [el('span', { class: 'bd-f__l', text: f.label }), el('span', { class: 'bd-row' }, [prev, sel])]);
  }
  function colorField(f, obj, ctx) {
    var v = /^#[0-9a-f]{6}$/i.test(obj[f.k] || '') ? obj[f.k] : '#000000';
    var hex = el('input', { type: 'text', value: obj[f.k] || '', maxlength: 7, class: 'bd-hex', onfocus: armSnap, oninput: function () { if (/^#[0-9a-f]{6}$/i.test(hex.value)) { pick.value = hex.value; obj[f.k] = hex.value.toUpperCase(); changed(ctx); } } });
    var pick = el('input', { type: 'color', value: v, onfocus: armSnap, oninput: function () { hex.value = pick.value.toUpperCase(); obj[f.k] = hex.value; changed(ctx); } });
    return el('label', { class: 'bd-f' }, [el('span', { class: 'bd-f__l', text: f.label }), el('span', { class: 'bd-row' }, [pick, hex])]);
  }
  function strList(f, obj, ctx) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k], box = el('div', { class: 'bd-strlist' });
    var draw = function () {
      box.innerHTML = '';
      arr.forEach(function (s, i) {
        var inp = f.color ? el('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(s) ? s : '#000000', oninput: function () { arr[i] = inp.value.toUpperCase(); changed(ctx); } })
          : el('textarea', { rows: 1, onfocus: armSnap, oninput: function () { arr[i] = inp.value; changed(ctx); autosize(inp); } });
        if (!f.color) { inp.value = s; setTimeout(function () { autosize(inp); }); }
        box.appendChild(el('div', { class: 'bd-strlist__row' }, [inp, el('div', { class: 'bd-tools' }, tools(arr, i, null, {}, function () { changed(ctx); draw(); }))]));
      });
      box.appendChild(el('button', { class: 'bd-add bd-add--sm', type: 'button', onclick: function () { arr.push(f.color ? '#888888' : ''); touched(true); draw(); var t = box.querySelectorAll('textarea'); if (t.length) t[t.length - 1].focus(); }, html: I('sparkle') + '<span>Agregar ' + (f.item || 'elemento').toLowerCase() + '</span>' }));
    };
    draw();
    return el('div', { class: 'bd-f' }, [el('span', { class: 'bd-f__l', text: f.label }), box]);
  }
  function listField(f, obj, ctx) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k], box = el('div', { class: 'bd-list2' });
    var draw = function (openIdx) {
      box.innerHTML = '';
      arr.forEach(function (it, i) {
        var t = el('small', { text: f.title && it[f.title] ? short(it[f.title], 80) : '' });
        var body = el('div', { class: 'bd-item__body' });
        var card = el('div', { class: 'bd-item' + (openIdx === i ? ' is-open' : '') });
        var fill = function () { body.appendChild(form(f.fields, it, { root: ctx.root, after: function () { t.textContent = f.title && it[f.title] ? short(it[f.title], 80) : ''; if (ctx.after) ctx.after(); } })); };
        var hb = el('button', { class: 'bd-item__head', type: 'button', onclick: function () { if (card.classList.toggle('is-open') && !body.firstChild) fill(); } },
          [el('b', { text: (f.item || 'Elemento') + ' ' + (i + 1) }), t]);
        card.appendChild(el('div', { class: 'bd-item__bar' }, [hb, el('div', { class: 'bd-tools' }, tools(arr, i, null, { removeWarn: ctx.onRemove ? function () { return ''; } : null }, function () {
          if (ctx.onRemove && arr.indexOf(it) < 0) ctx.onRemove(it);
          if (f.autoId) fixIds(arr, f.autoId); changed(ctx); draw(); }))]));
        card.appendChild(body);
        if (openIdx === i) fill();
        box.appendChild(card);
      });
      box.appendChild(el('button', { class: 'bd-add bd-add--sm', type: 'button', onclick: function () {
        var n = arr.length ? clone(arr[arr.length - 1]) : {};
        Object.keys(n).forEach(function (k) { if (typeof n[k] === 'string' && k !== 'icon' && k !== 'risk' && k !== 'scene' && k !== 'color' && k !== 'answer') n[k] = ''; if (Array.isArray(n[k]) && f.fields.some(function (x) { return x.k === k && (x.type === 'list'); })) n[k] = n[k].slice(0, 1); });
        if (f.autoId) { delete n.id; arr.push(n); fixIds(arr, f.autoId); } else arr.push(n);
        touched(true); draw(arr.length - 1); }, html: I('sparkle') + '<span>Agregar ' + (f.item || 'elemento').toLowerCase() + '</span>' }));
    };
    draw();
    return el('div', { class: 'bd-f' }, [el('span', { class: 'bd-f__l', text: f.label }), box]);
  }
  function fixIds(arr, prefix) {
    var seen = {};
    arr.forEach(function (x) { if (x.id && !seen[x.id]) seen[x.id] = 1; else x.id = null; });
    arr.forEach(function (x) { if (!x.id) { var k = 1; while (seen[prefix + k]) k++; x.id = prefix + k; seen[x.id] = 1; } });
  }
  function mapField(f, obj, ctx) {
    if (!obj[f.k] || typeof obj[f.k] !== 'object') obj[f.k] = {};
    var m = obj[f.k];
    return el('fieldset', { class: 'bd-fs' }, [el('legend', { text: f.label })].concat(f.keys.map(function (k) {
      if (!m[k[0]]) m[k[0]] = { name: k[1] };
      return el('div', { class: 'bd-maprow' }, [el('b', { text: k[1] }), form(f.fields, m[k[0]], ctx)]);
    })));
  }
  function choicesField(f, obj, ctx) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = ['', ''];
    var arr = obj[f.k], box = el('div', { class: 'bd-choices', role: 'radiogroup', 'aria-label': f.label }), name = 'c' + Math.random().toString(36).slice(2);
    var draw = function () {
      box.innerHTML = '';
      arr.forEach(function (o, i) {
        var r = el('input', { type: 'radio', name: name, 'aria-label': 'Marcar opción ' + (i + 1) + ' como correcta', onchange: function () { armSnap(); obj[f.correct] = i; changed(ctx); draw(); } });
        r.checked = obj[f.correct] === i;
        var t = el('textarea', { rows: 1, onfocus: armSnap, oninput: function () { arr[i] = t.value; changed(ctx); autosize(t); } }); t.value = o; setTimeout(function () { autosize(t); });
        var del = el('button', { class: 'bd-tool is-danger', type: 'button', 'aria-label': 'Eliminar opción', disabled: arr.length <= 2, html: '✕', onclick: function () {
          armSnap(); arr.splice(i, 1); if (obj[f.correct] === i) delete obj[f.correct]; else if (obj[f.correct] > i) obj[f.correct]--; changed(ctx); draw(); } });
        box.appendChild(el('div', { class: 'bd-choice' + (r.checked ? ' is-correct' : '') }, [el('label', { class: 'bd-choice__r' }, [r, el('span', { text: r.checked ? 'Correcta' : String.fromCharCode(65 + i) })]), t, del]));
      });
      box.appendChild(el('button', { class: 'bd-add bd-add--sm', type: 'button', onclick: function () { arr.push(''); touched(true); draw(); }, html: I('sparkle') + '<span>Agregar opción</span>' }));
    };
    draw();
    return el('div', { class: 'bd-f' }, [el('span', { class: 'bd-f__l', text: f.label + ' · marca la correcta' }), box]);
  }
  function imageField(f, obj, ctx) {
    var img = el('img', { class: 'bd-imgprev', alt: '', src: assetSrc(obj[f.k]) || null });
    var txt = el('input', { type: 'text', value: obj[f.k] || '', placeholder: 'marcas/cliente/logo.png o https://…', onfocus: armSnap,
      oninput: function () { obj[f.k] = txt.value; img.src = assetSrc(txt.value); changed(ctx); } });
    var file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/svg+xml,image/webp', hidden: true });
    var msg = el('small', { class: 'bd-f__h', text: 'PNG, JPG, SVG o WEBP de hasta 3 MB. Se publica en el almacenamiento de GECA.' });
    file.onchange = function () {
      var fl = file.files[0]; if (!fl) return;
      if (fl.size > 3145728) { msg.textContent = 'El archivo supera 3 MB.'; return; }
      msg.textContent = 'Subiendo…';
      var path = B.slug + '/' + Date.now() + '-' + slugify(fl.name.replace(/\.[^.]+$/, '')) + (fl.name.match(/\.[a-z0-9]+$/i) || [''])[0].toLowerCase();
      B.sb.storage.from(CFG.bucket).upload(path, fl, { upsert: false, contentType: fl.type }).then(function (r) {
        if (r.error) throw r.error;
        var url = B.sb.storage.from(CFG.bucket).getPublicUrl(path).data.publicUrl;
        armSnap(); obj[f.k] = url; txt.value = url; img.src = url; changed(ctx); msg.textContent = 'Imagen subida.';
      }).catch(function (e) { msg.textContent = 'No se pudo subir: ' + friendly(e); });
    };
    var up = el('button', { class: 'pn-btn', type: 'button', onclick: function () { file.click(); }, html: I('download') + '<span>Subir imagen</span>' });
    var bg = /OnDark/.test(f.k) ? ' is-dark' : '';
    return el('div', { class: 'bd-f' }, [el('span', { class: 'bd-f__l', text: f.label }), el('div', { class: 'bd-imgbox' + bg }, [img]), el('div', { class: 'bd-row' }, [txt, up]), file, msg]);
  }
  function pointField(f, obj, ctx) {
    var box = el('div', { class: 'bd-point', title: 'Haz clic para ubicar' });
    var dot = el('span', { class: 'bd-point__dot' });
    var t = (B.content.theme || {}).colors || {};
    var paint = function () {
      var parentScene = ctx.scene || (findSceneFor(obj) || 'desk');
      box.innerHTML = (window.LJ && LJ.scene ? LJ.scene(parentScene) : '');
      (spaceOf(obj) || []).forEach(function (h, i) { if (h === obj) return;
        box.appendChild(el('span', { class: 'bd-point__other', title: h.label || ('Peligro ' + (i + 1)), style: 'left:' + (h.x || 0) + '%;top:' + (h[f.yKey] || 0) + '%' })); });
      box.appendChild(dot);
      dot.style.left = (obj.x || 0) + '%'; dot.style.top = (obj[f.yKey] || 0) + '%';
    };
    ['primary', 'accent', 'accentStrong', 'accentSoft', 'highlight', 'soft', 'bg', 'text', 'muted'].forEach(function (k) {
      var map = { primary: '--t-primary', accent: '--t-accent', accentStrong: '--t-accent-strong', accentSoft: '--t-accent-soft', highlight: '--t-highlight', soft: '--t-soft', bg: '--t-bg', text: '--t-text', muted: '--t-muted' };
      if (t[k]) box.style.setProperty(map[k], t[k]);
    });
    box.addEventListener('click', function (e) {
      var r = box.getBoundingClientRect(); armSnap();
      obj.x = Math.max(0, Math.min(100, Math.round((e.clientX - r.left) * 100 / r.width)));
      obj[f.yKey] = Math.max(0, Math.min(100, Math.round((e.clientY - r.top) * 100 / r.height)));
      lab.textContent = 'Horizontal ' + obj.x + ' % · vertical ' + obj[f.yKey] + ' %'; paint(); changed(ctx);
    });
    var lab = el('small', { class: 'bd-f__h', text: 'Horizontal ' + (obj.x || 0) + ' % · vertical ' + (obj[f.yKey] || 0) + ' %' });
    paint();
    return el('div', { class: 'bd-f' }, [el('span', { class: 'bd-f__l', text: f.label }), box, lab, f.help ? el('small', { class: 'bd-f__h', text: f.help }) : null]);
  }
  function spaceOf(hazard) {
    var found = null;
    lessonsOf(B.content).forEach(function (l) { (l.blocks || []).forEach(function (b) { if (b.type === 'office') (b.spaces || []).forEach(function (s) { if ((s.hazards || []).indexOf(hazard) > -1) found = s.hazards; }); }); });
    return found;
  }
  function findSceneFor(hazard) {
    var found = null;
    lessonsOf(B.content).forEach(function (l) { (l.blocks || []).forEach(function (b) { if (b.type === 'office') (b.spaces || []).forEach(function (s) { if ((s.hazards || []).indexOf(hazard) > -1) found = s.scene; }); }); });
    return found;
  }

  /* --- refuerzo, notas, revisión --- */
  function paneReinf(p, c) {
    p.appendChild(head('Complementos', 'Ruta de refuerzo', 'Se activa cuando un participante agota los intentos de una evaluación sin aprobarla: guía integral más evaluación integral.'));
    var on = el('input', { type: 'checkbox', class: 'bd-switch' }); on.checked = !!c.reinforcement;
    on.onchange = function () {
      if (!on.checked && !confirm('¿Desactivar la ruta de refuerzo? Se quitará su guía y su evaluación del borrador.')) { on.checked = true; return; }
      if (on.checked) c.reinforcement = c.reinforcement || SC.reinforcementTemplate(); else delete c.reinforcement;
      touched(true); drawTree(); drawPane();
    };
    p.appendChild(el('label', { class: 'bd-f bd-f--bool' }, [on, el('span', {}, [el('span', { class: 'bd-f__l', text: 'Ruta de refuerzo activa en este curso' }),
      el('small', { class: 'bd-f__h', text: 'El envío del correo y las copias se configuran en "Ajustes del curso".' })])]));
    if (!c.reinforcement) return;
    var r = c.reinforcement;
    p.appendChild(form(CS.reinforcement, r, { root: r }));
    r.guide = r.guide || SC.reinforcementTemplate().guide; r.quiz = r.quiz || SC.reinforcementTemplate().quiz; r.quiz.reinforcement = true;
    p.appendChild(el('h3', { class: 'bd-sub', text: 'Guía integral' }));
    p.appendChild(form(BLOCKS.guide.fields, r.guide, { root: r.guide }));
    p.appendChild(el('h3', { class: 'bd-sub', text: 'Evaluación integral' }));
    p.appendChild(form(BLOCKS.quiz.fields, r.quiz, { root: r.quiz }));
  }
  function paneNotes(p, c) {
    p.appendChild(head('Complementos', 'Notas internas', 'Pendientes de validación, fuentes y decisiones. Nunca se envían al participante.'));
    p.appendChild(strList({ k: 'reviewNotes', label: 'Notas', item: 'Nota' }, c, { root: c }));
  }
  function paneCheck(p) {
    p.appendChild(head('Publicación', 'Revisión antes de publicar', 'Esta revisión la hace el servidor cada vez que se guarda el borrador. Publicar exige que no haya pendientes.',
      [el('button', { class: 'pn-btn', onclick: function () { (B.dirty ? save() : rpc('lj_validate_course', { p_content: B.content }).then(function (e) { B.errors = e; })).then(function () { drawStatus(); drawTree(); drawPane(); }); }, html: I('refresh') + '<span>Revisar de nuevo</span>' })]));
    if (!B.errors.length) { p.appendChild(el('div', { class: 'pn-empty', html: I('check') + '<div><b>Todo en orden</b><p>El borrador cumple las reglas de estructura y de evaluación. Puedes publicarlo.</p></div>' })); return; }
    p.appendChild(el('ul', { class: 'bd-errs' }, B.errors.map(function (e) {
      return el('li', {}, [el('button', { onclick: function () { goToPath(e.path); }, html: '<b>' + esc(e.path) + '</b><span>' + esc(e.msg) + '</span>' })]);
    })));
  }
  function goToPath(path) {
    var m = path.match(/Etapa (\d+)(?: › Módulo (\d+))?(?: › Lección (\d+))?(?: › Bloque (\d+))?/), c = B.content;
    if (/^Ruta de refuerzo/.test(path)) return select({ t: 'reinf' });
    if (/^Insignias/.test(path)) return select({ t: 'badges' });
    if (/^Ficha|^Curso/.test(path)) return select({ t: 'meta' });
    if (!m) return;
    var si = +m[1] - 1, mi = -1;
    if (m[2]) (c.stages[si].modules || []).forEach(function (x, i) { if (String(x.number) === m[2]) mi = i; });
    if (m[3] && mi > -1) { select({ t: 'lesson', s: si, m: mi, l: +m[3] - 1 });
      if (m[4]) { var card = document.querySelectorAll('.bd-block')[+m[4] - 1]; if (card) { card.querySelector('.bd-block__head').click(); card.scrollIntoView({ block: 'start' }); } } return; }
    if (mi > -1) return select({ t: 'module', s: si, m: mi });
    select({ t: 'stage', s: si });
  }

  /* --- ajustes del curso (servidor) --- */
  function paneSettings(p) {
    var c = B.info.course, rs = (c.settings && c.settings.reinforcement) || {};
    p.appendChild(head('Publicación', 'Ajustes del curso', 'Estos ajustes se guardan de inmediato y no generan una versión nueva del contenido.'));
    var st = el('select', {}, [['draft', 'Borrador (los participantes no pueden iniciarlo)'], ['published', 'Publicado (abierto a sus participantes)'], ['archived', 'Archivado (cerrado; se conservan los resultados)']].map(function (o) {
      var op = el('option', { value: o[0], text: o[1] }); if (o[0] === c.status) op.selected = true; return op; }));
    var toLocal = function (d) { if (!d) return ''; var x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
    var from = el('input', { type: 'datetime-local', value: toLocal(c.available_from) }), until = el('input', { type: 'datetime-local', value: toLocal(c.available_until) });
    var en = el('input', { type: 'checkbox', class: 'bd-switch' }); en.checked = rs.enabled !== false;
    var cc = el('textarea', { rows: 2, placeholder: 'correo@organizacion.com' }); cc.value = (rs.cc || []).join('\n');
    var test = el('input', { type: 'email', value: rs.testRecipient || '' });
    var msg = el('p', { class: 'pn-msg', role: 'alert' });
    var btn = el('button', { class: 'pn-btn pn-btn--dark', html: I('save') + '<span>Guardar ajustes</span>', onclick: function () {
      msg.textContent = ''; btn.disabled = true;
      var list = cc.value.split(/[\s,;]+/).map(function (x) { return x.trim(); }).filter(Boolean);
      rpc('lj_admin_update_course', { p_slug: B.slug, p_patch: { status: st.value, available_from: from.value ? new Date(from.value).toISOString() : '', available_until: until.value ? new Date(until.value).toISOString() : '',
        reinforcement: { enabled: en.checked, cc: list, testRecipient: test.value.trim() } } })
        .then(function (course) { B.info.course = course; btn.disabled = false; toast('Ajustes guardados.'); drawPane(); })
        .catch(function (e) { msg.textContent = friendly(e); btn.disabled = false; });
    } });
    var url = (c.settings && c.settings.publicUrl || 'https://gecacreativo.com/aprende/') + '?curso=' + B.slug;
    p.appendChild(el('div', { class: 'bd-form' }, [
      el('dl', { class: 'pn-dl' }, [el('dt', { text: 'Organización' }), el('dd', { text: c.empresa || '—' }), el('dt', { text: 'Identificador' }), el('dd', { text: B.slug }),
        el('dt', { text: 'Enlace para participantes' }), el('dd', {}, [el('a', { href: url, target: '_blank', rel: 'noopener', text: url })]),
        el('dt', { text: 'Versión publicada' }), el('dd', { text: c.published_version ? 'v' + c.published_version : 'Sin publicar' })]),
      field('Estado', st), el('div', { class: 'bd-row2' }, [field('Disponible desde (opcional)', from), field('Disponible hasta (opcional)', until)]),
      el('fieldset', { class: 'bd-fs' }, [el('legend', { text: 'Correo de la ruta de refuerzo' }),
        el('label', { class: 'bd-f bd-f--bool' }, [en, el('span', {}, [el('span', { class: 'bd-f__l', text: 'Enviar correo al activarse el refuerzo' })])]),
        field('Copias (CC) a la organización', cc, 'Uno por línea. Ej.: la persona responsable de SST.'),
        field('Destinatario de pruebas', test, 'Los correos de participantes de prueba solo llegan aquí, sin copia a la organización.')]),
      msg, btn]));
  }

  /* --- participantes (builder-people.js) --- */
  function panePeople(p) {
    if (!window.LJPeople) { p.appendChild(el('p', { text: 'No se pudo cargar la sección de participantes.' })); return; }
    LJPeople.render(p, { slug: B.slug, rpc: rpc, el: el, I: I, esc: esc, fmt: fmt, toast: toast, modal: modal, field: field });
  }

  /* --- historial --- */
  function paneHistory(p) {
    var info = B.info;
    p.appendChild(head('Publicación', 'Historial de versiones', 'Cada publicación queda guardada. Puedes descargar cualquier versión o usarla como punto de partida del borrador.', [
      el('button', { class: 'pn-btn', onclick: exportJson, html: I('download') + '<span>Exportar borrador (JSON)</span>' }),
      el('button', { class: 'pn-btn', onclick: importJson, html: I('refresh') + '<span>Importar JSON al borrador</span>' })]));
    if (info.draft && info.course.published_version) p.appendChild(el('div', { class: 'pn-empty' }, [el('span', { html: I('info') }), el('div', {}, [el('b', { text: 'Hay un borrador sin publicar (v' + info.draft.version + ')' }),
      el('p', { text: 'Guardado ' + fmt(info.draft.saved_at) + '. Si lo descartas, el editor vuelve a la versión publicada.' }),
      el('button', { class: 'pn-btn', onclick: function () {
        if (!confirm('¿Descartar todos los cambios del borrador? Esta acción no se puede deshacer.')) return;
        B.dirty = false; rpc('lj_admin_discard_draft', { p_slug: B.slug }).then(function () { toast('Borrador descartado.'); openCourse(B.slug); }).catch(function (e) { toast(friendly(e), 'error'); }); }, html: I('x') + '<span>Descartar borrador</span>' })])]));
    p.appendChild(el('div', { class: 'pn-tablewrap' }, [el('table', { class: 'pn-t' }, [
      el('thead', { html: '<tr><th>Versión</th><th>Estado</th><th>Notas</th><th>Fecha</th><th>Lecciones</th><th></th></tr>' }),
      el('tbody', {}, info.versions.map(function (v) {
        var live = v.version === info.course.published_version;
        return el('tr', {}, [el('td', { html: '<b>v' + v.version + '</b>' }), el('td', { html: v.published_at ? (live ? '<span class="bd-status is-published">En uso</span>' : 'Publicada') : '<span class="bd-status is-pending">Borrador</span>' }),
          el('td', { text: v.notes || '—' }), el('td', { text: fmt(v.published_at || v.created_at) + (v.by ? ' · ' + v.by : '') }), el('td', { class: 'num', text: String(v.lessons) }),
          el('td', {}, [el('button', { class: 'pn-btn', onclick: function () { rpc('lj_admin_version', { p_slug: B.slug, p_version: v.version }).then(function (c) { download(c, B.slug + '-v' + v.version + '.json'); }); }, html: I('download') + '<span>JSON</span>' }),
            v.published_at ? el('button', { class: 'pn-btn', onclick: function () {
              if (!confirm('¿Usar la versión ' + v.version + ' como borrador? Reemplaza el borrador actual.')) return;
              B.dirty = false; rpc('lj_admin_restore_version', { p_slug: B.slug, p_version: v.version }).then(function () { toast('Versión ' + v.version + ' restaurada como borrador.'); openCourse(B.slug); }).catch(function (e) { toast(friendly(e), 'error'); }); }, html: I('refresh') + '<span>Restaurar</span>' }) : null])]);
      }))])]));
  }
  function download(obj, name) { var bl = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }); var a = el('a', { href: URL.createObjectURL(bl), download: name }); document.body.appendChild(a); a.click(); a.remove(); }
  function exportJson() { download(B.content, B.slug + '-borrador.json'); }
  function importJson() {
    var f = el('input', { type: 'file', accept: '.json,application/json' });
    f.onchange = function () { readJsonFile(f.files[0]).then(function (c) {
      if (!confirm('¿Reemplazar el contenido del borrador con el archivo? Puedes deshacer con Ctrl+Z.')) return;
      snapshot(); B.content = c; commit(); B.dirty = true; drawEditor(); save(); toast('Archivo importado al borrador.');
    }).catch(function (e) { toast(e.message, 'error'); }); };
    f.click();
  }

  /* ---------------- vista previa y publicación ---------------- */
  function preview(lessonId) {
    mirrorPreview();
    var id = typeof lessonId === 'string' ? lessonId : (B.sel.t === 'lesson' ? B.content.stages[B.sel.s].modules[B.sel.m].lessons[B.sel.l].id : null);
    window.open('../?vista=previa&borrador=' + encodeURIComponent(B.slug) + (id ? '#/leccion/' + encodeURIComponent(id) : ''), 'lj-preview-' + B.slug);
    if (B.dirty) save();
  }
  function publishDialog() {
    (B.dirty ? save() : Promise.resolve()).then(function () {
      if (B.dirty) return;
      return rpc('lj_validate_course', { p_content: B.content }).then(function (e) { B.errors = e || []; drawStatus(); drawTree(); });
    }).then(function () {
      if (B.dirty) { toast('No se pudo guardar el borrador. Revisa tu conexión.', 'error'); return; }
      if (!B.info.draft) { toast('No hay cambios en borrador para publicar.'); return; }
      if (B.errors.length) { B.sel = { t: 'check' }; drawTree(); drawPane(); toast('Resuelve los pendientes antes de publicar.', 'error'); return; }
      var notes = el('textarea', { rows: 3, placeholder: 'Ej.: Se actualizaron las preguntas del Módulo 2.' });
      var msg = el('div', { class: 'bd-impact' });
      var c = B.info.course;
      var body = el('div', { class: 'bd-form' }, [
        el('p', { html: 'Vas a publicar la <b>versión ' + B.info.draft.version + '</b> de <b>' + esc(B.content.title) + '</b>' + (c.published_version ? ' (reemplaza la v' + c.published_version + ')' : '') + '.' }),
        el('ul', { class: 'bd-ul' }, [el('li', { text: 'Los participantes que no han terminado pasan a la nueva versión y conservan las lecciones que ya completaron.' }),
          el('li', { text: 'Quienes ya terminaron conservan la versión con la que terminaron.' }),
          c.status !== 'published' ? el('li', { text: 'El curso quedará en estado "Publicado".' }) : null]),
        field('¿Qué cambió? (queda en el historial)', notes), msg]);
      var go = el('button', { class: 'pn-btn pn-btn--dark', html: I('flag') + '<span>Publicar</span>' });
      var m = modal('Publicar versión', body, [go]);
      var run = function (confirmed) {
        go.disabled = true;
        rpc('lj_admin_publish', { p_slug: B.slug, p_notes: notes.value.trim() || null, p_confirm: confirmed }).then(function (r) {
          go.disabled = false;
          if (r.errors) { m.close(); B.errors = r.errors; B.sel = { t: 'check' }; drawTree(); drawPane(); return; }
          if (r.needs_confirm) {
            var im = r.impact;
            msg.innerHTML = '<b>' + I('info') + ' Esta publicación afecta a participantes en curso</b><ul>' +
              (im.affected_participants ? '<li>' + im.affected_participants + ' participante(s) completaron lecciones que ya no están en esta versión (' + esc(im.removed_lessons.join(', ')) + '). Su avance se recalcula sin ellas.</li>' : '') +
              (im.open_attempts ? '<li>' + im.open_attempts + ' intento(s) abierto(s) de evaluaciones que cambiaron (' + esc(im.changed_quizzes.join(', ')) + ') se anularán sin descontar intentos: el participante la vuelve a empezar.</li>' : '') + '</ul>';
            go.innerHTML = I('flag') + '<span>Entiendo, publicar</span>'; go.onclick = function () { run(true); };
            return;
          }
          m.close(); toast('Versión ' + r.version + ' publicada.');
          openCourse(B.slug);
        }).catch(function (e) { go.disabled = false; msg.textContent = friendly(e); });
      };
      go.onclick = function () { run(false); };
    });
  }

  // Lectura para diagnóstico (no modifica nada)
  window.LJBuilder = { content: function () { return B.content ? clone(B.content) : null; }, dirty: function () { return B.dirty; } };
  boot();
})();
