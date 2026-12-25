import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import { activities, cafes, profiles, places, feed } from '../data/seed.js';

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
  { name: 'lugares', items: places },
  { name: 'publicaciones', items: feed },
];

async function run() {
  const client = new MongoClient(MONGODB_URI);
  try {
    await client.connect();
    const db = client.db(MONGODB_DB);
    console.log(`✅ Conectado a MongoDB (${MONGODB_DB})`);

    for (const { name, items } of collections) {
      const col = db.collection(name);
      let inserted = 0;
      for (const [index, item] of items.entries()) {
        const res = await col.updateOne(
          { id: item.id },
          { $setOnInsert: { ...item, order: index, creadoEn: new Date() } },
          { upsert: true }
        );
        if (res.upsertedCount > 0) inserted += 1;
      }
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
