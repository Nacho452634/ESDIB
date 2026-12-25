// Conexión a MongoDB con reintentos
import { MongoClient, ObjectId } from 'mongodb';
import { mongo } from './config.js';

const REINTENTO_MS = 15000;

let client;
let db;

// Devuelve la base de datos, o undefined si todavía no hay conexión
export const getDb = () => db;

export async function conectarMongo() {
  if (!mongo.uri || !mongo.dbName) {
    console.warn('ℹ️ Modo catálogo local: no se conecta a MongoDB (faltan MONGODB_URI / MONGODB_DB)');
    return;
  }
  try {
    client = new MongoClient(mongo.uri);
    await client.connect();
    db = client.db(mongo.dbName);
    console.log('✅ Conectado a MongoDB');
  } catch (err) {
    console.error('No se pudo conectar a MongoDB, reintento en 15 s:', err.message);
    await client?.close().catch(() => {});
    setTimeout(conectarMongo, REINTENTO_MS);
  }
}

export const cerrarMongo = () => client?.close();

// Middleware: corta la petición si no hay base de datos
export function requireDb(req, res, next) {
  if (!db) return res.status(503).json({ error: 'Base de datos no disponible' });
  return next();
}

// Busca por _id tanto si es ObjectId como si es texto
export function buildIdFilter(id) {
  const s = String(id || '').trim();
  const or = [{ _id: s }];
  if (ObjectId.isValid(s)) or.unshift({ _id: new ObjectId(s) });
  return { $or: or };
}
