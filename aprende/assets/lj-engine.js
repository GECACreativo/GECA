/* GECA Learning Journeys — motor de cursos
 * - Indexa un curso (JSON lj-course@1) en una lista lineal de lecciones.
 * - Calcula el avance REAL a partir de lecciones completadas.
 * - Toda escritura pasa por un "store":
 *     · RemoteStore (Supabase): el servidor valida secuencia, califica evaluaciones y otorga insignias.
 *     · LocalStore (vista previa de GECA): mismas reglas, ejecutadas en el navegador.
 */
(function () {
  'use strict';
  var own = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };

  function indexCourse(course) {
    var lessons = [], modules = [], stages = [];
    course.stages.forEach(function (st, si) {
      var stage = { ref: st, index: si, modules: [], lessonIds: [] };
      stages.push(stage);
      st.modules.forEach(function (md) {
        var mod = { ref: md, stage: stage, lessonIds: [] };
        modules.push(mod); stage.modules.push(mod);
        (md.lessons || []).forEach(function (ls) {
          var entry = { ref: ls, module: mod, stage: stage, index: lessons.length };
          lessons.push(entry); mod.lessonIds.push(ls.id); stage.lessonIds.push(ls.id);
        });
      });
    });
    var byId = {};
    lessons.forEach(function (l) { byId[l.ref.id] = l; });
    return { course: course, lessons: lessons, modules: modules, stages: stages, byId: byId };
  }

  function emptyState(course) {
    return {
      courseId: course.id, version: course.version,
      startedAt: null, lastActivity: null, currentLessonId: null, completedAt: null,
      lessons: {},   // lessonId -> { completedAt }
      blocks: {},    // "lessonId/blockId" -> { done, data }   (estado de interfaz)
      quizzes: {},   // quizId -> { attempts:[{correct,total,score,passed,at}], best, passed, open:{attemptNo, answered} }
      badges: {},    // badgeId -> fecha
      reinforcement: null,   // { status: pendiente|en_curso|aprobado|no_aprobado, failedQuizzes:[], score }
      compliance: null
    };
  }

  /* Estado que devuelve el servidor -> estado del motor */
  function fromServer(course, s) {
    var st = emptyState(course), e = s.enrollment || {};
    st.startedAt = e.startedAt || null; st.lastActivity = e.lastActivity || null;
    st.currentLessonId = e.currentLessonId || null; st.completedAt = e.completedAt || null;
    st.lessons = s.lessons || {}; st.badges = s.badges || {}; st.blocks = s.blocks || {}; st.quizzes = s.quizzes || {};
    st.reinforcement = s.reinforcement || null; st.compliance = e.compliance || null;
    return st;
  }

  /* ================= Store local (vista previa) ================= */
  function LocalStore(key) { this.key = 'lj:' + key; this.remote = false; }
  LocalStore.prototype.load = function () {
    try { var raw = localStorage.getItem(this.key); return Promise.resolve(raw ? JSON.parse(raw) : null); }
    catch (e) { return Promise.resolve(null); }
  };
  LocalStore.prototype.save = function (state) {
    try { localStorage.setItem(this.key, JSON.stringify(state)); } catch (e) { /* sin almacenamiento */ }
    return Promise.resolve(true);
  };
  LocalStore.prototype.reset = function () {
    try { localStorage.removeItem(this.key); } catch (e) {}
    return Promise.resolve(true);
  };

  /* ================= Journey ================= */
  function Journey(course, store, initialState) {
    this.idx = indexCourse(course);
    this.course = course;
    this.store = store;
    this.state = initialState || emptyState(course);
    this.listeners = [];
  }

  Journey.prototype.init = function () {
    var self = this;
    if (this.store.remote) return Promise.resolve(this);
    return this.store.load().then(function (s) {
      if (s && s.courseId === self.course.id) self.state = Object.assign(emptyState(self.course), s);
      return self;
    });
  };

  Journey.prototype.on = function (fn) { this.listeners.push(fn); };
  Journey.prototype.emit = function (evt, data) { this.listeners.forEach(function (fn) { fn(evt, data); }); };

  Journey.prototype.touch = function () {
    var now = new Date().toISOString();
    if (!this.state.startedAt) this.state.startedAt = now;
    this.state.lastActivity = now;
    this.persistUi();
  };
  /* Guarda el estado de interfaz. Local: inmediato. Servidor: agrupado y con reintento. */
  Journey.prototype.persistUi = function () {
    if (this.store.remote) this.store.saveUi(this.state.blocks, this.state.currentLessonId);
    else this.store.save(this.state);
  };
  Journey.prototype.applyServerState = function (s) {
    if (!s) return;
    var keepBlocks = this.state.blocks;   // la interfaz local es la más reciente
    this.state = fromServer(this.course, s);
    this.state.blocks = Object.assign({}, this.state.blocks, keepBlocks);
  };

  Journey.prototype.isLessonDone = function (id) { return own(this.state.lessons, id); };
  Journey.prototype.isLessonUnlocked = function (id) {
    var l = this.idx.byId[id];
    if (!l) return false;
    if (this.course.sequential === false || l.index === 0) return true;
    return this.isLessonDone(this.idx.lessons[l.index - 1].ref.id);
  };

  Journey.prototype.blockKey = function (lessonId, block, i) { return lessonId + '/' + (block.id || ('b' + i)); };
  Journey.prototype.getBlock = function (key) { return own(this.state.blocks, key) ? this.state.blocks[key] : null; };
  Journey.prototype.setBlock = function (key, patch) {
    this.state.blocks[key] = Object.assign({}, this.getBlock(key) || {}, patch);
    this.touch();
    this.emit('block', key);
  };

  Journey.prototype.reinforcementQuiz = function () { return (this.course.reinforcement && this.course.reinforcement.quiz) || null; };
  Journey.prototype.findQuiz = function (id) {
    var rq = this.reinforcementQuiz(); if (rq && rq.id === id) return rq;
    for (var i = 0; i < this.idx.lessons.length; i++) {
      var bs = this.idx.lessons[i].ref.blocks;
      for (var k = 0; k < bs.length; k++) if (bs[k].type === 'quiz' && bs[k].id === id) return bs[k];
    }
    return null;
  };
  /* Estado de cumplimiento: aprobado | aprobado_refuerzo | no_aprobado | en_refuerzo | en_curso | sin_iniciar */
  Journey.prototype.compliance = function () {
    var r = this.state.reinforcement, done = this.progress().pct === 100 && !this.hasComingSoon();
    if (r) { if (r.status === 'aprobado') return done ? 'aprobado_refuerzo' : 'en_curso_refuerzo_aprobado'; if (r.status === 'no_aprobado') return 'no_aprobado'; return 'en_refuerzo'; }
    if (done) return 'aprobado';
    return this.state.startedAt ? 'en_curso' : 'sin_iniciar';
  };
  Journey.prototype.quizRecord = function (id) { return own(this.state.quizzes, id) ? this.state.quizzes[id] : null; };
  Journey.prototype.badgeAt = function (id) { return own(this.state.badges, id) ? this.state.badges[id] : null; };
  Journey.prototype.badge = function (id) { return (this.course.badges || []).filter(function (b) { return b.id === id; })[0] || null; };
  Journey.prototype.hasComingSoon = function () { return this.idx.modules.some(function (m) { return m.ref.comingSoon; }); };

  Journey.prototype.quizSatisfied = function (block) {
    var q = this.quizRecord(block.id);
    if (!q || !q.attempts || !q.attempts.length) return false;
    var pass = block.settings && block.settings.passingScore;
    if (pass == null || q.passed) return true;
    // Agotó los intentos sin aprobar: continúa la ruta y queda registrado como "no aprobado" (con refuerzo)
    var max = block.settings && block.settings.maxAttempts;
    return max != null && q.attempts.length >= max && !q.open;
  };
  Journey.prototype.quizAttemptsLeft = function (block) {
    var max = block.settings && block.settings.maxAttempts;
    var q = this.quizRecord(block.id) || {};
    var used = (q.attempts || []).length + (q.open ? 1 : 0);
    if (q.open) return Infinity;                       // un intento abierto siempre se puede retomar
    return max == null ? Infinity : Math.max(0, max - used);
  };

  Journey.prototype.requiredPending = function (lessonId) {
    var self = this, l = this.idx.byId[lessonId], pending = [];
    l.ref.blocks.forEach(function (b, i) {
      if (!b.required) return;
      if (b.type === 'quiz') { if (!self.quizSatisfied(b)) pending.push(b); return; }
      var st = self.getBlock(self.blockKey(lessonId, b, i));
      if (!st || !st.done) pending.push(b);
    });
    return pending;
  };

  /* ---------- evaluación ---------- */
  Journey.prototype.quizStart = function (block) {
    var self = this;
    if (this.store.remote) {
      return this.store.quizStart(block.id).then(function (r) {
        var q = self.quizRecord(block.id) || { attempts: [], best: 0, passed: false };
        q.open = { attemptNo: r.attemptNo, answered: r.answered };
        self.state.quizzes[block.id] = q;
        return r;
      });
    }
    if (block.reinforcement) {
      var rf = this.state.reinforcement;
      if (!rf) return Promise.reject(new Error('No tienes una ruta de refuerzo activa.'));
      if (rf.status === 'aprobado' || rf.status === 'no_aprobado') return Promise.reject(new Error('Ya usaste todos los intentos disponibles para esta evaluación.'));
      rf.status = 'en_curso';
    }
    var q = this.quizRecord(block.id) || { attempts: [], best: 0, passed: false };
    if (!q.open) {
      if (this.quizAttemptsLeft(block) <= 0) return Promise.reject(new Error('lj_no_attempts'));
      q.open = { attemptNo: q.attempts.length + 1, answered: 0, answers: [] };
    }
    this.state.quizzes[block.id] = q;
    this.touch();
    return Promise.resolve({ attemptNo: q.open.attemptNo, answered: q.open.answered, resumed: q.open.answered > 0 });
  };

  Journey.prototype.quizAnswer = function (block, qIndex, choice) {
    var self = this;
    if (this.store.remote) {
      return this.store.quizAnswer(block.id, qIndex, choice).then(function (r) {
        var q = self.quizRecord(block.id);
        if (q && q.open) q.open.answered = qIndex + 1;
        if (r.finished && r.state) self.applyServerState(r.state);
        self.emit('quiz', block.id);
        return r;
      });
    }
    var q = this.quizRecord(block.id), question = block.questions[qIndex];
    if (!q || !q.open || q.open.answered !== qIndex) return Promise.reject(new Error('lj_wrong_question'));
    var ok = choice === question.correct;
    q.open.answers.push(ok); q.open.answered++;
    var res = { correct: ok, correctIndex: question.correct, feedback: question.feedback, finished: false };
    if (q.open.answered >= block.questions.length) {
      var correct = q.open.answers.filter(Boolean).length, total = block.questions.length;
      var score = Math.round(correct / total * 100);
      var pass = block.settings && block.settings.passingScore;
      var passed = pass == null || score >= pass;
      q.attempts.push({ attemptNo: q.open.attemptNo, correct: correct, total: total, score: score, passed: passed, at: new Date().toISOString() });
      q.best = Math.max(q.best || 0, score); q.passed = !!(q.passed || passed); q.open = null;
      res.finished = true; res.result = { correct: correct, total: total, score: score, passed: passed };
      var max = block.settings && block.settings.maxAttempts, exhausted = max != null && q.attempts.length >= max;
      if (block.reinforcement) {
        var r = this.state.reinforcement;
        r.status = passed ? 'aprobado' : (exhausted ? 'no_aprobado' : 'en_curso'); r.score = q.best;
      } else if (!passed && exhausted && !q.passed) {
        var rr = this.state.reinforcement || { status: 'pendiente', failedQuizzes: [], createdAt: new Date().toISOString() };
        if (rr.failedQuizzes.indexOf(block.id) === -1) rr.failedQuizzes.push(block.id);
        this.state.reinforcement = rr; res.reinforcement = true;
      }
    }
    this.touch();
    this.emit('quiz', block.id);
    return Promise.resolve(res);
  };

  /* ---------- completar lección: devuelve hitos alcanzados ---------- */
  Journey.prototype.completeLesson = function (lessonId) {
    var self = this;
    if (this.requiredPending(lessonId).length) return Promise.resolve(null);
    if (this.store.remote) {
      return this.store.flush().then(function () { return self.store.completeLesson(lessonId); }).then(function (r) {
        self.applyServerState(r.state);
        self.emit('lesson', lessonId);
        return {
          lesson: !!r.lesson,
          module: r.moduleId ? self.idx.modules.filter(function (m) { return m.ref.id === r.moduleId; })[0].ref : null,
          stage: r.stageId ? self.idx.stages.filter(function (s) { return s.ref.id === r.stageId; })[0].ref : null,
          badge: r.badgeId ? self.badge(r.badgeId) : null,
          course: !!r.course
        };
      });
    }
    return Promise.resolve(this._completeLocal(lessonId));
  };
  Journey.prototype._completeLocal = function (lessonId) {
    var events = { lesson: false, module: null, stage: null, badge: null, course: false };
    if (this.isLessonDone(lessonId)) return events;
    var self = this, l = this.idx.byId[lessonId];
    this.state.lessons[lessonId] = { completedAt: new Date().toISOString() };
    events.lesson = true;
    if (l.module.lessonIds.every(function (id) { return self.isLessonDone(id); })) events.module = l.module.ref;
    var stagePending = l.stage.modules.some(function (m) { return m.ref.comingSoon || !m.lessonIds.every(function (id) { return self.isLessonDone(id); }); });
    if (l.stage.lessonIds.length && !stagePending) {
      events.stage = l.stage.ref;
      var bid = l.stage.ref.badge;
      if (bid && !this.badgeAt(bid)) { this.state.badges[bid] = new Date().toISOString(); events.badge = this.badge(bid); }
    }
    if (this.progress().pct === 100 && !this.hasComingSoon()) { this.state.completedAt = new Date().toISOString(); events.course = true; }
    this.touch();
    this.emit('lesson', lessonId);
    return events;
  };

  /* Avance real: lecciones completadas / lecciones publicadas. */
  Journey.prototype.progress = function () {
    var total = this.idx.lessons.length, self = this;
    var done = this.idx.lessons.filter(function (l) { return self.isLessonDone(l.ref.id); }).length;
    return { done: done, total: total, pct: total ? Math.round((done / total) * 100) : 0 };
  };
  Journey.prototype.stageProgress = function (stage) {
    var self = this, ids = stage.lessonIds;
    var done = ids.filter(function (id) { return self.isLessonDone(id); }).length;
    return { done: done, total: ids.length, pct: ids.length ? Math.round(done / ids.length * 100) : 0, comingSoon: stage.modules.some(function (m) { return m.ref.comingSoon; }) };
  };
  Journey.prototype.moduleProgress = function (mod) {
    var self = this, ids = mod.lessonIds;
    var done = ids.filter(function (id) { return self.isLessonDone(id); }).length;
    return { done: done, total: ids.length, pct: ids.length ? Math.round(done / ids.length * 100) : 0 };
  };
  Journey.prototype.nextLesson = function () {
    var self = this;
    var l = this.idx.lessons.filter(function (x) { return !self.isLessonDone(x.ref.id); })[0];
    return l || this.idx.lessons[this.idx.lessons.length - 1] || null;
  };
  Journey.prototype.setCurrent = function (id) { this.state.currentLessonId = id; this.touch(); };

  window.LJ = window.LJ || {};
  window.LJ.Journey = Journey;
  window.LJ.LocalStore = LocalStore;
  window.LJ.indexCourse = indexCourse;
  window.LJ.fromServer = fromServer;
})();
