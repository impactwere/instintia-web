/* El móvil de pruebas de la demostración (a la izquierda del panel): se escribe como un cliente y habla con el asistente
   de Instintia de verdad (js/bot.js atiende las rutas /api/... dentro del navegador). Se puede cambiar de cliente o crear
   uno nuevo; cada mensaje avisa al panel («instintia:cambio») para que se vea al momento lo que cambia. */
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>');
  const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const iniciales = (n) => String(n || '?').split(/\s+/).filter((x) => /^\p{L}/u.test(x)).slice(0, 2).map((x) => x[0].toUpperCase()).join('') || '?';
  const CLAVE = 'instintia:tel-demo';
  const SUG = ['¿Qué cursos tenéis?', 'Me gustan los reptiles', 'Quiero una orientación gratis', '¿Cuándo empieza el ATV?', 'He encontrado un pájaro herido'];
  const avisaPanel = (tipo, detail) => window.dispatchEvent(new CustomEvent(tipo, { detail }));

  async function api(ruta, cuerpo) {
    const r = await fetch(ruta, cuerpo === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    return r.json();
  }
  let tel = localStorage.getItem(CLAVE) || '';
  let vista = 'chat'; let ocupado = false; let chat = []; let contactos = [];

  const yo = () => contactos.find((c) => c.tel === tel);
  function elegir(t) {
    tel = t || ''; if (tel) localStorage.setItem(CLAVE, tel); else localStorage.removeItem(CLAVE);
    chat = []; vista = 'chat'; avisaPanel('instintia:cliente', { tel });
  }
  async function asegurarTel() {
    if (tel) return tel;
    elegir((await api('/api/contacto', {})).tel);
    return tel;
  }

  // ---------------------------------------------------------------- pintar
  function burbuja(m, ultimo) {
    const cliente = m.dir === 'in'; const msg = m.msg || {};
    let extra = '';
    if (!cliente && msg.type === 'buttons') extra = `<div class="bts">${(msg.buttons || []).map((b) => `<button type="button" data-id="${esc(b.id)}" data-t="${esc(b.title)}" ${ultimo ? '' : 'disabled'}>${esc(b.title)}</button>`).join('')}</div>`;
    if (!cliente && msg.type === 'list') extra = `<div class="bts"><button type="button" data-lista="${esc(m.id)}" ${ultimo ? '' : 'disabled'}>☰ ${esc(msg.button)}</button></div>`;
    return `<div class="m ${cliente ? 'yo' : 'bot'}"><div class="b">${m.autor === 'staff' ? '<span class="de-equipo">Equipo de Instintia</span>' : ''}${fmt(msg.text || '')}<span class="h">${hora(m.ts)}${cliente ? '<svg class="leido" viewBox="0 0 18 11" width="16" height="10" aria-label="Leído"><path d="M1 6l3 3 6-7M7 9l1 1 6-8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</span></div>${extra}</div>`;
  }
  function pintarCabecera(escribiendo = false) {
    const c = yo();
    $('telAtras').hidden = vista !== 'chat';
    if (vista === 'clientes') { $('telTitulo').textContent = 'Personas de prueba'; $('telEstado').textContent = 'elige quién escribe'; return; }
    $('telTitulo').textContent = 'Instintia';
    const quien = c && !/^(cliente|número) nuevo$/i.test(c.nombre) ? c.nombre : 'una persona nueva';
    $('telEstado').textContent = escribiendo ? 'escribiendo…' : `escribes como ${quien}${c?.derivado ? ' · le atiende una persona' : ''}`;
    $('telEstado').classList.toggle('escr', escribiendo);
  }
  function pintarChat(escribiendo = false) {
    const c = $('telChat');
    if (!chat.length && !escribiendo) {
      c.innerHTML = `<div class="sugs"><p>Escribe como si fueras un futuro alumno, o pulsa una frase:</p>${SUG.map((s) => `<button type="button" data-sug>${esc(s)}</button>`).join('')}</div>`;
    } else {
      const ultBot = chat.map((m) => m.dir).lastIndexOf('out');
      c.innerHTML = chat.map((m, i) => burbuja(m, i === ultBot)).join('') + (escribiendo ? '<div class="m bot escribiendo" aria-label="Escribiendo"><div class="b"><i></i><i></i><i></i></div></div>' : '');
      c.scrollTop = c.scrollHeight;
    }
    const d = yo()?.derivado;
    $('telAviso').hidden = !d;
    if (d) $('telAviso').innerHTML = 'Ahora le atiende <b>una persona de la escuela</b>: el asistente no contesta en este chat. En el panel, <b>Conversaciones → «Devolver al asistente»</b>.';
  }
  function pintarClientes() {
    const lista = contactos.filter((c) => c.canal !== 'whatsapp' && (c.total || c.tel === tel));
    $('telClientes').innerHTML = `<button type="button" class="cli nuevo" data-nuevo><span class="av">+</span><span class="tx"><b>Persona nueva</b><small>Empieza una conversación desde cero</small></span></button>${
      lista.map((c) => `<button type="button" class="cli" data-tel="${esc(c.tel)}" aria-current="${c.tel === tel}"><span class="av">${esc(iniciales(c.nombre))}</span><span class="tx"><b>${esc(c.nombre)}</b><small>${esc(c.ultimo || 'Sin mensajes todavía')}</small></span><span class="ld">${c.ts ? `<time>${hora(c.ts)}</time>` : ''}${c.derivado ? '<em>con una persona</em>' : ''}</span></button>`).join('')}`;
  }
  function pintar(escribiendo = false) {
    pintarCabecera(escribiendo && vista === 'chat');
    const enLista = vista === 'clientes';
    $('telChat').hidden = enLista; $('telForm').hidden = enLista; $('telClientes').hidden = !enLista;
    if (enLista) { $('telAviso').hidden = true; pintarClientes(); } else pintarChat(escribiendo);
  }

  // ---------------------------------------------------------------- datos
  async function cargar(forzar = false) {
    const d = await api(`/api/estado${tel ? `?tel=${encodeURIComponent(tel)}` : ''}`);
    contactos = d.contactos || [];
    if (tel && !contactos.some((c) => c.tel === tel)) { elegir(''); } // datos de ejemplo repuestos: este cliente ya no existe
    chat = tel ? (d.chat || []) : [];
    // solo se repinta si algo ha cambiado: así no salta el scroll mientras se lee
    const f = JSON.stringify([vista, tel, chat.length, chat.at(-1)?.ts, contactos.map((c) => [c.tel, c.total, c.derivado, c.nombre])]);
    if (f === firma && !forzar) return; firma = f;
    pintar(ocupado);
  }
  let firma = '';
  // las respuestas nuevas salen una a una, como en WhatsApp
  async function enviar(cuerpo, eco) {
    if (ocupado) return; ocupado = true;
    try {
      await asegurarTel();
      chat.push({ dir: 'in', ts: Date.now(), msg: { type: 'text', text: eco } }); pintar(true);
      const antes = chat.length;
      await api('/api/mensaje', { tel, ...cuerpo });
      avisaPanel('instintia:cambio');
      const d = await api(`/api/estado?tel=${encodeURIComponent(tel)}`);
      contactos = d.contactos || contactos;
      const nuevos = (d.chat || []).slice(antes);
      chat = (d.chat || []).slice(0, antes);
      for (const m of nuevos) { await espera(m.dir === 'out' ? 450 : 0); chat.push(m); pintar(nuevos.at(-1) !== m); }
      chat = d.chat || [];
    } catch (e) { console.error(e); } finally { ocupado = false; pintar(); $('telTexto').focus({ preventScroll: true }); }
  }
  function abrirLista(id) {
    const m = chat.find((x) => x.id === id); if (!m) return;
    const f = document.createElement('div'); f.className = 'hoja-fondo';
    f.innerHTML = `<div class="hoja" role="dialog" aria-label="${esc(m.msg.button)}"><h4>${esc(m.msg.sections?.[0]?.title || 'Elige')}</h4>${(m.msg.sections || []).flatMap((s) => s.rows).map((r) => `<button type="button" data-id="${esc(r.id)}" data-t="${esc(r.title)}">${esc(r.title)}${r.description ? `<small>${esc(r.description)}</small>` : ''}</button>`).join('')}</div>`;
    f.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) enviar({ id: b.dataset.id, titulo: b.dataset.t }, b.dataset.t); if (b || e.target === f) f.remove(); });
    f.addEventListener('keydown', (e) => { if (e.key === 'Escape') f.remove(); });
    $('telPant').append(f); f.querySelector('button')?.focus();
  }
  async function verClientes() { vista = 'clientes'; await cargar(true); }
  async function abrir(t) { elegir(t); await cargar(true); $('telTexto').focus({ preventScroll: true }); }
  async function nuevoCliente() { elegir(''); pintar(); $('telTexto').focus({ preventScroll: true }); }

  // ---------------------------------------------------------------- eventos
  $('telChat').addEventListener('click', (e) => {
    const s = e.target.closest('[data-sug]'); if (s) return enviar({ texto: s.textContent }, s.textContent);
    const l = e.target.closest('[data-lista]'); if (l) return abrirLista(l.dataset.lista);
    const b = e.target.closest('[data-id]'); if (b && !b.disabled) return enviar({ id: b.dataset.id, titulo: b.dataset.t }, b.dataset.t);
  });
  $('telClientes').addEventListener('click', (e) => {
    if (e.target.closest('[data-nuevo]')) return nuevoCliente();
    const c = e.target.closest('[data-tel]'); if (c) abrir(c.dataset.tel);
  });
  $('telForm').addEventListener('submit', (e) => {
    e.preventDefault(); const t = $('telTexto').value.trim(); if (!t) return;
    $('telTexto').value = ''; enviar({ texto: t }, t);
  });
  $('telAtras').addEventListener('click', verClientes);
  $('telVerClientes').addEventListener('click', verClientes);
  $('telNuevo').addEventListener('click', nuevoCliente);
  // desde el panel: «Abrir este chat en el móvil»
  window.addEventListener('instintia:abrir-en-movil', (e) => { if (e.detail?.tel) abrir(e.detail.tel); });
  // si alguien de la escuela contesta (o se reponen los datos), aparece aquí
  setInterval(async () => { if (!ocupado && !document.hidden) await cargar(); }, 3000);
  cargar(true);
})();
