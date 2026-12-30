// Servidor de Cafè Pendent: sirve la web (public/) y la API (/api)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import multer from 'multer';
import { avisarConfiguracionIncompleta, port } from './src/config.js';
import { cerrarMongo, conectarMongo, getDb } from './src/db.js';
import { blobContainer } from './src/almacenamiento.js';
import { cabeceras, protegerApi } from './src/seguridad.js';
import rutasCatalogo from './src/rutas/catalogo.js';
import rutasInscripciones from './src/rutas/inscripciones.js';
import rutasFotos from './src/rutas/fotos.js';

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const app = express();

avisarConfiguracionIncompleta();

// ===== Middlewares =====
app.use(cabeceras);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use(protegerApi);
app.use(express.static(publicDir));

// ===== Rutas =====
app.get(['/health', '/api/health'], (req, res) => {
  res.json({ ok: true, mongo: Boolean(getDb()), blob: Boolean(blobContainer) });
});
// Panel de administración (admin.html): comprueba la contraseña al entrar.
// La protección la pone protegerApi (src/seguridad.js).
app.get('/api/admin/comprobar', (req, res) => res.json({ ok: true }));
app.use('/api/inscripciones', rutasInscripciones);
app.use('/api/fotos', rutasFotos);
app.use('/api', rutasCatalogo);

// ===== 404 de API y manejador de errores =====
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Ruta de API no encontrada' });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message || 'Error al subir archivos' });
  }
  if (err) {
    console.error('Error no controlado:', err);
    return res.status(err.status || 400).json({ error: err.message || 'Error interno del servidor' });
  }
  return next();
});

// ===== Arranque y cierre ordenado =====
const server = app.listen(port, () => console.log(`🚀 Servidor escuchando en http://localhost:${port}`));
conectarMongo();

async function shutdown() {
  try {
    server.close();
    await cerrarMongo();
  } finally {
    process.exit(0);
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
