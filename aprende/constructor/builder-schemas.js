/* GECA Learning Journeys · Constructor — catálogo de tipos
 * Cada tipo de bloque declara sus campos (para generar el formulario) y una plantilla (para crearlo).
 * Agregar un tipo nuevo al reproductor = registrarlo en lj-blocks.js y describirlo aquí.
 * Tipos de campo: text, area, html, int, bool, icon, color, select, strlist, list, obj, choices, catref, map.
 */
(function () {
  'use strict';
  var ICONS = ['compass', 'shield', 'handshake', 'star', 'flag', 'search', 'target', 'map', 'hand', 'save', 'nocup', 'moon', 'building', 'user',
    'heart', 'clipboard', 'siren', 'info', 'network', 'check', 'x', 'lock', 'arrowRight', 'arrowLeft', 'download', 'play', 'clock', 'menu',
    'award', 'sparkle', 'logout', 'refresh', 'book', 'construction'];
  var SCENES = [['desk', 'Puesto de trabajo'], ['meeting', 'Sala de reuniones'], ['hallway', 'Pasillo y escaleras'], ['archive', 'Archivo y bodega'], ['kitchen', 'Cocineta'], ['street', 'Calle y desplazamientos']];
  var RISKS = [['biomecanico', 'Biomecánico'], ['psicosocial', 'Psicosocial'], ['locativo', 'Locativo'], ['electrico', 'Eléctrico'], ['fisico', 'Físico'], ['quimico', 'Químico'], ['publico', 'Público'], ['vial', 'Vial']];
  var KINDS = [['intro', 'Introducción'], ['concept', 'Concepto'], ['explore', 'Exploración'], ['practice', 'Práctica'], ['compare', 'Comparación'], ['resource', 'Recurso descargable'], ['quiz', 'Evaluación']];

  var sections = { k: 'sections', label: 'Secciones', type: 'list', item: 'Sección', title: 'label', fields: [
    { k: 'label', label: 'Título de la sección', type: 'text' }, { k: 'text', label: 'Texto', type: 'area' }] };
  var required = { k: 'required', label: 'Obligatoria para continuar', type: 'bool', help: 'El participante debe completarla antes de pasar a la siguiente actividad.' };
  var iconItems = function (label, item) { return { k: 'items', label: label, type: 'list', item: item, title: 'title', fields: [
    { k: 'icon', label: 'Ícono', type: 'icon' }, { k: 'title', label: 'Título', type: 'text' }, { k: 'text', label: 'Texto', type: 'area' }] }; };
  var question = [
    { k: 'tag', label: 'Tema (opcional)', type: 'text', help: 'Se usa en la evaluación de refuerzo para agrupar por módulo.' },
    { k: 'prompt', label: 'Enunciado', type: 'area' },
    { k: 'options', label: 'Opciones de respuesta', type: 'choices', correct: 'correct' },
    { k: 'feedback', label: 'Retroalimentación', type: 'area', help: 'Se muestra al responder. Nunca se envía al participante antes de calificar.' }];

  var BLOCKS = {
    intro: { label: 'Portada de lección', group: 'Contenido', icon: 'sparkle', summary: 'title',
      fields: [{ k: 'eyebrow', label: 'Antetítulo', type: 'text' }, { k: 'title', label: 'Título', type: 'text' }, { k: 'body', label: 'Texto', type: 'area' }, { k: 'art', label: 'Ilustración (ícono)', type: 'icon' }],
      template: function () { return { type: 'intro', eyebrow: 'Módulo', title: 'Título de la lección', body: 'Presenta en pocas líneas lo que el participante va a descubrir.', art: 'compass' }; } },
    text: { label: 'Texto', group: 'Contenido', icon: 'menu', summary: 'html',
      fields: [{ k: 'html', label: 'Texto', type: 'html' }],
      template: function () { return { type: 'text', html: '<p>Escribe aquí el contenido.</p>' }; } },
    keypoint: { label: 'Idea clave', group: 'Contenido', icon: 'star', summary: 'title',
      fields: [{ k: 'icon', label: 'Ícono', type: 'icon' }, { k: 'title', label: 'Título', type: 'text' }, { k: 'text', label: 'Texto', type: 'area' }],
      template: function () { return { type: 'keypoint', icon: 'star', title: 'Recuerda', text: 'La idea más importante de esta lección.' }; } },
    steps: { label: 'Pasos o lista', group: 'Contenido', icon: 'check', summary: 'title',
      fields: [{ k: 'title', label: 'Título', type: 'text' }, iconItems('Elementos', 'Elemento')],
      template: function () { return { type: 'steps', title: 'Título', items: [{ icon: 'check', title: 'Primer elemento', text: 'Descripción.' }] }; } },
    compare: { label: 'Comparación en columnas', group: 'Contenido', icon: 'menu',
      fields: [{ k: 'columns', label: 'Columnas', type: 'list', item: 'Columna', title: 'title', fields: [
        { k: 'title', label: 'Título', type: 'text' }, { k: 'icon', label: 'Ícono', type: 'icon' }, { k: 'items', label: 'Puntos', type: 'strlist', item: 'Punto' }] }],
      template: function () { return { type: 'compare', columns: [{ title: 'Sí', icon: 'check', items: ['Ejemplo'] }, { title: 'No', icon: 'x', items: ['Ejemplo'] }] }; } },
    accordion: { label: 'Acordeón', group: 'Contenido', icon: 'menu',
      fields: [{ k: 'items', label: 'Secciones', type: 'list', item: 'Sección', title: 'title', fields: [{ k: 'title', label: 'Título', type: 'text' }, { k: 'html', label: 'Contenido', type: 'html' }] }],
      template: function () { return { type: 'accordion', items: [{ title: 'Sección', html: '<p>Contenido.</p>' }] }; } },
    infographic: { label: 'Pieza gráfica descargable', group: 'Contenido', icon: 'download', summary: 'title', needsId: 'pieza',
      fields: [{ k: 'title', label: 'Título', type: 'text' }, { k: 'subtitle', label: 'Subtítulo', type: 'text' }, iconItems('Elementos', 'Elemento'), { k: 'footer', label: 'Pie', type: 'area' }],
      template: function () { return { type: 'infographic', title: 'Título de la pieza', subtitle: '', items: [{ icon: 'check', title: 'Idea', text: 'Texto.' }], footer: '' }; } },
    riskgrid: { label: 'Cuadrícula de riesgos', group: 'Contenido', icon: 'shield', summary: 'title',
      fields: [{ k: 'title', label: 'Título', type: 'text' }, { k: 'items', label: 'Riesgos', type: 'list', item: 'Riesgo', title: 'name', fields: [
        { k: 'risk', label: 'Tipo de riesgo', type: 'select', options: RISKS }, { k: 'name', label: 'Nombre', type: 'text' }, { k: 'icon', label: 'Ícono', type: 'icon' }] }],
      template: function () { return { type: 'riskgrid', title: 'Riesgos', items: [{ risk: 'biomecanico', name: 'Biomecánico', icon: 'user' }] }; } },
    cards: { label: 'Tarjetas para explorar', group: 'Interacción', icon: 'clipboard', needsId: 'tarjetas',
      fields: [{ k: 'instructions', label: 'Instrucción', type: 'text' }, required, { k: 'cards', label: 'Tarjetas', type: 'list', item: 'Tarjeta', title: 'title', fields: [
        { k: 'icon', label: 'Ícono', type: 'icon' }, { k: 'title', label: 'Título', type: 'text' }, { k: 'teaser', label: 'Frase corta', type: 'text' }, sections] }],
      template: function () { return { type: 'cards', required: true, instructions: 'Abre cada tarjeta para conocer el detalle.', cards: [{ icon: 'star', title: 'Tarjeta', teaser: 'Frase corta', sections: [{ label: '¿Qué es?', text: 'Texto.' }] }] }; } },
    explorer: { label: 'Explorador (mapa de nodos)', group: 'Interacción', icon: 'network', needsId: 'explorador',
      fields: [required, { k: 'center', label: 'Centro', type: 'obj', fields: [{ k: 'label', label: 'Texto del centro', type: 'text' }, { k: 'icon', label: 'Ícono', type: 'icon' }] },
        { k: 'nodes', label: 'Nodos', type: 'list', item: 'Nodo', title: 'title', autoId: 'n', fields: [
          { k: 'title', label: 'Título', type: 'text' }, { k: 'subtitle', label: 'Subtítulo', type: 'text' }, { k: 'icon', label: 'Ícono', type: 'icon' }, { k: 'color', label: 'Color', type: 'color' },
          { k: 'note', label: 'Nota (opcional)', type: 'area' }, sections] }],
      template: function () { return { type: 'explorer', required: true, center: { label: 'Tú', icon: 'user' }, nodes: [{ id: 'n1', title: 'Nodo', subtitle: '', icon: 'star', color: '#5BC2E7', sections: [{ label: '¿Qué es?', text: 'Texto.' }] }] }; } },
    scenarios: { label: 'Situaciones (¿qué harías?)', group: 'Interacción', icon: 'search', needsId: 'situaciones',
      fields: [required, { k: 'items', label: 'Situaciones', type: 'list', item: 'Situación', title: 'situation', fields: [
        { k: 'situation', label: 'Situación', type: 'area' }, { k: 'options', label: 'Opciones', type: 'choices', correct: 'correct' }, { k: 'feedback', label: 'Retroalimentación', type: 'area' }] }],
      template: function () { return { type: 'scenarios', required: true, items: [{ situation: 'Describe la situación.', options: ['Opción A', 'Opción B'], correct: 0, feedback: 'Explica por qué.' }] }; } },
    classify: { label: 'Clasificar', group: 'Interacción', icon: 'target', needsId: 'clasificar',
      fields: [required, { k: 'categories', label: 'Categorías', type: 'list', item: 'Categoría', title: 'label', autoId: 'c', fields: [{ k: 'label', label: 'Nombre', type: 'text' }, { k: 'icon', label: 'Ícono', type: 'icon' }] },
        { k: 'items', label: 'Elementos para clasificar', type: 'list', item: 'Elemento', title: 'text', fields: [
          { k: 'text', label: 'Texto', type: 'text' }, { k: 'answer', label: 'Categoría correcta', type: 'catref', from: 'categories' }, { k: 'feedback', label: 'Retroalimentación', type: 'text' }] }],
      template: function () { return { type: 'classify', required: true, categories: [{ id: 'c1', label: 'Categoría A', icon: 'check' }, { id: 'c2', label: 'Categoría B', icon: 'x' }], items: [{ text: 'Elemento', answer: 'c1', feedback: '' }] }; } },
    truefalse: { label: 'Verdadero o falso', group: 'Interacción', icon: 'check', summary: 'title', needsId: 'vf',
      fields: [{ k: 'title', label: 'Título', type: 'text' }, required, { k: 'items', label: 'Afirmaciones', type: 'list', item: 'Afirmación', title: 'statement', fields: [
        { k: 'statement', label: 'Afirmación', type: 'area' }, { k: 'answer', label: 'Respuesta correcta', type: 'select', options: [[true, 'Verdadero'], [false, 'Falso']] }, { k: 'feedback', label: 'Retroalimentación', type: 'area' }] }],
      template: function () { return { type: 'truefalse', title: '¿Verdadero o falso?', required: true, items: [{ statement: 'Afirmación.', answer: true, feedback: 'Explicación.' }] }; } },
    process: { label: 'Proceso paso a paso', group: 'Interacción', icon: 'arrowRight', needsId: 'proceso',
      fields: [required, { k: 'steps', label: 'Pasos', type: 'list', item: 'Paso', title: 'title', fields: [
        { k: 'icon', label: 'Ícono', type: 'icon' }, { k: 'title', label: 'Título', type: 'text' }, { k: 'text', label: 'Texto', type: 'area' }, { k: 'note', label: 'Nota', type: 'area' }, { k: 'highlight', label: 'Dato destacado (opcional)', type: 'text' }] }],
      template: function () { return { type: 'process', required: true, steps: [{ icon: 'flag', title: 'Paso 1', text: 'Texto.', note: '' }] }; } },
    risk: { label: 'Ficha de riesgo', group: 'Interacción', icon: 'shield', summary: 'title', needsId: 'riesgo',
      fields: [required, { k: 'risk', label: 'Tipo de riesgo', type: 'select', options: RISKS }, { k: 'title', label: 'Título', type: 'text' }, { k: 'icon', label: 'Ícono', type: 'icon' },
        { k: 'what', label: '¿Qué es?', type: 'area' }, { k: 'when', label: '¿Dónde se presenta?', type: 'strlist', item: 'Ejemplo' }, { k: 'effects', label: 'Efectos', type: 'area' }, { k: 'prevent', label: 'Cómo prevenirlo', type: 'strlist', item: 'Medida' }],
      template: function () { return { type: 'risk', required: true, risk: 'biomecanico', title: 'Riesgo', icon: 'user', what: '', when: [''], effects: '', prevent: [''] }; } },
    office: { label: 'Oficina interactiva (buscar peligros)', group: 'Interacción', icon: 'building', needsId: 'oficina',
      fields: [required, { k: 'risks', label: 'Nombres de los riesgos', type: 'map', keys: RISKS, fields: [{ k: 'name', label: 'Nombre', type: 'text' }, { k: 'icon', label: 'Ícono', type: 'icon' }] },
        { k: 'spaces', label: 'Espacios', type: 'list', item: 'Espacio', title: 'label', autoId: 's', fields: [
          { k: 'label', label: 'Nombre del espacio', type: 'text' }, { k: 'scene', label: 'Ilustración', type: 'select', options: SCENES },
          { k: 'hazards', label: 'Peligros', type: 'list', item: 'Peligro', title: 'label', autoId: 'h', fields: [
            { k: 'label', label: 'Nombre', type: 'text' }, { k: 'risk', label: 'Tipo de riesgo', type: 'select', options: RISKS },
            { k: 'x', label: 'Ubicación en la ilustración', type: 'point', yKey: 'y', sceneFrom: 'scene', help: 'Haz clic en la ilustración para ubicar el peligro.' },
            { k: 'text', label: '¿Qué está pasando?', type: 'area' }, { k: 'prevent', label: '¿Cómo prevenirlo?', type: 'area' }] }] }],
      template: function () {
        var risks = {}; RISKS.forEach(function (r) { risks[r[0]] = { name: r[1], icon: 'shield' }; });
        return { type: 'office', required: true, risks: risks, spaces: [{ id: 's1', label: 'Puesto de trabajo', scene: 'desk', hazards: [{ id: 'h1', x: 50, y: 50, label: 'Peligro', risk: 'biomecanico', text: '', prevent: '' }] }] };
      } },
    guide: { label: 'Guía integral descargable', group: 'Contenido', icon: 'book', summary: 'title', needsId: 'guia',
      fields: [required, { k: 'title', label: 'Título', type: 'text' }, { k: 'subtitle', label: 'Subtítulo', type: 'text' },
        { k: 'sections', label: 'Secciones', type: 'list', item: 'Sección', title: 'title', fields: [
          { k: 'title', label: 'Título', type: 'text' }, { k: 'icon', label: 'Ícono', type: 'icon' }, { k: 'intro', label: 'Introducción', type: 'area' },
          { k: 'items', label: 'Contenidos', type: 'list', item: 'Contenido', title: 'title', fields: [{ k: 'title', label: 'Título', type: 'text' }, { k: 'text', label: 'Texto', type: 'area' }] }] },
        { k: 'footer', label: 'Pie', type: 'area' }],
      template: function () { return { type: 'guide', required: true, title: 'Guía', subtitle: '', sections: [{ title: 'Sección', icon: 'book', intro: '', items: [{ title: 'Tema', text: 'Texto.' }] }], footer: '' }; } },
    quiz: { label: 'Evaluación', group: 'Evaluación', icon: 'award', summary: 'title', needsId: 'quiz',
      fields: [{ k: 'title', label: 'Título', type: 'text' },
        { k: 'settings', label: 'Criterio de aprobación', type: 'obj', fields: [
          { k: 'passingScore', label: 'Puntaje mínimo (%)', type: 'int', min: 1, max: 100 }, { k: 'maxAttempts', label: 'Intentos', type: 'int', min: 1, max: 10 }] },
        { k: 'source', label: 'Fuente (nota interna)', type: 'text', help: 'No la ve el participante.' },
        { k: 'questions', label: 'Preguntas', type: 'list', item: 'Pregunta', title: 'prompt', fields: question }],
      template: function () { return { type: 'quiz', required: true, title: 'Evaluación', settings: { passingScore: 85, maxAttempts: 2 }, questions: [{ prompt: 'Pregunta', options: ['Opción A', 'Opción B', 'Opción C'], correct: 0, feedback: '' }] }; } }
  };

  var COURSE = {
    meta: [{ k: 'title', label: 'Título del curso', type: 'text' }, { k: 'shortTitle', label: 'Título corto', type: 'text', help: 'Se usa en la barra del curso y en los reportes.' },
      { k: 'tagline', label: 'Frase de bienvenida', type: 'area' }, { k: 'objective', label: 'Objetivo general', type: 'area' },
      { k: 'organization', label: 'Organización', type: 'obj', fields: [{ k: 'name', label: 'Nombre visible', type: 'text' }] },
      { k: 'modality', label: 'Modalidad', type: 'text' }, { k: 'estimatedMinutes', label: 'Duración estimada (minutos)', type: 'int', min: 1 },
      { k: 'sequential', label: 'Recorrido en orden obligatorio', type: 'bool', help: 'Si está activo, cada actividad se desbloquea al completar la anterior.' }],
    theme: [
      { k: 'brand', label: 'Marca', type: 'obj', fields: [{ k: 'name', label: 'Nombre de la marca', type: 'text' },
        { k: 'logo', label: 'Logo para fondo claro', type: 'image' }, { k: 'logoOnDark', label: 'Logo para fondo oscuro', type: 'image' }] },
      { k: 'colors', label: 'Colores', type: 'obj', fields: [
        { k: 'primary', label: 'Principal', type: 'color' }, { k: 'onPrimary', label: 'Texto sobre principal', type: 'color' },
        { k: 'accent', label: 'Acento', type: 'color' }, { k: 'accentStrong', label: 'Acento fuerte', type: 'color' }, { k: 'accentSoft', label: 'Acento suave (fondos)', type: 'color' },
        { k: 'accentText', label: 'Texto de acento', type: 'color' }, { k: 'highlight', label: 'Resaltado', type: 'color' }, { k: 'soft', label: 'Gris suave', type: 'color' },
        { k: 'bg', label: 'Fondo', type: 'color' }, { k: 'text', label: 'Texto', type: 'color' }, { k: 'muted', label: 'Texto secundario', type: 'color' }, { k: 'success', label: 'Éxito', type: 'color' }] },
      { k: 'fonts', label: 'Tipografías', type: 'obj', fields: [{ k: 'heading', label: 'Títulos (CSS)', type: 'text' }, { k: 'body', label: 'Textos (CSS)', type: 'text' },
        { k: 'href', label: 'Enlace de Google Fonts', type: 'text' }] },
      { k: 'buttons', label: 'Botones', type: 'select', options: [['caps', 'En mayúscula sostenida'], ['normal', 'Tipo oración']] },
      { k: 'motif', label: 'Recurso gráfico', type: 'select', options: [['line', 'Línea animada (viaje)'], ['none', 'Ninguno']] },
      { k: 'sky', label: 'Fondo de cielo en portadas', type: 'bool' },
      { k: 'confetti', label: 'Colores de celebración', type: 'strlist', item: 'Color', color: true },
      { k: 'source', label: 'Fuente de la identidad (nota interna)', type: 'text' }],
    badge: [{ k: 'name', label: 'Nombre', type: 'text' }, { k: 'icon', label: 'Ícono', type: 'icon' }, { k: 'description', label: 'Descripción', type: 'area' }],
    stage: [{ k: 'title', label: 'Título de la etapa', type: 'text' }, { k: 'purpose', label: 'Propósito', type: 'area' },
      { k: 'icon', label: 'Ícono', type: 'icon' }, { k: 'color', label: 'Color de la etapa', type: 'color' }, { k: 'ink', label: 'Color del texto sobre la etapa', type: 'color' },
      { k: 'badge', label: 'Insignia al completarla', type: 'badgeref' }],
    module: [{ k: 'title', label: 'Título del módulo', type: 'text' }, { k: 'experience', label: 'Nombre de la experiencia', type: 'text' }, { k: 'objective', label: 'Objetivo', type: 'area' }],
    lesson: [{ k: 'title', label: 'Título de la lección', type: 'text' }, { k: 'kind', label: 'Tipo', type: 'select', options: KINDS }, { k: 'minutes', label: 'Minutos', type: 'int', min: 1 }],
    reinforcement: [{ k: 'title', label: 'Título', type: 'text' }, { k: 'intro', label: 'Introducción', type: 'area' }, { k: 'criteria', label: 'Criterio de aprobación (texto)', type: 'area' }]
  };

  function defaultTheme() {
    return { brand: { name: '', logo: '', logoOnDark: '' },
      fonts: { heading: "'Montserrat', system-ui, sans-serif", body: "'Open Sans', system-ui, sans-serif", href: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Open+Sans:wght@400;600;700&display=swap' },
      colors: { primary: '#211C1D', onPrimary: '#FFFFFF', accent: '#FF888F', accentStrong: '#FF8805', accentSoft: '#FFF1EC', highlight: '#FFEF8F', soft: '#EFEBE7', bg: '#FAF8F4', text: '#211C1D', muted: '#545454', accentText: '#211C1D', success: '#1E7A55' },
      buttons: 'normal', motif: 'line', sky: false, confetti: ['#FF888F', '#FF8805', '#FFEF8F', '#211C1D'] };
  }
  function blankCourse(title, org) {
    return { schema: 'lj-course@1', id: '', version: 1, organization: { id: '', name: org || '' }, title: title || 'Nuevo curso', shortTitle: title || 'Nuevo curso',
      tagline: '', objective: '', estimatedMinutes: 30, modality: 'Ruta de aprendizaje virtual', sequential: true, theme: defaultTheme(), reviewNotes: [],
      badges: [{ id: 'b1', name: 'Primera insignia', icon: 'star', description: 'Completaste la primera etapa.' }],
      stages: [{ id: 'e1', number: 1, title: 'Etapa 1', purpose: '', color: '#FF888F', ink: '#211C1D', icon: 'flag', badge: 'b1',
        modules: [{ id: 'm1', number: 1, title: 'Módulo 1', experience: '', objective: '',
          lessons: [{ id: 'm1-l1', title: 'Bienvenida', kind: 'intro', minutes: 3, blocks: [BLOCKS.intro.template()] }] }] }] };
  }
  function reinforcementTemplate() {
    var g = BLOCKS.guide.template(); g.id = 'guia-refuerzo';
    var q = BLOCKS.quiz.template(); q.id = 'quiz-refuerzo'; q.reinforcement = true; q.title = 'Evaluación integral de refuerzo';
    return { id: 'refuerzo', title: 'Ruta de refuerzo', intro: 'Esta ruta te ayuda a fortalecer los conocimientos de toda la ruta.', criteria: 'Para aprobar el refuerzo necesitas el 85 % de respuestas correctas. Tienes 2 intentos.', guide: g, quiz: q };
  }

  window.LJB_SCHEMA = { ICONS: ICONS, SCENES: SCENES, RISKS: RISKS, KINDS: KINDS, BLOCKS: BLOCKS, COURSE: COURSE,
    blankCourse: blankCourse, defaultTheme: defaultTheme, reinforcementTemplate: reinforcementTemplate };
})();
