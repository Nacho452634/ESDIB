/* =========================================================
   CAFÈ PENDENT · Formulario de inscripción
   - Rellena Lugar y Actividad si vienes del botón de una actividad
   - Valida y envía los datos al backend (POST /api/inscripciones)
   - Guarda una copia en el navegador para mostrarla en Perfil
   ========================================================= */
(() => {
  'use strict';

  const { $, esc, ls, KEY_REG } = window.CP;
  const form = $('#inscripcion');
  const page = $('#form-page');
  const done = $('#form-done');
  if (!form) return;

  // Sugerencias de Lugar y Actividad a partir del catálogo
  const { places = [], activities = [] } = window.CP_DATA || {};
  const planes = places.filter((p) => p.plan);
  const opciones = (valores) => [...new Set(valores)].map((v) => `<option value="${esc(v)}"></option>`).join('');
  $('#lista-lugares').innerHTML = opciones([...planes.map((p) => p.nombre), ...activities.map((a) => a.lugar)]);
  $('#lista-actividades').innerHTML = opciones([...activities.map((a) => a.titulo), ...planes.map((p) => p.plan)]);

  // Datos que llegan en la dirección: formulario.html?lugar=...&actividad=...
  const params = new URLSearchParams(window.location.search);
  if (params.get('lugar')) $('#f-lugar').value = params.get('lugar');
  if (params.get('actividad')) $('#f-actividad').value = params.get('actividad');

  // La fecha no puede ser anterior a hoy
  const hoy = new Date();
  const iso = new Date(hoy.getTime() - hoy.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $('#f-fecha').min = iso;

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
