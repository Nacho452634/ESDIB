/* =========================================================
   CAFÈ PENDENT · Formulario de inscripción
   - Lugar: primer desplegable. Actividad: lo que se puede hacer en ese lugar
   - No ofrece actividades caducadas (js/vigencia.js)
   - Valida y envía los datos al backend (POST /api/inscripciones)
   - Guarda una copia en el navegador para mostrarla en Perfil
   ========================================================= */
(() => {
  'use strict';

  const { $, esc, ls, sincronizar, KEY_REG } = window.CP;
  const { porLugar, admite, cuando, proximaFecha, hoy } = window.CPVigencia;
  const form = $('#inscripcion');
  const page = $('#form-page');
  const done = $('#form-done');
  if (!form) return;

  /* ---------- Lugar, actividad y fecha ---------- */
  const lugarEl = $('#f-lugar');
  const actividadEl = $('#f-actividad');
  const fechaEl = $('#f-fecha');
  const avisoEl = $('#actividad-aviso');
  let { places = [], activities = [] } = window.CP_DATA || {};
  let catalogo = [];

  // Datos que llegan en la dirección: formulario.html?lugar=...&actividad=...
  const params = new URLSearchParams(window.location.search);
  // Lo elegido se guarda aparte para no perderlo cuando llegan los datos de la API
  const elegido = { lugar: params.get('lugar') || '', actividad: params.get('actividad') || '' };

  const opciones = (vacia, valores, textos = valores) => [`<option value="">${esc(vacia)}</option>`]
    .concat(valores.map((v, i) => `<option value="${esc(v)}">${esc(textos[i])}</option>`)).join('');
  const actividadesDe = (lugar) => catalogo.find((l) => l.nombre === lugar)?.actividades || [];
  const fechasElegidas = () => actividadesDe(lugarEl.value).find((a) => a.titulo === actividadEl.value)?.fechas || [];

  function avisar(texto) {
    avisoEl.textContent = texto;
    avisoEl.hidden = !texto;
  }

  // La fecha no puede ser anterior a hoy ni quedar fuera de las fechas de la actividad
  function comprobarFecha() {
    const fechas = fechasElegidas();
    const vale = !fechaEl.value || !fechas.length || fechas.some((a) => admite(a, fechaEl.value));
    fechaEl.setCustomValidity(vale ? '' : `Ese día no se hace esta actividad. ${fechas.map(cuando).join(' / ')}.`);
  }

  function pintarFecha() {
    const fechas = fechasElegidas();
    fechaEl.min = fechas.map((a) => proximaFecha(a)).sort()[0] || hoy();
    // Solo hay último día si todas las fechas lo tienen
    fechaEl.max = fechas.length && fechas.every((a) => a.fechaFin) ? fechas.map((a) => a.fechaFin).sort().at(-1) : '';
    avisar(fechas.map(cuando).filter(Boolean).join(' / '));
    comprobarFecha();
  }

  function pintarActividades() {
    const titulos = actividadesDe(lugarEl.value).map((a) => a.titulo);
    const conFecha = (a) => [a.titulo, a.fechas.map(cuando).filter(Boolean).join(' / ')].filter(Boolean).join(' · ');
    actividadEl.innerHTML = opciones(lugarEl.value ? 'Actividad' : 'Elige antes un lugar', titulos, actividadesDe(lugarEl.value).map(conFecha));
    actividadEl.disabled = !lugarEl.value;
    if (titulos.includes(elegido.actividad)) actividadEl.value = elegido.actividad;
    else if (titulos.length === 1) [actividadEl.value] = titulos;
    pintarFecha();
  }

  function pintarLugares() {
    catalogo = porLugar(places, activities);
    const nombres = catalogo.map((l) => l.nombre);
    lugarEl.innerHTML = opciones('Lugar', nombres);
    if (nombres.includes(elegido.lugar)) lugarEl.value = elegido.lugar;
    pintarActividades();
  }

  lugarEl.addEventListener('change', () => {
    elegido.lugar = lugarEl.value;
    elegido.actividad = '';
    pintarActividades();
  });
  actividadEl.addEventListener('change', () => {
    elegido.actividad = actividadEl.value;
    pintarFecha();
  });
  fechaEl.addEventListener('input', comprobarFecha);

  pintarLugares();
  Promise.all([
    sincronizar('/api/places', places, (remotos) => { places = remotos; pintarLugares(); }),
    sincronizar('/api/activities', activities, (remotas) => { activities = remotas; pintarLugares(); }),
  ]).then(() => {
    // Se llegó desde un enlace a una actividad que ya ha caducado o se ha borrado
    if (elegido.actividad && !actividadesDe(elegido.lugar).some((a) => a.titulo === elegido.actividad)) {
      avisar(`"${elegido.actividad}" ya no está disponible. Elige otra actividad.`);
    }
  });

  const fmtFecha = (v) => (v ? v.split('-').reverse().join('/') : '');
  const boton = $('#form-boton');
  const error = $('#form-error');

  function mostrarError(texto) {
    if (!error) return;
    error.textContent = texto;
    error.hidden = !texto;
  }

  function mostrarConfirmacion() {
    page.classList.add('is-done');
    if (done) done.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: window.CP.reduce ? 'auto' : 'smooth' });
  }

  // Si el formulario se envió sin JavaScript, el servidor redirige con ?enviado=1
  if (params.has('enviado')) {
    mostrarConfirmacion();
    return;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    mostrarError('');

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Recoge los campos con atributo name
    const datos = Object.fromEntries(new FormData(form).entries());
    for (const k in datos) datos[k] = String(datos[k]).trim();

    if (boton) boton.disabled = true;

    try {
      const res = await fetch('/api/inscripciones', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(datos),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'No se ha podido enviar el formulario');

      // Copia local para que aparezca inmediatamente en Perfil
      ls.set(KEY_REG, { ...datos, disponibilidad: fmtFecha(datos.disponibilidad) });

      form.reset();
      mostrarConfirmacion();
    } catch (err) {
      console.error(err);
      mostrarError('Error: ' + err.message);
    } finally {
      if (boton) boton.disabled = false;
    }
  });
})();
