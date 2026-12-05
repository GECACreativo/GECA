/* GECA Learning Journeys · RUMBO, el copiloto del aprendizaje (v2, basado en el prototipo aprobado)
 * Avión en vista frontal 3/4: cuerpo turquesa, vientre plateado, franjas amarilla y coral,
 * ojos dentro del parabrisas de la cabina, sonrisa en la nariz, turbinas y tren de aterrizaje.
 * Sin rasgos de animal (sin nariz, sin cejas, sin orejas).
 * LJ.Rumbo.svg(pose, opts) -> SVG en texto
 * LJ.Rumbo.bubble({pose, say, title, cls}) -> HTML de RUMBO con globo de diálogo
 * Poses: saluda, vuela, explora, senala, piensa, explica, celebra, anima, aterriza, felicita
 */
(function () {
  'use strict';
  var LJ = window.LJ = window.LJ || {};
  var uid = 0;
  var C = {
    navy: '#001E62', mid: '#1F5FA8', sky: '#5BC2E7', ice: '#EAF6FD', white: '#FFFFFF',
    coral: '#FF6F73', coralDeep: '#E8505A', sun: '#FFD23F', mint: '#8FD8C2',
    teal: '#22B8D8', tealHi: '#7FE3F2', tealDeep: '#0B86AE', line: '#0A6F93',
    silver: '#EEF3F7', silverDeep: '#B9C6D3', glass: '#DDF4FC', glassDeep: '#A9DDF0', ink: '#0B3B66'
  };

  // near = ala izquierda (brazo principal, positivo = levantar); far = ala derecha (negativo = levantar)
  var POSE = {
    saluda:   { near: 48,  far: -6,  eyes: 'open',  mouth: 'open',  tilt: -3, wave: true },
    vuela:    { near: -4,  far: 4,   eyes: 'open',  mouth: 'smile', tilt: -8, lines: true, noWheels: true },
    explora:  { near: 14,  far: -4,  eyes: 'look',  mouth: 'smile', tilt: -2, held: 'compass' },
    senala:   { near: -6,  far: 24,  eyes: 'alert', mouth: 'o',     tilt: 3,  prop: 'alert' },
    piensa:   { near: 70,  far: 0,   eyes: 'up',    mouth: 'flat',  tilt: -2, prop: 'think' },
    explica:  { near: 26,  far: -10, eyes: 'open',  mouth: 'open',  tilt: 0,  prop: 'spark' },
    celebra:  { near: 60,  far: -52, eyes: 'happy', mouth: 'open',  tilt: -4, prop: 'confetti', hop: true },
    anima:    { near: 40,  far: -8,  eyes: 'happy', mouth: 'smile', tilt: -2, held: 'heart' },
    aterriza: { near: -10, far: 8,   eyes: 'open',  mouth: 'smile', tilt: 4,  prop: 'land' },
    felicita: { near: 54,  far: -30, eyes: 'happy', mouth: 'open',  tilt: -3, held: 'medal', hop: true }
  };

  var EL = 89, ER = 129, EY = 82; // centros de los ojos

  function eyes(kind, id) {
    if (kind === 'happy') {
      var arc = function (cx) { return '<path d="M' + (cx - 11) + ' ' + (EY + 3) + ' q11 -16 22 0" fill="none" stroke="' + C.ink + '" stroke-width="4.6" stroke-linecap="round"/>'; };
      return '<g class="rb-eyes">' + arc(EL) + arc(ER) + '</g>';
    }
    var dx = kind === 'look' ? -3.6 : kind === 'up' ? 0.8 : 1.2, dy = kind === 'up' ? -4.2 : kind === 'look' ? 0.5 : 1;
    var ir = kind === 'alert' ? 9.4 : 11, pr = kind === 'alert' ? 4.6 : 6.2;
    var one = function (cx) {
      return '<g><ellipse cx="' + cx + '" cy="' + EY + '" rx="16.5" ry="18.5" fill="#fff"/>' +
        '<circle cx="' + (cx + dx) + '" cy="' + (EY + dy) + '" r="' + ir + '" fill="url(#rbIris' + id + ')"/>' +
        '<circle cx="' + (cx + dx) + '" cy="' + (EY + dy) + '" r="' + pr + '" fill="' + C.navy + '"/>' +
        '<circle cx="' + (cx + dx + 3.4) + '" cy="' + (EY + dy - 4) + '" r="3.3" fill="#fff"/>' +
        '<circle cx="' + (cx + dx - 2.6) + '" cy="' + (EY + dy + 3) + '" r="1.2" fill="#fff" opacity=".85"/></g>';
    };
    return '<g class="rb-eyes">' + one(EL) + one(ER) +
      '<g class="rb-lids"><rect x="' + (EL - 17.5) + '" y="' + (EY - 20) + '" width="35" height="40" rx="16" fill="' + C.glass + '"/>' +
      '<rect x="' + (ER - 17.5) + '" y="' + (EY - 20) + '" width="35" height="40" rx="16" fill="' + C.glass + '"/></g></g>';
  }
  function mouth(kind) {
    var x = 109, y = 117;
    if (kind === 'open') return '<path d="M' + (x - 12) + ' ' + y + ' q12 15 24 0 q-12 3 -24 0z" fill="' + C.ink + '"/><path d="M' + (x - 6) + ' ' + (y + 6.5) + ' q6 4.5 12 0 q-6 -2.4 -12 0z" fill="' + C.coral + '"/>';
    if (kind === 'o') return '<ellipse cx="' + x + '" cy="' + (y + 3) + '" rx="4.6" ry="5.4" fill="' + C.ink + '"/>';
    if (kind === 'flat') return '<path d="M' + (x - 8) + ' ' + (y + 3) + ' q8 2.5 16 -1" fill="none" stroke="' + C.ink + '" stroke-width="3.2" stroke-linecap="round"/>';
    return '<path d="M' + (x - 11) + ' ' + y + ' q11 10 22 0" fill="none" stroke="' + C.ink + '" stroke-width="3.4" stroke-linecap="round"/>';
  }
  // accesorios que RUMBO sostiene en la punta del ala (dibujados en el origen)
  function item(kind) {
    switch (kind) {
      case 'compass': return '<circle r="13" fill="#fff" stroke="' + C.navy + '" stroke-width="3"/><path d="M0 -9 L3.6 0 L0 9 L-3.6 0Z" fill="' + C.coral + '"/><path d="M0 0 L3.6 0 L0 9 L-3.6 0Z" fill="' + C.navy + '"/><circle r="1.8" fill="#fff"/>';
      case 'heart': return '<g class="rb-float"><path d="M0 9 C -14 0 -10 -12 0 -5 C 10 -12 14 0 0 9Z" fill="' + C.coral + '"/></g>';
      case 'medal': return '<path d="M-6 -15 L-2 -3 M6 -15 L2 -3" stroke="' + C.coral + '" stroke-width="4.5" stroke-linecap="round"/><circle cy="5" r="11" fill="' + C.sun + '" stroke="' + C.navy + '" stroke-width="2.6"/><path d="M0 -.5 l2 4.2 4.6 .7 -3.3 3.2 .8 4.6 -4.1 -2.2 -4.1 2.2 .8 -4.6 -3.3 -3.2 4.6 -.7z" fill="' + C.navy + '"/>';
    }
    return '';
  }
  function prop(kind) {
    switch (kind) {
      case 'alert': return '<g class="rb-prop" transform="translate(232 172)"><g class="rb-pulse"><path d="M0 -16 L15 10 H-15 Z" fill="' + C.sun + '" stroke="' + C.navy + '" stroke-width="2.8" stroke-linejoin="round"/><rect x="-1.7" y="-6" width="3.4" height="8.5" rx="1.7" fill="' + C.navy + '"/><circle cy="5.6" r="2" fill="' + C.navy + '"/></g></g>';
      case 'think': return '<g class="rb-prop rb-float"><circle cx="54" cy="46" r="3.5" fill="#fff" stroke="' + C.sky + '" stroke-width="2"/><circle cx="44" cy="32" r="5.5" fill="#fff" stroke="' + C.sky + '" stroke-width="2"/><rect x="6" y="2" width="38" height="24" rx="12" fill="#fff" stroke="' + C.sky + '" stroke-width="2"/><text x="25" y="19" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="800" font-size="14" fill="' + C.navy + '">?</text></g>';
      case 'spark': return '<g class="rb-prop" transform="translate(30 50)"><g class="rb-twinkle"><path d="M0 -12 l3.5 8.5 8.5 3.5 -8.5 3.5 -3.5 8.5 -3.5 -8.5 -8.5 -3.5 8.5 -3.5z" fill="' + C.sun + '" stroke="' + C.navy + '" stroke-width="2"/></g></g>';
      case 'confetti': return '<g class="rb-prop rb-confetti"><rect x="24" y="30" width="9" height="4" rx="2" fill="' + C.coral + '" transform="rotate(-30 28 32)"/><rect x="232" y="44" width="9" height="4" rx="2" fill="' + C.sky + '" transform="rotate(25 236 46)"/><circle cx="62" cy="14" r="3.5" fill="' + C.sun + '"/><circle cx="196" cy="6" r="3" fill="' + C.mint + '"/><path d="M244 78 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z" fill="' + C.sun + '"/><path d="M16 74 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="' + C.coral + '"/><circle cx="150" cy="10" r="2.6" fill="' + C.coral + '"/></g>';
      case 'land': return '<g class="rb-prop" opacity=".75"><path d="M40 196 h40 M100 198 h70 M190 196 h34" stroke="' + C.sky + '" stroke-width="3" stroke-linecap="round"/></g>';
    }
    return '';
  }
  function engine(cx, cy, id, flip) {
    // góndola (detrás) + aro frontal + ventilador que gira
    var off = flip ? -9 : 9;
    var blades = '';
    for (var i = 0; i < 10; i++) blades += '<path d="M0 0 L-2.2 -12.5 Q0 -14 2.2 -12.5Z" fill="#5E6B80" transform="rotate(' + (i * 36) + ')"/>';
    return '<g class="rb-engine">' +
      '<ellipse cx="' + (cx + off) + '" cy="' + (cy + 3) + '" rx="20" ry="17" fill="url(#rbBody' + id + ')"/>' +
      '<path d="M' + (cx + off - 17) + ' ' + (cy + 9) + ' Q' + (cx + off) + ' ' + (cy + 15) + ' ' + (cx + off + 17) + ' ' + (cy + 9) + '" stroke="' + C.sun + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="19" fill="url(#rbRing' + id + ')"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="14.5" fill="#2A3550"/>' +
      '<g transform="translate(' + cx + ' ' + cy + ')"><g class="rb-fan">' + blades + '</g></g>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="4.2" fill="url(#rbRing' + id + ')"/>' +
      '<path d="M' + (cx - 13) + ' ' + (cy - 9) + ' A16 16 0 0 1 ' + (cx + 4) + ' ' + (cy - 16) + '" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/></g>';
  }
  function wheel(cx, cy) {
    return '<g class="rb-gear"><path d="M' + cx + ' ' + (cy - 26) + ' L' + cx + ' ' + (cy - 4) + '" stroke="#9AA8B6" stroke-width="4" stroke-linecap="round"/>' +
      '<ellipse cx="' + cx + '" cy="' + cy + '" rx="8.5" ry="10.5" fill="#1E2433"/><ellipse cx="' + (cx + 1.5) + '" cy="' + cy + '" rx="3.6" ry="5" fill="#C9D3DE"/></g>';
  }

  function svg(pose, opts) {
    opts = opts || {}; var p = POSE[pose] || POSE.saluda; var id = ++uid;
    var heldAt = p.held ? '<g class="rb-held" transform="translate(12 96)">' + item(p.held) + '</g>' : '';
    return '<svg class="rb rb--' + pose + (opts.cls ? ' ' + opts.cls : '') + '" viewBox="0 0 260 200" role="img" aria-label="' + (opts.label || 'RUMBO, tu copiloto') + '">' +
      '<defs>' +
        '<radialGradient id="rbBody' + id + '" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="' + C.tealHi + '"/><stop offset=".45" stop-color="' + C.teal + '"/><stop offset="1" stop-color="' + C.tealDeep + '"/></radialGradient>' +
        '<linearGradient id="rbBelly' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="' + C.silver + '"/><stop offset="1" stop-color="' + C.silverDeep + '"/></linearGradient>' +
        '<linearGradient id="rbVisor' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7FDFF"/><stop offset="1" stop-color="' + C.glassDeep + '"/></linearGradient>' +
        '<radialGradient id="rbIris' + id + '" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="' + C.sky + '"/><stop offset=".7" stop-color="' + C.mid + '"/><stop offset="1" stop-color="' + C.navy + '"/></radialGradient>' +
        '<linearGradient id="rbWing' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + C.tealHi + '"/><stop offset=".5" stop-color="' + C.teal + '"/><stop offset=".52" stop-color="' + C.silver + '"/><stop offset="1" stop-color="' + C.silverDeep + '"/></linearGradient>' +
        '<linearGradient id="rbRing' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#C9D3DE"/><stop offset="1" stop-color="#8B98A8"/></linearGradient>' +
        '<clipPath id="rbClip' + id + '"><ellipse cx="128" cy="96" rx="76" ry="62"/></clipPath>' +
        '<clipPath id="rbTail' + id + '"><path d="M168 66 C 180 42, 192 22, 204 14 C 214 8, 226 14, 224 26 C 220 48, 214 72, 208 94 Z"/></clipPath>' +
      '</defs>' +
      '<ellipse class="rb-shadow" cx="128" cy="192" rx="74" ry="6.5" fill="' + C.navy + '" opacity=".13"/>' +
      (p.lines ? '<g class="rb-lines" stroke="' + C.sky + '" stroke-width="3" stroke-linecap="round" opacity=".85"><path d="M214 146 h32"/><path d="M222 162 h26"/><path d="M210 178 h30"/></g>' : '') +
      prop(p.prop) +
      '<g class="rb-body' + (p.hop ? ' rb-hop' : '') + '" style="--tilt:' + p.tilt + 'deg">' +
        // cola con franjas
        '<path d="M168 66 C 180 42, 192 22, 204 14 C 214 8, 226 14, 224 26 C 220 48, 214 72, 208 94 Z" fill="url(#rbBody' + id + ')"/>' +
        '<g clip-path="url(#rbTail' + id + ')"><path d="M190 44 L232 52" stroke="' + C.sun + '" stroke-width="7"/><path d="M186 55 L232 63" stroke="' + C.coral + '" stroke-width="6"/></g>' +
        // tren de aterrizaje
        (p.noWheels ? '' : wheel(112, 178) + wheel(152, 180)) +
        // fuselaje redondo
        '<ellipse cx="128" cy="96" rx="76" ry="62" fill="url(#rbBody' + id + ')"/>' +
        '<g clip-path="url(#rbClip' + id + ')">' +
          '<path d="M40 128 C 90 146, 166 146, 214 124 L214 170 L40 170Z" fill="url(#rbBelly' + id + ')"/>' +
          '<path d="M40 126 C 90 144, 166 144, 214 122" stroke="' + C.coral + '" stroke-width="5" fill="none"/>' +
          '<path d="M40 120 C 90 138, 166 138, 214 116" stroke="' + C.sun + '" stroke-width="6" fill="none"/>' +
          '<path d="M150 36 C 160 64, 164 96, 160 128" stroke="' + C.line + '" stroke-width="1.4" fill="none" opacity=".35"/>' +
          '<ellipse cx="96" cy="54" rx="40" ry="16" fill="#fff" opacity=".22"/>' +
        '</g>' +
        // ventanillas laterales
        '<g fill="' + C.glass + '" stroke="' + C.line + '" stroke-width="1.6"><ellipse cx="170" cy="92" rx="5" ry="10"/><ellipse cx="184" cy="94" rx="4.4" ry="9.4"/><ellipse cx="196" cy="96" rx="3.6" ry="8.4"/></g>' +
        // insignia de brújula
        '<g transform="translate(178 128)"><circle r="7.5" fill="' + C.sun + '" stroke="' + C.navy + '" stroke-width="1.8"/><path d="M0 -5 L2 0 L0 5 L-2 0Z" fill="' + C.coralDeep + '"/></g>' +
        // parabrisas de la cabina con los ojos
        '<path d="M60 82 C 60 60, 82 48, 109 48 C 136 48, 158 60, 158 82 C 158 99, 145 106, 130 106 L 88 106 C 73 106, 60 99, 60 82 Z" fill="url(#rbVisor' + id + ')" stroke="#fff" stroke-width="3.5"/>' +
        '<path d="M60 82 C 60 60, 82 48, 109 48 C 136 48, 158 60, 158 82 C 158 99, 145 106, 130 106 L 88 106 C 73 106, 60 99, 60 82 Z" fill="none" stroke="' + C.line + '" stroke-width="1.2" opacity=".5"/>' +
                eyes(p.eyes, id) +
        '<path d="M68 66 C 72 58, 80 54, 88 53" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".9"/>' +
        // mejillas y sonrisa
        '<ellipse cx="74" cy="114" rx="7.5" ry="4.2" fill="' + C.coral + '" opacity=".42"/><ellipse cx="146" cy="114" rx="7.5" ry="4.2" fill="' + C.coral + '" opacity=".42"/>' +
        mouth(p.mouth) +
        // turbinas
        engine(50, 150, id, false) + engine(184, 152, id, true) +
        // ala derecha
        '<g class="rb-wing rb-wing--far" style="--a:' + p.far + 'deg;transform-origin:194px 120px"><path d="M190 114 C 214 108, 236 100, 250 100 C 258 100, 259 110, 252 114 C 236 122, 212 130, 192 132 Z" fill="url(#rbWing' + id + ')"/><path d="M242 103 L246 116" stroke="' + C.sun + '" stroke-width="3.5" stroke-linecap="round"/></g>' +
        // ala izquierda (brazo)
        '<g class="rb-wing rb-wing--near' + (p.wave ? ' rb-wave' : '') + '" style="--a:' + p.near + 'deg;transform-origin:62px 120px"><path d="M66 114 C 44 108, 24 102, 12 102 C 4 102, 2 112, 9 116 C 24 124, 44 130, 64 132 Z" fill="url(#rbWing' + id + ')"/><path d="M18 104 L15 118" stroke="' + C.sun + '" stroke-width="3.5" stroke-linecap="round"/>' + heldAt + '</g>' +
      '</g></svg>';
  }

  function bubble(o) {
    o = o || {};
    return '<div class="rb-say ' + (o.cls || '') + '">' +
      '<div class="rb-say__pilot">' + svg(o.pose || 'saluda') + '</div>' +
      '<div class="rb-say__bubble"><p class="rb-say__name">RUMBO' + (o.title ? ' · <span>' + o.title + '</span>' : '') + '</p><div class="rb-say__text">' + (o.say || '') + '</div></div></div>';
  }

  LJ.Rumbo = { svg: svg, bubble: bubble, poses: Object.keys(POSE), colors: C };
})();
