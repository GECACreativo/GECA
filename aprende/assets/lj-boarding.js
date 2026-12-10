/* GECA Learning Journeys · Sala de embarque (lección de bienvenida de cursos con narrativa)
 * Presenta los bloques de la lección de bienvenida (intro, keypoint, steps) como una experiencia de viaje:
 * aeropuerto animado + tablero de salidas + pase de abordar personalizado + check-in interactivo.
 * No cambia el contenido ni el avance del curso: solo su presentación.
 * LJ.Boarding.render(lesson, opts) -> nodo DOM
 *   opts: { name, flight, stages:[{code, nick, color, state}], escalas, courseId, onBoard }
 */
(function () {
  'use strict';
  var LJ = window.LJ = window.LJ || {};
  var I = function (n) { return window.LJIcon ? window.LJIcon(n) : ''; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function h(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function flap(text, delay) {
    // letras de tablero de aeropuerto que "giran" al aparecer
    return String(text).split('').map(function (ch, k) { return '<span class="lj-flap" style="--k:' + (delay + k * 0.035).toFixed(3) + 's">' + (ch === ' ' ? '&nbsp;' : esc(ch)) + '</span>'; }).join('');
  }

  function scene() {
    return '<svg class="lj-board__svg" viewBox="0 0 1000 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>' +
      '<linearGradient id="bdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE6F8"/><stop offset=".65" stop-color="#E9F7FD"/><stop offset="1" stop-color="#FFF6E0"/></linearGradient>' +
      '<linearGradient id="bdGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ED9F0"/><stop offset="1" stop-color="#5BC2E7"/></linearGradient></defs>' +
      '<rect width="1000" height="380" fill="url(#bdSky)"/>' +
      // sol con rayos
      '<g transform="translate(566 58) scale(.72)"><g class="lj-board__rays">' + (function () { var r = ''; for (var i = 0; i < 12; i++) r += '<rect x="-3" y="-62" width="6" height="18" rx="3" fill="#FFD23F" opacity=".55" transform="rotate(' + (i * 30) + ')"/>'; return r; })() + '</g><circle r="34" fill="#FFE266"/><circle r="24" fill="#FFD23F"/></g>' +
      // nubes
      '<g fill="#fff"><g class="lj-board__cloud" style="--d:0s;--x:40px"><ellipse cx="180" cy="70" rx="60" ry="18"/><ellipse cx="208" cy="56" rx="30" ry="22"/><ellipse cx="160" cy="60" rx="22" ry="15"/></g>' +
      '<g class="lj-board__cloud" style="--d:-6s;--x:-50px"><ellipse cx="560" cy="48" rx="48" ry="14"/><ellipse cx="584" cy="38" rx="24" ry="16"/></g>' +
      '<g class="lj-board__cloud" style="--d:-12s;--x:30px" opacity=".8"><ellipse cx="740" cy="140" rx="40" ry="12"/><ellipse cx="760" cy="131" rx="20" ry="12"/></g></g>' +
      // ciudad al fondo
      '<g fill="#CDE7F5"><rect x="20" y="200" width="46" height="90"/><rect x="72" y="170" width="34" height="120"/><rect x="112" y="214" width="56" height="76"/><rect x="600" y="186" width="40" height="104"/><rect x="646" y="206" width="60" height="84"/><rect x="712" y="160" width="30" height="130"/><rect x="900" y="196" width="50" height="94"/><rect x="954" y="216" width="40" height="74"/></g>' +
      '<g fill="#fff" opacity=".7">' + (function () { var w = ''; [[30, 214], [48, 214], [30, 236], [48, 236], [80, 186], [92, 186], [80, 210], [92, 210], [612, 200], [624, 200], [612, 224], [720, 176], [720, 200], [910, 210], [926, 210], [910, 232]].forEach(function (p) { w += '<rect x="' + p[0] + '" y="' + p[1] + '" width="8" height="10" rx="1.5"/>'; }); return w; })() + '</g>' +
      // torre de control
      '<g transform="translate(548 290)"><rect x="-9" y="-118" width="18" height="118" fill="#E3EDF5" stroke="#001E62" stroke-width="2.5"/><path d="M-30 -126 H30 L24 -150 H-24Z" fill="url(#bdGlass)" stroke="#001E62" stroke-width="2.5" stroke-linejoin="round"/><rect x="-26" y="-158" width="52" height="9" rx="3" fill="#001E62"/><path d="M0 -158 V-176" stroke="#001E62" stroke-width="2.5"/><circle class="lj-board__beacon" cy="-180" r="5" fill="#FF6F73"/></g>' +
      // terminal
      '<g transform="translate(610 290)"><rect x="0" y="-76" width="250" height="76" rx="6" fill="#fff" stroke="#001E62" stroke-width="2.5"/><path d="M-10 -76 Q125 -118 260 -76Z" fill="#5BC2E7" stroke="#001E62" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<g fill="url(#bdGlass)" stroke="#001E62" stroke-width="1.6">' + (function () { var g = ''; for (var i = 0; i < 6; i++) g += '<rect x="' + (14 + i * 38) + '" y="-60" width="30" height="40" rx="3"/>'; return g; })() + '</g>' +
      '<rect x="88" y="-92" width="74" height="16" rx="4" fill="#001E62"/><text x="125" y="-80" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="800" font-size="10" fill="#FFD23F" letter-spacing="2">CONECTY</text></g>' +
      // pista y manga de viento
      '<rect x="0" y="290" width="1000" height="90" fill="#4A5A75"/><rect x="0" y="290" width="1000" height="6" fill="#8FD8C2"/>' +
      '<g class="lj-board__runway">' + (function () { var s = ''; for (var i = 0; i < 16; i++) s += '<rect x="' + (i * 70) + '" y="334" width="38" height="6" rx="3" fill="#fff" opacity=".85"/>'; return s; })() + '</g>' +
      '<g transform="translate(940 290)"><path d="M0 0 V-62" stroke="#001E62" stroke-width="3"/><g class="lj-board__sock"><path d="M0 -62 L40 -56 L40 -46 L0 -40Z" fill="#FF6F73"/><path d="M14 -60 V-42 M28 -58 V-44" stroke="#fff" stroke-width="5"/></g></g>' +
      // estela del despegue (se dibuja al abordar)
      '<path class="lj-board__trail" d="M600 300 C 700 290, 820 200, 1010 40" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" pathLength="100"/>' +
      '</svg>';
  }

  function render(lesson, o) {
    o = o || {};
    var bl = lesson.blocks || [];
    var intro = bl.filter(function (b) { return b.type === 'intro'; })[0] || {};
    var kp = bl.filter(function (b) { return b.type === 'keypoint'; })[0];
    var steps = bl.filter(function (b) { return b.type === 'steps'; })[0] || { items: [] };
    var key = 'lj-boarded-' + (o.courseId || 'curso');
    // Si quien llama indica el estado (sala de embarque con avance guardado en el servidor), se usa solo ese;
    // la marca del navegador solo aplica a la lección de bienvenida antigua.
    var boarded = !!o.boarded; if (typeof o.boarded !== 'boolean') { try { boarded = localStorage.getItem(key) === '1'; } catch (e) {} }
    var items = steps.items || [];

    var board = (o.stages || []).map(function (s, k) {
      var st = s.state === 'done' ? 'Aterrizado' : (s.state === 'current' ? 'Embarcando' : 'Programado');
      return '<li class="is-' + (s.state || 'todo') + '" style="--c:' + s.color + '"><span class="lj-fids__code">' + flap(s.code, k * 0.2) + '</span><span class="lj-fids__dest">' + flap(s.nick.toUpperCase(), k * 0.2 + 0.15) + '</span><span class="lj-fids__st">' + flap(st.toUpperCase(), k * 0.2 + 0.4) + '</span></li>';
    }).join('');

    var node = h('<section class="lj-board' + (boarded ? ' is-boarded' : '') + '">' +
      '<div class="lj-board__stage">' + scene() +
        '<div class="lj-board__rumbo" aria-hidden="true">' + (LJ.Rumbo ? LJ.Rumbo.svg('saluda') : '') + '</div>' +
        '<div class="lj-board__hello"><p class="lj-board__eyebrow">' + esc(intro.eyebrow || '') + '</p><h2 class="lj-board__title">' + esc(intro.title || lesson.title) + '</h2><p class="lj-board__body">' + esc(intro.body || '') + '</p></div>' +
        '<div class="lj-fids" role="table" aria-label="Tablero de salidas"><p class="lj-fids__head"><span>' + I('map') + 'Salidas</span><span class="lj-fids__clock">' + esc(o.flight || '') + '</span></p><ul>' + board + '</ul></div>' +
      '</div>' +
      '<div class="lj-board__grid">' +
        // pase de abordar
        '<article class="lj-bpass"><header class="lj-bpass__top"><span>' + I('map') + 'Pase de abordar</span><span>' + esc(o.flight || '') + '</span></header>' +
          '<div class="lj-bpass__body"><div class="lj-bpass__row"><div><small>Pasajero</small><b>' + esc(o.name || 'Viajero') + '</b></div><div><small>Copiloto</small><b>RUMBO</b></div></div>' +
          '<div class="lj-bpass__route"><div><b>INI</b><small>Despegue</small></div><span class="lj-bpass__line"><i></i></span><div><b>META</b><small>' + esc((o.stages || []).length) + ' destinos · ' + esc(o.escalas || '') + ' escalas</small></div></div>' +
          (kp ? '<div class="lj-bpass__purpose"><small>' + I(kp.icon || 'target') + esc(kp.title || 'Propósito del viaje') + '</small><p>' + esc(kp.text || '') + '</p></div>' : '') + '</div>' +
          '<div class="lj-bpass__stamp" aria-hidden="true"><span>A bordo</span><small>' + esc(o.flight || '') + '</small></div>' +
          '<div class="lj-bpass__barcode" aria-hidden="true"></div></article>' +
        // check-in
        '<div class="lj-checkin"><p class="lj-checkin__eyebrow">Check-in</p><h3 class="lj-checkin__title">' + esc(steps.title || 'Así funciona este viaje') + '</h3>' +
          '<p class="lj-checkin__hint">' + (boarded ? '¡Ya estás a bordo! Puedes repasar cada regla cuando quieras.' : esc(steps.hint || 'Toca cada punto para hacer tu check-in antes de abordar.')) + '</p>' +
          '<ol class="lj-checkin__list">' + items.map(function (it, k) {
            return '<li><button type="button" class="lj-checkin__item' + (boarded ? ' is-checked' : '') + '" aria-expanded="' + (boarded ? 'true' : 'false') + '"><span class="lj-checkin__n">' + (k + 1) + '</span><span class="lj-checkin__ic">' + I(it.icon || 'check') + '</span><span class="lj-checkin__txt"><b>' + esc(it.title) + '</b><span class="lj-checkin__more">' + esc(it.text) + '</span></span><span class="lj-checkin__ok">' + I('check') + '</span></button></li>';
          }).join('') + '</ol>' +
          '<div class="lj-checkin__foot"><span class="lj-checkin__count" aria-live="polite"></span><button type="button" class="lj-btn lj-btn--primary lj-checkin__go"' + (boarded ? ' hidden' : '') + '>¡Abordar! ' + I('arrowRight') + '</button></div>' +
          '<p class="lj-checkin__after" aria-live="polite">' + (boarded ? esc(o.after || lesson.after || '¡Despegamos! Toca Continuar para llegar a la primera parada.') : '') + '</p>' +
        '</div></div></section>');

    var btns = node.querySelectorAll('.lj-checkin__item'), go = node.querySelector('.lj-checkin__go'), count = node.querySelector('.lj-checkin__count');
    function refresh() {
      var n = node.querySelectorAll('.lj-checkin__item.is-checked').length;
      count.textContent = n + ' de ' + btns.length + ' puntos revisados';
      go.disabled = n < btns.length;
      if (node.classList.contains('is-boarded')) count.textContent = '¡Check-in completo!';
    }
    [].forEach.call(btns, function (b) {
      b.addEventListener('click', function () {
        var open = b.getAttribute('aria-expanded') === 'true';
        b.setAttribute('aria-expanded', open ? 'false' : 'true');
        b.classList.add('is-checked');
        refresh();
      });
    });
    go.addEventListener('click', function () {
      if (go.disabled || node.classList.contains('is-boarding')) return;
      node.classList.remove('is-boarded'); void node.offsetWidth;
      node.classList.add('is-boarding');
      if (LJ.Sound) LJ.Sound.plane();
      setTimeout(function () {
        node.classList.remove('is-boarding'); node.classList.add('is-boarded');
        if (typeof o.boarded !== 'boolean') { try { localStorage.setItem(key, '1'); } catch (e) {} }
        node.querySelector('.lj-checkin__after').innerHTML = esc(o.after || lesson.after || '¡Despegamos! Toca Continuar para llegar a la primera parada.');
        go.hidden = true; count.textContent = '¡Check-in completo!';
        if (o.onBoard) o.onBoard();
      }, 2600);
    });
    refresh();
    return node;
  }

  LJ.Boarding = { render: render };
})();
