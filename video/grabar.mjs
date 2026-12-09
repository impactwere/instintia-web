// Vídeo tranquilo de la web de Instintia (~1 min, 1920×1080): la portada, el test, una formación, el asistente
// cerrando una orientación y la solicitud llegando al panel. Sin voz: rótulos, música suave y sonidos bajos
// (la banda de los vídeos del equipo: Plantillas/BASE_plantilla-citas/scripts/video/audio4.py).
//   node video/grabar.mjs [--salida x.mp4] [--conservar]   → ../Vídeos/instintia-web.mp4 (no va a git)
// Necesita ffmpeg, python con numpy/scipy, hyperframes instalado (trae puppeteer-core) y Chrome (CHROME=ruta).
// Graba la web de esta carpeta, no la publicada. Datos de prueba inventados.
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { execSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = path.resolve(RAIZ, '..', '..', '..', 'Plantillas', 'BASE_plantilla-citas', 'scripts', 'video');
const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'instintia-video-'));
const NOMBRE = 'Clara';
const TEL = '600 000 099';

// ---------- Servidor de la carpeta (la web tal como se publica)
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  let f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1');
await new Promise((ok) => srv.on('listening', ok));
const U = `http://127.0.0.1:${srv.address().port}/`;

// ---------- Navegador
const requiere = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json'));
const puppeteer = requiere('puppeteer-core');
const RUTAS = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const exe = RUTAS.find((r) => r && fs.existsSync(r));
const ANCHO = 1440; const ALTO = 810; const ESCALA = 1920 / ANCHO;
const nav = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--font-render-hinting=none', '--hide-scrollbars'] });
process.on('exit', () => { try { nav.process()?.kill(); } catch { /* ya cerrado */ } });
const p = await nav.newPage();
await p.setViewport({ width: ANCHO, height: ALTO, deviceScaleFactor: ESCALA });
// Un jueves a media mañana: el equipo de orientación sale «disponible ahora».
await p.evaluateOnNewDocument((ahora) => {
  const Real = Date; const d = new Real(ahora).getTime() - Real.now();
  window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + d); } static now() { return Real.now() + d; } };
}, process.env.VIDEO_AHORA || '2026-12-10T11:20:00');
const errores = []; p.on('pageerror', (e) => errores.push(e.message));

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const sonidos = []; let T0 = 0;
const ahora = () => Math.round(performance.now() - T0);
const suena = (k, dt = 0) => sonidos.push({ k, t: ahora() + dt });

/** Capa del vídeo (rótulos, cursor, tarjetas) encima de la página abierta, con los colores y letras de Instintia. */
async function capa() {
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: `
    html{scroll-behavior:auto!important}
    @keyframes vSube{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
    @keyframes vAparece{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:none}}
    @keyframes vclic{from{transform:scale(.3);opacity:1}to{transform:scale(1.6);opacity:0}}
    #v-cap{position:fixed;left:40px;bottom:40px;z-index:2000;max-width:600px;background:#0b0e0aee;color:#f4f2ea;border-radius:18px;padding:22px 26px 24px;box-shadow:0 24px 60px #0008;opacity:0;transition:opacity .5s;pointer-events:none;border:1px solid #ffffff1a;border-left:5px solid var(--oro)}
    #v-cap.on{opacity:1}
    #v-cap .et{display:inline-block;font:700 13px/1 var(--f);letter-spacing:.14em;text-transform:uppercase;color:var(--oro)}
    #v-cap b{display:block;margin-top:10px;font:400 40px/1 var(--fT);letter-spacing:.01em;animation:vSube .6s .05s both}
    #v-cap span{display:block;margin-top:10px;font:400 18px/1.45 var(--f);color:#c2c5b5;animation:vSube .6s .15s both}
    #v-cap.der{left:auto;right:40px}
    #v-cur{position:fixed;z-index:3000;width:30px;height:30px;left:-80px;top:620px;pointer-events:none;transition:left .75s cubic-bezier(.4,0,.2,1),top .75s cubic-bezier(.4,0,.2,1);filter:drop-shadow(0 2px 5px #000a)}
    #v-cur.clic::after{content:"";position:absolute;left:-12px;top:-12px;width:38px;height:38px;border-radius:50%;border:3px solid var(--oro);animation:vclic .45s ease-out forwards}
    #v-tar{position:fixed;inset:0;z-index:2500;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 40%,#1d2518,#0b0e0a 70%);color:#f4f2ea;opacity:0;pointer-events:none;transition:opacity .8s}
    #v-tar.on{opacity:1}
    #v-tar .caja{text-align:center;max-width:1100px;padding:0 60px}
    #v-tar img{width:150px;height:150px;margin:0 auto;border-radius:36px;background:#fff;padding:14px;animation:vAparece .9s cubic-bezier(.2,.9,.3,1) both}
    #v-tar small{display:block;margin-top:34px;font:700 16px/1 var(--f);letter-spacing:.26em;text-transform:uppercase;color:var(--oro);animation:vSube .8s .25s both}
    #v-tar h1{margin:16px 0 0;font:400 92px/.95 var(--fT);letter-spacing:.01em}
    #v-tar h1 span{display:block;animation:vSube .8s .4s both}#v-tar h1 span:nth-child(2){animation-delay:.55s;color:var(--oro)}
    #v-tar p{margin:22px 0 0;font:400 23px/1.45 var(--f);color:#c2c5b5;animation:vSube .8s .75s both}
    #v-tar ul{display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin:30px 0 0;padding:0;list-style:none}
    #v-tar li{font:600 19px/1 var(--f);padding:13px 20px;border-radius:999px;border:1px solid #ffffff26;background:#ffffff0d;animation:vSube .7s both}
    #v-tar li:nth-child(1){animation-delay:.8s}#v-tar li:nth-child(2){animation-delay:.95s}#v-tar li:nth-child(3){animation-delay:1.1s}
    #v-tar .firma{position:absolute;bottom:40px;left:0;right:0;text-align:center;font:500 16px/1 var(--f);color:#ffffff80;letter-spacing:.06em}
    #v-corte{position:fixed;inset:0;z-index:2400;background:#0b0e0a;opacity:0;transition:opacity .35s;pointer-events:none}
    #v-corte.on{opacity:1}
    body.v-chat #chat{zoom:1.3;right:14px;bottom:12px;height:572px}
    body.v-chat #flot{opacity:0}
    .v-luz{animation:vLuz 1.6s ease-out 2!important}
    @keyframes vLuz{0%{box-shadow:0 0 0 3px var(--oro),0 0 40px #eab84366}100%{box-shadow:0 0 0 3px transparent}}
  ` });
  await p.evaluate(() => {
    const el = (id, html = '') => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; document.body.appendChild(d); return d; };
    el('v-cap'); el('v-tar'); el('v-corte');
    el('v-cur', '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2l15 9-6.5 1.6L9.6 19z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>');
    const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    window.__v = {
      cap(e, lado) { const c = document.getElementById('v-cap'); c.classList.remove('on'); if (!e) return; setTimeout(() => { c.classList.toggle('der', lado === 'der'); c.innerHTML = `<i class="et">${esc(e[0])}</i><b>${esc(e[1])}</b>${e[2] ? `<span>${esc(e[2])}</span>` : ''}`; void c.offsetWidth; c.classList.add('on'); }, c.innerHTML ? 260 : 0); },
      cursor(x, y) { const c = document.getElementById('v-cur'); c.style.left = `${x}px`; c.style.top = `${y}px`; },
      clic() { const c = document.getElementById('v-cur'); c.classList.remove('clic'); void c.offsetWidth; c.classList.add('clic'); },
      corte(on) { document.getElementById('v-corte').classList.toggle('on', on); },
      tarjeta(html) { const t = document.getElementById('v-tar'); if (html) { t.innerHTML = html; t.classList.add('on'); } else t.classList.remove('on'); },
      /** Desplazamiento suave hasta un elemento (menos la cabecera) o una posición, en ms. */
      baja(sel, ms, margen = 150) {
        const e = typeof sel === 'number' ? null : document.querySelector(sel);
        const destino = Math.max(0, e ? e.getBoundingClientRect().top + scrollY - margen : sel); const desde = scrollY; const t0 = performance.now();
        const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
        return new Promise((ok) => { const paso = (t) => { const k = Math.min(1, (t - t0) / ms); scrollTo(0, desde + (destino - desde) * ease(k)); if (k < 1) requestAnimationFrame(paso); else ok(); }; requestAnimationFrame(paso); });
      },
      luz(sel) { const e = document.querySelector(sel); if (!e) return false; e.classList.remove('v-luz'); void e.offsetWidth; e.classList.add('v-luz'); return true; },
    };
  });
}
const v = (fn, ...a) => p.evaluate((f, args) => window.__v[f](...args), fn, a);
const cap = async (e, lado) => { await v('cap', e, lado); if (e) suena('escena', 260); };
/** Mueve el cursor al elemento, espera y pulsa (de verdad). */
async function clic(sel, { pausa = 400, real = true } = {}) {
  const r = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, sel);
  if (!r) throw new Error(`No encuentro ${sel}`);
  await v('cursor', r.x, r.y); await espera(850); await v('clic');
  if (real) await p.click(sel); await espera(pausa);
}

// ---------- Asistente
const cuantos = () => p.$$eval('#chatLog .m.bot', (x) => x.length);
const ultimo = () => p.$$eval('#chatLog .m.bot', (x) => x.at(-1)?.innerText || '');
async function llega(antes) {
  for (let i = 0; i < 80; i++) { await espera(100); if ((await cuantos()) > antes) break; }
  for (let i = 0; i < 40; i++) { await espera(150); if (!(await p.$('#chatLog .escribiendo')) && (await p.$$eval('#chatSug button', (x) => x.length)) >= 0) break; }
  await espera(250); suena('recibe');
}
async function escribe(texto, leer = 1800) {
  const antes = await cuantos();
  await clic('#chatIn', { pausa: 200, real: false });
  await p.focus('#chatIn');
  for (const ch of texto) { await p.keyboard.type(ch); suena('tecla'); await espera(38 + Math.random() * 30); }
  await espera(350); await p.keyboard.press('Enter'); suena('envio');
  await llega(antes); await espera(leer); return ultimo();
}
async function pulsa(re, leer = 1700) {
  const ok = await p.evaluate((src) => { const b = [...document.querySelectorAll('#chatSug button')].find((x) => new RegExp(src).test(x.textContent.trim())); if (!b) return false; b.dataset.vClic = '1'; return true; }, re);
  if (!ok) throw new Error(`No está la sugerencia ${re}`);
  const antes = await cuantos();
  await clic('[data-v-clic="1"]', { pausa: 100 }); suena('envio');
  await llega(antes); await espera(leer); return ultimo();
}

// ================================================================ GRABACIÓN
await p.goto(U, { waitUntil: 'networkidle0' });
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await p.reload({ waitUntil: 'networkidle0' });
await capa();
const LOGO = `${U}img/anagrama.png`;
await v('tarjeta', `<div class="caja"><img src="${LOGO}" alt=""><small>Propuesta de web · ImpactWere</small><h1><span>Instintia</span><span>Orientación gratuita</span></h1><p>Escuela profesional de fauna salvaje · Alcalá de Henares</p></div>`);
await espera(1200);

const dirF = path.join(tmp, 'f'); fs.mkdirSync(dirF);
const fotos = []; const escrituras = [];
const cdp = await p.createCDPSession();
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  const f = path.join(dirF, `${String(fotos.length).padStart(6, '0')}.jpg`);
  fotos.push({ t: metadata.timestamp * 1000, f });
  escrituras.push(fs.promises.writeFile(f, Buffer.from(data, 'base64')));
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
const RELOJ0 = Date.now();
T0 = performance.now(); suena('escena', 300);
await espera(3000);

// ---- 1 · Portada
await v('tarjeta', ''); await espera(900);
await cap(['La web', 'Todo lleva a orientarse gratis', 'Presencial, por teléfono o por videollamada.']);
await v('cursor', 1100, 300); await espera(1500);
await v('luz', '.portada-mini') || await v('luz', '.hero .btn.oro');
await espera(1600);

// ---- 2 · El test
await v('cap', null);
await v('baja', '#test', 1700); await espera(300);
await cap(['El test', 'Tres preguntas, una idea', 'Al final, nombre y teléfono para orientarle.']);
await espera(700);
for (let i = 0; i < 3; i++) {
  const sel = await p.evaluate((n) => { const b = document.querySelectorAll('#testCaja .test-ops button')[n === 0 ? 1 : 0]; if (!b) return null; b.setAttribute('data-v-t', String(n)); return `[data-v-t="${n}"]`; }, i);
  if (!sel) break;
  await clic(sel, { pausa: 650 }); suena('dato');
}
await espera(500);
await v('baja', '#testCaja .test-res', 1200, 170); await espera(2000);

// ---- 3 · Formaciones
await v('cap', null);
await v('baja', '#formaciones', 1700); await espera(200);
await cap(['Las formaciones', 'Cada curso, con su ficha', 'Duración, prácticas, titulación y salidas.']);
await espera(700);
await v('baja', '#cursos', 1400, 120); await espera(600);
await clic('#cursos [data-ficha]', { pausa: 900 });
await espera(2200);
await clic('#fichaCurso [data-cierra-ficha].fc-x', { pausa: 500 });

// ---- 4 · El asistente
await v('cap', null);
await v('baja', 0, 1500);
await clic('#chatBtn', { pausa: 300, real: false }); await p.evaluate(() => document.body.classList.add('v-chat')); await p.click('#chatBtn'); await espera(700);
await cap(['El asistente', 'Responde a cualquier hora', 'Inicios, plazas y plazos… y lleva a la orientación.']);
await espera(600);
await escribe('Me encantaría trabajar con lobos. ¿Cuándo empieza?', 2200);
await cap(['Sin presión', 'Pregunta lo justo', 'Experiencia, si estudia o trabaja y de dónde es.']);
await pulsa('videollamada', 1000);
await pulsa('^Voluntariado', 700);
await pulsa('^Estudio$', 700);
await escribe('Valencia', 700);
await escribe(NOMBRE, 600);
await escribe(TEL, 700);
let r = await pulsa('^Por la tarde', 1600);
await cap(['Antes de enviar', 'Le enseña el resumen', 'Y lo confirma con un toque.']);
await espera(900);
r = await pulsa('^(Sí|Enviar|Confirmar|Todo bien|Perfecto)', 2200);
if (!/(recibid|apuntad|llamar|escribir|contactar|hecho|listo)/i.test(r)) console.log('Aviso: la última respuesta del asistente fue:', r.slice(0, 200));

// ---- 5 · El panel
await v('cap', null);
await v('corte', true); await espera(450);
await p.goto(`${U}panel/`, { waitUntil: 'networkidle0' });
await capa(); await v('corte', true); await espera(60); await v('corte', false);
await cap(['El panel', 'Llega al momento, con su perfil', 'Y el equipo sabe a quién llamar primero.'], 'der');
await espera(900);
await clic('#clave', { pausa: 150, real: false });
await p.focus('#clave');
for (const ch of 'orienta2026') { await p.keyboard.type(ch); suena('tecla'); await espera(60); }
await espera(300);
await clic('#entrarForm button[type=submit]', { pausa: 1000 });
await espera(1000);
const hay = await p.evaluate((n) => { const b = [...document.querySelectorAll('[data-sol]')].find((x) => x.textContent.includes(n)); if (!b) return false; b.setAttribute('data-v-sol', ''); return true; }, NOMBRE);
if (hay) {
  await p.evaluate(() => document.querySelector('[data-v-sol]').scrollIntoView({ block: 'center' })); await v('luz', '[data-v-sol]'); suena('dato'); await espera(1400);
  await clic('[data-v-sol]', { pausa: 900 });
  await cap(['Su ficha', 'Qué hacer y qué decirle', 'Siguiente paso, WhatsApp preparado y agendar en un clic.']);
  await espera(3600);
} else console.log('Aviso: no veo la solicitud nueva en el panel');

// ---- Cierre
await v('cap', null);
await v('tarjeta', `<div class="caja"><img src="${LOGO}" alt=""><h1><span>Más orientaciones,</span><span>menos llamadas perdidas</span></h1><ul><li>Web con test y fichas</li><li>Asistente 24 h</li><li>Panel de orientación</li></ul></div><div class="firma">Propuesta de ImpactWere · demostración con datos inventados</div>`);
suena('escena', 200);
await espera(4600);
const total = ahora();
await cdp.send('Page.stopScreencast').catch(() => {});
await Promise.all(escrituras);
const crudo = path.join(tmp, 'crudo.txt');
{ const lineas = []; const fin = RELOJ0 + total;
  const utiles = fotos.filter((x) => x.t <= fin);
  for (let i = 0; i < utiles.length; i++) {
    const desde = i === 0 ? RELOJ0 : utiles[i].t; const hasta = i + 1 < utiles.length ? utiles[i + 1].t : fin;
    lineas.push(`file '${utiles[i].f.split(path.sep).join('/')}'`, `duration ${Math.max(0.001, (hasta - desde) / 1000).toFixed(4)}`);
  }
  lineas.push(`file '${utiles.at(-1).f.split(path.sep).join('/')}'`);
  fs.writeFileSync(crudo, lineas.join('\n'));
  const fps = utiles.length / (total / 1000);
  console.log(`Fotogramas: ${utiles.length} (${fps.toFixed(1)} por segundo)`);
  if (fps < 20) { console.error('Muy pocos fotogramas: el equipo iba cargado. Cierra lo pesado y vuelve a grabar.'); process.exit(1); }
}
await nav.close(); srv.close();
sonidos.sort((a, b) => a.t - b.t);
fs.writeFileSync(path.join(tmp, 'sonidos.json'), JSON.stringify({ duracion: total, sonidos }));
if (errores.length) console.log('Errores de la página:', [...new Set(errores)].join(' | '));
console.log(`Grabado: ${(total / 1000).toFixed(1)} s · ${sonidos.length} sonidos`);

// ---------- Sonido (bajo) y vídeo final
const banda = path.join(tmp, 'banda.wav');
execFileSync('python', [path.join(BASE, 'audio4.py'), path.join(tmp, 'sonidos.json'), path.resolve(BASE, '..', '..', 'video', 'sfx'), banda], { stdio: 'inherit' });
// Si pasa de ~70 s se acelera un poco al montarlo (imagen y sonido a la vez, sin cambiar el tono).
const F = Math.min(1.2, Math.max(1, total / 70000));
const salida = arg('--salida') || path.resolve(RAIZ, '..', 'Vídeos', 'instintia-web.mp4');
fs.mkdirSync(path.dirname(salida), { recursive: true });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', crudo, '-i', banda,
  '-vf', `setpts=PTS/${F.toFixed(4)},scale=1920:1080:flags=lanczos,fps=30,fade=t=in:st=0:d=0.8`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p',
  '-filter:a', `atempo=${F.toFixed(4)},loudnorm=I=-25:TP=-4:LRA=9,afade=t=in:d=1,afade=t=out:st=${(total / 1000 / F - 2).toFixed(2)}:d=2`, '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-shortest', '-movflags', '+faststart', salida], { stdio: 'inherit' });
if (!process.argv.includes('--conservar')) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('Temporales en', tmp);
console.log(`Vídeo listo en ${salida}`);
process.exit(0);
