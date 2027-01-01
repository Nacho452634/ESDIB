/* Sube a MongoDB las actividades con fecha:
     - añade las de data/agenda.js que falten (menos las que ya han caducado)
     - pone las fechas de data/seed.js a las actividades que nunca las han tenido
   No cambia nada editado desde el panel. Ojo: una actividad de la agenda que se
   haya BORRADO desde el panel vuelve a aparecer si se ejecuta otra vez.
   Uso: npm run agenda              (npm run agenda -- --probar  solo enseña lo que haría) */
import { activities } from '../data/seed.js';
import { agenda } from '../data/agenda.js';
import { createCatalogItem } from '../src/catalogo.js';
import { cerrarMongo, conectarMongo, getDb } from '../src/db.js';
import { normalizeActivityPayload } from '../src/validacion.js';

const probar = process.argv.includes('--probar');
const { vigente, cuando } = globalThis.CPVigencia;

await conectarMongo();
if (!getDb()) {
  console.error('❌ Sin conexión con MongoDB: revisa MONGODB_URI y MONGO_DB en .env');
  process.exit(1);
}
try {
  const col = getDb().collection('actividades');
  const existentes = new Map((await col.find({}).toArray()).map((a) => [a.id, a]));
  let fechadas = 0;
  let nuevas = 0;

  for (const a of activities) {
    const actual = existentes.get(a.id);
    const sinFechas = actual && ['fechaInicio', 'fechaFin', 'dias'].every((k) => actual[k] === undefined);
    if (!sinFechas || !cuando(a)) continue;
    const { fechaInicio, fechaFin, dias } = normalizeActivityPayload(a);
    console.log(`• fechas: ${a.lugar} · ${a.titulo} → ${cuando(a)}`);
    if (!probar) await col.updateOne({ _id: actual._id }, { $set: { fechaInicio, fechaFin, dias } });
    fechadas += 1;
  }
  for (const a of agenda) {
    if (existentes.has(a.id) || !vigente(a)) continue;
    console.log(`• nueva: ${a.lugar} · ${a.titulo} → ${cuando(a) || 'Siempre'}`);
    if (!probar) await createCatalogItem('actividades', normalizeActivityPayload(a));
    nuevas += 1;
  }
  console.log(`${probar ? '(prueba, no se ha guardado nada) ' : '✔ '}${nuevas} nuevas, ${fechadas} con fechas puestas`);
} finally {
  await cerrarMongo();
}
