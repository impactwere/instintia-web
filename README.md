# Instintia · demostración del asistente de WhatsApp

**https://impactwere.github.io/instintia-web/** (panel en `/panel/`) · `noindex` hasta que la escuela la apruebe.

La escuela no quiere web: quiere un **asistente de WhatsApp**. Esta página sirve para enseñárselo y que lo pruebe:

- **Portada** (`index.html`, `demo.css`, `demo.js`): qué hace el asistente y un móvil con el asistente de verdad para hablar con él.
- **Panel** (`panel/`): el mismo panel que tendrá la escuela, con Hoy, Agenda, Interesados, Conversaciones, Formaciones,
  Asistente, Estadísticas y Actividad.

Las dos partes usan **el mismo motor que el bot de WhatsApp** (`../BOT_instintia-bot/src`), empaquetado para el navegador en
`js/bot.js`. Lo que se habla en el móvil aparece en el panel, y lo que pone la escuela en el panel (fechas, plazas) lo dice el
asistente al momento. Todo vive en el navegador (`localStorage`, claves `instintia-fs:`), con personas y datos inventados, y no se
envía nada a nadie. El panel de la demo no tiene contraseña; el de verdad, en el servidor del bot, sí (`PANEL_CLAVE`).

## Construir

```
npm install          # esbuild
npm run construir    # js/bot.js y panel/ desde ../BOT_instintia-bot (BOT_DIR=... si está en otro sitio)
```

`js/bot.js` y `panel/` **no se editan aquí**: se cambia el bot, se construye y se suben los dos repositorios.
`fuente/` tiene la entrada del motor en el navegador y los sustitutos de los módulos de Node (disco = `localStorage`).

## Probar

```
python -m http.server 8931
node pruebas/demo.mjs                 # de punta a punta: pedir la orientación en el móvil, verla en el panel, poner una fecha y que la diga
node pruebas/revisar.mjs .            # enlaces, imágenes, títulos, accesibilidad básica
CHROME=<chrome.exe> node pruebas/barrido.mjs http://127.0.0.1:8931 --paginas index,panel/index --anchos 320,390,768,1366,1920
```

En local, la página 404 da avisos de archivos que faltan: su `<base href="/instintia-web/">` es la ruta de GitHub Pages.
