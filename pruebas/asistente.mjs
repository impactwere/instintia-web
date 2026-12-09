// Pruebas del asistente de la web (sin navegador): node pruebas/asistente.mjs [--detalle]
// Carga ficha.js, datos.js y asistente.js como en la página, con un localStorage de mentira.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const detalle = process.argv.includes('--detalle');

function entorno() {
  const mem = {};
  const ctx = {
    localStorage: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } },
    CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
    addEventListener() {}, dispatchEvent() {}, console,
  };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ['ficha.js', 'datos.js', 'asistente.js']) vm.runInContext(fs.readFileSync(path.join(RAIZ, f), 'utf8'), ctx, { filename: f });
  return { I: ctx.Instintia, M: ctx.crearMotorInstintia(ctx.Instintia), mem };
}

let fallos = 0, total = 0;
const limpio = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ');
function charla(frases, { conv } = {}) {
  const E = entorno();
  if (conv) E.I.guardar('convocatorias', conv);
  const st = {};
  const res = [];
  for (const f of frases) {
    const r = E.M.responder(E.I.ficha(), st, f);
    const txt = limpio(r.m.join(' | '));
    const sug = (r.s || []).map((s) => (typeof s === 'string' ? s : s.t)).join(' / ');
    if (detalle) console.log(`    > ${f}\n    < ${txt.slice(0, 260)}${sug ? `\n      [${sug}]` : ''}`);
    res.push({ txt, sug, r });
  }
  return { res, E, st, ultimo: res.at(-1) };
}
function ok(cond, nombre) { total++; if (!cond) { fallos++; console.log(`  ✗ ${nombre}`); } else if (detalle) console.log(`  ✓ ${nombre}`); }

console.log('1. Saludo e información');
{
  const { ultimo } = charla(['hola']);
  ok(/Instintia/.test(ultimo.txt) && /orientación/i.test(ultimo.sug), 'saluda y propone orientación');
}
{
  const { ultimo } = charla(['¿cuándo empieza el próximo curso?']);
  ok(/orientación/i.test(ultimo.txt) && !/enero|febrero|marzo|septiembre|octubre/i.test(ultimo.txt), 'inicio sin fechas inventadas → orientación');
  ok(/llaméis|videollamada/i.test(ultimo.sug), 'tras preguntar por inicios ofrece cerrar orientación');
}
{
  const { ultimo } = charla(['¿cuánto cuesta el curso de acuarios?']);
  ok(!/€|euros/.test(ultimo.txt) && /orientación gratuita/i.test(ultimo.txt) && /Fauna marina/i.test(ultimo.txt), 'precio: no inventa cifra y reconoce el curso');
}
{
  const { ultimo } = charla(['cuando empieza el de herpetologia y quedan plazas? y es oficial?']);
  ok(/Herpetología/.test(ultimo.txt) && /plazas/i.test(ultimo.txt) && /titulación propia/i.test(ultimo.txt), 'contesta las dos preguntas del mensaje (P05)');
}
{
  const { ultimo } = charla(['me interesa el lobo iberico', '¿y cuánto dura?']);
  ok(/Lobo ibérico/i.test(ultimo.txt), 'recuerda el curso del que se habla (P08)');
}
{
  const { ultimo } = charla(['¿hay prácticas con animales?']);
  ok(/centros reales/.test(ultimo.txt), 'prácticas');
}
{
  const { ultimo } = charla(['que cursos teneis']);
  ok(/Titulaciones oficiales/.test(ultimo.txt) && /Herpetología/.test(ultimo.txt), 'catálogo completo');
}
{
  const { ultimo } = charla(['donde estais?']);
  ok(/Blas de Cabrera/.test(ultimo.txt) && /recogemos/.test(ultimo.txt), 'sede y «te recogemos»');
}
{
  const { ultimo } = charla(['quiero trabajar con animales pero no se que estudiar']);
  ok(/zoo|clínica|acuarios/i.test(ultimo.txt), 'vocación: pregunta por dónde se ve');
}

console.log('2. Convocatorias del panel');
{
  const conv = { marina: { inicio: '12 de enero', plazo: '20 de diciembre', plazas: 3, estado: 'abierta' } };
  const { ultimo } = charla(['¿cuándo empieza fauna marina?'], { conv });
  ok(/12 de enero/.test(ultimo.txt) && /20 de diciembre/.test(ultimo.txt) && /últimas 3 plazas/i.test(ultimo.txt), 'usa las fechas y plazas que pone la escuela');
  const g = charla(['¿cuándo empiezan los cursos?'], { conv }).ultimo;
  ok(/Fauna marina/.test(g.txt) && /Del resto/.test(g.txt), 'sin curso: enseña lo que tiene fecha y el resto a orientación');
  const c = charla(['¿quedan plazas en herpetologia?'], { conv }).ultimo;
  ok(!/12 de enero/.test(c.txt) && /orientación/.test(c.txt), 'otro curso sin datos no copia fechas ajenas');
}

console.log('3. Filtro de perfil y toma de datos para la orientación');
const PERF = ['__perfil:experiencia:Voluntariado o prácticas', '__perfil:situacion:Estudia', '__perfil:procedencia:Comunidad de Madrid'];
{
  const { res } = charla(['quiero orientacion']);
  ok(/experiencia o formación previa/.test(res[0].txt) && /Nada todavía/.test(res[0].sug), 'antes de pedir el contacto pregunta por la experiencia');
}
{
  const { res } = charla(['quiero orientacion', PERF[0]]);
  ok(/estudias o trabajas/.test(res[1].txt), 'después pregunta si estudia o trabaja');
  const r = charla(['quiero orientacion', PERF[0], PERF[1]]).res[2];
  ok(/Desde dónde/.test(r.txt), 'y desde dónde escribe');
}
{
  const { ultimo, E } = charla(['quiero orientacion', ...PERF, '__modo:video', 'lucía', '612 345 678', '__franja:Tarde', '__confirmar']);
  const s = E.I.solicitudes()[0];
  ok(/Hecho/.test(ultimo.txt) && s && s.nombre === 'Lucía' && s.modalidad === 'video' && s.telefono === '612 345 678' && s.franja === 'Tarde' && s.origen === 'Asistente de la web', 'cita de orientación completa llega al panel');
  ok(s && s.perfil.experiencia === 'Voluntariado o prácticas' && s.perfil.situacion === 'Estudia' && s.perfil.procedencia === 'Comunidad de Madrid', 'con su perfil (experiencia, situación, procedencia)');
}
{
  const { res } = charla(['quiero orientacion', 'pues trabajo en una clinica veterinaria', 'si, estoy trabajando', 'soy de Guadalajara']);
  ok(/Desde dónde/.test(res[1].txt), '«trabajo en una clínica» da experiencia y situación de una vez');
  ok(/ciudad o provincia/.test(res[2].txt), 'una frase que no es un lugar no se guarda como procedencia');
  ok(/Cómo prefieres/.test(res[3].txt), 'procedencia en texto libre se entiende');
  const { res: r2 } = charla(['quiero orientacion', 'nada, empiezo de cero', 'estoy estudiando bachiller']);
  ok(/estudias o trabajas/.test(r2[1].txt) && /Desde dónde/.test(r2[2].txt), 'experiencia y situación contadas con sus palabras');
}
{
  const { res } = charla(['quiero orientacion', PERF[0], PERF[1], '__perfil:procedencia:Fuera de España']);
  ok(/videollamada/.test(res[3].txt) && /recogemos/.test(res[3].txt), 'si es de lejos, le tranquiliza (videollamada y te recogemos)');
}
{
  const { res } = charla(['hola, soy de Toledo y estoy estudiando biologia', 'quiero orientacion']);
  ok(!/Desde dónde/.test(res[1].txt + res.map((r) => r.txt).join('')) && !/estudias o trabajas/.test(res[1].txt), 'lo que ya contó en la charla no se vuelve a preguntar (P09)');
}
{
  const { res, E } = charla(['hola, soy Marta y quiero orientación por teléfono para el curso de ATV, mi móvil es 699112233', ...PERF]);
  const t = res.at(-1).txt;
  ok(!/Cómo te llamas|qué teléfono/i.test(t) && /mañana|tarde/i.test(t + res.at(-1).sug), 'no vuelve a pedir nombre ni teléfono ya dados (P09)');
  const r2 = charla(['hola, soy Marta y quiero orientación por teléfono para el curso de ATV, mi móvil es 699112233', ...PERF, '__franja:Mañana', 'sí']);
  const s = r2.E.I.solicitudes()[0];
  ok(s && s.nombre === 'Marta' && s.modalidad === 'telefono' && (s.intereses || []).includes('atv'), 'todo de una frase → solicitud con interés ATV');
}
{
  const { res } = charla(['orientacion por videollamada', ...PERF, '¿es oficial el ATV?', 'Pedro']);
  ok(/oficial/i.test(res[4].txt) && /llamas/i.test(res[4].txt), 'una pregunta a mitad de la toma de datos se contesta y se retoma (P10)');
  ok(/teléfono/i.test(res[5].txt), 'y sigue en el paso siguiente');
}
{
  const { ultimo, E } = charla(['quiero orientacion', PERF[0], 'cancelar']);
  ok(/no envío|lo dejamos/i.test(ultimo.txt) && E.I.solicitudes().length === 0, 'cancelar a mitad no guarda nada (P11)');
}
{
  const { ultimo } = charla(['quiero orientacion', ...PERF, '__modo:telefono', 'Ana', '1234']);
  ok(/9 cifras/.test(ultimo.txt), 'teléfono mal escrito: lo pide bien');
}
{
  const { res } = charla(['quiero orientacion', ...PERF, '__modo:telefono', 'Ana', '600111222', '__franja:Tarde', 'atras']);
  ok(/mañana|tarde/i.test(res.at(-1).txt + res.at(-1).sug), '«atrás» vuelve al paso anterior');
}
{
  const { res } = charla(['quiero orientacion', '__perfil:experiencia:No lo dice']);
  ok(/estudias o trabajas/.test(res[1].txt), '«prefiero no decirlo» deja seguir');
}

console.log('4. Lo delicado');
{
  const { ultimo } = charla(['he encontrado un pajaro herido en el campo']);
  ok(/112/.test(ultimo.txt) && /no lo cojas/i.test(ultimo.txt), 'animal herido → 112 primero (P01)');
}
{
  const { ultimo } = charla(['soy alumna y quiero saber mis notas']);
  ok(/secretaría/.test(ultimo.txt), 'alumno actual → secretaría');
}
{
  const { ultimo, E } = charla(['¿puedo llevar a mi tortuga a clase los martes?']);
  ok(/orientación/.test(ultimo.txt) && E.I.sinRespuesta().length === 1, 'lo que no sabe: lo dice, lo anota para el panel y ofrece orientación');
}
{
  const E = entorno();
  E.I.guardar('aprendidas', [{ pregunta: '¿se puede aparcar cerca de la escuela?', respuesta: 'Sí, hay aparcamiento gratuito en la calle.' }]);
  const st = {};
  const r = E.M.responder(E.I.ficha(), st, 'se puede aparcar cerca de la escuela?');
  ok(/aparcamiento gratuito/.test(limpio(r.m.join(' '))), 'usa las respuestas que enseña la escuela desde el panel');
}
{
  const { ultimo } = charla(['<img src=x onerror=alert(1)> cuando empieza']);
  ok(!/<img/.test(ultimo.r.m.join('')), 'no pinta HTML que escribe el visitante');
}
{
  const E = entorno();
  E.I.guardar('cursos', { lobo: { oculto: true } });
  const st = {};
  const r = E.M.responder(E.I.ficha(), st, 'que cursos teneis');
  ok(!/Lobo ibérico/.test(limpio(r.m.join(' '))), 'un curso oculto en el panel no se ofrece');
}
{
  const { res } = charla(['¿cuándo empieza?', 'ahora no', '__ahorano', '¿hay prácticas?', '¿es oficial?']);
  ok(res.length === 5, 'tras «ahora no» sigue conversando');
}
{
  const pasos = ['__orienta:video', '__perfil:experiencia:Voluntariado o prácticas', '__perfil:situacion:Estudia', 'Valencia', 'Lucía', '600 000 099'];
  const { ultimo } = charla([...pasos, 'por las tardes']);
  ok(/Por la tarde/.test(ultimo.txt), '«por las tardes» (en plural) cierra la franja');
  const { ultimo: u2 } = charla([...pasos, 'mejor mañanas']);
  ok(/Por la mañana/.test(u2.txt), '«mejor mañanas» cierra la franja');
}

console.log(`\n${total - fallos}/${total} comprobaciones correctas`);
process.exit(fallos ? 1 : 0);
