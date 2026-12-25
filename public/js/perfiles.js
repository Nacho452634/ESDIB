/* =========================================================
   CAFÈ PENDENT · Perfiles
   1. Tarjetas: carrusel de la portada y guardados de "Mi perfil"
   2. Resumen de la inscripción en "Mi perfil"
   ========================================================= */
(() => {
  'use strict';

  const { $, $$, esc, ls, fondo, initCarousel, sincronizar, KEY_SAVED, KEY_REG } = window.CP;

  /* ---------- 1. Perfiles (desplegar / guardar) ---------- */
  let profilesData = window.CP_DATA.profiles;
  const starSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 16.7l-5.7 3.3 1.4-6.3L2.9 9.4l6.4-.7z"/></svg>';
  const plusSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

  const getSaved = () => new Set(ls.get(KEY_SAVED, []));
  const setSaved = (set) => ls.set(KEY_SAVED, Array.from(set));

  function profileCard(p, saved) {
    const bg = fondo(p.foto);
    const rows = [
      ['Edad', p.edad ? `${esc(p.edad)} años` : ''],
      ['Intereses', esc(p.intereses)],
      ['Actividad', [p.lugar, p.actividad].filter(Boolean).map(esc).join(' · ')],
      ['Disponibilidad', esc(p.disponibilidad)],
      ['Gmail', p.gmail ? `<a href="mailto:${esc(p.gmail)}">${esc(p.gmail)}</a>` : ''],
      ['Teléfono', p.telefono ? `<a href="tel:${esc(String(p.telefono).replace(/\s/g, ''))}">${esc(p.telefono)}</a>` : ''],
    ].filter((r) => r[1]).map((r) => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');

    return `<article class="profile carousel__item" data-id="${esc(p.id)}">
      <div class="profile__photo media"${bg}>
        <label class="profile__check">
          <input type="checkbox"${saved ? ' checked' : ''} aria-label="Guardar el perfil de ${esc(p.nombre)}">
          <span class="profile__box">${starSvg}</span>
        </label>
      </div>
      <div class="profile__body">
        <h3 class="profile__name">${esc(p.nombre)}</h3>
        <p class="profile__bio">${esc(p.bio)}</p>
        <div class="profile__more" id="more-${esc(p.id)}" inert><div><dl class="profile__data">${rows}</dl></div></div>
        <button class="profile__toggle" type="button" aria-expanded="false" aria-controls="more-${esc(p.id)}" aria-label="Ver más información de ${esc(p.nombre)}">${plusSvg}</button>
      </div>
    </article>`;
  }

  const track = $('#profiles-track');
  const savedGrid = $('#saved-grid');

  function renderProfilesTrack() {
    if (!track) return;
    const savedNow = getSaved();
    track.innerHTML = profilesData.map((p) => profileCard(p, savedNow.has(p.id))).join('');
  }

  function renderSaved() {
    if (!savedGrid) return;
    const saved = getSaved();
    const listItems = profilesData.filter((p) => saved.has(p.id));
    savedGrid.innerHTML = listItems.map((p) => profileCard(p, true)).join('');
    const empty = $('#saved-empty');
    if (empty) empty.hidden = listItems.length > 0;
    savedGrid.hidden = listItems.length === 0;
  }

  renderProfilesTrack();
  renderSaved();
  if (track) initCarousel(track);
  sincronizar('/api/profiles', profilesData, (remotos) => {
    profilesData = remotos;
    renderProfilesTrack();
    renderSaved();
  });

  // Desplegar / plegar la ficha
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.profile__toggle');
    if (!btn) return;
    const card = btn.closest('.profile');
    const open = !card.classList.contains('is-open');
    card.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    const name = $('.profile__name', card).textContent;
    btn.setAttribute('aria-label', `${open ? 'Ocultar' : 'Ver más'} información de ${name}`);
    const more = $('.profile__more', card);
    if (open) more.removeAttribute('inert');
    else more.setAttribute('inert', '');
  });

  // Marcar / desmarcar para guardar en el perfil
  document.addEventListener('change', (e) => {
    const input = e.target.closest('.profile__check input');
    if (!input) return;
    const card = input.closest('.profile');
    const id = card.dataset.id;
    const saved = getSaved();
    if (input.checked) saved.add(id);
    else saved.delete(id);
    setSaved(saved);
    $$(`.profile[data-id="${id}"] .profile__check input`).forEach((i) => { i.checked = input.checked; });

    if (savedGrid && savedGrid.contains(card) && !input.checked) {
      card.classList.add('is-removing');
      setTimeout(renderSaved, 350);
    }
  });

  /* ---------- 2. Perfil: inscripción ---------- */
  const regBox = $('#my-registration');
  if (regBox) {
    const reg = ls.get(KEY_REG, null);
    const none = $('#reg-empty');
    if (reg) {
      const rows = [
        ['Nombre', reg.nombre],
        ['Edad', reg.edad],
        ['Intereses', reg.intereses],
        ['Lugar', reg.lugar],
        ['Actividad', reg.actividad],
        ['Disponibilidad', reg.disponibilidad],
        ['Gmail', reg.gmail],
        ['Teléfono', reg.telefono],
      ].filter((r) => r[1]).map((r) => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('');
      regBox.innerHTML = `<div class="reg-card"><h3>Estás apuntado/a a una actividad</h3><dl>${rows}</dl></div>`;
      if (none) none.hidden = true;
    } else if (none) {
      none.hidden = false;
    }
  }
})();
