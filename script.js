/* =========================================================
   CAFÉ PENDENT · Interacción de la página de inicio
   ========================================================= */

/* ---------- Carruseles (Cafeterías y Perfiles) ---------- */

// Distancia de un paso: ancho de una tarjeta + hueco entre tarjetas
function stepSize(track) {
  const item = track.querySelector('.carousel__item');
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  return item ? item.offsetWidth + gap : track.clientWidth;
}

// Mueve el carrusel una tarjeta. Al llegar al final vuelve al principio (y al revés)
function moveCarousel(track, dir) {
  const maxScroll = track.scrollWidth - track.clientWidth;
  if (dir > 0 && track.scrollLeft >= maxScroll - 5) {
    track.scrollTo({ left: 0 });
  } else if (dir < 0 && track.scrollLeft <= 5) {
    track.scrollTo({ left: maxScroll });
  } else {
    track.scrollBy({ left: dir * stepSize(track) });
  }
}

// Botones de flecha
document.querySelectorAll('[data-target][data-dir]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const track = document.getElementById(btn.dataset.target);
    if (track) moveCarousel(track, Number(btn.dataset.dir));
  });
});

// Avance automático de derecha a izquierda (carruseles con data-autoplay)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll('[data-autoplay]').forEach((track) => {
  if (reduceMotion) return;
  const delay = Number(track.dataset.autoplay) || 4000;
  let paused = false;

  // Se pausa mientras el usuario lo está mirando o usando
  ['mouseenter', 'focusin', 'touchstart'].forEach((ev) =>
    track.addEventListener(ev, () => (paused = true), { passive: true })
  );
  ['mouseleave', 'focusout', 'touchend'].forEach((ev) =>
    track.addEventListener(ev, () => (paused = false), { passive: true })
  );

  setInterval(() => {
    if (!paused && !document.hidden) moveCarousel(track, 1);
  }, delay);
});

/* ---------- Perfiles: desplegar información ---------- */
document.querySelectorAll('.profile__toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const details = document.getElementById(btn.getAttribute('aria-controls'));
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    details.hidden = open;

    const name = btn.closest('.profile').querySelector('.profile__name').textContent;
    btn.setAttribute('aria-label', (open ? 'Ver' : 'Ocultar') + ' la información de ' + name);
  });
});

/* ---------- Perfiles: guardar los marcados ----------
   Los perfiles marcados se guardan en el navegador (localStorage) con la clave
   "cafePendent_perfilesGuardados". La página de perfil puede leer esa lista
   para mostrarlos en su sección de perfiles guardados.                        */
const STORAGE_KEY = 'cafePendent_perfilesGuardados';

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function writeSaved(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    /* Si el navegador no permite guardar, la casilla sigue funcionando en la página */
  }
}

const saved = new Set(readSaved());

document.querySelectorAll('.profile').forEach((card) => {
  const id = card.dataset.profileId;
  const checkbox = card.querySelector('.profile__save input');
  if (!id || !checkbox) return;

  checkbox.checked = saved.has(id);

  checkbox.addEventListener('change', () => {
    if (checkbox.checked) saved.add(id);
    else saved.delete(id);
    writeSaved([...saved]);
  });
});