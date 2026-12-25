// Lectura y borrado de las colecciones públicas
import { buildIdFilter, getDb } from './db.js';

// Colecciones públicas: catálogo de data/seed.js + documentos añadidos en MongoDB.
// El catálogo manda en sus propios ids, así las novedades de data/seed.js se ven
// aunque la base de datos ya tuviera una versión anterior. Los elementos del
// catálogo que se borran por la API se anotan en "catalogo_ocultos".
export async function getCatalog(collectionName, seedItems, { sort = { order: 1, _id: 1 }, extrasFirst = false } = {}) {
  const db = getDb();
  if (!db) return seedItems;
  try {
    const [docs, hidden] = await Promise.all([
      db.collection(collectionName).find({}).sort(sort).toArray(),
      db.collection('catalogo_ocultos').find({ coleccion: collectionName }).toArray(),
    ]);
    const hiddenIds = new Set(hidden.map((h) => h.id));
    const seedIds = new Set(seedItems.map((item) => item.id));
    const catalog = seedItems.filter((item) => !hiddenIds.has(item.id));
    const extras = docs.filter((doc) => !seedIds.has(doc.id));
    return extrasFirst ? [...extras, ...catalog] : [...catalog, ...extras];
  } catch (err) {
    console.warn(`⚠️ No se pudo leer "${collectionName}" de MongoDB, usando catálogo local:`, err.message);
    return seedItems;
  }
}

// Borra un elemento de MongoDB y, si es del catálogo, deja de mostrarlo
export async function deleteCatalogItem(collectionName, seedItems, id) {
  const db = getDb();
  const filter = { $or: [{ id }, ...buildIdFilter(id).$or] };
  const doc = await db.collection(collectionName).findOneAndDelete(filter);
  const seedId = doc?.id ?? id;
  if (!seedItems.some((item) => item.id === seedId)) return Boolean(doc);
  const entry = { coleccion: collectionName, id: seedId };
  const hidden = await db.collection('catalogo_ocultos').updateOne(entry, { $setOnInsert: entry }, { upsert: true });
  return Boolean(doc) || hidden.upsertedCount > 0;
}
