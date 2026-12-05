/* GECA Learning Journeys · Piezas gráficas del viaje (cursos con narrativa)
 * Rediseña el bloque 'infographic' como infografía ilustrada: encabezado con escena del destino y RUMBO,
 * puntos como paradas de una ruta, mensaje final como tarjeta de abordar y franja de colaboración
 * (logo del cliente + logo de GECA Creativo). Descarga real en PNG y PDF (funciona en macOS/Safari):
 * se dibuja la pieza en un lienzo con html2canvas y, para PDF, se arma con jsPDF (ambas
 * alojadas en assets/vendor y cargadas solo al pedir la descarga). Si no cargan, se usa la impresión del navegador como respaldo.
 */
(function () {
  'use strict';
  var LJ = window.LJ = window.LJ || {}, LJB = LJ.blocks;
  if (!LJB || !LJB.get) return;
  var base = LJB.get('infographic');
  var I = function (n) { return window.LJIcon ? window.LJIcon(n) : ''; };
  var esc = LJB.esc;
  var GECA_LOGO = '../Logo%20GECA.png';
  // librerías propias del sitio (MIT), cargadas solo al pedir una descarga
  var LIBS = {
    h2c: new URL('assets/vendor/html2canvas.min.js', location.href).href,
    pdf: new URL('assets/vendor/jspdf.umd.min.js', location.href).href
  };
  function load(src) {
    return new Promise(function (ok, ko) {
      if (document.querySelector('script[data-lib="' + src + '"]')) { var t = setInterval(function () { if ((src === LIBS.h2c && window.html2canvas) || (src === LIBS.pdf && window.jspdf)) { clearInterval(t); ok(); } }, 50); setTimeout(function () { clearInterval(t); ko(new Error('timeout')); }, 15000); return; }
      var s = document.createElement('script'); s.src = src; s.async = true; s.setAttribute('data-lib', src);
      s.onload = function () { ok(); }; s.onerror = function () { ko(new Error('No se pudo cargar ' + src)); };
      document.head.appendChild(s);
    });
  }
  function slug(t) { return String(t || 'pieza').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'pieza'; }
  function saveBlob(blob, name) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }
  // los íconos usan currentColor: se fija el color real antes de dibujar para que no salgan negros
  function freezeColors(root) {
    [].forEach.call(root.querySelectorAll('svg'), function (sv) {
      var c = getComputedStyle(sv).color;
      [].forEach.call(sv.querySelectorAll('[stroke="currentColor"]'), function (e) { e.setAttribute('stroke', c); });
      [].forEach.call(sv.querySelectorAll('[fill="currentColor"]'), function (e) { e.setAttribute('fill', c); });
      if (sv.getAttribute('stroke') === 'currentColor') sv.setAttribute('stroke', c);
      if (sv.getAttribute('fill') === 'currentColor') sv.setAttribute('fill', c);
    });
  }
  function render(node, opts) {
    opts = opts || {};
    // copia fuera de pantalla con ancho fijo: la imagen sale igual en cualquier pantalla
    var holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:-12000px;top:0;width:' + (opts.width || 1120) + 'px;pointer-events:none';
    var copy = node.cloneNode(true); copy.classList.add(opts.exportClass || 'lj-post--export');
    holder.appendChild(copy); document.body.appendChild(holder);
    freezeColors(copy);
    var imgs = [].slice.call(copy.querySelectorAll('img'));
    return Promise.all(imgs.map(function (im) { return im.complete ? 0 : new Promise(function (r) { im.onload = im.onerror = r; }); }))
      .then(function () { return (document.fonts && document.fonts.ready) || 0; })
      .then(function () { return window.html2canvas(copy, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false }); })
      .then(function (cv) { holder.remove(); return cv; }, function (e) { holder.remove(); throw e; });
  }
  function download(node, title, fmt, btn, opts) {
    opts = opts || {};
    var label = btn.innerHTML; btn.disabled = true; btn.innerHTML = I('refresh') + '<span>Preparando…</span>';
    var done = function () { btn.disabled = false; btn.innerHTML = label; };
    load(LIBS.h2c).then(function () { return render(node, opts); }).then(function (cv) {
      if (fmt === 'png') return new Promise(function (ok) { cv.toBlob(function (b) { saveBlob(b, slug(title) + '.png'); ok(); }, 'image/png'); });
      return load(LIBS.pdf).then(function () {
        var JsPDF = window.jspdf.jsPDF, land = cv.width > cv.height;
        var pdf = new JsPDF({ orientation: land ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
        var pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), m = opts.margin != null ? opts.margin : 8;
        var r = Math.min((pw - 2 * m) / cv.width, (ph - 2 * m) / cv.height), w = cv.width * r, h = cv.height * r;
        pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', (pw - w) / 2, (ph - h) / 2, w, h);
        saveBlob(pdf.output('blob'), slug(title) + '.pdf');
      });
    }).then(done, function () {
      done();
      // respaldo: impresión del navegador (Guardar como PDF)
      if (LJ.printPoster) LJ.printPoster(node, title, opts.orient || 'portrait');
    });
  }
  LJ.Export = { download: download, load: function () { return load(LIBS.h2c); } };

  /* ---------- cuerpos distintos según el formato de la pieza ---------- */
  var TINTS = ['#E3F2FC', '#FFF6CC', '#DDF4EC', '#FFE4E2', '#EDE7FB', '#E0F7FA', '#FFF0DC', '#E8F0FF'];
  function suitcaseArt() {
    return '<svg class="lj-pz-suit__art" viewBox="0 0 260 250" aria-hidden="true">' +
      '<rect x="98" y="18" width="64" height="40" rx="14" fill="none" stroke="#001E62" stroke-width="10"/>' +
      '<rect x="22" y="50" width="216" height="180" rx="26" fill="#1F5FA8"/><rect x="22" y="50" width="216" height="180" rx="26" fill="none" stroke="#001E62" stroke-width="5"/>' +
      '<rect x="70" y="50" width="16" height="180" fill="#FFD23F"/><rect x="174" y="50" width="16" height="180" fill="#FFD23F"/>' +
      '<rect x="22" y="128" width="216" height="10" fill="#001E62" opacity=".35"/>' +
      '<circle cx="128" cy="92" r="22" fill="#fff"/><path d="M118 92 l7 7 13-14" fill="none" stroke="#12805C" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="104" y="160" width="48" height="30" rx="6" fill="#FF6F73" transform="rotate(-8 128 175)"/><text x="128" y="181" text-anchor="middle" font-family="Montserrat,Arial" font-weight="800" font-size="12" fill="#fff" transform="rotate(-8 128 175)">SST</text>' +
      '<circle cx="58" cy="236" r="12" fill="#001E62"/><circle cx="202" cy="236" r="12" fill="#001E62"/></svg>';
  }
  var BODY = {
    // Equipaje de mano: maleta + etiquetas de equipaje
    suitcase: function (b) {
      return '<div class="lj-pz-suit">' + suitcaseArt() + '<ul class="lj-pz-suit__tags">' + b.items.map(function (it, i) {
        return '<li class="lj-pz-tag" style="--t:' + TINTS[i % 4] + '"><span class="lj-pz-tag__hole"></span>' +
          '<div class="lj-pz-tag__top"><span class="lj-pz-tag__icon">' + I(it.icon) + '</span><span class="lj-pz-tag__no">Etiqueta 0' + (i + 1) + '</span></div>' +
          '<h3>' + esc(it.title) + '</h3><p>' + esc(it.text) + '</p></li>';
      }).join('') + '</ul></div>';
    },
    // Directorio de a bordo: tablero oscuro de aeropuerto
    board: function (b) {
      return '<div class="lj-pz-board"><div class="lj-pz-board__head"><span>Equipo</span><span>¿Para qué acudir?</span><span>Puerta</span></div>' + b.items.map(function (it, i) {
        return '<div class="lj-pz-board__row"><div class="lj-pz-board__team"><span class="lj-pz-board__icon">' + I(it.icon) + '</span><h3>' + esc(it.title) + '</h3></div>' +
          '<p>' + esc(it.text) + '</p><span class="lj-pz-board__gate">' + 'ABCDEFGH'[i] + '</span></div>';
      }).join('') + '</div>';
    },
    // Mapa del detective: tablero de corcho con notas, chinches e hilos rojos hacia la lupa central
    detective: function (b) {
      var cells = [[1, 1], [1, 2], [1, 3], [1, 4], [2, 1], [2, 4], [3, 1], [3, 4]];
      var strings = cells.slice(0, b.items.length).map(function (c) {
        var x = (c[1] - 0.5) * 100, y = (c[0] - 1) * 100 + 14;
        return '<line x1="200" y1="200" x2="' + x + '" y2="' + y + '"/>';
      }).join('');
      return '<div class="lj-pz-cork"><svg class="lj-pz-cork__strings" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><g stroke="#D93A43" stroke-width="2" vector-effect="non-scaling-stroke">' + strings + '</g></svg>' +
        '<div class="lj-pz-cork__center"><span class="lj-pz-cork__lens">' + I('search') + '</span><b>' + b.items.length + ' pistas</b><span>para cuidarte cada día</span>' + (LJ.Rumbo ? '<span class="lj-pz-cork__pilot">' + LJ.Rumbo.svg('explora', { label: '' }) + '</span>' : '') + '</div>' +
        b.items.map(function (it, i) {
          var c = cells[i] || [1, 1], rot = [-2.5, 1.8, -1.2, 2.4, 1.5, -2, 2.2, -1.6][i % 8];
          return '<div class="lj-pz-note" style="grid-row:' + c[0] + ';grid-column:' + c[1] + ';--r:' + rot + 'deg;--t:' + (i % 2 ? '#FFF6CC' : '#FFFFFF') + '"><span class="lj-pz-note__pin"></span>' +
            '<div class="lj-pz-note__head"><span class="lj-pz-note__icon">' + I(it.icon) + '</span><b>Pista ' + (i + 1) + '</b></div><h3>' + esc(it.title) + '</h3><p>' + esc(it.text) + '</p></div>';
        }).join('') + '</div>';
    },
    // Plan de vuelo: ruta vertical con fases (tono sereno)
    flightplan: function (b) {
      return '<ol class="lj-pz-plan">' + b.items.map(function (it, i) {
        var t = String(it.title).replace(/^\s*\d+\.\s*/, '');
        return '<li class="lj-pz-plan__step"><div class="lj-pz-plan__wp"><span>' + (i + 1) + '</span></div><div class="lj-pz-plan__body"><p class="lj-pz-plan__phase">Fase ' + (i + 1) + ' de ' + b.items.length + '</p><h3><span class="lj-pz-plan__icon">' + I(it.icon) + '</span><span class="lj-pz-plan__t">' + esc(t) + '</span></h3><p>' + esc(it.text) + '</p></div></li>';
      }).join('') + '</ol>';
    },
    // Diario de viaje: página de pasaporte con un sello por destino
    journal: function (b, ctx) {
      var J = ctx.journey, nar = ctx.course.narrative;
      return '<div class="lj-pz-journal">' + b.items.map(function (it, i) {
        // cada entrada resume una escala: el sello muestra la escala y el destino al que pertenece
        var md = J.idx.modules[i], st = md ? md.stage : null, sIx = st ? st.index : i;
        var nick = st && nar.stages && nar.stages[st.ref.id] ? nar.stages[st.ref.id].nick : '', col = st ? st.ref.color : '#5BC2E7';
        var escN = md && nar.modules && nar.modules[md.ref.id] ? nar.modules[md.ref.id].nick : 'Escala ' + (i + 1);
        return '<article class="lj-pz-page" style="--c:' + col + ';--r:' + [-4, 3, -2, 4][i % 4] + 'deg">' +
          '<div class="lj-pz-page__art">' + (LJ.Journeyart ? LJ.Journeyart.dest(sIx + 1) : '') + '</div>' +
          '<span class="lj-pz-stamp"><small>' + esc(escN) + '</small><b>' + esc(nick || 'Visitado') + '</b><small>✓ Visitado</small></span>' +
          '<h3>' + esc(it.title) + '</h3><p>' + esc(it.text) + '</p></article>';
      }).join('') + '</div>';
    }
  };
  var POSE = { suitcase: 'vuela', board: 'saluda', detective: 'piensa', flightplan: 'explica', journal: 'felicita' };

  LJB.register('infographic', function (b, ctx) {
    var course = ctx && ctx.course, J = ctx && ctx.journey;
    if (!course || !course.narrative || !J) return base(b, ctx);
    var entry = J.idx.byId[ctx.lessonId] || {}, stage = entry.stage, mod = entry.module;
    var sIdx = stage ? J.idx.stages.indexOf(stage) : 0;
    var color = stage ? stage.ref.color : '#5BC2E7';
    var nar = course.narrative, sn = (nar.stages && stage && nar.stages[stage.ref.id]) || {};
    var modName = mod && nar.modules && nar.modules[mod.ref.id] ? nar.modules[mod.ref.id].nick : '';
    var brand = (course.theme && course.theme.brand) || {};
    var n = b.items.length, cols = n === 3 ? 3 : (n % 4 === 0 ? 4 : Math.min(n, 4));
    var root = document.createElement('section'); root.className = 'lj-info';
    var layout = BODY[b.layout] ? b.layout : null;
    var html = '<div class="lj-post' + (layout ? ' lj-post--' + layout : '') + '" style="--c:' + color + ';--cols:' + cols + '">' +
      '<div class="lj-post__sky" aria-hidden="true"><i></i><i></i><i></i></div>' +
      '<header class="lj-post__head"><div class="lj-post__copy">' +
        '<p class="lj-post__kicker"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" fill="currentColor" transform="rotate(45 12 12)"/></svg>' + esc(b.kicker || 'Recuerdo de viaje') + (modName ? ' · ' + esc(modName) : '') + '</p>' +
        '<h2 class="lj-post__title">' + esc(b.title) + '</h2>' + (b.subtitle ? '<p class="lj-post__sub">' + esc(b.subtitle) + '</p>' : '') +
        (sn.nick ? '<p class="lj-post__dest"><b>Destino ' + (sIdx + 1) + '</b>' + esc(sn.nick) + '</p>' : '') + '</div>' +
        '<div class="lj-post__art" aria-hidden="true">' + (LJ.Journeyart ? LJ.Journeyart.dest(sIdx + 1) : '') + '<span class="lj-post__pilot">' + (LJ.Rumbo ? LJ.Rumbo.svg(POSE[layout] || 'vuela', { label: '' }) : '') + '</span></div>' +
      '</header>' +
      (layout ? BODY[layout](b, ctx) : '<ol class="lj-post__route">' + b.items.map(function (it, i) {
        var ink = /^#0{2}1E62$/i.test(color) ? '#FFFFFF' : '#001E62';
        var pin = '<svg class="lj-post__pin" viewBox="0 0 44 52" aria-hidden="true"><path d="M22 50 C 22 50 4 31 4 20 A18 18 0 0 1 40 20 C 40 31 22 50 22 50Z" fill="' + color + '" stroke="#FFFFFF" stroke-width="3.5"/>' +
          '<text x="22" y="26.5" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-weight="800" font-size="17" fill="' + ink + '">' + (i + 1) + '</text></svg>';
        return '<li class="lj-post__stop" style="--i:' + i + '">' + pin +
          '<div class="lj-post__card"><span class="lj-post__icon">' + I(it.icon) + '</span><h3>' + esc(it.title) + '</h3><p>' + esc(it.text) + '</p></div></li>';
      }).join('') + '</ol>') +
      (b.footer ? '<div class="lj-post__msg"><span class="lj-post__msgtag">Mensaje de cabina</span><p>' + esc(b.footer) + '</p><span class="lj-post__bar" aria-hidden="true"></span></div>' : '') +
      '<footer class="lj-post__collab">' +
        (brand.logo ? '<img src="' + new URL(brand.logo, location.href).href + '" alt="' + esc(brand.name || course.organization.name) + '">' : '<b>' + esc(course.organization.name) + '</b>') +
        '<span>en colaboración con</span><img class="lj-post__geca" src="' + new URL(GECA_LOGO, location.href).href + '" alt="GECA Creativo"></footer>' +
      '</div>';
    root.innerHTML = html;
    var actions = document.createElement('div'); actions.className = 'lj-info__actions';
    var png = document.createElement('button'); png.type = 'button'; png.className = 'lj-btn lj-btn--ghost'; png.innerHTML = I('download') + '<span>Descargar imagen (PNG)</span>';
    var pdf = document.createElement('button'); pdf.type = 'button'; pdf.className = 'lj-btn lj-btn--primary'; pdf.innerHTML = I('download') + '<span>Descargar PDF</span>';
    png.addEventListener('click', function () { download(root.querySelector('.lj-post'), (b.kicker ? b.kicker + ' - ' : '') + b.title, 'png', png); });
    pdf.addEventListener('click', function () { download(root.querySelector('.lj-post'), (b.kicker ? b.kicker + ' - ' : '') + b.title, 'pdf', pdf); });
    actions.appendChild(png); actions.appendChild(pdf); root.appendChild(actions);
    ctx.save({ viewed: true }, true);
    return root;
  });
})();
