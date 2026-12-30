import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import { activities, cafes, categories, profiles, places, feed } from '../data/seed.js';
import { cargarSemilla } from '../src/catalogo.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || process.env.MONGO_DB;

if (!MONGODB_URI || !MONGODB_DB) {
  console.error('❌ Faltan MONGODB_URI o MONGODB_DB en el entorno.');
  process.exit(1);
}

const collections = [
  { name: 'actividades', items: activities },
  { name: 'cafeterias', items: cafes },
  { name: 'perfiles', items: profiles },
  { name: 'categorias', items: categories },
  { name: 'lugares', items: places },
  { name: 'publicaciones', items: feed },
];

async function run() {
  const client = new MongoClient(MONGODB_URI);
  try {
    await client.connect();
    const db = client.db(MONGODB_DB);
    console.log(`✅ Conectado a MongoDB (${MONGODB_DB})`);

    // Solo añade los que falten (por "id"): no toca lo editado desde el panel.
    // Ojo: lo que se haya BORRADO desde el panel vuelve a aparecer si se ejecuta otra vez.
    for (const { name, items } of collections) {
      const inserted = await cargarSemilla(db, name, items);
      console.log(`• ${name}: ${inserted} nuevos (${items.length} en catálogo)`);
    }
    console.log('🌱 Carga inicial completada.');
  } finally {
    await client.close();
  }
}

run().catch((err) => {
  console.error('❌ Error al ejecutar la carga inicial:', err);
  process.exit(1);
});
