// Cabeceras de seguridad y contraseña del backend
import crypto from 'node:crypto';
import helmet from 'helmet';
import { FORM_PASSWORD } from './config.js';
import { crearLimite } from './limite.js';

// Contraseñas incorrectas permitidas por IP
const intentos = crearLimite({ max: 10, minutos: 15 });

export const cabeceras = helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'", "'unsafe-inline'", 'https://unpkg.com'],
      'style-src': ["'self'", "'unsafe-inline'", 'https://unpkg.com', 'https://fonts.googleapis.com'],
      'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com'],
      'connect-src': [
        "'self'",
        'http://127.0.0.1:4000',
        'http://localhost:4000',
        'https://cafependent-h6g5h3cnhugvfbc0.spaincentral-01.azurewebsites.net',
        'https://nominatim.openstreetmap.org',
      ],
      'img-src': ["'self'", 'https:', 'data:', 'blob:'],
    },
  },
  // Helmet pone "no-referrer" por defecto, y los servidores de mapas de
  // OpenStreetMap bloquean (403 "Access blocked") las peticiones sin Referer.
  // Así se envía solo el dominio de la web (sin rutas ni datos) a otros sitios.
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
});

function igualSeguro(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Acepta cabecera X-Clave-Formulario o HTTP Basic Auth (navegador)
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
  if (clave !== undefined && intentos.superado(req)) {
    return res.status(429).json({ error: 'Demasiados intentos. Espera 15 minutos y vuelve a probar.' });
  }
  if (FORM_PASSWORD && clave !== undefined && igualSeguro(clave, FORM_PASSWORD)) {
    return next();
  }
  if (clave !== undefined) intentos.sumar(req);
  if (claveCabecera === undefined) {
    res.set('WWW-Authenticate', 'Basic realm="Cafe Pendent", charset="UTF-8"');
  }
  return res.status(401).json({ error: 'Contraseña incorrecta' });
}

// Apuntarse (POST /api/inscripciones) es público. Ver o borrar inscripciones y
// cualquier otra operación de escritura en /api/* pide la contraseña.
export function protegerApi(req, res, next) {
  const ruta = req.path.toLowerCase();
  if (req.method === 'POST' && /^\/api\/inscripciones\/?$/.test(ruta)) return next();
  const protegida =
    ruta.startsWith('/api/admin') ||
    ruta.startsWith('/api/inscripciones') ||
    (ruta.startsWith('/api/') && req.method !== 'GET');
  return protegida ? requiereClave(req, res, next) : next();
}
