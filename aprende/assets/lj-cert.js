/* GECA Learning Journeys · Certificados del viaje
 * Un certificado por destino (se habilita al completar la etapa y aprobar sus desafíos, o al aprobar la ruta
 * de refuerzo) y un certificado final de la travesía (al completar y aprobar todo el curso).
 * Los textos vienen del curso (course.narrative.certificates). El certificado lleva solo la marca del cliente.
 * LJ.Cert.enabled(J)              -> el curso trae certificados
 * LJ.Cert.list(J)                 -> [{ key, kind:'stage'|'final', stage, ready, reason, date }]
 * LJ.Cert.open(J, key, { name })  -> abre el visor con vista previa y descarga PNG / PDF
 */
(function () {
  'use strict';
  var LJ = window.LJ = window.LJ || {};
  var W = 1123, H = 794;   // A4 horizontal a 96 ppp
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function I(n) { return window.LJIcon ? window.LJIcon(n) : ''; }
  function cfg(J) { return J && J.course && J.course.narrative && J.course.narrative.certificates; }
  function pick(v, g) { return v == null ? '' : (typeof v === 'string' ? v : (v[g] || v.f || v.m || '')); }
  function fmtDate(d) { try { return new Date(d).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }
  function shortDate(d) { try { var x = new Date(d); return ('0' + x.getDate()).slice(-2) + '·' + ('0' + (x.getMonth() + 1)).slice(-2) + '·' + x.getFullYear(); } catch (e) { return ''; } }
  function title(s) { return String(s || '').toLowerCase().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }

  /* ---------- reglas de habilitación ---------- */
  function stageQuizzes(J, s) {
    var out = [];
    (s.lessonIds || []).forEach(function (lid) {
      var l = J.idx.byId[lid]; if (!l) return;
      l.ref.blocks.forEach(function (b) { if (b.type === 'quiz') out.push(b); });
    });
    return out;
  }
  function refApproved(J) { var r = J.state.reinforcement; return !!(r && r.status === 'aprobado'); }
  function lastAt(rec) { var a = (rec && rec.attempts) || []; return a.length ? a[a.length - 1].at : null; }
  function stageInfo(J, s) {
    var got = J.badgeAt(s.ref.badge);
    var qs = stageQuizzes(J, s), failed = false, dates = got ? [got] : [];
    qs.forEach(function (b) {
      var rec = J.quizRecord(b.id);
      if (rec && rec.passed) { var ok = (rec.attempts || []).filter(function (t) { return t.passed; })[0]; if (ok && ok.at) dates.push(ok.at); }
      else failed = true;
    });
    if (!got) return { ready: false, reason: 'Completa este destino para habilitar tu certificado.' };
    if (failed) {
      if (refApproved(J)) { var rq = J.reinforcementQuiz && J.reinforcementQuiz(); var d = rq && lastAt(J.quizRecord(rq.id)); if (d) dates.push(d); }
      else return { ready: false, reason: 'Se habilita cuando apruebes el desafío de este destino o tu ruta de refuerzo.' };
    }
    dates.sort();
    return { ready: true, date: dates[dates.length - 1] || got };
  }
  function finalInfo(J) {
    var st = J.compliance ? J.compliance() : '';
    if (st === 'aprobado' || st === 'aprobado_refuerzo') return { ready: true, date: J.state.completedAt || new Date().toISOString() };
    return { ready: false, reason: st === 'no_aprobado' ? 'El certificado final requiere aprobar la reinducción.' : 'Se habilita al completar y aprobar todos los destinos.' };
  }
  function list(J) {
    var c = cfg(J); if (!c) return [];
    var out = J.idx.stages.filter(function (s) { return c.stages && c.stages[s.ref.id]; }).map(function (s) {
      var inf = stageInfo(J, s);
      return { key: s.ref.id, kind: 'stage', stage: s, ready: inf.ready, reason: inf.reason, date: inf.date };
    });
    if (c.final) { var f = finalInfo(J); out.push({ key: 'final', kind: 'final', ready: f.ready, reason: f.reason, date: f.date }); }
    return out;
  }

  /* ---------- género de la credencial (lo elige la persona una sola vez) ---------- */
  function gKey(J) { return 'lj-cert-g:' + J.course.id; }
  /* Concordancia de la credencial según el primer nombre: 'f' femenino, 'm' masculino, 'n' neutro "Explorador(a)".
   * Primero listas de nombres frecuentes en Colombia; luego la terminación (-a femenino, -o masculino); si no es claro, neutro. */
  var FEM = ('isabel raquel ruth beatriz luz carmen ines mercedes dolores pilar consuelo rocio soledad rosario nieves karen katherine katherin katerine kathe ' +
    'jennifer evelyn ingrid miriam marisol maribel nicole astrid lizeth lisbeth yamile ivonne ivon yuliet jasmin yasmin belen noemi abigail esther judith edith gladys ' +
    'doris mabel nathaly nataly natali sharon allison madison sol flor deisy deysi leidy leydi sandy wendy nancy betty mary keily katy nury marleny sirley shirley yenny jenny ' +
    'angie stefany estefany stephany cristel emily ashley abril karol carol angeles lucy ruby deimy maibel yaneth janeth lisseth yuly yudy heidy sully any ana maria').split(' ');
  var MASC = ('luca nicola joshua bautista borja jose juan carlos andres luis jorge miguel david daniel felipe sebastian simon victor jesus robinson william jhon john edwin ' +
    'oscar cesar julian fabian ruben samuel manuel gabriel rafael ismael israel angel adrian cristian christian kevin brayan bryan steven jefferson wilson nelson edgar ' +
    'hector oliver javier alexander alex esteban jonathan jhonatan yeison jeison duvan elkin hernan german ivan johan jair omar emanuel abel noel isaac axel ian thomas tomas jhan jhon').split(' ');
  function genderOf(name) {
    var f = String(name || '').trim().split(/\s+/)[0] || '';
    f = f.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
    if (!f) return 'n';
    if (FEM.indexOf(f) > -1) return 'f';
    if (MASC.indexOf(f) > -1) return 'm';
    if (/a$/.test(f)) return 'f';
    if (/o$/.test(f)) return 'm';
    return 'n';
  }

  /* ---------- piezas gráficas ---------- */
  function logo(J, dark) {
    var b = (J.course.theme && J.course.theme.brand) || {}, src = dark ? (b.logoOnDark || b.logo) : (b.logo || b.logoOnDark);
    return src ? '<img class="lj-cert__logo" src="' + esc(new URL(src, location.href).href) + '" alt="' + esc(b.name || J.course.organization.name) + '">' : '<b class="lj-cert__logo-t">' + esc(J.course.organization.name) + '</b>';
  }
  function plane(color) {
    return '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M44 22.5 28 19 19 5h-4l4.5 14.2L9 18l-3.5-5H3l2.2 9-2.2 9h2.5L9 26l10.5-1.2L15 39h4l9-14 16-3.5c1.6-.4 1.6-2.6 0-3z" fill="' + color + '"/></svg>';
  }
  // matasellos circular con texto en curva
  function postmark(id, top, mid, bottom, color) {
    return '<svg class="lj-cert__pm" viewBox="0 0 200 200" aria-hidden="true">' +
      '<defs><path id="pm-' + id + '" d="M100,100 m-72,0 a72,72 0 1,1 144,0 a72,72 0 1,1 -144,0"/></defs>' +
      '<circle cx="100" cy="100" r="94" fill="none" stroke="' + color + '" stroke-width="5"/>' +
      '<circle cx="100" cy="100" r="60" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-dasharray="4 5"/>' +
      '<text font-family="Nunito Sans, sans-serif" font-weight="800" font-size="15" letter-spacing="3.2" fill="' + color + '"><textPath href="#pm-' + id + '" startOffset="0">' + esc(top) + '</textPath></text>' +
      '<text x="100" y="84" text-anchor="middle" font-family="Nunito Sans, sans-serif" font-weight="800" font-size="12" letter-spacing="2.5" fill="' + color + '">' + esc(mid[0]) + '</text>' +
      '<text x="100" y="122" text-anchor="middle" font-family="Quicksand, sans-serif" font-weight="700" font-size="42" fill="' + color + '">' + esc(mid[1]) + '</text>' +
      '<text x="100" y="141" text-anchor="middle" font-family="Nunito Sans, sans-serif" font-weight="800" font-size="10.5" letter-spacing="1" fill="' + color + '">' + esc(bottom) + '</text></svg>';
  }
  function route(color) {
    return '<svg class="lj-cert__route" viewBox="0 0 700 60" preserveAspectRatio="none" aria-hidden="true"><path d="M6 46 C 160 4, 300 58, 460 24 S 640 14, 694 30" fill="none" stroke="' + color + '" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/></svg>';
  }

  function tint(hex, k) {   // mezcla con blanco (k = 0..1 de blanco); html2canvas no entiende color-mix
    var h = String(hex || '#5BC2E7').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16), r = n >> 16 & 255, gg = n >> 8 & 255, b = n & 255;
    var m = function (v) { return Math.round(v + (255 - v) * k); };
    return 'rgb(' + m(r) + ',' + m(gg) + ',' + m(b) + ')';
  }
  function barcode(seed) {
    var x = 0, out = '', h = 0; for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    while (x < 196) { h = (h * 1103515245 + 12345) >>> 0; var w = 1 + (h >> 8) % 4; out += '<rect x="' + x + '" y="0" width="' + w + '" height="46"/>'; x += w + 1 + (h >> 12) % 3; }
    return '<svg class="lj-cp__bar" viewBox="0 0 196 46" preserveAspectRatio="none" aria-hidden="true"><g fill="#001E62">' + out + '</g></svg>';
  }
  function stageCert(J, item, g, name) {
    var c = cfg(J), t = c.stages[item.key], s = item.stage.ref, n = s.number, total = J.idx.stages.length;
    var first = (String(name || '').trim().split(/\s+/)[0]) || '';
    var b = J.badge(s.badge), col = s.color || '#5BC2E7';
    var navy = (J.course.theme && J.course.theme.colors && J.course.theme.colors.primary) || '#001E62';
    var nar = (J.course.narrative && J.course.narrative.stages) || {};
    var nick = function (st) { return (nar[st.id] && nar[st.id].nick) || ('Destino ' + st.number); };
    var prev = n > 1 ? J.idx.stages[n - 2].ref : null;
    var acc = n === 4 ? '#FFD23F' : col;                       // color de acento legible sobre blanco y azul
    var dark = n === 4;                              // talón oscuro en los destinos de color intenso
    var stubBg = n === 4 ? '#12357F' : tint(col, n === 2 ? 0.35 : 0.72);
    var date = fmtDate(item.date);
    var h1 = pick(t.title, g).replace('{nombre}', first ? title(first) : '').replace(/^¡,\s*/, '¡');
    var code = function (k) { return k ? 'D0' + k : 'INI'; };
    return '<div class="lj-cert lj-cert--pass' + (dark ? ' is-dark' : '') + '" style="--c:' + col + ';--acc:' + acc + ';--navy:' + navy + ';--stub:' + stubBg + ';--soft:' + tint(col, 0.86) + '">' +
      '<svg class="lj-cp__bg" viewBox="0 0 1123 794" aria-hidden="true">' +
        '<circle cx="1030" cy="80" r="260" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="2"/><circle cx="1030" cy="80" r="190" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="2"/>' +
        '<circle cx="70" cy="760" r="230" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="2"/>' +
        '<path d="M-20 140 C 260 40, 520 60, 760 20" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2" stroke-dasharray="3 9"/></svg>' +
      '<div class="lj-cp__ticket">' +
        '<section class="lj-cp__main">' +
          '<header class="lj-cp__head">' + logo(J, true) + '<span class="lj-cp__prog"><b>' + esc(c.program) + '</b>' + esc(c.passport) + '</span><span class="lj-cp__chip">Certificado de destino</span></header>' +
          '<div class="lj-cp__route">' +
            '<div class="lj-cp__city"><small>Desde</small><b>' + code(prev ? prev.number : 0) + '</b><span>' + esc(prev ? nick(prev) : 'Inicio del viaje') + '</span></div>' +
            '<div class="lj-cp__fly"><i></i><span class="lj-cp__plane">' + plane(navy) + '</span><i></i><em>Sello ' + n + ' de ' + total + '</em></div>' +
            '<div class="lj-cp__city lj-cp__city--to"><small>Destino alcanzado</small><b>' + code(n) + '</b><span>' + esc(nick(s)) + '</span></div>' +
          '</div>' +
          '<div class="lj-cp__content"><h1 class="lj-cp__h1">' + esc(h1) + '</h1>' +
          '<p class="lj-cp__body">' + esc(pick(t.body, g)) + '</p>' +
          '<div class="lj-cp__cred"><span class="lj-cp__credico">' + plane(navy) + '</span><div><p class="lj-cp__lead">' + esc(pick(t.lead, g)) + '</p><p class="lj-cp__credname">' + esc(pick(t.credential, g)) + esc(t.tail || '') + '</p></div></div>' +
          (t.after ? '<p class="lj-cp__after">' + esc(pick(t.after, g)) + '</p>' : '') + '</div>' +
          '<footer class="lj-cp__foot"><div><small>' + (g === 'm' ? 'Pasajero' : g === 'f' ? 'Pasajera' : 'Pasajero(a)') + '</small><b>' + esc(title(name)) + '</b></div><div><small>Fecha</small><b>' + esc(date) + '</b></div><div><small>Etapa</small><b>' + esc(s.title) + '</b></div></footer>' +
        '</section>' +
        '<div class="lj-cp__perf" aria-hidden="true"></div>' +
        '<aside class="lj-cp__stub">' +
          '<p class="lj-cp__stubk">Sello del destino</p>' +
          '<div class="lj-cp__seal">' + medal(b, col, 'xl', g) + '</div>' +
          '<p class="lj-cp__stubcred">' + esc(pick(t.credential, g)) + '</p>' +
          '<div class="lj-cp__pm">' + postmark(item.key, '· ' + c.program + ' · ' + c.brand.toUpperCase() + ' ', ['DESTINO', String(n)], shortDate(item.date), dark ? '#FFFFFF' : navy) + '</div>' +
          '<div class="lj-cp__barw">' + barcode(item.key + name + date) + '<small>' + code(n) + ' · ' + esc(c.brand.toUpperCase()) + ' · SST 2026</small></div>' +
        '</aside>' +
      '</div></div>';
  }

  function finalCert(J, item, g, name) {
    var c = cfg(J), f = c.final;
    var navy = (J.course.theme && J.course.theme.colors && J.course.theme.colors.primary) || '#001E62';
    var stamps = J.idx.stages.map(function (s) {
      var b = J.badge(s.ref.badge);
      return '<li><span class="lj-cert__st">' + medal(b, s.ref.color, 'lg', g) + '</span><small>' + esc(pick((c.stages[s.ref.id] || {}).credential, g)) + '</small></li>';
    }).join('');
    return '<div class="lj-cert lj-cert--final" style="--navy:' + navy + '">' +
      '<div class="lj-cert__frame">' +
        '<header class="lj-cert__fhead">' + logo(J, false) + '<div><p class="lj-cert__pres">' + esc(c.presenter) + '</p><p class="lj-cert__prog2">' + esc(c.program) + ' · ' + esc(c.passport) + '</p></div>' +
          '<span class="lj-cert__fplane">' + plane('#00AAD5') + '</span></header>' +
        '<h1 class="lj-cert__big">' + esc(f.title) + '</h1>' +
        '<p class="lj-cert__cert">' + esc(f.certifies) + '</p>' +
        '<p class="lj-cert__name">' + esc(String(name || '').toUpperCase()) + '</p>' +
        '<p class="lj-cert__fbody">' + esc(f.body) + '</p>' +
        '<ul class="lj-cert__stamps">' + stamps + '</ul>' +
        '<p class="lj-cert__done">' + esc(f.complete) + '</p>' +
        '<p class="lj-cert__wish">“' + esc(f.wish) + '”</p>' +
        '<footer class="lj-cert__ffoot"><span>' + esc(fmtDate(item.date)) + '</span><span>' + esc(c.brand) + ' · Reinducción en Seguridad y Salud en el Trabajo 2026</span></footer>' +
      '</div></div>';
  }

  // las etiquetas de los sellos concuerdan con la credencial elegida
  function medal(b, color, size, g) {
    var h = LJ.Journeyart && b ? LJ.Journeyart.medal(b, color, true, size) : '';
    if (g !== 'f') return h;
    return h.replace('>EXPLORADOR<', '>EXPLORADORA<').replace('font-size="8.4" letter-spacing="1.2" fill="#FFD23F">GUARDIÁN<', 'font-size="7.4" letter-spacing=".9" fill="#FFD23F">GUARDIANA<')
      .replace(/font-size="8.4"([^>]*)>GUARDIÁN</, 'font-size="7.4"$1>GUARDIANA<')
      .replace(/font-size="7"([^>]*)>CONSTRUCTOR</, 'font-size="6.3"$1>CONSTRUCTORA<').replace('>EMBAJADOR<', '>EMBAJADORA<');
  }
  function build(J, item, g, name) { return item.kind === 'final' ? finalCert(J, item, g, name) : stageCert(J, item, g, name); }

  /* ---------- visor ---------- */
  var lastFocus = null;
  function close(ov) { ov.classList.remove('is-open'); setTimeout(function () { ov.remove(); }, 200); document.removeEventListener('keydown', ov._key); if (lastFocus) try { lastFocus.focus(); } catch (e) {} }
  function open(J, key, opts) {
    opts = opts || {};
    var c = cfg(J); if (!c) return;
    var item = list(J).filter(function (x) { return x.key === key; })[0];
    if (!item || !item.ready) return;
    var name = opts.name || '';
    var g = genderOf(name);
    lastFocus = document.activeElement;
    var label = item.kind === 'final' ? 'Certificado final · ' + c.final.title : 'Certificado · Destino ' + item.stage.ref.number;
    var ov = document.createElement('div');
    ov.className = 'lj-certv';
    ov.innerHTML = '<div class="lj-certv__box" role="dialog" aria-modal="true" aria-labelledby="ljCertT">' +
      '<header class="lj-certv__head"><div><p class="lj-eyebrow">Tu pasaporte de aprendizajes</p><h2 class="lj-h3" id="ljCertT">' + esc(label) + '</h2></div>' +
      '<button type="button" class="lj-certv__x" aria-label="Cerrar">' + I('x') + '</button></header>' +

      '<div class="lj-certv__stage"><div class="lj-certv__scale"></div></div>' +

      '<div class="lj-certv__actions"><button type="button" class="lj-btn lj-btn--primary" data-fmt="pdf">' + I('download') + '<span>Descargar PDF</span></button>' +
      '<button type="button" class="lj-btn lj-btn--ghost" data-fmt="png">' + I('save') + '<span>Descargar imagen</span></button></div></div>';
    function credOf(gg) {
      if (item.kind === 'final') return gg === 'f' ? 'Femenino' : 'Masculino';
      var t0 = pick(c.stages[item.key].credential, gg).toLowerCase(); return t0.charAt(0).toUpperCase() + t0.slice(1);
    }
    document.body.appendChild(ov);
    var scale = ov.querySelector('.lj-certv__scale'), stageEl = ov.querySelector('.lj-certv__stage');
    var btns = [].slice.call(ov.querySelectorAll('[data-fmt]'));
    function fit() {
      var avail = Math.max(220, window.innerHeight - 300);
      var full = stageEl.parentNode.clientWidth, k = Math.min(1, full / W, avail / H);
      stageEl.style.width = Math.floor(W * k) + 'px'; stageEl.style.height = Math.ceil(H * k) + 'px';
      scale.style.transform = 'scale(' + k + ')';
    }
    function paint() {
      scale.innerHTML = build(J, item, g, name);
      fit();
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var node = scale.querySelector('.lj-cert'); if (!node || !LJ.Export) return;
        var fname = (c.brand + ' ' + (item.kind === 'final' ? 'certificado travesia completada' : 'certificado destino ' + item.stage.ref.number) + ' ' + name).trim();
        LJ.Export.download(node, fname, b.getAttribute('data-fmt'), b, { width: W, exportClass: 'lj-cert--export', orient: 'landscape', margin: 0 });
      });
    });
    ov.querySelector('.lj-certv__x').addEventListener('click', function () { close(ov); });
    ov.addEventListener('click', function (e) { if (e.target === ov) close(ov); });
    ov._key = function (e) { if (e.key === 'Escape') close(ov); };
    document.addEventListener('keydown', ov._key);
    window.addEventListener('resize', fit);
    paint();
    requestAnimationFrame(function () { ov.classList.add('is-open'); fit(); ov.querySelector('.lj-certv__x').focus(); });
  }

  /* tarjeta compacta para listas (logros, final) */
  function card(J, item) {
    var c = cfg(J);
    var t = item.kind === 'final' ? c.final.title : 'Destino ' + item.stage.ref.number;
    var sub = item.kind === 'final' ? 'Certificado de la travesía' : item.stage.ref.title;
    var col = item.kind === 'final' ? '#001E62' : item.stage.ref.color;
    return '<li class="lj-certc' + (item.ready ? ' is-ready' : ' is-locked') + (item.kind === 'final' ? ' lj-certc--final' : '') + '" style="--c:' + col + '">' +
      '<span class="lj-certc__ico">' + I(item.ready ? 'award' : 'lock') + '</span>' +
      '<div class="lj-certc__txt"><b>' + esc(t) + '</b><span>' + esc(sub) + '</span>' + (item.ready ? '<small>Disponible desde el ' + esc(fmtDate(item.date)) + '</small>' : '<small>' + esc(item.reason || '') + '</small>') + '</div>' +
      (item.ready ? '<button type="button" class="lj-btn lj-btn--primary lj-btn--sm" data-cert="' + esc(item.key) + '">' + I('download') + '<span>Ver y descargar</span></button>' : '') + '</li>';
  }
  function bind(root, J, opts) {
    [].forEach.call((root || document).querySelectorAll('[data-cert]'), function (b) {
      if (b._ljc) return; b._ljc = true;
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open(J, b.getAttribute('data-cert'), opts); });
    });
  }

  LJ.Cert = { enabled: function (J) { return !!cfg(J); }, list: list, open: open, card: card, bind: bind, genderOf: genderOf };
})();
