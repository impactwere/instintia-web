/* El móvil de la demostración: habla con el asistente de Instintia de verdad (js/bot.js atiende las rutas /api/...
   dentro del navegador). Cada navegador tiene su número inventado; lo que se habla aquí aparece en el panel. */
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>');
  const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const CLAVE = 'instintia:tel-demo';
  const SUG = ['¿Qué cursos tenéis?', 'Me gustan los reptiles', 'Quiero una orientación gratis', '¿Cuándo empieza el ATV?', 'He encontrado un pájaro herido'];

  async function api(ruta, cuerpo) {
    const r = await fetch(ruta, cuerpo === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    return r.json();
  }
  let tel = localStorage.getItem(CLAVE) || '';
  let vistos = 0; let ocupado = false; let chat = [];

  async function asegurarTel() {
    if (tel) return tel;
    tel = (await api('/api/contacto', {})).tel; localStorage.setItem(CLAVE, tel);
    return tel;
  }
  function burbuja(m, ultimo) {
    const yo = m.dir === 'in'; const msg = m.msg || {};
    let extra = '';
    if (!yo && msg.type === 'buttons') extra = `<div class="bts">${(msg.buttons || []).map((b) => `<button type="button" data-id="${esc(b.id)}" data-t="${esc(b.title)}" ${ultimo ? '' : 'disabled'}>${esc(b.title)}</button>`).join('')}</div>`;
    if (!yo && msg.type === 'list') extra = `<div class="bts"><button type="button" data-lista="${esc(m.id)}" ${ultimo ? '' : 'disabled'}>☰ ${esc(msg.button)}</button></div>`;
    return `<div class="m ${yo ? 'yo' : 'bot'}"><div class="b">${m.autor === 'staff' ? '<b style="color:#ffd279;font-size:12px">Equipo de Instintia</b>\n' : ''}${fmt(msg.text || (msg.type === 'interactive' ? '' : ''))}<div class="h">${hora(m.ts)}</div></div>${extra}</div>`;
  }
  function pintar(escribiendo = false) {
    const c = $('telChat');
    if (!chat.length && !escribiendo) {
      c.innerHTML = `<div class="sugs"><p>Escribe como si fueras un futuro alumno, o pulsa una frase:</p>${SUG.map((s) => `<button type="button" data-sug>${esc(s)}</button>`).join('')}</div>`;
      return;
    }
    const ultBot = chat.map((m) => m.dir).lastIndexOf('out');
    c.innerHTML = chat.map((m, i) => burbuja(m, i === ultBot)).join('') + (escribiendo ? '<div class="m bot escribiendo" aria-label="Escribiendo"><div class="b"><i></i><i></i><i></i></div></div>' : '');
    c.scrollTop = c.scrollHeight;
  }
  async function cargar() {
    if (!tel) { pintar(); return; }
    const d = await api(`/api/estado?tel=${encodeURIComponent(tel)}`);
    chat = d.chat || [];
    pintar(ocupado);
  }
  // se enseñan las respuestas nuevas una a una, como en WhatsApp
  async function enviar(cuerpo, eco) {
    if (ocupado) return; ocupado = true;
    try {
      await asegurarTel();
      chat.push({ dir: 'in', ts: Date.now(), msg: { type: 'text', text: eco } }); pintar(true);
      const antes = chat.length;
      await api('/api/mensaje', { tel, ...cuerpo });
      const d = await api(`/api/estado?tel=${encodeURIComponent(tel)}`);
      const nuevos = (d.chat || []).slice(antes);
      chat = (d.chat || []).slice(0, antes);
      for (const m of nuevos) { await espera(m.dir === 'out' ? 450 : 0); chat.push(m); pintar(nuevos.at(-1) !== m); }
      chat = d.chat || []; vistos = chat.length;
    } catch (e) { console.error(e); } finally { ocupado = false; pintar(); $('telTexto').focus({ preventScroll: true }); }
  }
  function abrirLista(id) {
    const m = chat.find((x) => x.id === id); if (!m) return;
    const f = document.createElement('div'); f.className = 'hoja-fondo';
    f.innerHTML = `<div class="hoja" role="dialog" aria-label="${esc(m.msg.button)}"><h4>${esc(m.msg.sections?.[0]?.title || 'Elige')}</h4>${(m.msg.sections || []).flatMap((s) => s.rows).map((r) => `<button type="button" data-id="${esc(r.id)}" data-t="${esc(r.title)}">${esc(r.title)}${r.description ? `<small>${esc(r.description)}</small>` : ''}</button>`).join('')}</div>`;
    f.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) enviar({ id: b.dataset.id, titulo: b.dataset.t }, b.dataset.t); if (b || e.target === f) f.remove(); });
    f.addEventListener('keydown', (e) => { if (e.key === 'Escape') f.remove(); });
    $('telChat').parentElement.append(f); f.querySelector('button')?.focus();
  }

  $('telChat').addEventListener('click', (e) => {
    const s = e.target.closest('[data-sug]'); if (s) return enviar({ texto: s.textContent }, s.textContent);
    const l = e.target.closest('[data-lista]'); if (l) return abrirLista(l.dataset.lista);
    const b = e.target.closest('[data-id]'); if (b && !b.disabled) return enviar({ id: b.dataset.id, titulo: b.dataset.t }, b.dataset.t);
  });
  $('telForm').addEventListener('submit', (e) => {
    e.preventDefault(); const t = $('telTexto').value.trim(); if (!t) return;
    $('telTexto').value = ''; enviar({ texto: t }, t);
  });
  $('telNuevo').addEventListener('click', () => { tel = ''; localStorage.removeItem(CLAVE); chat = []; vistos = 0; pintar(); $('telTexto').focus(); });
  $('reiniciar').addEventListener('click', async () => {
    await api('/api/reiniciar', {}); tel = ''; localStorage.removeItem(CLAVE); chat = []; pintar();
    $('reiniciar').textContent = 'Datos de ejemplo repuestos ✓';
  });
  // si la escuela contesta desde el panel (en otra pestaña), aparece aquí
  setInterval(async () => { if (!ocupado && tel && !document.hidden) { const n = chat.length; await cargar(); if (chat.length !== n) vistos = chat.length; } }, 3000);
  cargar();
})();
