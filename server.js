import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { MongoClient, ObjectId } from 'mongodb';
import { BlobServiceClient } from '@azure/storage-blob';


// Cargar variables de entorno desde .env
dotenv.config();

//Configuraciones de entorno
// En Azure no existe el .env: estas variables se configuran en
// App Service > Configuración > Variables de entorno.
const { MONGODB_URI, AZURE_STORAGE_ACCOUNT } = process.env;
const MONGODB_DB = process.env.MONGODB_DB || process.env.MONGO_DB;
const AZURE_BLOB_CONTAINER = process.env.AZURE_BLOB_CONTAINER;
const AZURE_SAS_TOKEN = (process.env.AZURE_SAS_TOKEN || '').replace(/^\?/, '');
// Azure asigna el puerto en process.env.PORT
const port = process.env.PORT || 4000;

const faltan = ['MONGODB_URI', 'AZURE_STORAGE_ACCOUNT', 'AZURE_SAS_TOKEN', 'AZURE_BLOB_CONTAINER']
  .filter((k) => !process.env[k]);
if (!MONGODB_DB) faltan.push('MONGODB_DB');
if (faltan.length) console.warn('⚠️ Faltan variables de entorno:', faltan.join(', '));

// // Verificar si falta algo crítico
// if (!MONGODB_URI || !MONGODB_DB || !AZURE_STORAGE_CONNECTION_STRING || !AZURE_BLOB_CONTAINER || !AZURE_STORAGE_ACCOUNT || !AZURE_SAS_TOKEN) {
//   console.error('Faltan variables de entorno: MONGODB_URI, MONGODB_DB, AZURE...');
//   process.exit(1);
// }

// Cliente de Azure Blob (solo si está configurado, para no tumbar el servidor)
const container = (AZURE_STORAGE_ACCOUNT && AZURE_SAS_TOKEN && AZURE_BLOB_CONTAINER)
  ? new BlobServiceClient(`https://${AZURE_STORAGE_ACCOUNT}.blob.core.windows.net?${AZURE_SAS_TOKEN}`)
      .getContainerClient(AZURE_BLOB_CONTAINER)
  : null;

const app = express();

// Helper: genera URL pública con SAS incluido
function blobUrlWithSas(blobName) {
  return `https://${AZURE_STORAGE_ACCOUNT}.blob.core.windows.net/${AZURE_BLOB_CONTAINER}/${blobName}?${AZURE_SAS_TOKEN}`;
}

// Middlewares de seguridad y utilidades
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "default-src": ["'self'"],
      // unpkg = Leaflet; 'unsafe-inline' = script del mapa dentro de mapa.html
      "script-src": ["'self'", "'unsafe-inline'", "https://unpkg.com"],
      "style-src": ["'self'", "'unsafe-inline'", "https://unpkg.com", "https://fonts.googleapis.com"],
      "font-src": ["'self'", "data:", "https://fonts.gstatic.com"],
      "connect-src": ["'self'", "http://127.0.0.1:4000", "https://cafependent-h6g5h3cnhugvfbc0.spaincentral-01.azurewebsites.net", "https://nominatim.openstreetmap.org"],
      "img-src": ["'self'", "https:", "data:"],
    }
  }
}));
app.use(cors({ origin: true, credentials: true })); // Habilitar CORS
app.use(express.json()); // Parsear JSON
app.use(express.urlencoded({ extended: true })); // Parsear formularios HTML
app.use(morgan('dev')); // Logs HTTP
import multer from 'multer';
import crypto from 'crypto';

// Para que se vea desde azure y no de problemas de autenticidad
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ===== Contraseña de envío para la fase de pruebas =====
// La contraseña se define en la variable de entorno FORM_PASSWORD
// (.env en local, "Variables de entorno" en Azure).
// Si no está definida, los envíos quedan bloqueados para todos.
const { FORM_PASSWORD } = process.env;
if (!FORM_PASSWORD) console.warn('⚠️ Falta FORM_PASSWORD: nadie podrá enviar el formulario');

// Compara dos textos sin filtrar información por el tiempo de respuesta
function igualSeguro(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Acepta la contraseña de dos formas:
//  - Cabecera "X-Clave-Formulario": la envía formulario.js desde el campo del formulario.
//  - Ventana de login del navegador (HTTP Basic, el usuario da igual): para abrir
//    /api/inscripciones directamente en el navegador y ver los datos guardados.
function requiereClave(req, res, next) {
  const claveCabecera = req.get('X-Clave-Formulario');
  let clave = claveCabecera;
  if (clave === undefined) {
    const [tipo, valor] = (req.headers.authorization || '').split(' ');
    if (tipo === 'Basic' && valor) {
      const texto = Buffer.from(valor, 'base64').toString('utf8');
      clave = texto.slice(texto.indexOf(':') + 1);
    }
  }
  if (FORM_PASSWORD && clave !== undefined && igualSeguro(clave, FORM_PASSWORD)) return next();

  // Si viene del formulario no se pide la ventana del navegador, solo se avisa
  if (claveCabecera === undefined) res.set('WWW-Authenticate', 'Basic realm="Cafe Pendent", charset="UTF-8"');
  res.status(401).json({ error: 'Contraseña incorrecta' });
}

// Qué se protege: ver y enviar inscripciones, y cualquier cambio en la API
// (POST, PUT, DELETE). La página del formulario es pública.
app.use((req, res, next) => {
  const ruta = req.path.toLowerCase();
  const protegida =
    ruta.startsWith('/api/inscripciones') ||
    (ruta.startsWith('/api/') && req.method !== 'GET');
  return protegida ? requiereClave(req, res, next) : next();
});

app.use(express.static(path.join(__dirname, 'public')));

// Si MongoDB aún no está conectado, la API responde 503 en vez de romperse
app.use('/api', (req, res, next) => {
  if (!db) return res.status(503).json({ error: 'Base de datos no disponible' });
  next();
});


// Configurar Multer para la subida de imágenes
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 10 }, // 8MB por archivo, máx 10 archivos
  fileFilter: (req, file, cb) => {
    const ok = /image\/(png|jpe?g|webp)/i.test(file.mimetype);
    cb(ok ? null : new Error('Solo imágenes (png/jpg/webp)'), ok);
  }
});

// Generador de nombres y extensiones para imagenes
const randomName = (ext = 'bin') => crypto.randomBytes(16).toString('hex') + '.' + ext;
const extFromMime = m => (m?.split('/')[1] || 'bin').replace('jpeg', 'jpg');

// Conexión a MONGODB
let client;
let db;
async function connectToMongo() {
  client = new MongoClient(MONGODB_URI);
  await client.connect();
  db = client.db(MONGODB_DB);
  console.log('✅ Conectado a MongoDB');
}


//Helpers de validación
function parseIntegerField(value, fieldName) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number.parseInt(value, 10);
  if (Number.isNaN(num)) {
    throw new Error(`El campo "${fieldName}" debe ser un número entero`);
  }
  return num;
}
function parseDateField(value, fieldName) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`El campo "${fieldName}" no es una fecha válida`);
  }
  return d;
}

//Normalizar todos los datos que se suben antes de guardarlos.
function normalizePetPayload(body) {
  const { animal, nombre, raza, collar, edad, pelo, tamaño, color, sexo, fecha, descripcion } = body;
  if (!animal || !nombre) throw new Error('Los campos "animal" y "nombre" son obligatorios');
  const payload = {
    animal: String(animal).trim(),
    nombre: String(nombre).trim(),
    raza: raza ? String(raza).trim() : null,
    collar: parseIntegerField(collar, 'collar'),
    edad: parseIntegerField(edad, 'edad'),
    pelo: pelo ? String(pelo).trim() : null,
    color: color ? String(color).trim() : null,
    sexo: sexo ? String(sexo).trim() : null,
    fecha: parseDateField(fecha, 'fecha'),
    descripcion: descripcion ? String(descripcion).trim() : null,
  };
  payload['tamaño'] = tamaño ? String(tamaño).trim() : null;
  return payload;
}


//Rutas
//GET: Para listar toda la BBDD
app.get('/api/pets', async (req, res) => {
  try {
    const pets = await db.collection('pets')
      .find({})
      .sort({ _id: -1 })
      .toArray();
    res.json(pets);
  } catch (err) {
    console.error('Error en GET /api/pets:', err);
    res.status(500).json({ error: 'Error al obtener mascotas' });
  }
});

//POST Crear registros + subir imágenes en AZURE
app.post('/api/pets', upload.array('files', 10), async (req, res) => {
  try {
    const pet = normalizePetPayload(req.body);
    if (!pet.animal || !pet.nombre) {
      return res.status(400).json({ error: 'Los campos "animal" y "nombre" son obligatorios' });
    }

    // 1) Inserta sin fotos para obtener _id
    const baseDoc = { ...pet, photos: [] };
    const result = await db.collection('pets').insertOne(baseDoc);
    const _id = result.insertedId;

    // 2) Sube imágenes bajo carpeta del _id
    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length && !container) throw new Error('Azure Blob Storage no está configurado');
    const photos = [];
    for (const f of files) {
      const ext = extFromMime(f.mimetype);
      const blobName = `pets/${_id}/${randomName(ext)}`;
      const block = container.getBlockBlobClient(blobName);
      await block.uploadData(f.buffer, { blobHTTPHeaders: { blobContentType: f.mimetype } });
      photos.push({ blobName, mime: f.mimetype, size: f.size, uploadedAt: new Date() });
    }

    // 3) Actualiza el doc con las fotos
    if (photos.length) {
      await db.collection('pets').updateOne({ _id }, { $push: { photos: { $each: photos } } });
    }

    // 4) Devuelve el doc final
    const doc = await db.collection('pets').findOne({ _id });
    res.status(201).json(doc);
  } catch (err) {
    console.error('POST /api/pets error:', err);
    res.status(400).json({ error: err.message || 'Error al crear mascota' });
  }
});

// DELETE Eliminar registros de la BBDD
app.delete('/api/pets/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ error: 'ID no válido' });

    const result = await db.collection('pets').deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Mascota no encontrada' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Error en DELETE /api/pets/:id:', err);
    res.status(500).json({ error: 'Error al eliminar mascota' });
  }
});

//Función para buscar por objectid
function buildIdFilter(id) {
  const s = String(id || '').trim();
  const or = [{ _id: s }];
  if (ObjectId.isValid(s)) or.unshift({ _id: new ObjectId(s) });
  return { $or: or };
}
//PUT Actualizar registro
app.put('/api/pets/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const filter = buildIdFilter(id);
    const payload = normalizePetPayload(req.body);

    // DEBUG LOGS
    console.log('[PUT] id:', id);
    console.log('[PUT] filter:', JSON.stringify(filter));

    // 1) Actualiza
    const r = await db.collection('pets').updateOne(filter, { $set: payload });

    console.log('[PUT] matched:', r.matchedCount, 'modified:', r.modifiedCount);

    // 2) Si no existía, 404
    if (r.matchedCount === 0) {
      return res.status(404).json({ error: 'Mascota no encontrada' });
    }

    // 3) Devuelve el documento actual (aunque no haya cambiado nada)
    const updated = await db.collection('pets').findOne(filter);
    console.log('[PUT] returning _id:', updated?._id);
    return res.json(updated);
  } catch (err) {
    console.error('Error en PUT /api/pets/:id', err);
    return res.status(400).json({ error: err.message || 'Error al actualizar mascota' });
  }
});

//Normalizar los datos del formulario de inscripción antes de guardarlos.
function normalizeInscripcionPayload(body) {
  const { nombre, edad, genero, lugar, actividad, fecha, gmail, telefono } = body;
  if (!nombre || !gmail) throw new Error('Los campos "nombre" y "gmail" son obligatorios');
  const email = String(gmail).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('El campo "gmail" no es un correo válido');
  return {
    nombre: String(nombre).trim(),
    edad: parseIntegerField(edad, 'edad'),
    genero: genero ? String(genero).trim() : null,
    lugar: lugar ? String(lugar).trim() : null,
    actividad: actividad ? String(actividad).trim() : null,
    fecha: parseDateField(fecha, 'fecha'),
    gmail: email,
    telefono: telefono ? String(telefono).trim() : null,
  };
}

// ===== Formulario de inscripción (formulario.html) =====
//GET: Listar todas las inscripciones
app.get('/api/inscripciones', async (req, res) => {
  try {
    const inscripciones = await db.collection('inscripciones')
      .find({})
      .sort({ _id: -1 })
      .toArray();
    res.json(inscripciones);
  } catch (err) {
    console.error('Error en GET /api/inscripciones:', err);
    res.status(500).json({ error: 'Error al obtener inscripciones' });
  }
});

//POST: Crear una inscripción desde el formulario
app.post('/api/inscripciones', async (req, res) => {
  // Si llega desde fetch (formulario.js) respondemos JSON;
  // si llega como envío normal del <form> (sin JS) volvemos al formulario.
  const quiereJson = req.is('application/json');
  try {
    const doc = { ...normalizeInscripcionPayload(req.body), creadoEn: new Date() };
    const result = await db.collection('inscripciones').insertOne(doc);
    if (!quiereJson) return res.redirect(303, '/formulario.html?enviado=1');
    res.status(201).json({ _id: result.insertedId, ...doc });
  } catch (err) {
    console.error('POST /api/inscripciones error:', err);
    if (!quiereJson) return res.status(400).send(err.message || 'Error al guardar la inscripción');
    res.status(400).json({ error: err.message || 'Error al guardar la inscripción' });
  }
});

//Comprobador para saber si el servidor responde
app.get('/health', (req, res) => res.json({ ok: true, mongo: Boolean(db), blob: Boolean(container) }));

// Devuelve fotos de una mascota
app.get('/api/pets/:id/photos', async (req, res) => {
  try {
    const { id } = req.params;
    const pet = await db.collection('pets').findOne(buildIdFilter(id), { projection: { photos: 1 } });
    if (!pet) return res.status(404).json({ error: 'Mascota no encontrada' });
    const out = (pet.photos || []).map(p => ({ ...p, url: blobUrlWithSas(p.blobName) }));
    res.json(out);
  } catch (e) {
    res.status(400).json({ error: e.message || 'Error al obtener fotos' });
  }
});

// Arranque: primero se abre el puerto (Azure necesita que responda rápido)
// y después se conecta a MongoDB, reintentando si falla.
app.listen(port, () => console.log(`🚀 Servidor escuchando en http://localhost:${port}`));

async function connectWithRetry() {
  if (!MONGODB_URI || !MONGODB_DB) {
    console.error('No se conecta a MongoDB: faltan MONGODB_URI / MONGODB_DB');
    return;
  }
  try {
    await connectToMongo();
  } catch (err) {
    console.error('No se pudo conectar a MongoDB, reintento en 15 s:', err.message);
    await client?.close().catch(() => {});
    setTimeout(connectWithRetry, 15000);
  }
}
connectWithRetry();

// Cierre
process.on('SIGINT', async () => {
  try {
    await client?.close();
  } finally {
    process.exit(0);
  }
});