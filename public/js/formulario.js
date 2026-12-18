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

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();           // muestra el aviso del primer campo incorrecto
      return;
    }
    const d = Object.fromEntries(new FormData(form).entries());
    d.disponibilidad = fmtFecha(d.disponibilidad);
    ls.set(KEY_REG, d);

    page.classList.add('is-done');
    done.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: window.CP.reduce ? 'auto' : 'smooth' });
  });
})();
