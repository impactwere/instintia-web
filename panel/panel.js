/* Panel del asistente de WhatsApp de Instintia.
   Funciona igual con el servidor del bot (API /api/...) que en la demo publicada (window.INSTINTIA_API: el mismo motor
   corriendo en el navegador). Forma de trabajar del portal de AJ7: pestañas con icono y color, «Hoy» con lo que hay que
   hacer, y en cada sección qué es y «¿Cómo se usa?». */
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>');
  const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const mayus = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  const deISO = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
  const diaLargo = (iso) => mayus(deISO(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));
  const diaCorto = (iso) => mayus(deISO(iso).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })).replace('.', '');
  const isoDe = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const hace = (ts) => { if (!ts) return ''; const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : m < 2880 ? 'ayer' : `hace ${Math.round(m / 1440)} días`; };
  const telBonito = (t) => (/^34\d{9}$/.test(t) ? `+34 ${t.slice(2, 5)} ${t.slice(5, 8)} ${t.slice(8)}` : `+${t}`);
  const iniciales = (n) => String(n || '?').replace(/\(.*?\)/g, '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?';
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  // ---------------------------------------------------------------- iconos (trazo, 24×24)
  const SV = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICO = {
    hoy: SV('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    agenda: SV('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    interesados: SV('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.4 3.5 5.2"/>'),
    conversaciones: SV('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.5h5"/>'),
    formaciones: SV('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/>'),
    asistente: SV('<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6"/>'),
    cifras: SV('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
    actividad: SV('<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>'),
    presencial: SV('<path d="M3 21h18M5 21V8l7-5 7 5v13M10 21v-6h4v6"/>'),
    telefono: SV('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'),
    video: SV('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>'),
    persona: SV('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'),
    pregunta: SV('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>'),
    enviar: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg>',
  };
  const SECCIONES = [
    ['hoy', 'Hoy', '#1f6f50'], ['agenda', 'Agenda', '#2f6fd0'], ['interesados', 'Interesados', '#c23f7c'], ['conversaciones', 'Conversaciones', '#12895a'],
    ['formaciones', 'Formaciones', '#5b8a1c'], ['asistente', 'Asistente', '#6b4fd0'], ['cifras', 'Estadísticas', '#0d8299'], ['actividad', 'Actividad', '#5f6b78'],
  ];
  const DESC = {
    hoy: 'Lo que hay que hacer hoy, de un vistazo.',
    agenda: 'Las orientaciones que ha cerrado el asistente, día a día, con el perfil de cada persona.',
    interesados: 'Cada persona que ha escrito: qué le interesa, su perfil y en qué paso está.',
    conversaciones: 'Los chats de WhatsApp. El asistente contesta solo; cuando alguien pide una persona, aparece aquí.',
    formaciones: 'El catálogo que conoce el asistente. Pon fechas y plazas y las dirá al momento.',
    asistente: 'Lo que no supo contestar, las respuestas que le enseñas y las novedades. Desde aquí también se puede parar el asistente.',
    cifras: 'Cuántos escriben, cuántos llegan a la orientación y qué perfil tienen.',
    actividad: 'Todo lo que pasa, con su hora y quién lo hizo.',
  };
  const GUIA = {
    hoy: ['Arriba, las cifras del día. Pulsa una para ir a su sección.', '«Para hacer ahora» son las cosas que esperan algo de ti: personas que piden hablar con alguien, orientaciones pasadas sin marcar y recordatorios de mañana.', 'A la derecha, las orientaciones de hoy. Al terminar cada una, pulsa «Atendida» o «No vino».'],
    agenda: ['Elige un día arriba. Cada orientación trae cómo es (en la escuela, por teléfono o por videollamada) y el perfil que contó la persona.', '«Chat» abre su conversación. «Cancelar» le avisa por WhatsApp.', 'Si un día no hay orientación (festivo, formación del equipo), márcalo en «Días sin orientación»: el asistente deja de dar huecos ese día.', 'La víspera, envía los recordatorios desde «Recordatorios de mañana».'],
    interesados: ['Aquí sale todo el que escribe, aunque no haya pedido cita: así sabes a quién volver a llamar.', 'Filtra por en qué paso está (solo ha escrito, orientación pedida, ya orientados) o por su perfil.', 'Pulsa una persona para ver su conversación.', '«Descargar en Excel» guarda en un archivo de Excel las personas que ves con los filtros puestos (por ejemplo, las que solo han escrito, para llamarlas).'],
    conversaciones: window.INSTINTIA_DEMO_MOVIL
      ? ['La lista son los chats; el punto naranja es que esa persona espera a alguien del equipo.', 'En la demostración, aquí solo se leen: para escribir como un futuro alumno, usa el móvil de la izquierda («Abrir este chat en el móvil»).', 'En el panel de verdad, escribes abajo para contestar tú: el asistente se calla en ese chat hasta que pulses «Devolver al asistente».']
      : ['La lista de la izquierda son los chats; el punto naranja es que esa persona espera a alguien del equipo.', 'Para contestar tú, escribe abajo: el asistente se calla en ese chat hasta que pulses «Devolver al asistente».', 'En la demostración, «Escribo como el interesado» te deja probar el asistente como si fueras un futuro alumno.'],
    formaciones: ['Cuando abráis una convocatoria, escribe la fecha de inicio, el plazo y las plazas y pulsa «Guardar». El asistente lo dice al momento.', 'Si lo dejas vacío, el asistente dice que las fechas las da el equipo de orientación (nunca se inventa nada).', 'Si apagas «El asistente la ofrece», deja de proponer esa formación, sin borrarla.'],
    asistente: ['«Preguntas sin respuesta»: lo que el asistente no supo contestar. Pulsa «Enseñar respuesta» y escribe qué debe decir.', '«Pausar el asistente»: todas las conversaciones pasan a una persona (por ejemplo, en vacaciones del equipo).', '«Novedades»: un aviso que el asistente da al saludar (jornada de puertas abiertas, nueva convocatoria…).'],
    cifras: ['«Del primer mensaje a la orientación»: de cuántas personas escriben, cuántas cuentan su perfil, piden orientación y llegan a hacerla.', 'Abajo, el perfil de quien escribe y las formaciones que más interesan.', 'El mapa de calor enseña cuándo escribe la gente: lo que llega fuera de horario lo atiende el asistente.'],
    actividad: ['Cada cambio queda apuntado con su hora y quién lo hizo (escribe tu nombre arriba, en «Soy»).', 'Filtra por tipo o busca una persona.'],
  };

  // ---------------------------------------------------------------- estado del panel
  const LOCAL = window.INSTINTIA_API || null; // demo publicada: el motor del bot corre en el navegador
  let datos = null; let pest = new URLSearchParams(location.hash.slice(1)).get('p') || localStorage.getItem('instintia:pest') || 'hoy';
  if (!SECCIONES.some(([id]) => id === pest)) pest = 'hoy';
  // En la demo publicada, a la izquierda hay un móvil para escribir como un cliente: aquí los chats solo se leen
  const DEMO_MOVIL = Boolean(window.INSTINTIA_DEMO_MOVIL);
  // Lo nuevo desde la última vez que se miró cada sección: número naranja en su pestaña y un aviso abajo
  const VISTO = 'instintia:visto';
  let visto = (() => { try { return JSON.parse(localStorage.getItem(VISTO)) || null; } catch { return null; } })();
  const claves = {
    agenda: () => datos.reservas.filter((r) => r.estado === 'confirmada').map((r) => String(r.id)),
    interesados: () => datos.interesados.map((i) => i.tel),
    conversaciones: () => datos.contactos.filter((c) => c.total).map((c) => `${c.tel}:${c.total}`),
  };
  const nuevos = (sec) => { if (!visto?.[sec]) return []; const v = new Set(visto[sec]); return claves[sec]().filter((k) => !v.has(k)); };
  function marcarVisto(sec) { if (!claves[sec] || !datos) return; visto = visto || {}; visto[sec] = claves[sec](); try { localStorage.setItem(VISTO, JSON.stringify(visto)); } catch { /* sin almacenamiento */ } }
  let recien = null; // { sec, claves }: lo nuevo que había al abrir la sección, para resaltarlo
  function resaltarRecien() {
    if (!recien || recien.sec !== pest || !recien.claves.size) return;
    for (const k of recien.claves) {
      const sel = pest === 'agenda' ? `.cita[data-cita="${CSS.escape(k)}"]` : pest === 'interesados' ? `tr[data-chat="${CSS.escape(k)}"]` : `.contacto[data-tel="${CSS.escape(k.split(':')[0])}"]`;
      document.querySelector(`#cont ${sel}`)?.classList.add('es-nuevo');
    }
    // la primera vez, se lleva lo nuevo a la vista (puede estar abajo del todo)
    if (!recien.mostrado) { recien.mostrado = true; const el = document.querySelector('#cont .es-nuevo'); if (el) setTimeout(() => el.scrollIntoView({ block: pest === 'agenda' ? 'center' : 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }), 350); }
  }
  let antes = null; // lo que había en la vuelta anterior, para avisar de lo que acaba de llegar
  function avisarNovedades() {
    if (!visto) { for (const k of Object.keys(claves)) marcarVisto(k); } // la primera vez, lo que ya había no cuenta como nuevo
    const ahora = { citas: new Set(claves.agenda()), inter: new Set(claves.interesados()), deriv: new Set(datos.derivados.map((d) => d.tel || d)) };
    if (antes) {
      const avisos = [];
      for (const r of datos.reservas) if (r.estado === 'confirmada' && !antes.citas.has(String(r.id))) avisos.push([`📅 Nueva orientación: ${r.nombre || 'sin nombre'} · ${diaLargo(r.fecha)} a las ${r.hora}`, 'agenda']);
      const conNombre = (n) => (n && !/^(cliente|número) nuevo$/i.test(n) ? n : '');
      for (const i of datos.interesados) if (!antes.inter.has(i.tel)) avisos.push([`🙋 Nuevo interesado${conNombre(i.nombre) ? `: ${i.nombre}` : ''}`, 'interesados']);
      for (const t of ahora.deriv) if (!antes.deriv.has(t)) avisos.push([`💬 ${conNombre(datos.contactos.find((c) => c.tel === t)?.nombre) || 'Alguien'} quiere hablar con una persona`, 'conversaciones']);
      if (avisos.length) {
        // el aviso lleva a la sección de lo más importante: una orientación, luego quien pide una persona, luego un interesado
        const sec = ['agenda', 'conversaciones', 'interesados'].find((x) => avisos.some((a) => a[1] === x));
        toast(avisos.slice(-2).map((a) => a[0]).join(' · '), false, sec !== pest ? { texto: 'Ver', fn: () => { irA(sec); setTimeout(() => { const n = $('pest'); const b = document.querySelector('.barra'); const cab = b && getComputedStyle(b).position === 'sticky' ? b.offsetHeight : 0; if (n) window.scrollTo({ top: Math.max(0, n.getBoundingClientRect().top + window.scrollY - cab - 10) }); }, 60); } } : null);
      }
    }
    antes = ahora;
    if (claves[pest]) marcarVisto(pest); // lo que se está mirando ya no es nuevo
  }
  let telSel = ''; let modoSim = true; let huella = ''; let diaSel = ''; let fInt = 'todos'; let verInt = 40; let qInt = ''; let fExp = ''; let fSit = ''; let fLog = 'todo'; let qLog = ''; let qChat = ''; let recordatorios = null;
  const borradores = {}; // textos a medio escribir en el chat, por teléfono
  const guiaAbierta = {};
  // Bienvenida: la primera vez, qué es el panel y cómo se lee (se cierra con «Entendido» y vuelve con «Ayuda»)
  const VISTA_BIENV = 'instintia:bienvenida-vista';
  let verBienvenida = !localStorage.getItem(VISTA_BIENV);
  function bienvenida() {
    if (!verBienvenida) return '';
    const demo = DEMO_MOVIL;
    return `<section class="bienv" aria-labelledby="bienvT">
      <div class="bienv-cab"><h3 id="bienvT">Así funciona el panel</h3><button type="button" class="btn p chico" data-a="bienvOk">Entendido</button></div>
      <ol>
        <li><b>El asistente contesta solo</b> por WhatsApp a quien escribe: le habla de las formaciones, aprende su perfil y le reserva la orientación gratuita.${demo ? ' Pruébalo en el <b>móvil de la izquierda</b>.' : ''}</li>
        <li><b>Aquí ves lo que pasa</b>, ordenado en pestañas. El número de cada pestaña dice cuántas cosas hay; en <b class="naranja">naranja</b>, lo nuevo desde la última vez que la abriste.</li>
        <li><b>Lo único que te toca</b> está en «Para hacer ahora»: contestar a quien pide una persona, marcar las orientaciones y enviar los recordatorios.</li>
        <li><b>¿Fechas, plazas o una respuesta nueva?</b> Ponlas en <b>Formaciones</b> o en <b>Asistente</b> y el asistente las dice al momento.</li>
      </ol>
      <p class="bienv-pie">Cada sección tiene su «¿Cómo se usa?». Esta ayuda vuelve con el botón <b>Ayuda</b> de arriba.</p>
    </section>`;
  }

  async function api(ruta, cuerpo) {
    const quien = $('soy').value.trim();
    if (LOCAL) { const r = await LOCAL(ruta, cuerpo, quien); if (r && r.error) throw new Error(r.error); return r; }
    const r = await fetch(ruta, cuerpo === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Quien': encodeURIComponent(quien) }, body: JSON.stringify(cuerpo) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
    return j;
  }
  const toast = (t, mal = false, acc = null) => {
    const el = $('toast'); el.textContent = t;
    if (acc) { const b = document.createElement('button'); b.type = 'button'; b.textContent = acc.texto; b.onclick = () => { el.className = ''; acc.fn(); }; el.append(b); }
    el.className = `ver${mal ? ' mal' : ''}${acc ? ' con-acc' : ''}`; clearTimeout(toast.t); toast.t = setTimeout(() => { el.className = ''; }, acc ? 6500 : 3800);
  };
  /** Pregunta de sí/no con el aspecto del panel (en vez de la ventana del navegador). */
  function pregunta(titulo, texto, ok = 'Aceptar', peligro = false) {
    return new Promise((res) => {
      const d = document.createElement('dialog'); d.className = 'pide';
      d.innerHTML = `<form method="dialog"><h3>${esc(titulo)}</h3>${texto ? `<p>${esc(texto)}</p>` : ''}<div class="b"><button class="btn" value="no" type="button" data-no>Cancelar</button><button class="btn ${peligro ? 'mal' : 'p'}" value="si">${esc(ok)}</button></div></form>`;
      document.body.append(d);
      const fin = (v) => { d.close(); d.remove(); res(v); };
      d.querySelector('[data-no]').onclick = () => fin(false);
      d.addEventListener('cancel', (e) => { e.preventDefault(); fin(false); });
      d.querySelector('form').onsubmit = (e) => { e.preventDefault(); fin(true); };
      d.showModal(); d.querySelector('.btn.p,.btn.mal').focus();
    });
  }

  // ---------------------------------------------------------------- ayudas de datos
  const serv = (id) => datos.servicios.find((s) => s.id === id) || { id, nombre: id };
  const MOD = { presencial: 'En la escuela', telefono: 'Por teléfono', video: 'Por videollamada' };
  const modalidad = (sid) => `<span class="mod">${ICO[sid] || ''}${esc(MOD[sid] || serv(sid).nombre)}</span>`;
  const perfilChips = (p = {}, interes = '') => {
    const v = (x) => x && x !== 'No lo dice';
    const l = [v(p.experiencia) && `<span class="etq">${esc(p.experiencia)}</span>`, v(p.situacion) && `<span class="etq">${esc(p.situacion)}</span>`, v(p.procedencia) && `<span class="etq azul">📍 ${esc(p.procedencia)}</span>`, (interes || p.interes) && `<span class="etq oro">🎓 ${esc(interes || p.interes)}</span>`].filter(Boolean);
    return l.length ? `<div class="perf">${l.join('')}</div>` : '';
  };
  const FASE = { conversa: ['Solo ha escrito', 'aviso'], cita: ['Orientación pedida', 'azul'], orientado: ['Orientado', 'bien'], no_vino: ['No vino', 'mal'] };
  const fase = (f) => { const [t, c] = FASE[f] || FASE.conversa; return `<span class="etq ${c}">${t}</span>`; };
  const hoyISO = () => datos.hoy;
  const citasDe = (iso) => datos.reservas.filter((r) => r.fecha === iso && r.estado !== 'cancelada').sort((a, b) => a.hora.localeCompare(b.hora));
  const pasadaSinMarcar = (r) => r.estado === 'confirmada' && r.fecha === hoyISO() && new Date(`${r.fecha}T${r.hora}:00`).getTime() + (r.duracion || 30) * 60000 < Date.now();
  const avisosAbiertos = () => datos.avisos.filter((a) => !a.resuelto);
  const tareas = () => {
    const l = [];
    for (const a of avisosAbiertos()) l.push({ tipo: 'aviso', a });
    for (const r of datos.reservas.filter(pasadaSinMarcar)) l.push({ tipo: 'marcar', r });
    if (recordatorios?.lista?.some((x) => !x.enviado)) l.push({ tipo: 'recordatorios', n: recordatorios.lista.filter((x) => !x.enviado).length });
    return l;
  };
  const QUE_CUENTA = {
    hoy: ['cosa por hacer hoy', 'cosas por hacer hoy'], agenda: ['orientación pendiente hoy', 'orientaciones pendientes hoy'],
    interesados: ['interesado nuevo esta semana', 'interesados nuevos esta semana'], conversaciones: ['persona espera que le contestéis', 'personas esperan que les contestéis'],
    asistente: ['pregunta sin respuesta', 'preguntas sin respuesta'],
  };
  const cuenta = {
    hoy: () => tareas().length,
    agenda: () => citasDe(hoyISO()).filter((r) => r.estado === 'confirmada').length,
    interesados: () => datos.interesados.filter((i) => i.fase === 'conversa' && Date.now() - i.ultimo < 7 * 864e5).length,
    conversaciones: () => -datos.derivados.length,
    formaciones: () => 0,
    asistente: () => datos.sinEntender.length,
    cifras: () => 0, actividad: () => 0,
  };

  // ---------------------------------------------------------------- pestañas y cabecera
  const ultimosNuevos = {};
  function pintarPestanas() {
    $('pest').innerHTML = SECCIONES.map(([id, nom, c]) => {
      let n = cuenta[id](); const mal = n < 0; n = Math.abs(n);
      const nv = claves[id] && pest !== id ? nuevos(id).length : 0;
      const qc = QUE_CUENTA[id]; const dice = qc ? `${n} ${n === 1 ? qc[0] : qc[1]}` : `${n} pendientes`;
      const badge = mal && n ? `<span class="n mal" title="${dice}" aria-label="${dice}">${n}</span>` : nv ? `<span class="n nuevo" title="${nv} ${nv === 1 ? 'novedad' : 'novedades'} desde la última vez que lo miraste" aria-label="${nv} ${nv === 1 ? 'nuevo' : 'nuevos'}">${nv}</span>` : n ? `<span class="n" title="${dice}" aria-label="${dice}">${n}</span>` : '';
      const salta = nv > (ultimosNuevos[id] || 0); ultimosNuevos[id] = nv;
      return `<button role="tab" type="button" id="t-${id}" data-p="${id}" style="--c:${c}" aria-selected="${pest === id}" aria-controls="cont"${salta ? ' class="salta"' : ''}><span class="ico">${ICO[id]}</span>${nom}${badge}</button>`;
    }).join('');
  }
  function pintarCabecera() {
    const c = (SECCIONES.find(([id]) => id === pest) || SECCIONES[0])[2];
    document.documentElement.style.setProperty('--sec', c);
    const nom = (SECCIONES.find(([id]) => id === pest) || SECCIONES[0])[1];
    $('sec').innerHTML = `<div class="sec"><div><h2>${esc(nom)}</h2><p>${esc(DESC[pest])}</p></div></div><details class="guia" ${guiaAbierta[pest] ? 'open' : ''}><summary>¿Cómo se usa?</summary><ol>${GUIA[pest].map((x) => `<li>${esc(x)}</li>`).join('')}</ol></details>`;
    $('sec').querySelector('details').addEventListener('toggle', (e) => { guiaAbierta[pest] = e.target.open; });
    const eb = $('estadoBot');
    eb.className = `chip${datos.botPausado ? ' pausa' : ''}`; eb.querySelector('span').textContent = datos.botPausado ? 'Asistente en pausa' : `Asistente activo${datos.whatsappReal ? ' · WhatsApp' : ''}`;
    const ee = $('estadoEquipo'); ee.className = `chip${datos.apertura.abierto ? '' : ' cerrado'}`;
    ee.querySelector('span').textContent = datos.apertura.abierto ? 'Orientadores disponibles' : 'Orientadores fuera de horario'; ee.title = datos.apertura.texto;
    $('chipDemo').hidden = !datos.demo; $('reiniciar').hidden = !datos.demo;
  }

  // ---------------------------------------------------------------- HOY
  function saludo() { const h = new Date().getHours(); return h < 6 ? 'Buenas noches.' : h < 14 ? 'Buenos días.' : h < 21 ? 'Buenas tardes.' : 'Buenas noches.'; }
  function kpi(c, ico, num, txt, ir) { return `<button class="kpi" type="button" style="--c:${c}" data-ir="${ir}"><span class="ico">${ico}</span><span><b>${num}</b><span>${esc(txt)}</span></span></button>`; }
  function filaCita(r, conFecha = false) {
    const acc = r.estado === 'confirmada'
      ? `<button class="btn bien chico" data-a="atendida" data-id="${esc(r.id)}">Atendida</button><button class="btn chico" data-a="no_vino" data-id="${esc(r.id)}">No vino</button>${conFecha ? `<button class="btn mal chico" data-a="cancelar" data-id="${esc(r.id)}">Cancelar</button>` : ''}`
      : `<span class="etq ${r.estado === 'atendida' ? 'bien' : 'mal'}">${r.estado === 'atendida' ? 'Atendida' : 'No vino'}</span>`;
    const inter = datos.interesados.find((i) => i.tel === r.tel);
    return `<article class="cita ${esc(r.estado)}" data-cita="${esc(r.id)}"><div class="hora">${esc(r.hora)}<small>${r.duracion || 30} min</small></div>
      <div><b>${esc(r.nombre)}</b> · ${modalidad(r.servicio)}${pasadaSinMarcar(r) ? ' <span class="etq aviso">Falta marcar si vino</span>' : ''}${perfilChips(r.perfil || inter?.perfil, r.perfil?.interes || inter?.interes)}${r.notaCliente ? `<p class="nota-cita">📝 ${esc(r.notaCliente)}</p>` : ''}</div>
      <div class="acc">${acc}<button class="btn chico" data-chat="${esc(r.tel)}">Chat</button></div></article>`;
  }
  function vistaHoy() {
    const t0 = tareas(); const hoy = citasDe(hoyISO());
    // muchas orientaciones sin marcar: una sola tarea, que se marcan en la columna de al lado
    const sinMarcar = t0.filter((x) => x.tipo === 'marcar');
    const t = sinMarcar.length >= 3 ? [...t0.filter((x) => x.tipo !== 'marcar'), { tipo: 'marcarVarias', rs: sinMarcar.map((x) => x.r) }] : t0;
    const nuevos = datos.interesados.filter((i) => i.alta && Date.now() - i.alta < 7 * 864e5).length;
    const tarea = (x) => {
      if (x.tipo === 'aviso') {
        const a = x.a; const queja = a.tipo === 'queja'; const quien = a.nombre && a.nombre !== 'Número nuevo' ? a.nombre : telBonito(a.tel || '');
        return `<div class="tarea" style="--c:${queja ? 'var(--mal)' : 'var(--aviso)'}"><div class="t"><b>${queja ? 'Queja: contestar' : a.tipo === 'cierre' ? 'Día sin orientación con citas' : a.tipo === 'envio' ? 'Mensaje sin entregar' : (a.tema ? `${esc(quien)}: ${esc(a.tema)}` : `${esc(quien)} quiere hablar con alguien`)}</b><p>${esc(a.texto.split('\n')[0].slice(0, 200))} · ${hace(a.ts)}${a.responsable ? ` · lo lleva ${esc(a.responsable)}` : ''}</p></div>
          <div class="acc">${a.tel ? `<button class="btn p chico" data-chat="${esc(a.tel)}">${DEMO_MOVIL ? 'Ver el chat' : 'Contestar'}</button>` : ''}<button class="btn chico" data-resolver="${esc(a.id)}" title="Quita este aviso de la lista">Resuelto</button></div></div>`;
      }
      if (x.tipo === 'marcarVarias') return `<div class="tarea" style="--c:var(--oro)"><div class="t"><b>${x.rs.length} orientaciones sin marcar</b><p>${x.rs.slice(0, 2).map((r) => `${esc(r.nombre)} (${esc(r.hora)})`).join(', ')} y ${plural(x.rs.length - 2, 'más', 'más')}. Márcalas al terminar cada una: así las estadísticas salen bien.</p></div><div class="acc"><button class="btn p chico" data-ir="agenda">Marcar en la agenda</button></div></div>`;
      if (x.tipo === 'marcar') return `<div class="tarea" style="--c:var(--oro)"><div class="t"><b>¿Se atendió a ${esc(x.r.nombre)}?</b><p>Orientación de las ${esc(x.r.hora)} · ${esc(MOD[x.r.servicio] || '')}</p></div><div class="acc"><button class="btn bien chico" data-a="atendida" data-id="${esc(x.r.id)}">Atendida</button><button class="btn chico" data-a="no_vino" data-id="${esc(x.r.id)}">No vino</button></div></div>`;
      return `<div class="tarea" style="--c:#2f6fd0"><div class="t"><b>Recordatorios de mañana</b><p>${plural(x.n, 'persona tiene', 'personas tienen')} orientación mañana y aún no se les ha recordado.</p></div><div class="acc"><button class="btn p chico" data-ir="agenda" data-recordar>Revisar y enviar</button></div></div>`;
    };
    return `${bienvenida()}<p class="hola"><b>${saludo()}</b> ${t0.length ? `Tienes ${plural(t0.length, 'cosa', 'cosas')} por hacer.` : 'Todo al día: el asistente se encarga del resto.'}</p>
      <div class="kpis">
        ${kpi('#1f6f50', ICO.hoy, hoy.length, `Orientaciones hoy${hoy.length ? ` · ${hoy.filter((r) => r.estado !== 'confirmada').length} hechas` : ''}`, 'agenda')}
        ${kpi('#c23f7c', ICO.interesados, nuevos, 'Interesados nuevos esta semana', 'interesados')}
        ${kpi('#e0731b', ICO.persona, datos.derivados.length, 'Esperan a una persona', 'conversaciones')}
        ${kpi('#6b4fd0', ICO.pregunta, datos.sinEntender.length, 'Preguntas sin respuesta', 'asistente')}
      </div>
      <div class="dos ancha hoy-dos">
        <div class="caja"><h3>Para hacer ahora <span class="cuenta">${t0.length}</span></h3>${t.length ? t.map(tarea).join('') : '<div class="vacio"><b>Nada pendiente</b>Cuando alguien pida hablar con una persona, aparecerá aquí.</div>'}</div>
        <div class="caja"><h3>Orientaciones de hoy <small>${esc(diaLargo(hoyISO()))}</small></h3>${hoy.length ? hoy.map((r) => filaCita(r)).join('') : '<div class="vacio"><b>Hoy no hay orientaciones</b>Las que cierre el asistente aparecerán aquí.</div>'}</div>
      </div>`;
  }

  // ---------------------------------------------------------------- AGENDA
  function vistaAgenda() {
    if (!diaSel || !datos.dias.some((d) => d.fecha === diaSel)) diaSel = hoyISO();
    const dias = datos.dias.map((d) => { const n = citasDe(d.fecha).length; return `<button type="button" data-dia="${d.fecha}" aria-pressed="${d.fecha === diaSel}" class="${d.cerrado || !d.tramos.length ? 'cerrado' : ''}"><b>${esc(d.fecha === hoyISO() ? 'Hoy' : diaCorto(d.fecha))}</b><small>${d.cerrado ? 'sin orientación' : !d.tramos.length ? 'cerrado' : plural(n, 'cita', 'citas')}</small></button>`; }).join('');
    const l = citasDe(diaSel); const dia = datos.dias.find((d) => d.fecha === diaSel);
    const rec = recordatorios;
    return `<div class="dias" role="group" aria-label="Elegir día">${dias}</div>
      <div class="dos ancha">
        <div class="caja"><h3>${esc(diaLargo(diaSel))} <span class="cuenta">${l.length}</span></h3>
          ${dia?.cerrado ? `<p class="nota">Día sin orientación${esc(datos.cierres.find((c) => c.fecha === diaSel)?.motivo ? `: ${datos.cierres.find((c) => c.fecha === diaSel).motivo}` : '')}.</p>` : dia?.tramos?.length ? `<p class="nota">Horario de orientación: ${dia.tramos.map(([a, b]) => `${a}-${b}`).join(' y ')}</p>` : ''}
          ${l.length ? l.map((r) => filaCita(r, true)).join('') : '<div class="vacio"><b>Sin orientaciones este día</b>El asistente ofrece los huecos libres a quien escribe.</div>'}</div>
        <div>
          <div class="caja"><h3>Recordatorios de mañana</h3>
            ${!rec ? '<p class="nota">Cargando…</p>' : !rec.lista.length ? '<p class="nota">Mañana no hay orientaciones.</p>' : `<p class="nota">Marca a quién enviárselo y pulsa «Enviar recordatorios»: a cada persona le llega un WhatsApp con su hora y botones para confirmar o cancelar.</p>
              ${rec.lista.map((x) => `<label class="tarea" style="--c:#2f6fd0"><span class="t"><b>${esc(x.hora)} · ${esc(x.nombre)}</b><p>${esc(x.servicio)}${x.enviado ? ` · enviado ${hace(x.enviado)}` : ''}</p></span>${x.enviado ? '<span class="etq bien">Enviado</span>' : `<input type="checkbox" data-n="${esc(x.numero)}" checked aria-label="Enviar a ${esc(x.nombre)}">`}</label>`).join('')}
              ${rec.lista.some((x) => !x.enviado) ? '<button class="btn p" data-a="recordar">Enviar recordatorios</button>' : ''}`}
          </div>
          <div class="caja"><h3>Días sin orientación</h3><p class="nota">El asistente no dará huecos esos días.</p>
            <div class="filtros"><input type="date" id="cierreFecha" min="${hoyISO()}" aria-label="Día" style="max-width:170px"><input type="text" id="cierreMotivo" maxlength="80" placeholder="Motivo (opcional)" aria-label="Motivo" style="max-width:220px"><button class="btn" data-a="cierre">Marcar</button></div>
            ${datos.cierres.length ? datos.cierres.map((c) => `<div class="tarea" style="--c:var(--tenue)"><div class="t"><b>${esc(diaLargo(c.fecha))}</b>${c.motivo ? `<p>${esc(c.motivo)}</p>` : ''}</div><div class="acc"><button class="btn chico" data-a="cierre_borrar" data-id="${esc(c.id)}">Quitar</button></div></div>`).join('') : ''}
          </div>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------- INTERESADOS
  function vistaInteresados() {
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const todos = datos.interesados;
    const n = (f) => todos.filter((i) => i.fase === f).length;
    const l = todos.filter((i) => (fInt === 'todos' || i.fase === fInt) && (!fExp || i.perfil.experiencia === fExp) && (!fSit || i.perfil.situacion === fSit)
      && (!qInt || norm(`${i.nombre} ${i.tel} ${i.interes} ${i.perfil.procedencia || ''}`).includes(norm(qInt))));
    listaInt = l;
    const ops = (k) => [...new Set(todos.map((i) => i.perfil[k]).filter((x) => x && x !== 'No lo dice'))].sort();
    const chip = (id, t, c) => `<button type="button" data-fint="${id}" aria-pressed="${fInt === id}">${t} (${c})</button>`;
    return `<div class="filtros"><div class="chips" role="group" aria-label="En qué punto está">${chip('todos', 'Todos', todos.length)}${chip('conversa', 'Solo han escrito', n('conversa'))}${chip('cita', 'Orientación pedida', n('cita'))}${chip('orientado', 'Ya orientados', n('orientado'))}${chip('no_vino', 'No vinieron', n('no_vino'))}</div>
      <select id="fExp" aria-label="Experiencia" style="max-width:210px"><option value="">Cualquier experiencia</option>${ops('experiencia').map((x) => `<option ${x === fExp ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <select id="fSit" aria-label="Estudia o trabaja" style="max-width:190px"><option value="">Cualquier situación</option>${ops('situacion').map((x) => `<option ${x === fSit ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <input type="search" id="qInt" class="buscar" placeholder="Buscar nombre, curso o ciudad" value="${esc(qInt)}" aria-label="Buscar interesados">${l.length ? `<button type="button" class="btn chico" data-csv title="Descarga a un archivo que abre Excel las personas que ves con estos filtros">Descargar en Excel (${l.length})</button>` : ''}</div>
      <div class="caja">${l.length ? `<table class="tabla-movil"><thead><tr><th>Persona</th><th>Perfil</th><th>En qué paso está</th><th>Orientación</th><th>Último mensaje</th></tr></thead><tbody>
        ${l.slice(0, verInt).map((i) => `<tr class="fila" data-chat="${esc(i.tel)}" tabindex="0"><td><b>${esc(i.nombre)}</b><small>${esc(telBonito(i.tel))}</small></td><td>${perfilChips(i.perfil, i.interes) || '<small>Aún no lo ha contado</small>'}</td><td>${fase(i.fase)}${i.derivado ? ' <span class="etq aviso">Espera a una persona</span>' : ''}</td><td>${i.proxima ? `${esc(diaCorto(i.proxima.fecha))} · ${esc(i.proxima.hora)}<small>${esc(MOD[i.proxima.servicio] || '')}</small>` : '<small class="vacia">—</small>'}</td><td>${esc(hace(i.ultimo))}<small>${i.mensajes ? plural(i.mensajes, 'mensaje', 'mensajes') : 'sin mensajes en el chat'}</small></td></tr>`).join('')}
      </tbody></table>${l.length > verInt ? `<div class="mas-filas"><button type="button" class="btn" data-masint>Ver ${Math.min(40, l.length - verInt)} más <small>(quedan ${l.length - verInt})</small></button></div>` : ''}` : '<div class="vacio"><b>Nadie con esos filtros</b>Prueba a quitar alguno.</div>'}</div>`;
  }

  // «Descargar lista»: las personas que se ven con los filtros, en un CSV que abre Excel (separado por «;» y con BOM)
  let listaInt = [];
  const FASE_TXT = { conversa: 'Solo ha escrito', cita: 'Con orientación', orientado: 'Orientado', no_vino: 'No vino' };
  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-csv]')) return;
    // un nombre como «=HYPERLINK(…)» no puede ser una fórmula al abrirlo en Excel (los teléfonos con + sí se quedan igual)
    const c = (x) => { const s = String(x ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) && !/^\+[\d ]+$/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
    const f = (ts) => (ts ? new Date(ts).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '');
    const filas = [['Nombre', 'Teléfono', 'Le interesa', 'Experiencia', 'Estudia o trabaja', 'Desde', 'Punto', 'Próxima orientación', 'Último mensaje']]
      .concat(listaInt.map((i) => [i.nombre, telBonito(i.tel), i.interes, i.perfil.experiencia, i.perfil.situacion, i.perfil.procedencia, FASE_TXT[i.fase] || i.fase, i.proxima ? `${i.proxima.fecha} ${i.proxima.hora}` : '', f(i.ultimo)]));
    const blob = new Blob(['\ufeff' + filas.map((r) => r.map(c).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `interesados-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`Lista descargada: ${plural(listaInt.length, 'persona', 'personas')}`);
  });

  // ---------------------------------------------------------------- CONVERSACIONES
  function burbuja(m) {
    const msg = m.msg || {}; const suyo = m.dir === 'in';
    let extra = '';
    if (msg.type === 'buttons') extra = `<div class="acc">${(msg.buttons || []).map((b) => `<button type="button" data-id="${esc(b.id)}" data-titulo="${esc(b.title)}">${esc(b.title)}</button>`).join('')}</div>`;
    else if (msg.type === 'list') extra = `<div class="acc"><button type="button" data-lista="${esc(m.id)}">☰ ${esc(msg.button)}</button></div>`;
    return `<div class="m ${suyo ? 'in' : 'out'}"><div class="b">${m.autor === 'staff' ? `<div class="tag">Equipo de Instintia</div>` : ''}${fmt(msg.text || '')}<div class="h">${hora(m.ts)}</div>${m.fallo ? `<div class="fallo">⚠ No entregado: ${esc(m.fallo)} <button class="enlace" data-reintentar="${esc(m.id)}">Reintentar</button></div>` : ''}</div>${extra}</div>`;
  }
  function vistaConversaciones() {
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const cs = datos.contactos.filter((c) => c.total || (c.fijo && !DEMO_MOVIL)).filter((c) => !qChat || norm(`${c.nombre} ${c.tel}`).includes(norm(qChat)));
    if (!telSel && cs.length) { telSel = (cs.find((c) => c.derivado) || cs[0]).tel; modoSim = !cs.find((c) => c.tel === telSel)?.derivado; setTimeout(() => refrescar(true)); }
    if (datos.chatDe !== undefined && datos.chatDe !== telSel) setTimeout(() => refrescar(true));
    const yo = datos.contactos.find((c) => c.tel === telSel);
    const real = yo?.canal === 'whatsapp';
    const comoInteresado = !real && modoSim && !yo?.derivado;
    const inter = datos.interesados.find((i) => i.tel === telSel);
    const SUG = datos.sugerencias || [];
    const lista = cs.map((c) => `<button type="button" class="contacto" data-tel="${esc(c.tel)}" aria-current="${c.tel === telSel}"><span class="avatar ${c.cliente ? '' : 'gris'}">${esc(iniciales(c.nombre))}</span><span class="txt"><b>${esc(c.nombre)}</b><small>${esc(c.ultimo || (c.fijo ? 'Número de prueba: escribe como si fueras él' : 'Aún no ha escrito'))}</small></span><time>${c.ts ? esc(hace(c.ts)) : ''}</time>${c.derivado ? '<i class="espera" title="Espera a una persona"></i>' : ''}</button>`).join('');
    const chat = datos.chat.length ? datos.chat.map(burbuja).join('') : `<div class="sugs"><p>Escribe como si fueras un futuro alumno, o prueba una frase:</p>${SUG.map((s) => `<button type="button" data-sug>${esc(s)}</button>`).join('')}</div>`;
    return `<div class="conv">
      <div class="caja lista-chats"><input type="search" id="qChat" placeholder="Buscar chat" value="${esc(qChat)}" aria-label="Buscar chat">${datos.demo && !DEMO_MOVIL ? '<button class="btn chico" data-a="nuevo" style="margin-top:8px">+ Probar con un número nuevo</button>' : ''}<div class="cs">${lista || '<div class="vacio">Todavía no ha escrito nadie.</div>'}</div></div>
      <div class="movil" id="movil">
        <div class="cab"><span class="avatar">${esc(iniciales(yo?.nombre))}</span><span><b>${esc(yo?.nombre || 'Elige un chat')}</b><small>${yo ? `${esc(telBonito(yo.tel))}${real ? ' · WhatsApp' : ' · de prueba'}${yo.derivado ? ' · espera a una persona del equipo' : ' · le contesta el asistente'}` : ''}</small></span></div>
        <div class="chat" id="chat" aria-live="polite">${yo ? chat : ''}</div>
        ${yo && DEMO_MOVIL && !real ? `<p class="solo-ver">Para escribir como ${esc(yo.nombre)}, usa el <b>móvil de la izquierda</b>. <button type="button" class="enlace" data-a="enmovil">Abrir este chat en el móvil</button></p>` : ''}
        ${yo && !(DEMO_MOVIL && !real) ? `${!real ? `<div class="modo" role="group" aria-label="Quién escribe"><button type="button" data-modo="sim" aria-pressed="${comoInteresado}">Escribo como el interesado</button><button type="button" data-modo="staff" aria-pressed="${!comoInteresado}">Escribo como la escuela</button></div>` : ''}
        <form class="escribe" id="formChat"><input id="texto" autocomplete="off" maxlength="1000" placeholder="${comoInteresado ? 'Escribe como un futuro alumno…' : 'Contesta como la escuela (el asistente se calla en este chat)…'}" aria-label="Mensaje"><button type="submit" aria-label="Enviar">${ICO.enviar}</button></form>` : ''}
      </div>
      <div class="caja ficha">${yo ? `<h3>${esc(inter?.nombre || yo.nombre)}</h3>${inter ? `<p>${fase(inter.fase)}</p>` : ''}
        <dl><dt>Teléfono</dt><dd>${esc(telBonito(yo.tel))}</dd>${inter?.interes ? `<dt>Le interesa</dt><dd>${esc(inter.interes)}</dd>` : ''}${inter?.perfil?.experiencia ? `<dt>Experiencia</dt><dd>${esc(inter.perfil.experiencia)}</dd>` : ''}${inter?.perfil?.situacion ? `<dt>Ahora</dt><dd>${esc(inter.perfil.situacion)}</dd>` : ''}${inter?.perfil?.procedencia ? `<dt>Desde</dt><dd>${esc(inter.perfil.procedencia)}</dd>` : ''}${inter?.proxima ? `<dt>Orientación</dt><dd>${esc(diaLargo(inter.proxima.fecha))}, ${esc(inter.proxima.hora)} · ${esc(MOD[inter.proxima.servicio] || '')}</dd>` : ''}</dl>
        <div class="acc">${yo.derivado ? '<button class="btn p" data-a="devolver">Devolver al asistente</button>' : ''}${real ? `<a class="btn wa" href="https://wa.me/${esc(yo.tel)}" target="_blank" rel="noopener">Abrir en WhatsApp</a>` : ''}</div>
        ${yo.derivado ? '<p class="nota" style="margin-top:10px">Mientras le atiende una persona, el asistente no contesta en este chat.</p>' : ''}` : '<p class="nota">Elige un chat de la lista.</p>'}</div>
    </div>`;
  }
  function abrirLista(idMsg) {
    const m = datos.chat.find((x) => x.id === idMsg); if (!m) return;
    const f = document.createElement('div'); f.className = 'hoja-fondo';
    f.innerHTML = `<div class="hoja" role="dialog" aria-label="${esc(m.msg.button)}"><h4>${esc(m.msg.sections?.[0]?.title || 'Opciones')}</h4>${(m.msg.sections || []).flatMap((s) => s.rows).map((r) => `<button type="button" class="fila" data-id="${esc(r.id)}" data-titulo="${esc(r.title)}">${esc(r.title)}${r.description ? `<small>${esc(r.description)}</small>` : ''}</button>`).join('')}</div>`;
    f.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) escribirComoInteresado({ id: b.dataset.id, titulo: b.dataset.titulo }); if (b || e.target === f) f.remove(); };
    f.onkeydown = (e) => { if (e.key === 'Escape') f.remove(); };
    $('movil').append(f); f.querySelector('.fila')?.focus();
  }
  async function escribirComoInteresado(cuerpo) {
    const yo = datos.contactos.find((c) => c.tel === telSel);
    if (!yo || yo.canal === 'whatsapp') return;
    try { await api('/api/mensaje', { tel: telSel, ...cuerpo }); } catch (e) { toast(e.message, true); }
    await refrescar(true);
  }

  // ---------------------------------------------------------------- FORMACIONES
  function vistaFormaciones() {
    const tarjeta = (c) => {
      const v = c.conv || {}; const t = c.convTxt || {};
      const dice = t.hay ? `${[t.inicio && `empieza el <b>${esc(t.inicio)}</b>`, t.plazo && `inscripción hasta el <b>${esc(t.plazo)}</b>`, `<b>${esc(t.etiqueta.toLowerCase())}</b>`].filter(Boolean).join(' · ')}` : 'que fechas, plazas y precio los da el equipo de orientación';
      return `<article class="curso ${c.oculto ? 'oculto' : ''}" data-curso="${esc(c.id)}"><header><b>${esc(c.corto)}</b><small>${[c.horas && `${c.horas} h`, c.modalidad, c.oficial && `Oficial · ${c.codigo}`].filter(Boolean).map(esc).join(' · ')}</small></header>
        <div class="conv-f"><label class="campo">Inicio<input type="text" name="inicio" maxlength="40" placeholder="p. ej. 12 de enero" value="${esc(v.inicio || '')}"></label><label class="campo">Inscripción hasta<input type="text" name="plazo" maxlength="40" placeholder="p. ej. 20 dic." value="${esc(v.plazo || '')}"></label>
        <label class="campo">Plazas libres<input type="number" name="plazas" min="0" max="999" inputmode="numeric" placeholder="p. ej. 12" value="${esc(v.plazas ?? '')}"></label><label class="campo">Inscripción<select name="estado" title="«Según las plazas»: abierta; con 5 plazas o menos, «últimas plazas»; con 0, completa"><option value="">Según las plazas</option>${[['abierta', 'Inscripción abierta'], ['ultimas', 'Últimas plazas'], ['completa', 'Completa'], ['cerrada', 'Cerrada']].map(([k, n]) => `<option value="${k}" ${v.estado === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
        <p class="dice">🤖 El asistente dice ${dice}.</p>
        <footer><label class="interruptor" title="Se guarda al momento. Si la apagas, el asistente deja de proponer esta formación (no se borra)"><input type="checkbox" data-oculto="${esc(c.id)}" ${c.oculto ? '' : 'checked'}> ${c.oculto ? 'Oculta: el asistente no la ofrece' : 'El asistente la ofrece'}</label><span><button class="btn chico" data-a="conv_borrar" data-id="${esc(c.id)}" ${t.hay ? '' : 'hidden'}>Vaciar</button> <button class="btn p chico" data-a="conv" data-id="${esc(c.id)}">Guardar</button></span></footer></article>`;
    };
    const conFecha = datos.cursos.filter((c) => c.convTxt?.hay).length;
    return `<div class="caja" style="margin-bottom:16px;border-left:3px solid var(--sec)"><b>El asistente nunca inventa fechas, plazas ni precios.</b> <span class="nota">Ahora mismo ${conFecha ? `tiene convocatoria ${plural(conFecha, 'formación', 'formaciones')}` : 'ninguna formación tiene convocatoria puesta'}: del resto dice que lo cuenta el equipo de orientación (y ofrece la cita).</span></div>
      ${datos.bloques.map((b) => { const l = datos.cursos.filter((c) => c.bloque === b.id); return l.length ? `<section class="bloque"><h3>${esc(b.nombre)} <small>${esc(b.txt || '')}</small></h3><div class="cursos">${l.map(tarjeta).join('')}</div></section>` : ''; }).join('')}`;
  }

  // al tocar una convocatoria, que se vea que falta guardar (lo que dirá el asistente se calcula al guardar)
  const sinGuardar = (e) => { const card = e.target.closest?.('article.curso'); if (!card || !e.target.closest('.conv-f, .campo')) return; const p = card.querySelector('.dice'); if (p && !p.classList.contains('pendiente')) { p.classList.add('pendiente'); p.textContent = '✏️ Cambios sin guardar: pulsa «Guardar» para que el asistente lo diga.'; } };
  document.addEventListener('input', sinGuardar); document.addEventListener('change', sinGuardar);

  // ---------------------------------------------------------------- ASISTENTE
  function vistaAsistente() {
    const sin = datos.sinEntender;
    return `<div class="dos">
      <div>
        <div class="caja"><h3>Preguntas sin respuesta <span class="cuenta">${sin.length}</span></h3><p class="nota">Lo que el asistente no supo contestar. Enséñale la respuesta y la próxima vez la dirá él.</p>
          ${sin.length ? sin.slice(0, 40).map((x) => `<div class="tarea" style="--c:#6b4fd0"><div class="t"><b>«${esc(x.texto.slice(0, 160))}»</b><p>${x.veces > 1 ? `${x.veces} veces · ` : ''}${hace(x.ts)}${x.paso ? ` · ${esc(x.paso)}` : ''}</p></div><div class="acc"><button class="btn p chico" data-ensenar="${esc(x.id)}">Enseñar respuesta</button><button class="btn chico" data-revisado="${esc(x.id)}">Ignorar</button></div></div>`).join('') : '<div class="vacio"><b>Nada pendiente</b>El asistente ha sabido contestar todo.</div>'}
        </div>
        <div class="caja" id="cajaEnsenar"><h3>Enseñar una respuesta</h3>
          <label class="campo">Pregunta de ejemplo (una por línea)<textarea id="ensEj" maxlength="800" placeholder="Ej.: ¿Se puede llegar en transporte público?"></textarea></label>
          <label class="campo" style="margin-top:8px">Qué debe contestar<textarea id="ensTx" maxlength="800" placeholder="La respuesta exacta que quiere dar la escuela"></textarea></label>
          <input type="hidden" id="ensIds"><div style="margin-top:10px"><button class="btn p" data-a="aprender">Guardar respuesta</button></div></div>
      </div>
      <div>
        <div class="caja"><h3>Asistente</h3>
          <label class="interruptor"><input type="checkbox" id="pausa" ${datos.botPausado ? '' : 'checked'}> ${datos.botPausado ? `En pausa desde ${esc(hace(datos.botPausado.ts))}${datos.botPausado.quien ? ` (${esc(datos.botPausado.quien)})` : ''}: todo pasa a una persona` : 'Activo: contesta solo, también de noche y en festivos'}</label>
          <p class="nota" style="margin-top:10px">Horario de las personas del equipo (cuando alguien puede contestar a quien pide una persona): ${esc(datos.horarioTxt.join(' · ').replace(/^Orientación de /, 'de '))}</p></div>
        <div class="caja"><h3>Respuestas que le has enseñado <span class="cuenta">${datos.aprendidas.length}</span></h3>
          ${datos.aprendidas.length ? datos.aprendidas.map((a) => `<div class="tarea" style="--c:var(--bien)"><div class="t"><b>${esc(a.ejemplos.join(' · ').slice(0, 140))}</b><p>${esc(a.texto.slice(0, 220))}${a.usos ? ` · usada ${a.usos} ${a.usos === 1 ? 'vez' : 'veces'}` : ''}</p></div><div class="acc"><button class="btn chico" data-a="aprendida_borrar" data-id="${esc(a.id)}">Quitar</button></div></div>`).join('') : '<p class="nota">Todavía ninguna.</p>'}</div>
        <div class="caja"><h3>Novedades</h3><p class="nota">El asistente las dice al saludar.</p>
          <div class="filtros"><input type="text" id="novTexto" maxlength="280" placeholder="Ej.: Jornada de puertas abiertas el sábado a las 11:00" aria-label="Texto de la novedad"><label class="nota" for="novHasta" style="align-self:center;margin:0">Hasta el (opcional)</label><input type="date" id="novHasta" aria-label="Hasta" title="Último día que el asistente la dice (opcional)" style="max-width:170px"><button class="btn" data-a="anuncio">Publicar</button></div>
          ${datos.anuncios.map((a) => `<div class="tarea" style="--c:var(--oro)"><div class="t"><b>${esc(a.texto)}</b><p>${a.hasta ? `Hasta el ${esc(diaLargo(a.hasta).toLowerCase())}` : 'Sin fecha de fin'}${datos.activos.includes(a.id) ? '' : ' · caducada'}</p></div><div class="acc"><button class="btn chico" data-a="anuncio_borrar" data-id="${esc(a.id)}">Quitar</button></div></div>`).join('')}</div>
      </div></div>`;
  }

  // ---------------------------------------------------------------- ESTADÍSTICAS
  function vistaCifras() {
    const I = datos.interesados; const e = datos.estadisticas || {};
    const conPerfil = I.filter((i) => Object.values(i.perfil || {}).some((v) => v && v !== 'No lo dice')).length;
    const conCita = I.filter((i) => i.fase !== 'conversa').length; const orient = I.filter((i) => i.fase === 'orientado').length;
    const pasos = [['Han escrito o pedido cita', I.length, '#1f6f50'], ['Han contado su perfil', conPerfil, '#c23f7c'], ['Han pedido orientación', conCita, '#2f6fd0'], ['Han hecho la orientación', orient, '#1f9d63']];
    const max = Math.max(1, I.length);
    const reparto = (k) => { const m = {}; for (const i of I) { const v = k === 'interes' ? i.interes : i.perfil?.[k]; if (v && v !== 'No lo dice') m[v] = (m[v] || 0) + 1; } const l = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 8); const mx = Math.max(1, ...l.map((x) => x[1])); return l.length ? `<div class="reparto">${l.map(([t, n]) => `<div class="r"><span title="${esc(t)}">${esc(t)}</span><div class="barra-h"><i style="width:${(n / mx) * 100}%"></i></div><b>${n}</b></div>`).join('')}</div>` : '<p class="nota">Aún no hay datos.</p>'; };
    const sem = (e.semanas || []).slice(-12); const mxS = Math.max(1, ...sem.map((s) => s.citas + s.faltas)) * 1.12;
    const W = 560; const H = 170; const bw = W / Math.max(1, sem.length);
    const graf = sem.length ? `<svg viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="Orientaciones por semana">${sem.map((s, i) => { const hc = (s.citas / mxS) * H; const hf = (s.faltas / mxS) * H; return `<rect x="${i * bw + 6}" y="${H - hc}" width="${bw - 12}" height="${hc}" rx="4" fill="#1f9d63"><title>${s.citas} atendidas</title></rect><rect x="${i * bw + 6}" y="${H - hc - hf}" width="${bw - 12}" height="${hf}" rx="4" fill="#d2412f"><title>${s.faltas} no vinieron</title></rect>${s.citas + s.faltas ? `<text x="${i * bw + bw / 2}" y="${Math.max(11, H - hc - hf - 4)}" text-anchor="middle" font-size="11" font-weight="700" fill="#3d4a42">${s.citas}${s.faltas ? `+${s.faltas}` : ''}</text>` : ''}<text x="${i * bw + bw / 2}" y="${H + 16}" text-anchor="middle" font-size="11" fill="#7d8880">${new Date(s.semana).getDate()}/${new Date(s.semana).getMonth() + 1}</text>`; }).join('')}</svg>` : '<p class="nota">Aún no hay datos.</p>';
    const calor = e.whatsapp?.calor; const mxC = calor ? Math.max(1, ...calor.flat()) : 1; const DS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
    const mapa = calor ? `<div class="calor">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<span>${DS[d]}</span>${calor[d].map((v, h) => `<i style="opacity:${v ? 0.15 + 0.85 * (v / mxC) : 0.05}" title="${DS[d]} ${h}:00 · ${v} mensajes"></i>`).join('')}`).join('')}<span></span>${Array.from({ length: 24 }, (_, h) => `<span style="text-align:center">${h % 6 === 0 ? h : ''}</span>`).join('')}</div>` : '';
    return `<div class="kpis">${kpi('#1f6f50', ICO.interesados, I.length, 'Interesados', 'interesados')}${kpi('#2f6fd0', ICO.agenda, e.kpi?.citas30 ?? 0, 'Orientaciones en 30 días', 'agenda')}${kpi('#1f9d63', ICO.conversaciones, e.whatsapp?.fuera ?? 0, 'Mensajes fuera de horario atendidos', 'conversaciones')}${kpi('#d2412f', ICO.persona, `${String(e.kpi?.faltasPct ?? 0).replace('.', ',')} %`, 'No vinieron (30 días)', 'agenda')}</div>
      <div class="dos igual">
        <div class="caja"><h3>Del primer mensaje a la orientación <small>desde el principio</small></h3><div class="embudo">${pasos.map(([t, n, c]) => `<div class="paso"><span>${esc(t)}</span><div class="barra-h"><i style="--c:${c};width:${(n / max) * 100}%"></i></div><b>${n}${n && I.length ? ` <small style="color:var(--suave);font-weight:500">${Math.round((n / I.length) * 100)}%</small>` : ''}</b></div>`).join('')}</div>${I.length >= 10 ? `<p class="resumen-embudo">De cada <b>10</b> personas que escriben, <b>${Math.round((orient / I.length) * 10)}</b> acaban haciendo la orientación${conCita > orient ? `; <b>${conCita - orient}</b> la pidieron y aún no la han hecho (pendientes o no vinieron)` : ''}.</p>` : ''}</div>
        <div class="caja graf"><h3>Orientaciones por semana <small><span style="color:#1f9d63">■</span> atendidas + <span style="color:#d2412f">■</span> no vinieron</small></h3>${graf}</div>
      </div>
      <div class="dos igual" style="margin-top:18px">
        <div class="caja"><h3>Formaciones que más interesan <small>personas interesadas</small></h3>${reparto('interes')}</div>
        <div class="caja"><h3>Experiencia previa</h3>${reparto('experiencia')}<h3 style="margin-top:16px">Ahora mismo…</h3>${reparto('situacion')}</div>
      </div>
      <div class="dos igual" style="margin-top:18px">
        <div class="caja"><h3>Desde dónde escriben</h3>${reparto('procedencia')}</div>
        <div class="caja"><h3>Cuándo escribe la gente <small>últimos 90 días</small></h3>${mapa || '<p class="nota">Aún no hay datos.</p>'}<p class="nota" style="margin-top:10px">Lo que llega fuera del horario del equipo lo contesta el asistente al momento.</p></div>
      </div>`;
  }

  // ---------------------------------------------------------------- ACTIVIDAD
  const TLOG = { cita: ['Orientación', '#1f9d63'], cambio: ['Cambio', '#2f6fd0'], cancelacion: ['Cancelación', '#d2412f'], atendida: ['Atendida', '#1f9d63'], no_vino: ['No vino', '#d2412f'], regla: ['Pide una persona', '#e0731b'], convocatoria: ['Formaciones', '#5b8a1c'], novedad: ['Novedad', '#1f6f50'], cierre: ['Día cerrado', '#5f6b78'], aprendida: ['Asistente', '#6b4fd0'], recordatorio: ['Recordatorio', '#2f6fd0'], sistema: ['Sistema', '#5f6b78'], traspaso: ['Traspaso', '#e0731b'] };
  function vistaActividad() {
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const ops = [...datos.operaciones].sort((a, b) => b.ts - a.ts).filter((o) => (fLog === 'todo' || o.tipo === fLog) && (!qLog || norm(`${o.detalle} ${o.nombre} ${o.quien}`).includes(norm(qLog)))).slice(0, 400);
    const tipos = [...new Set(datos.operaciones.map((o) => o.tipo))];
    const dias = []; for (const o of ops) { const d = isoDe(o.ts); let g = dias.at(-1); if (!g || g.d !== d) dias.push(g = { d, l: [] }); g.l.push(o); }
    return `<div class="filtros"><div class="chips" role="group" aria-label="Tipo"><button type="button" data-flog="todo" aria-pressed="${fLog === 'todo'}">Todo</button>${tipos.map((t) => `<button type="button" data-flog="${esc(t)}" aria-pressed="${fLog === t}">${esc((TLOG[t] || [t])[0])}</button>`).join('')}</div><input type="search" id="qLog" class="buscar" placeholder="Buscar persona o acción" value="${esc(qLog)}" aria-label="Buscar en la actividad"></div>
      <div class="caja">${dias.length ? dias.map((g) => `<div class="dia-log"><h4>${g.d === hoyISO() ? 'Hoy' : esc(diaLargo(g.d))}</h4>${g.l.map((o) => { const [t, c] = TLOG[o.tipo] || [o.tipo, '#5f6b78']; return `<div class="lg" style="--c:${c}"><time>${hora(o.ts)}</time><span class="tipo">${esc(t)}</span><span>${((n) => n ? `<b>${esc(n)}</b> · ` : '')(o.nombre || (o.tel && ((x) => x && !/^(cliente|número) nuevo$/i.test(x) ? x : '')(datos.contactos.find((c) => c.tel === o.tel)?.nombre)) || '')}${esc(o.detalle)}${o.quien && o.quien !== 'bot' ? ` <small style="color:var(--tenue)">· ${esc(o.quien)}</small>` : ''}</span></div>`; }).join('')}</div>`).join('') : '<div class="vacio">Nada con ese filtro.</div>'}</div>`;
  }

  // ---------------------------------------------------------------- pintar
  const VISTAS = { hoy: vistaHoy, agenda: vistaAgenda, interesados: vistaInteresados, conversaciones: vistaConversaciones, formaciones: vistaFormaciones, asistente: vistaAsistente, cifras: vistaCifras, actividad: vistaActividad };
  function huellaDe() {
    const d = datos;
    const base = { hoy: [d.avisos, d.reservas, d.derivados.length, d.sinEntender.length, recordatorios], agenda: [d.reservas, d.cierres, recordatorios, diaSel], interesados: [d.interesados, fInt, fExp, fSit, verInt],
      conversaciones: [d.contactos, d.chat, telSel, modoSim, qChat], formaciones: [d.cursos], asistente: [d.sinEntender, d.aprendidas, d.anuncios, d.botPausado], cifras: [d.interesados, d.estadisticas?.kpi], actividad: [d.operaciones.length, fLog] }[pest];
    return JSON.stringify([pest, base]);
  }
  function pintar(forzar = false) {
    if (!datos) return;
    avisarNovedades(); pintarPestanas(); pintarCabecera();
    const h = huellaDe();
    if (!forzar && h === huella) return;
    const cont = $('cont');
    // no se pisa lo que se está escribiendo: se guarda el foco y el texto y se recuperan
    const act = document.activeElement; const foco = act && cont.contains(act) && act.id ? { id: act.id, v: act.value, s: act.selectionStart } : null;
    if (act?.id === 'texto') borradores[telSel] = act.value;
    const cambiaVista = !huella.startsWith(JSON.stringify([pest]).slice(0, -1));
    huella = h;
    cont.innerHTML = VISTAS[pest]();
    cont.classList.toggle('entra', cambiaVista); if (cambiaVista) setTimeout(() => cont.classList.remove('entra'), 400);
    if ($('texto')) $('texto').value = borradores[telSel] || '';
    if (foco && $(foco.id)) { const el = $(foco.id); if (typeof foco.v === 'string' && el.value !== foco.v && el.type !== 'checkbox') el.value = foco.v; el.focus(); try { if (foco.s != null) el.setSelectionRange(foco.s, foco.s); } catch { /* */ } }
    const ch = $('chat'); if (ch) ch.scrollTop = ch.scrollHeight;
    resaltarRecien();
  }
  let pidiendo = false;
  async function refrescar(forzar = false) {
    if (pidiendo && !forzar) return; pidiendo = true;
    try {
      datos = await api(`/api/estado?tel=${encodeURIComponent(telSel)}`);
      if ((pest === 'hoy' || pest === 'agenda') && (!recordatorios || forzar || Date.now() - (recordatorios._ts || 0) > 30000)) { recordatorios = await api('/api/recordatorios'); recordatorios._ts = Date.now(); }
      pintar(forzar);
    } catch (e) { console.error(e); } finally { pidiendo = false; }
  }
  function irA(p, tel) {
    if (!SECCIONES.some(([id]) => id === p)) p = 'hoy'; // una pestaña que no existe (enlace viejo, error) no deja el panel roto
    if (p !== pest && window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' }); // otra pestaña empieza por arriba, no a media página
    // lo nuevo de esa sección se resalta al abrirla (el número de la pestaña dice cuánto; esto dice cuál)
    if (p !== pest && datos && claves[p]) {
      recien = { sec: p, claves: new Set(nuevos(p)) };
      // en la Agenda, se abre el día de la orientación nueva (puede no ser hoy)
      const r = p === 'agenda' && datos.reservas.filter((x) => recien.claves.has(String(x.id))).sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`))[0];
      if (r) diaSel = r.fecha;
    } else if (p !== pest) recien = null;
    pest = p; localStorage.setItem('instintia:pest', p); history.replaceState(null, '', `#p=${p}`);
    if (tel) { telSel = tel; modoSim = !datos.contactos.find((c) => c.tel === tel)?.derivado; }
    huella = ''; refrescar(true);
    $(`t-${p}`)?.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- eventos
  $('pest').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) irA(b.dataset.p); });
  $('pest').addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const i = SECCIONES.findIndex(([id]) => id === pest); const n = SECCIONES[(i + (e.key === 'ArrowRight' ? 1 : SECCIONES.length - 1)) % SECCIONES.length][0];
    e.preventDefault(); irA(n);
  });
  const panelAcc = (cuerpo) => api('/api/panel', cuerpo);
  const kit = (accion, d = {}) => api('/api/kit', { accion, ...d });
  async function hacer(fn, ok) { try { const r = await fn(); if (ok) toast(typeof ok === 'function' ? ok(r) : ok); } catch (e) { toast(e.message, true); } await refrescar(true); }

  $('cont').addEventListener('click', async (e) => {
    const t = e.target;
    const ir = t.closest('[data-ir]'); if (ir) { irA(ir.dataset.ir); return; }
    const chat = t.closest('[data-chat]'); if (chat && !t.closest('button:not([data-chat])')) { irA('conversaciones', chat.dataset.chat); return; }
    const dia = t.closest('[data-dia]'); if (dia) { diaSel = dia.dataset.dia; pintar(true); return; }
    const fi = t.closest('[data-fint]'); if (fi) { fInt = fi.dataset.fint; verInt = 40; pintar(true); return; }
    if (t.closest('[data-masint]')) { verInt += 40; pintar(true); return; }
    const fl = t.closest('[data-flog]'); if (fl) { fLog = fl.dataset.flog; pintar(true); return; }
    const ct = t.closest('[data-tel]'); if (ct) { telSel = ct.dataset.tel; modoSim = !datos.contactos.find((c) => c.tel === telSel)?.derivado; refrescar(true); return; }
    const md = t.closest('[data-modo]'); if (md) { modoSim = md.dataset.modo === 'sim'; pintar(true); $('texto')?.focus(); return; }
    const sg = t.closest('[data-sug]'); if (sg) { escribirComoInteresado({ texto: sg.textContent }); return; }
    const li = t.closest('[data-lista]'); if (li) { abrirLista(li.dataset.lista); return; }
    const bt = t.closest('#chat [data-id]'); if (bt) { escribirComoInteresado({ id: bt.dataset.id, titulo: bt.dataset.titulo }); return; }
    const re = t.closest('[data-reintentar]'); if (re) { hacer(() => kit('reintentar_mensaje', { tel: telSel, id: re.dataset.reintentar }), 'Mensaje entregado'); return; }
    const rs = t.closest('[data-resolver]'); if (rs) { hacer(() => api('/api/aviso/resolver', { id: rs.dataset.resolver }), 'Marcado como hecho'); return; }
    const rv = t.closest('[data-revisado]'); if (rv) { hacer(() => api('/api/sin-entender/revisado', { id: rv.dataset.revisado }), 'Quitada de la lista'); return; }
    const en = t.closest('[data-ensenar]'); if (en) { const x = datos.sinEntender.find((y) => y.id === en.dataset.ensenar); $('ensEj').value = x?.texto || ''; $('ensIds').value = x?.id || ''; $('ensTx').focus(); $('cajaEnsenar').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const a = t.closest('[data-a]'); if (!a) return;
    const id = a.dataset.id;
    switch (a.dataset.a) {
      case 'atendida': case 'no_vino': return hacer(() => panelAcc({ accion: a.dataset.a, id }), a.dataset.a === 'atendida' ? 'Marcada como atendida' : 'Marcada: no vino');
      case 'cancelar': { const r = datos.reservas.find((x) => x.id === id); if (!(await pregunta('¿Cancelar esta orientación?', r ? `${r.nombre}, ${diaLargo(r.fecha)} a las ${r.hora}. Le llegará un WhatsApp avisándole.` : '', 'Cancelar orientación', true))) return; return hacer(() => panelAcc({ accion: 'cancelar', id }), 'Orientación cancelada y avisada'); }
      case 'cierre': return hacer(() => panelAcc({ accion: 'cierre', fecha: $('cierreFecha').value, motivo: $('cierreMotivo').value }), (r) => (r.afectadas ? `Día marcado. Hay ${r.afectadas} citas ese día: cancélalas para avisarles.` : 'Día marcado sin orientación'));
      case 'cierre_borrar': return hacer(() => panelAcc({ accion: 'cierre_borrar', id }), 'Ese día vuelve a tener orientación');
      case 'recordar': { const numeros = [...document.querySelectorAll('#cont input[data-n]:checked')].map((x) => x.dataset.n); if (!numeros.length) return toast('Marca a quién enviárselo', true); recordatorios = null; return hacer(() => api('/api/recordatorios', { numeros }), (r) => `${plural(r.enviados?.length || 0, 'recordatorio enviado', 'recordatorios enviados')}`); }
      case 'anuncio': return hacer(() => panelAcc({ accion: 'anuncio', texto: $('novTexto').value, hasta: $('novHasta').value }), 'Novedad publicada: el asistente la dirá al saludar');
      case 'anuncio_borrar': return hacer(() => panelAcc({ accion: 'anuncio_borrar', id }), 'Novedad quitada');
      case 'aprender': { const ejemplos = $('ensEj').value.split('\n').map((x) => x.trim()).filter(Boolean); const ids = $('ensIds').value ? [$('ensIds').value] : []; return hacer(() => kit('aprender', { texto: $('ensTx').value, ejemplos, ids }), 'Aprendido: la próxima vez contestará eso'); }
      case 'aprendida_borrar': return hacer(() => kit('aprendida_borrar', { id }), 'Respuesta quitada');
      case 'conv': case 'conv_borrar': {
        const art = a.closest('[data-curso]'); const v = (n) => art.querySelector(`[name=${n}]`).value;
        const d = a.dataset.a === 'conv' ? { inicio: v('inicio'), plazo: v('plazo'), plazas: v('plazas'), estado: v('estado') } : {};
        return hacer(() => panelAcc({ accion: 'convocatoria', curso: id, ...d }), a.dataset.a === 'conv' ? 'Guardado: el asistente ya lo dice' : 'Convocatoria vaciada');
      }
      case 'devolver': return hacer(() => api('/api/staff/devolver', { tel: telSel }), 'El asistente vuelve a contestar en este chat');
      case 'bienvOk': { verBienvenida = false; try { localStorage.setItem(VISTA_BIENV, '1'); } catch { /* sin almacenamiento */ } huella = ''; pintar(true); return; }
      case 'enmovil': { window.dispatchEvent(new CustomEvent('instintia:abrir-en-movil', { detail: { tel: telSel } })); return; }
      case 'nuevo': { try { const r = await api('/api/contacto', {}); telSel = r.tel; modoSim = true; await refrescar(true); $('texto')?.focus(); } catch (x) { toast(x.message, true); } return; }
      default:
    }
  });
  $('cont').addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'fExp') { fExp = t.value; verInt = 40; pintar(true); }
    if (t.id === 'fSit') { fSit = t.value; verInt = 40; pintar(true); }
    if (t.dataset.oculto) hacer(() => panelAcc({ accion: 'curso_oculto', curso: t.dataset.oculto, oculto: !t.checked }), t.checked ? 'El asistente vuelve a ofrecerla' : 'El asistente deja de ofrecerla');
    if (t.id === 'pausa') hacer(() => kit('pausar_bot', { pausado: !t.checked }), t.checked ? 'Asistente activo' : 'Asistente en pausa: todo pasa a una persona');
  });
  $('cont').addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'qInt') { qInt = t.value; verInt = 40; pintar(true); }
    if (t.id === 'qLog') { qLog = t.value; pintar(true); }
    if (t.id === 'qChat') { qChat = t.value; pintar(true); }
    if (t.id === 'texto') borradores[telSel] = t.value;
  });
  $('cont').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('tr.fila')) irA('conversaciones', e.target.dataset.chat); });
  $('cont').addEventListener('submit', async (e) => {
    if (e.target.id !== 'formChat') return; e.preventDefault();
    const tx = $('texto').value.trim(); if (!tx) return;
    $('texto').value = ''; borradores[telSel] = '';
    const yo = datos.contactos.find((c) => c.tel === telSel);
    if (yo && yo.canal !== 'whatsapp' && modoSim && !yo.derivado) return escribirComoInteresado({ texto: tx });
    await hacer(() => api('/api/staff/mensaje', { tel: telSel, texto: tx }));
    $('texto')?.focus();
  });
  $('soy').value = localStorage.getItem('instintia:soy') || '';
  $('soy').addEventListener('change', () => localStorage.setItem('instintia:soy', $('soy').value.trim()));
  $('ayuda').addEventListener('click', () => { verBienvenida = true; if (pest !== 'hoy') irA('hoy'); else { huella = ''; pintar(true); } setTimeout(() => document.querySelector('.bienv')?.scrollIntoView({ block: 'nearest' }), 50); });
  $('reiniciar').addEventListener('click', async () => {
    if (!(await pregunta('¿Volver a los datos de ejemplo?', 'Se borra lo que hayas probado (antes se guarda una copia).', 'Reiniciar', true))) return;
    telSel = ''; recordatorios = null; await hacer(() => api('/api/reiniciar', {}), 'Datos de demostración repuestos');
  });

  refrescar(true);
  setInterval(() => { if (!document.hidden) refrescar(); }, 2500);
  // el móvil de la demo avisa al escribir (así el panel cambia al momento) y al cambiar de cliente
  window.addEventListener('instintia:cambio', () => refrescar(true));
  window.addEventListener('instintia:cliente', (e) => { const t = e.detail?.tel; if (t && t !== telSel) { telSel = t; modoSim = true; if (pest === 'conversaciones') refrescar(true); } });
  window.PANEL = { irA, refrescar, get datos() { return datos; } };
})();
