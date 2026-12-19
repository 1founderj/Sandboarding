// Build estático: content/ + src/ -> dist/. Uso: node build/build.js [--blank]
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), DIST = path.join(ROOT, 'dist');
const BLANK = process.argv.includes('--blank');
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const blank = o => Array.isArray(o) ? [] : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, blank(v)])) : typeof o === 'string' ? '' : o;
const has = v => Array.isArray(v) ? v.some(has) : v && typeof v === 'object' ? Object.values(v).some(has) : typeof v === 'string' ? v.trim() !== '' : false;
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const J = o => JSON.stringify(o).replace(/</g, '\\u003c');
const site = rd('content/site.json'), media = rd('content/media.json');
const mById = Object.fromEntries(media.items.map(m => [m.id, m]));
const PATHS = { es: '/es/experiencias/sandboarding-arequipa/', en: '/en/experiences/sandboarding-arequipa/' };
const LEG = (l, k, ui) => `/${l}/legal/${ui.legalSlugs[k]}/`;

// ---------- iconos ----------
const svg = body => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
const ICONS = {
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  dune: svg('<path d="M2 20c3-6 6-6 9-2s6 3 9-3"/><circle cx="17" cy="6" r="2.2"/>'),
  pin: svg('<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>'),
  arrow: svg('<path d="M4 12h16M13 5l7 7-7 7"/>'),
  arrowLeft: svg('<path d="M20 12H4M11 5l-7 7 7 7"/>'),
  check: svg('<path d="M4 12.5l5 5L20 6.5"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  map: svg('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>'),
  instagram: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".9" fill="currentColor" stroke="none"/>'),
  phone: svg('<path d="M5 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L15 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/>'),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
  whatsapp: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 4.54 0 8.24 3.7 8.24 8.24s-3.7 8.24-8.23 8.24Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.8-.23-.08-.4-.12-.57.12-.17.25-.66.8-.8.96-.15.17-.3.19-.55.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.11-.5.11-.11.25-.3.37-.44.12-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.12-.57-1.36-.78-1.86-.2-.49-.41-.42-.57-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.6.12.17 1.77 2.7 4.28 3.79.6.26 1.07.41 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.29Z"/></svg>'
};
const icon = (name, cls = '') => ICONS[name] ? ICONS[name].replace('class="ic"', cls ? `class="ic ${e(cls)}"` : 'class="ic"') : '';
const splitWords = s => String(s || '').trim().split(/\s+/).filter(Boolean).map((w, i) => `<span class="w" style="--i:${i}"><span class="w__in">${e(w)}</span></span>`).join(' ');

// ---------- validación ----------
const errors = [];
const isUrl = v => { try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; } };
const chk = (cond, msg) => { if (!cond) errors.push(msg); };
const urlOk = (v, name) => v && chk(isUrl(v), `URL inválida en ${name}: "${v}"`);
function validate(l, x) {
  const c = site.contact;
  c.whatsappNumber && chk(/^\d{8,15}$/.test(c.whatsappNumber), 'contact.whatsappNumber debe ser solo dígitos con prefijo de país');
  c.email && chk(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email), 'contact.email inválido');
  urlOk(c.mapsUrl, 'contact.mapsUrl'); Object.entries(c.social).forEach(([k, v]) => urlOk(v, 'social.' + k));
  (c.phones || []).forEach((p, i) => chk(typeof p === 'string' && p.trim(), `contact.phones[${i}] inválido`));
  Object.entries(site.legalLinks).forEach(([k, v]) => urlOk(v, 'legalLinks.' + k));
  urlOk(site.domain, 'domain'); urlOk(site.form.endpoint, 'form.endpoint');
  (x.timeline || []).forEach((t, i) => t.type && chk(['transfer', 'briefing', 'practice', 'break', 'return'].includes(t.type), `${l} timeline[${i}].type inválido: ${t.type}`));
  (x.reviews || []).forEach((r, i) => urlOk(r.sourceUrl, `${l} reviews[${i}].sourceUrl`));
  x.location && x.location.mapEmbedOrLink && urlOk(x.location.mapEmbedOrLink, l + ' location.mapEmbedOrLink');
  x.location && x.location.mapLink && urlOk(x.location.mapLink, l + ' location.mapLink');
  const ids = [x.hero.media, x.intro && x.intro.imageMain, x.intro && x.intro.imageSecondary, x.finalCta && x.finalCta.media, x.pricing && x.pricing.media, ...(x.gallery || []).map(g => g.mediaId)].filter(Boolean);
  ids.forEach(id => {
    const m = mById[id]; chk(m, `${l}: mediaId "${id}" no existe en media.json`);
    m && m.type === 'image' && chk(m.alt && m.alt[l], `${l}: la imagen "${id}" no tiene alt`);
    m && chk(m.width > 0 && m.height > 0, `media "${id}" sin width/height`);
    m && m.type === 'image' && chk(m.srcset && m.srcset.length, `media "${id}" sin srcset`);
  });
}

// ---------- WhatsApp ----------
function waText(tpl, v) {
  return tpl.replace(/\[([^\]]*)\]/g, (_, seg) => { const ks = [...seg.matchAll(/\{(\w+)\}/g)].map(m => m[1]); return ks.every(k => v[k]) ? seg : ''; })
    .replace(/\{(\w+)\}/g, (_, k) => v[k] || '').replace(/\s+/g, ' ').trim();
}
const waUrl = (n, t) => `https://wa.me/${n}?text=${encodeURIComponent(t)}`;
const isEmbed = u => /^https:\/\/www\.google\.com\/maps\/embed/.test(u) || /^https:\/\/www\.google\.com\/maps\?.*output=embed/.test(u);

// ---------- render ----------
function render(l, x, ui, legal) {
  const other = l === 'es' ? 'en' : 'es', base = site.domain.replace(/\/$/, '');
  const wa = site.contact.whatsappNumber, tpl = x.whatsappTemplate || '';
  const waHref = wa ? waUrl(wa, waText(tpl, { experiencia: x.hero.h1 })) : '';
  const waBtn = (loc, cls = '', label = ui.whatsapp) => wa ? `<a class="${cls || 'btn'}" href="${e(waHref)}" data-wa="${e(loc)}" rel="noopener" target="_blank">${icon('whatsapp')}<span>${e(label)}</span></a>` : '';
  const S = {};
  const ok = k => !!S[k];
  const img = (m, sizes = '100vw', opts = {}) => m ? `<img${opts.cls ? ` class="${e(opts.cls)}"` : ''} src="${e(m.src)}"${m.srcset && m.srcset.length ? ` srcset="${m.srcset.map(s => `${e(s.src)} ${s.width}w`).join(', ')}" sizes="${e(sizes)}"` : ''} alt="${e(opts.alt !== undefined ? opts.alt : (m.alt && m.alt[l]) || '')}" width="${m.width}" height="${m.height}"${opts.eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">` : '';
  const legalHref = k => { const u = site.legalLinks[k + 'Url'] || (legal[k] && legal[k].url) || ''; return u || (has(legal[k] && legal[k].body) ? LEG(l, k, ui) : ''); };
  const priv = legalHref('privacy'), terms = legalHref('terms');

  // hero (se compone al final, necesita saber qué secciones existen)
  let hero = '';

  // summary / facts
  const sItems = ((x.summary && x.summary.items) || []).filter(i => has(i.value));
  S.summary = sItems.length ? `<section class="facts" id="experiencia" aria-labelledby="facts-title"><div class="wrap"><div class="facts__card">
<h2 class="sr-only" id="facts-title">${e(ui.titles.summary)}</h2>
<ul class="facts__list">${sItems.map(i => `<li class="fact"><span class="fact__icon" aria-hidden="true">${ICONS[i.icon] ? icon(i.icon) : e(i.icon || '')}</span><span class="fact__text">${i.label ? `<span class="fact__label">${e(i.label)}</span>` : ''}<span class="fact__value">${e(i.value)}</span></span></li>`).join('')}</ul>
</div></div></section>` : '';

  // intro editorial
  const IN = x.intro || {}, inMain = IN.imageMain && mById[IN.imageMain], inSec = IN.imageSecondary && mById[IN.imageSecondary];
  if (has(IN)) S.intro = `<section class="intro" id="historia" aria-labelledby="intro-title"><div class="wrap intro__grid">
<div class="intro__text reveal">
${IN.eyebrow ? `<p class="eyebrow">${e(IN.eyebrow)}</p>` : ''}
${IN.title ? `<h2 id="intro-title">${e(IN.title)}</h2>` : ''}
${IN.text ? `<p class="lead">${e(IN.text)}</p>` : ''}
${IN.text2 ? `<p>${e(IN.text2)}</p>` : ''}
${IN.cta ? `<a class="link-arrow" href="#dia">${e(IN.cta)} ${icon('arrow')}</a>` : ''}
</div>
<div class="intro__visual reveal">
${inMain ? `<figure class="intro__figure intro__figure--main">${img(inMain, '(min-width: 900px) 32vw, 86vw')}</figure>` : ''}
${inSec ? `<figure class="intro__figure intro__figure--secondary">${img(inSec, '(min-width: 900px) 25vw, 58vw')}</figure>` : ''}
</div>
</div></section>`;

  // banda en movimiento
  const tickerText = ui.marquee || '';
  const tickerGroup = tickerText ? Array(3).fill(e(tickerText)).join(' ') : '';
  S.ticker = tickerText ? `<div class="ticker" aria-hidden="true"><div class="ticker__track"><span>${tickerGroup}</span><span>${tickerGroup}</span></div></div>` : '';

  // timeline
  const tl = (x.timeline || []).filter(t => has(t.title) || has(t.description));
  S.timeline = tl.length ? `<section class="itinerary" id="dia" aria-labelledby="day-title"><div class="wrap itinerary__grid">
<div class="itinerary__head reveal">
<p class="eyebrow">${e(ui.eyebrows.timeline)}</p>
<h2 id="day-title">${e(ui.titles.timeline)}</h2>
</div>
<ol class="steps">${tl.map(t => `<li class="step step--${e(t.type || 'transfer')} reveal">
${t.time ? `<time class="step__time">${e(t.time)}</time>` : '<span class="step__time"></span>'}
<div class="step__body">${t.type ? `<span class="step__tag">${e(ui.types[t.type] || '')}</span>` : ''}${t.title ? `<h3>${e(t.title)}</h3>` : ''}${t.description ? `<p>${e(t.description)}</p>` : ''}</div>
</li>`).join('')}</ol>
</div></section>` : '';

  // gallery
  const gl = (x.gallery || []).filter(g => g.mediaId && mById[g.mediaId]);
  const layout = ['wide', 'tall', 'tall', 'normal', 'normal', 'wide', 'normal', 'normal'];
  S.gallery = gl.length ? `<section class="gallery" id="galeria" aria-labelledby="gallery-title"><div class="wrap">
<div class="section-head section-head--light reveal"><div><p class="eyebrow eyebrow--light">${e(ui.eyebrows.gallery)}</p><h2 id="gallery-title">${e(ui.titles.gallery)}</h2></div>${ui.galleryHint ? `<p class="section-note">${e(ui.galleryHint)}</p>` : ''}</div>
<div class="gallery__grid">${gl.map((g, i) => {
    const m = mById[g.mediaId];
    const cap = g.caption ? `<span class="g-item__cap">${e(g.caption)}</span>` : '';
    return m.type === 'image'
      ? `<button class="g-item g-item--${layout[i % layout.length]} reveal" type="button" data-lb="${i}" data-full="${e(m.src)}" data-cap="${e(g.caption || '')}" aria-label="${e(m.alt[l])}">${img(m, '(min-width: 1000px) 30vw, 50vw')}${cap}</button>`
      : `<div class="g-item g-item--${layout[i % layout.length]} reveal"><video controls preload="none" poster="${e(m.poster || '')}" width="${m.width}" height="${m.height}"><source src="${e(m.src)}"></video>${cap}</div>`;
  }).join('')}</div>
</div>
<dialog id="lb" class="lightbox" aria-label="${e(ui.titles.gallery)}">
<button class="lightbox__close" type="button" data-lbc aria-label="${e(ui.close)}"><span aria-hidden="true">×</span></button>
<figure class="lightbox__stage"><img id="lb-img" alt=""><figcaption id="lb-cap"></figcaption></figure>
<button class="lightbox__nav lightbox__nav--prev" type="button" data-lbp aria-label="${e(ui.prev)}">${icon('arrowLeft')}</button>
<button class="lightbox__nav lightbox__nav--next" type="button" data-lbn aria-label="${e(ui.next)}">${icon('arrow')}</button>
</dialog></section>` : '';

  // location
  const L = x.location || {}, ml = L.mapEmbedOrLink || '';
  const mapHtml = !ml ? '' : isEmbed(ml)
    ? `<div class="map"><button class="btn btn--ghost" type="button" data-map="${e(ml)}">${icon('map')} ${e(ui.loadMap)}</button></div>`
    : `<p><a class="link-arrow" href="${e(ml)}" target="_blank" rel="noopener">${e(ui.openMap)} ${icon('arrow')}</a></p>`;
  S.location = has(L) ? `<section class="location" id="ubicacion" aria-labelledby="location-title"><div class="wrap location__grid">
<div class="location__text reveal">
<p class="eyebrow">${e(ui.eyebrows.location)}</p>
${L.title ? `<h2 id="location-title">${e(L.title)}</h2>` : ''}
${L.text ? `<p class="lead">${e(L.text)}</p>` : ''}
${L.meetingPoint ? `<div class="meeting"><span class="meeting__ic" aria-hidden="true">${icon('pin')}</span><div><span class="meeting__label">${e(ui.meetingPoint)}</span><p>${e(L.meetingPoint)}</p></div></div>` : ''}
${L.notes ? `<p>${e(L.notes)}</p>` : ''}
${L.mapLink ? `<a class="link-arrow" href="${e(L.mapLink)}" target="_blank" rel="noopener">${e(ui.openMap)} ${icon('arrow')}</a>` : ''}
</div>
<div class="location__map reveal">${mapHtml}</div>
</div></section>` : '';

  // pricing + booking
  const P = x.pricing || {}, opts = (P.options || []).filter(o => has(o.name) || has(o.amount));
  const pol = x.policies || {}, hasForm = !!site.form.endpoint;
  const consentLine = tx => tx.replace('{privacy}', priv ? `<a href="${e(priv)}">${e(ui.legalNames.privacy)}</a>` : e(ui.legalNames.privacy)).replace('{terms}', terms ? `<a href="${e(terms)}">${e(ui.legalNames.terms)}</a>` : e(ui.legalNames.terms));
  const optSel = opts.map(o => `<option value="${e(o.name)}">${e(o.name)}</option>`).join('');
  const langSel = ui.langOptions.map(([v, n]) => `<option value="${v}"${v === l ? ' selected' : ''}>${e(n)}</option>`).join('');
  const form = hasForm ? `<form class="form" id="consulta" novalidate aria-labelledby="f-t"><h3 id="f-t" class="form__title">${e(ui.f.title)}</h3>
<div id="f-sum" class="err" role="alert" tabindex="-1" hidden></div>
<div class="form__row"><div><label for="f-name">${e(ui.f.name)}</label><input id="f-name" name="name" autocomplete="name" required aria-describedby="e-name"><p class="err" id="e-name" hidden></p></div>
<div><label for="f-email">${e(ui.f.email)}</label><input id="f-email" name="email" type="email" autocomplete="email" aria-describedby="e-contact e-email"><p class="err" id="e-email" hidden></p></div></div>
<div class="form__row"><div><label for="f-phone">${e(ui.f.phone)}</label><input id="f-phone" name="phone" type="tel" autocomplete="tel" aria-describedby="e-contact"><p class="hint" id="e-contact">${e(ui.f.contactHint)}</p></div>
<div><label for="f-date">${e(ui.f.date)}</label><input id="f-date" name="date" type="date"></div></div>
<div class="form__row"><div><label for="f-people">${e(ui.f.people)}</label><input id="f-people" name="people" type="number" min="1" max="50" inputmode="numeric"></div>
<div><label for="f-lang">${e(ui.f.lang)}</label><select id="f-lang" name="lang">${langSel}</select></div></div>
${opts.length ? `<div><label for="f-opt">${e(ui.q.option)}</label><select id="f-opt" name="option"><option value="">${e(ui.q.any)}</option>${optSel}</select></div>` : ''}
<div><label for="f-msg">${e(ui.f.message)}</label><textarea id="f-msg" name="message" rows="3" maxlength="800"></textarea></div>
<div class="hp" aria-hidden="true"><label>Web <input name="website" tabindex="-1" autocomplete="off"></label></div>
<label class="chk"><input type="checkbox" name="privacy" id="f-priv" required aria-describedby="e-priv"><span>${consentLine(ui.f.consentPriv)}</span></label><p class="err" id="e-priv" hidden></p>
<label class="chk"><input type="checkbox" name="marketing"><span>${e(ui.f.consentMkt)}</span></label>
${site.form.captchaSiteKey ? `<div class="captcha" data-sitekey="${e(site.form.captchaSiteKey)}"></div>` : ''}
<button class="btn" type="submit">${e(ui.f.send)}</button><div class="status" id="f-status" role="status" aria-live="polite"></div></form>` : '';
  const quick = (wa || hasForm) ? `<div class="booking-card">
<h3 class="booking-card__title">${e(ui.q.title)}</h3>
${ui.quickIntro ? `<p class="booking-card__intro">${e(ui.quickIntro)}</p>` : ''}
<div class="qs">
<div class="field"><label for="q-date">${e(ui.q.date)}</label><input id="q-date" type="date"></div>
<div class="field"><label for="q-people">${e(ui.q.people)}</label><input id="q-people" type="number" min="1" max="50" inputmode="numeric"></div>
<div class="field"><label for="q-lang">${e(ui.q.lang)}</label><select id="q-lang"><option value="">${e(ui.q.any)}</option>${ui.langOptions.map(([v, n]) => `<option value="${v}">${e(n)}</option>`).join('')}</select></div>
${opts.length ? `<div class="field"><label for="q-opt">${e(ui.q.option)}</label><select id="q-opt"><option value="">${e(ui.q.any)}</option>${optSel}</select></div>` : ''}
</div>
<p class="booking-card__actions">${waBtn('price', 'btn', x.hero.ctaPrimary || ui.whatsapp)}</p>
</div>` : '';
  const polItems = ['cancellation', 'weather', 'payment', 'minimumGroup'].filter(k => has(pol[k]));
  const pm = P.media && mById[P.media];
  S.pricing = (opts.length || quick || hasForm) ? `<section class="booking" id="reserva" aria-labelledby="booking-title"${pm ? ` style="--booking-img:url('${e(pm.src)}')"` : ''}><div class="wrap booking__grid">
<div class="booking__copy reveal">
<p class="eyebrow eyebrow--light">${e(ui.eyebrows.pricing)}</p>
<h2 id="booking-title">${e(ui.titles.pricing)}</h2>
${P.notes ? `<p class="lead">${e(P.notes)}</p>` : ''}
${opts.length ? `<div class="price-list">${opts.map(o => `<div class="price-card"><h3>${e(o.name)}</h3>${o.amount ? `<p class="price">${e(o.amount)}${o.unit ? ` <small>${e(o.unit)}</small>` : ''}</p>` : ''}${o.conditions ? `<p>${e(o.conditions)}</p>` : ''}</div>`).join('')}</div>` : ''}
${site.contact.phone ? `<p class="booking__phone"><span>${icon('phone')}</span><a href="tel:${e(site.contact.phone.replace(/[^\d+]/g, ''))}" data-phone>${e(site.contact.phone)}</a></p>` : ''}
</div>
<div class="booking__panel reveal">${quick}${form ? `<div class="booking__form">${form}</div>` : ''}</div>
</div></section>` : '';

  // included
  const I = x.included || {}, inc = (I.included || []).filter(has), ninc = (I.notIncluded || []).filter(has), ext = (I.extras || []).filter(z => has(z.name));
  S.included = (inc.length || ninc.length || ext.length) ? `<section class="included" id="incluye" aria-labelledby="included-title"><div class="wrap">
<div class="section-head reveal"><div><p class="eyebrow">${e(ui.eyebrows.included)}</p><h2 id="included-title">${e(ui.titles.included)}</h2></div></div>
<div class="inc-grid">
${inc.length ? `<div class="inc-card inc-card--yes reveal"><h3>${icon('check')} ${e(ui.included)}</h3><ul class="checklist">${inc.map(i => `<li>${icon('check', 'checklist__ic')}<span>${e(i)}</span></li>`).join('')}</ul></div>` : ''}
${ninc.length ? `<div class="inc-card inc-card--no reveal"><h3>${icon('x')} ${e(ui.notIncluded)}</h3><ul class="checklist">${ninc.map(i => `<li>${icon('x', 'checklist__ic')}<span>${e(i)}</span></li>`).join('')}</ul></div>` : ''}
</div>
${ext.length ? `<div class="extras"><h3>${e(ui.extras)}</h3><ul class="extras__list">${ext.map(z => `<li><span>${e(z.name)}</span><strong>${e(z.price)}</strong></li>`).join('')}</ul></div>` : ''}
</div></section>` : '';

  // safety
  const SF = x.safety || {}, sb = (SF.blocks || []).filter(b => has(b.text) || has(b.title)), rq = (SF.requirements || []).filter(b => has(b.text) || has(b.title));
  S.safety = (SF.intro || sb.length || rq.length) ? `<section class="safety" id="seguridad" aria-labelledby="safety-title"><div class="wrap safety__grid">
<div class="safety__intro reveal">
<p class="eyebrow">${e(ui.eyebrows.safety)}</p>
<h2 id="safety-title">${e(ui.titles.safety)}</h2>
${SF.intro ? `<p class="lead">${e(SF.intro)}</p>` : ''}
${rq.length ? `<div class="requirements">${rq.map(b => `<div class="requirement">${b.title ? `<h3>${e(b.title)}</h3>` : ''}${b.text ? `<p>${e(b.text)}</p>` : ''}</div>`).join('')}</div>` : ''}
</div>
${sb.length ? `<div class="safety__blocks">${sb.map((b, i) => `<article class="safety-card reveal"><span class="safety-card__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${b.title ? `<h3>${e(b.title)}</h3>` : ''}${b.text ? `<p>${e(b.text)}</p>` : ''}</article>`).join('')}</div>` : ''}
</div></section>` : '';

  // team + agency (contenido opcional)
  const tm = (x.team || []).filter(t => has(t.name)), B = site.brand;
  const agency = [B.legalName, B.ruc && `${ui.footer.ruc}: ${B.ruc}`].filter(Boolean);
  S.team = (tm.length || agency.length) ? `<section class="team-section" id="guias" aria-labelledby="team-title"><div class="wrap"><div class="section-head reveal"><div><p class="eyebrow">${e(ui.eyebrows.team)}</p><h2 id="team-title">${e(ui.titles.team)}</h2></div></div>${tm.length ? `<div class="team">${tm.map(t => `<article class="team__member">${t.photo ? `<img src="${e(t.photo)}" alt="" width="96" height="96" loading="lazy">` : ''}<h3>${e(t.name)}</h3><p>${[t.role, t.languages].filter(Boolean).map(e).join(' · ')}</p>${t.bio ? `<p>${e(t.bio)}</p>` : ''}</article>`).join('')}</div>` : ''}${agency.length ? `<p class="agency-line">${agency.map(e).join(' · ')}</p>` : ''}</div></section>` : '';

  // reviews
  const rv = (x.reviews || []).filter(r => has(r.text));
  S.reviews = rv.length ? `<section class="reviews" id="resenas" aria-labelledby="reviews-title"><div class="wrap"><div class="section-head reveal"><div><p class="eyebrow">${e(ui.eyebrows.reviews)}</p><h2 id="reviews-title">${e(ui.titles.reviews)}</h2></div></div><div class="reviews__grid">${rv.map(r => `<blockquote class="review reveal"><p>${e(r.text)}</p><footer><strong>${e(r.author)}</strong>${r.date ? ` · ${e(r.date)}` : ''}${r.sourceName ? ` · ${r.sourceUrl ? `<a href="${e(r.sourceUrl)}" rel="noopener" target="_blank">${e(r.sourceName)}</a>` : e(r.sourceName)}` : ''}</footer></blockquote>`).join('')}</div></div></section>` : '';

  // faq
  const fq = (x.faq || []).filter(q => has(q.question) && has(q.answer));
  S.faq = fq.length ? `<section class="faq" id="faq" aria-labelledby="faq-title"><div class="wrap faq__grid">
<div class="faq__head reveal"><p class="eyebrow">${e(ui.eyebrows.faq)}</p><h2 id="faq-title">${e(ui.titles.faq)}</h2>${ui.faqHelp ? `<p class="lead">${e(ui.faqHelp)}</p>` : ''}${wa ? `<p>${waBtn('faq', 'btn', ui.whatsapp)}</p>` : ''}</div>
<div class="faq__list reveal">${fq.map((q, i) => `<details${i === 0 ? ' open' : ''}><summary><span>${e(q.question)}</span><span class="faq__plus" aria-hidden="true"></span></summary><div class="faq__a"><p>${e(q.answer)}</p></div></details>`).join('')}</div>
</div></section>` : '';

  // policies
  S.policies = polItems.length ? `<section class="policies" id="politicas" aria-labelledby="policies-title"><div class="wrap"><h2 id="policies-title">${e(ui.titles.policies)}</h2><div class="policies__grid">${polItems.map(k => `<div><h3>${e(ui[k])}</h3><p>${e(pol[k])}</p></div>`).join('')}</div><p class="policies__legal">${terms ? `<a href="${e(terms)}">${e(ui.legalNames.terms)}</a>` : ''}${terms && priv ? ' · ' : ''}${priv ? `<a href="${e(priv)}">${e(ui.legalNames.privacy)}</a>` : ''}</p></div></section>` : '';

  // final CTA
  const F = x.finalCta || {}, fm = F.media && mById[F.media];
  S.cta = has(F) ? `<section class="final-cta" id="contacto" aria-labelledby="cta-title">${fm ? `<div class="final-cta__media">${img(fm, '(min-width: 900px) 52vw, 100vw')}</div>` : ''}<div class="final-cta__copy reveal"><div class="greca" aria-hidden="true"></div><h2 id="cta-title">${F.title ? e(F.title) : ''}</h2>${F.text ? `<p>${e(F.text)}</p>` : ''}<div class="final-cta__actions">${waBtn('final', 'btn btn--gold', F.button || ui.whatsapp)}${site.contact.phone ? `<a class="final-cta__phone" href="tel:${e(site.contact.phone.replace(/[^\d+]/g, ''))}" data-phone>${icon('phone')} ${e(site.contact.phone)}</a>` : ''}</div></div></section>` : '';

  // menú de anclas: solo secciones presentes
  const navMap = [['summary', 'experiencia'], ['timeline', 'dia'], ['gallery', 'galeria'], ['included', 'incluye'], ['location', 'ubicacion'], ['faq', 'faq']].filter(([k]) => ok(k));
  const navLinks = navMap.map(([k, id]) => `<a href="#${id}">${e(ui.nav[k])}</a>`).join('');
  const nav = navMap.length ? `<nav class="nav" id="site-nav" aria-label="${e(ui.menu)}">${navLinks}<a class="nav__lang" href="${PATHS[other]}" hreflang="${other}" lang="${other}">${e(ui.langSwitch)}</a></nav>` : '';
  const exploreHref = ok('timeline') ? '#dia' : ok('gallery') ? '#galeria' : ok('pricing') ? '#reserva' : '#contacto';

  // hero
  const hm = x.hero.media && mById[x.hero.media];
  if (has(x.hero.h1)) S.hero = `<section class="hero" id="inicio" aria-labelledby="hero-title">
${hm ? `<div class="hero__media">${img(hm, '100vw', { eager: true })}</div>` : ''}
<div class="hero__veil" aria-hidden="true">${B.logoDark ? `<img src="/assets/${e(B.logoDark)}" alt="" width="300" height="121">` : ''}<span class="hero__veil-line"></span></div>
<div class="wrap hero__content">
${x.hero.eyebrow ? `<p class="eyebrow eyebrow--light">${e(x.hero.eyebrow)}</p>` : ''}
<h1 id="hero-title">${splitWords(x.hero.h1)}</h1>
${x.hero.subtitle ? `<p class="hero__sub">${e(x.hero.subtitle)}</p>` : ''}
<div class="hero__actions">${waBtn('hero', 'btn btn--gold', x.hero.ctaPrimary || ui.book)}${x.hero.ctaSecondary ? `<a class="btn btn--light" href="${exploreHref}">${e(x.hero.ctaSecondary)}</a>` : ''}</div>
${x.hero.badge ? `<p class="hero__badge">${e(x.hero.badge)}</p>` : ''}
</div>
${ui.scroll ? `<a class="hero__scroll" href="${ok('summary') ? '#experiencia' : exploreHref}" aria-label="${e(ui.scroll)}"><span>${e(ui.scroll)}</span><i aria-hidden="true"></i></a>` : ''}
</section>`;

  // footer
  const c = site.contact, soc = Object.entries(c.social).filter(([, v]) => v);
  const cb = site.legalLinks.complaintsBookUrl;
  const legLinks = ['privacy', 'terms', 'cookies'].map(k => [k, legalHref(k)]).filter(([, h]) => h);
  const cookieCats = site.analytics.ga4Id || site.analytics.gtmId || site.analytics.metaPixelId;
  const phones = (c.phones && c.phones.length ? c.phones : (c.phone ? [c.phone] : []));
  const footer = `<footer class="site-footer"><div class="greca" aria-hidden="true"></div><div class="wrap footer__grid">
<div class="footer__brand">${B.logoDark ? `<img src="/assets/${e(B.logoDark)}" alt="${e(B.tradeName)}" width="240" height="96" loading="lazy" decoding="async">` : `<strong>${e(B.tradeName)}</strong>`}${IN.title ? `<p class="footer__tagline">${e(IN.title)}</p>` : ''}<p>${[B.legalName, B.tradeName !== B.legalName && B.tradeName].filter(Boolean).map(e).join(' · ')}${B.ruc ? `<br>${e(ui.footer.ruc)}: ${e(B.ruc)}` : ''}</p>${site.compliance.registryNote ? `<p>${e(site.compliance.registryNote)}</p>` : ''}</div>
<div><h2>${e(ui.footer.contact)}</h2><ul>${c.address ? `<li>${c.mapsUrl ? `<a href="${e(c.mapsUrl)}" rel="noopener" target="_blank">${icon('pin')}${e(c.address)}</a>` : `${icon('pin')}${e(c.address)}`}</li>` : ''}${phones.map(p => `<li><a href="tel:${e(p.replace(/[^\d+]/g, ''))}" data-phone>${icon('phone')}${e(p)}</a></li>`).join('')}${c.email ? `<li><a href="mailto:${e(c.email)}">${icon('mail')}${e(c.email)}</a></li>` : ''}</ul></div>
<div><h2>${e(ui.explore || ui.menu)}</h2><ul>${navLinks ? navMap.map(([k, id]) => `<li><a href="#${id}">${e(ui.nav[k])}</a></li>`).join('') : ''}${ok('pricing') ? `<li><a href="#reserva">${e(ui.nav.pricing)}</a></li>` : ''}</ul></div>
<div><h2>${e(ui.footer.follow)}</h2><ul>${soc.map(([k, v]) => `<li><a href="${e(v)}" rel="noopener" target="_blank">${k === 'instagram' ? icon('instagram') : ''}${e(ui.social[k] || k)}</a></li>`).join('')}${legLinks.map(([k, h]) => `<li><a href="${e(h)}">${e(ui.legalNames[k])}</a></li>`).join('')}${cb ? `<li><a href="${e(cb)}" rel="noopener" target="_blank"><strong>${e(ui.footer.complaints)}</strong></a></li>` : ''}${cookieCats ? `<li><button class="link-button" type="button" data-cookies>${e(ui.ck.settings)}</button></li>` : ''}<li><a href="${PATHS[other]}" hreflang="${other}" lang="${other}">${e(ui.langSwitch)}</a></li></ul></div>
</div>
${site.compliance.esnnaNotice ? `<p class="wrap footer__notice">${e(site.compliance.esnnaNotice)}</p>` : ''}
<div class="wrap footer__bottom"><p>© ${new Date().getFullYear()} ${e(B.legalName || B.tradeName)}. ${e(ui.footer.rights)}</p>${site.credits && site.credits.photography ? `<p>${e(ui.photoCredit)}: ${e(site.credits.photography)}</p>` : ''}</div></footer>`;

  // banner de consentimiento (solo si hay IDs)
  const banner = cookieCats ? `<div class="ckb" id="ckb" role="dialog" aria-labelledby="ck-t" hidden><h2 id="ck-t">${e(ui.ck.title)}</h2><p>${e(ui.ck.text)}</p><fieldset id="ck-cfg" hidden><label class="chk"><input type="checkbox" checked disabled><span>${e(ui.ck.necessary)}</span></label>${site.analytics.ga4Id || site.analytics.gtmId ? `<label class="chk"><input type="checkbox" id="ck-an"><span>${e(ui.ck.analytics)}</span></label>` : ''}${site.analytics.metaPixelId ? `<label class="chk"><input type="checkbox" id="ck-mk"><span>${e(ui.ck.marketing)}</span></label>` : ''}</fieldset><div class="row"><button class="btn" type="button" id="ck-ok">${e(ui.ck.accept)}</button><button class="btn btn--ghost" type="button" id="ck-no">${e(ui.ck.reject)}</button><button class="btn btn--ghost" type="button" id="ck-cf">${e(ui.ck.config)}</button><button class="btn" type="button" id="ck-sv" hidden>${e(ui.ck.save)}</button></div></div>` : '';

  const sticky = ok('pricing') || wa ? `<div class="sb">${ok('pricing') ? `<a class="btn btn--ghost" href="#reserva" data-cta="sticky">${e(ui.consult)}</a>` : ''}${waBtn('sticky', 'btn btn--gold', ui.whatsapp)}</div>` : '';
  const logo = `<a class="brand" href="${PATHS[l]}" aria-label="${e(B.tradeName)}">${B.logoDark ? `<img class="brand__light" src="/assets/${e(B.logoDark)}" alt="" width="220" height="89">` : ''}${B.logo ? `<img class="brand__dark" src="/assets/${e(B.logo)}" alt="" width="220" height="89">` : ''}${!B.logo && !B.logoDark ? `<span>${e(B.tradeName)}</span>` : ''}</a>`;
  const header = `<header class="site-header" id="site-header"><div class="wrap site-header__inner">${logo}${navMap.length ? `<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav"><span class="sr-only">${e(ui.menu)}</span><span class="nav-toggle__bars" aria-hidden="true"><span></span><span></span><span></span></span></button>` : ''}${nav}<div class="site-header__actions"><a class="lang-switch" href="${PATHS[other]}" hreflang="${other}" lang="${other}" aria-label="${e(ui.langLabel)}: ${other.toUpperCase()}">${other.toUpperCase()}</a>${waBtn('header', 'btn btn--gold btn--header', ui.book)}</div></div></header>`;

  // SEO
  const url = base + PATHS[l], ogRaw = x.meta.ogImage || '';
  const ogm = ogRaw ? (/^https?:/.test(ogRaw) ? ogRaw : base.replace(/\/$/, '') + (ogRaw.startsWith('/') ? '' : '/') + ogRaw) : '';
  const ld = [];
  const lb = { '@context': 'https://schema.org', '@type': 'TravelAgency', name: B.tradeName, description: B.tradeName + (x.hero.eyebrow ? ' · ' + x.hero.eyebrow : '') };
  if (B.legalName) lb.legalName = B.legalName; if (base) lb.url = base; if (c.phone) lb.telephone = c.phone; if (c.email) lb.email = c.email;
  if (c.address) lb.address = { '@type': 'PostalAddress', streetAddress: c.address }; if (B.logo && base) lb.logo = `${base}/assets/${B.logo}`; if (soc.length) lb.sameAs = soc.map(([, v]) => v);
  ld.push(lb);
  if (base) ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: ui.home, item: `${base}/${l}/` }, { '@type': 'ListItem', position: 2, name: x.hero.h1, item: url }] });
  if (fq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: fq.map(q => ({ '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: q.answer } })) });
  const priced = opts.map(o => ({ o, n: parseFloat(String(o.amount).replace(/[^\d.,]/g, '').replace(',', '.')) })).filter(z => z.n > 0);
  if (priced.length && P.currency) ld.push({ '@context': 'https://schema.org', '@type': 'Product', name: x.hero.h1, ...(x.meta.description ? { description: x.meta.description } : {}), offers: priced.map(z => ({ '@type': 'Offer', name: z.o.name, price: z.n, priceCurrency: P.currency })) });

  const cfg = { l, wa, tpl, exp: x.hero.h1, ga4: site.analytics.ga4Id, gtm: site.analytics.gtmId, px: site.analytics.metaPixelId, ep: site.form.endpoint, ui: { sending: ui.f.sending, ok: ui.f.ok, err: ui.f.err, retry: ui.f.retry, summary: ui.f.summary, next: ui.f.next, errTitle: ui.f.errTitle, eName: ui.f.eName, eContact: ui.f.eContact, eEmail: ui.f.eEmail, ePriv: ui.f.ePriv, close: ui.close, optLabel: ui.q.option, dateL: ui.q.date, pplL: ui.q.people, langL: ui.q.lang } };
  const css = fs.readFileSync(path.join(SRC, 'css/tokens.css'), 'utf8') + fs.readFileSync(path.join(SRC, 'css/main.css'), 'utf8');
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(x.meta.title || x.hero.h1 || B.tradeName)}</title>${x.meta.description ? `<meta name="description" content="${e(x.meta.description)}">` : ''}
${base ? `<link rel="canonical" href="${url}"><link rel="alternate" hreflang="es" href="${base}${PATHS.es}"><link rel="alternate" hreflang="en" href="${base}${PATHS.en}"><link rel="alternate" hreflang="x-default" href="${base}${PATHS.es}">` : ''}
<meta property="og:type" content="website"><meta property="og:title" content="${e(x.meta.title)}">${x.meta.description ? `<meta property="og:description" content="${e(x.meta.description)}">` : ''}${base ? `<meta property="og:url" content="${url}">` : ''}${ogm ? `<meta property="og:image" content="${e(ogm)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${e(ogm)}">` : '<meta name="twitter:card" content="summary">'}
<meta name="theme-color" content="#231F20"><link rel="icon" href="/assets/favicon.png" type="image/png">
<link rel="preload" href="/assets/fonts/alegreya-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/alegreya-sans-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
${hm && hm.type === 'image' ? `<link rel="preload" as="image" href="${e(hm.src)}"${hm.srcset && hm.srcset.length ? ` imagesrcset="${hm.srcset.map(s => `${e(s.src)} ${s.width}w`).join(', ')}" imagesizes="100vw"` : ''} fetchpriority="high">` : ''}${has(x.hero.h1) && B.logoDark ? `<link rel="preload" as="image" href="/assets/${e(B.logoDark)}" fetchpriority="high">` : ''}
<style>${css}</style>${ld.map(o => `<script type="application/ld+json">${J(o)}</script>`).join('')}</head>
<body><a class="skip" href="#main">${e(ui.skip)}</a><div class="scroll-progress" aria-hidden="true"></div>${header}<main id="main">${['hero', 'summary', 'intro', 'ticker', 'timeline', 'gallery', 'location', 'included', 'safety', 'pricing', 'team', 'reviews', 'faq', 'policies', 'cta'].map(k => S[k] || '').join('')}</main>${footer}${sticky}${banner}
<div class="cursor" aria-hidden="true"><span class="cursor__dot"></span><span class="cursor__ring"></span></div>
<script type="application/json" id="cfg">${J(cfg)}</script><script src="/assets/main.js" defer></script></body></html>`;
}

function legalPage(l, k, ui, legal) {
  const d = legal[k], B = site.brand;
  const css = fs.readFileSync(path.join(SRC, 'css/tokens.css'), 'utf8') + fs.readFileSync(path.join(SRC, 'css/main.css'), 'utf8');
  const t = d.title || ui.legalNames[k];
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(t)} | ${e(B.tradeName)}</title><meta name="robots" content="index,follow"><link rel="canonical" href="${site.domain.replace(/\/$/, '')}${LEG(l, k, ui)}"><link rel="icon" href="/assets/favicon.png" type="image/png"><style>${css}</style></head><body class="legal-page"><header class="legal-header"><div class="wrap"><a class="legal-back" href="${PATHS[l]}">← ${e(B.tradeName)}</a></div></header><main class="wrap legal"><h1>${e(t)}</h1>${d.body.filter(Boolean).map(p => `<p>${e(p)}</p>`).join('')}</main></body></html>`;
}

// ---------- ejecución ----------
errors.length = 0;
fs.rmSync(DIST, { recursive: true, force: true });
const out = (p, c) => { const f = path.join(DIST, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, c); };
const base = site.domain.replace(/\/$/, '');
for (const l of site.languages) {
  let x = rd(`content/${l}/experience.json`); if (BLANK) x = blank(x);
  const ui = rd(`content/${l}/ui.json`), legal = rd(`content/${l}/legal.json`);
  validate(l, x);
  if (errors.length) { console.error('Errores de contenido:\n- ' + errors.join('\n- ')); process.exit(1); }
  out(PATHS[l].slice(1) + 'index.html', render(l, x, ui, legal));
  out(`${l}/index.html`, `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${PATHS[l]}"><link rel="canonical" href="${base}${PATHS[l]}">`);
  ['privacy', 'terms', 'cookies'].forEach(k => { if (has(legal[k].body) && !legal[k].url && !site.legalLinks[k + 'Url']) out(LEG(l, k, ui).slice(1) + 'index.html', legalPage(l, k, ui, legal)); });
}
if (base) {
  out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${site.languages.map(l => `<url><loc>${base}${PATHS[l]}</loc>${site.languages.map(m => `<xhtml:link rel="alternate" hreflang="${m}" href="${base}${PATHS[m]}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${base}${PATHS.es}"/></url>`).join('\n')}\n</urlset>\n`);
  out('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
}
out('index.html', `<!doctype html><html lang="es"><meta charset="utf-8"><title>${e(site.brand.tradeName)}</title><meta http-equiv="refresh" content="0;url=${PATHS.es}"><link rel="canonical" href="${base}${PATHS.es}"><a href="${PATHS.es}">Español</a> · <a href="${PATHS.en}">English</a></html>`);
// cabeceras y redirecciones (Netlify/Cloudflare Pages). 301 por Accept-Language en el servidor.
const cs = `default-src 'self'; script-src 'self'${site.analytics.ga4Id || site.analytics.gtmId ? ' https://www.googletagmanager.com' : ''}${site.analytics.metaPixelId ? ' https://connect.facebook.net' : ''}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'${site.form.endpoint ? ' ' + new URL(site.form.endpoint).origin : ''}${site.analytics.ga4Id || site.analytics.gtmId ? ' https://www.google-analytics.com https://*.analytics.google.com' : ''}; frame-src https://www.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'`;
out('_headers', `/*\n  Content-Security-Policy: ${cs}\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Strict-Transport-Security: max-age=31536000; includeSubDomains\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
out('_redirects', `/ ${PATHS.en} 301 Language=en\n/ ${PATHS.es} 301\n`);
out('.nojekyll', '');
fs.cpSync(path.join(SRC, 'assets'), path.join(DIST, 'assets'), { recursive: true });
fs.copyFileSync(path.join(SRC, 'js/main.js'), path.join(DIST, 'assets/main.js'));
// presupuesto de peso
const BUDGET = { html: 140e3, js: 30e3 };
for (const l of site.languages) { const s = fs.statSync(path.join(DIST, PATHS[l].slice(1), 'index.html')).size; if (s > BUDGET.html) console.warn(`AVISO: HTML ${l} ${s} B supera presupuesto ${BUDGET.html}`); }
const js = fs.statSync(path.join(DIST, 'assets/main.js')).size; if (js > BUDGET.js) console.warn(`AVISO: JS ${js} B supera ${BUDGET.js}`);
console.log(`OK${BLANK ? ' (modo --blank)' : ''}: ${site.languages.join(', ')} · JS ${js} B`);
