/* =========================================================
   CAFÈ PENDENT · Panel de administración (admin.html)
   Gestiona lugares del mapa, actividades, perfiles, feed,
   inscripciones y fotos a través de la API del servidor.
   Todas las operaciones de escritura llevan la contraseña
   del backend (FORM_PASSWORD) en la cabecera X-Clave-Formulario.
   ========================================================= */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  /* ---------- 1. Qué se puede gestionar ----------
     Cada sección define su API, las columnas de la lista y los campos
     del formulario. Para añadir un campo nuevo basta con añadirlo aquí
     (y en src/validacion.js, que es quien decide qué se guarda).      */
  // Categorías del mapa (colección "categorias"): se cargan de la API al abrir
  // las pestañas de lugares y categorías, así siempre son las que hay en MongoDB.
  let categoriasMapa = [];
  // Lugares del mapa, para sugerirlos al escribir el lugar de una actividad
  let lugaresMapa = [];
  // Inscripciones, para contar cuánta gente se ha apuntado a cada actividad
  let inscritos = [];
  const { DIAS, vigente, cuando, igual } = window.CPVigencia;
  const apuntados = (a) => inscritos.filter((i) => igual(i.lugar, a.lugar) && igual(i.actividad, a.titulo)).length;
  const nombreCategoria = (id) => categoriasMapa.find((c) => c.id === id)?.nombre || id;

  const SECCIONES = {
    places: {
      titulo: 'Lugares del mapa',
      singular: 'lugar',
      ayuda: 'Cafeterías, residencias y sitios de actividades que aparecen en el mapa.',
      api: '/api/places',
      columnas: [['nombre', 'Nombre'], ['categorias', 'Categorías'], ['etiqueta', 'Etiqueta'], ['direccion', 'Dirección']],
      campos: [
        { name: 'nombre', label: 'Nombre', required: true },
        { name: 'categorias', label: 'Categorías (filtros del mapa)', type: 'checks', required: true,
          options: () => categoriasMapa.map((c) => [c.id, c.nombre, c.color]) },
        { name: 'etiqueta', label: 'Etiqueta (texto que se ve en la ficha)', placeholder: 'Ej.: Museo, Playa, Mirador…' },
        { name: 'direccion', label: 'Dirección' },
        { name: 'coords', label: 'Ubicación (haz clic en el mapa o arrastra el marcador)', type: 'coords' },
        { name: 'valoracion', label: 'Valoración (1 a 5)', type: 'number', min: 1, max: 5 },
        { name: 'web', label: 'Web o enlace', placeholder: 'https://…' },
        { name: 'foto', label: 'Foto', type: 'foto' },
        { name: 'plan', label: 'Actividad propuesta (plan)', placeholder: 'Ej.: Dinosaurios de la Patagonia' },
      ],
    },
    categorias: {
      titulo: 'Categorías del mapa',
      singular: 'categoría',
      ayuda: 'Son los filtros del buscador del mapa. Cada lugar indica a cuáles pertenece. No se puede borrar una categoría mientras algún lugar la use.',
      api: '/api/categorias',
      columnas: [['nombre', 'Nombre'], ['id', 'Identificador'], ['color', 'Color']],
      campos: [
        { name: 'nombre', label: 'Nombre', required: true, placeholder: 'Ej.: Gastronomía' },
        { name: 'id', label: 'Identificador (opcional: se crea a partir del nombre y no se puede cambiar después)',
          placeholder: 'Ej.: gastronomia', soloAlCrear: true },
        { name: 'color', label: 'Color del marcador', type: 'color', required: true },
      ],
    },
    activities: {
      titulo: 'Actividades',
      singular: 'actividad',
      ayuda: 'Actividades a las que la gente se puede apuntar. Al pasar la fecha de fin dejan de verse en la web, pero siguen aquí: cambia las fechas para volver a publicarlas.',
      api: '/api/activities',
      columnas: [['titulo', 'Título'], ['lugar', 'Lugar'], ['categoria', 'Categoría'], ['cuando', 'Cuándo'], ['apuntados', 'Apuntados']],
      campos: [
        { name: 'titulo', label: 'Título', required: true },
        { name: 'lugar', label: 'Lugar (igual que en el mapa)', required: true, sugerencias: () => lugaresMapa.map((p) => p.nombre) },
        { name: 'categoria', label: 'Categoría', placeholder: 'Ej.: Exposición, Taller…' },
        { name: 'fechaInicio', label: 'Primer día (opcional)', type: 'date' },
        { name: 'fechaFin', label: 'Último día (vacío = no caduca)', type: 'date' },
        { name: 'dias', label: 'Solo estos días de la semana (ninguno = todos)', type: 'checks', options: DIAS },
        { name: 'descripcion', label: 'Descripción', type: 'textarea' },
        { name: 'web', label: 'Web', placeholder: 'https://…' },
        { name: 'foto', label: 'Foto', type: 'foto' },
      ],
    },
    cafes: {
      titulo: 'Cafeterías (portada)',
      singular: 'cafetería',
      ayuda: 'Cafeterías del carrusel de la página de inicio. Las del mapa están en "Lugares del mapa".',
      api: '/api/cafes',
      columnas: [['nombre', 'Nombre'], ['web', 'Enlace']],
      campos: [
        { name: 'nombre', label: 'Nombre', required: true },
        { name: 'web', label: 'Enlace (web o Google Maps)', placeholder: 'https://…' },
        { name: 'foto', label: 'Foto', type: 'foto' },
      ],
    },
    profiles: {
      titulo: 'Perfiles',
      singular: 'perfil',
      ayuda: 'Perfiles recomendados que se muestran en la web.',
      api: '/api/profiles',
      columnas: [['nombre', 'Nombre'], ['edad', 'Edad'], ['actividad', 'Actividad']],
      campos: [
        { name: 'nombre', label: 'Nombre', required: true },
        { name: 'edad', label: 'Edad', type: 'number', min: 1, max: 120 },
        { name: 'bio', label: 'Biografía', type: 'textarea' },
        { name: 'intereses', label: 'Intereses' },
        { name: 'lugar', label: 'Lugar' },
        { name: 'actividad', label: 'Actividad' },
        { name: 'disponibilidad', label: 'Disponibilidad', placeholder: 'dd/mm/aaaa' },
        { name: 'gmail', label: 'Gmail', type: 'email' },
        { name: 'telefono', label: 'Teléfono', type: 'tel' },
        { name: 'foto', label: 'Foto', type: 'foto' },
      ],
    },
    feed: {
      titulo: 'Feed',
      singular: 'publicación',
      ayuda: 'Publicaciones de la página Feed.',
      api: '/api/feed',
      columnas: [['titulo', 'Título'], ['categoria', 'Categoría'], ['fecha', 'Fecha']],
      campos: [
        { name: 'titulo', label: 'Título', required: true },
        { name: 'resumen', label: 'Resumen', type: 'textarea', required: true },
        { name: 'categoria', label: 'Categoría', placeholder: 'Ej.: Cafeterías, Comunidad…' },
        { name: 'fecha', label: 'Fecha', type: 'date' },
        { name: 'foto', label: 'Foto', type: 'foto' },
      ],
    },
    inscripciones: {
      titulo: 'Inscripciones',
      singular: 'inscripción',
      ayuda: 'Personas que han rellenado el formulario. Solo se pueden consultar y borrar.',
      api: '/api/inscripciones',
      soloLectura: true,
      idCampo: '_id',
      columnas: [['nombre', 'Nombre'], ['edad', 'Edad'], ['actividad', 'Actividad'], ['lugar', 'Lugar'],
        ['disponibilidad', 'Disponibilidad'], ['gmail', 'Gmail'], ['telefono', 'Teléfono']],
    },
    fotos: {
      titulo: 'Fotos',
      singular: 'foto',
      ayuda: 'Imágenes subidas a Azure. Copia su ruta para usarla en el campo "Foto" (o súbelas directamente desde cada formulario).',
      api: '/api/fotos',
      soloLectura: true,
      idCampo: '_id',
    },
  };

  /* ---------- 2. Contraseña y llamadas a la API ---------- */
  const CLAVE_KEY = 'cafePendent_adminClave';
  const leerClave = () => { try { return sessionStorage.getItem(CLAVE_KEY) || ''; } catch { return ''; } };
  const guardarClave = (c) => { try { c ? sessionStorage.setItem(CLAVE_KEY, c) : sessionStorage.removeItem(CLAVE_KEY); } catch { /* sin almacenamiento */ } };
  let clave = leerClave();

  async function api(url, { method = 'GET', body, formData } = {}) {
    const headers = { 'X-Clave-Formulario': clave, Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(url, {
      method,
      headers,
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      salir('La contraseña no es correcta o ha cambiado. Vuelve a entrar.');
      throw new Error('Contraseña incorrecta');
    }
    if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
    return data;
  }

  /* ---------- 3. Avisos ---------- */
  function aviso(el, texto) {
    el.textContent = texto || '';
    el.hidden = !texto;
  }

  let toastTimer;
  function toast(texto) {
    const el = $('#toast');
    el.textContent = texto;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3000);
  }

  function confirmar(texto) {
    const dlg = $('#confirmar');
    $('#confirmar-texto').textContent = texto;
    dlg.returnValue = '';
    dlg.showModal();
    return new Promise((resolve) => {
      dlg.addEventListener('close', () => resolve(dlg.returnValue === 'si'), { once: true });
    });
  }

  /* ---------- 4. Entrar y salir ---------- */
  function mostrarPanel(si) {
    $('#vista-login').hidden = si;
    $('#vista-panel').hidden = !si;
  }

  function salir(motivo) {
    clave = '';
    guardarClave('');
    mostrarPanel(false);
    aviso($('#login-error'), motivo || '');
    $('#login-clave').value = '';
    $('#login-clave').focus();
  }

  $('#form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    aviso($('#login-error'), '');
    const intento = $('#login-clave').value;
    try {
      const res = await fetch('/api/admin/comprobar', { headers: { 'X-Clave-Formulario': intento } });
      if (res.status === 401) throw new Error('Contraseña incorrecta');
      // Live Server y similares solo sirven los archivos, sin la API
      if (res.status === 404) throw new Error('Esta página no la está sirviendo el backend. Ejecuta "npm run dev" y entra en http://localhost:4000/admin.html');
      if (res.status === 429) throw new Error('Demasiados intentos. Espera 15 minutos y vuelve a probar.');
      if (!res.ok) throw new Error('No se ha podido conectar con el servidor');
      clave = intento;
      guardarClave(clave);
      mostrarPanel(true);
      abrirSeccion(seccionActual);
    } catch (err) {
      aviso($('#login-error'), err.message);
    }
  });

  $('#boton-salir').addEventListener('click', () => salir());

  /* ---------- 5. Pestañas y lista ---------- */
  let seccionActual = 'places';
  let items = [];

  $('#pestanas').innerHTML = Object.entries(SECCIONES)
    .map(([id, s]) => `<button type="button" class="pestana" data-seccion="${id}">${esc(s.titulo)}</button>`)
    .join('');
  $('#pestanas').addEventListener('click', (e) => {
    const b = e.target.closest('[data-seccion]');
    if (b) abrirSeccion(b.dataset.seccion);
  });

  const idDe = (item, s) => String(s.idCampo === '_id' ? item._id : (item.id ?? item._id));

  async function abrirSeccion(id) {
    seccionActual = id;
    const s = SECCIONES[id];
    document.querySelectorAll('.pestana').forEach((b) => {
      const activa = b.dataset.seccion === id;
      b.classList.toggle('is-activa', activa);
      b.setAttribute('aria-current', activa ? 'page' : 'false');
    });
    $('#seccion-titulo').textContent = s.titulo;
    $('#seccion-ayuda').textContent = s.ayuda;
    $('#boton-nuevo').hidden = Boolean(s.soloLectura);
    $('#form-subida').hidden = id !== 'fotos';
    $('#boton-csv').hidden = id !== 'inscripciones';
    $('#buscador').value = '';
    aviso($('#seccion-error'), '');
    $('#lista').innerHTML = '<p class="vacio">Cargando…</p>';
    try {
      if (id === 'places') categoriasMapa = await api('/api/categorias');
      if (id === 'activities') [lugaresMapa, inscritos] = await Promise.all([api('/api/places'), api('/api/inscripciones')]);
      items = await api(s.api);
      if (id === 'categorias') categoriasMapa = items;
      pintarLista();
    } catch (err) {
      items = [];
      $('#lista').innerHTML = '';
      aviso($('#seccion-error'), `No se ha podido cargar: ${err.message}`);
    }
  }

  function textoCelda(valor) {
    if (valor === null || valor === undefined || valor === '') return '—';
    if (Array.isArray(valor)) return valor.join(', ');
    if (/^\d{4}-\d{2}-\d{2}T/.test(String(valor))) return new Date(valor).toLocaleDateString('es-ES');
    return String(valor);
  }

  function pintarLista() {
    const s = SECCIONES[seccionActual];
    const q = $('#buscador').value.trim().toLowerCase();
    // En actividades también se puede buscar "caducada" o "vigente"
    const estado = (it) => (seccionActual === 'activities' ? `${cuando(it)} ${vigente(it) ? 'vigente' : 'caducada'}` : '');
    const visibles = items.filter((it) => !q || `${JSON.stringify(it)} ${estado(it)}`.toLowerCase().includes(q));

    if (!visibles.length) {
      $('#lista').innerHTML = `<p class="vacio">${q ? 'No hay resultados para esa búsqueda.' : 'Todavía no hay nada aquí.'}</p>`;
      return;
    }

    if (seccionActual === 'fotos') {
      $('#lista').innerHTML = `<div class="fotos">${visibles.map((f) => `
        <figure class="foto">
          <img src="${esc(f.ruta)}" alt="${esc(f.descripcion)}" loading="lazy">
          <figcaption>
            <span class="foto__desc">${esc(f.descripcion || 'Sin descripción')}</span>
            <code>${esc(f.ruta)}</code>
            <span class="acciones">
              <button class="boton boton--mini boton--suave" type="button" data-copiar="${esc(f.ruta)}">Copiar ruta</button>
              <button class="boton boton--mini boton--peligro" type="button" data-borrar="${esc(f._id)}">Borrar</button>
            </span>
          </figcaption>
        </figure>`).join('')}</div>`;
      return;
    }

    const cabecera = s.columnas.map(([, t]) => `<th scope="col">${esc(t)}</th>`).join('');
    const filas = visibles.map((it) => {
      const id = idDe(it, s);
      const celdas = s.columnas.map(([k]) => {
        if (k === 'categorias') return `<td>${esc(textoCelda((it.categorias || []).map(nombreCategoria)))}</td>`;
        if (k === 'apuntados') return `<td>${apuntados(it)}</td>`;
        if (k === 'cuando') return `<td>${esc(cuando(it) || 'Siempre')}${vigente(it) ? '' : ' <span class="etiqueta">caducada</span>'}</td>`;
        if (k === 'color') return `<td><span class="muestra" style="background:${esc(it.color)}"></span> ${esc(it.color)}</td>`;
        return `<td>${esc(textoCelda(it[k]))}</td>`;
      }).join('');
      const marca = it.editadoEn ? ' <span class="etiqueta">editado</span>' : '';
      return `<tr>${celdas.replace('</td>', `${marca}</td>`)}
        <td class="acciones">
          ${s.soloLectura ? '' : `<button class="boton boton--mini boton--suave" type="button" data-editar="${esc(id)}">Editar</button>`}
          <button class="boton boton--mini boton--peligro" type="button" data-borrar="${esc(id)}">Borrar</button>
        </td></tr>`;
    }).join('');
    $('#lista').innerHTML = `
      <p class="contador">${visibles.length} de ${items.length}</p>
      <div class="tabla-scroll"><table class="tabla">
        <thead><tr>${cabecera}<th scope="col"><span class="sr-only">Acciones</span></th></tr></thead>
        <tbody>${filas}</tbody>
      </table></div>`;
  }

  $('#buscador').addEventListener('input', pintarLista);

  // Descarga las inscripciones en CSV, con ";" y BOM para que Excel en español lo abra bien
  $('#boton-csv').addEventListener('click', () => {
    const { columnas } = SECCIONES.inscripciones;
    const celda = (v) => {
      let t = v === null || v === undefined ? '' : textoCelda(v);
      // Lo escribe cualquiera desde el formulario: que Excel no lo ejecute como fórmula
      if (/^[=+\-@\t\r]/.test(t) && !/^\+[\d\s]+$/.test(t)) t = `'${t}`;
      return `"${t.replace(/"/g, '""')}"`;
    };
    const filas = [columnas.map(([, t]) => celda(t)), ...items.map((it) => columnas.map(([k]) => celda(it[k])))];
    const url = URL.createObjectURL(new Blob(['\ufeff' + filas.map((f) => f.join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'inscripciones.csv' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  $('#lista').addEventListener('click', async (e) => {
    const s = SECCIONES[seccionActual];
    const editar = e.target.closest('[data-editar]');
    const borrar = e.target.closest('[data-borrar]');
    const copiar = e.target.closest('[data-copiar]');

    if (editar) {
      const item = items.find((it) => idDe(it, s) === editar.dataset.editar);
      if (item) abrirEditor(item);
    }

    if (copiar) {
      try {
        await navigator.clipboard.writeText(copiar.dataset.copiar);
        toast('Ruta copiada');
      } catch {
        toast(`Ruta: ${copiar.dataset.copiar}`);
      }
    }

    if (borrar) {
      const id = borrar.dataset.borrar;
      const item = items.find((it) => idDe(it, s) === id);
      const nombre = item?.nombre || item?.titulo || item?.descripcion || 'este elemento';
      const ok = await confirmar(`Se borrará "${nombre}" de la web. Esta acción no se puede deshacer.`);
      if (!ok) return;
      try {
        await api(`${s.api}/${encodeURIComponent(id)}`, { method: 'DELETE' });
        toast(`${s.singular[0].toUpperCase()}${s.singular.slice(1)} borrado/a`);
        abrirSeccion(seccionActual);
      } catch (err) {
        aviso($('#seccion-error'), `No se ha podido borrar: ${err.message}`);
      }
    }
  });

  /* ---------- 6. Editor (crear y editar) ---------- */
  const editor = $('#editor');
  let editando = null;      // id del elemento que se edita, o null si es nuevo
  let mapaEditor = null;

  function campoHtml(c, valor) {
    const id = `c-${c.name}`;
    const req = c.required ? ' required' : '';
    const ph = c.placeholder ? ` placeholder="${esc(c.placeholder)}"` : '';
    const etiqueta = `<label class="etiqueta-campo" for="${id}">${esc(c.label)}${c.required ? ' *' : ''}</label>`;
    switch (c.type) {
      case 'textarea':
        return `<div class="grupo">${etiqueta}<textarea class="campo" id="${id}" name="${c.name}" rows="4"${req}${ph}>${esc(valor)}</textarea></div>`;
      case 'select':
        return `<div class="grupo">${etiqueta}<select class="campo" id="${id}" name="${c.name}"${req}>
          <option value="">Elige…</option>
          ${c.options.map(([v, t]) => `<option value="${esc(v)}"${v === valor ? ' selected' : ''}>${esc(t)}</option>`).join('')}
        </select></div>`;
      case 'checks': {
        const marcados = new Set([].concat(valor || []));
        const opciones = typeof c.options === 'function' ? c.options() : c.options;
        const lista = opciones.length
          ? opciones.map(([v, t, color]) => `<label class="check"><input type="checkbox" name="${c.name}" value="${esc(v)}"${marcados.has(v) ? ' checked' : ''}>${color ? ` <span class="muestra" style="background:${esc(color)}"></span>` : ''} ${esc(t)}</label>`).join('')
          : '<span class="seccion-ayuda">No hay categorías. Créalas en la pestaña "Categorías del mapa".</span>';
        return `<fieldset class="grupo grupo--checks"${c.required ? ` data-requerido="${c.name}"` : ''}><legend class="etiqueta-campo">${esc(c.label)}${c.required ? ' *' : ''}</legend>
          ${lista}
        </fieldset>`;
      }
      case 'color':
        return `<div class="grupo">${etiqueta}<input class="campo campo--color" id="${id}" name="${c.name}" type="color" value="${esc(valor || '#e2725c')}"${req}></div>`;
      case 'coords':
        return `<div class="grupo grupo--ancho">
          <span class="etiqueta-campo">${esc(c.label)} *</span>
          <div class="mapa-editor" id="mapa-editor"></div>
          <div class="fila">
            <label>Latitud <input class="campo" id="c-lat" name="lat" type="number" step="any" required value="${esc(valor?.lat)}"></label>
            <label>Longitud <input class="campo" id="c-lng" name="lng" type="number" step="any" required value="${esc(valor?.lng)}"></label>
          </div>
        </div>`;
      case 'foto':
        return `<div class="grupo grupo--ancho">${etiqueta}
          <div class="foto-campo">
            <img class="foto-campo__vista" id="vista-${c.name}" alt=""${valor ? ` src="${esc(valor)}"` : ' hidden'}>
            <div class="foto-campo__controles">
              <input class="campo" id="${id}" name="${c.name}" type="text" value="${esc(valor)}" placeholder="img/… o /api/fotos/…">
              <label class="boton boton--mini boton--suave">Subir foto
                <input type="file" accept="image/png,image/jpeg,image/webp" data-subir="${c.name}" hidden>
              </label>
            </div>
          </div>
        </div>`;
      default: {
        const tipo = c.type || 'text';
        const extra = `${c.min !== undefined ? ` min="${c.min}"` : ''}${c.max !== undefined ? ` max="${c.max}"` : ''}`;
        const lista = c.sugerencias
          ? `<datalist id="${id}-lista">${c.sugerencias().map((v) => `<option value="${esc(v)}"></option>`).join('')}</datalist>`
          : '';
        return `<div class="grupo">${etiqueta}<input class="campo" id="${id}" name="${c.name}" type="${tipo}" value="${esc(valor)}"${req}${ph}${extra}${lista ? ` list="${id}-lista"` : ''}>${lista}</div>`;
      }
    }
  }

  function abrirEditor(item = null) {
    const s = SECCIONES[seccionActual];
    editando = item ? idDe(item, s) : null;
    $('#editor-titulo').textContent = item ? `Editar ${s.singular}` : `Añadir ${s.singular}`;
    $('#editor-campos').innerHTML = s.campos.map((c) => {
      const valor = c.type === 'coords' ? { lat: item?.lat, lng: item?.lng } : item?.[c.name];
      const html = campoHtml(c, valor ?? '');
      // Un campo "soloAlCrear" (p. ej. el identificador) no se puede cambiar al editar
      return item && c.soloAlCrear ? html.replace('<input ', '<input readonly ') : html;
    }).join('');
    aviso($('#editor-error'), '');
    editor.showModal();
    if ($('#mapa-editor')) iniciarMapaEditor();
  }

  // Mapa para elegir la ubicación de un lugar
  function iniciarMapaEditor() {
    if (!window.L) return;
    if (mapaEditor) { mapaEditor.remove(); mapaEditor = null; }
    const latIn = $('#c-lat');
    const lngIn = $('#c-lng');
    const tiene = latIn.value !== '' && lngIn.value !== '';
    const centro = tiene ? [Number(latIn.value), Number(lngIn.value)] : [39.62, 2.95];
    mapaEditor = L.map('mapa-editor').setView(centro, tiene ? 15 : 9);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri',
    }).addTo(mapaEditor);
    const marcador = L.marker(centro, { draggable: true, opacity: tiene ? 1 : 0.5 }).addTo(mapaEditor);
    const poner = (ll) => {
      marcador.setLatLng(ll).setOpacity(1);
      latIn.value = ll.lat.toFixed(5);
      lngIn.value = ll.lng.toFixed(5);
    };
    mapaEditor.on('click', (e) => poner(e.latlng));
    marcador.on('dragend', () => poner(marcador.getLatLng()));
    const mover = () => {
      if (latIn.value === '' || lngIn.value === '') return;
      const ll = [Number(latIn.value), Number(lngIn.value)];
      marcador.setLatLng(ll).setOpacity(1);
      mapaEditor.setView(ll);
    };
    latIn.addEventListener('change', mover);
    lngIn.addEventListener('change', mover);
    // El diálogo acaba de abrirse: Leaflet necesita recalcular su tamaño
    setTimeout(() => mapaEditor.invalidateSize(), 50);
  }

  function datosEditor() {
    const s = SECCIONES[seccionActual];
    const form = $('#form-editor');
    const datos = {};
    for (const c of s.campos) {
      if (c.type === 'checks') {
        datos[c.name] = [...form.querySelectorAll(`input[name="${c.name}"]:checked`)].map((i) => i.value);
      } else if (c.type === 'coords') {
        datos.lat = form.elements.lat.value;
        datos.lng = form.elements.lng.value;
      } else {
        datos[c.name] = form.elements[c.name].value.trim();
      }
    }
    return datos;
  }

  $('#form-editor').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    aviso($('#editor-error'), '');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const sinMarcar = [...form.querySelectorAll('[data-requerido]')]
      .find((g) => !g.querySelector('input:checked'));
    if (sinMarcar) {
      aviso($('#editor-error'), 'Elige al menos una categoría.');
      return;
    }
    const s = SECCIONES[seccionActual];
    const boton = $('#editor-guardar');
    boton.disabled = true;
    try {
      if (editando) {
        await api(`${s.api}/${encodeURIComponent(editando)}`, { method: 'PUT', body: datosEditor() });
        toast('Cambios guardados');
      } else {
        await api(s.api, { method: 'POST', body: datosEditor() });
        toast(`${s.singular[0].toUpperCase()}${s.singular.slice(1)} añadido/a`);
      }
      editor.close();
      abrirSeccion(seccionActual);
    } catch (err) {
      aviso($('#editor-error'), err.message);
    } finally {
      boton.disabled = false;
    }
  });

  // Subir una foto desde el formulario y rellenar el campo con su ruta
  $('#editor-campos').addEventListener('change', async (e) => {
    const input = e.target.closest('[data-subir]');
    if (!input?.files?.length) return;
    const nombre = input.dataset.subir;
    const fd = new FormData();
    fd.append('files', input.files[0]);
    aviso($('#editor-error'), '');
    toast('Subiendo foto…');
    try {
      const [foto] = await api('/api/fotos', { method: 'POST', formData: fd });
      $(`#c-${nombre}`).value = foto.ruta;
      const vista = $(`#vista-${nombre}`);
      vista.src = foto.ruta;
      vista.hidden = false;
      toast('Foto subida');
    } catch (err) {
      aviso($('#editor-error'), `No se ha podido subir la foto: ${err.message}`);
    } finally {
      input.value = '';
    }
  });

  // Vista previa al escribir la ruta de la foto a mano
  $('#editor-campos').addEventListener('input', (e) => {
    if (e.target.type !== 'text' || !e.target.closest('.foto-campo')) return;
    const vista = e.target.closest('.foto-campo').querySelector('img');
    vista.hidden = !e.target.value;
    if (e.target.value) vista.src = e.target.value;
  });

  const cerrarEditor = () => editor.close();
  $('#editor-cerrar').addEventListener('click', cerrarEditor);
  $('#editor-cancelar').addEventListener('click', cerrarEditor);
  editor.addEventListener('close', () => {
    if (mapaEditor) { mapaEditor.remove(); mapaEditor = null; }
  });

  $('#boton-nuevo').addEventListener('click', () => abrirEditor());

  /* ---------- 7. Subida de fotos (pestaña Fotos) ---------- */
  $('#subida-archivos').addEventListener('change', (e) => {
    const n = e.target.files.length;
    $('#subida-nombres').textContent = n ? [...e.target.files].map((f) => f.name).join(', ') : 'Ningún archivo elegido';
  });

  $('#form-subida').addEventListener('submit', async (e) => {
    e.preventDefault();
    const archivos = $('#subida-archivos').files;
    if (!archivos.length) {
      aviso($('#seccion-error'), 'Elige al menos una imagen.');
      return;
    }
    const fd = new FormData();
    [...archivos].forEach((f) => fd.append('files', f));
    fd.append('descripcion', $('#subida-descripcion').value.trim());
    aviso($('#seccion-error'), '');
    toast('Subiendo…');
    try {
      const subidas = await api('/api/fotos', { method: 'POST', formData: fd });
      toast(`${subidas.length} foto(s) subida(s)`);
      e.target.reset();
      $('#subida-nombres').textContent = 'Ningún archivo elegido';
      abrirSeccion('fotos');
    } catch (err) {
      aviso($('#seccion-error'), `No se ha podido subir: ${err.message}`);
    }
  });

  /* ---------- 8. Arranque ---------- */
  if (clave) {
    // Ya se entró en esta pestaña: se comprueba que la contraseña siga valiendo
    api('/api/admin/comprobar')
      .then(() => { mostrarPanel(true); abrirSeccion(seccionActual); })
      .catch(() => {});
  } else {
    mostrarPanel(false);
    $('#login-clave').focus();
  }
})();
