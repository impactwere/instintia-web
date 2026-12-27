// Todas las acciones del panel de la demostración, una a una, con un navegador de verdad: se pulsa como lo haría
// la escuela y se comprueba lo que cambia (en el panel y, cuando toca, en lo que dice el asistente en el móvil).
// Complementa a pruebas/demo.mjs (reservar desde el móvil) y a scripts/panel-e2e.js del bot.
// Uso: python -m http.server 8931  y  node pruebas/acciones.mjs [http://127.0.0.1:8931]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const U = (process.argv[2] || 'http://127.0.0.1:8931').replace(/\/$/, '');
const puppeteer = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json'))('puppeteer-core');
const buscar = () => {
  const c = [process.env.CHROME || ''];
  const pw = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (fs.existsSync(pw)) for (const d of fs.readdirSync(pw).sort().reverse()) c.push(path.join(pw, d, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'));
  const hf = path.join(os.homedir(), '.cache', 'hyperframes', 'chrome', 'chrome-headless-shell');
  if (fs.existsSync(hf)) for (const d of fs.readdirSync(hf).sort().reverse()) c.push(path.join(hf, d, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'));
  return c.find((x) => x && fs.existsSync(x));
};
const exe = buscar(); if (!exe) { console.log('Sin navegador: prueba omitida (pon CHROME=...)'); process.exit(0); }

let fallos = 0; let total = 0;
const ok = (c, n) => { total++; if (!c) fallos++; console.log(`  ${c ? '✓' : '✗'} ${n}`); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const nav = await puppeteer.launch({ executablePath: exe, headless: true });
const p = await nav.newPage();
// en fin de semana la escuela no tiene orientaciones y no habría ninguna que marcar: la página cree que es martes a mediodía
const ahora = new Date();
if ([0, 6].includes(ahora.getDay())) {
  const martes = new Date(ahora); martes.setDate(martes.getDate() + (ahora.getDay() === 0 ? 2 : 3)); martes.setHours(12, 0, 0, 0);
  await p.evaluateOnNewDocument((ms) => { const D = Date; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + ms); } static now() { return D.now() + ms; } }; }, martes - ahora);
}
const errores = []; p.on('pageerror', (e) => errores.push(e.message));
await p.setViewport({ width: 1440, height: 900 });
await p.goto(`${U}/`, { waitUntil: 'networkidle0' });
await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'networkidle0' }); await espera(900);

const ir = async (sec) => { await p.evaluate((x) => window.PANEL.irA(x), sec); await espera(700); };
const pulsa = async (sel) => { await p.evaluate((s) => document.querySelector(s)?.click(), sel); await espera(700); };
const aceptar = async () => { await espera(300); await p.evaluate(() => document.querySelector('dialog.pide .btn.p, dialog.pide .btn.mal')?.click()); await espera(800); };
const texto = (sel = '#cont') => p.evaluate((s) => document.querySelector(s)?.textContent || '', sel);
const hay = (sel) => p.evaluate((s) => Boolean(document.querySelector(s)), sel);
const escribirMovil = async (t) => {
  await p.click('#telTexto', { clickCount: 3 }); await p.type('#telTexto', t); await p.keyboard.press('Enter');
  await p.waitForFunction(() => !document.querySelector('.escribiendo'), { timeout: 10000 }); await espera(500);
  return p.evaluate(() => [...document.querySelectorAll('#telChat .m.bot')].pop()?.textContent || '');
};

console.log('Bienvenida y ayuda');
ok(await hay('.bienv'), 'la primera vez sale «Así funciona el panel»');
await pulsa('[data-a="bienvOk"]');
ok(!(await hay('.bienv')), '«Entendido» la cierra');
await p.reload({ waitUntil: 'networkidle0' }); await espera(800);
ok(!(await hay('.bienv')), 'y no vuelve a salir al recargar');
await pulsa('#ayuda');
ok(await hay('.bienv'), 'el botón «Ayuda» la vuelve a abrir');
await pulsa('[data-a="bienvOk"]');
ok(await p.$$eval('.pest .n[title]', (l) => l.length > 0 && l.every((x) => x.title.length > 5)), 'cada número de pestaña explica qué cuenta (al pasar el ratón)');

console.log('Cada pestaña se dibuja');
for (const [sec, txt] of [['hoy', 'Para hacer ahora'], ['agenda', 'Recordatorios'], ['interesados', 'En qué paso está'], ['conversaciones', 'móvil'], ['formaciones', 'Inscripción'], ['asistente', 'Novedades'], ['cifras', 'Del primer mensaje'], ['actividad', 'Buscar']]) {
  await ir(sec);
  ok(await p.evaluate((t) => document.querySelector('#cont').innerHTML.includes(t), txt) && (sec === 'hoy' || !(await hay('#cont .hola'))), `«${sec}» enseña lo suyo`);
  if (sec === 'cifras') ok(await p.$$eval('#cont svg text[font-weight="700"]', (l) => l.length > 0 && l.every((x) => /^\d+(\+\d+)?$/.test(x.textContent))), 'las barras de cada semana llevan su cifra');
}
await ir('hoy');
console.log('Hoy');
await pulsa('#cont .kpi[data-ir="agenda"]');
ok(await p.$eval('#t-agenda', (e) => e.getAttribute('aria-selected') === 'true'), 'pulsar una cifra lleva a su sección');
await ir('hoy');
const tareas0 = await p.$$eval('#cont [data-resolver]', (l) => l.length);
await pulsa('#cont [data-resolver]');
ok(await p.$$eval('#cont [data-resolver]', (l) => l.length) === tareas0 - 1, '«Hecho» quita el aviso de «Para hacer ahora»');
ok(/Ver el chat/.test(await texto()) || tareas0 <= 1, 'en la demo el botón del chat dice «Ver el chat» (aquí no se contesta)');

console.log('Agenda');
await ir('agenda');
const atendidas0 = await p.$$eval('#cont .cita.atendida', (l) => l.length);
await pulsa('#cont .cita [data-a="atendida"]');
ok(await p.$$eval('#cont .cita.atendida', (l) => l.length) === atendidas0 + 1, '«Atendida» marca la orientación');
const novino0 = await p.$$eval('#cont .cita.no_vino', (l) => l.length);
await pulsa('#cont .cita [data-a="no_vino"]');
ok(await p.$$eval('#cont .cita.no_vino', (l) => l.length) === novino0 + 1, '«No vino» la marca');
await p.evaluate(() => document.querySelectorAll('#cont .dias [data-dia]')[1]?.click()); await espera(600);
ok(await p.$eval('#cont .dias [data-dia]:nth-child(2)', (e) => e.getAttribute('aria-pressed') === 'true'), 'elegir otro día lo enseña');
await ir('agenda');
if (await hay('#cont [data-a="recordar"]')) {
  await pulsa('#cont [data-a="recordar"]'); await aceptar();
  ok(!(await hay('#cont [data-a="recordar"]')), '«Enviar recordatorios» los envía (y el botón desaparece)');
} else ok(true, 'recordatorios: no había ninguno pendiente');
await pulsa('#cont .cita [data-chat]');
ok(await p.$eval('#t-conversaciones', (e) => e.getAttribute('aria-selected') === 'true'), '«Chat» abre la conversación de esa persona');

console.log('Conversaciones');
ok(await hay('#cont .solo-ver'), 'en la demo se lee, y dice que se escribe en el móvil');
const quien = await p.$eval('#cont .movil .cab b', (e) => e.textContent);
await pulsa('#cont [data-a="enmovil"]'); await espera(600);
ok((await texto('#telEstado')).includes(quien.split(' ')[0]), `«Abrir este chat en el móvil» lo abre en el móvil (${quien})`);

console.log('Interesados');
await ir('interesados');
const filas0 = await p.$$eval('#cont tbody tr', (l) => l.length);
await pulsa('#cont [data-fint="cita"]');
const filasCita = await p.$$eval('#cont tbody tr', (l) => l.length);
ok(filasCita > 0 && await p.$$eval('#cont tbody tr', (l) => l.every((x) => /Orientación pedida|confirmada|pendiente/i.test(x.textContent))), `filtro «Orientación pedida» (${filasCita} de ${filas0})`);
await pulsa('#cont [data-fint="todos"]');
await p.type('#qInt', 'Getafe'); await espera(700);
ok(await p.$$eval('#cont tbody tr', (l) => l.length > 0 && l.every((x) => /Getafe/.test(x.textContent))), 'el buscador filtra por ciudad');

console.log('Formaciones');
await ir('formaciones');
await p.evaluate(() => { const a = document.querySelector('#cont [data-curso="herpetologia"]'); a.querySelector('[name=inicio]').value = '2 de febrero'; a.querySelector('[name=plazas]').value = '6'; a.querySelector('[data-a="conv"]').click(); });
await espera(900);
ok(/2 de febrero/.test(await texto('#cont [data-curso="herpetologia"]')), '«Guardar» pone la convocatoria');
let r = await escribirMovil('¿cuándo empieza herpetología?');
ok(/2 de febrero/.test(r), 'y el asistente la dice en el móvil');
await ir('formaciones');
await pulsa('#cont [data-curso="herpetologia"] [data-a="conv_borrar"]'); await aceptar();
ok(!/2 de febrero/.test(await texto('#cont [data-curso="herpetologia"]')), 'quitar la convocatoria la borra');

console.log('Asistente');
await ir('asistente');
const sin0 = await p.$$eval('#cont [data-ensenar]', (l) => l.length);
const pregunta = await p.$eval('#cont [data-ensenar]', (e) => e.closest('.tarea').querySelector('b').textContent.replace(/[«»]/g, ''));
await pulsa('#cont [data-ensenar]');
ok((await p.$eval('#ensEj', (e) => e.value)).length > 3, '«Enseñar respuesta» copia la pregunta en el formulario');
await p.type('#ensTx', 'Sí, hay una zona con microondas y mesas para comer en la escuela.');
await pulsa('#cont [data-a="aprender"]');
ok(/microondas/.test(await texto()), `la respuesta queda en «Respuestas que le has enseñado» («${pregunta}»)`);
r = await escribirMovil(pregunta);
ok(/microondas/.test(r), 'y el asistente la contesta en el móvil');
await ir('asistente');
const sin1 = await p.$$eval('#cont [data-revisado]', (l) => l.length);
if (sin1) { await pulsa('#cont [data-revisado]'); ok(await p.$$eval('#cont [data-revisado]', (l) => l.length) === sin1 - 1, '«Ignorar» la quita de la lista'); } else ok(sin0 >= 1, 'no quedan preguntas sin respuesta');
await p.type('#novTexto', 'Jornada de puertas abiertas el sábado a las 11:00');
await pulsa('#cont [data-a="anuncio"]');
ok(/puertas abiertas/.test(await texto()), 'publicar una novedad');
r = await escribirMovil('hola');
await espera(400);
ok(/puertas abiertas/i.test(await p.evaluate(() => [...document.querySelectorAll('#telChat .m.bot')].slice(-3).map((x) => x.textContent).join(' '))), 'el asistente la dice al saludar');
await ir('asistente');
await p.evaluate(() => [...document.querySelectorAll('#cont [data-a="anuncio_borrar"]')].find((b) => /puertas abiertas/.test(b.closest('.tarea').textContent))?.click()); await espera(300); await aceptar();
ok(!/el sábado a las 11:00/.test(await texto()), '«Quitar» la novedad');
await pulsa('#pausa'); await aceptar();
ok(/en pausa/i.test(await texto('#estadoBot')), 'pausar el asistente (la cabecera lo dice)');
r = await escribirMovil('¿qué cursos tenéis?');
ok(/persona|equipo/i.test(r) && !/Formaciones de Instintia/.test(r), 'en pausa, el asistente pasa a una persona');
await ir('asistente'); await pulsa('#pausa'); await aceptar();
ok(/activo/i.test(await texto('#estadoBot')), 'y volver a activarlo');

console.log('Estadísticas y Actividad');
await ir('cifras');
ok(await p.$$eval('#cont svg', (l) => l.length > 0) && /Del primer mensaje a la orientación/.test(await texto()), 'Estadísticas: embudo y gráficos');
await ir('actividad');
ok(/Atendida|Convocatoria|Novedad|respuesta/i.test(await texto()), 'Actividad apunta lo que se ha hecho');
await p.type('#qLog', 'novedad'); await espera(700);
ok(await p.$$eval('#cont .lg', (l) => l.length > 0 && l.every((x) => /novedad/i.test(x.textContent))), 'el buscador de Actividad filtra');

console.log('Reiniciar');
await pulsa('#reiniciar'); await aceptar(); await espera(1200);
await ir('asistente');
ok(!/microondas/.test(await texto()), '«Reiniciar demo» deja los datos de ejemplo');

ok(!errores.length, `sin errores en la página${errores.length ? `: ${errores.join(' | ')}` : ''}`);
await nav.close();
console.log(`\n${total - fallos} de ${total} acciones del panel correctas${fallos ? ` · ${fallos} FALLOS` : ''}`);
process.exit(fallos ? 1 : 0);
