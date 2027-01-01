// Límite de peticiones por IP, para frenar envíos masivos y pruebas de contraseñas.
// Se guarda en memoria: se reinicia con el servidor.

// En Azure la IP real es la última de X-Forwarded-For (con puerto). En local esa
// cabecera la podría inventar cualquiera, así que se usa la de la conexión.
function ipDe(req) {
  if (process.env.WEBSITE_SITE_NAME) {
    const ultima = (req.get('X-Forwarded-For') || '').split(',').at(-1).trim();
    if (ultima) return ultima.replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/, '$1').replace(/^\[(.+)\](:\d+)?$/, '$1');
  }
  return req.socket.remoteAddress;
}

export function crearLimite({ max, minutos }) {
  const ventana = minutos * 60 * 1000;
  const cuentas = new Map();
  setInterval(() => {
    for (const [ip, c] of cuentas) if (c.hasta <= Date.now()) cuentas.delete(ip);
  }, ventana).unref();

  const actual = (req) => {
    const c = cuentas.get(ipDe(req));
    return c && c.hasta > Date.now() ? c : null;
  };
  return {
    superado: (req) => (actual(req)?.n ?? 0) >= max,
    sumar(req) {
      const c = actual(req) ?? { n: 0, hasta: Date.now() + ventana };
      c.n += 1;
      cuentas.set(ipDe(req), c);
    },
  };
}
