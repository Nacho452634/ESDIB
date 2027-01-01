// Formulario de inscripción. Apuntarse es público; ver y borrar piden la contraseña (ver seguridad.js)
import { Router } from 'express';
import { activities, places } from '../../data/seed.js';
import '../../public/js/vigencia.js';
import { getCatalog } from '../catalogo.js';
import { buildIdFilter, getDb, requireDb } from '../db.js';
import { crearLimite } from '../limite.js';
import { normalizeInscripcionPayload } from '../validacion.js';

const { admite, buscar, cuando, hoy, igual, porLugar } = globalThis.CPVigencia;
const envios = crearLimite({ max: 30, minutos: 15 });
const errorHttp = (status, message) => Object.assign(new Error(message), { status });

// Solo deja apuntarse a algo que se puede hacer ahora en ese lugar y en un día en que se hace
async function comprobarActividad({ lugar, actividad, disponibilidad }) {
  const [actividades, lugares] = await Promise.all([getCatalog('actividades', activities), getCatalog('lugares', places)]);
  const opcion = porLugar(lugares, actividades).find((l) => igual(l.nombre, lugar))
    ?.actividades.find((a) => igual(a.titulo, actividad));
  if (!opcion) {
    throw errorHttp(400, buscar(actividades, lugar, actividad).length
      ? 'Esta actividad ya ha terminado. Elige otra.'
      : 'Esta actividad no existe en ese lugar. Elige otra.');
  }
  const dia = disponibilidad.toISOString().slice(0, 10);
  if (dia < hoy()) throw errorHttp(400, 'La fecha no puede ser anterior a hoy.');
  if (opcion.fechas.length && !opcion.fechas.some((a) => admite(a, dia))) {
    throw errorHttp(400, `Ese día no se hace esta actividad. ${opcion.fechas.map(cuando).join(' / ')}.`);
  }
}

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
    if (envios.superado(req)) throw errorHttp(429, 'Demasiadas inscripciones seguidas. Espera unos minutos.');
    envios.sumar(req);
    const datos = normalizeInscripcionPayload(req.body || {});
    await comprobarActividad(datos);
    const { gmail, lugar, actividad, disponibilidad } = datos;
    if (await getDb().collection('inscripciones').findOne({ gmail, lugar, actividad, disponibilidad })) {
      throw errorHttp(409, 'Ya estás apuntado/a a esta actividad ese día.');
    }
    const doc = { ...datos, creadoEn: new Date() };
    const result = await getDb().collection('inscripciones').insertOne(doc);
    if (!quiereJson) return res.redirect(303, '/formulario.html?enviado=1');
    return res.status(201).json({ _id: result.insertedId, ...doc });
  } catch (err) {
    console.warn('Inscripción rechazada:', err.message);
    const estado = err.status || 400;
    if (!quiereJson) return res.status(estado).type('text').send(err.message || 'Error al guardar la inscripción');
    return res.status(estado).json({ error: err.message || 'Error al guardar la inscripción' });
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
