/* =========================================================
   CAFÈ PENDENT · JavaScript compartido por todas las páginas
   1. Utilidades               5. Carruseles
   2. Scroll suave             6. Perfiles (desplegar / guardar)
   3. Cabecera y navegación    7. Perfil: inscripción y guardados
   4. Aparición al hacer scroll
   ========================================================= */
(() => {
  'use strict';

  /* ---------- 1. Utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  root.classList.add('js');

  const KEY_SAVED = 'cafePendent_perfilesGuardados';
  const KEY_REG = 'cafePendent_inscripcion';
  const KEY_NAV = 'cafePendent_navPrev';

  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: la página sigue funcionando */ } }
  };
  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* idem */ } }
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  window.CP = { $, $$, esc, ls, KEY_SAVED, KEY_REG, reduce };

  /* ---------- 2. Scroll suave (estilo Nothing) ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  window.CP.lenis = lenis;

  const header = $('.site-header');
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id.length > 1 ? $(id) : null;
      if (!target) return;
      e.preventDefault();
      const offset = -(header ? header.offsetHeight : 0);
      if (lenis) lenis.scrollTo(target, { offset });
      else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------- 3. Cabecera y navegación ---------- */

/* ---------- 3. Cabecera y navegación ---------- */

let lastScrollY = window.scrollY;
let ticking = false;

function handleHeaderScroll() {
  const currentScrollY = window.scrollY;

  if (currentScrollY < 80) {
    header.classList.remove('is-hidden');
  } else if (currentScrollY > lastScrollY + 5) {
    // Bajando: ocultar barra
    header.classList.add('is-hidden');
  } else if (currentScrollY < lastScrollY - 5) {
    // Subiendo: mostrar barra
    header.classList.remove('is-hidden');
  }

  lastScrollY = currentScrollY;
  ticking = false;
}

window.addEventListener('scroll', () => {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(handleHeaderScroll);
  }
}, { passive: true });

window.addEventListener('pageshow', () => {
  header.classList.remove('is-hidden');
  lastScrollY = window.scrollY;
});


  // Mancha naranja que se desplaza entre opciones
  const list = $('.nav__list');
  if (list) {
    const links = $$('.nav__link', list);
    const current = links.find((a) => a.classList.contains('is-active')) || null;

    const place = (el, animate) => {
      list.classList.toggle('no-anim', !animate);
      if (el) {
        list.style.setProperty('--x', el.offsetLeft + 'px');
        list.style.setProperty('--w', el.offsetWidth + 'px');
        list.style.setProperty('--o', '1');
      } else {
        list.style.setProperty('--o', '0');
      }
    };
    const markActive = (el) => links.forEach((l) => {
      l.classList.toggle('is-active', l === el);
      if (l === el) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current');
    });

    const prevHref = ss.get(KEY_NAV);
    const prev = links.find((a) => a.getAttribute('href') === prevHref) || null;

    const init = () => {
      if (prev && prev !== current && !reduce) {
        // Venimos de otra opción: la mancha parte de allí y se desliza hasta la actual
        place(prev, false);
        void list.offsetWidth;                       // fuerza el reflow
        setTimeout(() => place(current, true), 80);
      } else {
        place(current, false);
      }
      ss.set(KEY_NAV, current ? current.getAttribute('href') : '');
    };
    init();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(current, false));
    window.addEventListener('resize', () => place(current, false));

    // Al pulsar otra opción, la mancha se mueve antes de cambiar de página
    links.forEach((a) => {
      a.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        if (a === current || reduce) return;
        e.preventDefault();
        place(a, true);
        markActive(a);
        ss.set(KEY_NAV, a.getAttribute('href'));
        setTimeout(() => { window.location.href = a.href; }, 400);
      });
    });
    // Si vuelves con el botón "atrás" desde la caché del navegador
    window.addEventListener('pageshow', (e) => { if (e.persisted) { markActive(current); place(current, false); } });
  }

  /* ---------- 4. Aparición al hacer scroll ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -4% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- 5. Carruseles ---------- */
  const gapOf = (track) => parseFloat(getComputedStyle(track).columnGap) || 0;

  function initCarousel(track) {
    const buttons = $$(`[data-carousel="${track.id}"]`);
    const auto = Number(track.dataset.autoplay) || 0;
    const loop = track.hasAttribute('data-loop');
    let items = $$('.carousel__item', track);
    if (!items.length) return;

    let clones = [];
    if (loop) {
      // Se duplican las tarjetas para que el carrusel nunca llegue a un final
      clones = items.map((n) => {
        const c = n.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.classList.add('is-clone');
        $$('a, button, input', c).forEach((x) => { x.tabIndex = -1; });
        track.appendChild(c);
        return c;
      });
    }
    const stepPx = () => items[0].getBoundingClientRect().width + gapOf(track);
    const loopWidth = () => clones[0].offsetLeft - items[0].offsetLeft;
    let busy = false;

    const instant = (fn) => { track.style.scrollBehavior = 'auto'; fn(); track.style.scrollBehavior = ''; };

    function go(dir) {
      if (busy) return;
      busy = true;
      if (loop) {
        if (dir < 0 && track.scrollLeft < 2) instant(() => { track.scrollLeft += loopWidth(); });
      } else {
        const max = track.scrollWidth - track.clientWidth;
        if (dir > 0 && track.scrollLeft >= max - 4) { track.scrollTo({ left: 0 }); setTimeout(() => { busy = false; }, 500); return; }
        if (dir < 0 && track.scrollLeft <= 4) { track.scrollTo({ left: max }); setTimeout(() => { busy = false; }, 500); return; }
      }
      track.scrollBy({ left: dir * stepPx() });
      setTimeout(() => {
        if (loop && track.scrollLeft >= loopWidth() - 1) instant(() => { track.scrollLeft -= loopWidth(); });
        busy = false;
      }, 650);
    }

    buttons.forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.dir) || 1)));

    // Si el usuario desliza con el dedo o el ratón, se mantiene el bucle
    if (loop) {
      let t = null;
      track.addEventListener('scroll', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          if (!busy && track.scrollLeft >= loopWidth()) instant(() => { track.scrollLeft -= loopWidth(); });
        }, 140);
      }, { passive: true });
    }

    // Avance automático de derecha a izquierda. Se detiene al poner el ratón encima
    if (auto && !reduce) {
      const zone = track.closest('section') || track;
      let paused = false;
      ['mouseenter', 'focusin', 'touchstart', 'pointerdown'].forEach((ev) => zone.addEventListener(ev, () => { paused = true; }, { passive: true }));
      ['mouseleave', 'focusout'].forEach((ev) => zone.addEventListener(ev, () => { paused = false; }));
      zone.addEventListener('touchend', () => { setTimeout(() => { paused = false; }, 4000); }, { passive: true });
      setInterval(() => { if (!paused && !document.hidden) go(1); }, auto);
    }
  }

  /* ---------- 6. Perfiles (desplegar / guardar) ---------- */
  const DATA = window.CP_DATA || { profiles: [] };
  const starSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 16.7l-5.7 3.3 1.4-6.3L2.9 9.4l6.4-.7z"/></svg>';
  const plusSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

  const getSaved = () => new Set(ls.get(KEY_SAVED, []));
  const setSaved = (set) => ls.set(KEY_SAVED, Array.from(set));

  function profileCard(p, saved) {
    const bg = p.foto ? ` style="background-image:url('${esc(p.foto)}')"` : '';
    const rows = [
      ['Edad', p.edad ? esc(p.edad) + ' años' : ''],
      ['Intereses', esc(p.intereses)],
      ['Actividad', [p.lugar, p.actividad].filter(Boolean).map(esc).join(' · ')],
      ['Disponibilidad', esc(p.disponibilidad)],
      ['Gmail', p.gmail ? `<a href="mailto:${esc(p.gmail)}">${esc(p.gmail)}</a>` : ''],
      ['Teléfono', p.telefono ? `<a href="tel:${esc(String(p.telefono).replace(/\s/g, ''))}">${esc(p.telefono)}</a>` : '']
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
  const savedNow = getSaved();

  if (track) track.innerHTML = DATA.profiles.map((p) => profileCard(p, savedNow.has(p.id))).join('');
  if (savedGrid) renderSaved();

  function renderSaved() {
    const saved = getSaved();
    const list = DATA.profiles.filter((p) => saved.has(p.id));
    savedGrid.innerHTML = list.map((p) => profileCard(p, true)).join('');
    const empty = $('#saved-empty');
    if (empty) empty.hidden = list.length > 0;
    savedGrid.hidden = list.length === 0;
  }

  // Desplegar / plegar la ficha
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.profile__toggle');
    if (!btn) return;
    const card = btn.closest('.profile');
    const open = !card.classList.contains('is-open');
    card.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    const name = $('.profile__name', card).textContent;
    btn.setAttribute('aria-label', (open ? 'Ocultar' : 'Ver más') + ' información de ' + name);
    const more = $('.profile__more', card);
    if (open) more.removeAttribute('inert'); else more.setAttribute('inert', '');
  });

  // Marcar / desmarcar para guardar en el perfil
  document.addEventListener('change', (e) => {
    const input = e.target.closest('.profile__check input');
    if (!input) return;
    const card = input.closest('.profile');
    const id = card.dataset.id;
    const saved = getSaved();
    if (input.checked) saved.add(id); else saved.delete(id);
    setSaved(saved);
    // mantiene sincronizadas las demás copias de la misma tarjeta
    $$(`.profile[data-id="${id}"] .profile__check input`).forEach((i) => { i.checked = input.checked; });

    if (savedGrid && savedGrid.contains(card) && !input.checked) {
      card.classList.add('is-removing');
      setTimeout(renderSaved, 350);
    }
  });

  /* ---------- 7. Perfil: inscripción ---------- */
  const regBox = $('#my-registration');
  if (regBox) {
    const reg = ls.get(KEY_REG, null);
    const none = $('#reg-empty');
    if (reg) {
      const rows = [
        ['Nombre', reg.nombre], ['Edad', reg.edad], ['Intereses', reg.intereses],
        ['Lugar', reg.lugar], ['Actividad', reg.actividad], ['Disponibilidad', reg.disponibilidad],
        ['Gmail', reg.gmail], ['Teléfono', reg.telefono]
      ].filter((r) => r[1]).map((r) => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('');
      regBox.innerHTML = `<div class="reg-card"><h3>Estás apuntado/a a una actividad</h3><dl>${rows}</dl></div>`;
      if (none) none.hidden = true;
    } else if (none) {
      none.hidden = false;
    }
  }

  // Inicia los carruseles cuando ya están todas las tarjetas en el DOM
  $$('.carousel[id]').forEach(initCarousel);

  window.addEventListener('load', requestSurface);
})();
