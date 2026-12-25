// Rutas públicas de Cafè Pendent: actividades, cafeterías, perfiles, lugares y feed
import { Router } from 'express';
import { activities, cafes, profiles, places, feed } from '../../data/seed.js';
import { deleteCatalogItem, getCatalog } from '../catalogo.js';
import { getDb, requireDb } from '../db.js';
import {
  normalizeActivityPayload,
  normalizeFeedPayload,
  normalizePlacePayload,
  normalizeProfilePayload,
  normalizeTextNoAccents,
} from '../validacion.js';

// Filtros de /api/places: ?tipo=cafeteria y ?q=texto
function filtrarLugares(items, { tipo, q }) {
  const t = String(tipo || '').trim().toLowerCase();
  const texto = normalizeTextNoAccents(q).trim();
  return items.filter((p) => (!t || String(p.tipo || '').toLowerCase() === t)
    && (!texto || normalizeTextNoAccents(`${p.nombre} ${p.direccion} ${p.categoria || ''}`).includes(texto)));
}

// Cada recurso tiene GET (público), POST y DELETE (con contraseña)
const RECURSOS = [
  {
    ruta: 'activities',
    coleccion: 'actividades',
    semilla: activities,
    normalizar: normalizeActivityPayload,
    nombre: 'actividad',
    noEncontrado: 'Actividad no encontrada',
  },
  {
    ruta: 'profiles',
    coleccion: 'perfiles',
    semilla: profiles,
    normalizar: normalizeProfilePayload,
    nombre: 'perfil',
    noEncontrado: 'Perfil no encontrado',
  },
  {
    ruta: 'places',
    coleccion: 'lugares',
    semilla: places,
    normalizar: normalizePlacePayload,
    nombre: 'lugar',
    noEncontrado: 'Lugar no encontrado',
    filtrar: filtrarLugares,
  },
  {
    ruta: 'feed',
    coleccion: 'publicaciones',
    semilla: feed,
    normalizar: normalizeFeedPayload,
    nombre: 'publicación',
    noEncontrado: 'Publicación no encontrada',
    orden: { sort: { creadoEn: -1, _id: -1 }, extrasFirst: true },
  },
];

const router = Router();

for (const { ruta, coleccion, semilla, normalizar, nombre, noEncontrado, filtrar, orden } of RECURSOS) {
  router.get(`/${ruta}`, async (req, res) => {
    const items = await getCatalog(coleccion, semilla, orden);
    return res.json(filtrar ? filtrar(items, req.query) : items);
  });

  router.post(`/${ruta}`, requireDb, async (req, res) => {
    try {
      const doc = { ...normalizar(req.body), creadoEn: new Date() };
      const result = await getDb().collection(coleccion).insertOne(doc);
      return res.status(201).json({ _id: result.insertedId, ...doc });
    } catch (err) {
      return res.status(400).json({ error: err.message || `Error al crear ${nombre}` });
    }
  });

  router.delete(`/${ruta}/:id`, requireDb, async (req, res) => {
    try {
      const borrado = await deleteCatalogItem(coleccion, semilla, req.params.id);
      if (!borrado) return res.status(404).json({ error: noEncontrado });
      return res.json({ ok: true });
    } catch (err) {
      return res.status(500).json({ error: `Error al eliminar ${nombre}` });
    }
  });
}

// Las cafeterías de la portada son de solo lectura
router.get('/cafes', async (req, res) => res.json(await getCatalog('cafeterias', cafes)));

export default router;
