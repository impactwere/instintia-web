/* Asistente de orientación de Instintia (en el navegador, sin IA externa).
   Objetivo: resolver la duda y llevar SIEMPRE a la orientación gratuita (dejar el contacto).
   Reglas de la memoria del equipo que aplica: nunca inventa fechas, plazas ni precios (P03/P04), contesta todas
   las preguntas del mensaje (P05), recuerda el curso del que se habla (P08), no vuelve a pedir datos ya dados (P09),
   una pregunta a mitad de la toma de datos no la rompe (P10), «atrás» / «cancelar» siempre funcionan (P11),
   y un animal herido va primero al 112 (P01). El motor (crearMotor) es puro: se prueba en Node con pruebas/asistente.mjs. */
(function (raiz) {
  'use strict';

  function crearMotor(I) {
    var esc = I.esc, norm = I.norm;
    var has = function (t, re) { return re.test(t); };

    function cursoEn(F, t) {
      var mejor = null, pm = 0;
      F.cursosVisibles.forEach(function (c) {
        var p = 0;
        c.claves.forEach(function (k) { var n = norm(k); if ((' ' + t + ' ').indexOf(' ' + n + ' ') >= 0 || (n.length > 5 && t.indexOf(n) >= 0)) p = Math.max(p, n.length); });
        if (p > pm) { pm = p; mejor = c; }
      });
      return mejor;
    }
    function cursosDeTipo(F, t) {
      if (has(t, /\boficial(es)?\b/) && has(t, /\b(cursos|formaciones|titulaciones|cuales|que)\b/)) return 'oficial';
      if (has(t, /\bprogramas? superior(es)?\b/)) return 'superior';
      if (has(t, /\bespecializacion(es)?\b/)) return 'especial';
      if (has(t, /\binternacional(es)?\b|\bextranjero\b/)) return 'internacional';
      return '';
    }
    var MODOS = {
      presencial: /\b(presencial|en persona|en la escuela|ir a la escuela|ir a veros|pasarme|visitar)\b/,
      video: /\b(videollamada|video llamada|por video|zoom|meet|teams|videoconferencia)\b/,
      telefono: /\b(telefono|llamada|llamadme|llamame|que me llam\w*|me llam(ais|eis|en)|telefonica\w*|por tlf|tlf)\b/
    };
    function modoEn(t) {
      if (/\b(me llamo|llamo [a-z])/.test(t) && !/\bque me llam/.test(t)) {
        var sin = t.replace(/\bme llamo [a-zñ]+( [a-zñ]+)?/, '');
        return Object.keys(MODOS).find(function (k) { return MODOS[k].test(sin); }) || '';
      }
      return Object.keys(MODOS).find(function (k) { return MODOS[k].test(t); }) || '';
    }
    function telEn(txt) { var m = String(txt).replace(/[\s.-]/g, '').match(/(\+?34)?([6789]\d{8})\b/); return m ? m[2].replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : ''; }
    function nombreEn(txt) {
      var m = String(txt).match(/\b(?:me llamo|soy|mi nombre es)\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}(?:\s+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,})?)/i);
      if (!m) return '';
      var n = m[1].trim();
      if (/^(de|un|una|alumn|estudiante|veterinari|biolog|tecnic|nuevo|nueva|el|la|muy|bachiller|mayor|menor)/i.test(n)) return '';
      return mayus(n);
    }
    function mayus(n) { return n.toLowerCase().split(/\s+/).map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' '); }
    var MNOMBRE = { presencial: 'presencial, en la escuela', telefono: 'por teléfono', video: 'por videollamada' };
    function modoTxt(m) { return MNOMBRE[m] || ''; }

    /* ---------- Respuestas de información (solo lo que consta en la ficha) ---------- */
    function convTexto(F, c) {
      var v = I.convocatoria(F, c.id);
      if (!v.hay) return null;
      var p = [];
      if (v.inicio) p.push('empieza <b>' + esc(v.inicio) + '</b>');
      if (v.plazo) p.push('inscripción hasta <b>' + esc(v.plazo) + '</b>');
      p.push(esc(v.etiqueta.toLowerCase()));
      return '<b>' + esc(c.corto) + '</b>: ' + p.join(' · ') + '.';
    }
    function conConvocatoria(F) { return F.cursosVisibles.filter(function (c) { return I.convocatoria(F, c.id).hay; }); }

    var INTENCIONES = [
      { id: 'herido', re: /\b(animal|pajaro|ave|cria|zorro|erizo|corzo|jabali|lechuza|buho|cigüeña|cigueña)\b.*\b(herid\w*|atropellad\w*|abandonad\w*|tirad\w*|sangr\w*)\b|\b(he encontrado|me he encontrado)\b.*\b(herid\w*|cria)\b/ },
      { id: 'alumno', re: /\b(ya soy alumn[oa]|soy alumn[oa]|mis notas|mi nota|mis practicas|mi tutor[a]?|baja del curso|darme de baja|devolucion|reembolso)\b/ },
      { id: 'humano', re: /\b(hablar con (una persona|alguien|un humano|orientacion|vosotros)|persona real|que me llamen|llamadme|llamame|atencion humana)\b/ },
      { id: 'orientar', re: /\b(orientacion|orientarme|orientadme|orientais|asesoramiento|asesorarme|pedir cita|una cita|reservar|reservame|apuntarme|inscribirme|matricularme|que me orienten)\b/ },
      { id: 'inicio', re: /\b(cuando (empieza|empiezan|comienza|comienzan|arranca|es el proximo|sale)|fecha(s)? de inicio|inicio|proxima convocatoria|convocatoria(s)?|cuando hay|que fechas|fechas)\b/ },
      { id: 'plazas', re: /\b(plaza(s)?|queda(n)? sitio|hay sitio|esta lleno|completo|cupo)\b/ },
      { id: 'plazo', re: /\b(plazo|hasta cuando|fecha limite|cuando cierra|matricula|inscripcion)\b/ },
      { id: 'precio', re: /\b(precio(s)?|cuesta|cuestan|vale|valen|coste|cuanto es|pagar|financia\w*|plazos de pago|beca(s)?|barato|caro|€|euros)\b/ },
      { id: 'duracion', re: /\b(cuanto dura|duracion|dura|horas|meses|semanas)\b/ },
      { id: 'practicas', re: /\b(practica(s)?|contacto con animales|con animales de verdad|zoo|zoologico|centros)\b/ },
      { id: 'oficial', re: /\b(oficial(es)?|homologad\w*|validez|titulo|titulacion|certificado)\b/ },
      { id: 'requisitos', re: /\b(requisito(s)?|necesito (estudios|el bachiller|experiencia|algo)|estudios previos|sin estudios|sin experiencia|bachiller|eso|edad|mayor de edad|anos tengo|tengo \d+ anos)\b/ },
      { id: 'modalidad', re: /\b(online|a distancia|semipresencial|presencial(es)?|desde casa|clases grabadas|vivo (lejos|fuera)|soy de fuera)\b/ },
      { id: 'sede', re: /\b(donde (estais|esta|se dan|se hace|es)|direccion|ubicacion|como llego|alcala|madrid|recog\w*)\b/ },
      { id: 'empleo', re: /\b(trabajo|empleo|salida(s)?|contrat\w*|bolsa|sueldo|cobrar|futuro)\b/ },
      { id: 'horario', re: /\b(horario|a que hora|abris|abierto|cuando os llamo)\b/ },
      { id: 'campus', re: /\b(campus|plataforma|aula virtual)\b/ },
      { id: 'catalogo', re: /\b(que (cursos|formaciones|estudios)|cursos (teneis|hay|ofreceis)|formaciones (teneis|hay)|catalogo|que puedo estudiar|que ofreceis|todos los cursos|lista de cursos)\b/ },
      { id: 'vocacion', re: /\b(trabajar con animales|me encantan los animales|amo los animales|me gustan los animales|no se que estudiar|no se que hacer|dudo|perdid[oa]|cambiar de profesion|reorientar)\b/ },
      { id: 'gracias', re: /^(muchas )?gracias\b|\bgracias\b/ },
      { id: 'adios', re: /^(adios|hasta luego|chao|nos vemos|bye)\b/ },
      { id: 'saludo', re: /^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|ey|holi)\b/ }
    ];

    function intenciones(t) { return INTENCIONES.filter(function (x) { return x.re.test(t); }).map(function (x) { return x.id; }); }

    function aprendida(F, t) {
      var pal = t.split(' ').filter(function (w) { return w.length > 3; });
      if (!pal.length) return null;
      var mejor = null, pm = 0;
      (F.aprendidas || []).forEach(function (a) {
        var q = norm(a.pregunta).split(' ').filter(function (w) { return w.length > 3; });
        if (!q.length) return;
        var comun = q.filter(function (w) { return pal.indexOf(w) >= 0; }).length / Math.max(q.length, pal.length);
        if (comun > pm) { pm = comun; mejor = a; }
      });
      return pm >= 0.6 ? mejor : null;
    }

    function info(F, id, st, t) {
      var c = cursoEn(F, t) || (/\b(ese|esa|este|esta|el curso|ese curso|lo|la formacion|y cuanto|y cuando)\b/.test(t) || t.split(' ').length <= 4 ? st.curso : null);
      var ct = F.contacto;
      switch (id) {
        case 'inicio': case 'plazas': case 'plazo': {
          if (c) {
            var x = convTexto(F, c);
            if (x) return x + ' Las plazas son limitadas: en la orientación te la podemos reservar.';
            return 'De <b>' + esc(c.corto) + '</b> las fechas de inicio, las plazas que quedan y el plazo de inscripción te los confirma el equipo de orientación al momento (cambian según la modalidad y las prácticas).';
          }
          var con = conConvocatoria(F).slice(0, 4);
          if (con.length) return 'Ahora mismo:<br>' + con.map(function (k) { return '• ' + convTexto(F, k); }).join('<br>') + '<br>Del resto de formaciones te damos fechas y plazas en la orientación.';
          return 'Cada formación abre sus convocatorias durante el año, y las plazas son limitadas porque las prácticas son con animales y en centros reales. <b>Fechas, plazas y plazo te los confirma el equipo de orientación</b> en una llamada o videollamada gratuita. ¿Qué formación te interesa?';
        }
        case 'precio':
          return 'El precio depende de la formación' + (c ? ' (' + esc(c.corto) + ')' : '') + ' y de la modalidad, y prefiero no darte una cifra que no sea la buena: en la <b>orientación gratuita</b> te lo explican con calma, junto con las formas de pago.';
        case 'duracion':
          if (c) return '<b>' + esc(c.corto) + '</b>: ' + esc(c.duracion) + (c.horas ? ' (' + c.horas + ' horas).' : '');
          return 'Depende de la formación: los programas superiores son de 700 horas (unos 5-6 meses de clases y de 1 a 3 meses de prácticas), Herpetología 350 h, AGAN0312 500 h, ATV 660 h y Bienestar en el transporte, 20 h en una semana. ¿Cuál te interesa?';
        case 'practicas':
          return '<b>Todas las formaciones incluyen prácticas presenciales en centros reales</b> (zoológicos, acuarios, centros de recuperación y proyectos de conservación), y estás en contacto con animales desde el primer día. También hay convenios de prácticas internacionales.';
        case 'oficial':
          if (c) return c.oficial ? '<b>' + esc(c.corto) + '</b> es oficial: ' + esc(c.oficial.toLowerCase()) + ' (' + esc(c.codigo) + '), con validez en toda España.' : '<b>' + esc(c.corto) + '</b> es una titulación propia: ' + esc(c.titulo);
          return 'Cinco formaciones son oficiales, con validez en toda España: Cuidados de animales salvajes (AGAN0312), ATV (AGA488_3), Instructor de perros de asistencia (FPE nivel III), Educación ambiental + rastreo (FPE) y Bienestar en el transporte (AGAN001PO). El resto son titulaciones propias avaladas por entidades como Chelonia, la AEA o Faunia.';
        case 'requisitos':
          if (c && c.id === 'perros') return 'Instructor de perros de asistencia pide Bachiller, un certificado de profesionalidad de nivel 3 o equivalente.';
          return 'Las FPE de nivel III piden Bachiller o equivalente. El resto <b>no pide conocimientos previos</b>: siempre hay una entrevista de orientación para ver tu perfil y recomendarte por dónde empezar.';
        case 'modalidad':
          if (c) return '<b>' + esc(c.corto) + '</b>: ' + esc(c.modalidad) + '. Las prácticas siempre son presenciales, en centros reales.';
          return 'Las clases son presenciales y varias formaciones tienen modalidad <b>semipresencial</b>. Las prácticas siempre son presenciales. Si vives lejos, cuéntanoslo en la orientación (puede ser por videollamada) y vemos cómo encajarlo.';
        case 'sede':
          return 'La escuela está en <b>' + esc(ct.direccion) + ', ' + esc(ct.ciudad) + '</b>. Las prácticas se hacen en centros de toda España, y si hace falta, te recogemos para que puedas venir. <a href="' + esc(ct.mapa) + '" target="_blank" rel="noopener">Ver en el mapa</a>';
        case 'empleo':
          return 'Al estudiar con nosotros entras en la <b>bolsa de empleo inter-centros</b>, con empresas de toda España y de fuera. La contratación depende de tu experiencia, tus prácticas y lo que pida cada centro: en la orientación te contamos, con honestidad, qué perfiles se buscan de verdad.';
        case 'horario':
          return 'El equipo de orientación atiende ' + esc(F.horarioOrientacion.charAt(0).toLowerCase() + F.horarioOrientacion.slice(1)) + '.' + (function () { var e = I.horarioEstado && I.horarioEstado(F); return e ? ' <b>' + esc(e.abierto ? 'Ahora mismo hay orientadores disponibles.' : e.texto.split(';')[0] + '.') + '</b>' : ''; })() + ' Yo estoy aquí siempre: si me dejas tu contacto, te llaman ellos.';
        case 'campus':
          return 'Si ya eres alumno, el campus está en <a href="' + esc(ct.campus) + '" target="_blank" rel="noopener">campus.instintia.es</a>.';
        case 'catalogo': {
          var tipo = cursosDeTipo(F, t);
          var bl = F.bloques.filter(function (b) { return !tipo || b.id === tipo; });
          return bl.map(function (b) { return '<b>' + esc(b.nombre) + '</b>: ' + F.cursosVisibles.filter(function (k) { return k.bloque === b.id; }).map(function (k) { return esc(k.corto); }).join(', ') + '.'; }).join('<br>') + '<br>¿Con qué te ves trabajando? Te digo cuál encaja.';
        }
        case 'vocacion':
          return '¡Es el mejor punto de partida! Para recomendarte bien, dime: ¿te ves más en un <b>zoo o centro de fauna</b>, en <b>clínica y recuperación</b>, en <b>acuarios</b>, en el <b>campo y la conservación</b> o con <b>reptiles</b>? Y si aún no lo sabes, para eso está la orientación gratuita.';
      }
      return '';
    }

    function tarjeta(c) {
      return '<div class="m-curso">' + (c.foto ? '<img src="img/' + c.foto + '.webp" alt="" width="64" height="48" loading="lazy">' : '<div class="sin-foto" aria-hidden="true"></div>') +
        '<div><b>' + esc(c.corto) + '</b><small>' + (c.horas ? c.horas + ' h · ' : '') + esc(c.modalidad) + '</small><button type="button" data-ficha="' + c.id + '">Ver qué incluye</button></div></div>';
    }

    var SUG_INICIO = ['Quiero orientación gratis', '¿Cuándo empieza el próximo curso?', '¿Quedan plazas?', '¿Qué cursos tenéis?', 'Quiero trabajar con animales', '¿Hay prácticas?'];
    var SUG_ORIENTA = [{ t: 'Sí, que me llaméis', v: '__orienta:telefono' }, { t: 'Por videollamada', v: '__orienta:video' }, { t: 'En la escuela', v: '__orienta:presencial' }];

    function saludo(F) {
      return { m: ['¡Hola! 👋 Soy el asistente de orientación de <b>Instintia</b>, la escuela de fauna salvaje.', 'Te ayudo a elegir formación y te cuento inicios, plazas, prácticas y titulaciones. ¿Qué te gustaría hacer con animales?'], s: SUG_INICIO };
    }

    /* ---------- Toma de datos para la orientación ---------- */
    var PERFIL = {
      experiencia: { q: 'Para orientarte bien, tres preguntas rápidas 🙂 ¿Tienes <b>experiencia o formación previa</b> con animales?',
        ops: [['Trabajo con animales', 'Trabaja con animales'], ['Tengo estudios relacionados', 'Estudios relacionados'], ['Voluntariado o prácticas', 'Voluntariado o prácticas'], ['Nada todavía', 'Sin experiencia previa']] },
      situacion: { q: '¿Y ahora mismo <b>estudias o trabajas</b>?',
        ops: [['Estudio', 'Estudia'], ['Trabajo', 'Trabaja'], ['Las dos cosas', 'Estudia y trabaja'], ['Ninguna, busco empleo', 'Ni estudia ni trabaja']] },
      procedencia: { q: '¿<b>Desde dónde</b> nos escribes? (ciudad o provincia)',
        ops: [['Comunidad de Madrid', 'Comunidad de Madrid'], ['Otra provincia', 'Otra provincia'], ['Fuera de España', 'Fuera de España']] }
    };
    function perfilEn(t, raw) {
      var r = {};
      if (/\b(trabajo (en|con) (un |una )?(zoo|clinica|veterinari\w*|acuario|protectora|centro|animales|granja|refugio)|soy (auxiliar|veterinari\w*|cuidador\w*|adiestrador\w*|atv|tecnico veterinario))\b/.test(t)) r.experiencia = 'Trabaja con animales';
      else if (/\b(estudi\w* (biologia|veterinaria|ambientales|ciencias|zoologia)|soy (biolog[oa]|licenciad[oa]|graduad[oa])|tengo (el |un )?(grado|titulo|ciclo|fp) (de|en))\b/.test(t)) r.experiencia = 'Estudios relacionados';
      else if (/\b(voluntari\w*|he hecho practicas)\b/.test(t)) r.experiencia = 'Voluntariado o prácticas';
      else if (/\b(sin experiencia|no tengo experiencia|ninguna experiencia|nunca he trabajado|de cero)\b/.test(t)) r.experiencia = 'Sin experiencia previa';
      if (/\b(estudio|estoy estudiando|estudiante|hago bachiller|en la universidad|en la uni)\b/.test(t) && /\b(trabajo|trabajando)\b/.test(t)) r.situacion = 'Estudia y trabaja';
      else if (/\b(estoy estudiando|soy estudiante|estudio \w+|hago bachiller|estoy en (la uni|bachiller|la universidad))\b/.test(t)) r.situacion = 'Estudia';
      else if (/\b(estoy trabajando|trabajo de|trabajo en|trabajo como)\b/.test(t)) r.situacion = 'Trabaja';
      else if (/\b(en paro|desemplead\w*|busco (trabajo|empleo)|sin trabajo)\b/.test(t)) r.situacion = 'Ni estudia ni trabaja';
      var m = String(raw).match(/\b(?:soy de|vivo en|desde|estoy en)\s+([A-ZÁÉÍÓÚÑ][\wáéíóúñü]+(?:\s+(?:de\s+)?[A-ZÁÉÍÓÚÑ][\wáéíóúñü]+)?)/);
      if (m && !/^(Instintia|La|El)$/.test(m[1])) r.procedencia = m[1];
      return r;
    }
    function siguientePaso(F, st) {
      var d = st.lead;
      ['experiencia', 'situacion', 'procedencia'].some(function (k) {
        if (d[k]) return false;
        st.paso = k;
        var P = PERFIL[k];
        st._preg = { m: [P.q], s: P.ops.map(function (o) { return { t: o[0], v: '__perfil:' + k + ':' + o[1] }; }).concat([{ t: 'Prefiero no decirlo', v: '__perfil:' + k + ':No lo dice' }]) };
        return true;
      });
      if (st.paso && PERFIL[st.paso] && !d[st.paso]) return st._preg;
      if (!d.modo) { st.paso = 'modo'; return { m: ['¿Cómo prefieres tu orientación? Es <b>gratis y sin compromiso</b> (unos 30 minutos).'], s: SUG_ORIENTA.map(function (x) { return { t: x.t.replace('Sí, que me llaméis', 'Por teléfono'), v: x.v.replace('__orienta', '__modo') }; }) }; }
      if (!d.nombre) { st.paso = 'nombre'; return { m: ['Perfecto, ' + modoTxt(d.modo) + '. ¿Cómo te llamas?'], s: [] }; }
      if (!d.telefono) { st.paso = 'telefono'; return { m: ['Encantados, ' + esc(d.nombre.split(' ')[0]) + '. ¿En qué teléfono te ' + (d.modo === 'telefono' ? 'llamamos' : 'escribimos para cerrar la hora') + '?'], s: [] }; }
      if (!d.franja) { st.paso = 'franja'; return { m: ['¿Cuándo te viene mejor?'], s: [{ t: 'Por la mañana', v: '__franja:Mañana' }, { t: 'Por la tarde', v: '__franja:Tarde' }, { t: 'Me da igual', v: '__franja:Me da igual' }] }; }
      st.paso = 'confirmar';
      var intereses = d.intereses.map(function (id) { var c = F.cursos.find(function (k) { return k.id === id; }); return c ? c.corto : ''; }).filter(Boolean);
      var perf = [d.experiencia, d.situacion, d.procedencia].filter(function (v) { return v && v !== 'No lo dice'; }).join(' · ');
      return { m: ['Te lo dejo así:<br>• Orientación <b>' + esc(modoTxt(d.modo)) + '</b><br>• <b>' + esc(d.nombre) + '</b> · ' + esc(d.telefono) + '<br>• ' + esc(d.franja === 'Me da igual' ? 'Cualquier hora' : 'Por la ' + d.franja.toLowerCase()) + (intereses.length ? '<br>• Te interesa: ' + esc(intereses.join(', ')) : '') + (perf ? '<br>• Perfil: ' + esc(perf) : '') + '<br>¿Lo envío al equipo de orientación?'],
        s: [{ t: 'Sí, enviar', v: '__confirmar' }, { t: 'Cambiar algo', v: '__cambiar' }, { t: 'Cancelar', v: '__cancelar' }] };
    }
    function empezarLead(F, st, modo) {
      st.lead = st.lead || { modo: '', nombre: '', telefono: '', franja: '', intereses: [] };
      if (modo) st.lead.modo = modo;
      Object.keys(st.perfil || {}).forEach(function (k) { if (!st.lead[k]) st.lead[k] = st.perfil[k]; });
      if (st.curso && st.lead.intereses.indexOf(st.curso.id) < 0) st.lead.intereses.push(st.curso.id);
      return siguientePaso(F, st);
    }
    function pareceDuda(raw, t) {
      if (/\?/.test(raw)) return true;
      return /^(cuando|cuanto|cuantos|cuantas|donde|como|que|cual|cuales|hay|teneis|puedo|se puede|es|son)\b/.test(t) && t.split(' ').length > 2;
    }

    function responder(F, st, raw) {
      raw = String(raw || '').slice(0, 400);
      st.turnos = (st.turnos || 0) + 1;
      var t = norm(raw);
      var out = { m: [], s: [] };
      var add = function (r) { out.m = out.m.concat(r.m); if (r.s && r.s.length) out.s = r.s; };

      /* Botones internos */
      if (raw.indexOf('__') === 0) {
        var p = raw.split(':'), cmd = p[0], val = p.slice(1).join(':');
        if (cmd === '__orienta') return empezarLead(F, st, val);
        if (cmd === '__modo' && st.lead) { st.lead.modo = val; return siguientePaso(F, st); }
        if (cmd === '__franja' && st.lead) { st.lead.franja = val; return siguientePaso(F, st); }
        if (cmd === '__perfil' && st.lead) { var kk = val.split(':')[0]; st.lead[kk] = val.split(':').slice(1).join(':'); var sp = siguientePaso(F, st); if (kk === 'procedencia' && /Fuera|Otra/.test(st.lead[kk]) && sp.m) sp.m = ['¡Perfecto! Desde lejos también se puede: la orientación puede ser por videollamada, y si hace falta, te recogemos para las clases presenciales.'].concat(sp.m); return sp; }
        if (cmd === '__ahorano') { st.rechazos = (st.rechazos || 0) + 1; st.paso = ''; return { m: ['¡Sin problema! Pregúntame lo que quieras. Cuando te apetezca, la orientación sigue siendo gratis 🙂'], s: SUG_INICIO.slice(1, 5) }; }
        if (cmd === '__cancelar') { st.paso = ''; st.lead = null; return { m: ['Vale, no envío nada 👍 Si cambias de idea, escribe «orientación».'], s: SUG_INICIO.slice(1, 5) }; }
        if (cmd === '__cambiar' && st.lead) { st.paso = 'cambiar'; return { m: ['¿Qué quieres cambiar?'], s: [{ t: 'Cómo es', v: '__borra:modo' }, { t: 'Nombre', v: '__borra:nombre' }, { t: 'Teléfono', v: '__borra:telefono' }, { t: 'Horario', v: '__borra:franja' }] }; }
        if (cmd === '__borra' && st.lead) { st.lead[val] = ''; return siguientePaso(F, st); }
        if (cmd === '__confirmar' && st.lead) {
          var d = st.lead;
          var sol = I.nuevaSolicitud({ origen: 'Asistente de la web', nombre: d.nombre, telefono: d.telefono, modalidad: d.modo, franja: d.franja === 'Me da igual' ? '' : d.franja,
            intereses: d.intereses, resumen: (st.historia || []).slice(-6).join(' · '),
            perfil: { experiencia: d.experiencia, situacion: d.situacion, procedencia: d.procedencia } });
          st.enviado = true; st.paso = ''; st.lead = null;
          var wa = I.urlWhatsApp(F, 'Hola, soy ' + sol.nombre + '. Acabo de pedir orientación ' + modoTxt(sol.modalidad) + ' desde el asistente de la web.');
          return { m: ['¡Hecho, ' + esc(sol.nombre.split(' ')[0]) + '! ✅ El equipo de orientación te contacta en el ' + esc(sol.telefono) + ' el mismo día laborable para cerrar la hora.', '¿Quieres adelantarlo? <a class="wa-link" href="' + esc(wa) + '" target="_blank" rel="noopener">Escribir por WhatsApp</a><br>Mientras, pregúntame lo que quieras.'], s: ['¿Hay prácticas?', '¿Es oficial?', '¿Dónde estáis?'] };
        }
      }

      if (/^(ahora no|no gracias|no por ahora|luego|mas tarde|en otro momento|de momento no)\b/.test(t)) return responder(F, st, '__ahorano');
      /* Siempre: «atrás», «cancelar» y emergencias */
      if (st.paso && (/^(cancela\w*|olvidalo|dejalo|no quiero|ya no|para)\b/.test(t) || (/^nada$/.test(t) && !PERFIL[st.paso]))) { st.paso = ''; st.lead = null; return { m: ['Vale, lo dejamos aquí 👍 Si quieres retomarlo, escribe «orientación».'], s: SUG_INICIO.slice(1, 5) }; }
      if (st.paso && /^(atras|volver|me he equivocado|corrijo)\b/.test(t)) {
        var orden = ['experiencia', 'situacion', 'procedencia', 'modo', 'nombre', 'telefono', 'franja'];
        if (st.paso === 'confirmar') st.lead.franja = '';
        else { var i = orden.indexOf(st.paso); if (i > 0) st.lead[orden[i - 1]] = ''; }
        return siguientePaso(F, st);
      }
      var ints = intenciones(t);
      if (ints.indexOf('herido') >= 0) {
        return { m: ['Si has encontrado un animal salvaje herido, <b>no lo cojas ni le des de comer</b>: llama al <b>112</b> o a los Agentes Forestales, que avisan al centro de recuperación más cercano.', 'Si es otra cosa, cuéntamela y te ayudo.'], s: [] };
      }

      /* Datos que llegan sueltos (aunque no se hayan pedido) */
      var tel = telEn(raw), nom = nombreEn(raw), modo = modoEn(t);

      /* Paso de la toma de datos */
      if (st.paso && st.lead) {
        var dudaEnMedio = pareceDuda(raw, t) && !tel;
        if (dudaEnMedio) {
          var r1 = responderInfo(F, st, raw, t, true);
          var sig = siguientePaso(F, st);
          return { m: r1.m.concat(['Y seguimos con lo tuyo: ' + sig.m[0].replace(/^Perfecto, [^.]*\. /, '')]), s: sig.s };
        }
        var d2 = st.lead;
        if (modo && !d2.modo) d2.modo = modo;
        if (tel) d2.telefono = tel;
        if (nom) d2.nombre = nom;
        var pe = perfilEn(t, raw);
        Object.keys(pe).forEach(function (k) { if (!d2[k]) d2[k] = pe[k]; });
        if (PERFIL[st.paso] && !d2[st.paso]) {
          if (st.paso === 'procedencia') { var lugar = raw.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]/g, ' ').replace(/\b(soy de|vivo en|desde|estoy en)\b/gi, '').trim(); if (lugar.length >= 3 && lugar.split(/\s+/).length <= 5 && !/\b(si|no|estoy|trabaj\w*|estudi\w*|tengo|quiero|vale|ok)\b/i.test(lugar)) d2.procedencia = mayus(lugar); else if (!pe.procedencia) return { m: ['¿De qué ciudad o provincia eres? (por ejemplo, «Alcalá» o «Toledo»)'], s: st._preg.s }; }
          else if (/^(si|sí)\b/.test(t) && st.paso === 'experiencia') d2.experiencia = 'Algo de experiencia (sin detallar)';
          else if (/^no\b|nada|ninguna/.test(t)) d2[st.paso] = st.paso === 'experiencia' ? 'Sin experiencia previa' : 'Ni estudia ni trabaja';
          else if (t.length > 2) d2[st.paso] = raw.slice(0, 80);
          if (!d2[st.paso]) return st._preg;
          return siguientePaso(F, st);
        }
        if (st.paso === 'modo' && !d2.modo) return { m: ['Elige una: <b>en la escuela</b>, <b>por teléfono</b> o <b>por videollamada</b>.'], s: siguientePaso(F, st).s };
        if (st.paso === 'nombre' && !d2.nombre) {
          var limpio = raw.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]/g, '').trim();
          if (limpio.length < 2 || limpio.split(/\s+/).length > 4) return { m: ['¿Me dices solo tu nombre? (por ejemplo, «Lucía»)'], s: [] };
          d2.nombre = mayus(limpio);
        }
        if (st.paso === 'telefono' && !d2.telefono) return { m: ['No me cuadra ese número 🤔 Escríbelo con sus 9 cifras, por ejemplo 600 123 456.'], s: [] };
        if (st.paso === 'franja' && !d2.franja) {
          if (/\bmananas?\b/.test(t)) d2.franja = 'Mañana'; else if (/\btardes?\b/.test(t)) d2.franja = 'Tarde'; else if (/\b(igual|cualquier|cuando sea|me da)\b/.test(t)) d2.franja = 'Me da igual';
          else return { m: ['¿Por la mañana, por la tarde o te da igual?'], s: siguientePaso(F, st).s };
        }
        if (st.paso === 'confirmar') {
          if (/^(si|vale|ok|perfecto|envialo|enviar|adelante|correcto|claro)\b/.test(t)) return responder(F, st, '__confirmar');
          return { m: ['¿Lo envío así o quieres cambiar algo?'], s: siguientePaso(F, st).s };
        }
        return siguientePaso(F, st);
      }

      return responderInfo(F, st, raw, t, false, { tel: tel, nom: nom, modo: modo, ints: ints });
    }

    function responderInfo(F, st, raw, t, enMedio, x) {
      x = x || { ints: intenciones(t), tel: '', nom: '', modo: modoEn(t) };
      var ints = x.ints;
      var out = { m: [], s: [] };
      st.historia = (st.historia || []).concat([raw.slice(0, 80)]).slice(-10);
      var c = cursoEn(F, t);
      if (c) st.curso = c;
      var pf = perfilEn(t, raw); if (Object.keys(pf).length) { st.perfil = st.perfil || {}; Object.keys(pf).forEach(function (k) { st.perfil[k] = pf[k]; }); }

      if (!enMedio) {
        if (ints.indexOf('alumno') >= 0) {
          return { m: ['Como ya eres alumno, de notas, prácticas, bajas o devoluciones te atiende secretaría directamente. Escríbeles y te contestan en cuanto puedan:', '<a class="wa-link" href="' + esc(I.urlWhatsApp(F, 'Hola, soy alumno/a de Instintia y tengo una consulta:')) + '" target="_blank" rel="noopener">Escribir a secretaría</a>'], s: [] };
        }
        if (x.tel || x.nom) {
          st.lead = st.lead || { modo: '', nombre: '', telefono: '', franja: '', intereses: [] };
          if (x.tel) st.lead.telefono = x.tel; if (x.nom) st.lead.nombre = x.nom; if (x.modo) st.lead.modo = x.modo;
          if (st.curso && st.lead.intereses.indexOf(st.curso.id) < 0) st.lead.intereses.push(st.curso.id);
          if (x.tel || ints.indexOf('orientar') >= 0 || ints.indexOf('humano') >= 0) return siguientePaso(F, st);
        }
        if (ints.indexOf('humano') >= 0 || (ints.indexOf('orientar') >= 0 && !ints.some(function (i) { return ['inicio', 'plazas', 'plazo', 'precio', 'duracion', 'practicas', 'oficial', 'requisitos', 'modalidad', 'catalogo'].indexOf(i) >= 0; }))) {
          var pre = c ? ['¡Genial! Te oriento sobre <b>' + esc(c.corto) + '</b> 🧭'] : ['¡Genial! La orientación es <b>gratis y sin compromiso</b>: vemos tu perfil, te recomendamos la formación y te damos fechas, plazas y precio. 🧭'];
          var r = empezarLead(F, st, x.modo);
          return { m: pre.concat(r.m), s: r.s };
        }
      }

      var piezas = [];
      var hechos = {};
      ints.forEach(function (id) {
        if (['saludo', 'gracias', 'adios', 'orientar', 'humano', 'alumno', 'herido'].indexOf(id) >= 0) return;
        var k = (id === 'plazas' || id === 'plazo') ? 'inicio' : id;
        if (hechos[k]) return; hechos[k] = 1;
        var txt = info(F, id, st, t);
        if (txt) piezas.push(txt);
      });
      if (c && !piezas.length) {
        piezas.push('<b>' + esc(c.nombre) + '</b>' + (c.oficial ? ' (oficial · ' + esc(c.codigo) + ')' : '') + ': ' + esc(c.resumen) + tarjeta(c));
        var v = convTexto(F, c);
        piezas.push(v ? v : 'Fechas, plazas y precio de esta formación te los confirma el equipo de orientación.');
      } else if (c && piezas.length && !st.tarjetaDe) { piezas[0] += tarjeta(c); }

      if (!piezas.length) {
        var a = aprendida(F, t);
        if (a) piezas.push(esc(a.respuesta));
      }
      if (!piezas.length) {
        if (ints.indexOf('saludo') >= 0 && st.turnos <= 1) return saludo(F);
        if (ints.indexOf('saludo') >= 0) return { m: ['¡Hola de nuevo! ¿En qué te ayudo?'], s: SUG_INICIO };
        if (ints.indexOf('gracias') >= 0) return { m: ['¡A ti! 🐾 Si te surge cualquier duda, aquí estoy.'].concat(st.enviado ? [] : ['Y recuerda: la orientación es gratis. ¿Te llamamos?']), s: st.enviado ? [] : SUG_ORIENTA.concat([{ t: 'Ahora no', v: '__ahorano' }]) };
        if (ints.indexOf('adios') >= 0) return { m: ['¡Hasta pronto! 🐾'], s: [] };
        if (enMedio) return { m: ['Eso te lo resuelve mejor el equipo de orientación.'] };
        I.anotarSinRespuesta(raw);
        return { m: ['Eso no lo tengo aquí 🙏, pero el equipo de orientación sí te lo resuelve (y les he pasado tu pregunta).', '¿Te llaman o te escriben para contártelo?'], s: SUG_ORIENTA.concat([{ t: 'Ahora no', v: '__ahorano' }]) };
      }
      out.m = [piezas.join('<br><br>')];
      if (enMedio) return out;

      /* El embudo: tras resolver la duda, invitar a la orientación (sin agobiar) */
      var caliente = ints.some(function (i) { return ['inicio', 'plazas', 'plazo', 'precio'].indexOf(i) >= 0; });
      if (!st.enviado && (st.rechazos || 0) < 2 && (caliente || st.turnos >= 2 || c)) {
        out.m.push(caliente ? '¿Te reservo una <b>orientación gratuita</b>? Te damos fechas, plazas y precio de tu formación, por teléfono, videollamada o en la escuela.' : '¿Quieres que el equipo de orientación te cuente si encaja contigo? Es gratis: por teléfono, videollamada o en la escuela.');
        out.s = SUG_ORIENTA.concat([{ t: 'Ahora no', v: '__ahorano' }]);
      } else {
        out.s = c ? ['¿Cuándo empieza?', '¿Cuánto dura?', '¿Es oficial?', '¿Hay prácticas?'] : SUG_INICIO.slice(1);
      }
      return out;
    }

    return { responder: responder, saludo: saludo, intenciones: intenciones, cursoEn: cursoEn, telEn: telEn, nombreEn: nombreEn };
  }

  raiz.crearMotorInstintia = crearMotor;

  /* ---------- La ventana del chat ---------- */
  if (typeof document === 'undefined' || !document.getElementById('chat')) return;
  var I = raiz.Instintia, M = crearMotor(I);
  var chat = document.getElementById('chat'), log = document.getElementById('chatLog'), sug = document.getElementById('chatSug');
  var form = document.getElementById('chatForm'), entrada = document.getElementById('chatIn'), btn = document.getElementById('chatBtn');
  var st = {};
  try { st = JSON.parse(sessionStorage.getItem('instintia:chat') || '{}'); } catch (e) { st = {}; }
  var historial = st._log || [];
  delete st._log;
  if (st.curso && st.curso.id) st.curso = I.ficha().cursos.find(function (c) { return c.id === st.curso.id; }) || null;

  function guardarSesion() { try { var c = JSON.parse(JSON.stringify(st)); c._log = historial.slice(-40); sessionStorage.setItem('instintia:chat', JSON.stringify(c)); } catch (e) { /* sin almacenamiento */ } }
  function burbuja(html, quien) {
    var d = document.createElement('div'); d.className = 'm ' + quien;
    if (quien === 'yo') d.textContent = html; else d.innerHTML = '<p>' + html + '</p>';
    log.appendChild(d); log.scrollTop = log.scrollHeight;
  }
  function sugerencias(lista) {
    sug.innerHTML = '';
    (lista || []).forEach(function (s) {
      var o = typeof s === 'string' ? { t: s, v: s } : s;
      var b = document.createElement('button'); b.type = 'button'; b.textContent = o.t; b.dataset.v = o.v;
      sug.appendChild(b);
    });
    log.scrollTop = log.scrollHeight;
  }
  function pintar(r, conEspera) {
    var msgs = r.m || [];
    var i = 0;
    function uno() {
      if (i >= msgs.length) { sugerencias(r.s); guardarSesion(); return; }
      var esp = document.createElement('div'); esp.className = 'm bot'; esp.innerHTML = '<span class="escribiendo" aria-label="Escribiendo"><i></i><i></i><i></i></span>';
      if (conEspera) { log.appendChild(esp); log.scrollTop = log.scrollHeight; }
      setTimeout(function () {
        if (esp.parentNode) esp.remove();
        burbuja(msgs[i], 'bot'); historial.push({ q: 'bot', h: msgs[i] }); i++; uno();
      }, conEspera ? Math.min(900, 280 + msgs[i].length * 3) : 0);
    }
    uno();
  }
  function enviar(texto, etiqueta) {
    if (!texto) return;
    var mostrar = etiqueta || texto;
    burbuja(mostrar, 'yo'); historial.push({ q: 'yo', h: mostrar });
    sugerencias([]);
    var r = M.responder(I.ficha(), st, texto);
    pintar(r, true);
  }
  function abrir() {
    if (window.InstintiaWeb) window.InstintiaWeb.cerrarPops();
    chat.hidden = false; btn.setAttribute('aria-expanded', 'true');
    if (!log.children.length) {
      if (historial.length) historial.forEach(function (x) { burbuja(x.h, x.q); });
      else pintar(M.saludo(I.ficha()), false);
      if (historial.length) sugerencias(['Quiero orientación gratis', '¿Cuándo empieza el próximo curso?', '¿Quedan plazas?']);
    }
    setTimeout(function () { entrada.focus(); }, 50);
  }
  function cerrar() { chat.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  btn.addEventListener('click', function () { chat.hidden ? abrir() : cerrar(); });
  document.getElementById('chatX').addEventListener('click', function () { cerrar(); btn.focus(); });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-abre-chat]')) { e.preventDefault(); abrir(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !chat.hidden) { cerrar(); btn.focus(); } });
  form.addEventListener('submit', function (e) { e.preventDefault(); var v = entrada.value.trim(); entrada.value = ''; enviar(v); });
  sug.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) enviar(b.dataset.v, b.textContent); });
  log.addEventListener('click', function (e) { var f = e.target.closest('[data-ficha]'); if (f && window.InstintiaWeb) { e.stopPropagation(); window.InstintiaWeb.abrirFicha(f.dataset.ficha); } });
  window.InstintiaChat = { abrir: abrir, cerrar: cerrar, enviar: enviar };
})(typeof window !== 'undefined' ? window : globalThis);
