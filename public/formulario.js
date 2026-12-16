/* =========================================================
   CAFÉ PENDENT · Formulario de inscripción
   Envía los datos a la API (/api/inscripciones) y los guarda en MongoDB
   ========================================================= */

// Misma URL que la página: funciona en local y en Azure
const API_BASE = '/api';

const form = document.getElementById('form-inscripcion');
const boton = document.getElementById('form-boton');
const mensaje = document.getElementById('form-mensaje');

// Muestra el aviso debajo del formulario (ok o error)
function mostrarMensaje(texto, esError = false) {
  mensaje.textContent = texto;
  mensaje.classList.toggle('is-error', esError);
  mensaje.hidden = false;
}

// Recoge los campos del formulario en un objeto (usa los atributos name)
function datosFormulario() {
  const datos = Object.fromEntries(new FormData(form));
  for (const k in datos) datos[k] = String(datos[k]).trim();
  return datos;
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  boton.disabled = true;
  mensaje.hidden = true;

  try {
    const res = await fetch(`${API_BASE}/inscripciones`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // La contraseña va en una cabecera, no en los datos que se guardan
        'X-Clave-Formulario': document.getElementById('clave').value,
      },
      body: JSON.stringify(datosFormulario()),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'No se ha podido enviar el formulario');

    form.reset();
    mostrarMensaje('¡Inscripción enviada! Gracias, te contactaremos pronto.');
  } catch (e) {
    console.error(e);
    mostrarMensaje('Error: ' + e.message, true);
  } finally {
    boton.disabled = false;
  }
});

// Si se envió sin JavaScript, el servidor vuelve con ?enviado=1
if (new URLSearchParams(location.search).has('enviado')) {
  mostrarMensaje('¡Inscripción enviada! Gracias, te contactaremos pronto.');
}
