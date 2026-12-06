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
  const WH = '__wh';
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
      <div class="buybar"><button class="btn wa block" id="orderBtn" ${p.sold_out ? 'disabled' : ''}>${ICONS.wa}${p.sold_out ? T.sold_out : T.order_wa}</button></div>
    </div>
  </div>`;

  const drawSizes = (el) => {
    el.innerHTML = p.sizes.map(s => `<button class="size ${s.size === size ? 'on' : ''}" data-s="${esc(s.size)}" ${s.available ? '' : 'disabled'}>
      <bdi>${esc(s.size)}</bdi></button>`).join('');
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
    $('#stage').onclick = e => { const sl = e.target.closest('.slide'); if (sl && +sl.dataset.i !== cur) go(+sl.dataset.i); };
    let x0 = null;
    const gal = $('#gal');
    gal.addEventListener('pointerdown', e => { x0 = e.clientX; });
    gal.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) go(cur + ((dx < 0) !== rtl ? 1 : -1));
    });
    addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(cur + (rtl ? 1 : -1)); if (e.key === 'ArrowRight') go(cur + (rtl ? -1 : 1)); });
  }

  $('#orderBtn').onclick = () => openSheet();
  if (matchMedia('(max-width: 859px)').matches) $('#floats')?.classList.add('raised');
  if (new URLSearchParams(location.search).get('order') === '1' && !p.sold_out) {
    history.replaceState(null, '', location.pathname);
    setTimeout(openSheet, 250);
  }

  function openSheet() {
    let qty = 1;
    const zones = STORE.zones;
    const saved = JSON.parse(localStorage.getItem('customer') || '{}');
    const bg = document.createElement('div');
    bg.className = 'sheet-bg';
    bg.innerHTML = `<form class="sheet" novalidate>
      <div class="grab"></div>
      <div class="mini"><div class="th">${p.images[0] ? `<img src="${esc(p.images[0])}" alt="">` : ''}</div>
        <div><b>${esc(name)}</b><small>${T.piece_no}: #${esc(p.code)}</small>${priceHtml(p)}</div>
        <button type="button" class="icon-btn x" aria-label="close">${ICONS.close}</button></div>
      <div class="lbl">${T.pick_size}</div><div class="sizes" id="sheetSizes"></div>
      <div class="wh-box" id="whBox" hidden>
        <div class="two">
          <label class="field"><span>${T.weight}</span><input class="input" name="weight" type="number" inputmode="decimal" min="20" max="250" dir="ltr" placeholder="60"></label>
          <label class="field"><span>${T.height}</span><input class="input" name="height" type="number" inputmode="decimal" min="100" max="220" dir="ltr" placeholder="160"></label>
        </div>
        <div class="hint" style="margin-top:0">${T.size_unsure}</div>
      </div>
      <div class="lbl">${T.qty}</div>
      <div class="qty"><button type="button" data-q="1">+</button><span id="qty">1</span><button type="button" data-q="-1">−</button></div>
      <div class="lbl">${T.your_info}</div>
      <label class="field"><span>${T.name}</span><input class="input" name="name" autocomplete="name" required value="${esc(saved.name || '')}"></label>
      <label class="field"><span>${T.area}</span><select class="input" name="zone_id" required>
        ${zones.map(z => `<option value="${z.id}" ${String(z.id) === String(saved.zone_id) ? 'selected' : ''}>${esc(loc(z, 'name'))}${z.fee ? ` — ${price(z.fee)}` : ''}</option>`).join('')}</select></label>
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
        ${p.old_price ? `<div class="save"><span>${T.you_save}</span><span>${price((p.old_price - p.price) * qty)}</span></div>` : ''}
        ${z.fee ? `<div><span>${T.delivery}</span><span>${price(z.fee)}</span></div>` : ''}
        <div class="t"><span>${T.total}</span><span>${price(sub + z.fee)}</span></div>`;
    };
    const drawSheetSizes = () => {
      const el = $('#sheetSizes', bg); drawSizes(el);
      el.insertAdjacentHTML('beforeend', `<button type="button" class="size wh ${size === WH ? 'on' : ''}" data-s="${WH}">${T.by_weight}</button>`);
      $('#whBox', bg).hidden = size !== WH;
    };
    drawSheetSizes();
    $('#sheetSizes', bg).onclick = e => {
      const b = e.target.closest('.size'); if (!b || b.disabled) return;
      size = b.dataset.s; drawSheetSizes(); drawSizes($('#sizes'));
      if (size === WH) f.weight.focus();
    };
    $('.qty', bg).onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; qty = Math.min(10, Math.max(1, qty + +b.dataset.q)); $('#qty', bg).textContent = qty; drawSum(); };
    f.zone_id.onchange = drawSum;
    drawSum();
    track('InitiateCheckout', { content_ids: [p.code], value: p.price, currency: 'ILS' });

    f.onsubmit = e => {
      e.preventDefault();
      const err = $('#err', bg);
      const show = (m, el) => { err.textContent = m; err.hidden = false; toast(m); (el || err).scrollIntoView({ block: 'center', behavior: 'smooth' }); if (el && el.focus) el.focus({ preventScroll: true }); };
      const c = { name: f.name.value.trim(), zone_id: f.zone_id.value, address: f.address.value.trim(), note: f.note.value.trim() };
      if (!size) return show(T.choose_size_first, $('#sheetSizes', bg));
      const wt = +f.weight.value, ht = +f.height.value;
      if (size === WH && !(wt >= 20 && wt <= 250)) return show(T.enter_weight, f.weight);
      if (size === WH && !(ht >= 100 && ht <= 220)) return show(T.enter_height, f.height);
      if (c.name.length < 2) return show(T.errors.invalid_name, f.name);
      if (c.address.length < 3) return show(T.errors.invalid_address, f.address);
      err.hidden = true;
      const z = zones.find(z => String(z.id) === c.zone_id) || { fee: 0, name_ar: '', name_en: '' };
      const cur = STORE.settings.currency || '₪', en = LANG === 'en', zn = loc(z, 'name');
      const total = p.price * qty + z.fee;
      const lines = [en ? '🤍 *New order*' : '🤍 *طلب جديد*', '',
        `🛍️ *${name}*`,
        en ? `🔖 Piece no.: *${p.code}*` : `🔖 رقم القطعة: *${p.code}*`,
        size === WH
          ? (en ? `📏 Size: not sure — weight ${wt} kg, height ${ht} cm  ·  Qty: ${qty}` : `📏 المقاس: مش متأكدة — الوزن ${wt} كيلو، الطول ${ht} سم  ·  الكمية: ${qty}`)
          : (en ? `📏 Size: ${size}  ·  Qty: ${qty}` : `📏 المقاس: ${size}  ·  الكمية: ${qty}`),
        `💰 ${fmt(p.price * qty)} ${cur}${p.old_price ? (en ? ` (instead of ${fmt(p.old_price * qty)})` : ` (بدل ${fmt(p.old_price * qty)})`) : ''}`,
        `🔗 ${location.origin}/p/${p.slug}`, '',
        ...(z.fee ? [en ? `🚚 Delivery (${zn}): ${fmt(z.fee)} ${cur}` : `🚚 التوصيل (${zn}): ${fmt(z.fee)} ${cur}`] : []),
        en ? `✅ *Total: ${fmt(total)} ${cur}*` : `✅ *المجموع: ${fmt(total)} ${cur}*`, '',
        en ? `👤 Name: ${c.name}` : `👤 الاسم: ${c.name}`,
        en ? `📍 Address: ${zn} – ${c.address}` : `📍 العنوان: ${zn} – ${c.address}`];
      if (c.note) lines.push(en ? `📝 Note: ${c.note}` : `📝 ملاحظة: ${c.note}`);
      const url = waUrl(lines.join('\n'));
      if (!url) return show(T.errors.default);
      localStorage.setItem('customer', JSON.stringify({ name: c.name, zone_id: c.zone_id, address: c.address }));
      track('Lead', { content_ids: [p.code], value: total, currency: 'ILS' });
      f.innerHTML = `<div class="done">
        <div class="ok"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></div>
        <h2>${T.done_title}</h2><p>${T.done_text}</p>
        <a class="btn wa block" href="${esc(url)}" target="_blank" rel="noopener">${ICONS.wa}${T.send_wa}</a>
      </div>`;
      // Phones: go to WhatsApp in the same tab (popups are often blocked there). Computers: new tab.
      if (matchMedia('(pointer: coarse)').matches) { location.href = url; return; }
      const w = window.open(url, '_blank');
      if (w) w.opener = null; else location.href = url;
    };
  }
})();
