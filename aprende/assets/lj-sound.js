/* GECA Learning Journeys · Sonidos del viaje
 * Dos pistas musicales del curso:
 *  - musica-inicio.mp3: suena desde la pantalla de ingreso; al iniciar sesión se desvanece en 2 s hasta parar.
 *  - musica-destino.mp3: suena al cerrar cada destino, solo cuando la persona obtuvo su certificado.
 * Sonidos de aeropuerto (generados en el navegador): despegue del avión, campanita de cabina, aviso de abordaje
 * y tonos suaves de respuesta, en los momentos clave del viaje.
 * LJ.Sound.button()       -> interruptor general (música + efectos) para la barra del curso
 * LJ.Sound.musicButton()  -> interruptor solo de la música, en la carta de navegación
 * LJ.Sound.atLogin()      -> pantalla de ingreso: prepara la música de inicio
 * LJ.Sound.inSession()    -> sesión iniciada: la música de inicio se desvanece en 2 s
 * LJ.Sound.celebrate() / endCelebrate() -> música del destino aprobado
 * LJ.Sound.plane(), ding(), announce(), duck(bool)
 * Los navegadores solo permiten sonar después de que la persona interactúa: si no deja arrancar sola, arranca con el primer toque.
 */
(function () {
  'use strict';
  var LJ = window.LJ = window.LJ || {};
  var KEY = 'lj-sound-v1', MKEY = 'lj-music-v1', DONE = 'lj-intro-done';
  var on = true, musicOn = true;
  try { on = localStorage.getItem(KEY) !== 'off'; musicOn = localStorage.getItem(MKEY) !== 'off'; } catch (e) {}
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, sfx = null, verb = null, master = null;
  var URLS = { intro: new URL('assets/audio/musica-inicio.mp3', location.href).href, dest: new URL('assets/audio/musica-destino.mp3', location.href).href };
  var LEVEL = { intro: 0.5, dest: 0.55 };
  var T = {};               // pistas: { el, gain, timer }
  var introDone = false, inSess = false, outTimer = null, userTouched = false;
  try { introDone = sessionStorage.getItem(DONE) === '1'; } catch (e) {}
  var HOLD = 0;             // segundos que sigue la música de inicio después de entrar (0: se desvanece de inmediato)
  var FADE = 2;             // duración del desvanecimiento
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function musicAllowed() { return on && musicOn && !document.hidden; }

  function init() {
    if (ctx || !AC) return !!ctx;
    try { ctx = new AC(); } catch (e) { return false; }
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 8; comp.attack.value = 0.004; comp.release.value = 0.2;
    comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 1; master.connect(comp);
    sfx = ctx.createGain(); sfx.gain.value = 1.8; sfx.connect(master);
    var d = ctx.createDelay(1.5); d.delayTime.value = 0.4;
    var fb = ctx.createGain(); fb.gain.value = 0.25;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(sfx);
    verb = ctx.createGain(); verb.gain.value = 0.4; verb.connect(d);
    return true;
  }
  function getTrack(name) {
    if (T[name]) return T[name];
    if (!init()) return null;
    try {
      var el = new Audio(); el.src = URLS[name]; el.preload = 'auto'; el.crossOrigin = 'anonymous'; el.loop = name === 'intro';
      var g = ctx.createGain(); g.gain.value = 0; g.connect(master);
      ctx.createMediaElementSource(el).connect(g);   // volumen con Web Audio (funciona también en iPhone)
      el.addEventListener('playing', paint); el.addEventListener('pause', paint); el.addEventListener('ended', paint);
      T[name] = { el: el, gain: g, timer: null };
    } catch (e) { return null; }
    return T[name];
  }
  function ramp(tr, to, secs) {
    var t = ctx.currentTime; tr.gain.gain.cancelScheduledValues(t); tr.gain.gain.setValueAtTime(tr.gain.gain.value, t);
    tr.gain.gain.linearRampToValueAtTime(to, t + Math.max(0.05, secs));
  }
  function play(name, fadeIn, fromStart) {
    var tr = getTrack(name); if (!tr) return false;
    clearTimeout(tr.timer);
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    if (fromStart) try { tr.el.currentTime = 0; } catch (e) {}
    var p = tr.el.play();
    if (p && p.catch) p.catch(function () { paint(); });
    ramp(tr, LEVEL[name], fadeIn);
    paint(); return true;
  }
  function fadeOut(name, secs, then) {
    var tr = T[name]; if (!tr || tr.el.paused) { if (then) then(); return; }
    ramp(tr, 0, secs); clearTimeout(tr.timer);
    tr.timer = setTimeout(function () { tr.el.pause(); paint(); if (then) then(); }, secs * 1000 + 150);
  }
  function isPlaying(name) { var tr = T[name]; return !!(tr && !tr.el.paused && !tr.el.ended); }

  /* ---------- música de inicio ---------- */
  function startIntro() {
    if (introDone || !musicAllowed()) return;
    if (isPlaying('intro')) return;
    play('intro', 1.5);
    if (inSess) scheduleOut();
  }
  function scheduleOut() {
    clearTimeout(outTimer);
    outTimer = setTimeout(function () {
      fadeOut('intro', FADE, function () { finishIntro(); });
    }, HOLD * 1000);
  }
  function finishIntro() { introDone = true; try { sessionStorage.setItem(DONE, '1'); } catch (e) {} paint(); }
  function atLogin() {
    // de vuelta a la pantalla de ingreso (o primera visita): la música de inicio vuelve a estar disponible
    inSess = false; clearTimeout(outTimer);
    if (introDone) { introDone = false; try { sessionStorage.removeItem(DONE); } catch (e) {} }
    startIntro();          // sin interacción previa el navegador puede bloquearla: arranca con el primer toque
  }
  function inSession() {
    if (inSess) return; inSess = true;
    if (introDone) return;
    if (isPlaying('intro')) scheduleOut();
    else startIntro();     // si aún no suena (sesión ya abierta), suena al primer toque y se desvanece en 2 s
  }

  /* ---------- música del destino aprobado ---------- */
  function celebrate() {
    if (!musicAllowed()) return;
    if (isPlaying('intro')) { clearTimeout(outTimer); fadeOut('intro', 1, finishIntro); }
    var tr = getTrack('dest'); if (!tr) return;
    tr.gain.gain.value = 0;
    setTimeout(function () { if (musicAllowed()) play('dest', 1.2, true); }, 1600);   // entra después del despegue
  }
  function endCelebrate() { fadeOut('dest', 2.2); }

  function pluck(time, n, vol, len, dest) {
    var o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(n);
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, time); f.frequency.exponentialRampToValueAtTime(700, time + len);
    var g = ctx.createGain(); g.gain.setValueAtTime(0, time); g.gain.linearRampToValueAtTime(vol, time + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, time + len);
    o.connect(f); f.connect(g); g.connect(dest || sfx); g.connect(verb);
    o.start(time); o.stop(time + len + 0.05);
  }
  var noiseBuf = null;
  function noise() {
    if (noiseBuf) return noiseBuf;
    var len = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  function bell(time, n, vol, dest) {
    var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = hz(n);
    var o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = hz(n) * 2.01;
    var g = ctx.createGain(); g.gain.setValueAtTime(0, time); g.gain.linearRampToValueAtTime(vol, time + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, time + 1.6);
    var g2 = ctx.createGain(); g2.gain.value = 0.25;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest || sfx); g.connect(verb);
    o.start(time); o2.start(time); o.stop(time + 1.7); o2.stop(time + 1.7);
  }
  function plane() {
    if (!on || !init()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    var t = ctx.currentTime + 0.05, dur = 3.8;
    var pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    var out = ctx.createGain(); out.gain.value = 1;
    if (pan) { pan.pan.setValueAtTime(-0.9, t); pan.pan.linearRampToValueAtTime(0.9, t + dur); out.connect(pan); pan.connect(sfx); } else out.connect(sfx);
    // ruido de turbina
    var nz = ctx.createBufferSource(); nz.buffer = noise(); nz.loop = true;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(320, t); bp.frequency.exponentialRampToValueAtTime(1500, t + dur * 0.45); bp.frequency.exponentialRampToValueAtTime(420, t + dur);
    var ng = ctx.createGain(); ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(0.85, t + dur * 0.45); ng.gain.linearRampToValueAtTime(0, t + dur);
    nz.connect(bp); bp.connect(ng); ng.connect(out); nz.start(t); nz.stop(t + dur + 0.1);
    // zumbido del motor con efecto Doppler
    [0, 7].forEach(function (det) {
      var o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(92 + det, t); o.frequency.linearRampToValueAtTime(150 + det, t + dur * 0.45); o.frequency.linearRampToValueAtTime(104 + det, t + dur);
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      var g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + dur * 0.45); g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.1);
    });
    // campanita de logro al final
    [72, 76, 79, 84].forEach(function (n, k) { bell(t + dur * 0.55 + k * 0.14, n, 0.16, sfx); });
  }

  // campanita de cabina (dos tonos, como el aviso de "abróchese el cinturón")
  var lastDing = 0;
  function ding() {
    if (!on || !ctx || ctx.state !== 'running') return;
    var now = ctx.currentTime; if (now - lastDing < 1.2) return; lastDing = now;
    bell(now + 0.02, 81, 0.09, sfx); bell(now + 0.42, 76, 0.09, sfx);
  }
  // reacciones suaves a las respuestas de las actividades
  function react(ok) {
    if (!on || !ctx || ctx.state !== 'running') return;
    var t = ctx.currentTime + 0.01;
    if (ok) { pluck(t, 76, 0.09, 0.35, sfx); pluck(t + 0.09, 83, 0.08, 0.5, sfx); }
    else { pluck(t, 64, 0.07, 0.4, sfx); pluck(t + 0.12, 60, 0.06, 0.5, sfx); }
  }
  document.addEventListener('lj:react', function (e) { react(!!(e.detail && e.detail.ok)); });

  // aviso de abordaje del aeropuerto (tres tonos ascendentes, como el llamado por altavoz)
  var lastAnn = 0;
  function announce() {
    if (!on || !init()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    var now = ctx.currentTime; if (now - lastAnn < 2) return; lastAnn = now;
    [[0, 72], [0.32, 76], [0.64, 79], [1.1, 84]].forEach(function (x) { bell(now + 0.03 + x[0], x[1], 0.11, sfx); });
  }

  // baja la música mientras RUMBO narra una escena
  function duck(d) {
    if (!ctx) return;
    ['intro', 'dest'].forEach(function (n) { if (isPlaying(n)) ramp(T[n], d ? LEVEL[n] * 0.25 : LEVEL[n], d ? 0.25 : 1.2); });
  }
  function stopAllMusic(secs) { fadeOut('intro', secs || 0.6); fadeOut('dest', secs || 0.6); }
  function set(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
    if (!on) stopAllMusic(); else if (!inSess || !introDone) startIntro();
    paint();
  }
  function setMusic(v) {
    musicOn = !!v;
    try { localStorage.setItem(MKEY, musicOn ? 'on' : 'off'); } catch (e) {}
    if (musicOn && !on) { on = true; try { localStorage.setItem(KEY, 'on'); } catch (e) {} }
    if (!musicOn) stopAllMusic(); else startIntro();
    paint();
  }
  function playingAny() { return isPlaying('intro') || isPlaying('dest'); }
  function paint() {
    var pl = playingAny();
    [].forEach.call(document.querySelectorAll('.lj-sound'), function (b) {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('is-on', on); b.classList.toggle('is-playing', pl);
      b.title = on ? 'Música y sonidos activados · toca para desactivar' : 'Música y sonidos desactivados · toca para activar';
      var t = b.querySelector('.lj-sound__txt'); if (t) t.textContent = on ? 'Sonido' : 'Silencio';
    });
    var mOn = on && musicOn;
    [].forEach.call(document.querySelectorAll('.lj-music'), function (b) {
      b.setAttribute('aria-pressed', mOn ? 'true' : 'false');
      b.classList.toggle('is-on', mOn); b.classList.toggle('is-playing', pl);
      var t = b.querySelector('.lj-music__state'); if (t) t.textContent = mOn ? (pl ? 'Sonando' : 'Suena al aprobar cada destino') : 'Apagada';
      var a = b.querySelector('.lj-music__act'); if (a) a.textContent = mOn ? 'Apagar' : 'Encender';
    });
  }

  var NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2v12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.6" fill="currentColor"/><circle cx="17.5" cy="16" r="2.6" fill="currentColor"/></svg>';
  function button() {
    return '<button type="button" class="lj-sound' + (on ? ' is-on' : '') + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="Música y sonidos del viaje">' +
      '<span class="lj-sound__ico" aria-hidden="true">' + NOTE + '<i class="lj-sound__slash"></i></span>' +
      '<span class="lj-sound__eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="lj-sound__txt">' + (on ? 'Sonido' : 'Silencio') + '</span></button>';
  }
  // interruptor de la música para la carta de navegación
  function musicButton() {
    var mOn = on && musicOn;
    return '<button type="button" class="lj-music' + (mOn ? ' is-on' : '') + '" aria-pressed="' + mOn + '" aria-label="Música del viaje">' +
      '<span class="lj-music__ico">' + NOTE + '</span><span class="lj-music__txt"><b>Música del viaje</b><span class="lj-music__state">' + (mOn ? 'Activada' : 'Apagada') + '</span></span>' +
      '<span class="lj-sound__eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="lj-music__act">' + (mOn ? 'Apagar' : 'Encender') + '</span></button>';
  }
  function bind(root) {
    [].forEach.call((root || document).querySelectorAll('.lj-sound'), function (b) {
      if (b._ljs) return; b._ljs = true;
      b.addEventListener('click', function (e) { e.stopPropagation(); set(!on); });
    });
    [].forEach.call((root || document).querySelectorAll('.lj-music'), function (b) {
      if (b._ljs) return; b._ljs = true;
      b.addEventListener('click', function (e) { e.stopPropagation(); setMusic(!(on && musicOn)); });
    });
    paint();
  }

  // primera interacción: los navegadores permiten sonar desde aquí
  function firstTouch() {
    if (userTouched) return; userTouched = true;
    document.removeEventListener('pointerdown', firstTouch, true);
    document.removeEventListener('keydown', firstTouch, true);
    if (init() && ctx.state === 'suspended') ctx.resume().catch(function () {});
    startIntro();
  }
  document.addEventListener('pointerdown', firstTouch, true);
  document.addEventListener('keydown', firstTouch, true);
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) { ['intro', 'dest'].forEach(function (n) { if (T[n]) T[n].el.pause(); }); ctx.suspend().catch(function () {}); }
    else { ctx.resume().catch(function () {}); if (!introDone && musicAllowed() && T.intro) { play('intro', 0.8); if (inSess) scheduleOut(); } }
  });

  LJ.Sound = { button: button, musicButton: musicButton, bind: bind, atLogin: atLogin, inSession: inSession, celebrate: celebrate, endCelebrate: endCelebrate,
    scene: function () {}, plane: plane, ding: ding, announce: announce, duck: duck, isOn: function () { return on; }, set: set, setMusic: setMusic, supported: !!AC };
})();
