/* =========================================================
   CAFÈ PENDENT · Mapa
   Marcadores de toda Mallorca, apartados (cultura, deportes,
   compras, cine…) y buscador. Pinta los datos de js/data.js
   y los actualiza con /api/places y /api/categorias (MongoDB).
   ========================================================= */
(() => {
  'use strict';

  const { $, $$, esc, fondo, sincronizar } = window.CP;
  let { places, activities } = window.CP_DATA;
  let categorias = window.CP_DATA.categories || [];
  const mapEl = $('#map');
  const listEl = $('#places');
  const searchEl = $('#buscar');
  if (!mapEl || !listEl) return;

  /* ---------- Categorías del mapa (filtros) ----------
     Vienen de la colección "categorias" de MongoDB: { id, nombre, color }.
     Cada lugar guarda en "categorias" los id de las suyas (puede tener varias,
     p. ej. compras y cine); la primera decide el color del marcador.       */
  const categoriasDe = (p) => (Array.isArray(p.categorias) ? p.categorias : []);
  const colorOf = (p) => (categorias.find((c) => c.id === categoriasDe(p)[0]) || { color: '#e4572e' }).color;

  // Títulos de lo que se puede hacer ahora en cada lugar, sin lo caducado
  let catalogo = window.CPVigencia.porLugar(places, activities);
  const planesDe = (p) => (catalogo.find((l) => window.CPVigencia.igual(l.nombre, p.nombre))?.actividades || []).map((a) => a.titulo);
  const MAX_ENLACES = 3;

  let filter = 'todo';
  let query = '';
  let selected = null;
  let markers = {};

  /* ---------- Mapa ---------- */
  const hasMap = Boolean(window.L);
  let map = null;
  if (hasMap) {
    map = L.map(mapEl, { zoomControl: false, scrollWheelZoom: true }).setView([39.62, 2.95], 10);
    L.control.zoom({ position: 'topright' }).addTo(map);
    // Mapa base de Esri: funciona sin clave y en cualquier navegador.
    // (tile.openstreetmap.org da "Access blocked" si el navegador no envía
    // la cabecera Referer, como hace Brave; CARTO ya pide clave de API.)
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Tiles &copy; <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors',
    }).addTo(map);
    // Con la isla entera a la vista los marcadores se hacen más pequeños
    const markZoom = () => mapEl.classList.toggle('is-far', map.getZoom() < 13);
    map.on('zoomend', markZoom);
    markZoom();
  }

  // Ancho que tapa el panel lateral en escritorio
  const panelWidth = () => (window.innerWidth > 900 ? Math.min(window.innerWidth * 0.37, 560) + 70 : 0);

  function rebuildMarkers() {
    if (!hasMap) return;
    Object.values(markers).forEach((m) => map.removeLayer(m));
    markers = {};
    places.forEach((p) => {
      const icon = L.divIcon({
        className: 'pin',
        html: `<span style="--pin:${colorOf(p)}"></span>`,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
        popupAnchor: [0, -30],
      });
      const tag = p.etiqueta ? `<br><small>${esc(p.etiqueta)}</small>` : '';
      const web = p.web ? `<br><a href="${esc(p.web)}" target="_blank" rel="noopener">Ver web</a>` : '';
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.lat},${p.lng}`)}`;
      const sep = web ? ' · ' : '<br>';
      const planes = planesDe(p);
      const form = `formulario.html?lugar=${encodeURIComponent(p.nombre)}`;
      const join = planes.slice(0, MAX_ENLACES)
        .map((plan) => `<br><a class="popup__join" href="${form}&amp;actividad=${encodeURIComponent(plan)}">Apuntarme: ${esc(plan)}</a>`)
        .concat(planes.length > MAX_ENLACES ? `<br><a class="popup__join" href="${form}">Ver las ${planes.length} actividades</a>` : '')
        .join('');
      markers[p.id] = L.marker([p.lat, p.lng], { icon, title: p.nombre, alt: p.nombre })
        .bindPopup(`<strong>${esc(p.nombre)}</strong>${tag}<br>${esc(p.direccion)}${web}${sep}<a href="${esc(mapsUrl)}" target="_blank" rel="noopener">Cómo llegar</a>${join}`, {
          autoPanPaddingTopLeft: [panelWidth() + 20, 90],
        })
        .on('click', () => select(p.id, false));
    });
  }

  /* ---------- Listado ---------- */
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 16.7l-5.7 3.3 1.4-6.3L2.9 9.4l6.4-.7z"/></svg>';
  const stars = (n) => {
    const v = Math.round(Number(n) || 0);
    if (!v) return '';
    let out = '';
    for (let i = 1; i <= 5; i += 1) {
      out += star.replace('<svg ', `<svg class="${i <= v ? 'is-on' : ''}" `);
    }
    return `<div class="stars" role="img" aria-label="Valoración: ${v} de 5">${out}</div>`;
  };

  function visible() {
    const q = norm(query.trim());
    return places.filter((p) => (filter === 'todo' || categoriasDe(p).includes(filter))
      && (!q || norm(`${p.nombre} ${p.direccion} ${p.etiqueta || ''} ${planesDe(p).join(' ')}`).includes(q)));
  }

  function render() {
    const list = visible();
    if (!list.length) {
      listEl.innerHTML = '<p class="places__empty">No hemos encontrado ningún lugar con esa búsqueda.</p>';
    } else {
      listEl.innerHTML = list.map((p) => {
        const planes = planesDe(p);
        const plan = planes.length > 1 ? `${planes[0]} y ${planes.length - 1} más` : planes[0];
        const tag = p.etiqueta ? `<span class="place__tag">${esc(p.etiqueta)}</span>` : '';
        return `<article class="place${p.id === selected ? ' is-selected' : ''}" data-id="${esc(p.id)}">
          <div class="place__img media"${fondo(p.foto)} aria-hidden="true"></div>
          <div class="place__info">
            ${tag}
            <h3 class="place__name">${esc(p.nombre)}</h3>
            ${plan ? `<p class="place__plan">${esc(plan)}</p>` : ''}
            <p class="place__addr">${esc(p.direccion)}</p>
            ${stars(p.valoracion)}
            <button class="place__btn" type="button" data-id="${esc(p.id)}">Ver detalles</button>
          </div>
        </article>`;
      }).join('');
    }
    if (!hasMap) return;
    const ids = new Set(list.map((p) => p.id));
    Object.keys(markers).forEach((id) => {
      if (ids.has(id)) markers[id].addTo(map);
      else map.removeLayer(markers[id]);
    });
    if (list.length) {
      map.fitBounds(L.latLngBounds(list.map((p) => [p.lat, p.lng])), {
        paddingTopLeft: [panelWidth() || 40, 110],
        paddingBottomRight: [50, 50],
        maxZoom: 16,
      });
    }
  }

  function select(id, fly = true) {
    selected = id;
    $$('.place', listEl).forEach((el) => el.classList.toggle('is-selected', el.dataset.id === id));
    if (!hasMap) return;
    Object.entries(markers).forEach(([k, m]) => {
      const el = m.getElement();
      if (el) el.classList.toggle('is-active', k === id);
    });
    const p = places.find((x) => x.id === id);
    if (p && fly) {
      // Centra el lugar en la parte del mapa que no tapa el panel
      const zoom = Math.max(map.getZoom(), 16);
      const center = map.unproject(map.project([p.lat, p.lng], zoom).subtract([panelWidth() / 2, 0]), zoom);
      map.flyTo(center, zoom, { duration: 0.8 });
      map.once('moveend', () => markers[id] && markers[id].openPopup());
    } else if (markers[id]) {
      markers[id].openPopup();
    }
    const item = $(`.place[data-id="${id}"]`, listEl);
    if (item && !fly) item.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ---------- Eventos ---------- */
  const chipsEl = $('#chips');
  function renderChips() {
    // Solo se muestran las categorías que tienen algún lugar
    const usadas = categorias.filter((c) => places.some((p) => categoriasDe(p).includes(c.id)));
    if (filter !== 'todo' && !usadas.some((c) => c.id === filter)) filter = 'todo';
    chipsEl.innerHTML = [{ id: 'todo', nombre: 'Todo' }, ...usadas].map((c) => {
      const on = c.id === filter;
      const dot = c.color ? `<i class="chip__dot" style="background:${esc(c.color)}"></i>` : '';
      return `<button class="chip${on ? ' is-active' : ''}" type="button" data-filter="${esc(c.id)}" aria-pressed="${on}">${dot}${esc(c.nombre)}</button>`;
    }).join('');
  }

  chipsEl.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    filter = chip.dataset.filter;
    selected = null;
    $$('.chip', chipsEl).forEach((c) => {
      const on = c === chip;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
    listEl.scrollTop = 0;
    render();
  });

  if (searchEl) {
    searchEl.form.addEventListener('submit', (e) => e.preventDefault());
    searchEl.addEventListener('input', () => {
      query = searchEl.value;
      selected = null;
      render();
    });
  }

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.place__btn');
    const card = e.target.closest('.place');
    const id = btn ? btn.dataset.id : card && card.dataset.id;
    if (!id) return;
    select(id, true);
    if (window.innerWidth <= 900) {
      mapEl.scrollIntoView({ behavior: window.CP.reduce ? 'auto' : 'smooth', block: 'center' });
    }
  });

  renderChips();
  rebuildMarkers();
  render();

  const repintar = () => {
    catalogo = window.CPVigencia.porLugar(places, activities);
    renderChips();
    rebuildMarkers();
    render();
  };
  sincronizar('/api/categorias', categorias, (remotas) => {
    categorias = remotas;
    repintar();
  });
  sincronizar('/api/places', places, (remotos) => {
    places = remotos;
    repintar();
  });
  sincronizar('/api/activities', activities, (remotas) => {
    activities = remotas;
    repintar();
  });
})();
