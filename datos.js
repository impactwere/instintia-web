/* Datos compartidos entre la web, el asistente y el panel.
   DEMOSTRACIÓN: se guardan en este navegador (localStorage), así la web y el panel abiertos en el mismo
   navegador se ven en vivo. Para usarlo de verdad, estas mismas funciones se conectan a un servidor
   (Supabase, como en la web de Kebab San Roque) sin tocar el resto del código. */
(function () {
  'use strict';
  var P = 'instintia:';
  var BASE = window.INSTINTIA_FICHA;

  function leer(k, def) {
    try { var v = localStorage.getItem(P + k); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  }
  function guardar(k, v) {
    try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { /* almacenamiento lleno o bloqueado */ }
    try { window.dispatchEvent(new CustomEvent('instintia:cambio', { detail: k })); } catch (e) { /* navegador antiguo */ }
  }
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ@.+ ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /** La ficha vigente: la base + lo que la escuela ha cambiado en el panel. */
  function ficha() {
    var f = JSON.parse(JSON.stringify(BASE));
    var aj = leer('ajustes', {});
    ['anuncio', 'horarioOrientacion'].forEach(function (k) { if (aj[k]) f[k] = aj[k]; });
    if (aj.horarioOrientacion) f.horarioProvisional = false;
    f.convocatorias = leer('convocatorias', {});
    var vis = leer('cursos', {});
    f.cursos.forEach(function (c) {
      var v = vis[c.id] || {};
      if (v.oculto) c.oculto = true;
      if (typeof v.destacado === 'boolean') c.destacado = v.destacado;
      if (v.resumen) c.resumen = v.resumen;
    });
    f.cursosVisibles = f.cursos.filter(function (c) { return !c.oculto; });
    f.aprendidas = leer('aprendidas', []);
    return f;
  }

  /** Estado de la convocatoria de un curso, ya listo para enseñar. */
  function convocatoria(f, cursoId) {
    var c = (f.convocatorias || {})[cursoId];
    if (!c || (!c.inicio && !c.estado)) return { hay: false, estado: 'consultar', texto: 'Fechas y plazas: te las confirmamos en la orientación' };
    var partes = [];
    if (c.inicio) partes.push('Empieza ' + c.inicio);
    if (c.plazo) partes.push('inscripción hasta ' + c.plazo);
    var estado = c.estado || 'abierta';
    var plazas = c.plazas === '' || c.plazas == null ? null : Number(c.plazas);
    if (plazas === 0) estado = 'completa';
    else if (plazas !== null && plazas <= 5 && estado === 'abierta') estado = 'ultimas';
    var etiqueta = { abierta: 'Inscripción abierta', ultimas: plazas ? 'Últimas ' + plazas + ' plazas' : 'Últimas plazas', completa: 'Plazas completas', cerrada: 'Inscripción cerrada' }[estado] || 'Inscripción abierta';
    return { hay: true, estado: estado, plazas: plazas, inicio: c.inicio || '', plazo: c.plazo || '', etiqueta: etiqueta, texto: partes.join(' · ') || etiqueta };
  }

  function solicitudes() { return leer('solicitudes', []); }
  /** Guarda una solicitud de orientación (formulario, test o asistente). Si ese teléfono ya pidió, la actualiza. */
  function nuevaSolicitud(s) {
    var lista = solicitudes();
    var tel = String(s.telefono || '').replace(/\D/g, '').slice(-9);
    var previa = tel && lista.find(function (x) { return String(x.telefono || '').replace(/\D/g, '').slice(-9) === tel && x.estado !== 'matriculada' && x.estado !== 'descartada'; });
    var ahora = new Date().toISOString();
    if (previa) {
      ['nombre', 'correo', 'modalidad', 'franja', 'mensaje'].forEach(function (k) { if (s[k]) previa[k] = s[k]; });
      previa.perfil = previa.perfil || {}; Object.keys(s.perfil || {}).forEach(function (k) { if (s.perfil[k]) previa.perfil[k] = s.perfil[k]; });
      previa.intereses = Array.from(new Set((previa.intereses || []).concat(s.intereses || [])));
      previa.historial = (previa.historial || []).concat([{ fecha: ahora, txt: 'Ha vuelto a pedir orientación desde ' + (s.origen || 'la web') }]);
      previa.actualizada = ahora;
      guardar('solicitudes', lista);
      return previa;
    }
    var n = {
      id: id(), creada: ahora, actualizada: ahora, estado: 'nueva', origen: s.origen || 'Formulario de la web',
      nombre: s.nombre || '', telefono: s.telefono || '', correo: s.correo || '', modalidad: s.modalidad || '',
      franja: s.franja || '', intereses: s.intereses || [], estudios: s.estudios || '', mensaje: s.mensaje || '',
      perfil: s.perfil || {}, resumen: s.resumen || '', notas: '', cita: null, historial: [{ fecha: ahora, txt: 'Pide orientación desde ' + (s.origen || 'la web') }]
    };
    lista.unshift(n);
    guardar('solicitudes', lista);
    return n;
  }
  function guardarSolicitudes(l) { guardar('solicitudes', l); }

  function sinRespuesta() { return leer('sinRespuesta', []); }
  function anotarSinRespuesta(texto) {
    var l = sinRespuesta();
    var n = norm(texto);
    var ya = l.find(function (x) { return norm(x.texto) === n; });
    if (ya) { ya.veces = (ya.veces || 1) + 1; ya.ultima = new Date().toISOString(); } else l.unshift({ id: id(), texto: String(texto).slice(0, 300), veces: 1, ultima: new Date().toISOString() });
    guardar('sinRespuesta', l.slice(0, 200));
  }

  function urlWhatsApp(f, texto) { return 'https://wa.me/' + f.contacto.whatsapp + '?text=' + encodeURIComponent(texto); }


  /** ¿Atiende ahora el equipo de orientación? Lo saca del propio texto del horario (el que se cambia en el panel), en hora de
   *  Madrid. Si el texto no se entiende, devuelve null y no se enseña nada (mejor callar que equivocarse). */
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function horarioEstado(f, ahora) {
    var sinTilde = function (x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    var t = sinTilde(f.horarioOrientacion), m = t.match(/(lunes|martes|miercoles|jueves|viernes|sabado|domingo) a (lunes|martes|miercoles|jueves|viernes|sabado|domingo)/);
    var tramos = [], r, re = /(\d{1,2})[:.](\d{2}) a (\d{1,2})[:.](\d{2})/g;
    while ((r = re.exec(t))) tramos.push([+r[1] * 60 + +r[2], +r[3] * 60 + +r[4]]);
    if (!m || !tramos.length) return null;
    var nd = DIAS.map(sinTilde), d1 = nd.indexOf(m[1]), d2 = nd.indexOf(m[2]);
    var abreDia = function (d) { return d1 <= d2 ? d >= d1 && d <= d2 : d >= d1 || d <= d2; };
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
      .formatToParts(ahora || new Date()).forEach(function (x) { p[x.type] = x.value; });
    var dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), min = (+p.hour % 24) * 60 + +p.minute;
    if (abreDia(dia) && tramos.some(function (x) { return min >= x[0] && min < x[1]; })) return { abierto: true, texto: 'Orientadores disponibles ahora' };
    var hh = function (x) { return Math.floor(x / 60) + ':' + ('0' + x % 60).slice(-2); };
    for (var i = 0; i < 8; i++) {
      var d = (dia + i) % 7; if (!abreDia(d)) continue;
      var sig = tramos.find(function (x) { return i > 0 || x[0] > min; });
      if (sig) return { abierto: false, texto: 'Te atendemos ' + (i === 0 ? 'hoy' : i === 1 ? 'mañana' : 'el ' + DIAS[d]) + ' desde las ' + hh(sig[0]) + '; déjanos tus datos y te llamamos' };
    }
    return null;
  }

  window.Instintia = {
    leer: leer, guardar: guardar, id: id, norm: norm, esc: esc, ficha: ficha, convocatoria: convocatoria,
    solicitudes: solicitudes, nuevaSolicitud: nuevaSolicitud, guardarSolicitudes: guardarSolicitudes,
    sinRespuesta: sinRespuesta, anotarSinRespuesta: anotarSinRespuesta, urlWhatsApp: urlWhatsApp, horarioEstado: horarioEstado
  };

  /* Cambios hechos en otra pestaña (el panel) llegan a esta como el mismo evento. */
  window.addEventListener('storage', function (e) {
    if (e.key && e.key.indexOf(P) === 0) window.dispatchEvent(new CustomEvent('instintia:cambio', { detail: e.key.slice(P.length) }));
  });
})();
