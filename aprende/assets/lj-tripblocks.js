/* GECA Learning Journeys · Capa de viaje para los bloques de las lecciones (cursos con narrativa)
 * Viste los bloques existentes con el lenguaje del viaje sin cambiar su contenido ni su lógica:
 *   text      -> Bitácora de viaje          keypoint  -> Aviso de cabina (con campanita)
 *   steps     -> Itinerario con paradas     accordion -> Preguntas a bordo (etiquetas de equipaje)
 *   cards     -> Postales que se sellan     compare   -> Acuerdo de dos vías
 *   scenarios -> Puertas de embarque A/B/C  truefalse -> Control de seguridad
 *   classify  -> Torre de control (llamados entrantes)
 * LJ.TripBlocks.enhance(container, { tone })
 */
(function () {
  'use strict';
  var LJ = window.LJ = window.LJ || {};
  var I = function (n) { return window.LJIcon ? window.LJIcon(n) : ''; };
  function label(node, icon, text, cls) {
    if (!node || node.querySelector(':scope > .lj-trip-label')) return;
    var p = document.createElement('p');
    p.className = 'lj-trip-label' + (cls ? ' ' + cls : '');
    p.innerHTML = I(icon) + '<span>' + text + '</span>';
    node.insertBefore(p, node.firstChild);
  }
  function enhance(root, o) {
    if (!root) return;
    o = o || {};
    root.classList.add('lj-blocks--trip');
    if (o.tone === 'sensible') root.classList.add('is-calm');
    [].forEach.call(root.querySelectorAll('.lj-block--text'), function (n) { label(n, 'book', 'Bitácora de viaje'); });
    [].forEach.call(root.querySelectorAll('.lj-block--keypoint'), function (n) {
      var body = n.querySelector(':scope > div'); if (body) label(body, 'info', 'Aviso de cabina', 'lj-trip-label--cabin');
      if (!n.querySelector('.lj-cabin-light')) { var l = document.createElement('span'); l.className = 'lj-cabin-light'; l.setAttribute('aria-hidden', 'true'); n.appendChild(l); }
    });
    [].forEach.call(root.querySelectorAll('.lj-block--steps'), function (n) { label(n, 'map', 'Itinerario'); });
    [].forEach.call(root.querySelectorAll('.lj-block--accordion'), function (n) { label(n, 'hand', 'Preguntas a bordo · toca cada etiqueta para abrirla'); });
    [].forEach.call(root.querySelectorAll('.lj-block--compare'), function (n) {
      var heads = [].map.call(n.querySelectorAll('.lj-compare__head h3'), function (x) { return x.textContent; }).join(' ');
      if (/comprome/i.test(heads)) { label(n, 'handshake', 'Acuerdo de dos vías'); n.classList.add('lj-compare--deal'); }
      else if (/\bS[IÍ]\b|\bNO\b/.test(heads)) { label(n, 'search', 'Compara y distingue'); n.classList.add('lj-compare--yesno'); }
      else label(n, 'map', 'Compara las rutas');
    });
    [].forEach.call(root.querySelectorAll('.lj-tf'), function (n) { var h = n.querySelector('.lj-block-head .lj-hint'); if (h && !/Control|Verifica/.test(h.textContent)) h.insertAdjacentHTML('afterbegin', '<b class="lj-trip-chip">' + (o.tone === 'sensible' ? 'Verifica' : 'Control de seguridad') + '</b>'); });
    // Torre de control (clasificación): cada situación es un llamado entrante que se deriva a un equipo
    [].forEach.call(root.querySelectorAll('.lj-classify'), function (n) {
      var calm = o.tone === 'sensible';
      var h = n.querySelector('.lj-block-head .lj-hint'); if (h && !/Torre|Analiza/.test(h.textContent)) h.insertAdjacentHTML('afterbegin', '<b class="lj-trip-chip">' + (calm ? 'Analiza cada caso' : 'Torre de control') + '</b>');
      [].forEach.call(n.querySelectorAll('.lj-cls'), function (c, k) {
        if (c.querySelector('.lj-cls__call')) return;
        c.insertAdjacentHTML('afterbegin', '<p class="lj-cls__call"><span class="lj-cls__radar" aria-hidden="true"></span>' + (calm ? 'Caso para analizar · ' : 'Llamado entrante · ') + (k + 1) + '</p>');
        [].forEach.call(c.querySelectorAll('.lj-chip'), function (ch, j) { ch.style.setProperty('--t', ['#FFD23F', '#5BC2E7', '#00AAD5', '#8FD8C2', '#FF6F73'][j % 5]); });
      });
    });
    // Tarjetas como nubes de pensamiento (look 'clouds'): RUMBO pensando encabeza el bloque
    [].forEach.call(root.querySelectorAll('[data-look="clouds"]'), function (n) {
      if (n.querySelector('.lj-think')) return;
      var h = document.createElement('div'); h.className = 'lj-think'; h.setAttribute('aria-hidden', 'true');
      h.innerHTML = '<span class="lj-think__pilot">' + (LJ.Rumbo ? LJ.Rumbo.svg('piensa') : '') + '</span><span class="lj-think__dots"><i></i><i></i><i></i></span>';
      n.insertBefore(h, n.firstChild);
      [].forEach.call(n.querySelectorAll('.lj-card'), function (c, k) { c.style.setProperty('--f', k); });
    });
    // Tarjeta de seguridad del avión (look 'rules'): cada norma con su pictograma
    [].forEach.call(root.querySelectorAll('[data-look="rules"]'), function (n) {
      if (n.querySelector('.lj-rules__head')) return;
      var head = document.createElement('div'); head.className = 'lj-rules__head';
      head.innerHTML = '<span>' + I('info') + 'Tarjeta de seguridad</span><b>Normas a bordo</b><em>Conecty · Lee antes de despegar</em>';
      n.insertBefore(head, n.firstChild);
      var lab = n.querySelector(':scope > .lj-trip-label'); if (lab) lab.remove();
      [].forEach.call(n.querySelectorAll('.lj-step'), function (st, k) {
        var t = (st.querySelector('.lj-step__title') || st).textContent;
        var kind = /^no |libres de|tampoco|prohib/i.test(t) ? 'no' : (/inspecci|prueba|control/i.test(t) ? 'check' : 'yes');
        st.classList.add('lj-rule', 'lj-rule--' + kind);
        st.setAttribute('data-tag', kind === 'no' ? 'Prohibido' : (kind === 'check' ? 'Controles' : 'Te apoyamos'));
        st.style.setProperty('--r', k);
      });
    });
    // número de expediente según el orden de los 8 riesgos del curso
    var order = o.riskOrder || [];
    [].forEach.call(root.querySelectorAll('.lj-risk'), function (n, k) {
      var t = (n.querySelector('.lj-risk__head h3') || {}).textContent || '', ix = order.indexOf(t.trim());
      n.setAttribute('data-caso', '0' + (ix > -1 ? ix + 1 : k + 1));
    });
    [].forEach.call(root.querySelectorAll('.lj-office'), function (n) { var h = n.querySelector('.lj-block-head .lj-hint'); if (h && !/detective/i.test(h.textContent)) h.insertAdjacentHTML('afterbegin', '<b class="lj-trip-chip">Modo detective</b>'); });
    [].forEach.call(root.querySelectorAll('.lj-block--riskgrid'), function (n) { label(n, 'search', 'Expedientes abiertos'); });
    [].forEach.call(root.querySelectorAll('.lj-process__line'), function (line) {
      if (line.querySelector('.lj-process__plane')) return;
      var p = document.createElement('li'); p.className = 'lj-process__plane'; p.setAttribute('aria-hidden', 'true');
      p.innerHTML = '<svg viewBox="0 0 24 24"><path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" fill="currentColor" transform="rotate(90 12 12)"/></svg>';
      line.appendChild(p);
    });
    [].forEach.call(root.querySelectorAll('.lj-block--infographic'), function (n) { label(n, 'download', 'Recuerdo de la escala · guárdalo o descárgalo'); });
    // campanita de cabina cuando el aviso entra en pantalla (una vez por aviso)
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add('is-lit'); io.unobserve(e.target);
          if (LJ.Sound && LJ.Sound.ding) LJ.Sound.ding();
        });
      }, { threshold: 0.6 });
      [].forEach.call(root.querySelectorAll('.lj-block--keypoint'), function (n) { io.observe(n); });
    } else {
      [].forEach.call(root.querySelectorAll('.lj-block--keypoint'), function (n) { n.classList.add('is-lit'); });
    }
  }
  LJ.TripBlocks = { enhance: enhance };
})();
