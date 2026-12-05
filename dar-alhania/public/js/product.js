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
  track('ViewContent', { content_ids: [p.slug], content_type: 'product', value: p.price, currency: 'ILS' });

  let size = null;
  const avail = p.sizes.filter(s => s.available);
  if (avail.length === 1) size = avail[0].size;

  const slides = p.images.length
    ? p.images.map((src, i) => `<img src="${esc(src)}" alt="${esc(name)}" ${i ? 'loading="lazy"' : ''}>`).join('')
    : `<div class="placeholder"><img src="/img/logo-mark-brown.png" alt=""></div>`;

  $('#main').innerHTML = `
  <div class="pwrap">
    <div class="gal">
      <div class="slides" id="slides">${slides}</div>
      ${p.images.length > 1 ? `<div class="dots" id="dots">${p.images.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
      <div class="thumbs" id="thumbs">${p.images.map((src, i) => `<button class="${i ? '' : 'on'}" data-i="${i}"><img src="${esc(src)}" alt=""></button>`).join('')}</div>` : ''}
    </div>
    <div class="info">
      ${cat ? `<div class="crumb"><a href="/?c=${cat.id}">${esc(loc(cat, 'name'))}</a></div>` : ''}
      <h1>${esc(name)}</h1>
      <div class="price">${price(p.price)}</div>
      ${desc ? `<div class="desc">${esc(desc)}</div>` : ''}
      <div class="lbl">${T.available_sizes}</div>
      <div class="sizes" id="sizes"></div>
      ${p.sizes.some(s => !s.available) ? `<div class="hint">${T.size_hint}</div>` : ''}
      <div class="buybar"><button class="btn wa block" id="orderBtn" ${p.sold_out ? 'disabled' : ''}>${ICONS.wa}${p.sold_out ? T.sold_out : T.order_wa}</button></div>
    </div>
  </div>`;

  const drawSizes = (el) => {
    el.innerHTML = p.sizes.map(s => `<button class="size ${s.size === size ? 'on' : ''}" data-s="${esc(s.size)}" ${s.available ? '' : 'disabled'}>
      <bdi>${esc(s.size)}</bdi>${s.low ? `<span class="low">${T.last_piece}</span>` : ''}</button>`).join('');
  };
  drawSizes($('#sizes'));
  $('#sizes').onclick = e => { const b = e.target.closest('.size'); if (!b || b.disabled) return; size = b.dataset.s; drawSizes($('#sizes')); };

  // gallery
  const sl = $('#slides');
  if (p.images.length > 1) {
    sl.addEventListener('scroll', () => {
      const i = Math.round(Math.abs(sl.scrollLeft) / sl.clientWidth);
      document.querySelectorAll('#dots i').forEach((d, j) => d.classList.toggle('on', i === j));
      document.querySelectorAll('#thumbs button').forEach((d, j) => d.classList.toggle('on', i === j));
    }, { passive: true });
    $('#thumbs').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const dir = getComputedStyle(sl).direction === 'rtl' ? -1 : 1;
      sl.scrollTo({ left: dir * b.dataset.i * sl.clientWidth, behavior: 'smooth' });
    };
  }

  $('#orderBtn').onclick = () => openSheet();

  function openSheet() {
    let qty = 1;
    const zones = STORE.zones;
    const saved = JSON.parse(localStorage.getItem('customer') || '{}');
    const bg = document.createElement('div');
    bg.className = 'sheet-bg';
    bg.innerHTML = `<form class="sheet" novalidate>
      <div class="grab"></div>
      <div class="mini"><div class="th">${p.images[0] ? `<img src="${esc(p.images[0])}" alt="">` : ''}</div>
        <div><b>${esc(name)}</b><span style="color:var(--brown);font-weight:800">${price(p.price)}</span></div>
        <button type="button" class="icon-btn x" aria-label="close">${ICONS.close}</button></div>
      <div class="lbl">${T.pick_size}</div><div class="sizes" id="sheetSizes"></div>
      <div class="lbl">${T.qty}</div>
      <div class="qty"><button type="button" data-q="1">+</button><span id="qty">1</span><button type="button" data-q="-1">−</button></div>
      <div class="lbl">${T.your_info}</div>
      <div class="two">
        <label class="field"><span>${T.name}</span><input class="input" name="name" autocomplete="name" required value="${esc(saved.name || '')}"></label>
        <label class="field"><span>${T.phone}</span><input class="input" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required value="${esc(saved.phone || '')}"></label>
      </div>
      <label class="field"><span>${T.area}</span><select class="input" name="zone_id" required>
        ${zones.map(z => `<option value="${z.id}" ${String(z.id) === String(saved.zone_id) ? 'selected' : ''}>${esc(loc(z, 'name'))} — ${price(z.fee)}</option>`).join('')}</select></label>
      <label class="field"><span>${T.address}</span><input class="input" name="address" autocomplete="street-address" placeholder="${T.address_ph}" required value="${esc(saved.address || '')}"></label>
      <label class="field"><span>${T.note} <small>${T.optional}</small></span><textarea class="input" name="note" rows="2" placeholder="${T.note_ph}"></textarea></label>
      <div class="sum" id="sum"></div>
      <div class="err" id="err" hidden></div>
      <button class="btn dark block" id="submit">${T.confirm}</button>
    </form>`;
    document.body.append(bg);
    document.body.style.overflow = 'hidden';
    const f = $('form', bg);
    const close = () => { bg.remove(); document.body.style.overflow = ''; };
    bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('.x')) close(); });

    const drawSum = () => {
      const z = zones.find(z => String(z.id) === f.zone_id.value) || { fee: 0 };
      const sub = p.price * qty;
      $('#sum', bg).innerHTML = `<div><span>${T.subtotal} × ${qty}</span><span>${price(sub)}</span></div>
        <div><span>${T.delivery}</span><span>${price(z.fee)}</span></div>
        <div class="t"><span>${T.total}</span><span>${price(sub + z.fee)}</span></div>`;
    };
    drawSizes($('#sheetSizes', bg));
    $('#sheetSizes', bg).onclick = e => { const b = e.target.closest('.size'); if (!b || b.disabled) return; size = b.dataset.s; drawSizes($('#sheetSizes', bg)); drawSizes($('#sizes')); };
    $('.qty', bg).onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; qty = Math.min(10, Math.max(1, qty + +b.dataset.q)); $('#qty', bg).textContent = qty; drawSum(); };
    f.zone_id.onchange = drawSum;
    drawSum();
    track('InitiateCheckout', { content_ids: [p.slug], value: p.price, currency: 'ILS' });

    f.onsubmit = async e => {
      e.preventDefault();
      const err = $('#err', bg);
      const show = m => { err.textContent = m; err.hidden = false; };
      if (!size) return show(T.choose_size_first);
      const body = { slug: p.slug, size, qty, lang: LANG, name: f.name.value, phone: f.phone.value, zone_id: f.zone_id.value, address: f.address.value, note: f.note.value };
      if (body.name.trim().length < 2) return show(T.errors.invalid_name);
      if (body.phone.replace(/\D/g, '').length < 9) return show(T.errors.invalid_phone);
      if (body.address.trim().length < 3) return show(T.errors.invalid_address);
      err.hidden = true;
      const btn = $('#submit', bg); btn.disabled = true; btn.textContent = T.sending;
      try {
        const r = await api('/api/orders', { method: 'POST', body });
        localStorage.setItem('customer', JSON.stringify({ name: body.name, phone: body.phone, zone_id: body.zone_id, address: body.address }));
        localStorage.setItem('lastOrder', JSON.stringify({ code: r.code, phone: body.phone }));
        track('Lead', { content_ids: [p.slug], value: r.total, currency: 'ILS' });
        f.innerHTML = `<div class="done">
          <div class="ok"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></div>
          <h2>${T.done_title}</h2><p>${T.done_text}</p>
          <div class="code">${esc(r.code)}</div>
          ${r.whatsapp_url ? `<div class="step">${T.last_step}</div>
            <a class="btn wa block" href="${esc(r.whatsapp_url)}" target="_blank" rel="noopener">${ICONS.wa}${T.send_wa}</a>` : ''}
          <a class="btn ghost block" style="margin-top:10px" href="/track?code=${encodeURIComponent(r.code)}">${T.track_order}</a>
        </div>`;
      } catch (ex) {
        show(errText(ex));
        btn.disabled = false; btn.textContent = T.confirm;
        if (ex.code === 'out_of_stock') {
          const fresh = await api('/api/products/' + encodeURIComponent(p.slug)).catch(() => null);
          if (fresh) { p.sizes = fresh.sizes; size = null; drawSizes($('#sheetSizes', bg)); drawSizes($('#sizes')); }
        }
      }
    };
  }
})();
