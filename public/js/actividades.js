/* =========================================================
   CAFÈ PENDENT · Actividades de la portada
   Pinta las tarjetas desde js/data.js y las actualiza con /api/activities.
   Hay una tarjeta por lugar, con la actividad que antes termina: cuando
   caduca, la sustituye la siguiente (js/vigencia.js).
   ========================================================= */
(() => {
  'use strict';

  const { $, esc, fondo, revelar, sincronizar } = window.CP;
  const { porLugar, igual, cuando } = window.CPVigencia;
  const grid = $('#activities-grid');
  if (!grid) return;

  function pintar(items) {
    const posicion = (l) => items.findIndex((a) => igual(a.lugar, l.nombre));
    const lugares = porLugar([], items).sort((a, b) => posicion(a) - posicion(b));
    if (!lugares.length) {
      grid.innerHTML = '<p>Ahora mismo no hay actividades. Vuelve pronto.</p>';
      return;
    }
    grid.innerHTML = lugares.map(({ actividades }, i) => {
      const a = actividades[0].fechas[0];
      const resto = actividades.length - 1;
      const fechas = cuando(a);
      const bg = fondo(a.foto);
      const media = a.web
        ? `<a class="activity__media media zoom"${bg} href="${esc(a.web)}" target="_blank" rel="noopener" aria-label="Ir a la web de ${esc(a.lugar)} (se abre en otra pestaña)"></a>`
        : `<div class="activity__media media"${bg} role="img" aria-label="${esc(a.lugar)}"></div>`;
      const form = `formulario.html?lugar=${encodeURIComponent(a.lugar)}&actividad=${encodeURIComponent(a.titulo)}`;
      return `<article class="activity reveal" style="--d:${((i % 3) * 0.08).toFixed(2)}s">
        ${media}
        ${a.categoria ? `<span class="activity__tag">${esc(a.categoria)}</span>` : ''}
        <h3 class="activity__place">${esc(a.lugar)}</h3>
        <h4 class="activity__name">${esc(a.titulo)}</h4>
        ${fechas ? `<p class="activity__when">${esc(fechas)}</p>` : ''}
        <p class="activity__text">${esc(a.descripcion)}</p>
        ${resto ? `<a class="activity__more" href="formulario.html?lugar=${encodeURIComponent(a.lugar)}">Y ${resto} ${resto === 1 ? 'actividad' : 'actividades'} más aquí</a>` : ''}
        <a class="round-btn" href="${esc(form)}" aria-label="Apuntarme a ${esc(a.titulo)} en ${esc(a.lugar)}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
        </a>
      </article>`;
    }).join('');
    revelar(grid);
  }

  const { activities } = window.CP_DATA;
  pintar(activities);
  sincronizar('/api/activities', activities, pintar);
})();
