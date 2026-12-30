/* =========================================================
   CAFÈ PENDENT · Código común a todas las páginas
   1. Utilidades               4. Aparición al hacer scroll
   2. Scroll suave             5. Carruseles
   3. Cabecera y navegación    6. Arranque
   Lo que usan los demás archivos se comparte en window.CP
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
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v === null ? d : JSON.parse(v);
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {
        /* sin almacenamiento: la página sigue funcionando */
      }
    },
  };
  const ss = {
    get(k) {
      try { return sessionStorage.getItem(k); } catch (e) { return null; }
    },
    set(k, v) {
      try { sessionStorage.setItem(k, v); } catch (e) { /* idem */ }
    },
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

  async function fetchApiJson(url) {
    if (window.location.protocol === 'file:') return null;
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) return null;
      const data = await res.json();
      return Array.isArray(data) && data.length ? data : null;
    } catch (e) {
      return null;
    }
  }

  // Pide los datos a la API y repinta solo si traen algo distinto a lo ya mostrado
  async function sincronizar(url, locales, pintar) {
    const remotos = await fetchApiJson(url);
    if (!remotos) return;
    // Se compara el contenido (no solo los id): así se ve lo editado desde el panel.
    // Los campos internos de MongoDB no cuentan.
    const limpio = ({ _id, order, creadoEn, editadoEn, ...resto }) => JSON.stringify(resto);
    const iguales = remotos.length === locales.length && remotos.every((r, i) => limpio(r) === limpio(locales[i]));
    if (!iguales) pintar(remotos);
  }

  // Fondo de una tarjeta con foto
  const fondo = (foto) => (foto ? ` style="background-image:url('${esc(foto)}')"` : '');

  /* ---------- 2. Scroll suave ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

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
  if (header) {
    let lastScrollY = window.scrollY;
    let ticking = false;

    const handleHeaderScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY < 80) {
        header.classList.remove('is-hidden');
      } else if (currentScrollY > lastScrollY + 5) {
        header.classList.add('is-hidden');
      } else if (currentScrollY < lastScrollY - 5) {
        header.classList.remove('is-hidden');
      }
      lastScrollY = currentScrollY;
      ticking = false;
    };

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
  }

  // Mancha coral que se desplaza entre opciones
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
      if (l === el) l.setAttribute('aria-current', 'page');
      else l.removeAttribute('aria-current');
    });

    const prevHref = ss.get(KEY_NAV);
    const prev = links.find((a) => a.getAttribute('href') === prevHref) || null;

    const init = () => {
      if (prev && prev !== current && !reduce) {
        place(prev, false);
        void list.offsetWidth;
        setTimeout(() => place(current, true), 80);
      } else {
        place(current, false);
      }
      ss.set(KEY_NAV, current ? current.getAttribute('href') : '');
    };
    init();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(current, false));
    window.addEventListener('resize', () => place(current, false));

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

    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        markActive(current);
        place(current, false);
      }
    });
  }

  /* ---------- 4. Aparición al hacer scroll ---------- */
  const observador = 'IntersectionObserver' in window && !reduce
    ? new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        observador.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -4% 0px' })
    : null;

  function revelar(zona = document) {
    $$('.reveal:not(.is-in)', zona).forEach((el) => {
      if (observador) observador.observe(el);
      else el.classList.add('is-in');
    });
  }

  /* ---------- 5. Carruseles ---------- */
  const gapOf = (track) => parseFloat(getComputedStyle(track).columnGap) || 0;

  function initCarousel(track) {
    const buttons = $$(`[data-carousel="${track.id}"]`);
    const auto = Number(track.dataset.autoplay) || 0;
    const loop = track.hasAttribute('data-loop');
    const items = $$('.carousel__item', track);
    if (!items.length) return;

    let clones = [];
    if (loop) {
      clones = items.map((n) => {
        const c = n.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.classList.add('is-clone');
        $$('a, button, input', c).forEach((x) => { x.tabIndex = -1; });
        track.appendChild(c);
        return c;
      });
    }
    // Se busca la tarjeta en cada paso porque el contenido puede haberse repintado
    const stepPx = () => $('.carousel__item', track).getBoundingClientRect().width + gapOf(track);
    const loopWidth = () => clones[0].offsetLeft - items[0].offsetLeft;
    let busy = false;

    const instant = (fn) => {
      track.style.scrollBehavior = 'auto';
      fn();
      track.style.scrollBehavior = '';
    };

    function go(dir) {
      if (busy) return;
      busy = true;
      if (loop) {
        if (dir < 0 && track.scrollLeft < 2) instant(() => { track.scrollLeft += loopWidth(); });
      } else {
        const max = track.scrollWidth - track.clientWidth;
        if (dir > 0 && track.scrollLeft >= max - 4) {
          track.scrollTo({ left: 0 });
          setTimeout(() => { busy = false; }, 500);
          return;
        }
        if (dir < 0 && track.scrollLeft <= 4) {
          track.scrollTo({ left: max });
          setTimeout(() => { busy = false; }, 500);
          return;
        }
      }
      track.scrollBy({ left: dir * stepPx() });
      setTimeout(() => {
        if (loop && track.scrollLeft >= loopWidth() - 1) instant(() => { track.scrollLeft -= loopWidth(); });
        busy = false;
      }, 650);
    }

    buttons.forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.dir) || 1)));

    if (loop) {
      let t = null;
      track.addEventListener('scroll', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          if (!busy && track.scrollLeft >= loopWidth()) instant(() => { track.scrollLeft -= loopWidth(); });
        }, 140);
      }, { passive: true });
    }

    if (auto && !reduce) {
      const zone = track.closest('section') || track;
      let paused = false;
      ['mouseenter', 'focusin', 'touchstart', 'pointerdown'].forEach((ev) => {
        zone.addEventListener(ev, () => { paused = true; }, { passive: true });
      });
      ['mouseleave', 'focusout'].forEach((ev) => {
        zone.addEventListener(ev, () => { paused = false; });
      });
      zone.addEventListener('touchend', () => {
        setTimeout(() => { paused = false; }, 4000);
      }, { passive: true });
      setInterval(() => {
        if (!paused && !document.hidden) go(1);
      }, auto);
    }
  }

  /* ---------- 6. Arranque ---------- */
  window.CP = { $, $$, esc, ls, fondo, sincronizar, revelar, initCarousel, reduce, KEY_SAVED, KEY_REG };
  revelar();
  $$('.carousel[id]').forEach(initCarousel);
})();
