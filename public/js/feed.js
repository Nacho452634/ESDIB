/* =========================================================
   CAFÈ PENDENT · Feed
   Pinta las publicaciones desde js/data.js y las actualiza con /api/feed
   ========================================================= */
(() => {
  'use strict';

  const { $, esc, fondo, revelar, sincronizar } = window.CP;
  const grid = $('#feed-grid');
  if (!grid) return;

  function pintar(posts) {
    grid.innerHTML = posts.map((post, i) => {
      const meta = [post.categoria, post.fecha].filter(Boolean).map(esc).join(' · ');
      return `<article class="post reveal" style="--d:${((i % 3) * 0.08).toFixed(2)}s">
        <div class="post__media media"${fondo(post.foto)} role="img" aria-label="${esc(post.titulo)}"></div>
        <div class="post__body">
          ${meta ? `<p class="post__meta">${meta}</p>` : ''}
          <h3>${esc(post.titulo)}</h3>
          <p>${esc(post.resumen)}</p>
        </div>
      </article>`;
    }).join('');
    revelar(grid);
  }

  const { feed } = window.CP_DATA;
  pintar(feed);
  sincronizar('/api/feed', feed, pintar);
})();
