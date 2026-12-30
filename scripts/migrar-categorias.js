/* Convierte los lugares que ya están en MongoDB al formato con categorías:
     - crea la colección "categorias" con las de data/seed.js (solo las que falten)
     - "secciones" pasa a llamarse "categorias" (si no tenía, se deduce de "tipo")
     - el texto libre "categoria" (Museo, Playa…) pasa a llamarse "etiqueta"
     - se quita "tipo"
   Se puede ejecutar varias veces: solo cambia los lugares que aún tengan el formato antiguo.
   Uso: npm run migrar */
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import { categories } from '../data/seed.js';
import { cargarSemilla } from '../src/catalogo.js';

dotenv.config({ quiet: true });

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || process.env.MONGO_DB;
if (!MONGODB_URI || !MONGODB_DB) {
  console.error('❌ Faltan MONGODB_URI o MONGODB_DB en el entorno.');
  process.exit(1);
}

const client = new MongoClient(MONGODB_URI);
try {
  await client.connect();
  const db = client.db(MONGODB_DB);
  console.log(`✅ Conectado a MongoDB (${MONGODB_DB})`);

  const nuevas = await cargarSemilla(db, 'categorias', categories);
  console.log(`• categorias: ${nuevas} nuevas (${categories.length} en catálogo)`);

  const lugares = db.collection('lugares');
  const antiguos = await lugares.find({
    $or: [{ secciones: { $exists: true } }, { tipo: { $exists: true } }, { categoria: { $exists: true } }],
  }).toArray();

  for (const l of antiguos) {
    const deTipo = l.tipo === 'actividad' ? 'cultura' : l.tipo;
    const cats = l.categorias?.length ? l.categorias : (l.secciones?.length ? l.secciones : [deTipo].filter(Boolean));
    const set = { categorias: cats };
    if (l.categoria !== undefined && l.etiqueta === undefined) set.etiqueta = l.categoria || '';
    await lugares.updateOne(
      { _id: l._id },
      { $set: set, $unset: { secciones: '', tipo: '', categoria: '' } },
    );
  }
  console.log(`• lugares: ${antiguos.length} convertidos al formato nuevo`);

  // Comprobación final: todos los lugares con categorías que existan
  const ids = (await db.collection('categorias').find({}).toArray()).map((c) => c.id);
  const malos = await lugares.countDocuments({ $or: [{ categorias: { $size: 0 } }, { categorias: { $nin: ids } }] });
  console.log(malos ? `⚠️ ${malos} lugar(es) con categorías vacías o inexistentes` : '✔ Todos los lugares tienen categorías válidas');
} catch (err) {
  console.error('❌ Error en la migración:', err);
  process.exitCode = 1;
} finally {
  await client.close();
}
