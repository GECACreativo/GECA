/* GECA Learning Journeys — ilustraciones de escenarios (reutilizables en cualquier curso de SST).
 * Ilustraciones planas en trazo, con los colores del tema del curso (variables --t-*).
 * viewBox 400x250. Los puntos de hallazgo se ubican en % desde el JSON del curso.
 */
(function () {
  'use strict';
  var S = 'stroke="var(--t-primary)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
  var F = function (c) { return 'fill="' + c + '"'; };
  var soft = 'var(--t-accent-soft)', acc = 'var(--t-accent)', acc2 = 'var(--t-accent-strong, var(--t-accent))', hi = 'var(--t-highlight)', pri = 'var(--t-primary)', w = '#fff', grey = '#E3E6EA';
  function person(x, y, opts) {
    opts = opts || {};
    var hunch = opts.hunch ? 'M' + x + ' ' + (y + 12) + ' Q ' + (x + 16) + ' ' + (y + 30) + ' ' + (x + 6) + ' ' + (y + 56) : 'M' + x + ' ' + (y + 12) + ' L ' + x + ' ' + (y + 56);
    return '<circle cx="' + x + '" cy="' + y + '" r="10" ' + F(w) + ' ' + S + '/>' +
      '<path d="' + hunch + '" fill="none" ' + S + ' stroke-width="9" stroke="' + (opts.shirt || acc) + '"/>' +
      '<path d="' + hunch + '" fill="none" ' + S + ' stroke-width="1.2" opacity=".35"/>';
  }
  var SCENES = {
    desk: function () {
      return '<rect x="0" y="0" width="400" height="250" ' + F('#F5F8FA') + '/>' +
        '<rect x="0" y="208" width="400" height="42" ' + F(grey) + '/>' +
        // ventana con sol
        '<rect x="22" y="26" width="92" height="104" rx="6" ' + F(soft) + ' ' + S + '/><line x1="68" y1="26" x2="68" y2="130" ' + S + '/>' +
        '<circle cx="45" cy="52" r="11" ' + F(hi) + ' ' + S + '/><path d="M110 70 L190 108 M110 86 L188 120" stroke="' + hi + '" stroke-width="5" opacity=".8"/>' +
        // escritorio
        '<rect x="128" y="150" width="236" height="11" rx="3" ' + F(w) + ' ' + S + '/><line x1="144" y1="161" x2="144" y2="210" ' + S + '/><line x1="348" y1="161" x2="348" y2="210" ' + S + '/>' +
        // portátil bajo y persona encorvada
        '<path d="M196 150 L206 122 L246 122 L238 150 Z" ' + F(w) + ' ' + S + '/><rect x="186" y="147" width="62" height="4" ' + F(pri) + '/>' +
        person(170, 104, { hunch: true }) + '<path d="M176 132 L198 146" ' + S + ' stroke-width="4"/>' +
        '<rect x="152" y="160" width="34" height="8" rx="3" ' + F(acc2) + ' ' + S + '/><line x1="160" y1="168" x2="156" y2="208" ' + S + '/>' +
        // celular con mensaje nocturno
        '<rect x="296" y="128" width="16" height="22" rx="3" ' + F(pri) + '/><rect x="270" y="98" width="76" height="22" rx="8" ' + F(w) + ' ' + S + '/>' +
        '<text x="308" y="113" text-anchor="middle" font-size="10" font-family="sans-serif" font-weight="700" fill="' + pri + '">9:00 p. m.</text>' +
        // multitomas en serie y café
        '<rect x="248" y="214" width="34" height="9" rx="3" ' + F(w) + ' ' + S + '/><rect x="284" y="214" width="34" height="9" rx="3" ' + F(w) + ' ' + S + '/><rect x="232" y="206" width="16" height="7" rx="2" ' + F(hi) + ' ' + S + '/>' +
        '<path d="M248 218 C 220 218 214 190 230 176 M318 218 C 340 218 346 180 330 166 M300 214 C 300 196 290 186 280 178" fill="none" ' + S + '/>' +
        '<path d="M334 196 L338 216 L356 216 L360 196 Z" ' + F(w) + ' ' + S + '/><path d="M342 190 q4 -6 0 -12 M352 190 q4 -6 0 -12" fill="none" ' + S + ' stroke-width="1.6"/>';
    },
    meeting: function () {
      return '<rect x="0" y="0" width="400" height="250" ' + F('#F5F8FA') + '/><rect x="0" y="200" width="400" height="50" ' + F(grey) + '/>' +
        '<rect x="140" y="18" width="120" height="26" rx="6" ' + F(w) + ' ' + S + '/><line x1="152" y1="36" x2="248" y2="36" ' + S + '/>' +
        '<path d="M160 52 l0 20 M180 52 l0 26 M200 52 l0 30 M220 52 l0 26 M240 52 l0 20" stroke="' + acc + '" stroke-width="3" stroke-dasharray="4 5"/>' +
        '<path d="M300 66 l6 6 m0 -6 l-6 6 M318 58 l6 6 m0 -6 l-6 6" ' + S + ' stroke-width="1.8"/>' +
        '<ellipse cx="200" cy="168" rx="150" ry="26" ' + F(w) + ' ' + S + '/><line x1="120" y1="190" x2="120" y2="222" ' + S + '/><line x1="280" y1="190" x2="280" y2="222" ' + S + '/>' +
        '<path d="M186 160 L214 160 L208 150 L192 150 Z" ' + F(pri) + '/><path d="M222 144 q10 6 0 14 M230 138 q16 12 0 26 M178 144 q-10 6 0 14 M170 138 q-16 12 0 26" fill="none" stroke="' + acc2 + '" stroke-width="2.4"/>' +
        person(78, 110) + person(120, 104, { shirt: hi }) + person(282, 104, { shirt: acc2 }) + person(326, 110) +
        '<path d="M300 86 l8 -10 l4 8 l8 -12" fill="none" stroke="#B93A44" stroke-width="2.6" stroke-linecap="round"/><path d="M342 86 l-8 -10 l-4 8 l-8 -12" fill="none" stroke="#B93A44" stroke-width="2.6" stroke-linecap="round"/>';
    },
    hallway: function () {
      return '<rect x="0" y="0" width="400" height="250" ' + F('#F5F8FA') + '/>' +
        '<path d="M0 250 L140 120 L260 120 L400 250 Z" ' + F(grey) + '/><path d="M0 0 L140 120 M400 0 L260 120 M140 0 L140 120 M260 0 L260 120" ' + S + ' stroke-width="1.4" opacity=".4"/>' +
        '<rect x="150" y="56" width="40" height="64" ' + F(w) + ' ' + S + ' stroke-width="1.6"/>' +
        // cables cruzando
        '<path d="M110 236 C 150 200 180 240 210 214 S 270 230 296 206" fill="none" ' + S + ' stroke-width="3"/><rect x="292" y="198" width="14" height="10" rx="2" ' + F(hi) + ' ' + S + '/>' +
        // charco sin señal
        '<ellipse cx="80" cy="226" rx="44" ry="10" ' + F(acc) + ' opacity=".55"/><path d="M64 222 q8 -4 16 0 M88 228 q8 -4 16 0" fill="none" stroke="#fff" stroke-width="2"/>' +
        // escaleras con pasamanos y persona mirando celular
        '<path d="M262 160 h30 v-16 h30 v-16 h30 v-16 h30 v-16 h18" fill="none" ' + S + '/><path d="M262 150 L388 74" ' + S + ' stroke-width="3.2" stroke="' + acc2 + '"/>' +
        person(318, 88) + '<rect x="328" y="96" width="8" height="12" rx="2" ' + F(pri) + '/>';
    },
    archive: function () {
      return '<rect x="0" y="0" width="400" height="250" ' + F('#F5F8FA') + '/><rect x="0" y="212" width="400" height="38" ' + F(grey) + '/>' +
        '<rect x="34" y="70" width="92" height="142" rx="4" ' + F(w) + ' ' + S + '/><line x1="34" y1="117" x2="126" y2="117" ' + S + '/><line x1="34" y1="164" x2="126" y2="164" ' + S + '/>' +
        '<rect x="66" y="88" width="28" height="6" rx="3" ' + F(pri) + '/><rect x="66" y="135" width="28" height="6" rx="3" ' + F(pri) + '/>' +
        '<path d="M34 170 L60 194 L152 194 L126 170 Z" ' + F(acc) + ' ' + S + '/><rect x="60" y="194" width="92" height="16" ' + F(w) + ' ' + S + '/>' +
        // cajas hasta el techo
        [[176, 168], [226, 168], [192, 126], [242, 126], [182, 84], [232, 84], [196, 42], [246, 42], [210, 2]].map(function (b, i) {
          return '<rect x="' + b[0] + '" y="' + b[1] + '" width="48" height="42" rx="3" ' + F(i % 2 ? soft : w) + ' ' + S + ' transform="rotate(' + (i % 3 - 1) * 2 + ' ' + (b[0] + 24) + ' ' + (b[1] + 21) + ')"/>';
        }).join('') +
        // persona levantando caja doblando la cintura
        '<circle cx="306" cy="120" r="10" ' + F(w) + ' ' + S + '/><path d="M314 126 Q 340 120 352 150 L352 206" fill="none" stroke="' + acc + '" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M318 130 L322 166" ' + S + ' stroke-width="4"/><rect x="300" y="166" width="40" height="30" rx="3" ' + F(hi) + ' ' + S + '/>';
    },
    kitchen: function () {
      return '<rect x="0" y="0" width="400" height="250" ' + F('#F5F8FA') + '/><rect x="0" y="140" width="400" height="16" ' + F(w) + ' ' + S + '/>' +
        '<rect x="0" y="156" width="400" height="94" ' + F(soft) + '/><line x1="133" y1="156" x2="133" y2="250" ' + S + ' stroke-width="1.6"/><line x1="266" y1="156" x2="266" y2="250" ' + S + ' stroke-width="1.6"/>' +
        '<rect x="20" y="20" width="160" height="70" rx="6" ' + F(w) + ' ' + S + '/><line x1="100" y1="20" x2="100" y2="90" ' + S + '/>' +
        // botella sin etiqueta con líquido azul
        '<path d="M108 140 L108 100 Q108 92 114 88 L114 76 L126 76 L126 88 Q132 92 132 100 L132 140 Z" ' + F('#fff') + ' ' + S + '/><path d="M110 140 L110 108 L130 108 L130 140 Z" ' + F(acc2) + ' opacity=".85"/>' +
        // mezcla de productos con vapores
        '<rect x="200" y="100" width="22" height="40" rx="4" ' + F(hi) + ' ' + S + '/><rect x="228" y="92" width="22" height="48" rx="4" ' + F(w) + ' ' + S + '/><path d="M206 100 l0 -8 M234 92 l0 -8" ' + S + '/>' +
        '<path d="M212 80 q-6 -10 2 -18 q8 -8 0 -18 M232 74 q6 -10 -2 -18 q-8 -8 0 -18" fill="none" stroke="#8B9198" stroke-width="2.4" stroke-dasharray="3 4"/>' +
        // toma de pared y mano halando el cordón
        '<rect x="318" y="62" width="30" height="40" rx="4" ' + F(w) + ' ' + S + '/><circle cx="327" cy="78" r="2.4" ' + F(pri) + '/><circle cx="339" cy="78" r="2.4" ' + F(pri) + '/>' +
        '<path d="M333 94 C 330 120 360 120 368 132 L 372 140" fill="none" ' + S + '/><path d="M356 116 L384 104" stroke="' + acc + '" stroke-width="9" stroke-linecap="round"/><circle cx="354" cy="118" r="7" ' + F(w) + ' ' + S + '/>';
    },
    street: function () {
      var zebra = ''; for (var i = 0; i < 7; i++) zebra += '<rect x="' + (70 + i * 30) + '" y="168" width="18" height="40" ' + F('#fff') + '/>';
      return '<rect x="0" y="0" width="400" height="250" ' + F('#EAF6FB') + '/><rect x="0" y="150" width="400" height="74" ' + F('#9AA3AD') + '/>' + zebra +
        '<rect x="0" y="140" width="400" height="10" ' + F(grey) + '/><rect x="0" y="224" width="400" height="26" ' + F(grey) + '/>' +
        '<rect x="20" y="40" width="80" height="100" ' + F(w) + ' ' + S + ' stroke-width="1.6"/><rect x="250" y="30" width="110" height="110" ' + F(w) + ' ' + S + ' stroke-width="1.6"/>' +
        // cajero solitario
        '<rect x="352" y="80" width="36" height="60" rx="4" ' + F(acc2) + ' ' + S + '/><rect x="358" y="88" width="24" height="14" ' + F('#fff') + '/>' +
        // persona cruzando con celular
        person(112, 104, { shirt: hi }) + '<rect x="120" y="116" width="8" height="12" rx="2" ' + F(pri) + '/><path d="M106 160 L98 186 M118 160 L128 186" ' + S + ' stroke-width="4"/>' +
        // persona con carné, portátil y audífonos
        person(258, 96, { shirt: acc }) + '<path d="M248 92 q10 -20 20 0" fill="none" ' + S + ' stroke-width="4"/><rect x="245" y="90" width="5" height="10" rx="2" ' + F(pri) + '/><rect x="266" y="90" width="5" height="10" rx="2" ' + F(pri) + '/>' +
        '<path d="M252 108 L258 126 L264 108" fill="none" ' + S + ' stroke-width="1.6"/><rect x="253" y="124" width="10" height="13" rx="2" ' + F(hi) + ' ' + S + ' stroke-width="1.4"/><rect x="266" y="128" width="26" height="18" rx="2" ' + F(w) + ' ' + S + '/>' +
        // taxi con pasajero sin cinturón
        '<path d="M14 214 L22 190 Q26 182 36 182 L84 182 Q94 182 98 190 L106 214 Z" ' + F(hi) + ' ' + S + '/><circle cx="34" cy="216" r="9" ' + F(pri) + '/><circle cx="88" cy="216" r="9" ' + F(pri) + '/>' +
        '<rect x="40" y="188" width="44" height="14" rx="3" ' + F(soft) + '/><circle cx="62" cy="194" r="5" ' + F(w) + ' ' + S + ' stroke-width="1.6"/>';
    },
    // Oficina donde se incumplen todas las políticas (actividad "encuentra los errores")
    politicas: function () {
      var zebra = ''; for (var i = 0; i < 5; i++) zebra += '<rect x="' + (300 + i * 16) + '" y="94" width="9" height="16" ' + F('#fff') + '/>';
      return '<rect x="0" y="0" width="400" height="250" ' + F('#F5F8FA') + '/><rect x="0" y="204" width="400" height="46" ' + F(grey) + '/>' +
        // ventana a la calle: persona cruzando mientras mira el celular
        '<rect x="282" y="16" width="106" height="104" rx="6" ' + F('#DDF1FA') + ' ' + S + '/><rect x="284" y="84" width="102" height="34" ' + F('#9AA3AD') + '/>' + zebra +
        '<rect x="300" y="30" width="22" height="54" ' + F(w) + ' stroke="var(--t-primary)" stroke-width="1.4"/><rect x="350" y="40" width="28" height="44" ' + F(w) + ' stroke="var(--t-primary)" stroke-width="1.4"/>' +
        '<circle cx="334" cy="72" r="6" ' + F(w) + ' ' + S + ' stroke-width="1.8"/><path d="M334 78 L334 96 M334 96 L328 108 M334 96 L341 108 M334 84 L344 80" fill="none" stroke="' + hi + '" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="343" y="74" width="6" height="9" rx="1.5" ' + F(pri) + '/><path d="M354 92 h22 l-5 -5 M376 92 l-5 5" fill="none" stroke="#D93A43" stroke-width="2.4" stroke-linecap="round"/>' +
        '<line x1="335" y1="16" x2="335" y2="120" ' + S + ' stroke-width="1.6"/>' +
        // reloj de pared a las 9:00 p. m. con luna
        '<circle cx="232" cy="40" r="20" ' + F(w) + ' ' + S + '/><path d="M232 40 L232 26 M232 40 L222 40" ' + S + ' stroke-width="3"/><circle cx="232" cy="40" r="2.5" ' + F(pri) + '/>' +
        '<path d="M262 22 a10 10 0 1 0 10 14 a8 8 0 1 1 -10 -14z" ' + F(hi) + ' ' + S + ' stroke-width="1.8"/>' +
        // escritorio derecho: portátil lleno de mensajes laborales a deshora
        '<rect x="176" y="150" width="140" height="10" rx="3" ' + F(w) + ' ' + S + '/><line x1="188" y1="160" x2="188" y2="206" ' + S + '/><line x1="304" y1="160" x2="304" y2="206" ' + S + '/>' +
        '<path d="M218 150 L226 112 L282 112 L276 150 Z" ' + F(w) + ' ' + S + '/><rect x="210" y="148" width="76" height="4" ' + F(pri) + '/>' +
        '<rect x="232" y="118" width="34" height="9" rx="4" ' + F(acc) + '/><rect x="238" y="131" width="30" height="9" rx="4" ' + F(acc) + '/>' +
        '<circle cx="280" cy="112" r="9" ' + F('#D93A43') + '/><text x="280" y="116" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="11" fill="#fff">9</text>' +
        '<path d="M232 84 q-2 -14 16 -15 q18 -1 18 11 q0 11 -16 11 l-8 7 l1 -8 q-10 -1 -11 -6z" ' + F(w) + ' ' + S + ' stroke-width="1.8"/><text x="249" y="86" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="10" fill="var(--t-primary)">¡Ya!</text>' +
        // escritorio izquierdo: persona con cerveza y cigarrillo
        '<rect x="14" y="146" width="108" height="10" rx="3" ' + F(w) + ' ' + S + '/><line x1="24" y1="156" x2="24" y2="206" ' + S + '/><line x1="112" y1="156" x2="112" y2="206" ' + S + '/>' +
        person(52, 104, { shirt: acc2 }) + '<path d="M58 132 L84 140" ' + S + ' stroke-width="4"/>' +
        '<path d="M86 116 h10 v6 q4 2 4 8 v14 h-18 v-14 q0 -6 4 -8z" ' + F('#C98A2B') + ' ' + S + ' stroke-width="1.8"/><rect x="83" y="128" width="16" height="7" ' + F('#F5E2B8') + '/>' +
        '<path d="M40 112 l14 -3" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M40 112 l14 -3" ' + S + ' stroke-width="1.2"/><circle cx="39" cy="112" r="2" ' + F('#FF6F73') + '/>' +
        '<path d="M37 106 q-6 -8 0 -14 q6 -6 0 -14" fill="none" stroke="#9AA3AD" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>' +
        // al centro: alguien grita y se burla de un compañero
        person(150, 96, { shirt: hi }) + '<path d="M156 118 L176 104" ' + S + ' stroke-width="4"/>' +
        person(194, 106, { shirt: soft, hunch: true }) +
        '<path d="M132 60 q-4 -16 14 -18 q20 -2 22 12 q2 12 -14 12 l-10 8 l2 -8 q-12 -2 -14 -6z" ' + F(w) + ' stroke="#D93A43" stroke-width="2.2"/>' +
        '<text x="150" y="60" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="12" fill="#D93A43">#@!</text>' +
        '<path d="M206 84 l6 -6 M212 90 l8 -3" stroke="#5BC2E7" stroke-width="2.2" stroke-linecap="round"/>' +
        // piso: cable suelto en el paso, sin reportar
        '<rect x="372" y="176" width="14" height="20" rx="3" ' + F(w) + ' ' + S + ' stroke-width="1.6"/>' +
        '<path d="M372 188 C 330 196 320 226 270 222 S 190 236 150 222 S 110 230 96 238" fill="none" stroke="var(--t-primary)" stroke-width="3.2" stroke-linecap="round"/>' +
        '<path d="M92 232 l-6 -4 M92 238 l-8 2 M96 243 l-4 6" stroke="' + hi + '" stroke-width="2.6" stroke-linecap="round"/>' +
        '';
    }
  };
  window.LJ = window.LJ || {};
  window.LJ.scene = function (name) {
    var fn = SCENES[name];
    return '<svg class="lj-scene" viewBox="0 0 400 250" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid meet">' + (fn ? fn() : '') + '</svg>';
  };
})();
