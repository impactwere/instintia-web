# Web de Instintia (escuela de fauna salvaje) · ImpactWere

Web de demostración para **Instintia**, escuela profesional de fauna salvaje (Alcalá de Henares), con su asistente y su panel.
Todo está pensado como **embudo hacia la orientación académica gratuita**: de ahí nace la venta de la escuela.

## Qué hay
- `index.html` + `estilos.css` + `web.js`: la web. Barra de dos filas (logo, buscador y botones / menú de secciones) y botones
  flotantes abajo a la derecha (escuela, Instagram, WhatsApp y «¿Te oriento?»), al estilo de la web de AJ7.
  - Portada, los 3 pasos de la orientación, **test de 3 preguntas** («¿Qué formación es para mí?»), las 14 formaciones con filtros,
    prácticas, la escuela, dudas (inicios, plazas, plazos…) y el **formulario de orientación**.
  - Cada formación lleva su botón «Orientarme» y su línea de convocatoria (inicio, plazo y plazas si el panel los tiene; si no,
    «te lo confirmamos en la orientación»).
- `asistente.js`: asistente de la web. Contesta inicios, plazas, plazos, precio, prácticas, titulaciones, requisitos, sede…
  y en cada respuesta invita a la orientación. Si acepta, **filtra el perfil** (experiencia o formación previa, si estudia o trabaja,
  de dónde es), pregunta la modalidad (escuela, teléfono o videollamada), nombre, teléfono y franja, y la deja en el panel.
- `panel/`: panel de orientación. Hoy (a quién llamar primero, embudo y perfil de quien pregunta), Solicitudes (filtros por estado,
  experiencia, situación, procedencia, modalidad y formación; ficha con guion para la llamada, WhatsApp con mensaje, estados,
  agendar la orientación, notas e historial; exportar a CSV), Agenda, Convocatorias (salen al momento en la web y en el asistente),
  Formaciones (visibles y destacadas), Preguntas sin respuesta (enseñarle al asistente) y Ajustes.
- `ficha.js`: los datos de la escuela (una sola fuente). `datos.js`: guardado y convocatorias.
- `404.html` (lleva `<base href="/instintia-web/">`: solo funciona publicada) e `img/compartir.jpg` (1200×630, para WhatsApp y redes).

## Es una demostración
- Los datos se guardan **en el navegador** (localStorage `instintia:`); web y panel se ven en directo en el mismo navegador.
  Para el cliente real hace falta servidor (el del bot de WhatsApp sirve) y la contraseña de verdad con dos pasos.
- Contraseña de demostración del panel: `orienta2026`.
- Las solicitudes de ejemplo del panel son **inventadas** (teléfonos 600 000 00X). Se quitan con «Quitar los ejemplos».
- La página lleva `noindex` hasta que la escuela la apruebe.

## Pendiente de confirmar con la escuela
- Horario del equipo de orientación (el que se ve es provisional). De él sale el aviso «Orientadores disponibles ahora»: hasta que lo
  confirmen, ese aviso también es provisional.
- Fechas de inicio, plazos y plazas de cada formación (se ponen en el panel, pestaña Convocatorias). No se inventan.
- Precios: no se publican; se dan en la orientación.
- Textos legales (privacidad) con sus datos de responsable.

## Probarlo
```
python -m http.server 8931      # y abrir http://127.0.0.1:8931/  ·  panel en /panel/
node pruebas/asistente.mjs      # 39 comprobaciones del asistente
node pruebas/horario.mjs        # «orientadores disponibles ahora»: se saca del texto del horario, en hora de Madrid
node pruebas/revisar.mjs .       # revisión estática (enlaces, ids, imágenes, botones…)
CHROME=<chrome.exe> node pruebas/barrido.mjs http://127.0.0.1:8931 --anchos 320,390,768,1366   # en un navegador de verdad
```

## Vídeo de demostración

`node video/grabar.mjs` (con `CHROME=<ruta de chrome.exe>`) graba la web de esta carpeta: la portada, el test, la ficha de un curso, el
asistente cerrando una orientación y la solicitud llegando al panel. Sale en `../Vídeos/instintia-web.mp4`: unos 75 s, 1080p,
música suave y sonidos bajos (la banda de `Plantillas/BASE_plantilla-citas/scripts/video/audio4.py`). Datos inventados.
El vídeo no va a git: se sube desde la raíz con `python _Montaje/medios.py subir Proyectos__Instintia`.
