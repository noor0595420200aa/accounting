(async () => {
  await loadStore();
  renderChrome({ back: true });
  const slug = decodeURIComponent(location.pathname.split('/').pop());
  let p;
  try { p = await api('/api/products/' + encodeURIComponent(slug)); }
  catch {
    $('#main').innerHTML = `<div class="empty"><p>${T.product_missing}</p><br><a class="btn dark" href="/">${T.back_home}</a></div>`;
    return;
  }
  const name = loc(p, 'name');
  const desc = loc(p, 'desc');
  const cat = STORE.categories.find(c => c.id === p.category_id);
  track('ViewContent', { content_ids: [p.code], content_type: 'product', value: p.price, currency: 'ILS' });

  let size = null;
  const avail = p.sizes.filter(s => s.available);
  if (avail.length === 1) size = avail[0].size;

  const imgs = p.images.length ? p.images : ['/img/logo-mark-brown.png'];
  const slides = imgs.map((src, i) => `<div class="slide" data-i="${i}"><img src="${esc(src)}" alt="${esc(name)}" ${i > 1 ? 'loading="lazy"' : ''}
    ${p.images.length ? '' : 'style="object-fit:contain;padding:30%;opacity:.3"'}></div>`).join('');
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg>';
  const guide = STORE.pages.find(x => x.slug === 'size-guide');

  $('#main').innerHTML = `
  <div class="pwrap">
    <div class="gal" id="gal">
      <div class="stage3d" id="stage">${slides}</div>
      ${imgs.length > 1 ? `<button class="nav-arrow prev" id="prev" aria-label="previous">${arrow}</button><button class="nav-arrow next" id="next" aria-label="next">${arrow}</button>
        <div class="dots" id="dots">${imgs.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}
    </div>
    <div class="info">
      <div class="crumb"><b>${T.piece_no}: <bdi>#${esc(p.code)}</bdi></b>${cat ? `<a href="/?c=${cat.id}#collection">${esc(loc(cat, 'name'))}</a>` : ''}</div>
      <h1>${esc(name)}</h1>
      <div class="prices">${priceHtml(p).replace(/^<span class="prices">|<\/span>$/g, '')}${p.discount ? `<span class="off">${T.off} ${p.discount}%</span>` : ''}</div>
      ${desc ? `<div class="desc">${esc(desc)}</div>` : ''}
      ${loc(p, 'notice') && !p.sold_out ? `<div class="notice">${ICONS.fire}<span>${esc(loc(p, 'notice'))}</span></div>` : ''}
      <div class="lbl">${T.available_sizes}${guide ? `<a href="/page/size-guide">${esc(loc(guide, 'title'))}</a>` : ''}</div>
      <div class="sizes" id="sizes"></div>
      ${p.sizes.some(s => !s.available) ? `<div class="hint">${T.size_hint}</div>` : ''}
      ${askUrl(p) ? `<a class="ask" href="${esc(askUrl(p))}" target="_blank" rel="noopener">${ICONS.chat}${T.ask}</a>` : ''}
      <div class="buybar"><button class="btn wa" id="orderBtn" ${p.sold_out ? 'disabled' : ''}>${ICONS.wa}${p.sold_out ? T.sold_out : T.order_wa}</button>
        ${p.sold_out ? '' : `<button class="btn dark bag" id="bagBtn" aria-label="${T.add_cart}">${ICONS.bag}<span>${T.add_cart}</span></button>`}</div>
    </div>
  </div>`;

  const drawSizes = (el) => {
    el.innerHTML = p.sizes.map(s => `<button type="button" class="size ${s.size === size ? 'on' : ''}" data-s="${esc(s.size)}" ${s.available ? '' : 'disabled'}>
      <bdi>${esc(s.size)}</bdi></button>`).join('')
      + (p.sold_out ? '' : `<button type="button" class="size wh ${size === WH ? 'on' : ''}" data-s="${WH}">${T.by_weight}</button>`);
  };
  drawSizes($('#sizes'));
  $('#sizes').onclick = e => { const b = e.target.closest('.size'); if (!b || b.disabled) return; size = b.dataset.s; drawSizes($('#sizes')); };

  // 3D coverflow gallery
  let cur = 0;
  const rtl = document.documentElement.dir === 'rtl';
  const slideEls = [...document.querySelectorAll('.slide')];
  const layout = () => {
    slideEls.forEach((el, i) => {
      const d = i - cur, a = Math.abs(d), side = (rtl ? -1 : 1) * Math.sign(d);
      el.style.transform = d === 0 ? 'translateZ(0)' : `translateX(${side * (52 + a * 8)}%) translateZ(${-140 - a * 60}px) rotateY(${-side * 42}deg)`;
      el.style.opacity = a > 2 ? 0 : a === 0 ? 1 : .8;
      el.style.filter = d === 0 ? 'none' : 'brightness(.88) saturate(.85)';
      el.style.zIndex = 10 - a;
      el.style.pointerEvents = a > 2 ? 'none' : 'auto';
    });
    document.querySelectorAll('#dots i').forEach((d, j) => d.classList.toggle('on', j === cur));
  };
  const go = i => { cur = Math.max(0, Math.min(slideEls.length - 1, i)); layout(); };
  layout();
  if (slideEls.length > 1) {
    $('#next').onclick = () => go(cur + 1 > slideEls.length - 1 ? 0 : cur + 1);
    $('#prev').onclick = () => go(cur - 1 < 0 ? slideEls.length - 1 : cur - 1);
    let x0 = null, dragged = false;
    $('#stage').onclick = e => { if (dragged) { dragged = false; return; } const sl = e.target.closest('.slide'); if (sl && +sl.dataset.i !== cur) go(+sl.dataset.i); else if (sl && p.images.length) openZoom(cur); };
    const gal = $('#gal');
    gal.addEventListener('pointerdown', e => { x0 = e.clientX; });
    gal.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null; dragged = Math.abs(dx) > 10;
      if (Math.abs(dx) > 40) go(cur + ((dx < 0) !== rtl ? 1 : -1));
    });
    addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(cur + (rtl ? 1 : -1)); if (e.key === 'ArrowRight') go(cur + (rtl ? -1 : 1)); });
  }

  if (slideEls.length === 1 && p.images.length) $('#stage').onclick = () => openZoom(0);
  $('#orderBtn').onclick = () => openSheet();
  if ($('#bagBtn')) $('#bagBtn').onclick = () => {
    if (!size) { toast(T.choose_size_first); $('#sizes').scrollIntoView({ block: 'center', behavior: 'smooth' }); $('#sizes').classList.add('shake'); setTimeout(() => $('#sizes').classList.remove('shake'), 600); return; }
    addToCart(p, size); toast(T.added_cart);
  };
  if (matchMedia('(max-width: 859px)').matches) $('#floats')?.classList.add('raised');
  if (new URLSearchParams(location.search).get('order') === '1' && !p.sold_out) {
    history.replaceState(null, '', location.pathname);
    setTimeout(openSheet, 250);
  }

  function openSheet() {
    let qty = 1;
    const { bg, f } = openSheetShell(`
      <div class="mini"><div class="th">${p.images[0] ? `<img src="${esc(p.images[0])}" alt="">` : ''}</div>
        <div><b>${esc(name)}</b><small>${T.piece_no}: #${esc(p.code)}</small>${priceHtml(p)}</div>
        <button type="button" class="icon-btn x" aria-label="close">${ICONS.close}</button></div>
      <div class="lbl">${T.pick_size}</div><div class="sizes" id="sheetSizes"></div>
      <div class="lbl">${T.qty}</div>
      <div class="qty"><button type="button" data-q="1">+</button><span id="qty">1</span><button type="button" data-q="-1">−</button></div>
      ${customerFields({ needWH: size === WH })}
      <button class="btn dark block" id="submit">${T.confirm}</button>`);
    const items = () => [{ slug: p.slug, code: p.code, name_ar: p.name_ar, name_en: p.name_en, price: p.price, old_price: p.old_price, size, qty }];
    const drawSheetSizes = () => { drawSizes($('#sheetSizes', bg)); $('#whBox', bg).hidden = size !== WH; };
    drawSheetSizes();
    $('#sheetSizes', bg).onclick = e => {
      const b = e.target.closest('.size'); if (!b || b.disabled) return;
      size = b.dataset.s; drawSheetSizes(); drawSizes($('#sizes'));
      if (size === WH && !f.weight.value) f.weight.focus();
    };
    $('.qty', bg).onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; qty = Math.min(10, Math.max(1, qty + +b.dataset.q)); $('#qty', bg).textContent = qty; drawSummary(f, items()); };
    f.zone_id.onchange = () => drawSummary(f, items());
    drawSummary(f, items());
    track('InitiateCheckout', { content_ids: [p.code], value: p.price, currency: 'ILS' });
    f.onsubmit = e => {
      e.preventDefault();
      if (!size) { const err = $('#err', bg); err.textContent = T.choose_size_first; err.hidden = false; toast(T.choose_size_first); $('#sheetSizes', bg).scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      submitOrder(f, items());
    };
  }

  // full-screen photo viewer: pinch / double-tap to zoom, drag to move, swipe for next photo
  function openZoom(start) {
    let i = start, scale = 1, tx = 0, ty = 0;
    const z = document.createElement('div');
    z.className = 'zoom';
    z.innerHTML = `<button class="zx" aria-label="close">${ICONS.close}</button><div class="zstage"><img alt=""></div>
      ${p.images.length > 1 ? `<div class="zdots">${p.images.map(() => '<i></i>').join('')}</div>` : ''}<div class="zhint">${LANG === 'en' ? 'Pinch or double-tap to zoom' : 'كبّري بإصبعين أو كبستين'}</div>`;
    document.body.append(z); document.body.style.overflow = 'hidden';
    const img = $('img', z), stage = $('.zstage', z);
    const apply = (anim) => { img.style.transition = anim ? 'transform .25s' : 'none'; img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`; };
    const show = n => { i = (n + p.images.length) % p.images.length; img.src = p.images[i]; scale = 1; tx = ty = 0; apply(); z.querySelectorAll('.zdots i').forEach((d, k) => d.classList.toggle('on', k === i)); };
    const close = () => { z.remove(); document.body.style.overflow = ''; };
    $('.zx', z).onclick = close;
    show(i);
    const pts = new Map(); let pinch0 = null, pan0 = null, swipe0 = null, lastTap = 0;
    const clamp = () => { if (scale <= 1) { scale = 1; tx = ty = 0; return; } const r = stage.getBoundingClientRect(), mx = r.width * (scale - 1) / 2, my = r.height * (scale - 1) / 2; tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty)); };
    stage.addEventListener('pointerdown', e => {
      stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), s: scale }; swipe0 = null; }
      else { pan0 = { x: e.clientX, y: e.clientY, tx, ty }; swipe0 = scale === 1 ? e.clientX : null; }
    });
    stage.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && pinch0) { const [a, b] = [...pts.values()]; scale = Math.max(1, Math.min(4, pinch0.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch0.d)); clamp(); apply(); }
      else if (pts.size === 1 && pan0 && scale > 1) { tx = pan0.tx + e.clientX - pan0.x; ty = pan0.ty + e.clientY - pan0.y; clamp(); apply(); }
    });
    const up = e => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch0 = null;
      if (pts.size === 0) {
        if (swipe0 !== null && scale === 1 && p.images.length > 1) { const dx = e.clientX - swipe0; if (Math.abs(dx) > 50) show(i + ((dx < 0) !== rtl ? 1 : -1)); }
        const now = Date.now();
        if (now - lastTap < 300 && Math.abs(e.clientX - (pan0?.x ?? e.clientX)) < 10) { if (scale > 1) { scale = 1; tx = ty = 0; } else { const r = stage.getBoundingClientRect(); scale = 2.5; tx = (r.width / 2 - (e.clientX - r.left)) * 1.5; ty = (r.height / 2 - (e.clientY - r.top)) * 1.5; clamp(); } apply(true); lastTap = 0; }
        else lastTap = now;
        pan0 = null; swipe0 = null;
      }
    };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', e => { e.preventDefault(); scale = Math.max(1, Math.min(4, scale * (e.deltaY < 0 ? 1.15 : .87))); clamp(); apply(); }, { passive: false });
    addEventListener('keydown', function k(e) { if (!document.body.contains(z)) return removeEventListener('keydown', k); if (e.key === 'Escape') close(); });
  }
})();
