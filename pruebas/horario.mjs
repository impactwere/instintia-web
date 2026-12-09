// Prueba del indicador «¿atiende ahora el equipo de orientación?» (datos.js · horarioEstado), en hora de Madrid.
//   node pruebas/horario.mjs
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = { window: { addEventListener() {}, dispatchEvent() {} }, localStorage: { getItem() { return null; }, setItem() {} }, CustomEvent: function () {}, Intl, Date, String };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../datos.js', import.meta.url), 'utf8'), ctx);
const I = ctx.window.Instintia;
const F = { horarioOrientacion: 'De lunes a viernes, de 10:00 a 14:00 y de 16:00 a 19:00' };

const casos = [
  ['2026-12-09T10:30:00+01:00', F, true, 'disponibles ahora'],
  ['2026-12-09T13:59:00+01:00', F, true, 'disponibles ahora'],
  ['2026-12-09T14:00:00+01:00', F, false, 'hoy desde las 16:00'],
  ['2026-12-09T08:00:00+01:00', F, false, 'hoy desde las 10:00'],
  ['2026-12-09T19:30:00+01:00', F, false, 'mañana desde las 10:00'],
  ['2026-12-11T20:00:00+01:00', F, false, 'el lunes desde las 10:00'],
  ['2026-12-12T12:00:00+01:00', F, false, 'el lunes desde las 10:00'],
  ['2026-07-15T10:30:00+02:00', F, true, 'disponibles ahora'],
  ['2026-12-12T10:30:00+01:00', { horarioOrientacion: 'De lunes a sábado, de 9:30 a 13:30' }, true, 'disponibles ahora'],
];
let mal = 0;
for (const [cuando, f, abierto, texto] of casos) {
  const e = I.horarioEstado(f, new Date(cuando));
  const ok = e && e.abierto === abierto && e.texto.includes(texto);
  if (!ok) { mal++; console.log('✗', cuando, f.horarioOrientacion, '→', JSON.stringify(e)); }
}
if (I.horarioEstado({ horarioOrientacion: 'Cuando podamos' }) !== null) { mal++; console.log('✗ un horario que no se entiende no debe enseñar nada'); }
console.log(mal ? `${mal} fallos` : `${casos.length + 1}/${casos.length + 1} comprobaciones del horario correctas`);
process.exit(mal ? 1 : 0);
