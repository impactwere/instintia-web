/* Instintia · la página: todo lleva a la orientación gratuita. */
(function () {
  'use strict';
  var I = window.Instintia;
  var esc = I.esc;
  var F = I.ficha();
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ICO = function (n, c) { return '<svg class="ico' + (c ? ' ' + c : '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  var BLOQUE = {}; F.bloques.forEach(function (b) { BLOQUE[b.id] = b; });

  function curso(id) { return F.cursos.find(function (c) { return c.id === id; }); }
  function foto(c, clase, ancho, alto) {
    if (!c.foto) return '<div class="sin-foto ' + (clase || '') + '" aria-hidden="true"><svg width="40" height="40"><use href="#i-globo"/></svg></div>';
    return '<img class="' + (clase || '') + '" src="img/' + c.foto + '.webp" alt="" width="' + (ancho || 900) + '" height="' + (alto || 675) + '" loading="lazy" decoding="async">';
  }
  function datosCurso(c) {
    var d = [];
    if (c.horas) d.push('<span class="h">' + c.horas + ' h</span>');
    if (c.modalidad) d.push('<span>' + esc(c.modalidad) + '</span>');
    return d.join('');
  }
  function convHtml(c) {
    var v = I.convocatoria(F, c.id);
    return '<p class="conv ' + v.estado + '">' + ICO(v.hay ? 'reloj' : 'brujula') + '<span>' + esc(v.hay ? v.etiqueta + (v.texto && v.texto !== v.etiqueta ? ' · ' + v.texto : '') : v.texto) + '</span></p>';
  }

  /* ---------- Portada: el abanico de programas destacados ---------- */
  function pintarAbanico() {
    var d = F.cursosVisibles.filter(function (c) { return c.destacado; }).slice(0, 3);
    $('#abanico').innerHTML = d.map(function (c, i) {
      return '<a class="naipe n' + i + '" href="#formaciones" data-ficha="' + c.id + '">' + foto(c) + '<span>' + esc(c.corto) + (c.horas ? '<em>' + c.horas + ' horas</em>' : '') + '</span></a>';
    }).join('');
  }

  /* ---------- Catálogo ---------- */
  var filtro = 'todas';
  function pintarCursos() {
    var lista = F.cursosVisibles.filter(function (c) { return filtro === 'todas' || c.bloque === filtro; });
    $('#filtroTxt').textContent = filtro === 'todas' ? lista.length + ' formaciones en cuatro bloques.' : BLOQUE[filtro].txt;
    $('#cursos').innerHTML = lista.map(function (c) {
      var tag = c.oficial ? '<span class="curso-tag of">' + ICO('sello') + 'Oficial · ' + esc(c.codigo) + '</span>' : '<span class="curso-tag">' + esc(BLOQUE[c.bloque].corto) + '</span>';
      return '<article class="curso"><div class="curso-foto' + (c.foto ? '' : ' sin-foto') + '">' + (c.foto ? foto(c) : '<svg aria-hidden="true"><use href="#i-globo"/></svg>') + tag + '</div>' +
        '<div class="curso-cuerpo"><h3>' + esc(c.nombre) + '</h3><div class="curso-datos">' + datosCurso(c) + '</div><p>' + esc(c.resumen) + '</p>' + (I.convocatoria(F, c.id).hay ? convHtml(c) : '') +
        '<div class="curso-btns"><button class="btn linea" type="button" data-ficha="' + c.id + '">Ver detalle</button><a class="btn oro" href="#orientacion" data-orienta data-curso="' + c.id + '">Orientarme</a></div></div></article>';
    }).join('');
  }
  function ponerFiltro(f) {
    filtro = f;
    $$('#filtros button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.f === f)); });
    pintarCursos();
  }
  $('#filtros').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) ponerFiltro(b.dataset.f); });
  $$('[data-filtro]').forEach(function (a) { a.addEventListener('click', function () { ponerFiltro(a.dataset.filtro); }); });

  /* Ficha de un curso */
  var dlg = $('#fichaCurso');
  function abrirFicha(id) {
    var c = curso(id); if (!c) return;
    var v = I.convocatoria(F, c.id);
    dlg.innerHTML = '<button class="fc-x" type="button" aria-label="Cerrar" data-cierra-ficha>' + ICO('cerrar') + '</button>' +
      (c.foto ? '<img class="fc-foto" src="img/' + c.foto + '.webp" alt="" width="900" height="394">' : '<div class="fc-foto sin-foto" aria-hidden="true"><svg width="64" height="64"><use href="#i-globo"/></svg></div>') +
      '<div class="fc-in"><p class="kicker">' + esc(BLOQUE[c.bloque].nombre) + (c.codigo ? ' · ' + esc(c.codigo) : '') + '</p><h2 id="fcTit">' + esc(c.nombre) + '</h2><p>' + esc(c.resumen) + '</p>' +
      '<dl>' + (/^\d+ horas\.?$/.test(c.duracion) || !c.duracion ? (c.horas ? '<dt>Duración</dt><dd>' + c.horas + ' horas</dd>' : '') : (c.horas ? '<dt>Horas</dt><dd>' + c.horas + ' horas</dd>' : '') + '<dt>Duración</dt><dd>' + esc(c.duracion) + '</dd>') + '<dt>Modalidad</dt><dd>' + esc(c.modalidad) + '</dd><dt>Titulación</dt><dd>' + esc(c.titulo) + '</dd>' +
      '<dt>Prácticas</dt><dd>Presenciales, en centros reales del sector.</dd><dt>Próxima convocatoria</dt><dd>' + esc(v.hay ? v.etiqueta + (v.texto !== v.etiqueta ? ' · ' + v.texto : '') : 'Fechas, plazas y precio: te los confirmamos en la orientación gratuita.') + '</dd></dl>' +
      '<div class="fc-btns"><a class="btn oro" href="#orientacion" data-orienta data-curso="' + c.id + '" data-cierra-ficha><span class="fc-largo">Quiero orientación sobre este curso</span><span class="fc-corto">Pedir orientación gratis</span></a><a class="btn linea fc-wa" href="' + esc(I.urlWhatsApp(F, 'Hola, me interesa «' + c.nombre + '». ¿Me podéis orientar?')) + '" target="_blank" rel="noopener" aria-label="Preguntar por WhatsApp">' + ICO('wa') + '<span>Preguntar por WhatsApp</span></a></div></div>';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || e.target.closest('[data-cierra-ficha]')) { dlg.close ? dlg.close() : dlg.removeAttribute('open'); }
  });

  /* ---------- Buscador de la cabecera ---------- */
  var busca = $('#busca'), res = $('#buscaRes');
  function buscar(q) {
    var n = I.norm(q);
    if (n.length < 2) { res.hidden = true; return []; }
    var palabras = n.split(' ');
    var r = F.cursosVisibles.map(function (c) {
      var heno = I.norm(c.nombre + ' ' + c.corto + ' ' + c.resumen + ' ' + (c.codigo || '') + ' ' + c.claves.join(' '));
      var p = palabras.reduce(function (s, w) { return s + (heno.indexOf(w) >= 0 ? (c.claves.some(function (k) { return I.norm(k).indexOf(w) === 0; }) ? 3 : 1) : 0); }, 0);
      return { c: c, p: p };
    }).filter(function (x) { return x.p > 0; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 6);
    res.innerHTML = r.length ? r.map(function (x) {
      return '<button type="button" role="option" data-ficha="' + x.c.id + '">' + foto(x.c, '', 52, 40) + '<span><b>' + esc(x.c.corto) + '</b><small>' + esc(BLOQUE[x.c.bloque].corto) + (x.c.horas ? ' · ' + x.c.horas + ' h' : '') + '</small></span></button>';
    }).join('') : '<p class="busca-vacio">No encontramos esa formación. <a href="#orientacion" data-orienta>Pregúntanos en tu orientación</a> o al asistente.</p>';
    res.hidden = false;
    return r;
  }
  busca.addEventListener('input', function () { buscar(busca.value); });
  $('#buscador').addEventListener('submit', function (e) {
    e.preventDefault();
    var r = buscar(busca.value);
    if (r.length) { res.hidden = true; abrirFicha(r[0].c.id); } else if (I.norm(busca.value).length >= 2) { I.anotarSinRespuesta('Buscador: ' + busca.value); }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('#buscador')) res.hidden = true; });

  /* Móvil: la lupa abre el buscador a todo el ancho de la cabecera (✕ o Escape lo cierran). */
  var abreBusca = $('#buscaAbre');
  function buscaMovil(abrir) {
    document.body.classList.toggle('busca-movil', abrir);
    abreBusca.setAttribute('aria-expanded', String(abrir));
    abreBusca.setAttribute('aria-label', abrir ? 'Cerrar el buscador' : 'Buscar una formación');
    abreBusca.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-' + (abrir ? 'cerrar' : 'lupa') + '"/></svg>';
    if (abrir) busca.focus(); else { res.hidden = true; abreBusca.focus(); }
  }
  abreBusca.addEventListener('click', function () { buscaMovil(!document.body.classList.contains('busca-movil')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('busca-movil')) buscaMovil(false); });
  $('#buscaRes').addEventListener('click', function () { if (document.body.classList.contains('busca-movil')) { document.body.classList.remove('busca-movil'); abreBusca.setAttribute('aria-expanded', 'false'); abreBusca.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-lupa"/></svg>'; abreBusca.setAttribute('aria-label', 'Buscar una formación'); } });

  /* ---------- Test de orientación ---------- */
  var PREG = [
    { q: '¿Con qué te ves trabajando?', k: 'area', ops: [
      ['zoo', '🦁', 'Zoológicos y centros de fauna', 'Cuidado, bienestar y entrenamiento'],
      ['clinica', '🩺', 'Clínica y recuperación', 'Veterinaria de fauna salvaje y exótica'],
      ['mar', '🐠', 'Acuarios y fauna marina', 'Soporte de vida y especies marinas'],
      ['campo', '🐺', 'Campo y conservación', 'Rastreo, censos y espacios protegidos'],
      ['reptiles', '🦎', 'Reptiles y anfibios', 'Herpetología'],
      ['perros', '🐕', 'Perros de asistencia', 'Instrucción oficial'],
      ['fuera', '🌍', 'Proyectos fuera de España', 'Rescate y conservación internacional'],
      ['nose', '🧭', 'Aún no lo sé', 'Me encantan los animales, pero dudo']] },
    { q: '¿Qué has estudiado?', k: 'estudios', ops: [
      ['eso', '📘', 'ESO o similar', ''], ['bach', '🎓', 'Bachiller o FP', ''],
      ['uni', '🏛️', 'Carrera universitaria', 'Biología, Veterinaria, Ambientales…'], ['trabajo', '🧰', 'Ya trabajo con animales', 'Quiero especializarme']] },
    { q: '¿Cuánto tiempo puedes dedicarle?', k: 'tiempo', ops: [
      ['corto', '⚡', 'Algo intensivo y corto', 'Semanas o un mes'], ['meses', '📅', 'Unos meses', 'Con prácticas incluidas'],
      ['titulo', '🏅', 'Lo que haga falta', 'Quiero un título oficial'], ['nose', '🤔', 'Depende', 'Lo vemos en la orientación']] }
  ];
  var AREA = { zoo: ['bienestar', 'cuidados', 'entrenamiento'], clinica: ['atv-salvaje', 'atv'], mar: ['marina'], campo: ['conservacion', 'educacion', 'lobo'],
    reptiles: ['herpetologia'], perros: ['perros'], fuera: ['internacional', 'africa'], nose: ['bienestar', 'atv-salvaje', 'marina'] };
  var resp = {}, paso = 0;
  var EXP = { eso: 'Sin experiencia previa', bach: 'Sin experiencia previa', uni: 'Estudios relacionados', trabajo: 'Trabaja con animales' };
  function etiqueta(i, v) { var o = PREG[i].ops.find(function (x) { return x[0] === v; }); return o ? o[2] : ''; }
  function recomendar() {
    var base = (AREA[resp.area] || AREA.nose).slice();
    var puntos = {};
    base.forEach(function (id, i) { puntos[id] = 10 - i; });
    if (resp.tiempo === 'corto') { ['transporte', 'entrenamiento', 'lobo'].forEach(function (id) { puntos[id] = (puntos[id] || 0) + (base.indexOf(id) >= 0 ? 6 : 2); }); }
    F.cursos.forEach(function (c) {
      if (!(c.id in puntos)) return;
      if (resp.tiempo === 'meses' && c.bloque === 'superior') puntos[c.id] += 4;
      if (resp.tiempo === 'titulo' && c.bloque === 'oficial') puntos[c.id] += 4;
      if (resp.tiempo === 'corto' && c.horas && c.horas >= 500) puntos[c.id] -= 3;
      if ((resp.estudios === 'uni' || resp.estudios === 'trabajo') && c.bloque === 'especial') puntos[c.id] += 2;
    });
    return Object.keys(puntos).map(curso).filter(function (c) { return c && !c.oculto; })
      .sort(function (a, b) { return puntos[b.id] - puntos[a.id]; }).slice(0, resp.area === 'nose' ? 3 : 2);
  }
  function pintarTest() {
    var caja = $('#testCaja');
    var prog = '<div class="test-prog" aria-hidden="true">' + [0, 1, 2, 3].map(function (i) { return '<i class="' + (i <= paso ? 'si' : '') + '"></i>'; }).join('') + '</div>';
    if (paso < PREG.length) {
      var p = PREG[paso];
      caja.innerHTML = prog + '<p class="kicker">Pregunta ' + (paso + 1) + ' de 3</p><h3 class="test-q">' + esc(p.q) + '</h3><div class="test-ops">' +
        p.ops.map(function (o) { return '<button type="button" data-r="' + o[0] + '"><span class="em" aria-hidden="true">' + o[1] + '</span><span>' + esc(o[2]) + (o[3] ? '<small>' + esc(o[3]) + '</small>' : '') + '</span></button>'; }).join('') +
        '</div>' + (paso ? '<button class="test-atras" type="button" data-atras>Volver a la pregunta anterior</button>' : '');
      return;
    }
    var recos = recomendar();
    var nota = '';
    if (recos.some(function (c) { return c.id === 'perros'; }) && resp.estudios === 'eso') nota = '<p><b>Ojo:</b> Instructor de perros de asistencia pide Bachiller o equivalente. En la orientación vemos tu mejor camino para llegar.</p>';
    caja.innerHTML = prog + '<div class="test-res"><p class="kicker">Tu punto de partida</p><h3>Te encajan estas formaciones</h3><p>Es una primera idea. En tu orientación gratuita lo afinamos con tu perfil, y te damos fechas, plazas y precio.</p>' + nota +
      '<div class="test-recos">' + recos.map(function (c) {
        return '<div class="reco">' + foto(c, '', 96, 72) + '<div><b>' + esc(c.corto) + '</b><small>' + (c.horas ? c.horas + ' h · ' : '') + esc(c.modalidad) + '</small><br><button type="button" data-ficha="' + c.id + '">Ver qué incluye</button></div></div>';
      }).join('') + '</div>' +
      '<form class="test-mini" id="testForm" novalidate><p>¿Te llamamos para orientarte? Déjanos tu nombre y tu teléfono:</p><div class="f-fila"><div class="campo"><label for="tNombre">Nombre</label><input id="tNombre" autocomplete="name" maxlength="80" required></div>' +
      '<div class="campo"><label for="tTel">Teléfono</label><input id="tTel" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required></div></div>' +
      '<div class="f-fila"><div class="campo"><label for="tSit">Ahora mismo</label><select id="tSit"><option value="">Elige…</option><option value="Estudia">Estudio</option><option value="Trabaja">Trabajo</option><option value="Estudia y trabaja">Estudio y trabajo</option><option value="Ni estudia ni trabaja">Busco empleo</option></select></div>' +
      '<div class="campo"><label for="tDe">¿De dónde eres?</label><input id="tDe" maxlength="60" placeholder="Ciudad o provincia" autocomplete="address-level2"></div></div>' +
      '<div class="campo"><label for="tModo">¿Cómo prefieres?</label><select id="tModo">' + F.modalidadesOrientacion.map(function (m) { return '<option value="' + m.id + '">' + esc(m.largo) + '</option>'; }).join('') + '</select></div>' +
      '<label class="acepto"><input type="checkbox" id="tAcepto" required> <span>Acepto que Instintia use estos datos solo para orientarme.</span></label><p class="f-error" id="tError" role="alert" hidden></p>' +
      '<button class="btn oro ancho" type="submit">Quiero que me orientéis gratis</button></form>' +
      '<button class="test-atras" type="button" data-reinicia>Hacer el test otra vez</button></div>';
    caja._recos = recos;
  }
  $('#testCaja').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.r) { resp[PREG[paso].k] = b.dataset.r; paso++; pintarTest(); var t = $('#testCaja .test-q, #testCaja .test-res h3'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }
    else if (b.hasAttribute('data-atras')) { paso = Math.max(0, paso - 1); pintarTest(); }
    else if (b.hasAttribute('data-reinicia')) { resp = {}; paso = 0; pintarTest(); }
  });
  $('#testCaja').addEventListener('submit', function (e) {
    if (e.target.id !== 'testForm') return;
    e.preventDefault();
    var nombre = $('#tNombre').value.trim(), tel = $('#tTel').value.trim();
    var err = validar(nombre, tel, $('#tAcepto').checked, { nombre: $('#tNombre'), tel: $('#tTel') }) || validarPerfil({ situacion: $('#tSit'), procedencia: $('#tDe') });
    if (err) { mostrarError($('#testForm'), $('#tError'), err); return; }
    var recos = $('#testCaja')._recos || [];
    var s = I.nuevaSolicitud({
      origen: 'Test de orientación', nombre: nombre, telefono: tel, modalidad: $('#tModo').value,
      intereses: recos.map(function (c) { return c.id; }), estudios: etiqueta(1, resp.estudios),
      perfil: { experiencia: EXP[resp.estudios] || '', situacion: $('#tSit').value, procedencia: $('#tDe').value.trim() },
      resumen: 'Se ve en: ' + etiqueta(0, resp.area) + ' · Estudios: ' + etiqueta(1, resp.estudios) + ' · Tiempo: ' + etiqueta(2, resp.tiempo)
    });
    $('#testCaja').innerHTML = hechoHtml(s, recos[0]);
    var h = $('#testCaja h3'); h.setAttribute('tabindex', '-1'); h.focus();
  });

  /* ---------- Formulario de orientación ---------- */
  function validar(nombre, tel, acepto, campos) {
    Object.keys(campos).forEach(function (k) { campos[k].removeAttribute('aria-invalid'); });
    if (/[<>{}]/.test(nombre)) { campos.nombre.setAttribute('aria-invalid', 'true'); campos.nombre.focus(); return 'Escribe solo tu nombre, sin símbolos.'; }
    if (nombre.length < 2) { campos.nombre.setAttribute('aria-invalid', 'true'); campos.nombre.focus(); return 'Escribe tu nombre para saber a quién llamamos.'; }
    if (tel.replace(/\D/g, '').length < 9) { campos.tel.setAttribute('aria-invalid', 'true'); campos.tel.focus(); return 'Revisa el teléfono: necesitamos 9 cifras para llamarte o escribirte.'; }
    if (!acepto) return 'Marca la casilla para que podamos usar tus datos solo para orientarte.';
    return '';
  }
  /** Enseña el error junto al campo que falla (o abajo, si no es de un campo) y lo quita al corregirlo. */
  function mostrarError(form, er, msg) {
    form.querySelectorAll('.f-aviso').forEach(function (x) { x.remove(); });
    var campo = form.querySelector('[aria-invalid="true"]');
    if (!campo) { er.textContent = msg; er.hidden = false; return; }
    er.hidden = true;
    var av = document.createElement('p'); av.className = 'f-aviso'; av.id = campo.id + '-aviso'; av.setAttribute('role', 'alert'); av.textContent = msg;
    campo.insertAdjacentElement('afterend', av); campo.setAttribute('aria-describedby', av.id);
    campo.addEventListener('input', function quitar() { av.remove(); campo.removeAttribute('aria-invalid'); campo.removeAttribute('aria-describedby'); campo.removeEventListener('input', quitar); campo.removeEventListener('change', quitar); });
    campo.addEventListener('change', function quitar2() { if (campo.value.trim()) { av.remove(); campo.removeAttribute('aria-invalid'); campo.removeAttribute('aria-describedby'); campo.removeEventListener('change', quitar2); } });
  }
  function validarPerfil(campos) {
    var falta = Object.keys(campos).find(function (k) { campos[k].removeAttribute('aria-invalid'); return !campos[k].value.trim(); });
    if (!falta) return '';
    campos[falta].setAttribute('aria-invalid', 'true'); campos[falta].focus();
    return { experiencia: 'Dinos si tienes experiencia o formación previa: así te orientamos mejor.', situacion: 'Dinos si ahora estudias o trabajas: así encajamos horarios y modalidad.', procedencia: 'Dinos de dónde eres: si vives lejos, te proponemos videollamada o semipresencial.' }[falta];
  }
  function modoNombre(id) { var m = F.modalidadesOrientacion.find(function (x) { return x.id === id; }); return m ? m.largo : 'Orientación'; }
  function hechoHtml(s, c) {
    var txt = 'Hola, soy ' + s.nombre + '. Acabo de pedir orientación en la web' + (c ? ' (me interesa ' + c.corto + ')' : '') + '. ¿Cuándo podemos hablar?';
    return '<p class="kicker">Solicitud recibida</p><h3>¡Gracias, ' + esc(s.nombre.split(' ')[0]) + '!</h3><p>El equipo de orientación te contacta en el ' + esc(s.telefono) + ' el mismo día laborable para cerrar tu <b>' + esc(modoNombre(s.modalidad).toLowerCase()) + '</b>.</p>' +
      '<p>¿Tienes prisa? Escríbenos ahora y te contestamos por WhatsApp:</p><div class="pop-btns"><a class="btn wa" href="' + esc(I.urlWhatsApp(F, txt)) + '" target="_blank" rel="noopener">' + ICO('wa') + 'Seguir por WhatsApp</a><button class="btn linea" type="button" data-abre-chat>Preguntar al asistente</button></div>';
  }
  function pintarForm() {
    $('#fModos').innerHTML = F.modalidadesOrientacion.map(function (m, i) {
      return '<label for="fm-' + m.id + '"><input type="radio" name="modalidad" id="fm-' + m.id + '" value="' + m.id + '"' + (i === 1 ? ' checked' : '') + '>' + ICO(m.icono) + '<span>' + esc(m.nombre) + '</span></label>';
    }).join('');
    var sel = $('#fCurso'), v = sel.value;
    sel.innerHTML = '<option value="">Aún no lo sé: oriéntame</option>' + F.bloques.map(function (b) {
      return '<optgroup label="' + esc(b.nombre) + '">' + F.cursosVisibles.filter(function (c) { return c.bloque === b.id; }).map(function (c) { return '<option value="' + c.id + '">' + esc(c.corto) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
    sel.value = v;
    $('[data-horario]').textContent = 'Orientación ' + F.horarioOrientacion.charAt(0).toLowerCase() + F.horarioOrientacion.slice(1) + '. Fuera de ese horario, déjanos tus datos y te contactamos en cuanto abramos.';
  }
  function textoFallback() {
    var c = curso($('#fCurso').value);
    $('#formTexto').value = 'Hola, soy ' + ($('#fNombre').value || '...') + '. Quiero una orientación gratuita' + (c ? ' sobre ' + c.corto : '') + '. Mi teléfono: ' + ($('#fTel').value || '...') + '.';
  }
  $('#form').addEventListener('input', textoFallback);
  $('#form').addEventListener('submit', function (e) {
    e.preventDefault();
    var bt = $('#fEnviar'), er = $('#fError');
    if ($('#web_url').value) return;
    var nombre = $('#fNombre').value.trim(), tel = $('#fTel').value.trim();
    var err = validar(nombre, tel, $('#fAcepto').checked, { nombre: $('#fNombre'), tel: $('#fTel') });
    if (!err) err = validarPerfil({ experiencia: $('#fExp'), situacion: $('#fSit'), procedencia: $('#fDe') });
    if (err) { mostrarError($('#form'), er, err); return; }
    er.hidden = true; $('#form').querySelectorAll('.f-aviso').forEach(function (x) { x.remove(); });
    bt.disabled = true; bt.textContent = 'Enviando…';
    try {
      var modo = ($('input[name="modalidad"]:checked') || {}).value || 'telefono';
      var cid = $('#fCurso').value;
      var s = I.nuevaSolicitud({ origen: 'Formulario de la web', nombre: nombre, telefono: tel, correo: $('#fCorreo').value.trim(), modalidad: modo,
        franja: $('#fFranja').value, intereses: cid ? [cid] : [], mensaje: $('#fMsg').value.trim(),
        perfil: { experiencia: $('#fExp').value, situacion: $('#fSit').value, procedencia: $('#fDe').value.trim() } });
      var h = $('#hecho');
      h.innerHTML = hechoHtml(s, curso(cid));
      $('#form').hidden = true; h.hidden = false;
      h.scrollIntoView({ behavior: 'smooth', block: 'start' }); h.focus({ preventScroll: true });
    } finally { bt.disabled = false; bt.textContent = 'Quiero mi orientación gratis'; }
  });

  /** Lleva al formulario con el curso y la modalidad ya elegidos (lo usan los botones y el asistente). */
  function abrirOrientacion(o) {
    o = o || {};
    if (o.curso && curso(o.curso)) $('#fCurso').value = o.curso;
    if (o.modo && $('#fm-' + o.modo)) $('#fm-' + o.modo).checked = true;
    $('#form').hidden = false; $('#hecho').hidden = true;
    textoFallback();
    $('#orientacion').scrollIntoView({ behavior: 'smooth' });
    setTimeout(function () { $('#fNombre').focus({ preventScroll: true }); }, 450);
  }
  document.addEventListener('click', function (e) {
    var f = e.target.closest('[data-ficha]');
    if (f) { e.preventDefault(); res.hidden = true; abrirFicha(f.dataset.ficha); return; }
    var o = e.target.closest('[data-orienta], [data-modo]');
    if (o && o.getAttribute('href') === '#orientacion') { e.preventDefault(); cerrarPops(); abrirOrientacion({ curso: o.dataset.curso, modo: o.dataset.modo || o.dataset.modoPop }); }
  });

  /* ---------- Escuela, razones, centros, dudas ---------- */
  function pintarTextos() {
    /* En móvil solo se ve lo de antes del primer «·», para que la portada suba. */
    var an = String(F.anuncio).split(' · ');
    $$('[data-anuncio]').forEach(function (n) { n.innerHTML = esc(an[0]) + (an.length > 1 ? '<span class="an-mas"> · ' + esc(an.slice(1).join(' · ')) + '</span>' : ''); });
    $('[data-frase]').textContent = F.directora.frase;
    $('[data-dir-nombre]').textContent = F.directora.nombre;
    $('[data-dir-cargo]').textContent = F.directora.cargo;
    $('[data-profes]').textContent = F.profesorado.charAt(0).toLowerCase() + F.profesorado.slice(1);
    $('#razones').innerHTML = F.razones.map(function (r) { return '<li>' + ICO('ok') + '<span><b>' + esc(r[0]) + '</b><small>' + esc(r[1]) + '</small></span></li>'; }).join('');
    var cs = F.centros.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('');
    $('#centros').innerHTML = cs + cs;
    $('#faq').innerHTML = F.preguntas.map(function (p, i) {
      return '<details' + (i === 0 ? ' open' : '') + '><summary>' + esc(p[0]) + '</summary><p>' + esc(p[1]) + ' <a href="#orientacion" data-orienta>Pedir orientación</a></p></details>';
    }).join('');
    /* Las mismas preguntas que se ven, para Google (FAQPage). */
    var ld = document.getElementById('ldDudas') || document.head.appendChild(Object.assign(document.createElement('script'), { id: 'ldDudas', type: 'application/ld+json' }));
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: F.preguntas.map(function (p) { return { '@type': 'Question', name: p[0], acceptedAnswer: { '@type': 'Answer', text: p[1] } }; }) });
  }

  /* ---------- Flotantes: escuela, Instagram, WhatsApp ---------- */
  var POPS = { ubiBtn: 'ubiPop', igBtn: 'igPop', waBtn: 'waPop' };
  function cerrarPops() { Object.keys(POPS).forEach(function (b) { $('#' + POPS[b]).hidden = true; $('#' + b).setAttribute('aria-expanded', 'false'); }); }
  Object.keys(POPS).forEach(function (b) {
    $('#' + b).addEventListener('click', function () {
      var p = $('#' + POPS[b]), abrir = p.hidden;
      cerrarPops(); if (window.InstintiaChat) window.InstintiaChat.cerrar();
      if (abrir) { p.hidden = false; this.setAttribute('aria-expanded', 'true'); var f = p.querySelector('a, button:not(.pop-x)'); if (f) f.focus(); }
    });
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-cierra-pop]')) cerrarPops();
    else if (!e.target.closest('.pop, #flot')) cerrarPops();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { cerrarPops(); res.hidden = true; } });
  function pintarWa() {
    var opc = [['Quiero una orientación gratuita', 'Hola, quiero pedir una orientación gratuita. ¿Cuándo podemos hablar?'],
      ['¿Cuándo empieza el próximo curso?', 'Hola, ¿cuándo empieza la próxima convocatoria y quedan plazas?'],
      ['Tengo una duda sobre un curso', 'Hola, tengo una duda sobre una de vuestras formaciones.']];
    $('#waOpc').innerHTML = opc.map(function (o) { return '<a href="' + esc(I.urlWhatsApp(F, o[1])) + '" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-wa"/></svg>' + esc(o[0]) + '</a>'; }).join('');
  }

  /* ---------- Navegación: sección activa, portada en móvil ---------- */
  var enlaces = $$('#navRiel a[href^="#"]');
  var secciones = ['inicio', 'test', 'formaciones', 'practicas', 'escuela', 'dudas', 'orientacion'].map(function (id) { return document.getElementById(id); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (ent) {
      ent.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        enlaces.forEach(function (a) {
          var si = a.getAttribute('href') === '#' + id && (a.dataset.filtro ? a.dataset.filtro === filtro : !a.classList.contains('nav-oro'));
          a.classList.toggle('activo', si);
          if (si && a.scrollIntoView && window.innerWidth < 1100) { var p = a.parentNode; p.scrollTo({ left: a.getBoundingClientRect().left - p.getBoundingClientRect().left + p.scrollLeft - 20, behavior: 'smooth' }); }
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secciones.forEach(function (s) { if (s) io.observe(s); });
    new IntersectionObserver(function (ent) { document.body.classList.toggle('en-portada', ent[0].isIntersecting); }, { threshold: .35 }).observe($('.portada'));
  }

  /* ---------- Todo junto, y en vivo si el panel cambia algo ---------- */
  /* Punto verde «disponibles ahora» o cuándo atienden, junto al formulario y en el aviso de WhatsApp. */
  function pintarEstado() {
    var e = I.horarioEstado(F);
    $$('[data-estado-hor]').forEach(function (n) {
      n.hidden = !e; if (!e) return;
      n.className = 'estado-hor' + (e.abierto ? ' si' : ''); n.innerHTML = '<i aria-hidden="true"></i>' + esc(e.texto);
    });
  }
  setInterval(pintarEstado, 60000);
  function pintarTodo() { F = I.ficha(); pintarAbanico(); pintarCursos(); pintarForm(); pintarTextos(); pintarWa(); pintarEstado(); }
  pintarTodo(); pintarTest();
  window.addEventListener('instintia:cambio', function (e) { if (e.detail !== 'solicitudes' && e.detail !== 'sinRespuesta') pintarTodo(); });

  window.InstintiaWeb = { abrirFicha: abrirFicha, abrirOrientacion: abrirOrientacion, cerrarPops: cerrarPops };
})();
