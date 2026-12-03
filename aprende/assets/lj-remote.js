/* GECA Learning Journeys — conexión con Supabase
 * - Ingreso del participante: cédula + correo -> Edge Function "lj-auth" -> sesión de Supabase.
 * - RemoteStore: guarda el avance en la base de datos mediante funciones validadas (RPC).
 * La clave publicable es pública por diseño: la seguridad la dan las políticas RLS y las funciones.
 */
(function () {
  'use strict';
  var CFG = window.LJ_CONFIG = window.LJ_CONFIG || {
    supabaseUrl: 'https://aynfjhepnsidssrxblat.supabase.co',
    supabaseKey: 'sb_publishable_WdFUbarKlUsg-de3J0vnAg_TQkQWGfq',
    authFunction: 'lj-auth'
  };

  var sb = null;
  function client() {
    if (sb) return sb;
    if (!window.supabase || !window.supabase.createClient) throw new Error('No se pudo cargar la librería de Supabase.');
    // storageKey propio: no se mezcla con la sesión del Portal de clientes en el mismo dominio
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'lj-auth', detectSessionInUrl: false }
    });
    return sb;
  }

  var MESSAGES = {
    lj_no_participant: 'Tu usuario no está habilitado como participante.',
    lj_no_course: 'Este curso no está asignado a tu organización.',
    lj_course_unavailable: 'Este curso no está disponible en este momento.',
    lj_not_enrolled: 'Aún no estás inscrito en este curso.',
    lj_locked: 'Completa primero la actividad anterior.',
    lj_quiz_required: 'Presenta la evaluación para continuar.',
    lj_no_attempts: 'Ya usaste todos los intentos disponibles para esta evaluación.',
    lj_no_open_attempt: 'La evaluación se reinició. Vuelve a comenzarla.',
    lj_wrong_question: 'La evaluación cambió en otro dispositivo. Recarga la página para continuar.'
  };
  function friendly(err) {
    var msg = (err && (err.message || err.error_description || err.error)) || '';
    var code = Object.keys(MESSAGES).filter(function (k) { return msg.indexOf(k) > -1; })[0];
    var e = new Error(code ? MESSAGES[code] : (/fetch|network|Failed/i.test(msg) ? 'Sin conexión. Revisa tu internet e inténtalo de nuevo.' : 'Ocurrió un error inesperado. Inténtalo de nuevo.'));
    e.code = code || 'lj_error'; e.cause = err;
    return e;
  }
  function rpc(name, args) {
    return client().rpc(name, args || {}).then(function (r) { if (r.error) throw friendly(r.error); return r.data; },
      function (e) { throw friendly(e); });
  }

  var Auth = {
    /* Devuelve la sesión vigente o null */
    session: function () {
      return client().auth.getSession().then(function (r) { return (r.data && r.data.session) || null; });
    },
    login: function (cedula, email) {
      return fetch(CFG.supabaseUrl + '/functions/v1/' + CFG.authFunction, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: CFG.supabaseKey },
        body: JSON.stringify({ cedula: String(cedula || ''), email: String(email || '') })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          if (!res.ok || !body.token_hash) throw new Error(body.error || 'No pudimos validar tu ingreso.');
          return client().auth.verifyOtp({ token_hash: body.token_hash, type: 'email' });
        });
      }, function () { throw new Error('Sin conexión. Revisa tu internet e inténtalo de nuevo.'); })
      .then(function (r) { if (r.error) throw new Error('No pudimos abrir tu sesión. Inténtalo de nuevo.'); return r.data.session; });
    },
    logout: function () { return client().auth.signOut(); },
    myCourses: function () { return rpc('lj_my_courses'); },
    getJourney: function (slug) { return rpc('lj_get_journey', { p_slug: slug }); },
    // ¿Este participante también administra el seguimiento de su organización (o es de GECA)?
    panelAccess: function () { return rpc('lj_my_panel_access').then(function (r) { return !!(r && r.panel); }, function () { return false; }); }
  };

  /* ================= RemoteStore ================= */
  function RemoteStore(slug) {
    this.remote = true; this.slug = slug;
    this._pending = null; this._timer = null; this._inflight = Promise.resolve();
    this.onStatus = function () {};
    var self = this;
    window.addEventListener('pagehide', function () { self.flush(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') self.flush(); });
  }
  /* El estado de interfaz se agrupa (600 ms) para no enviar una petición por clic */
  RemoteStore.prototype.saveUi = function (blocks, currentLessonId) {
    var self = this;
    this._pending = { blocks: blocks, current: currentLessonId };
    clearTimeout(this._timer);
    this._timer = setTimeout(function () { self.flush(); }, 600);
  };
  RemoteStore.prototype.flush = function (attempt) {
    var self = this;
    clearTimeout(this._timer);
    if (!this._pending) return this._inflight;
    var p = this._pending; this._pending = null;
    this.onStatus('saving');
    this._inflight = this._inflight.then(function () {
      return rpc('lj_save_ui', { p_slug: self.slug, p_blocks: p.blocks, p_current_lesson: p.current });
    }).then(function () { self.onStatus('saved'); }, function (e) {
      // reintenta hasta 3 veces conservando lo más reciente
      if (!self._pending) self._pending = p;
      var n = (attempt || 0) + 1;
      self.onStatus('error', e);
      if (n <= 3) setTimeout(function () { self.flush(n); }, 1500 * n);
    });
    return this._inflight;
  };
  RemoteStore.prototype.completeLesson = function (lessonId) {
    return rpc('lj_complete_lesson', { p_slug: this.slug, p_lesson: lessonId });
  };
  RemoteStore.prototype.quizStart = function (quizId) {
    var self = this;
    return this.flush().then(function () { return rpc('lj_quiz_start', { p_slug: self.slug, p_quiz: quizId }); });
  };
  RemoteStore.prototype.quizAnswer = function (quizId, q, choice) {
    return rpc('lj_quiz_answer', { p_slug: this.slug, p_quiz: quizId, p_question: q, p_choice: choice });
  };

  window.LJ = window.LJ || {};
  window.LJ.Auth = Auth;
  window.LJ.RemoteStore = RemoteStore;
})();
