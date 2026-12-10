// Construye lo que publica GitHub Pages a partir del asistente de WhatsApp de Instintia:
//   js/bot.js        el motor del bot (mismo código que ../BOT_instintia-bot/src) para el navegador
//   panel/           el panel del bot (public/index.html, panel.css, panel.js y su letra) con el motor dentro
// Uso:  npm run construir        (BOT_DIR=<carpeta del bot> si no está en ../BOT_instintia-bot)
import { build } from 'esbuild';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..');
const BOT = path.resolve(process.env.BOT_DIR || path.join(RAIZ, '..', 'BOT_instintia-bot'));
if (!fs.existsSync(path.join(BOT, 'src', 'app.js'))) { console.error(`No encuentro el bot en ${BOT} (pon BOT_DIR=...)`); process.exit(1); }

const ADAPT = path.join(AQUI, 'adaptadores');
const nodo = {
  'node:fs': path.join(ADAPT, 'fs.js'),
  'node:path': path.join(ADAPT, 'path.js'),
  'node:async_hooks': path.join(ADAPT, 'async_hooks.js'),
  'node:crypto': path.join(ADAPT, 'crypto.js'),
  'node:url': path.join(ADAPT, 'url.js'),
};
// varios.js lleva todos los sustitutos; cada módulo de Node lee la parte que le toca
const reexporta = {
  'path.js': "import { path } from './varios.js'; export default path; export const { join, resolve, dirname, basename, extname, sep } = path;",
  'async_hooks.js': "export { AsyncLocalStorage } from './varios.js';",
  'crypto.js': "import { crypto } from './varios.js'; export default crypto;",
  'url.js': "export { fileURLToPath } from './varios.js';",
};
for (const [f, c] of Object.entries(reexporta)) fs.writeFileSync(path.join(ADAPT, f), `// generado por construir.mjs\n${c}\n`);

const navegador = {
  name: 'bot-en-el-navegador',
  setup(b) {
    b.onResolve({ filter: /^node:/ }, (a) => (nodo[a.path] ? { path: nodo[a.path] } : { errors: [{ text: `Módulo de Node sin sustituto: ${a.path}` }] }));
    // la configuración del bot lee archivos y variables del servidor: en el navegador se usa la suya
    const CONFIG = path.join(AQUI, 'config-navegador.js');
    b.onResolve({ filter: /(^|\/)config\.js$/ }, (a) => (a.path.startsWith('bot/') || a.path.startsWith('.') ? { path: CONFIG } : undefined));
    b.onResolve({ filter: /^bot\// }, (a) => ({ path: path.join(BOT, 'src', a.path.slice(4)) }));
    b.onResolve({ filter: /^bot-ficha$/ }, () => ({ path: path.join(BOT, 'negocio.json') }));
  },
};

fs.mkdirSync(path.join(RAIZ, 'js'), { recursive: true });
await build({
  entryPoints: [path.join(AQUI, 'entrada.js')],
  bundle: true, minify: true, format: 'iife', target: 'es2022', charset: 'utf8',
  outfile: path.join(RAIZ, 'js', 'bot.js'),
  banner: { js: '/* Asistente de WhatsApp de Instintia (demo en el navegador, ImpactWere). Datos de demostración inventados. */\nvar process={env:{},pid:1};var Buffer={from:(s)=>String(s)};' },
  plugins: [navegador], logLevel: 'warning',
});

// --- el panel ----------------------------------------------------------------------------------
const PANEL = path.join(RAIZ, 'panel');
fs.rmSync(PANEL, { recursive: true, force: true });
fs.mkdirSync(path.join(PANEL, 'fuentes'), { recursive: true });
let h = fs.readFileSync(path.join(BOT, 'public', 'index.html'), 'utf8');
const cambia = (de, a, que) => { if (!h.includes(de)) throw new Error(`El panel ha cambiado: no encuentro ${que}`); h = h.replace(de, a); };
cambia('<header class="barra">', '<header class="barra">\n  <a class="btn chico" href="../" aria-label="Volver a la demostración">← Demo</a>', 'la cabecera');
cambia('<span class="chip demo" id="chipDemo" hidden>Datos de demostración</span>', '<span class="chip demo" id="chipDemo" hidden>Demostración · los datos viven en este navegador</span>', 'el aviso de demostración');
// el motor del bot va antes que el código del panel: sus fetch('/api/...') los atiende él
cambia('<script src="panel.js', '<script src="../js/bot.js"></script>\n<script src="panel.js', 'el código del panel');
// versión según el contenido: así nadie se queda con un panel o un motor viejo guardado en el navegador
const huella = crypto.createHash('sha1').update(Buffer.concat(['js/bot.js'].map((f) => fs.readFileSync(path.join(RAIZ, f))).concat(['panel.css', 'panel.js'].map((f) => fs.readFileSync(path.join(BOT, 'public', f)))))).digest('hex').slice(0, 8);
h = h.replace(/(panel\.(?:css|js))\?v=[\w]+/g, `$1?v=${huella}`).replace('src="../js/bot.js"', `src="../js/bot.js?v=${huella}"`);
{ const ip = path.join(RAIZ, 'index.html'); const i0 = fs.readFileSync(ip, 'utf8'); const hDemo = (f) => crypto.createHash('sha1').update(fs.readFileSync(path.join(RAIZ, f))).digest('hex').slice(0, 8);
  const i1 = i0.replace(/src="js\/bot\.js(\?v=\w+)?"/, `src="js/bot.js?v=${huella}"`).replace(/(demo\.(css|js))\?v=\w+/g, (_, f) => `${f}?v=${hDemo(f)}`); if (i1 !== i0) fs.writeFileSync(ip, i1); }
fs.writeFileSync(path.join(PANEL, 'index.html'), `<!-- generado por fuente/construir.mjs a partir de BOT_instintia-bot/public/index.html: no editar aquí -->\n${h}`);
for (const f of ['panel.css', 'panel.js']) fs.copyFileSync(path.join(BOT, 'public', f), path.join(PANEL, f));
for (const f of fs.readdirSync(path.join(BOT, 'public', 'fuentes'))) fs.copyFileSync(path.join(BOT, 'public', 'fuentes', f), path.join(PANEL, 'fuentes', f));

console.log(`Listo: js/bot.js (${(fs.statSync(path.join(RAIZ, 'js', 'bot.js')).size / 1024).toFixed(0)} KB) y panel/, desde ${BOT}`);
