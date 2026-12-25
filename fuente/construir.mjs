// Construye lo que publica GitHub Pages a partir del asistente de WhatsApp de Instintia:
//   js/bot.js        el motor del bot (mismo código que ../BOT_instintia-bot/src) para el navegador
//   index.html       el panel del bot (public/index.html) con el móvil de pruebas a la izquierda y el motor dentro
//   panel/           panel.css, panel.js y su letra (y un index.html que lleva a la portada)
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
// La demostración es solo el panel: index.html es el panel con el móvil de pruebas a la izquierda (fuente/movil.html,
// demo.js y demo.css). panel/ guarda sus archivos y su index.html solo lleva a la portada (enlaces antiguos).
const PANEL = path.join(RAIZ, 'panel');
fs.rmSync(PANEL, { recursive: true, force: true });
fs.mkdirSync(path.join(PANEL, 'fuentes'), { recursive: true });
let h = fs.readFileSync(path.join(BOT, 'public', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const cambia = (de, a, que) => { if (!h.includes(de)) throw new Error(`El panel ha cambiado: no encuentro ${que}`); h = h.replace(de, a); };
const hDe = (...fs_) => crypto.createHash('sha1').update(Buffer.concat(fs_.map((f) => fs.readFileSync(f)))).digest('hex').slice(0, 8);
const vPanel = hDe(path.join(RAIZ, 'js', 'bot.js'), path.join(BOT, 'public', 'panel.css'), path.join(BOT, 'public', 'panel.js'));
const vDemo = hDe(path.join(RAIZ, 'demo.css'), path.join(RAIZ, 'demo.js'));
cambia('<title>Panel del asistente · Instintia</title>', '<title>Instintia · Panel del asistente (demostración)</title>', 'el título');
cambia('<span class="chip demo" id="chipDemo" hidden>Datos de demostración</span>', '<span class="chip demo" id="chipDemo" hidden>Demostración · datos de prueba</span>', 'el aviso de demostración');
cambia(/<link rel="stylesheet" href="panel\.css\?v=\w+">/.exec(h)?.[0] || 'panel.css', `<link rel="stylesheet" href="panel/panel.css?v=${vPanel}">\n<link rel="stylesheet" href="demo.css?v=${vDemo}">`, 'la hoja de estilos');
cambia('<body>\n', `<body>\n<div class="dm-marco">\n${fs.readFileSync(path.join(AQUI, 'movil.html'), 'utf8').trim()}\n<div class="dm-panel">\n`, 'el cuerpo');
cambia('<div id="toast"', '</div>\n</div>\n<div id="toast"', 'el aviso');
// seguridad y legal: CSP sin scripts en línea, referer y pie con la privacidad propia de la demo (privacidad.html)
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
cambia('<meta name="robots" content="noindex,nofollow">', `<meta name="robots" content="noindex,nofollow">\n<meta http-equiv="Content-Security-Policy" content="${CSP}">\n<meta name="referrer" content="strict-origin-when-cross-origin">`, 'la meta robots');
cambia('<div id="toast"', '<p class="dm-legal">Demostración de ImpactWere con datos inventados: no es el panel real de Instintia · <a href="privacidad.html">Privacidad</a> · <a href="privacidad.html#almacenamiento">Almacenamiento</a> · <a href="https://impactwere.com/legal.html#aviso">Aviso legal</a></p>\n<div id="toast"', 'el pie legal');
// el motor del bot va antes que el código del panel: sus fetch('/api/...') los atiende él
cambia(/<script src="panel\.js\?v=\w+"><\/script>/.exec(h)?.[0] || 'panel.js', `<script src="js/demo-movil.js"></script>\n<script src="js/bot.js?v=${vPanel}"></script>\n<script src="panel/panel.js?v=${vPanel}"></script>\n<script src="demo.js?v=${vDemo}"></script>`, 'el código del panel');
h = h.replace(/(<meta http-equiv="Content-Security-Policy"[^>]*>)/, '$1\n<script src="js/marco.js"></script>'); // marcos ajenos, https y guardado bloqueado
fs.writeFileSync(path.join(RAIZ, 'index.html'), `<!-- generado por fuente/construir.mjs a partir de BOT_instintia-bot/public/index.html y fuente/movil.html: no editar aquí -->\n${h}`);
fs.writeFileSync(path.join(RAIZ, 'js', 'demo-movil.js'), '// generado por fuente/construir.mjs: el panel arranca con el móvil de pruebas al lado\nwindow.INSTINTIA_DEMO_MOVIL = true;\n');
fs.writeFileSync(path.join(PANEL, 'ir.js'), "// generado por fuente/construir.mjs: lleva a la portada conservando la pestaña\nlocation.replace('../' + location.hash);\n");
fs.writeFileSync(path.join(PANEL, 'index.html'), `<!doctype html><!-- generado por fuente/construir.mjs: el panel está en la portada -->
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<script src="../js/marco.js"></script><meta name="referrer" content="strict-origin-when-cross-origin">
<title>Instintia · Panel (demostración)</title><meta name="description" content="El panel de la demostración de Instintia está en la portada.">
<meta http-equiv="refresh" content="0; url=../"><link rel="canonical" href="../"></head>
<body><p>Demostración de ImpactWere: no es el panel real de Instintia. <a href="../">Ir al panel de Instintia</a> · <a href="../privacidad.html">Privacidad</a></p><script src="ir.js"></script></body></html>
`);
for (const f of ['panel.css', 'panel.js']) fs.copyFileSync(path.join(BOT, 'public', f), path.join(PANEL, f));
for (const f of fs.readdirSync(path.join(BOT, 'public', 'fuentes'))) fs.copyFileSync(path.join(BOT, 'public', 'fuentes', f), path.join(PANEL, 'fuentes', f));

console.log(`Listo: js/bot.js (${(fs.statSync(path.join(RAIZ, 'js', 'bot.js')).size / 1024).toFixed(0)} KB) index.html y panel/, desde ${BOT}`);
