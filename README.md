# Instintia · demostración del asistente de WhatsApp

**https://impactwere.github.io/instintia-web/** · `noindex` hasta que la escuela la apruebe.

La escuela no quiere web: quiere un **asistente de WhatsApp** y su panel. La demostración es **solo el panel**, con un
**móvil de pruebas a la izquierda**:

- **Móvil** (`fuente/movil.html`, `demo.js`, `demo.css`): se escribe como un futuro alumno (nunca como la escuela). Se puede
  cambiar de cliente o empezar uno nuevo; cada uno sale con el nombre que le ha dado al asistente.
- **Panel** (el de `../BOT_instintia-bot/public`): Hoy, Agenda, Interesados, Conversaciones, Formaciones, Asistente, Estadísticas
  y Actividad. Cambia al momento con lo que se escribe en el móvil: lo nuevo desde la última vez que se miró una sección sale con un
  **número naranja** en su pestaña y un aviso abajo. En la demo, Conversaciones solo se lee (`window.INSTINTIA_DEMO_MOVIL`).
- `/panel/` solo lleva a la portada (enlaces antiguos); guarda `panel.css`, `panel.js` y la letra.

Las dos partes usan **el mismo motor que el bot de WhatsApp** (`../BOT_instintia-bot/src`), empaquetado para el navegador en
`js/bot.js`. Lo que se habla en el móvil aparece en el panel, y lo que pone la escuela en el panel (fechas, plazas) lo dice el
asistente al momento. Todo vive en el navegador (`localStorage`, claves `instintia-fs:`), con personas y datos inventados, y no se
envía nada a nadie. El panel de la demo no tiene contraseña; el de verdad, en el servidor del bot, sí (`PANEL_CLAVE`).

## Construir

```
npm install          # esbuild
npm run construir    # js/bot.js, index.html y panel/ desde ../BOT_instintia-bot (BOT_DIR=... si está en otro sitio)
```

`js/bot.js`, `index.html` y `panel/` **no se editan aquí** (el móvil sí: `fuente/movil.html`, `demo.js`, `demo.css`): se cambia el bot, se construye y se suben los dos repositorios.
`fuente/` tiene la entrada del motor en el navegador y los sustitutos de los módulos de Node (disco = `localStorage`).

## Probar

```
python -m http.server 8931
node pruebas/demo.mjs                 # de punta a punta: pedir la orientación en el móvil, verla al momento en el panel (números de nuevo), poner una fecha y que la diga, cambiar de cliente
node pruebas/acciones.mjs             # cada acción del panel (Agenda, Formaciones, Asistente, pausa, novedades, filtros, reiniciar…) y que cada pestaña se dibuje
node pruebas/revisar.mjs .            # enlaces, imágenes, títulos, accesibilidad básica
CHROME=<chrome.exe> node pruebas/barrido.mjs http://127.0.0.1:8931 --paginas index --anchos 320,390,768,1366,1920
```

En local, la página 404 da avisos de archivos que faltan: su `<base href="/instintia-web/">` es la ruta de GitHub Pages.
