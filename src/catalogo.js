// Lectura y escritura de las colecciones públicas (actividades, lugares, perfiles, feed…)
import { buildIdFilter, getDb } from './db.js';

// MongoDB es la fuente de los datos. data/seed.js solo se usa como respaldo:
//  - si no hay conexión con MongoDB, o falla la lectura;
//  - si la colección está vacía (aún no se ha ejecutado `npm run seed`).
export async function getCatalog(collectionName, seedItems, { sort = { order: 1, _id: 1 } } = {}) {
  const db = getDb();
  if (!db) return seedItems;
  try {
    const docs = await db.collection(collectionName).find({}).sort(sort).toArray();
    return docs.length ? docs : seedItems;
  } catch (err) {
    console.warn(`⚠️ No se pudo leer "${collectionName}" de MongoDB, usando catálogo local:`, err.message);
    return seedItems;
  }
}

// Copia data/seed.js a MongoDB (solo los que falten, por "id"). Todos llevan la
// misma fecha de creación para que el campo "order" decida su posición.
// Lo usan `npm run seed` y el servidor antes de escribir en una colección vacía.
export async function cargarSemilla(db, collectionName, seedItems) {
  const col = db.collection(collectionName);
  const creadoEn = new Date(Date.UTC(2026, 0, 1));
  let insertados = 0;
  for (const [index, item] of seedItems.entries()) {
    const res = await col.updateOne(
      { id: item.id },
      { $setOnInsert: { ...item, order: index, creadoEn } },
      { upsert: true },
    );
    insertados += res.upsertedCount;
  }
  return insertados;
}

// Si la colección está vacía, la web muestra data/seed.js. Antes de la primera
// escritura se carga ese catálogo, para no "perderlo" al añadir el primer elemento.
export async function asegurarSemilla(collectionName, seedItems) {
  const db = getDb();
  if (await db.collection(collectionName).estimatedDocumentCount() > 0) return;
  const n = await cargarSemilla(db, collectionName, seedItems);
  if (n) console.log(`🌱 "${collectionName}" estaba vacía: cargados ${n} elementos de data/seed.js`);
}

// Filtro que encuentra un documento por su "id" de texto o por su _id de MongoDB
const filtroPorId = (id) => ({ $or: [{ id }, ...buildIdFilter(id).$or] });

// Crea un elemento. Se coloca al final de la lista (campo "order").
export async function createCatalogItem(collectionName, payload) {
  const col = getDb().collection(collectionName);
  if (await col.findOne({ id: payload.id })) {
    const err = new Error(`Ya existe un elemento con el id "${payload.id}"`);
    err.status = 409;
    throw err;
  }
  const [ultimo] = await col.find({ order: { $type: 'number' } }).sort({ order: -1 }).limit(1).toArray();
  const doc = { creadoEn: new Date(), ...payload, order: (ultimo?.order ?? -1) + 1 };
  const { insertedId } = await col.insertOne(doc);
  return { _id: insertedId, ...doc };
}

// Edita un elemento. Devuelve el elemento actualizado, o null si no existe.
export async function updateCatalogItem(collectionName, id, payload) {
  const col = getDb().collection(collectionName);
  const doc = await col.findOne(filtroPorId(id));
  if (!doc) return null;
  // "creadoEn" y "order" no se tocan al editar: así no cambia su posición en la web
  const { creadoEn, order, ...cambios } = payload;
  await col.updateOne({ _id: doc._id }, { $set: { ...cambios, id: doc.id ?? id, editadoEn: new Date() } });
  return col.findOne({ _id: doc._id });
}

// Borra un elemento. Devuelve true si existía.
export async function deleteCatalogItem(collectionName, id) {
  const doc = await getDb().collection(collectionName).findOneAndDelete(filtroPorId(id));
  return Boolean(doc);
}
