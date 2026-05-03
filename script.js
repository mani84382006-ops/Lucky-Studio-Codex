/**
 * Lucky Camera Studio — script.js
 * Handles: nav scroll/active, mobile menu, reveal animations,
 *          stat counters, image compare, gallery filter, lightbox, form
 */

'use strict';

/* ══════════════════════════════════════════════════════════════
   UTILITIES
══════════════════════════════════════════════════════════════ */
const qs  = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Throttle a function to at most once per `limit` ms */
function throttle(fn, limit = 100) {
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last >= limit) { last = now; fn(...args); }
  };
}

/** Ease-out cubic for counter animation */
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

/* ══════════════════════════════════════════════════════════════
   1. STICKY HEADER — add `.is-scrolled` after 20 px
══════════════════════════════════════════════════════════════ */
function initStickyHeader() {
  const header = qs('#site-header');
  if (!header) return;

  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 20);
  window.addEventListener('scroll', throttle(update, 80), { passive: true });
  update(); // run once on load
}

/* ══════════════════════════════════════════════════════════════
   2. MOBILE MENU TOGGLE
══════════════════════════════════════════════════════════════ */
function initMobileMenu() {
  const toggle = qs('.nav-toggle');
  const menu   = qs('#primary-menu');
  if (!toggle || !menu) return;

  const open  = () => { menu.classList.add('is-open'); toggle.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; };
  const close = () => { menu.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; };
  const isOpen = () => menu.classList.contains('is-open');

  toggle.addEventListener('click', () => isOpen() ? close() : open());

  // Close on nav link click (SPA smooth scroll)
  qsa('.nav-link', menu).forEach(link => link.addEventListener('click', close));

  // Close on Escape
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) close(); });

  // Close on outside click
  document.addEventListener('click', e => {
    if (isOpen() && !menu.contains(e.target) && !toggle.contains(e.target)) close();
  });
}

/* ══════════════════════════════════════════════════════════════
   3. ACTIVE NAV LINK ON SCROLL
══════════════════════════════════════════════════════════════ */
function initActiveNav() {
  const sections = qsa('section[id]');
  const links    = qsa('.nav-link');
  if (!sections.length || !links.length) return;

  const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;

  const activate = throttle(() => {
    const scrollY = window.scrollY;
    let current = sections[0].id;

    sections.forEach(sec => {
      if (scrollY >= sec.offsetTop - navH - 60) current = sec.id;
    });

    links.forEach(link => {
      const href = link.getAttribute('href');
      link.classList.toggle('is-active', href === `#${current}`);
    });
  }, 100);

  window.addEventListener('scroll', activate, { passive: true });
  activate();
}

/* ══════════════════════════════════════════════════════════════
   4. REVEAL ON SCROLL (IntersectionObserver)
══════════════════════════════════════════════════════════════ */
function initReveal() {
  const elements = qsa('.reveal');
  if (!elements.length) return;

  const io = new IntersectionObserver(
    entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    }),
    { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
  );

  elements.forEach(el => io.observe(el));
}

/* ══════════════════════════════════════════════════════════════
   5. STAT COUNTER ANIMATION
══════════════════════════════════════════════════════════════ */
function initCounters() {
  const counters = qsa('.stat-number');
  if (!counters.length) return;

  const animate = el => {
    const target   = parseInt(el.dataset.count, 10);
    const duration = 1800;
    const start    = performance.now();

    const tick = now => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      el.textContent = Math.round(easeOutCubic(progress) * target).toLocaleString();
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver(
    entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        animate(entry.target);
        io.unobserve(entry.target);
      }
    }),
    { threshold: 0.5 }
  );

  counters.forEach(el => io.observe(el));
}

/* ══════════════════════════════════════════════════════════════
   6. BEFORE/AFTER IMAGE COMPARE SLIDER
══════════════════════════════════════════════════════════════ */
function initCompare() {
  qsa('[data-compare]').forEach(el => {
    const input  = qs('input[type="range"]', el);
    const after  = qs('.compare-after', el);
    const handle = qs('.compare-handle', el);
    if (!input || !after) return;

    const update = val => {
      const pct = `${val}%`;
      el.style.setProperty('--position', pct);
      after.style.clipPath  = `inset(0 0 0 ${pct})`;
      if (handle) handle.style.insetInlineStart = pct;
    };

    input.addEventListener('input', () => update(input.value));
    update(input.value); // init

    // Touch / drag support on the visual area
    let dragging = false;
    const getPercent = clientX => {
      const rect = el.getBoundingClientRect();
      return Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    };
    el.addEventListener('mousedown',  () => { dragging = true; });
    document.addEventListener('mouseup',   () => { dragging = false; });
    document.addEventListener('mousemove', e => {
      if (!dragging) return;
      const pct = getPercent(e.clientX);
      input.value = pct;
      update(pct);
    });
    el.addEventListener('touchmove', e => {
      const pct = getPercent(e.touches[0].clientX);
      input.value = pct;
      update(pct);
    }, { passive: true });
  });
}

/* ══════════════════════════════════════════════════════════════
   7. PORTFOLIO FILTER
══════════════════════════════════════════════════════════════ */
function initFilter() {
  const bar   = qs('.filter-bar');
  const grid  = qs('[data-filter-grid]');
  if (!bar || !grid) return;

  bar.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;

    // Update active button
    qsa('.filter-btn', bar).forEach(b => b.classList.remove('is-active'));
    btn.classList.add('is-active');

    const filter = btn.dataset.filter;

    qsa('.gallery-card', grid).forEach(card => {
      const matches = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('is-hidden', !matches);
    });
  });
}

/* ══════════════════════════════════════════════════════════════
   8. LIGHTBOX
══════════════════════════════════════════════════════════════ */
function initLightbox() {
  const modal   = qs('[data-lightbox-modal]');
  if (!modal) return;
  const img     = qs('img', modal);
  const caption = qs('p', modal);
  const closeBtn = qs('.lightbox-close', modal);

  const open = (src, alt, cap) => {
    img.src = src;
    img.alt = alt || '';
    if (caption) caption.textContent = cap || '';
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    closeBtn?.focus();
  };
  const close = () => {
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    img.src = '';
  };

  // Open on gallery card click
  document.addEventListener('click', e => {
    const card = e.target.closest('[data-lightbox]');
    if (!card) return;
    const cardImg = qs('img', card);
    open(card.dataset.lightbox, cardImg?.alt, card.dataset.caption);
  });

  closeBtn?.addEventListener('click', close);

  // Close on backdrop click
  modal.addEventListener('click', e => {
    if (e.target === modal) close();
  });

  // Close on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.getAttribute('aria-hidden') === 'false') close();
  });
}

/* ══════════════════════════════════════════════════════════════
   9. SMOOTH SCROLL FOR ANCHOR LINKS
══════════════════════════════════════════════════════════════ */
function initSmoothScroll() {
  document.addEventListener('click', e => {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (href === '#') return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;

    e.preventDefault();
    const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
    const top  = target.getBoundingClientRect().top + window.scrollY - navH;

    window.scrollTo({ top, behavior: 'smooth' });
  });
}

/* ══════════════════════════════════════════════════════════════
   10. ENQUIRY FORM
══════════════════════════════════════════════════════════════ */
function initForm() {
  const form   = qs('[data-enquiry-form]');
  if (!form) return;
  const status = qs('.form-status', form);

  form.addEventListener('submit', async e => {
    e.preventDefault();

    const btn = qs('button[type="submit"]', form);
    if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
    if (status) { status.textContent = ''; status.className = 'form-status'; }

    // Simulate send (replace with real endpoint / Netlify / Formspree etc.)
    await new Promise(r => setTimeout(r, 1200));

    if (status) {
      status.textContent = '✓ Thank you! We will be in touch within 24 hours.';
      status.classList.add('is-success');
    }
    if (btn) { btn.disabled = false; btn.textContent = 'Send Booking Enquiry'; }
    form.reset();
  });
}

/* ══════════════════════════════════════════════════════════════
   11. HERO VIDEO FALLBACK (swap poster when video fails)
══════════════════════════════════════════════════════════════ */
function initVideoFallback() {
  const video  = qs('.hero-video');
  const poster = qs('.hero-poster');
  if (!video || !poster) return;

  video.addEventListener('error', () => {
    video.style.display = 'none';
    poster.style.display = 'block';
  });
}

/* ══════════════════════════════════════════════════════════════
   INIT — run everything once DOM is ready
══════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initStickyHeader();
  initMobileMenu();
  initActiveNav();
  initReveal();
  initCounters();
  initCompare();
  initFilter();
  initLightbox();
  initSmoothScroll();
  initForm();
  initVideoFallback();
});
