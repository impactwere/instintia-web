// Prueba de punta a punta de la demostración, con un navegador de verdad y la web servida en local:
//   1. la portada es el panel con el móvil de pruebas a la izquierda (solo se escribe como cliente);
//   2. en el móvil se pide la orientación (listas, botones y el perfil) y queda confirmada; el panel lo enseña al momento
//      con un número en la pestaña (Agenda, Interesados) y un aviso;
//   3. la escuela pone una convocatoria en Formaciones y el asistente ya dice esa fecha;
//   4. cambiar de cliente y crear uno nuevo desde el móvil.
// Uso: python -m http.server 8931  y  node pruebas/demo.mjs [http://127.0.0.1:8931]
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
const errores = []; p.on('pageerror', (e) => errores.push(e.message));
p.on('requestfailed', (r) => { if (r.url().startsWith(U)) errores.push(`no carga ${r.url()}`); });
await p.setViewport({ width: 1366, height: 860 });
await p.goto(`${U}/`, { waitUntil: 'networkidle0' });
await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'networkidle0' }); await espera(800);

const ultimoBot = () => p.evaluate(() => { const m = [...document.querySelectorAll('#telChat .m.bot')].pop(); return { t: m?.textContent || '', lista: Boolean(m?.querySelector('[data-lista]:not([disabled])')), bts: [...(m?.querySelectorAll('[data-id]:not([disabled])') || [])].map((b) => b.textContent.trim()) }; });
const escribir = async (t) => { await p.type('#telTexto', t); await p.keyboard.press('Enter'); await p.waitForFunction(() => !document.querySelector('.escribiendo'), { timeout: 8000 }); await espera(300); };
const pulsar = async (txt) => { await p.evaluate((x) => [...document.querySelectorAll('#telChat .m.bot [data-id]:not([disabled])')].find((b) => b.textContent.trim() === x)?.click(), txt); await espera(400); await p.waitForFunction(() => !document.querySelector('.escribiendo'), { timeout: 8000 }); await espera(300); };

// 1. la portada es el panel con el móvil al lado
ok(await p.$('.dm-marco .dm #telChat') && await p.$('.dm-panel #pest'), 'la portada es el panel con el móvil a la izquierda');
ok(!(await p.$('[data-modo="staff"]')), 'no hay forma de escribir como la escuela');
ok(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--oro').trim() !== '#eab843'), 'paleta nueva (sin el amarillo oscuro)');
const badge = (id) => p.evaluate((x) => document.querySelector(`#t-${x} .n.nuevo`)?.textContent || '', id);
ok(await p.$$eval('#telChat [data-sug]', (l) => l.length >= 3), 'el móvil enseña frases para empezar');
await p.evaluate(() => [...document.querySelectorAll('#telChat [data-sug]')].find((b) => /orientación gratis/.test(b.textContent)).click());
await p.waitForFunction(() => document.querySelectorAll('#telChat .m.bot').length > 0 && !document.querySelector('.escribiendo'), { timeout: 8000 }); await espera(300);
ok(/orientación gratuita/i.test((await ultimoBot()).t), '«Quiero una orientación gratis» empieza la cita');
let hecho = false;
for (let i = 0; i < 16 && !hecho; i++) {
  const u = await ultimoBot();
  if (/confirmad/i.test(u.t) && !u.bts.includes('Confirmar')) { hecho = true; break; }
  if (u.lista) {
    await p.evaluate(() => [...document.querySelectorAll('#telChat [data-lista]:not([disabled])')].pop().click()); await espera(250);
    await p.evaluate(() => { const f = [...document.querySelectorAll('.hoja [data-id]')]; (f.find((x) => /En la escuela|Me da igual/.test(x.textContent)) || f[0]).click(); });
    await espera(400); await p.waitForFunction(() => !document.querySelector('.escribiendo'), { timeout: 8000 }); await espera(300);
  } else if (u.bts.includes('Confirmar')) await pulsar('Confirmar');
  else if (/nombre/i.test(u.t)) await escribir('Lucía Prueba');
  else if (u.bts.length) await pulsar(u.bts[0]);
  else break;
}
ok(hecho, 'la orientación queda confirmada en el móvil (listas, botones y perfil)');

// 2. el panel lo enseña al momento, sin recargar
await espera(800);
ok(/^\d+$/.test(await badge('agenda')), `número de nuevo en Agenda (${await badge('agenda')})`);
ok(/^\d+$/.test(await badge('interesados')), `número de nuevo en Interesados (${await badge('interesados')})`);
ok(/Nueva orientación: Lucía Prueba/.test(await p.$eval('#toast', (e) => e.textContent)) && await p.$('#toast.ver button'), 'aviso «Nueva orientación» con botón «Ver»');
await p.evaluate(() => document.querySelector('#toast button')?.click()); await espera(900);
ok(await p.$eval('#t-agenda', (e) => e.getAttribute('aria-selected') === 'true'), '«Ver» lleva a la Agenda');
if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, 'demo-agenda.png') }); // CAPTURAS=<carpeta>: guarda cómo se ve
ok(/Lucía Prueba/.test(await p.$eval('#cont', (e) => e.querySelector('.cita.es-nuevo')?.textContent || '')), 'al abrir Agenda, se ve el día de la orientación nueva y sale resaltada');
await p.evaluate(() => window.PANEL.irA('interesados')); await espera(800);
ok(!(await badge('interesados')), 'al abrir Interesados su número de nuevo se quita');
ok(/Lucía Prueba/.test(await p.$eval('#cont', (e) => e.querySelector('tr.es-nuevo')?.textContent || '')), 'y la persona nueva sale resaltada');
const fila = await p.$$eval('#cont tbody tr', (f) => f.map((x) => x.textContent).find((t) => /Lucía Prueba/.test(t)) || '');
ok(/Orientación pedida/.test(fila), 'el panel la enseña en Interesados con la orientación pedida');
ok(/Sin experiencia|Estudios|Voluntariado|Trabaja con animales/.test(fila), 'con el perfil que contó');
await p.evaluate(() => window.PANEL.irA('formaciones')); await espera(800);
await p.evaluate(() => { const a = document.querySelector('#cont [data-curso="atv"]'); a.querySelector('[name=inicio]').value = '12 de enero'; a.querySelector('[name=plazas]').value = '9'; a.querySelector('[data-a="conv"]').click(); });
await espera(900);
ok(/12 de enero/.test(await p.$eval('#cont [data-curso="atv"]', (e) => e.textContent)), 'Formaciones: la escuela guarda la fecha de inicio del ATV');

// 3. el asistente ya lo sabe (mismo cliente, sin recargar)
await escribir('¿Cuándo empieza el ATV?');
ok(/12 de enero/.test((await ultimoBot()).t), 'de vuelta en el móvil, el asistente dice la fecha que puso la escuela');
await escribir('¿cuánto cuesta?');
ok(!/\d+\s?(€|euros)/.test((await ultimoBot()).t), 'y no se inventa un precio');

// 4. cambiar de cliente y empezar uno nuevo
await p.click('#telVerClientes'); await espera(700);
ok(await p.$$eval('#telClientes .cli[data-tel]', (l) => l.some((x) => /Lucía Prueba/.test(x.textContent))), 'en «Cambiar de persona» sale Lucía con su nombre');
await p.click('#telClientes [data-nuevo]'); await espera(500);
ok(await p.$$eval('#telChat [data-sug]', (l) => l.length >= 3), 'una persona nueva empieza con el chat vacío');
await p.click('#telVerClientes'); await espera(700);
await p.evaluate(() => [...document.querySelectorAll('#telClientes .cli[data-tel]')].find((x) => /Lucía Prueba/.test(x.textContent)).click()); await espera(900);
ok(/12 de enero/.test(await p.$eval('#telChat', (e) => e.textContent)), 'y se vuelve a la conversación de Lucía');
await p.evaluate(() => window.PANEL.irA('conversaciones')); await espera(900);
ok(await p.$('#cont .solo-ver'), 'Conversaciones: en la demo se lee y se manda escribir en el móvil');

// 5. en un móvil de verdad nada se sale a lo ancho
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await p.reload({ waitUntil: 'networkidle0' }); await espera(500);
ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'a 390 px: nada se sale a lo ancho');
ok(!errores.length, `sin errores ni archivos que falten${errores.length ? `: ${errores.join(' | ')}` : ''}`);
await nav.close();
console.log(`\n${total - fallos} de ${total} comprobaciones de la demostración correctas${fallos ? ` · ${fallos} FALLOS` : ''}`);
process.exit(fallos ? 1 : 0);
