/* =========================================================
   CAFÈ PENDENT · Formulario de inscripción
   - Rellena Lugar y Actividad si vienes del botón de una actividad
   - Valida, guarda la inscripción en el navegador (se ve en Perfil)
   ========================================================= */
(() => {
  'use strict';
  const { $, ls, KEY_REG } = window.CP;
  const form = $('#inscripcion');
  const page = $('#form-page');
  const done = $('#form-done');
  if (!form) return;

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
    error.textContent = texto;
    error.hidden = !texto;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    mostrarError('');
    if (!form.checkValidity()) {
      form.reportValidity();           // muestra el aviso del primer campo incorrecto
      return;
    }
    // Recoge los campos con atributo name (la contraseña no tiene, así no se guarda)
    const d = Object.fromEntries(new FormData(form).entries());
    for (const k in d) d[k] = String(d[k]).trim();

    boton.disabled = true;
    try {
      // 1) Guarda la inscripción en MongoDB a través del servidor
      const res = await fetch('/api/inscripciones', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // La contraseña va en una cabecera, no en los datos que se guardan
          'X-Clave-Formulario': $('#f-clave').value,
        },
        body: JSON.stringify(d),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'No se ha podido enviar el formulario');

      // 2) Y también en el navegador, para que se vea en Perfil
      ls.set(KEY_REG, { ...d, disponibilidad: fmtFecha(d.disponibilidad) });

      form.reset();
      page.classList.add('is-done');
      done.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: window.CP.reduce ? 'auto' : 'smooth' });
    } catch (err) {
      console.error(err);
      mostrarError('Error: ' + err.message);
    } finally {
      boton.disabled = false;
    }
  });
})();
