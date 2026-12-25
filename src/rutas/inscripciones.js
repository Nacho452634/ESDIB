// Formulario de inscripción. Apuntarse es público; ver y borrar piden la contraseña (ver seguridad.js)
import { Router } from 'express';
import { buildIdFilter, getDb, requireDb } from '../db.js';
import { normalizeInscripcionPayload } from '../validacion.js';

const router = Router();

router.get('/', requireDb, async (req, res) => {
  try {
    const inscripciones = await getDb().collection('inscripciones')
      .find({})
      .sort({ _id: -1 })
      .toArray();
    return res.json(inscripciones);
  } catch (err) {
    console.error('Error en GET /api/inscripciones:', err);
    return res.status(500).json({ error: 'Error al obtener inscripciones' });
  }
});

router.get('/:id', requireDb, async (req, res) => {
  try {
    const doc = await getDb().collection('inscripciones').findOne(buildIdFilter(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Inscripción no encontrada' });
    return res.json(doc);
  } catch (err) {
    console.error('Error en GET /api/inscripciones/:id:', err);
    return res.status(500).json({ error: 'Error al obtener inscripción' });
  }
});

router.post('/', requireDb, async (req, res) => {
  const quiereJson = req.is('application/json') || (req.get('Accept') || '').includes('application/json');
  try {
    const doc = { ...normalizeInscripcionPayload(req.body), creadoEn: new Date() };
    const result = await getDb().collection('inscripciones').insertOne(doc);
    if (!quiereJson) return res.redirect(303, '/formulario.html?enviado=1');
    return res.status(201).json({ _id: result.insertedId, ...doc });
  } catch (err) {
    console.error('POST /api/inscripciones error:', err);
    if (!quiereJson) return res.status(400).send(err.message || 'Error al guardar la inscripción');
    return res.status(400).json({ error: err.message || 'Error al guardar la inscripción' });
  }
});

router.delete('/:id', requireDb, async (req, res) => {
  try {
    const result = await getDb().collection('inscripciones').deleteOne(buildIdFilter(req.params.id));
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Inscripción no encontrada' });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Error en DELETE /api/inscripciones/:id:', err);
    return res.status(500).json({ error: 'Error al eliminar inscripción' });
  }
});

export default router;
