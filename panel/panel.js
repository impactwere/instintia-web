/* Panel de orientación de Instintia: de cada solicitud a la matrícula.
   DEMOSTRACIÓN: datos en este navegador y contraseña de muestra (ver LEEME). La versión real usa servidor y dos pasos. */
(function () {
  'use strict';
  var I = window.Instintia, esc = I.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var HUELLA = 'adfc45720c14a19e6981162b8f7f1652a36be458d18dbe9d65bb89a10c609c21';
  var ESTADOS = [['nueva', 'Nueva'], ['contactada', 'Contactada'], ['cita', 'Orientación agendada'], ['orientada', 'Orientada'], ['matriculada', 'Matriculada'], ['descartada', 'No sigue']];
  var ENOMBRE = {}; ESTADOS.forEach(function (e) { ENOMBRE[e[0]] = e[1]; });
  var MODO = { presencial: 'En la escuela', telefono: 'Por teléfono', video: 'Videollamada' };
  var CERCA = /madrid|alcala|torrejon|guadalajara|coslada|getafe|mostoles|alcorcon|fuenlabrada|leganes|henares|arganda|rivas|santos de la humosa|meco|azuqueca|toledo|segovia|cuenca|avila/;
  var vista = 'hoy', F = I.ficha();
  var filtros = { q: '', estado: 'activas', modalidad: '', experiencia: '', situacion: '', procedencia: '', curso: '', origen: '' };

  /* ---------- Entrar ---------- */
  function huella(t) {
    if (!window.crypto || !crypto.subtle) return Promise.resolve('');
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode('instintia:' + t)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  function abrirApp() { $('#entrar').hidden = true; $('#app').hidden = false; sembrar(); pintar(); }
  $('#verClave').addEventListener('click', function () {
    var ver = $('#clave').type === 'password';
    $('#clave').type = ver ? 'text' : 'password';
    this.textContent = ver ? 'Ocultar' : 'Ver'; this.setAttribute('aria-pressed', String(ver));
    this.setAttribute('aria-label', ver ? 'Ocultar la contraseña' : 'Mostrar la contraseña'); $('#clave').focus();
  });
  $('#clave').addEventListener('input', function () { $('#entrarErr').hidden = true; });
  $('#entrarForm').addEventListener('submit', function (e) {
    e.preventDefault();
    huella($('#clave').value).then(function (h) {
      if (h === HUELLA) { sessionStorage.setItem('instintia:panel', '1'); abrirApp(); }
      else { $('#entrarErr').hidden = false; $('#clave').select(); var c = $('.entrar-caja'); c.classList.remove('mal'); void c.offsetWidth; c.classList.add('mal'); }
    });
  });
  $('#salir').addEventListener('click', function () { sessionStorage.removeItem('instintia:panel'); location.reload(); });

  /* ---------- Datos de ejemplo (inventados) la primera vez ---------- */
  function sembrar() {
    if (I.leer('sembrado', false)) return;
    var ahora = Date.now(), h = function (x) { return new Date(ahora - x * 3600e3).toISOString(); };
    var dia = function (n) { var d = new Date(); d.setDate(d.getDate() + n); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
    var ej = [
      ['Lucía Martín', '600 000 001', 'video', 'Asistente de la web', ['marina'], { experiencia: 'Voluntariado o prácticas', situacion: 'Estudia', procedencia: 'Toledo' }, 'nueva', 2, null, 'Tarde'],
      ['Javier Ortega', '600 000 002', 'telefono', 'Formulario de la web', ['atv-salvaje'], { experiencia: 'Trabaja con animales', situacion: 'Trabaja', procedencia: 'Alcalá de Henares' }, 'nueva', 5, null, 'Mañana'],
      ['Sara Delgado', '600 000 003', 'presencial', 'Test de orientación', ['bienestar', 'cuidados'], { experiencia: 'Sin experiencia previa', situacion: 'Ni estudia ni trabaja', procedencia: 'Madrid' }, 'cita', 26, { fecha: dia(1), hora: '11:00', modalidad: 'presencial' }, ''],
      ['Andrea Gil', '600 000 004', 'video', 'WhatsApp', ['herpetologia'], { experiencia: 'Estudios relacionados', situacion: 'Estudia', procedencia: 'Valencia' }, 'contactada', 30, null, 'Tarde'],
      ['Marcos Vidal', '600 000 005', 'telefono', 'Asistente de la web', ['transporte'], { experiencia: 'Trabaja con animales', situacion: 'Trabaja', procedencia: 'Guadalajara' }, 'cita', 50, { fecha: dia(0), hora: '17:30', modalidad: 'telefono' }, 'Tarde'],
      ['Elena Ruiz', '600 000 006', 'video', 'Formulario de la web', ['internacional'], { experiencia: 'Estudios relacionados', situacion: 'Estudia y trabaja', procedencia: 'Fuera de España' }, 'orientada', 120, { fecha: dia(-3), hora: '18:00', modalidad: 'video' }, ''],
      ['Pablo Serrano', '600 000 007', 'presencial', 'Test de orientación', ['atv'], { experiencia: 'Voluntariado o prácticas', situacion: 'Estudia', procedencia: 'Torrejón de Ardoz' }, 'matriculada', 300, { fecha: dia(-10), hora: '10:30', modalidad: 'presencial' }, ''],
      ['Nerea Campos', '600 000 008', 'telefono', 'Asistente de la web', [], { experiencia: 'Sin experiencia previa', situacion: 'Estudia', procedencia: 'Sevilla' }, 'descartada', 400, null, '']
    ];
    var l = ej.map(function (x, i) {
      var c = h(x[7]);
      return { id: 'ej' + i, ejemplo: true, creada: c, actualizada: c, nombre: x[0], telefono: x[1], correo: '', modalidad: x[2], origen: x[3], intereses: x[4], perfil: x[5],
        estado: x[6], cita: x[8], franja: x[9], mensaje: '', resumen: '', notas: x[6] === 'descartada' ? 'Buscaba algo online del todo.' : '',
        historial: [{ fecha: c, txt: 'Pide orientación desde ' + x[3] }] };
    });
    I.guardarSolicitudes(I.solicitudes().concat(l));
    I.guardar('sembrado', true);
  }

  /* ---------- Utilidades ---------- */
  function curso(id) { return F.cursos.find(function (c) { return c.id === id; }); }
  function fecha(iso, conHora) {
    var d = new Date(iso); if (isNaN(d)) return '';
    var o = { day: 'numeric', month: 'short' }; if (conHora) { o.hour = '2-digit'; o.minute = '2-digit'; }
    return d.toLocaleString('es-ES', o);
  }
  function hace(iso) {
    var m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 60) return 'hace ' + Math.max(1, m) + ' min';
    if (m < 1440) return 'hace ' + Math.round(m / 60) + ' h';
    return 'hace ' + Math.round(m / 1440) + ' d';
  }
  /** Lo «caliente» que está una solicitud: para saber a quién llamar primero. */
  function temperatura(s) {
    var p = 0, pf = s.perfil || {};
    if (s.estado === 'nueva') p += 2;
    if ((Date.now() - new Date(s.creada)) < 864e5) p += 2;
    if (s.modalidad) p += 1;
    if ((s.intereses || []).length) p += 1;
    if (/Trabaja con animales|Estudios relacionados/.test(pf.experiencia || '')) p += 2;
    if (pf.situacion === 'Ni estudia ni trabaja') p += 1;
    if (CERCA.test(I.norm(pf.procedencia))) p += 1;
    if (s.estado === 'cita' || s.estado === 'orientada') p += 2;
    if (s.estado === 'matriculada' || s.estado === 'descartada') return 'fria';
    return p >= 7 ? 'caliente' : p >= 4 ? 'templada' : 'fria';
  }
  var TEMP = { caliente: 'Caliente', templada: 'Templada', fria: 'Fría' };
  function avisar(t) { var a = $('#aviso'); a.textContent = t; a.hidden = false; clearTimeout(avisar._t); avisar._t = setTimeout(function () { a.hidden = true; }, 2200); }
  function guardarSol(s, txt) {
    var l = I.solicitudes(), i = l.findIndex(function (x) { return x.id === s.id; });
    if (i < 0) return;
    s.actualizada = new Date().toISOString();
    if (txt) s.historial = (s.historial || []).concat([{ fecha: s.actualizada, txt: txt }]);
    l[i] = s; I.guardarSolicitudes(l);
  }
  function perfilTxt(pf) { pf = pf || {}; return [pf.experiencia, pf.situacion, pf.procedencia].filter(function (v) { return v && v !== 'No lo dice'; }); }
  function zona(p) { var n = I.norm(p); if (!n || n === 'no lo dice') return 'Sin decir'; if (/fuera de espana/.test(n)) return 'Fuera de España'; if (CERCA.test(n) || n === 'comunidad de madrid') return 'Madrid y alrededores'; return 'Resto de España'; }
  function waTexto(s) {
    var c = curso((s.intereses || [])[0]), n = s.nombre.split(' ')[0];
    if (s.estado === 'cita' && s.cita) return 'Hola ' + n + ' 🐾 Te recordamos tu orientación gratuita con Instintia el ' + new Date(s.cita.fecha + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) + ' a las ' + s.cita.hora + ' (' + (MODO[s.cita.modalidad] || '').toLowerCase() + '). Si te surge algo, dínoslo y la cambiamos.';
    if (s.estado === 'orientada') return 'Hola ' + n + ', gracias por la orientación de estos días 🐾. ¿Te ha quedado alguna duda sobre ' + (c ? c.corto : 'la formación') + ', las fechas o la matrícula? Estamos aquí para ayudarte.';
    return 'Hola ' + n + ', soy del equipo de orientación de Instintia 🐾. Vimos que te interesa ' + (c ? c.corto : 'formarte con fauna salvaje') + '. ¿Te viene bien que hablemos ' + (s.modalidad === 'video' ? 'por videollamada' : s.modalidad === 'presencial' ? 'en la escuela' : 'por teléfono') + (s.franja ? ' por la ' + s.franja.toLowerCase() : '') + '? Dime un día y una hora y te lo reservo.';
  }
  function telLimpio(t) { var d = String(t).replace(/\D/g, ''); return d.length === 9 ? '34' + d : d; }

  /* ---------- Pintar ---------- */
  function pintar() {
    F = I.ficha();
    var l = I.solicitudes();
    $('#cNuevas').textContent = l.filter(function (s) { return s.estado === 'nueva'; }).length || '';
    $('#cPreg').textContent = I.sinRespuesta().length || '';
    $$('#pest button').forEach(function (b) { if (b.dataset.v === vista) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    ({ hoy: vHoy, solicitudes: vSolicitudes, agenda: vAgenda, convocatorias: vConvocatorias, formaciones: vFormaciones, preguntas: vPreguntas, ajustes: vAjustes })[vista]();
  }
  $('#pest').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; vista = b.dataset.v; pintar(); $('#vista').focus({ preventScroll: true }); window.scrollTo(0, 0); });
  window.addEventListener('instintia:cambio', function () { if (!$('#app').hidden && ['convocatorias', 'formaciones', 'ajustes'].indexOf(vista) < 0 && !document.activeElement.closest('.vista input, .vista select, .vista textarea, .cajon')) pintar(); });

  function cintaDemo() {
    return I.solicitudes().some(function (s) { return s.ejemplo; }) ? '<p class="demo-cinta">Hay solicitudes de ejemplo (inventadas) para enseñar el panel. Las que dejes tú en la web aparecen aquí al momento. <button class="btn peque" type="button" data-borra-ejemplos>Quitar los ejemplos</button></p>' : '';
  }

  function vHoy() {
    var l = I.solicitudes();
    var hoy = new Date().toISOString().slice(0, 10);
    var nuevas = l.filter(function (s) { return s.estado === 'nueva'; });
    var tarde = nuevas.filter(function (s) { return Date.now() - new Date(s.creada) > 864e5; });
    var citasHoy = l.filter(function (s) { return s.cita && s.cita.fecha === hoy && s.estado === 'cita'; });
    var mat = l.filter(function (s) { return s.estado === 'matriculada'; });
    var orientadas = l.filter(function (s) { return ['orientada', 'matriculada'].indexOf(s.estado) >= 0 || (s.estado === 'descartada' && s.cita); });
    var llamar = l.filter(function (s) { return ['nueva', 'contactada'].indexOf(s.estado) >= 0; })
      .sort(function (a, b) { var o = { caliente: 0, templada: 1, fria: 2 }; return o[temperatura(a)] - o[temperatura(b)] || new Date(a.creada) - new Date(b.creada); }).slice(0, 8);
    var pasos = ESTADOS.slice(0, 5).map(function (e, i) {
      var n = l.filter(function (s) { var k = ESTADOS.findIndex(function (x) { return x[0] === s.estado; }); return s.estado !== 'descartada' ? k >= i : (i === 0 || (i <= 2 && s.cita)); }).length;
      return [e[1], n];
    });
    var max = Math.max(1, pasos[0][1]);
    var cuenta = function (fn) { var m = {}; l.forEach(function (s) { var k = fn(s); if (k) m[k] = (m[k] || 0) + 1; }); return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).map(function (k) { return [k, m[k]]; }); };
    var chips = function (arr, campo) { return arr.length ? '<div class="chips">' + arr.map(function (x) { return '<button class="chip" type="button" data-filtra="' + campo + '" data-valor="' + esc(x[0]) + '">' + esc(x[0]) + '<b>' + x[1] + '</b></button>'; }).join('') + '</div>' : '<p class="sub">Aún sin datos.</p>'; };
    $('#vista').innerHTML = '<h1>Hoy</h1><p class="sub">' + new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · De cada solicitud, a una orientación; de cada orientación, a una matrícula.</p>' + cintaDemo() +
      (I.sinRespuesta().length ? '<p class="demo-cinta">🤔 El asistente no supo contestar ' + I.sinRespuesta().length + (I.sinRespuesta().length > 1 ? ' preguntas' : ' pregunta') + '. Enséñale la respuesta y la usará desde ya. <button class="btn peque" type="button" data-ir="preguntas">Ver preguntas</button></p>' : '') +
      '<div class="kpis"><div class="kpi' + (tarde.length ? ' alerta' : '') + '"><b>' + nuevas.length + '</b><span>Sin contactar' + (tarde.length ? ' (' + tarde.length + ' de hace más de 24 h)' : '') + '</span></div>' +
      '<div class="kpi"><b>' + citasHoy.length + '</b><span>Orientaciones hoy</span></div>' +
      '<div class="kpi"><b>' + orientadas.length + '</b><span>Orientaciones hechas</span></div>' +
      '<div class="kpi"><b>' + (orientadas.length ? Math.round(mat.length * 100 / orientadas.length) : 0) + ' %</b><span>De orientación a matrícula</span></div></div>' +
      '<div class="dos"><section class="caja"><h2>A quién llamar primero <small>las más calientes arriba</small></h2>' +
      '<p class="leyenda"><span><i class="temp caliente"></i>Caliente: nueva, reciente y con perfil cercano al sector</span><span><i class="temp templada"></i>Templada</span><span><i class="temp fria"></i>Fría</span></p>' +
      (llamar.length ? '<div class="lista">' + llamar.map(filaSol).join('') + '</div>' : '<p class="vacio">Nadie pendiente de llamar. 🎉</p>') + '</section>' +
      '<div style="display:grid;gap:20px;align-content:start">' + (citasHoy.length ? '<section class="caja"><h2>Orientaciones de hoy</h2>' + citasHoy.sort(function (a, b) { return a.cita.hora.localeCompare(b.cita.hora); }).map(function (s) { return '<div class="cita"><time>' + esc(s.cita.hora) + '</time><div><b>' + esc(s.nombre) + '</b><small>' + esc(MODO[s.cita.modalidad] || '') + '</small></div><button class="btn peque" type="button" data-sol="' + s.id + '">Ficha</button></div>'; }).join('') + '</section>' : '') + '<section class="caja"><h2>Embudo</h2><div class="embudo">' + pasos.map(function (p) { return '<div class="embudo-fila"><span>' + p[0] + '</span><i style="width:' + Math.round(p[1] * 100 / max) + '%"></i><b>' + p[1] + '</b></div>'; }).join('') + '</div></section>' +
      '<section class="caja reparto"><h2>Perfil de quien pregunta</h2>' +
      '<div><h3>Experiencia</h3>' + chips(cuenta(function (s) { return (s.perfil || {}).experiencia; }), 'experiencia') + '</div>' +
      '<div><h3>Ahora mismo</h3>' + chips(cuenta(function (s) { return (s.perfil || {}).situacion; }), 'situacion') + '</div>' +
      '<div><h3>De dónde</h3>' + chips(cuenta(function (s) { return zona((s.perfil || {}).procedencia); }), 'procedencia') + '</div>' +
      '<div><h3>Formación que interesa</h3>' + chips(cuenta(function (s) { var c = curso((s.intereses || [])[0]); return c ? c.corto : ''; }), 'cursoNombre') + '</div>' +
      '<div><h3>Por dónde llegan</h3>' + chips(cuenta(function (s) { return s.origen; }), 'origen') + '</div></section></div></div>';
  }

  /** Qué toca hacer con esta solicitud ahora, para que nadie se quede a medias en el embudo. */
  function siguientePaso(s) {
    var h = (Date.now() - new Date(s.actualizada || s.creada)) / 36e5;
    switch (s.estado) {
      case 'nueva': return h > 24 ? 'Llamar YA: lleva más de un día esperando' : 'Llamar hoy y agendar su orientación' + ({ presencial: ' en la escuela', telefono: ' por teléfono', video: ' por videollamada' }[s.modalidad] || '');
      case 'contactada': return 'Cerrar día y hora de la orientación' + (h > 48 ? ' (hace ' + Math.round(h / 24) + ' días del último contacto)' : '');
      case 'cita': return s.cita ? 'Orientación el ' + new Date(s.cita.fecha + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }) + ' a las ' + s.cita.hora + ': recordárselo la víspera' : 'Poner día y hora de la orientación';
      case 'orientada': return h > 48 ? 'Seguimiento: ¿se decide? Llamar para resolver dudas de la matrícula' : 'Enviarle por WhatsApp el resumen de lo hablado y volver a llamar en 2 días';
      case 'matriculada': return 'Ya es alumno: darle la bienvenida y el acceso al campus';
      default: return 'Nada: no sigue. Revisar en la próxima convocatoria';
    }
  }
  function filaSol(s) {
    var t = temperatura(s), c = curso((s.intereses || [])[0]);
    return '<button class="sol" type="button" data-sol="' + s.id + '"><span class="temp ' + t + '" title="' + TEMP[t] + '"></span>' +
      '<span class="sol-n"><b>' + esc(s.nombre || 'Sin nombre') + '</b><small' + (s.estado === 'nueva' && Date.now() - new Date(s.creada) > 864e5 ? ' class="tarde" title="Más de 24 h sin contactar"' : '') + '>' + esc(s.telefono) + ' · ' + hace(s.creada) + '</small></span>' +
      '<span class="sol-p">' + esc(c ? c.corto : 'Sin formación decidida') + ' · ' + esc(MODO[s.modalidad] || 'Sin preferencia') + '<div class="chips">' + perfilTxt(s.perfil).map(function (p) { return '<span class="chip">' + esc(p) + '</span>'; }).join('') + '</div></span>' +
      '<span class="sol-f"><small>' + esc(s.origen) + '</small></span><span class="estado e-' + s.estado + '">' + esc(ENOMBRE[s.estado] || s.estado) + '</span></button>';
  }

  function vSolicitudes() {
    var l = I.solicitudes();
    var opc = function (arr, sel, todo) { return '<option value="">' + todo + '</option>' + arr.map(function (v) { var val = Array.isArray(v) ? v[0] : v, et = Array.isArray(v) ? v[1] : v; return '<option value="' + esc(val) + '"' + (sel === val ? ' selected' : '') + '>' + esc(et) + '</option>'; }).join(''); };
    var filtrada = l.filter(function (s) {
      var pf = s.perfil || {};
      if (filtros.estado === 'activas' && ['matriculada', 'descartada'].indexOf(s.estado) >= 0) return false;
      if (filtros.estado && filtros.estado !== 'activas' && s.estado !== filtros.estado) return false;
      if (filtros.modalidad && s.modalidad !== filtros.modalidad) return false;
      if (filtros.experiencia && pf.experiencia !== filtros.experiencia) return false;
      if (filtros.situacion && pf.situacion !== filtros.situacion) return false;
      if (filtros.procedencia && zona(pf.procedencia) !== filtros.procedencia) return false;
      if (filtros.curso && (s.intereses || []).indexOf(filtros.curso) < 0) return false;
      if (filtros.origen && s.origen !== filtros.origen) return false;
      if (filtros.q) { var h = I.norm([s.nombre, s.telefono, s.correo, pf.procedencia, s.mensaje, s.notas].join(' ')); if (h.indexOf(I.norm(filtros.q)) < 0) return false; }
      return true;
    }).sort(function (a, b) { return new Date(b.creada) - new Date(a.creada); });
    $('#vista').innerHTML = '<h1>Solicitudes</h1><p class="sub">Todo el que pide orientación desde la web, el test, el asistente o WhatsApp, con su perfil.</p>' + cintaDemo() +
      '<div class="filtros"><label class="oculto" for="fq">Buscar</label><input id="fq" type="search" placeholder="Buscar nombre, teléfono, ciudad…" value="' + esc(filtros.q) + '">' +
      '<label class="oculto" for="fe">Estado</label><select id="fe" data-f="estado">' + opc([['activas', 'En curso']].concat(ESTADOS), filtros.estado, 'Todas') + '</select>' +
      '<label class="oculto" for="fx">Experiencia</label><select id="fx" data-f="experiencia">' + opc(['Trabaja con animales', 'Estudios relacionados', 'Voluntariado o prácticas', 'Sin experiencia previa'], filtros.experiencia, 'Cualquier experiencia') + '</select>' +
      '<label class="oculto" for="fs">Situación</label><select id="fs" data-f="situacion">' + opc([['Estudia', 'Estudia'], ['Trabaja', 'Trabaja'], ['Estudia y trabaja', 'Estudia y trabaja'], ['Ni estudia ni trabaja', 'Busca empleo']], filtros.situacion, 'Estudia o trabaja') + '</select>' +
      '<label class="oculto" for="fp">De dónde</label><select id="fp" data-f="procedencia">' + opc(['Madrid y alrededores', 'Resto de España', 'Fuera de España', 'Sin decir'], filtros.procedencia, 'De cualquier sitio') + '</select>' +
      '<label class="oculto" for="fm">Modalidad</label><select id="fm" data-f="modalidad">' + opc([['presencial', 'En la escuela'], ['telefono', 'Por teléfono'], ['video', 'Videollamada']], filtros.modalidad, 'Cualquier modalidad') + '</select>' +
      '<label class="oculto" for="fc">Formación</label><select id="fc" data-f="curso">' + opc(F.cursos.map(function (c) { return [c.id, c.corto]; }), filtros.curso, 'Cualquier formación') + '</select>' +
      (filtros.origen ? '<span class="chip">Llegan por: ' + esc(filtros.origen) + '</span>' : '') + '<button class="btn peque" type="button" data-limpia>Quitar filtros</button><button class="btn peque" type="button" data-csv><svg class="ico" aria-hidden="true"><use href="#i-bajar"/></svg>Excel (CSV)</button><span class="total">' + filtrada.length + ' de ' + l.length + '</span></div>' +
      (filtrada.length ? '<div class="lista">' + filtrada.map(filaSol).join('') + '</div>' : '<p class="vacio">Ninguna solicitud con esos filtros.</p>');
    $('#fq').addEventListener('input', function () { filtros.q = this.value; var p = this.selectionStart; vSolicitudes(); var n = $('#fq'); n.focus(); n.setSelectionRange(p, p); });
  }
  document.addEventListener('change', function (e) { var f = e.target.dataset && e.target.dataset.f; if (f && vista === 'solicitudes') { filtros[f] = e.target.value; vSolicitudes(); } });

  function csv() {
    var cab = ['Fecha', 'Nombre', 'Teléfono', 'Correo', 'Estado', 'Modalidad', 'Franja', 'Experiencia', 'Situación', 'De dónde', 'Formación', 'Origen', 'Orientación', 'Notas'];
    var filas = I.solicitudes().map(function (s) {
      var pf = s.perfil || {};
      return [fecha(s.creada, true), s.nombre, s.telefono, s.correo, ENOMBRE[s.estado], MODO[s.modalidad] || '', s.franja, pf.experiencia, pf.situacion, pf.procedencia,
        (s.intereses || []).map(function (i) { var c = curso(i); return c ? c.corto : i; }).join(' / '), s.origen, s.cita ? s.cita.fecha + ' ' + s.cita.hora : '', s.notas];
    });
    var txt = '﻿' + [cab].concat(filas).map(function (f) { return f.map(function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = 'solicitudes-instintia.csv'; a.click();
  }

  /* ---------- Ficha de una solicitud ---------- */
  function abrirSol(id) {
    var s = I.solicitudes().find(function (x) { return x.id === id; }); if (!s) return;
    var pf = s.perfil || {}, t = temperatura(s);
    var cursosTxt = (s.intereses || []).map(function (i) { var c = curso(i); return c ? c.corto : i; }).join(', ') || 'Aún no lo sabe';
    var manana = new Date(); manana.setDate(manana.getDate() + 1);
    var guion = '<b>Para la llamada:</b> ' + esc(s.nombre.split(' ')[0]) + ' ' + (pf.experiencia ? '(' + esc(pf.experiencia.toLowerCase()) + ')' : '') + (pf.situacion ? ', ' + esc(pf.situacion.toLowerCase()) : '') + (pf.procedencia ? ', de ' + esc(pf.procedencia) : '') + '. ' +
      ((s.intereses || []).length ? 'Le interesa ' + esc(cursosTxt) + '. ' : 'No sabe qué formación: pregúntale con qué se ve trabajando. ') +
      (pf.situacion === 'Trabaja' || pf.situacion === 'Estudia y trabaja' ? 'Trabaja: ofrécele la modalidad semipresencial si la formación la tiene. ' : '') +
      (zona(pf.procedencia) === 'Resto de España' || zona(pf.procedencia) === 'Fuera de España' ? 'Vive lejos: cuéntale lo de «te recogemos» y la semipresencial. ' : '') +
      (pf.experiencia === 'Sin experiencia previa' ? 'Empieza de cero: tranquilízale, la mayoría no pide estudios previos.' : '');
    $('#cajon').innerHTML = '<div class="cajon-cab"><div><span class="estado e-' + s.estado + '">' + esc(ENOMBRE[s.estado]) + '</span> <span class="chip">' + TEMP[t] + '</span><h2>' + esc(s.nombre || 'Sin nombre') + '</h2><small style="color:var(--txt3)">' + esc(s.origen) + ' · ' + fecha(s.creada, true) + (s.ejemplo ? ' · ejemplo' : '') + '</small></div><button class="cerrar" type="button" data-cierra aria-label="Cerrar"><svg class="ico" aria-hidden="true"><use href="#i-cerrar"/></svg></button></div>' +
      '<div class="acciones"><a class="btn" href="tel:+' + telLimpio(s.telefono) + '"><svg class="ico" aria-hidden="true"><use href="#i-telefono"/></svg>Llamar</a><a class="btn wa" href="https://wa.me/' + telLimpio(s.telefono) + '?text=' + encodeURIComponent(waTexto(s)) + '" target="_blank" rel="noopener" data-wa><svg class="ico" aria-hidden="true"><use href="#i-wa"/></svg>' + (s.estado === 'cita' && s.cita ? 'Recordatorio por WhatsApp' : s.estado === 'orientada' ? 'Seguimiento por WhatsApp' : 'WhatsApp con mensaje') + '</a>' + (s.correo ? '<a class="btn" href="mailto:' + esc(s.correo) + '">Correo</a>' : '') + '</div>' +
      '<p class="paso-sig"><span>Siguiente paso</span>' + esc(siguientePaso(s)) + '</p><p class="guion">' + guion + '</p>' +
      '<dl class="datos"><dt>Teléfono</dt><dd>' + esc(s.telefono) + '</dd>' + (s.correo ? '<dt>Correo</dt><dd>' + esc(s.correo) + '</dd>' : '') +
      '<dt>Orientación</dt><dd>' + esc(MODO[s.modalidad] || 'Sin preferencia') + (s.franja ? ' · por la ' + esc(s.franja.toLowerCase()) : '') + '</dd><dt>Le interesa</dt><dd>' + esc(cursosTxt) + '</dd>' +
      '<dt>Experiencia</dt><dd>' + esc(pf.experiencia || '—') + '</dd><dt>Ahora mismo</dt><dd>' + esc(pf.situacion || '—') + '</dd><dt>De dónde</dt><dd>' + esc(pf.procedencia || '—') + '</dd>' +
      (s.mensaje ? '<dt>Su mensaje</dt><dd>' + esc(s.mensaje) + '</dd>' : '') + (s.resumen ? '<dt>Conversación</dt><dd>' + esc(s.resumen) + '</dd>' : '') + '</dl>' +
      '<div class="bloque-c"><h3>Estado</h3><div class="estados">' + ESTADOS.map(function (e) { return '<button type="button" data-estado="' + e[0] + '" aria-pressed="' + (s.estado === e[0]) + '">' + e[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="bloque-c"><h3>Orientación</h3>' + (s.cita ? '<p>📅 <b>' + esc(new Date(s.cita.fecha + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })) + '</b> a las <b>' + esc(s.cita.hora) + '</b> · ' + esc(MODO[s.cita.modalidad] || '') + '</p>' : '') +
      '<form class="cita-form" id="citaForm"><div class="campo"><label for="cF">Día</label><input id="cF" type="date" required value="' + (s.cita ? s.cita.fecha : manana.toISOString().slice(0, 10)) + '"></div><div class="campo"><label for="cH">Hora</label><input id="cH" type="time" required value="' + (s.cita ? s.cita.hora : (s.franja === 'Tarde' ? '17:00' : '11:00')) + '"></div>' +
      '<div class="campo"><label for="cM">Cómo</label><select id="cM">' + Object.keys(MODO).map(function (k) { return '<option value="' + k + '"' + ((s.cita ? s.cita.modalidad : s.modalidad) === k ? ' selected' : '') + '>' + MODO[k] + '</option>'; }).join('') + '</select></div><button class="btn oro" type="submit"><svg class="ico" aria-hidden="true"><use href="#i-cal"/></svg>' + (s.cita ? 'Cambiar' : 'Agendar') + '</button></form></div>' +
      '<div class="bloque-c"><h3>Notas internas</h3><textarea id="notas" placeholder="Qué habéis hablado, qué le frena, cuándo volver a llamar…">' + esc(s.notas) + '</textarea><p><button class="btn peque" type="button" data-notas>Guardar notas</button></p></div>' +
      '<div class="bloque-c"><h3>Historial</h3><ul class="historial">' + (s.historial || []).slice().reverse().map(function (h) { return '<li><time>' + fecha(h.fecha, true) + '</time>' + esc(h.txt) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="bloque-c"><button class="btn peque peligro" type="button" data-borra>Borrar esta solicitud (derecho de supresión)</button></div>';
    $('#cajon').dataset.id = s.id; $('#cajon').hidden = false; $('#velo').hidden = false;
    $('#cajon .cerrar').focus();
  }
  function cerrarCajon() { $('#cajon').hidden = true; $('#velo').hidden = true; pintar(); }
  $('#velo').addEventListener('click', cerrarCajon);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#cajon').hidden) cerrarCajon(); });
  $('#cajon').addEventListener('click', function (e) {
    var s = I.solicitudes().find(function (x) { return x.id === $('#cajon').dataset.id; }); if (!s) return;
    var b = e.target.closest('button, a');
    if (!b) return;
    if (b.hasAttribute('data-cierra')) return cerrarCajon();
    if (b.dataset.estado) { var antes = s.estado; s.estado = b.dataset.estado; guardarSol(s, 'Estado: ' + ENOMBRE[antes] + ' → ' + ENOMBRE[s.estado]); avisar('Estado guardado'); abrirSol(s.id); }
    if (b.hasAttribute('data-notas')) { s.notas = $('#notas').value.slice(0, 2000); guardarSol(s, 'Notas actualizadas'); avisar('Notas guardadas'); }
    if (b.hasAttribute('data-wa') && s.estado === 'nueva') { s.estado = 'contactada'; guardarSol(s, 'Contactada por WhatsApp desde el panel'); setTimeout(function () { abrirSol(s.id); }, 300); }
    if (b.hasAttribute('data-borra') && confirmarBorrado(b)) { I.guardarSolicitudes(I.solicitudes().filter(function (x) { return x.id !== s.id; })); avisar('Solicitud borrada'); cerrarCajon(); }
  });
  /* Borrar pide un segundo clic (sin ventanas del navegador). */
  function confirmarBorrado(b) { if (b.dataset.seguro) return true; b.dataset.seguro = '1'; b.textContent = 'Pulsa otra vez para borrar del todo'; return false; }
  $('#cajon').addEventListener('submit', function (e) {
    if (e.target.id !== 'citaForm') return;
    e.preventDefault();
    var s = I.solicitudes().find(function (x) { return x.id === $('#cajon').dataset.id; }); if (!s) return;
    s.cita = { fecha: $('#cF').value, hora: $('#cH').value, modalidad: $('#cM').value };
    if (['nueva', 'contactada'].indexOf(s.estado) >= 0) s.estado = 'cita';
    guardarSol(s, 'Orientación ' + MODO[s.cita.modalidad].toLowerCase() + ' el ' + s.cita.fecha + ' a las ' + s.cita.hora);
    avisar('Orientación agendada'); abrirSol(s.id);
  });

  /* ---------- Agenda ---------- */
  function vAgenda() {
    var hoy = new Date().toISOString().slice(0, 10);
    var l = I.solicitudes().filter(function (s) { return s.cita && s.estado === 'cita'; }).sort(function (a, b) { return (a.cita.fecha + a.cita.hora).localeCompare(b.cita.fecha + b.cita.hora); });
    var dias = {}; l.forEach(function (s) { (dias[s.cita.fecha] = dias[s.cita.fecha] || []).push(s); });
    $('#vista').innerHTML = '<h1>Agenda de orientación</h1><p class="sub">Las orientaciones agendadas. Al terminar, márcala como hecha o «no vino».</p>' +
      (l.length ? Object.keys(dias).map(function (d) {
        return '<section class="dia"><h2>' + (d === hoy ? 'Hoy · ' : d < hoy ? 'Pasada · ' : '') + esc(new Date(d + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })) + '</h2>' +
          dias[d].map(function (s) { var c = curso((s.intereses || [])[0]); return '<div class="cita"><time>' + esc(s.cita.hora) + '</time><div><b>' + esc(s.nombre) + '</b><small>' + esc(MODO[s.cita.modalidad]) + ' · ' + esc(c ? c.corto : 'Sin formación decidida') + ' · ' + esc(perfilTxt(s.perfil).join(' · ')) + '</small></div><div class="acciones" style="margin:0"><button class="btn peque" type="button" data-sol="' + s.id + '">Ficha</button><button class="btn peque oro" type="button" data-hecha="' + s.id + '">Hecha</button><button class="btn peque" type="button" data-novino="' + s.id + '">No vino</button></div></div>'; }).join('') + '</section>';
      }).join('') : '<p class="vacio">No hay orientaciones agendadas. Agenda una desde la ficha de una solicitud.</p>');
  }

  /* ---------- Convocatorias (salen en la web y en el asistente) ---------- */
  function vConvocatorias() {
    var conv = I.leer('convocatorias', {});
    $('#vista').innerHTML = '<h1>Convocatorias</h1><p class="sub">Fechas de inicio, plazo de inscripción y plazas. Lo que pongas aquí sale al momento en la web y en el asistente. Si lo dejas vacío, dicen «te lo confirmamos en la orientación».</p>' +
      '<table class="tabla"><thead><tr><th>Formación</th><th>Empieza</th><th>Inscripción hasta</th><th>Plazas libres</th><th>Estado</th></tr></thead><tbody>' +
      F.cursos.map(function (c) {
        var v = conv[c.id] || {};
        return '<tr data-c="' + c.id + '"><td class="nom"><b>' + esc(c.corto) + '</b><small>' + esc(F.bloques.find(function (b) { return b.id === c.bloque; }).corto) + '</small></td>' +
          '<td data-et="Empieza"><input aria-label="Empieza ' + esc(c.corto) + '" data-k="inicio" maxlength="40" placeholder="p. ej. 12 de enero" value="' + esc(v.inicio || '') + '"></td>' +
          '<td data-et="Inscripción hasta"><input aria-label="Inscripción hasta ' + esc(c.corto) + '" data-k="plazo" maxlength="40" placeholder="p. ej. 20 de diciembre" value="' + esc(v.plazo || '') + '"></td>' +
          '<td class="num" data-et="Plazas libres"><input aria-label="Plazas libres ' + esc(c.corto) + '" data-k="plazas" type="number" min="0" max="200" value="' + esc(v.plazas == null ? '' : v.plazas) + '"></td>' +
          '<td data-et="Estado"><select aria-label="Estado ' + esc(c.corto) + '" data-k="estado"><option value="">Sin publicar</option><option value="abierta"' + (v.estado === 'abierta' ? ' selected' : '') + '>Abierta</option><option value="cerrada"' + (v.estado === 'cerrada' ? ' selected' : '') + '>Cerrada</option></select></td></tr>';
      }).join('') + '</tbody></table><p class="sub" style="margin-top:12px">Con 5 plazas o menos, la web pone «Últimas plazas»; con 0, «Plazas completas».</p>';
  }
  document.addEventListener('change', function (e) {
    var tr = e.target.closest('tr[data-c]'); if (!tr || vista !== 'convocatorias') return;
    var conv = I.leer('convocatorias', {}), id = tr.dataset.c, v = conv[id] || {};
    v[e.target.dataset.k] = e.target.dataset.k === 'plazas' ? (e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value, 10) || 0)) : e.target.value.trim();
    if (!v.estado && (v.inicio || v.plazo)) { v.estado = 'abierta'; tr.querySelector('[data-k="estado"]').value = 'abierta'; }
    if (!v.inicio && !v.plazo && v.plazas === '' && !v.estado) delete conv[id]; else conv[id] = v;
    I.guardar('convocatorias', conv); avisar('Guardado: ya sale en la web');
  });

  /* ---------- Formaciones ---------- */
  function vFormaciones() {
    var vis = I.leer('cursos', {});
    $('#vista').innerHTML = '<h1>Formaciones</h1><p class="sub">Qué se enseña en la web y cuáles salen destacadas en la portada (hasta 3).</p><table class="tabla"><thead><tr><th>Formación</th><th>En la web</th><th>Destacada</th></tr></thead><tbody>' +
      F.cursos.map(function (c) {
        var v = vis[c.id] || {};
        return '<tr data-f="' + c.id + '"><td class="nom"><b>' + esc(c.nombre) + '</b><small>' + (c.horas ? c.horas + ' h · ' : '') + esc(c.modalidad) + '</small></td>' +
          '<td data-et="En la web"><label class="interruptor"><input type="checkbox" data-k="visible"' + (v.oculto ? '' : ' checked') + '> Se ve</label></td>' +
          '<td data-et="Destacada"><label class="interruptor"><input type="checkbox" data-k="destacado"' + ((typeof v.destacado === 'boolean' ? v.destacado : c.destacado) ? ' checked' : '') + '> Portada</label></td></tr>';
      }).join('') + '</tbody></table>';
  }
  document.addEventListener('change', function (e) {
    var tr = e.target.closest('tr[data-f]'); if (!tr || vista !== 'formaciones') return;
    var vis = I.leer('cursos', {}), v = vis[tr.dataset.f] || {};
    if (e.target.dataset.k === 'destacado' && e.target.checked) {
      var yaDest = F.cursos.filter(function (c) { var x = vis[c.id] || {}; return c.id !== tr.dataset.f && (typeof x.destacado === 'boolean' ? x.destacado : c.destacado); }).length;
      if (yaDest >= 3) { e.target.checked = false; avisar('Como mucho 3 en la portada: quita otra antes'); return; }
    }
    if (e.target.dataset.k === 'visible') v.oculto = !e.target.checked; else v.destacado = e.target.checked;
    vis[tr.dataset.f] = v; I.guardar('cursos', vis); avisar('Guardado: ya sale en la web');
  });

  /* ---------- Preguntas que el asistente no supo contestar ---------- */
  function vPreguntas() {
    var l = I.sinRespuesta(), ap = I.leer('aprendidas', []);
    $('#vista').innerHTML = '<h1>Preguntas sin respuesta</h1><p class="sub">Lo que preguntaron en la web y el asistente no sabía. Escribe la respuesta y la usará desde ya.</p>' +
      (l.length ? l.map(function (p) { return '<div class="preg" data-p="' + p.id + '"><q>' + esc(p.texto) + '</q><small>' + p.veces + (p.veces > 1 ? ' veces' : ' vez') + ' · ' + hace(p.ultima) + '</small><label class="oculto" for="r' + p.id + '">Respuesta</label><textarea id="r' + p.id + '" placeholder="Respuesta que dará el asistente…"></textarea><div class="preg-acc"><button class="btn peque oro" type="button" data-ensena>Enseñar respuesta</button><button class="btn peque" type="button" data-descarta>Descartar</button></div></div>'; }).join('') : '<p class="vacio">Ninguna pregunta pendiente.</p>') +
      (ap.length ? '<h2 style="font:400 28px/1 var(--fT);margin:28px 0 12px">Respuestas enseñadas</h2>' + ap.map(function (a, i) { return '<div class="preg"><q>' + esc(a.pregunta) + '</q><span>' + esc(a.respuesta) + '</span><div class="preg-acc"><button class="btn peque" type="button" data-olvida="' + i + '">Quitar</button></div></div>'; }).join('') : '');
  }

  /* ---------- Ajustes ---------- */
  function vAjustes() {
    var aj = I.leer('ajustes', {});
    $('#vista').innerHTML = '<h1>Ajustes</h1><p class="sub">Textos de la web que cambian a menudo.</p><form class="ajustes" id="ajForm">' +
      '<div class="campo"><label for="aAn">Barra de aviso (arriba de la web)</label><input id="aAn" maxlength="140" value="' + esc(aj.anuncio || F.anuncio) + '"></div>' +
      '<div class="campo"><label for="aHo">Horario del equipo de orientación</label><input id="aHo" maxlength="140" aria-describedby="aHoAyuda" value="' + esc(aj.horarioOrientacion || F.horarioOrientacion) + '"><small id="aHoAyuda">Escríbelo así: «De lunes a viernes, de 10:00 a 14:00 y de 16:00 a 19:00». Con ese formato la web enseña «Orientadores disponibles ahora» o cuándo atendéis.</small><span id="aHoVer"></span></div>' +
      '<p><button class="btn oro" type="submit">Guardar</button></p></form>' +
      '<div class="bloque-c" style="max-width:640px"><h3>Datos de demostración</h3><p class="sub">Vuelve a cargar las solicitudes de ejemplo o empieza de cero en este navegador.</p><div class="acciones"><button class="btn peque" type="button" data-resiembra>Cargar ejemplos otra vez</button><button class="btn peque peligro" type="button" data-vacia>Borrar todo lo de este navegador</button></div></div>';
    verHorario();
  }
  /* Vista previa del horario: lo que enseñará la web con ese texto. */
  function verHorario() {
    var n = document.getElementById('aHoVer'); if (!n) return;
    var e = I.horarioEstado({ horarioOrientacion: $('#aHo').value });
    n.className = 'hor-ver' + (e ? (e.abierto ? ' si' : '') : ' no');
    n.textContent = e ? 'Así se verá ahora en la web: «' + e.texto + '»' : 'No entiendo este formato: la web no enseñará si estáis disponibles (el horario sí sale tal cual).';
  }
  document.addEventListener('input', function (e) { if (e.target.id === 'aHo') verHorario(); });

  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'ajForm') return;
    e.preventDefault();
    I.guardar('ajustes', { anuncio: $('#aAn').value.trim(), horarioOrientacion: $('#aHo').value.trim() }); avisar('Guardado: ya sale en la web');
  });

  /* ---------- Clics generales de la vista ---------- */
  $('#vista').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sol) return abrirSol(b.dataset.sol);
    if (b.dataset.ir) { vista = b.dataset.ir; return pintar(); }
    if (b.dataset.filtra) {
      filtros = { q: '', estado: '', modalidad: '', experiencia: '', situacion: '', procedencia: '', curso: '', origen: '' };
      if (b.dataset.filtra === 'cursoNombre') { var c = F.cursos.find(function (x) { return x.corto === b.dataset.valor; }); filtros.curso = c ? c.id : ''; } else filtros[b.dataset.filtra] = b.dataset.valor;
      vista = 'solicitudes'; return pintar();
    }
    if (b.hasAttribute('data-limpia')) { filtros = { q: '', estado: 'activas', modalidad: '', experiencia: '', situacion: '', procedencia: '', curso: '', origen: '' }; return vSolicitudes(); }
    if (b.hasAttribute('data-csv')) return csv();
    if (b.hasAttribute('data-borra-ejemplos')) { I.guardarSolicitudes(I.solicitudes().filter(function (s) { return !s.ejemplo; })); return pintar(); }
    if (b.dataset.hecha || b.dataset.novino) {
      var id = b.dataset.hecha || b.dataset.novino, s = I.solicitudes().find(function (x) { return x.id === id; });
      if (s) { if (b.dataset.hecha) { s.estado = 'orientada'; guardarSol(s, 'Orientación hecha'); } else { s.estado = 'contactada'; guardarSol(s, 'No vino a la orientación: volver a llamar'); } avisar('Guardado'); pintar(); }
      return;
    }
    var p = b.closest('[data-p]');
    if (p && b.hasAttribute('data-ensena')) {
      var r = p.querySelector('textarea').value.trim(); if (r.length < 3) { p.querySelector('textarea').focus(); return; }
      var pr = I.sinRespuesta().find(function (x) { return x.id === p.dataset.p; });
      I.guardar('aprendidas', I.leer('aprendidas', []).concat([{ pregunta: pr.texto.replace(/^Buscador: /, ''), respuesta: r.slice(0, 600) }]));
      I.guardar('sinRespuesta', I.sinRespuesta().filter(function (x) { return x.id !== p.dataset.p; }));
      avisar('El asistente ya lo sabe'); return pintar();
    }
    if (p && b.hasAttribute('data-descarta')) { I.guardar('sinRespuesta', I.sinRespuesta().filter(function (x) { return x.id !== p.dataset.p; })); return pintar(); }
    if (b.dataset.olvida) { var ap = I.leer('aprendidas', []); ap.splice(Number(b.dataset.olvida), 1); I.guardar('aprendidas', ap); return pintar(); }
    if (b.hasAttribute('data-resiembra')) { I.guardar('sembrado', false); I.guardarSolicitudes(I.solicitudes().filter(function (s) { return !s.ejemplo; })); sembrar(); avisar('Ejemplos cargados'); return pintar(); }
    if (b.hasAttribute('data-vacia') && confirmarBorrado(b)) {
      Object.keys(localStorage).filter(function (k) { return k.indexOf('instintia:') === 0; }).forEach(function (k) { localStorage.removeItem(k); });
      I.guardar('sembrado', true); avisar('Todo borrado'); return pintar();
    }
  });

  if (sessionStorage.getItem('instintia:panel') === '1') abrirApp();
})();
