/* GECA Learning Journeys · Escenas animadas con narración y subtítulos
 * Presenta la apertura de cada escala como una escena: RUMBO llega a la oficina, cuenta la introducción
 * y, si la escala tiene un mapa de actores (explorer), presenta a cada uno en escena.
 * Narración: síntesis de voz del navegador en español (opcional, se apaga con el botón Voz o con Sonido).
 * Subtítulos: siempre disponibles (botón CC) y texto completo desplegable.
 * LJ.Scene.render(spec) -> nodo DOM
 *   spec: { eyebrow, title, lines:[{text, focus, pose}], cast:[{title, subtitle, icon, color}], calm, art }
 * LJ.Scene.fromLesson(lesson, module, opts) -> spec a partir de los bloques existentes (sin contenido nuevo)
 */
(function () {
  'use strict';
  var LJ = window.LJ = window.LJ || {};
  var I = function (n) { return window.LJIcon ? window.LJIcon(n) : ''; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function strip(html) { var d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
  function sentences(t) { return (String(t || '').match(/[^.!?¿¡]*[¿¡]?[^.!?]+[.!?]+|[^.!?]+$/g) || []).map(function (x) { return x.trim(); }).filter(Boolean); }

  /* ---------- voz de RUMBO (síntesis del navegador) ---------- */
  var VKEY = 'lj-voice-v1', voiceOn = true;
  try { voiceOn = localStorage.getItem(VKEY) !== 'off'; } catch (e) {}
  var synth = window.speechSynthesis || null, voice = null;
  var NKEY = 'lj-voice-name';
  function esVoices() { return synth ? (synth.getVoices() || []).filter(function (v) { return /^es([-_]|$)/i.test(v.lang || ''); }) : []; }
  function pickVoice() {
    if (!synth) return null;
    var saved = null; try { saved = localStorage.getItem(NKEY); } catch (e) {}
    if (saved) { var sv = esVoices().filter(function (v) { return v.name === saved; })[0]; if (sv) return sv; }
    var vs = synth.getVoices() || [], pref = ['es-CO', 'es-419', 'es-MX', 'es-US', 'es-ES', 'es'];
    for (var p = 0; p < pref.length; p++) {
      var hit = vs.filter(function (v) { return (v.lang || '').replace('_', '-').toLowerCase().indexOf(pref[p].toLowerCase()) === 0; });
      if (hit.length) { var nat = hit.filter(function (v) { return /google|natural|neural|online/i.test(v.name); }); return nat[0] || hit[0]; }
    }
    return null;
  }
  if (synth) { voice = pickVoice(); try { synth.addEventListener('voiceschanged', function () { voice = pickVoice(); }); } catch (e) {} }
  function canSpeak() { return !!(synth && voiceOn && (!LJ.Sound || LJ.Sound.isOn())); }
  function speak(text, done) {
    if (!canSpeak()) return false;
    try {
      synth.cancel();
      var u = new SpeechSynthesisUtterance(text.replace(/[¿¡]/g, '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim());
      u.lang = voice ? voice.lang : 'es-CO'; if (voice) u.voice = voice;
      u.rate = 1.02; u.pitch = 1.12; u.volume = 1;
      // tiempo mínimo de lectura del subtítulo, aunque la voz falle o termine antes
      var t0 = Date.now(), minDur = Math.max(2400, text.length * 52);
      var fired = false, fin = function () { if (fired) return; fired = true; clearTimeout(guard); if (LJ.Sound && LJ.Sound.duck) LJ.Sound.duck(false); setTimeout(done, Math.max(0, minDur - (Date.now() - t0))); };
      var guard = setTimeout(fin, 2500 + text.length * 95);   // por si el navegador no avisa el final
      u.onend = fin; u.onerror = fin;
      if (LJ.Sound && LJ.Sound.duck) LJ.Sound.duck(true);
      synth.speak(u);
      return true;
    } catch (e) { return false; }
  }
  function hush() { try { if (synth) synth.cancel(); } catch (e) {} if (LJ.Sound && LJ.Sound.duck) LJ.Sound.duck(false); }

  /* ---------- escenario ---------- */
  function backdrop() {
    var win = ''; for (var r = 0; r < 4; r++) for (var c = 0; c < 6; c++) win += '<rect class="lj-sc__win" style="--w:' + ((r * 6 + c) % 7) + '" x="' + (402 + c * 34) + '" y="' + (176 + r * 36) + '" width="22" height="24" rx="3"/>';
    return '<svg class="lj-sc__svg" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>' +
      '<linearGradient id="scSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CBEBFA"/><stop offset="1" stop-color="#F3FBFF"/></linearGradient>' +
      '<linearGradient id="scSpot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6C8" stop-opacity=".0"/><stop offset="1" stop-color="#FFF1A0" stop-opacity=".75"/></linearGradient></defs>' +
      '<rect width="1000" height="420" fill="url(#scSky)"/>' +
      '<g fill="#fff"><g class="lj-sc__cloud" style="--d:0s"><ellipse cx="150" cy="80" rx="56" ry="16"/><ellipse cx="176" cy="66" rx="28" ry="20"/></g><g class="lj-sc__cloud" style="--d:-8s"><ellipse cx="830" cy="64" rx="46" ry="14"/><ellipse cx="852" cy="54" rx="22" ry="15"/></g></g>' +
      '<g fill="#DCEFF9"><rect x="40" y="230" width="70" height="120"/><rect x="120" y="200" width="50" height="150"/><rect x="830" y="214" width="60" height="136"/><rect x="900" y="246" width="70" height="104"/></g>' +
      // edificio de la oficina
      '<rect x="384" y="140" width="232" height="210" rx="8" fill="#fff" stroke="#001E62" stroke-width="3"/><rect x="384" y="140" width="232" height="22" rx="8" fill="#001E62"/>' +
      '<text x="500" y="156" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="800" font-size="12" letter-spacing="3" fill="#FFD23F">CONECTY</text>' +
      '<g fill="#BFE6F6">' + win + '</g><rect x="482" y="312" width="36" height="38" rx="3" fill="#5BC2E7" stroke="#001E62" stroke-width="2"/>' +
      // suelo y plataformas para los actores
      '<rect y="348" width="1000" height="72" fill="#CFEFE6"/><path d="M0 350 H1000" stroke="#8FD8C2" stroke-width="4"/>' +
      '<g class="lj-sc__spots">' + [200, 500, 800].map(function (x, k) { return '<path class="lj-sc__spot" data-k="' + k + '" d="M' + (x - 22) + ' 0 L' + (x + 22) + ' 0 L' + (x + 110) + ' 380 L' + (x - 110) + ' 380Z" fill="url(#scSpot)"/>'; }).join('') + '</g>' +
      '</svg>';
  }
  function person(color, k) {
    var skin = ['#F3C8A8', '#C98E68', '#E6B08A'][k % 3];
    return '<svg class="lj-sc__person" viewBox="0 0 40 70" aria-hidden="true" style="--k:' + k + '"><rect x="8" y="26" width="24" height="40" rx="11" fill="' + color + '" stroke="#001E62" stroke-width="2"/><path d="M14 30 L20 40 L26 30" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><circle cx="20" cy="15" r="11" fill="' + skin + '" stroke="#001E62" stroke-width="2"/><circle cx="16" cy="15" r="1.6" fill="#001E62"/><circle cx="24" cy="15" r="1.6" fill="#001E62"/><path d="M16 19 Q20 22 24 19" fill="none" stroke="#001E62" stroke-width="1.6" stroke-linecap="round"/></svg>';
  }

  var active = [];
  function stopAll() { active.forEach(function (s) { s.pause(true); }); hush(); }
  window.addEventListener('hashchange', stopAll);

  function render(spec) {
    var cast = (spec.cast || []).slice(0, 3);
    var lines = spec.lines || [];
    var calm = !!spec.calm;
    var xs = cast.length === 1 ? [50] : cast.length === 2 ? [32, 68] : [20, 50, 80];
    var root = document.createElement('section');
    root.className = 'lj-sc' + (calm ? ' is-calm' : '') + ' is-poster';
    root.innerHTML = '<div class="lj-sc__stage">' + backdrop() +
      cast.map(function (c, k) {
        return '<div class="lj-sc__actor" data-k="' + k + '" style="left:' + xs[k] + '%;--c:' + (c.color || '#5BC2E7') + '"><span class="lj-sc__emblem">' + I(c.icon || 'user') + '</span><div class="lj-sc__crew">' + person(c.color || '#5BC2E7', 0) + person(c.color || '#5BC2E7', 1) + person(c.color || '#5BC2E7', 2) + '</div><span class="lj-sc__name">' + esc(c.title) + '</span></div>';
      }).join('') +
      (spec.clues ? '<div class="lj-sc__clues">' + spec.clues.map(function (c, k) { var P = [[10, 20], [28, 10], [72, 10], [90, 20], [8, 54], [26, 60], [90, 54], [50, 9]][k] || [50, 50]; return '<span class="lj-sc__clue" style="left:' + P[0] + '%;top:' + P[1] + '%;--k:' + k + '"><i>' + I(c.icon || 'search') + '</i><b>' + esc(c.name) + '</b></span>'; }).join('') + '</div>' : '') +
      (spec.dests ? '<div class="lj-sc__dests">' + spec.dests.map(function (d, k) { return '<span class="lj-sc__dest" style="--k:' + k + ';--c:' + d.color + '">' + (LJ.Journeyart ? LJ.Journeyart.dest(k + 1) : '') + '<b>' + esc(d.nick) + '</b></span>'; }).join('') + '</div>' : '') +
      '<div class="lj-sc__rumbo" aria-hidden="true">' + (LJ.Rumbo ? LJ.Rumbo.svg('vuela') : '') + '</div>' +
      '<div class="lj-sc__poster"><p class="lj-sc__eyebrow">' + esc(spec.eyebrow || 'Escena') + '</p><h2 class="lj-sc__title">' + esc(spec.title || '') + '</h2>' +
        '<button type="button" class="lj-sc__playbig"><span>' + I('play') + '</span>Ver la escena</button><p class="lj-sc__meta">' + lines.length + ' momentos · con subtítulos' + (synth ? ' y voz de RUMBO' : '') + '</p></div>' +
      '</div>' +
      '<p class="lj-sc__cc" aria-live="polite"></p>' +
      '<div class="lj-sc__bar"><button type="button" class="lj-sc__btn lj-sc__play" aria-label="Reproducir">' + I('play') + '</button>' +
        '<button type="button" class="lj-sc__btn lj-sc__again" aria-label="Volver a empezar">' + I('refresh') + '</button>' +
        '<span class="lj-sc__dots">' + lines.map(function (_, k) { return '<i data-k="' + k + '"></i>'; }).join('') + '</span>' +
        '<button type="button" class="lj-sc__tog lj-sc__cctog is-on" aria-pressed="true">CC<span class="lj-sc__tip">Subtítulos</span></button>' +
        (synth ? '<button type="button" class="lj-sc__tog lj-sc__voice' + (voiceOn ? ' is-on' : '') + '" aria-pressed="' + voiceOn + '">' + I('user') + '<span>Voz</span></button><select class="lj-sc__voicesel" aria-label="Elegir la voz de RUMBO" hidden></select>' : '') + '</div>' +
      '<details class="lj-sc__script"><summary>Ver el texto completo de la escena</summary><ol>' + lines.map(function (l) { return '<li>' + esc(l.text) + '</li>'; }).join('') + '</ol></details>';

    var stage = root.querySelector('.lj-sc__stage'), cc = root.querySelector('.lj-sc__cc'), rumbo = root.querySelector('.lj-sc__rumbo');
    var playBtn = root.querySelector('.lj-sc__play'), dots = root.querySelectorAll('.lj-sc__dots i');
    var step = -1, playing = false, timer = null, token = 0, pose = 'vuela', ccOn = true;

    function setPose(p) { if (p !== pose && LJ.Rumbo) { pose = p; rumbo.innerHTML = LJ.Rumbo.svg(p); } }
    function show(k) {
      step = k; var l = lines[k] || {};
      [].forEach.call(dots, function (d, j) { d.className = j < k ? 'is-done' : (j === k ? 'is-now' : ''); });
      cc.textContent = l.text || ''; cc.classList.remove('is-in'); void cc.offsetWidth; cc.classList.add('is-in');
      root.setAttribute('data-phase', l.phase || 'intro');
      [].forEach.call(root.querySelectorAll('.lj-sc__actor'), function (a, j) {
        var f = l.focus;
        a.classList.toggle('is-in', f === 'all' || (typeof f === 'number' && j <= f) || l.phase === 'end');
        a.classList.toggle('is-focus', f === j);
        a.classList.toggle('is-dim', typeof f === 'number' && f !== j);
      });
      [].forEach.call(root.querySelectorAll('.lj-sc__spot'), function (s, j) { s.classList.toggle('is-on', l.focus === j); });
      stage.style.setProperty('--lit', Math.min(1, (k + 1) / Math.max(1, lines.length - 1)));
      root.classList.toggle('show-extras', k >= 1);
      // RUMBO se mueve según el momento
      var rx = typeof l.focus === 'number' ? xs[l.focus] + (l.focus === cast.length - 1 ? -16 : 14) : (l.phase === 'end' ? 50 : (k === 0 ? 50 : 72));
      rumbo.style.left = rx + '%';
      rumbo.classList.toggle('is-high', typeof l.focus === 'number' || k === 0);
      setPose(l.pose || (k === 0 ? 'vuela' : (typeof l.focus === 'number' ? 'explica' : (l.phase === 'end' ? (calm ? 'anima' : 'celebra') : (spec.clues ? 'explora' : (calm ? 'explica' : 'saluda'))))));
    }
    function next() {
      if (!playing) return;
      if (step + 1 >= lines.length) { playing = false; paint(); root.classList.add('is-ended'); return; }
      show(step + 1);
      var my = ++token, l = lines[step];
      var after = function () { if (my !== token || !playing) return; timer = setTimeout(next, 450); };
      if (!speak(l.text, after)) timer = setTimeout(after, Math.max(2600, l.text.length * 58));
    }
    function play() {
      active.forEach(function (s) { if (s !== api) s.pause(true); });
      if (root.classList.contains('is-ended') || step >= lines.length - 1) { step = -1; root.classList.remove('is-ended'); }
      root.classList.remove('is-poster'); playing = true; paint(); next();
    }
    function pause() { playing = false; token++; clearTimeout(timer); hush(); paint(); }
    function paint() {
      playBtn.innerHTML = playing ? '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor"/></svg>' : I('play');
      playBtn.setAttribute('aria-label', playing ? 'Pausar' : 'Reproducir');
      root.classList.toggle('is-playing', playing);
    }
    var api = { pause: pause };
    active.push(api);
    root.querySelector('.lj-sc__playbig').addEventListener('click', play);
    playBtn.addEventListener('click', function () { playing ? pause() : play(); });
    root.querySelector('.lj-sc__again').addEventListener('click', function () { pause(); step = -1; root.classList.remove('is-ended'); play(); });
    root.querySelector('.lj-sc__cctog').addEventListener('click', function (e) { ccOn = !ccOn; e.currentTarget.classList.toggle('is-on', ccOn); e.currentTarget.setAttribute('aria-pressed', ccOn); root.classList.toggle('no-cc', !ccOn); });
    var vsel = root.querySelector('.lj-sc__voicesel');
    function fillVoices() {
      if (!vsel) return;
      var list = esVoices();
      vsel.hidden = list.length < 2;
      vsel.innerHTML = list.map(function (v) {
        var region = (v.lang || '').replace('_', '-').split('-')[1] || '';
        return '<option value="' + esc(v.name) + '"' + (voice && voice.name === v.name ? ' selected' : '') + '>' + esc(v.name.replace(/^(Microsoft|Google)\s+/i, '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s*-\s*Spanish.*$/i, '').trim()) + (region ? ' · ' + esc(region) : '') + '</option>';
      }).join('');
    }
    if (vsel) {
      fillVoices();
      try { synth.addEventListener('voiceschanged', fillVoices); } catch (e) {}
      vsel.addEventListener('change', function () {
        var v = esVoices().filter(function (x) { return x.name === vsel.value; })[0];
        if (v) { voice = v; try { localStorage.setItem(NKEY, v.name); } catch (e) {} speak('Hola, soy RUMBO, tu copiloto.', function () {}); }
      });
    }
    var vb = root.querySelector('.lj-sc__voice');
    if (vb) vb.addEventListener('click', function () {
      voiceOn = !voiceOn; try { localStorage.setItem(VKEY, voiceOn ? 'on' : 'off'); } catch (e) {}
      vb.classList.toggle('is-on', voiceOn); vb.setAttribute('aria-pressed', voiceOn);
      if (!voiceOn) hush();
    });
    return root;
  }

  function fromLesson(lesson, module, o) {
    o = o || {};
    var intro = (lesson.blocks || []).filter(function (b) { return b.type === 'intro'; })[0];
    if (!intro) return null;
    var lines = [{ text: intro.title, phase: 'intro', pose: 'vuela' }];
    sentences(intro.body).forEach(function (t) { lines.push({ text: t, phase: 'intro' }); });
    var cast = [];
    (module.lessons || []).some(function (l) {
      return (l.blocks || []).some(function (b) {
        if (b.type !== 'explorer' || !b.nodes) return false;
        b.nodes.slice(0, 3).forEach(function (n, k) {
          cast.push({ title: n.title, subtitle: n.subtitle, icon: n.icon, color: n.color });
          var first = (n.sections && n.sections[0]) ? n.sections[0].text : '';
          lines.push({ text: n.title + (n.subtitle && n.subtitle !== n.title ? ' (' + n.subtitle + ')' : '') + (first ? ': ' + first.charAt(0).toLowerCase() + first.slice(1) : '.'), focus: k, phase: 'cast' });
        });
        return true;
      });
    });
    var clues = null;
    if (!cast.length) (lesson.blocks || []).some(function (b) { if (b.type === 'riskgrid' && b.items) { clues = b.items.slice(0, 8).map(function (it) { return { icon: it.icon, name: it.name }; }); return true; } return false; });
    if (o.closing) lines.push({ text: o.closing, focus: cast.length ? 'all' : null, phase: 'end' });
    return { eyebrow: intro.eyebrow, title: intro.title, lines: lines, cast: cast, clues: clues, dests: (!cast.length && !clues && o.dests) ? o.dests : null, calm: o.calm };
  }

  LJ.Scene = { render: render, fromLesson: fromLesson, stopAll: stopAll, voice: function () { return voice ? voice.name + ' (' + voice.lang + ')' : null; } };
})();
