/* =========================================================
   CAFÈ PENDENT · Actividades de la portada
   Pinta las tarjetas desde js/data.js y las actualiza con /api/activities
   ========================================================= */
(() => {
  'use strict';

  const { $, esc, fondo, revelar, sincronizar } = window.CP;
  const grid = $('#activities-grid');
  if (!grid) return;

  function pintar(items) {
    grid.innerHTML = items.map((a, i) => {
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
        <p class="activity__text">${esc(a.descripcion)}</p>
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
