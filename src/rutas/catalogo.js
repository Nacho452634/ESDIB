// Rutas públicas de Cafè Pendent: actividades, cafeterías, perfiles, lugares, categorías y feed
import { Router } from 'express';
import { activities, cafes, categories, profiles, places, feed } from '../../data/seed.js';
import {
  asegurarSemilla, createCatalogItem, deleteCatalogItem, getCatalog, updateCatalogItem,
} from '../catalogo.js';
import { getDb, requireDb } from '../db.js';
import {
  normalizeActivityPayload,
  normalizeCafePayload,
  normalizeCategoryPayload,
  normalizeFeedPayload,
  normalizePlacePayload,
  normalizeProfilePayload,
  normalizeTextNoAccents,
} from '../validacion.js';

// Error con código HTTP, para responder 400/409 desde las comprobaciones
const errorHttp = (status, message) => Object.assign(new Error(message), { status });

// Filtros de /api/places: ?categoria=cultura y ?q=texto
function filtrarLugares(items, { categoria, q }) {
  const cat = String(categoria || '').trim().toLowerCase();
  const texto = normalizeTextNoAccents(q).trim();
  return items.filter((p) => (!cat || (p.categorias || []).includes(cat))
    && (!texto || normalizeTextNoAccents(`${p.nombre} ${p.direccion} ${p.etiqueta || ''}`).includes(texto)));
}

// Un lugar solo puede usar categorías que existan en la colección "categorias"
async function comprobarCategoriasDeLugar(datos) {
  const existentes = new Set((await getCatalog('categorias', categories)).map((c) => c.id));
  const desconocidas = datos.categorias.filter((c) => !existentes.has(c));
  if (desconocidas.length) {
    throw errorHttp(400, `Estas categorías no existen: ${desconocidas.join(', ')}. Créalas antes en "Categorías del mapa".`);
  }
}

// No se puede borrar una categoría mientras algún lugar la use
async function comprobarCategoriaSinUso(id) {
  await asegurarSemilla('lugares', places);
  const enUso = await getDb().collection('lugares').countDocuments({ categorias: id });
  if (enUso) {
    throw errorHttp(409, `No se puede borrar: ${enUso} lugar(es) usan esta categoría. Cámbialos de categoría antes.`);
  }
}

// Cada recurso tiene GET (público) y POST, PUT y DELETE (con contraseña)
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
    ruta: 'categorias',
    coleccion: 'categorias',
    semilla: categories,
    normalizar: normalizeCategoryPayload,
    nombre: 'categoría',
    noEncontrado: 'Categoría no encontrada',
    antesDeBorrar: comprobarCategoriaSinUso,
  },
  {
    ruta: 'places',
    coleccion: 'lugares',
    semilla: places,
    normalizar: normalizePlacePayload,
    nombre: 'lugar',
    noEncontrado: 'Lugar no encontrado',
    filtrar: filtrarLugares,
    comprobar: comprobarCategoriasDeLugar,
  },
  {
    ruta: 'feed',
    coleccion: 'publicaciones',
    semilla: feed,
    normalizar: normalizeFeedPayload,
    nombre: 'publicación',
    noEncontrado: 'Publicación no encontrada',
    // Lo más nuevo primero; las del catálogo inicial, en su orden
    orden: { sort: { creadoEn: -1, order: 1, _id: -1 } },
  },
  {
    ruta: 'cafes',
    coleccion: 'cafeterias',
    semilla: cafes,
    normalizar: normalizeCafePayload,
    nombre: 'cafetería',
    noEncontrado: 'Cafetería no encontrada',
  },
];

const router = Router();

for (const recurso of RECURSOS) {
  const { ruta, coleccion, semilla, normalizar, nombre, noEncontrado, filtrar, orden, comprobar, antesDeBorrar } = recurso;

  router.get(`/${ruta}`, async (req, res) => {
    const items = await getCatalog(coleccion, semilla, orden);
    return res.json(filtrar ? filtrar(items, req.query) : items);
  });

  router.post(`/${ruta}`, requireDb, async (req, res) => {
    try {
      const datos = normalizar(req.body);
      if (comprobar) await comprobar(datos);
      await asegurarSemilla(coleccion, semilla);
      return res.status(201).json(await createCatalogItem(coleccion, datos));
    } catch (err) {
      return res.status(err.status || 400).json({ error: err.message || `Error al crear ${nombre}` });
    }
  });

  router.put(`/${ruta}/:id`, requireDb, async (req, res) => {
    try {
      // El id de la URL manda: así no se puede "cambiar" el id al editar
      const datos = normalizar({ ...req.body, id: req.params.id });
      if (comprobar) await comprobar(datos);
      await asegurarSemilla(coleccion, semilla);
      const actualizado = await updateCatalogItem(coleccion, req.params.id, datos);
      if (!actualizado) return res.status(404).json({ error: noEncontrado });
      return res.json(actualizado);
    } catch (err) {
      return res.status(err.status || 400).json({ error: err.message || `Error al editar ${nombre}` });
    }
  });

  router.delete(`/${ruta}/:id`, requireDb, async (req, res) => {
    try {
      await asegurarSemilla(coleccion, semilla);
      if (antesDeBorrar) await antesDeBorrar(req.params.id);
      const borrado = await deleteCatalogItem(coleccion, req.params.id);
      if (!borrado) return res.status(404).json({ error: noEncontrado });
      return res.json({ ok: true });
    } catch (err) {
      if (err.status) return res.status(err.status).json({ error: err.message });
      return res.status(500).json({ error: `Error al eliminar ${nombre}` });
    }
  });
}

export default router;
