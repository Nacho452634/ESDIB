/* =========================================================
   CAFÈ PENDENT · Mapa
   Marcadores, filtro (Cafeterías / Residencias / Actividades)
   y barra de búsqueda funcional. Los datos están en js/data.js
   ========================================================= */
(() => {
  'use strict';
  const { $, $$, esc } = window.CP;
  const places = (window.CP_DATA && window.CP_DATA.places) || [];
  const mapEl = $('#map');
  const listEl = $('#places');
  const searchEl = $('#buscar');
  if (!mapEl || !listEl) return;

  let filter = 'cafeteria';
  let query = '';
  let selected = null;
  const markers = {};

  /* ---------- Mapa ---------- */
  const hasMap = !!window.L;
  let map = null;
  if (hasMap) {
    map = L.map(mapEl, { zoomControl: false, scrollWheelZoom: true }).setView([39.5696, 2.6502], 14);
    L.control.zoom({ position: 'topright' }).addTo(map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(map);

    places.forEach((p) => {
      const icon = L.divIcon({ className: 'pin', html: '<span></span>', iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -30] });
      const web = p.web ? `<br><a href="${esc(p.web)}" target="_blank" rel="noopener">Ver web</a>` : '';
      markers[p.id] = L.marker([p.lat, p.lng], { icon, title: p.nombre, alt: p.nombre })
        .bindPopup(`<strong>${esc(p.nombre)}</strong><br>${esc(p.direccion)}${web}`)
        .on('click', () => select(p.id, false));
    });
  }

  /* ---------- Listado ---------- */
  // Compara sin tildes ni mayúsculas ("cafeteria" encuentra "Cafetería")
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 16.7l-5.7 3.3 1.4-6.3L2.9 9.4l6.4-.7z"/></svg>';
  const stars = (n) => {
    const v = Math.round(Number(n) || 0);
    let out = '';
    for (let i = 1; i <= 5; i++) out += star.replace('<svg ', `<svg class="${i <= v ? 'is-on' : ''}" `);
    return `<div class="stars" role="img" aria-label="Valoración: ${v} de 5">${out}</div>`;
  };

  function visible() {
    const q = norm(query.trim());
    return places.filter((p) => p.tipo === filter && (!q || norm(p.nombre + ' ' + p.direccion).includes(q)));
  }

  function render() {
    const list = visible();
    if (!list.length) {
      listEl.innerHTML = '<p class="places__empty">No hemos encontrado ningún lugar con esa búsqueda.</p>';
    } else {
      listEl.innerHTML = list.map((p) => {
        const bg = p.foto ? ` style="background-image:url('${esc(p.foto)}')"` : '';
        return `<article class="place${p.id === selected ? ' is-selected' : ''}" data-id="${esc(p.id)}">
          <div class="place__img media"${bg} aria-hidden="true"></div>
          <div class="place__info">
            <h3 class="place__name">${esc(p.nombre)}</h3>
            <p class="place__addr">${esc(p.direccion)}</p>
            ${stars(p.valoracion)}
            <button class="place__btn" type="button" data-id="${esc(p.id)}">Ver detalles</button>
          </div>
        </article>`;
      }).join('');
    }
    if (!hasMap) return;
    // En el mapa solo se ven los marcadores del filtro y la búsqueda actuales
    const ids = new Set(list.map((p) => p.id));
    Object.keys(markers).forEach((id) => {
      if (ids.has(id)) markers[id].addTo(map); else map.removeLayer(markers[id]);
    });
    if (list.length) {
      const wide = window.innerWidth > 900;
      map.fitBounds(L.latLngBounds(list.map((p) => [p.lat, p.lng])), {
        paddingTopLeft: [wide ? Math.min(window.innerWidth * 0.37, 560) + 70 : 40, 110],
        paddingBottomRight: [50, 50],
        maxZoom: 16
      });
    }
  }

  function select(id, fly = true) {
    selected = id;
    $$('.place', listEl).forEach((el) => el.classList.toggle('is-selected', el.dataset.id === id));
    if (!hasMap) return;
    Object.entries(markers).forEach(([k, m]) => { const el = m.getElement(); if (el) el.classList.toggle('is-active', k === id); });
    const p = places.find((x) => x.id === id);
    if (p && fly) {
      map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 16), { duration: 0.8 });
      map.once('moveend', () => markers[id] && markers[id].openPopup());
    } else if (markers[id]) {
      markers[id].openPopup();
    }
    const item = $(`.place[data-id="${id}"]`, listEl);
    if (item && !fly) item.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ---------- Eventos ---------- */
  $$('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      filter = chip.dataset.filter;
      selected = null;
      $$('.chip').forEach((c) => {
        const on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      render();
    });
  });

  searchEl.addEventListener('input', () => { query = searchEl.value; selected = null; render(); });

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.place__btn');
    const card = e.target.closest('.place');
    const id = btn ? btn.dataset.id : card && card.dataset.id;
    if (!id) return;
    select(id, true);
    // En móvil el mapa queda más arriba: se sube hasta él para ver el marcador
    if (window.innerWidth <= 900) mapEl.scrollIntoView({ behavior: window.CP.reduce ? 'auto' : 'smooth', block: 'center' });
  });

  render();
})();
