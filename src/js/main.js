(() => {
  'use strict';
  const cfg = JSON.parse(document.getElementById('cfg').textContent), U = cfg.ui;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('js');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- títulos: revelado palabra por palabra ---------- */
  if (!reduceMotion) {
    $$('.reveal h2:not(.sr-only)').forEach(el => {
      if (el.children.length) return;
      const words = (el.textContent || '').trim().split(/\s+/).filter(Boolean);
      if (!words.length) return;
      el.textContent = '';
      words.forEach((word, i) => {
        const outer = document.createElement('span');
        outer.className = 'w';
        outer.style.setProperty('--i', i);
        const inner = document.createElement('span');
        inner.className = 'w__in';
        inner.textContent = word;
        outer.append(inner);
        el.append(outer);
        if (i < words.length - 1) el.append(' ');
      });
      el.classList.add('split');
    });
  }

  /* ---------- cabecera sólida al hacer scroll + menú móvil ---------- */
  const hd = $('#site-header'), navToggle = $('.nav-toggle');
  const onScroll = () => { if (hd) hd.classList.toggle('is-solid', window.scrollY > 30); };
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  const closeMenu = () => { if (!hd || !navToggle) return; hd.classList.remove('is-open'); navToggle.setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-open'); };
  if (hd && navToggle) {
    navToggle.addEventListener('click', () => {
      const open = !hd.classList.contains('is-open');
      hd.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('menu-open', open);
      if (!open) onScroll();
    });
    hd.addEventListener('click', ev => { if (ev.target.closest('.nav a')) closeMenu(); });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape') closeMenu(); });
    window.addEventListener('resize', () => { if (window.innerWidth > 1024) closeMenu(); });
  }

  /* ---------- aparición de secciones ---------- */
  const reveals = $$('.reveal');
  if (reveals.length) {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -7% 0px', threshold: .06 });
      reveals.forEach(el => {
        if (el.getBoundingClientRect().top < window.innerHeight * .92) el.classList.add('is-in');
        else io.observe(el);
      });
    } else {
      reveals.forEach(el => el.classList.add('is-in'));
    }
  }

  /* ---------- progreso de lectura, parallax y línea del itinerario ---------- */
  const progressBar = $('.scroll-progress');
  const stepsEl = $('.steps');
  let scrollTick = false;
  const renderScroll = () => {
    const y = window.scrollY || window.pageYOffset || 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) progressBar.style.setProperty('--p', max > 0 ? Math.min(1, Math.max(0, y / max)).toFixed(4) : '0');
    if (heroImg && !reduceMotion) heroImg.style.setProperty('--sy', (Math.min(y, window.innerHeight * 1.2) * .07).toFixed(1) + 'px');
    if (stepsEl && !reduceMotion) {
      const r = stepsEl.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight * .58 - r.top) / Math.max(1, r.height)));
      stepsEl.style.setProperty('--progress', p.toFixed(3));
    }
    if (y < window.innerHeight * .45) $$('#site-nav a').forEach(a => a.classList.remove('is-active'));
    scrollTick = false;
  };
  const requestScroll = () => { if (!scrollTick) { scrollTick = true; requestAnimationFrame(renderScroll); } };
  const heroSection = $('.hero'), heroImg = heroSection && $('.hero__media img', heroSection);
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll);
  renderScroll();

  if (finePointer && !reduceMotion && heroImg) {
    window.addEventListener('pointermove', ev => {
      if ((window.scrollY || 0) > window.innerHeight * 1.2) return;
      const nx = (ev.clientX / window.innerWidth - .5) * 16;
      const ny = (ev.clientY / window.innerHeight - .5) * 10;
      heroImg.style.setProperty('--mx', nx.toFixed(1) + 'px');
      heroImg.style.setProperty('--my', ny.toFixed(1) + 'px');
    }, { passive: true });
  }

  /* ---------- enlace activo en la navegación ---------- */
  const navAnchors = $$('#site-nav a[href^="#"]');
  if (navAnchors.length && 'IntersectionObserver' in window) {
    const byId = new Map(navAnchors.map(a => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        navAnchors.forEach(a => a.classList.remove('is-active'));
        const a = byId.get(en.target.id);
        if (a) a.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    byId.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* ---------- cursor personalizado + botones magnéticos ---------- */
  const cursor = $('.cursor');
  if (cursor && finePointer && !reduceMotion) {
    const ring = $('.cursor__ring', cursor);
    let tx = window.innerWidth / 2, ty = window.innerHeight / 2, rx = tx, ry = ty, raf = 0, shown = false;
    const draw = () => {
      rx += (tx - rx) * .2; ry += (ty - ry) * .2;
      cursor.style.transform = `translate3d(${tx}px,${ty}px,0)`;
      ring.style.transform = `translate3d(${(rx - tx).toFixed(2)}px,${(ry - ty).toFixed(2)}px,0)`;
      raf = (Math.abs(tx - rx) > .1 || Math.abs(ty - ry) > .1) ? requestAnimationFrame(draw) : 0;
    };
    const move = ev => {
      if (document.documentElement.classList.contains('no-cursor')) return;
      tx = ev.clientX; ty = ev.clientY;
      if (!shown) {
        shown = true;
        document.documentElement.classList.add('has-cursor');
        cursor.classList.add('is-visible');
      }
      if (!raf) raf = requestAnimationFrame(draw);
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerover', ev => {
      cursor.classList.toggle('is-hover', !!ev.target.closest('a,button,summary,.g-item,input,select,textarea,label'));
    });
    window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
    window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
    document.documentElement.addEventListener('mouseleave', () => {
      shown = false;
      cursor.classList.remove('is-visible');
      document.documentElement.classList.remove('has-cursor');
    });
  }
  if (finePointer && !reduceMotion) {
    $$('.btn').forEach(btn => {
      btn.addEventListener('pointermove', ev => {
        const r = btn.getBoundingClientRect();
        const x = ((ev.clientX - r.left) / r.width - .5) * 10;
        const y = ((ev.clientY - r.top) / r.height - .5) * 6;
        btn.style.setProperty('--tx', x.toFixed(1) + 'px');
        btn.style.setProperty('--ty', y.toFixed(1) + 'px');
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.setProperty('--tx', '0px');
        btn.style.setProperty('--ty', '0px');
      });
    });
  }

  const KEY = 'waiky_consent'; let consent = null;
  try { consent = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}

  /* ---------- analítica con consentimiento ---------- */
  const fired = new Set(); let loaded = {};
  const load = src => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };
  function applyConsent() {
    if (consent && consent.analytics && !loaded.an) {
      loaded.an = 1; window.dataLayer = window.dataLayer || [];
      if (cfg.gtm) { dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' }); load('https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(cfg.gtm)); }
      else if (cfg.ga4) { window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', cfg.ga4, { anonymize_ip: true }); load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.ga4)); }
    }
    if (consent && consent.marketing && cfg.px && !loaded.mk) {
      loaded.mk = 1; (function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; n.queue = []; n.loaded = true; n.version = '2.0'; t = b.createElement(e); t.async = true; t.src = v; b.head.appendChild(t); })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js'); fbq('init', cfg.px);
    }
  }
  const device = () => (matchMedia('(max-width:759px)').matches ? 'mobile' : 'desktop');
  function track(name, p, once) {
    if (!(consent && consent.analytics)) return;
    if (once) { if (fired.has(name)) return; fired.add(name); }
    window.dataLayer = window.dataLayer || [];
    dataLayer.push({ event: name, language: cfg.l, device: device(), ...p }); // nunca datos personales ni texto libre
  }
  const ckb = $('#ckb');
  function saveConsent(a, m) { consent = { analytics: !!a, marketing: !!m, t: Date.now() }; try { localStorage.setItem(KEY, JSON.stringify(consent)); } catch (_) {} if (ckb) ckb.hidden = true; applyConsent(); checkView(); }
  if (ckb) {
    const an = $('#ck-an'), mk = $('#ck-mk');
    $('#ck-ok').onclick = () => saveConsent(true, true);
    $('#ck-no').onclick = () => saveConsent(false, false);
    $('#ck-cf').onclick = () => { $('#ck-cfg').hidden = false; $('#ck-sv').hidden = false; $('#ck-cf').hidden = true; an && an.focus(); };
    $('#ck-sv').onclick = () => saveConsent(an && an.checked, mk && mk.checked);
    $$('[data-cookies]').forEach(b => b.onclick = () => { ckb.hidden = false; $('#ck-ok').focus(); });
    if (!consent) ckb.hidden = false;
  }
  applyConsent();

  /* ---------- WhatsApp prellenado ---------- */
  const sel = { date: $('#q-date'), people: $('#q-people'), lang: $('#q-lang'), opt: $('#q-opt') };
  function vals() {
    const lang = sel.lang && sel.lang.selectedOptions[0] ? sel.lang.selectedOptions[0].textContent : '';
    return { experiencia: cfg.exp, fecha: sel.date ? sel.date.value : '', personas: sel.people ? sel.people.value : '', idioma: lang, opcion: sel.opt ? sel.opt.value : '' };
  }
  function waText(v) {
    return cfg.tpl.replace(/\[([^\]]*)\]/g, (_, s) => [...s.matchAll(/\{(\w+)\}/g)].every(m => v[m[1]]) ? s : '')
      .replace(/\{(\w+)\}/g, (_, k) => v[k] || '').replace(/\s+/g, ' ').trim();
  }
  function updateWa() { if (!cfg.wa) return; const h = 'https://wa.me/' + cfg.wa + '?text=' + encodeURIComponent(waText(vals())); $$('a[data-wa]').forEach(a => a.href = h); }
  Object.values(sel).forEach(el => el && el.addEventListener('change', () => {
    updateWa();
    if (el === sel.date && el.value) track('select_date', { price_option: sel.opt ? sel.opt.value : '' }, true);
    track('begin_checkout', { price_option: sel.opt ? sel.opt.value : '' }, true);
    const m = { date: '#f-date', people: '#f-people', lang: '#f-lang', opt: '#f-opt' };
    Object.entries(sel).forEach(([k, s]) => { const t = s && $(m[k]); if (t && !t.dataset.touched) t.value = s.value; });
  }));
  document.addEventListener('click', ev => {
    const a = ev.target.closest('a'); if (!a) return;
    if (a.dataset.wa) track('whatsapp_click', { cta_location: a.dataset.wa });
    if (a.hasAttribute('data-phone')) track('phone_click', {});
  });
  const rs = $('#reserva'); let viewed = false;
  function checkView() { if (viewed || !rs) return; const r = rs.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0 && consent && consent.analytics) { viewed = true; track('view_item', { price_option: '' }, true); } }
  if (rs && 'IntersectionObserver' in window) new IntersectionObserver(es => es.some(x => x.isIntersecting) && checkView(), { threshold: .2 }).observe(rs);

  /* ---------- mapa bajo interacción ---------- */
  $$('[data-map]').forEach(b => b.onclick = () => { const f = document.createElement('iframe'); f.src = b.dataset.map; f.loading = 'lazy'; f.title = b.textContent; b.after(f); b.remove(); const root = document.documentElement; if (root.classList.contains('has-cursor')) { root.classList.add('no-cursor'); root.classList.remove('has-cursor'); const c = $('.cursor'); if (c) c.classList.remove('is-visible'); } });

  /* ---------- lightbox (<dialog>: foco atrapado y Esc nativos) ---------- */
  const lb = $('#lb');
  if (lb) {
    const items = $$('[data-lb]'); let i = 0, opener = null;
    const show = n => { i = (n + items.length) % items.length; const b = items[i]; $('#lb-img', lb).src = b.dataset.full; $('#lb-img', lb).alt = b.getAttribute('aria-label'); $('#lb-cap', lb).textContent = b.dataset.cap; };
    items.forEach((b, n) => b.onclick = () => { opener = b; show(n); lb.showModal(); });
    $('[data-lbp]', lb).onclick = () => show(i - 1); $('[data-lbn]', lb).onclick = () => show(i + 1); $('[data-lbc]', lb).onclick = () => lb.close();
    lb.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft') show(i - 1); if (ev.key === 'ArrowRight') show(i + 1); });
    lb.addEventListener('close', () => opener && opener.focus());
  }

  /* ---------- formulario de consulta ---------- */
  const fm = $('#consulta');
  if (fm) {
    $$('input,select', fm).forEach(el => el.addEventListener('input', () => el.dataset.touched = '1'));
    fm.addEventListener('focusin', () => updateWa(), { once: true });
    fm.addEventListener('input', () => track('begin_checkout', {}, true), { once: true });
    const status = $('#f-status'), sum = $('#f-sum');
    const setErr = (id, msg, inp) => { const p = $('#' + id); p.textContent = msg; p.hidden = !msg; inp && (msg ? inp.setAttribute('aria-invalid', 'true') : inp.removeAttribute('aria-invalid')); };
    fm.addEventListener('submit', async ev => {
      ev.preventDefault();
      const d = new FormData(fm), errs = [];
      const name = $('#f-name'), em = $('#f-email'), ph = $('#f-phone'), pv = $('#f-priv');
      const bad = [[!name.value.trim(), 'e-name', U.eName, name], [!em.value.trim() && !ph.value.trim(), 'e-email', U.eContact, em], [em.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value), 'e-email', U.eEmail, em], [!pv.checked, 'e-priv', U.ePriv, pv]];
      ['e-name', 'e-email', 'e-priv'].forEach(id => setErr(id, '', null)); [name, em, pv].forEach(x => x.removeAttribute('aria-invalid'));
      bad.forEach(([c, id, m, inp]) => { if (c) { setErr(id, m, inp); errs.push([m, inp]); } });
      if (errs.length) { sum.hidden = false; sum.innerHTML = ''; const t = document.createElement('p'); t.textContent = U.errTitle; sum.append(t); const ul = document.createElement('ul'); errs.forEach(([m, inp]) => { const li = document.createElement('li'), a = document.createElement('a'); a.href = '#' + inp.id; a.textContent = m; a.onclick = e => { e.preventDefault(); inp.focus(); }; li.append(a); ul.append(li); }); sum.append(ul); sum.focus(); errs[0][1].focus(); return; }
      sum.hidden = true; if (d.get('website')) return; // honeypot
      const btn = $('button[type=submit]', fm); btn.disabled = true; status.textContent = U.sending;
      const payload = Object.fromEntries([...d].filter(([k]) => k !== 'website')); payload.lang_page = cfg.l; payload.privacy = true; payload.marketing = d.get('marketing') === 'on';
      try {
        const r = await fetch(cfg.ep, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
        if (!r.ok) throw new Error(r.status);
        track('form_submit', { price_option: payload.option || '' });
        const box = document.createElement('div'); box.className = 'box'; const h = document.createElement('h3'); h.textContent = U.ok; box.append(h);
        const ul = document.createElement('ul'); ul.className = 'lst';
        [[U.optLabel, payload.option], [U.dateL, payload.date], [U.pplL, payload.people], [U.langL, $('#f-lang').selectedOptions[0].textContent]].filter(x => x[1]).forEach(([k, v]) => { const li = document.createElement('li'); li.textContent = k + ': ' + v; ul.append(li); });
        const p = document.createElement('p'); p.textContent = U.next; box.append(ul, p); fm.replaceWith(box); box.setAttribute('tabindex', '-1'); box.focus();
      } catch (_) { btn.disabled = false; btn.textContent = U.retry; status.textContent = U.err; }
    });
  }
  updateWa();
})();
