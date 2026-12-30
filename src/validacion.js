// Validación y limpieza de los datos que llegan a la API
import crypto from 'node:crypto';


// ===== Utilidades =====
function parseIntegerField(value, fieldName, { min, max } = {}) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number.parseInt(value, 10);
  if (Number.isNaN(num)) {
    throw new Error(`El campo "${fieldName}" debe ser un número entero`);
  }
  if (min !== undefined && num < min) {
    throw new Error(`El campo "${fieldName}" debe ser mayor o igual a ${min}`);
  }
  if (max !== undefined && num > max) {
    throw new Error(`El campo "${fieldName}" debe ser menor o igual a ${max}`);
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

export function normalizeText(value) {
  if (value === undefined || value === null) return null;
  const s = String(value).trim();
  return s || null;
}

export function normalizeTextNoAccents(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function isValidUrlOrPath(value) {
  if (!value) return true;
  return /^(https?:\/\/|\/|img\/)/i.test(String(value).trim());
}

// ===== Un normalizador por tipo de documento =====
export function normalizeInscripcionPayload(body) {
  const { nombre, edad, intereses, lugar, actividad, disponibilidad, gmail, telefono } = body;
  if (!nombre || !gmail) throw new Error('Los campos "nombre" y "gmail" son obligatorios');
  const email = String(gmail).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('El campo "gmail" no es un correo válido');
  }
  return {
    nombre: String(nombre).trim(),
    edad: parseIntegerField(edad, 'edad', { min: 1, max: 120 }),
    intereses: normalizeText(intereses),
    lugar: normalizeText(lugar),
    actividad: normalizeText(actividad),
    disponibilidad: parseDateField(disponibilidad, 'disponibilidad'),
    gmail: email,
    telefono: normalizeText(telefono),
  };
}

// Lugar del mapa. Que sus categorías existan de verdad en la colección
// "categorias" lo comprueba la ruta (src/rutas/catalogo.js), porque hay que consultar MongoDB.
export function normalizePlacePayload(body) {
  const { id, categorias, etiqueta, nombre, direccion, valoracion, lat, lng, web, foto, plan } = body;
  if (!nombre) throw new Error('El campo "nombre" es obligatorio');
  const listaCategorias = [...new Set([].concat(categorias ?? []).map((c) => String(c).trim()).filter(Boolean))];
  if (!listaCategorias.length) throw new Error('Elige al menos una categoría');
  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (lat === '' || lng === '' || Number.isNaN(latNum) || Number.isNaN(lngNum)) {
    throw new Error('Los campos "lat" y "lng" deben ser coordenadas numéricas válidas');
  }
  if (!isValidUrlOrPath(web) || !isValidUrlOrPath(foto)) {
    throw new Error('Las URLs de "web" o "foto" no son válidas');
  }
  return {
    id: normalizeText(id) || crypto.randomUUID(),
    categorias: listaCategorias,
    etiqueta: normalizeText(etiqueta) || '',
    nombre: String(nombre).trim(),
    direccion: normalizeText(direccion) || '',
    valoracion: parseIntegerField(valoracion ?? 4, 'valoracion', { min: 1, max: 5 }),
    lat: latNum,
    lng: lngNum,
    web: normalizeText(web) || '',
    foto: normalizeText(foto) || '',
    plan: normalizeText(plan) || '',
  };
}

// Categoría del mapa (filtro del buscador). El "id" es el identificador que
// guardan los lugares: si no se indica, se crea a partir del nombre ("Teatro y música" -> "teatro-y-musica").
export function normalizeCategoryPayload(body) {
  const { id, nombre, color } = body;
  if (!nombre) throw new Error('El campo "nombre" es obligatorio');
  const slug = normalizeTextNoAccents(normalizeText(id) || nombre)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug) throw new Error('El identificador solo puede tener letras, números y guiones');
  const hex = String(color || '').trim().toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(hex)) throw new Error('El color debe tener el formato #rrggbb');
  return { id: slug, nombre: String(nombre).trim(), color: hex };
}

export function normalizeProfilePayload(body) {
  const { id, nombre, bio, foto, edad, intereses, lugar, actividad, disponibilidad, gmail, telefono } = body;
  if (!nombre) throw new Error('El campo "nombre" es obligatorio');
  if (!isValidUrlOrPath(foto)) throw new Error('La ruta de "foto" no es válida');
  return {
    id: normalizeText(id) || crypto.randomUUID(),
    nombre: String(nombre).trim(),
    bio: normalizeText(bio) || '',
    foto: normalizeText(foto) || '',
    edad: parseIntegerField(edad, 'edad', { min: 1, max: 120 }),
    intereses: normalizeText(intereses) || '',
    lugar: normalizeText(lugar) || '',
    actividad: normalizeText(actividad) || '',
    disponibilidad: normalizeText(disponibilidad) || '',
    gmail: normalizeText(gmail) || '',
    telefono: normalizeText(telefono) || '',
  };
}

export function normalizeActivityPayload(body) {
  const { id, categoria, lugar, titulo, descripcion, web, foto } = body;
  if (!lugar || !titulo) throw new Error('Los campos "lugar" y "titulo" son obligatorios');
  if (!isValidUrlOrPath(web) || !isValidUrlOrPath(foto)) {
    throw new Error('Las URLs de "web" o "foto" no son válidas');
  }
  return {
    id: normalizeText(id) || crypto.randomUUID(),
    categoria: normalizeText(categoria) || '',
    lugar: String(lugar).trim(),
    titulo: String(titulo).trim(),
    descripcion: normalizeText(descripcion) || '',
    web: normalizeText(web) || '',
    foto: normalizeText(foto) || '',
  };
}

// Cafeterías del carrusel de la portada
export function normalizeCafePayload(body) {
  const { id, nombre, web, foto } = body;
  if (!nombre) throw new Error('El campo "nombre" es obligatorio');
  if (!isValidUrlOrPath(web) || !isValidUrlOrPath(foto)) {
    throw new Error('Las URLs de "web" o "foto" no son válidas');
  }
  return {
    id: normalizeText(id) || crypto.randomUUID(),
    nombre: String(nombre).trim(),
    web: normalizeText(web) || '',
    foto: normalizeText(foto) || '',
  };
}

export function normalizeFeedPayload(body) {
  const { id, titulo, resumen, categoria, fecha, foto } = body;
  if (!titulo || !resumen) throw new Error('Los campos "titulo" y "resumen" son obligatorios');
  if (!isValidUrlOrPath(foto)) throw new Error('La ruta de "foto" no es válida');
  return {
    id: normalizeText(id) || crypto.randomUUID(),
    titulo: String(titulo).trim(),
    resumen: String(resumen).trim(),
    categoria: normalizeText(categoria) || 'Comunidad',
    fecha: normalizeText(fecha) || new Date().toISOString().slice(0, 10),
    foto: normalizeText(foto) || '',
    creadoEn: new Date(),
  };
}
