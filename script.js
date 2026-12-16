/* TantraYantra — site interactions. No dependencies. */
(() => {
  'use strict';

  const doc = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const CONTACT_EMAIL = 'tantrayantra.official@gmail.com';

  /* ---------- year ---------- */
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- header state ---------- */
  const header = $('#siteHeader');
  const onScrollHeader = () => header && header.classList.toggle('is-scrolled', window.scrollY > 12);

  /* ---------- mobile navigation ---------- */
  const nav = $('#siteNav');
  const toggle = $('#menuToggle');
  const toggleLabel = toggle ? $('.sr-only', toggle) : null;
  const mobileQuery = window.matchMedia('(max-width: 960px)');
  let lastFocus = null;

  const focusables = () => [header && $('.brand', header), toggle, ...$$('a, button', nav)].filter(Boolean);

  function setMenu(open) {
    if (!nav || !toggle) return;
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (toggleLabel) toggleLabel.textContent = open ? 'Close menu' : 'Open menu';
    doc.style.overflow = open ? 'hidden' : '';
    $('#main')?.toggleAttribute('inert', open);
    $('.site-footer')?.toggleAttribute('inert', open);
    if (open) {
      lastFocus = document.activeElement;
      requestAnimationFrame(() => $('.nav-link', nav)?.focus());
    } else if (lastFocus && document.contains(lastFocus)) {
      lastFocus.focus();
    }
  }

  if (toggle && nav) {
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => {
      if (e.target.closest('a') && mobileQuery.matches) { lastFocus = null; setMenu(false); }
    });
    document.addEventListener('keydown', (e) => {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      if (e.key === 'Escape') { setMenu(false); return; }
      if (e.key === 'Tab') {
        const items = focusables();
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    mobileQuery.addEventListener('change', (e) => { if (!e.matches) setMenu(false); });
  }

  /* ---------- scrollspy ---------- */
  const spyMap = { top: 'top', about: 'about', services: 'services', ai: 'services', work: 'work', technology: 'work', faq: null, contact: 'contact' };
  const spySections = Object.keys(spyMap).map((id) => document.getElementById(id)).filter(Boolean);
  const navLinks = $$('.nav-link[data-spy]');
  let activeSpy;

  function updateSpy() {
    const line = window.innerHeight * 0.38;
    let current = 'top';
    for (const sec of spySections) {
      if (sec.getBoundingClientRect().top <= line) current = sec.id;
    }
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = 'contact';
    const key = spyMap[current];
    if (key === activeSpy) return;
    activeSpy = key;
    navLinks.forEach((a) => {
      if (a.dataset.spy === key) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  /* ---------- reveal on scroll ---------- */
  const reveals = $$('.reveal');
  reveals.forEach((el) => {
    const sibs = Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal'));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--delay', `${Math.min(i, 6) * 70}ms`);
  });
  const showAll = () => reveals.forEach((el) => el.classList.add('is-in'));
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    // Read all positions first, then write: avoids forced layout inside the loop.
    const vh = window.innerHeight;
    const inView = reveals.map((el) => { const r = el.getBoundingClientRect(); return r.top < vh && r.bottom > 0; });
    reveals.forEach((el, i) => {
      // Anything already on screen shows immediately; the rest waits for the observer.
      if (inView[i]) el.classList.add('is-in');
      else io.observe(el);
    });
    // Safety net: never leave content hidden if the observer never reports.
    setTimeout(() => reveals.forEach((el) => { if (!el.classList.contains('is-in')) { const r = el.getBoundingClientRect(); if (r.top < window.innerHeight) el.classList.add('is-in'); } }), 1500);
    window.addEventListener('scroll', () => {
      if (!reveals.some((el) => !el.classList.contains('is-in'))) return;
      reveals.forEach((el) => { if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < window.innerHeight * 0.92) el.classList.add('is-in'); });
    }, { passive: true });
  } else {
    showAll();
  }

  /* ---------- vision: words light up as you read ---------- */
  const quote = $('#visionQuote p');
  let words = [];
  if (quote) {
    const text = quote.textContent.trim();
    // Word spans stay readable to assistive tech; only their colour changes on scroll.
    quote.innerHTML = text.split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');
    words = $$('.w', quote);
  }
  function updateQuote() {
    if (!words.length) return;
    if (reduceMotion.matches) { words.forEach((w) => w.classList.add('on')); return; }
    const r = quote.getBoundingClientRect();
    const vh = window.innerHeight;
    const progress = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.85 - vh * 0.3)));
    const lit = Math.round(progress * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < lit));
  }

  /* ---------- hero yantra: pointer + scroll parallax ---------- */
  const yantra = $('#yantra');
  const hero = $('.hero');
  if (yantra && hero) {
    hero.addEventListener('pointermove', (e) => {
      if (reduceMotion.matches || !finePointer.matches) return;
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      yantra.style.setProperty('--px', (x * 60).toFixed(2));
      yantra.style.setProperty('--py', (y * 60).toFixed(2));
    });
    hero.addEventListener('pointerleave', () => {
      yantra.style.setProperty('--px', '0');
      yantra.style.setProperty('--py', '0');
    });
  }
  function updateParallax() {
    if (!yantra || reduceMotion.matches) return;
    const y = window.scrollY;
    if (y < window.innerHeight * 1.2) yantra.style.setProperty('--sy', `${(y * 0.12).toFixed(1)}px`);
  }

  /* ---------- service cards: cursor spotlight ---------- */
  $$('.svc').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (!finePointer.matches) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- scroll loop (rAF-throttled) ---------- */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      onScrollHeader(); updateSpy(); updateQuote(); updateParallax();
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------- clipboard ---------- */
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
      return ok;
    }
  }
  function flash(btn, labelEl, okText, failText = 'Copy failed') {
    return (ok) => {
      const original = labelEl.textContent;
      labelEl.textContent = ok ? okText : failText;
      btn.classList.toggle('is-done', ok);
      setTimeout(() => { labelEl.textContent = original; btn.classList.remove('is-done'); }, 2000);
    };
  }
  $$('[data-copy]').forEach((btn) => {
    const label = $('.copy-label', btn) || btn;
    btn.addEventListener('click', () => copyText(btn.dataset.copy).then(flash(btn, label, 'Copied')));
  });

  /* ---------- enquiry form → mailto ---------- */
  const form = $('#enquiryForm');
  if (form) {
    const status = $('#formStatus');
    const copyMsgBtn = $('#copyMessage');
    let lastMessage = '';
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const fields = {
      name: { el: $('#f-name'), err: $('#f-name-err'), ok: (v) => v.length > 0 },
      email: { el: $('#f-email'), err: $('#f-email-err'), ok: (v) => emailRe.test(v) },
      message: { el: $('#f-msg'), err: $('#f-msg-err'), ok: (v) => v.length >= 10 },
    };

    function check(key) {
      const f = fields[key];
      const valid = f.ok(f.el.value.trim());
      f.el.setAttribute('aria-invalid', String(!valid));
      f.err.hidden = valid;
      if (!valid) f.el.setAttribute('aria-describedby', f.err.id);
      else f.el.removeAttribute('aria-describedby');
      return valid;
    }
    Object.keys(fields).forEach((k) => {
      fields[k].el.addEventListener('blur', () => { if (fields[k].el.value) check(k); });
      fields[k].el.addEventListener('input', () => { if (fields[k].el.getAttribute('aria-invalid') === 'true') check(k); });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const results = Object.keys(fields).map(check);
      if (results.includes(false)) {
        const firstBad = Object.keys(fields).find((k) => fields[k].el.getAttribute('aria-invalid') === 'true');
        fields[firstBad].el.focus();
        return;
      }
      const data = new FormData(form);
      const name = String(data.get('name')).trim();
      const type = String(data.get('type'));
      const timeline = String(data.get('timeline') || 'No fixed timeline');
      const body = [
        `Name: ${name}`,
        `Email: ${String(data.get('email')).trim()}`,
        `Project type: ${type}`,
        `Timeline: ${timeline}`,
        '',
        String(data.get('message')).trim(),
      ].join('\n');
      const subject = `Project enquiry: ${type} — ${name}`;
      lastMessage = `To: ${CONTACT_EMAIL}\nSubject: ${subject}\n\n${body}`;
      const url = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      // Many mail clients truncate very long mailto: links. Past this size, don't open
      // the mail app; the visitor copies the message instead of sending a cut-off email.
      const MAX_MAILTO = 1900;
      status.hidden = false;
      const intro = status.querySelector('p');
      if (url.length <= MAX_MAILTO) {
        window.location.href = url;
        intro.innerHTML = 'Your email app should now be open with the message ready. If nothing opened, copy the message and send it to <b>tantrayantra.official@gmail.com</b>.';
      } else {
        intro.innerHTML = 'Your message is too long to open in an email app reliably. Copy it below and send it to <b>tantrayantra.official@gmail.com</b>.';
      }
    });

    copyMsgBtn?.addEventListener('click', () => copyText(lastMessage).then(flash(copyMsgBtn, copyMsgBtn, 'Copied to clipboard')));
  }
})();
