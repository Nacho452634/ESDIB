// Fotos subidas por la API: el archivo va a Azure Blob Storage y sus datos a MongoDB.
// Al subir una foto se devuelve su "ruta" (/api/fotos/<id>), que sirve como campo "foto"
// de cualquier actividad, perfil, lugar o publicación.
import crypto from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { Router } from 'express';
import multer from 'multer';
import { blobContainer, requireBlob } from '../almacenamiento.js';
import { buildIdFilter, getDb, requireDb } from '../db.js';
import { normalizeText } from '../validacion.js';

const EXTENSIONES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    const ok = file.mimetype in EXTENSIONES;
    cb(ok ? null : new Error('Solo imágenes (png/jpg/webp)'), ok);
  },
});

const coleccion = () => getDb().collection('fotos');
const presentar = ({ _id, blobName, ...datos }) => ({ _id, ruta: `/api/fotos/${_id}`, ...datos });

const router = Router();

router.get('/', requireDb, async (req, res) => {
  try {
    const fotos = await coleccion().find({}).sort({ _id: -1 }).toArray();
    return res.json(fotos.map(presentar));
  } catch (err) {
    console.error('Error en GET /api/fotos:', err);
    return res.status(500).json({ error: 'Error al obtener fotos' });
  }
});

// Devuelve la imagen a través del servidor, sin exponer la clave de Azure (SAS)
router.get('/:id', requireDb, requireBlob, async (req, res) => {
  try {
    const foto = await coleccion().findOne(buildIdFilter(req.params.id));
    if (!foto) return res.status(404).json({ error: 'Foto no encontrada' });
    const descarga = await blobContainer.getBlockBlobClient(foto.blobName).download();
    res.set({ 'Content-Type': foto.mime, 'Cache-Control': 'public, max-age=86400' });
    return await pipeline(descarga.readableStreamBody, res);
  } catch (err) {
    console.error('Error en GET /api/fotos/:id:', err);
    if (res.headersSent) return res.destroy();
    return res.status(500).json({ error: 'Error al obtener la foto' });
  }
});

// Formulario multipart: "files" (de 1 a 10 imágenes) y "descripcion" (opcional)
router.post('/', requireDb, requireBlob, upload.array('files', 10), async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ error: 'Falta la imagen (campo "files")' });
  try {
    const fotos = [];
    for (const { buffer, mimetype, size } of req.files) {
      const blobName = `fotos/${crypto.randomUUID()}.${EXTENSIONES[mimetype]}`;
      await blobContainer.getBlockBlobClient(blobName)
        .uploadData(buffer, { blobHTTPHeaders: { blobContentType: mimetype } });
      const doc = {
        blobName,
        mime: mimetype,
        size,
        descripcion: normalizeText(req.body?.descripcion) || '',
        creadoEn: new Date(),
      };
      const { insertedId } = await coleccion().insertOne(doc);
      fotos.push(presentar({ ...doc, _id: insertedId }));
    }
    return res.status(201).json(fotos);
  } catch (err) {
    console.error('Error en POST /api/fotos:', err);
    return res.status(500).json({ error: 'Error al subir la foto' });
  }
});

router.delete('/:id', requireDb, requireBlob, async (req, res) => {
  try {
    const filtro = buildIdFilter(req.params.id);
    const foto = await coleccion().findOne(filtro);
    if (!foto) return res.status(404).json({ error: 'Foto no encontrada' });
    await blobContainer.getBlockBlobClient(foto.blobName).deleteIfExists();
    await coleccion().deleteOne(filtro);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Error en DELETE /api/fotos/:id:', err);
    return res.status(500).json({ error: 'Error al eliminar la foto' });
  }
});

export default router;
