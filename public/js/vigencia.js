/* =========================================================
   CAFÈ PENDENT · Vigencia de las actividades
   Decide si una actividad sigue disponible y qué se puede hacer en cada lugar.
   Lo usan la web, el panel y el servidor (src/rutas/inscripciones.js),
   para que la regla sea la misma en todas partes.

   Campos de una actividad (todos opcionales; sin ellos es permanente):
     fechaInicio, fechaFin  'AAAA-MM-DD', ambos días incluidos
     dias                   ['miercoles', 'sabado']: solo esos días de la semana
   ========================================================= */
(() => {
  'use strict';

  const DIAS = [
    ['lunes', 'lunes'], ['martes', 'martes'], ['miercoles', 'miércoles'], ['jueves', 'jueves'],
    ['viernes', 'viernes'], ['sabado', 'sábado'], ['domingo', 'domingo'],
  ];
  const DIA_MS = 24 * 60 * 60 * 1000;

  // Hoy en Mallorca, aunque el servidor de Azure esté en hora UTC
  const hoy = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
  const diaSemana = (fecha) => DIAS[(new Date(`${fecha}T00:00:00Z`).getUTCDay() + 6) % 7][0];
  const sumarDias = (fecha, n) => new Date(Date.parse(`${fecha}T00:00:00Z`) + n * DIA_MS).toISOString().slice(0, 10);
  const formato = (fecha) => fecha.split('-').reverse().join('/');

  // Primer día en que se puede hacer la actividad a partir de "desde", o '' si ya no queda ninguno
  function proximaFecha(a, desde = hoy()) {
    const inicio = a.fechaInicio > desde ? a.fechaInicio : desde;
    const dias = a.dias || [];
    for (let i = 0; i < 7; i += 1) {
      const fecha = sumarDias(inicio, i);
      if (a.fechaFin && fecha > a.fechaFin) return '';
      if (!dias.length || dias.includes(diaSemana(fecha))) return fecha;
    }
    return '';
  }

  const vigente = (a) => Boolean(proximaFecha(a));
  const admite = (a, fecha) => proximaFecha(a, fecha) === fecha;

  // Texto para mostrar: "Cada miércoles y sábado · Hasta el 30/03/2027". Vacío si es permanente.
  function cuando(a) {
    const partes = [];
    const dias = DIAS.filter(([id]) => (a.dias || []).includes(id)).map(([, nombre]) => nombre);
    if (dias.length) partes.push(`Cada ${dias.join(', ').replace(/, ([^,]+)$/, ' y $1')}`);
    const { fechaInicio: ini, fechaFin: fin } = a;
    const porEmpezar = ini && ini > hoy();
    if (ini && ini === fin) partes.push(`El ${formato(ini)}`);
    else if (porEmpezar && fin) partes.push(`Del ${formato(ini)} al ${formato(fin)}`);
    else if (porEmpezar) partes.push(`Desde el ${formato(ini)}`);
    else if (fin) partes.push(`Hasta el ${formato(fin)}`);
    return partes.join(' · ');
  }

  const clave = (texto) => String(texto || '').trim().toLowerCase();
  const igual = (a, b) => clave(a) === clave(b);
  const buscar = (actividades, lugar, titulo) => actividades
    .filter((a) => igual(a.lugar, lugar) && igual(a.titulo, titulo));

  // El "plan" de un lugar del mapa no tiene fechas propias. Si hay una actividad
  // con el mismo lugar y título, manda ella: cuando caduca, el plan también se oculta.
  function planVigente(lugar, actividades) {
    if (!lugar.plan) return false;
    const iguales = buscar(actividades, lugar.nombre, lugar.plan);
    return !iguales.length || iguales.some(vigente);
  }

  // Qué se puede hacer en cada lugar: [{ nombre, actividades: [{ titulo, fechas }] }]
  // "fechas" son las actividades vigentes con ese título (vacío si es un plan sin fechas).
  // Primero las que antes terminan: al caducar una, la siguiente ocupa su sitio.
  const fin = (a) => a.fechaFin || '9999';
  const porFin = (a, b) => fin(a).localeCompare(fin(b));
  function porLugar(lugares, actividades) {
    const mapa = new Map();
    const anadir = (lugar, titulo) => {
      if (!mapa.has(clave(lugar))) mapa.set(clave(lugar), { nombre: lugar, actividades: [] });
      const lista = mapa.get(clave(lugar)).actividades;
      if (lista.some((x) => clave(x.titulo) === clave(titulo))) return;
      lista.push({ titulo, fechas: buscar(actividades, lugar, titulo).filter(vigente).sort(porFin) });
    };
    actividades.filter(vigente).forEach((a) => anadir(a.lugar, a.titulo));
    lugares.filter((p) => planVigente(p, actividades)).forEach((p) => anadir(p.nombre, p.plan));
    for (const l of mapa.values()) l.actividades.sort((a, b) => porFin(a.fechas[0] || {}, b.fechas[0] || {}));
    return [...mapa.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  globalThis.CPVigencia = { DIAS, hoy, proximaFecha, vigente, admite, cuando, igual, buscar, planVigente, porLugar };
})();
