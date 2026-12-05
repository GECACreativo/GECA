/* GECA Learning Journeys · Componentes narrativos reutilizables
 * - LJ.Journeyart.dest(n): ilustraciones isométricas de destinos (1..4)
 * - LJ.Journeyart.medal(badge, color, got, size): insignia con personalidad (sello del pasaporte)
 * - LJ.Copilot: copiloto flotante (ayuda contextual + reacciones a la retroalimentación)
 * Solo se usan cuando el curso declara un personaje guía (course.guide).
 */
(function () {
  'use strict';
  var LJ = window.LJ = window.LJ || {};
  var I = function (n, c) { return window.LJIcon ? window.LJIcon(n, c) : ''; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- isometría ---------- */
  var COS = Math.cos(Math.PI / 6), SIN = 0.5;
  function P(ox, oy, s) { return function (x, y, z) { return [ox + (x - y) * COS * s, oy + (x + y) * SIN * s - (z || 0) * s]; }; }
  function poly(pts, fill, extra) { return '<path d="M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + 'Z" fill="' + fill + '"' + (extra || '') + '/>'; }
  // caja isométrica: origen (x,y,z), tamaño (w,d,h), colores [arriba, izquierda, derecha]
  function box(p, x, y, z, w, d, h, c) {
    var top = [p(x, y, z + h), p(x + w, y, z + h), p(x + w, y + d, z + h), p(x, y + d, z + h)];
    var left = [p(x, y + d, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x, y + d, z + h)];
    var right = [p(x + w, y, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x + w, y, z + h)];
    return poly(left, c[1]) + poly(right, c[2]) + poly(top, c[0]);
  }
  var K = { navy: '#001E62', mid: '#1F5FA8', sky: '#5BC2E7', skyS: '#BFE6F6', ice: '#EEF8FD', white: '#FFFFFF', coral: '#FF888F', sun: '#FFE266', mint: '#8FD8C2', mintD: '#5DBFA3', paper: '#F7FBFE', line: '#D5E8F3' };
  function platform(p, color) {
    return box(p, 0, 0, -1.6, 12, 12, 1.6, [color[0], color[1], color[2]]) +
      box(p, 0.6, 0.6, 0, 10.8, 10.8, 0.25, [K.white, K.line, K.line]);
  }
  function scene(n) {
    var p = P(120, 62, 9.2);
    var bg = '<ellipse cx="120" cy="182" rx="104" ry="12" fill="' + K.navy + '" opacity=".08"/>';
    var s = '';
    if (n === 1) { // Primer destino: las reglas del juego (tablero de políticas y brújula)
      s += platform(p, [K.skyS, '#9FD3EC', '#86C6E3']);
      s += box(p, 2, 3, 0, 6, 0.8, 7, [K.white, '#D9ECF7', '#C3E2F3']);           // tablero
      for (var i = 0; i < 4; i++) s += poly([p(2.4 + 0, 3.8, 6 - i * 1.3), p(7.4, 3.8, 6 - i * 1.3), p(7.4, 3.8, 5.55 - i * 1.3), p(2.4, 3.8, 5.55 - i * 1.3)], i === 0 ? K.coral : (i === 3 ? K.mint : K.sky));
      s += box(p, 7.5, 7.5, 0, 2.6, 2.6, 0.6, [K.sun, '#E9C843', '#F2D54F']);   // brújula sobre base
      var c = p(8.8, 8.8, 0.62); s += '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="12" ry="7" fill="' + K.white + '" stroke="' + K.navy + '" stroke-width="2"/><path d="M' + c[0] + ' ' + (c[1] - 5) + ' l3 5 -3 5 -3 -5z" fill="' + K.coral + '"/>';
      s += box(p, 1.5, 8.5, 0, 2, 2, 2.4, [K.mint, K.mintD, '#73CDB3']);         // planta
    } else if (n === 2) { // Radares: escritorio, pantalla y lupa
      s += platform(p, ['#FFF4B8', '#F2DD7A', '#EAD064']);
      s += box(p, 2, 2.5, 0, 7.5, 4.2, 3, ['#FFFFFF', '#D9ECF7', '#C6E2F2']);   // escritorio
      s += box(p, 4, 3, 3, 3.6, 0.5, 3.4, [K.navy, '#00144A', '#0B2A78']);       // monitor
      var m = p(5.8, 3, 4.8); s += '<circle cx="' + (m[0] + 2) + '" cy="' + (m[1] - 2) + '" r="9" fill="none" stroke="' + K.mint + '" stroke-width="2" class="lj-radar"/><circle cx="' + (m[0] + 2) + '" cy="' + (m[1] - 2) + '" r="3" fill="' + K.mint + '"/>';
      s += box(p, 7.6, 8, 0, 2.2, 2.2, 3.2, [K.coral, '#E26C74', '#F07A82']);   // archivador
      var g = p(3, 9, 2.5); s += '<g class="lj-float"><circle cx="' + g[0] + '" cy="' + g[1] + '" r="10" fill="' + K.ice + '" stroke="' + K.navy + '" stroke-width="3"/><path d="M' + (g[0] + 7) + ' ' + (g[1] + 7) + ' l9 9" stroke="' + K.navy + '" stroke-width="4" stroke-linecap="round"/></g>';
    } else if (n === 3) { // Volamos en equipo: dos personas y una conversación
      s += platform(p, [K.mint, K.mintD, '#79CDB5']);
      var person = function (x, y, col) {
        var b = box(p, x, y, 0, 1.8, 1.8, 3.2, [col, col, col]);
        var h = p(x + 0.9, y + 0.9, 4.6);
        return b + '<circle cx="' + h[0] + '" cy="' + h[1] + '" r="7.5" fill="#F3C8A8" stroke="' + K.navy + '" stroke-width="1.5"/>';
      };
      s += box(p, 3.5, 4, 0, 4.8, 3, 2, [K.white, '#D9ECF7', '#C6E2F2']);       // mesa
      s += person(1.5, 5, K.sky) + person(8.6, 4, K.coral);
      var b1 = p(2.4, 5.9, 7.6); b1 = [b1[0] + 30, b1[1] + 14]; s += '<g class="lj-float"><rect x="' + (b1[0] - 16) + '" y="' + (b1[1] - 22) + '" width="30" height="18" rx="9" fill="' + K.white + '" stroke="' + K.navy + '" stroke-width="2"/><path d="M' + (b1[0] - 8) + ' ' + (b1[1] - 13) + ' h14" stroke="' + K.sky + '" stroke-width="3" stroke-linecap="round"/></g>';
      var b2 = p(9.5, 4.9, 7.6); s += '<g class="lj-float lj-float--b"><path d="M' + b2[0] + ' ' + (b2[1] - 10) + ' c -9 -6 -6 -14 0 -9 c 6 -5 9 3 0 9z" fill="' + K.coral + '"/></g>';
    } else { // Meta: bandera y podio
      s += platform(p, ['#C9D7F2', '#9EB5E2', '#8AA6DC']);
      s += box(p, 3.5, 4, 0, 3.2, 3.2, 1.4, [K.sun, '#E9C843', '#F2D54F']);
      s += box(p, 6.7, 4, 0, 3.2, 3.2, 2.6, [K.white, '#D9ECF7', '#C6E2F2']);
      s += box(p, 0.3, 4, 0, 3.2, 3.2, 0.8, [K.skyS, '#9FD3EC', '#86C6E3']);
      var f = p(8.3, 5.6, 2.6), t = p(8.3, 5.6, 9);
      s += '<path d="M' + f[0] + ' ' + f[1] + ' L' + t[0] + ' ' + t[1] + '" stroke="' + K.navy + '" stroke-width="3" stroke-linecap="round"/>';
      s += '<path class="lj-flag" d="M' + t[0] + ' ' + t[1] + ' l22 6 -22 8z" fill="' + K.coral + '"/>';
      var st = p(2, 9.5, 4); s += '<path class="lj-twinkle" d="M' + st[0] + ' ' + (st[1] - 8) + ' l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z" fill="' + K.sun + '" stroke="' + K.navy + '" stroke-width="1.5"/>';
    }
    return '<svg class="lj-dest" viewBox="0 0 240 196" aria-hidden="true">' + bg + s + '</svg>';
  }

  /* ---------- insignias con personalidad (sellos del pasaporte del viajero) ---------- */
  var embUid = 0;
  var E = { navy: '#001E62', mid: '#1F5FA8', sky: '#5BC2E7', ice: '#EAF6FD', coral: '#FF6F73', sun: '#FFD23F', mint: '#8FD8C2', teal: '#22B8D8', white: '#FFFFFF' };
  function arcText(id, text, r, top, size, color) {
    // texto curvo alrededor del sello
    var d = top ? 'M' + (60 - r) + ' 60 A' + r + ' ' + r + ' 0 0 1 ' + (60 + r) + ' 60' : 'M' + (60 - r) + ' 60 A' + r + ' ' + r + ' 0 0 0 ' + (60 + r) + ' 60';
    return '<path id="' + id + '" d="' + d + '" fill="none"/><text font-family="Montserrat,Arial,sans-serif" font-weight="800" font-size="' + size + '" letter-spacing="1.6" fill="' + color + '"><textPath href="#' + id + '" startOffset="50%" text-anchor="middle">' + text + '</textPath></text>';
  }
  var EMB = {
    // Explorador: sello redondo con rosa de los vientos y ruta punteada
    explorador: function (u) {
      return '<circle cx="60" cy="60" r="54" fill="' + E.sky + '"/><circle cx="60" cy="60" r="54" fill="none" stroke="' + E.navy + '" stroke-width="3"/>' +
        '<circle cx="60" cy="60" r="46" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="3 3"/>' +
        arcText('ea' + u, 'EXPLORADOR', 40, true, 9, E.navy) + arcText('eb' + u, '· BIENESTAR ·', 40, false, 7.4, '#fff') +
        '<circle cx="60" cy="60" r="26" fill="#fff" stroke="' + E.navy + '" stroke-width="2.4"/>' +
        '<g class="lj-emb__spin" style="transform-origin:60px 60px"><path d="M60 36 L65 55 L84 60 L65 65 L60 84 L55 65 L36 60 L55 55Z" fill="' + E.navy + '"/><path d="M60 36 L65 55 L60 60 L55 55Z" fill="' + E.coral + '"/>' +
        '</g>' +
        '<circle cx="60" cy="60" r="3.2" fill="' + E.sun + '" stroke="' + E.navy + '" stroke-width="1.4"/>';
    },
    // Guardián: escudo amarillo con radar encendido
    guardian: function (u) {
      return '<path d="M60 6 L104 20 C 104 62, 88 92, 60 112 C 32 92, 16 62, 16 20 Z" fill="' + E.sun + '" stroke="' + E.navy + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M60 15 L95 26 C 95 60, 82 85, 60 101 C 38 85, 25 60, 25 26 Z" fill="none" stroke="#fff" stroke-width="1.8" stroke-dasharray="3 3"/>' +
        '<circle cx="60" cy="56" r="26" fill="' + E.navy + '"/><circle cx="60" cy="56" r="18" fill="none" stroke="' + E.sky + '" stroke-width="1.4" opacity=".7"/><circle cx="60" cy="56" r="9" fill="none" stroke="' + E.sky + '" stroke-width="1.4" opacity=".7"/>' +
        '<g class="lj-emb__spin" style="transform-origin:60px 56px"><path d="M60 56 L60 30 A26 26 0 0 1 82 43 Z" fill="' + E.sky + '" opacity=".55"/></g>' +
        '<circle cx="71" cy="45" r="3" fill="' + E.coral + '"/><circle cx="60" cy="56" r="2.6" fill="#fff"/>' +
        '<rect x="30" y="86" width="60" height="15" rx="7.5" fill="' + E.navy + '"/><text x="60" y="97" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="800" font-size="8.4" letter-spacing="1.2" fill="' + E.sun + '">GUARDIÁN</text>';
    },
    // Constructor: hexágono menta con bloques que forman un hogar seguro y un corazón
    constructor: function (u) {
      return '<path d="M60 4 L108 32 L108 88 L60 116 L12 88 L12 32 Z" fill="' + E.mint + '" stroke="' + E.navy + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M60 13 L100 36 L100 84 L60 107 L20 84 L20 36 Z" fill="none" stroke="#fff" stroke-width="1.8" stroke-dasharray="3 3"/>' +
        // bloques isométricos
        '<path d="M60 44 L80 55 L60 66 L40 55Z" fill="#fff"/><path d="M40 55 L60 66 L60 88 L40 77Z" fill="#CFEDE3"/><path d="M80 55 L60 66 L60 88 L80 77Z" fill="#A8DCCB"/>' +
        '<path d="M40 55 L60 44 L80 55" fill="none" stroke="' + E.navy + '" stroke-width="2" stroke-linejoin="round"/><path d="M36 57 L60 40 L84 57" fill="none" stroke="' + E.coral + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M46 80.3 L53 84.2 L53 72.2 L46 68.3Z" fill="' + E.navy + '"/><path d="M66 72 L74 67.6 L74 61 L66 65.4Z" fill="' + E.sky + '" stroke="' + E.navy + '" stroke-width="1.2"/>' +
        '<g class="lj-emb__beat" style="transform-origin:60px 30px"><path d="M60 37 C 50 30 52 21 60 26 C 68 21 70 30 60 37Z" fill="' + E.coral + '" stroke="' + E.navy + '" stroke-width="1.6"/></g>' +
        '<rect x="22" y="92" width="76" height="14" rx="7" fill="' + E.navy + '"/><text x="60" y="102" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="800" font-size="7" letter-spacing=".8" fill="' + E.mint + '">CONSTRUCTOR</text>';
    },
    // Embajador: roseta azul oscuro con anillo dorado, estrella y avión que orbita
    embajador: function (u) {
      var sc = ''; for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8; sc += '<circle cx="' + (60 + 48 * Math.cos(a)).toFixed(1) + '" cy="' + (56 + 48 * Math.sin(a)).toFixed(1) + '" r="9" fill="' + E.navy + '"/>'; }
      return '<path d="M38 92 L28 118 L40 112 L46 122 L54 98Z" fill="' + E.coral + '"/><path d="M82 92 L92 118 L80 112 L74 122 L66 98Z" fill="' + E.coral + '"/>' +
        sc + '<circle cx="60" cy="56" r="48" fill="' + E.navy + '"/><circle cx="60" cy="56" r="40" fill="none" stroke="' + E.sun + '" stroke-width="3"/>' +
        arcText('ec' + u, 'EMBAJADOR', 31, true, 8, E.sun) +
        '<path d="M60 40 l5.2 10.6 11.7 1.7 -8.5 8.2 2 11.6 -10.4 -5.5 -10.4 5.5 2 -11.6 -8.5 -8.2 11.7 -1.7z" fill="' + E.sun + '" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<g class="lj-emb__orbit" style="transform-origin:60px 56px"><path d="M60 7 l8 3.5 -8 3.5 1.8 -3.5z" fill="' + E.sun + '"/><path d="M45 9.6 A46 46 0 0 1 58 10.4" stroke="#fff" stroke-width="1.4" stroke-dasharray="2 2.4" fill="none"/></g>';
    }
  };
  var EMB_ORDER = ['explorador', 'guardian', 'constructor', 'embajador'];
  function medal(b, color, got, size) {
    var key = b && EMB[b.id] ? b.id : null, u = ++embUid;
    var art = key ? EMB[key](u) : '<circle cx="60" cy="60" r="52" fill="' + (color || E.sky) + '" stroke="' + E.navy + '" stroke-width="3"/>';
    return '<span class="lj-emb lj-emb--' + (key || 'x') + (got ? ' is-got' : ' is-locked') + (size ? ' lj-emb--' + size : '') + '" title="' + (b ? (b.name || '') : '') + (got ? '' : ' · por sellar') + '">' +
      '<svg viewBox="0 0 120 124" aria-hidden="true">' + art + '</svg>' +
      (got ? '' : '<span class="lj-emb__lock">' + I('lock') + '</span>') + '</span>';
  }

  /* ---------- copiloto flotante ---------- */
  var Copilot = {
    node: null, timer: null, base: 'anima', course: null,
    mount: function (host, o) {
      // o: { pose, help, where, title }
      this.base = o.pose || 'anima';
      var n = document.createElement('div');
      n.className = 'lj-copilot'; n.id = 'ljCopilot';
      n.innerHTML = '<div class="lj-copilot__pop" id="ljCopPop" role="status" aria-live="polite" hidden></div>' +
        '<div class="lj-copilot__panel" id="ljCopPanel" role="dialog" aria-label="Ayuda de RUMBO" hidden>' +
          '<div class="lj-copilot__head"><b>¿Necesitas una pista?</b><button type="button" class="lj-copilot__x" aria-label="Cerrar ayuda">' + I('x') + '</button></div>' +
          (o.where ? '<p class="lj-copilot__where">' + I('map') + '<span>' + o.where + '</span></p>' : '') +
          '<p class="lj-copilot__help">' + esc(o.help || 'Avanza a tu ritmo. Si una actividad tiene candado, completa primero la anterior.') + '</p></div>' +
        '<button type="button" class="lj-copilot__btn" id="ljCopBtn" aria-expanded="false" aria-controls="ljCopPanel" title="RUMBO, tu copiloto: toca para pedir una pista">' +
          '<span class="lj-copilot__pilot" id="ljCopPilot">' + LJ.Rumbo.svg(this.base) + '</span><span class="lj-copilot__tag">Pista</span></button>';
      host.appendChild(n);
      this.node = n;
      var self = this, btn = n.querySelector('#ljCopBtn'), panel = n.querySelector('#ljCopPanel');
      var toggle = function (open) {
        panel.hidden = !open; btn.setAttribute('aria-expanded', String(open));
        self.pose(open ? 'explica' : self.base);
        if (open) n.querySelector('#ljCopPop').hidden = true;
      };
      btn.onclick = function () { toggle(panel.hidden); };
      n.querySelector('.lj-copilot__x').onclick = function () { toggle(false); btn.focus(); };
      document.addEventListener('keydown', function esc(e) { if (!document.body.contains(n)) { document.removeEventListener('keydown', esc); return; } if (e.key === 'Escape' && !panel.hidden) toggle(false); });
    },
    pose: function (p) { var host = this.node && this.node.querySelector('#ljCopPilot'); if (host) host.innerHTML = LJ.Rumbo.svg(p); },
    react: function (ok, text) {
      if (!this.node || !document.body.contains(this.node)) return;
      var self = this, pop = this.node.querySelector('#ljCopPop');
      clearTimeout(this.timer);
      this.pose(ok ? 'celebra' : 'piensa');
      if (text) { pop.textContent = text; pop.hidden = false; pop.className = 'lj-copilot__pop is-' + (ok ? 'ok' : 'ko'); }
      this.timer = setTimeout(function () { self.pose(self.base); pop.hidden = true; }, 2600);
    }
  };
  document.addEventListener('lj:react', function (e) { Copilot.react(e.detail && e.detail.ok, e.detail && e.detail.text); });

  LJ.Journeyart = { dest: scene, medal: medal };
  LJ.Copilot = Copilot;
})();
