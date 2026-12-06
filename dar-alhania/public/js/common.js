/* Shared storefront code: language, store data, header/footer, helpers */
const I18N = {
  ar: {
    credit: 'إنتاج شركة إكسبلور بلس', all: 'الكل',
    cart: 'السلة', add_cart: 'أضيفي للسلة', added_cart: 'انضافت للسلة 🤍', cart_empty: 'السلة فاضية', keep_shopping: 'كمّلي تسوّق',
    cart_title: 'سلّتك', remove: 'حذف', send_cart: 'إرسال الطلب على واتساب', ask: 'اسألي عن هالعباية', ask_msg: 'مرحبا 🤍 بدي أسأل عن',
    search_ph: 'ابحثي برقم القطعة أو الاسم', no_results: 'ما لقينا عباية بهالبحث', size_filter: 'المقاس', just_in: 'وصل حديثاً',
    unsure_size: 'لا أعرف مقاسي', items_word: 'قطع', cart_updated: 'تحدّثت السلة حسب المتوفر', item_gone: 'في قطعة بالسلة صارت خالصة، شلناها', sizes: 'المقاسات', menu: 'القائمة', collection: 'كل العبايات', offers: 'العروض 🔥', videos: 'فيديوهات', pages: 'صفحات',
    piece_no: 'رقم القطعة', off: 'خصم', you_save: 'وفّرتي', size_guide: 'دليل المقاسات', see_piece: 'شوفي القطعة', no_videos: 'رح نضيف فيديوهات قريباً 🤍',
    follow: 'تابعينا', browse: 'تصفّحي', categories: 'الأقسام',
    view_grid: 'شبكة', view_look: 'عرض كبير', view_deck: 'عرض 3D', sort_featured: 'المميّزة', sort_low: 'الأقل سعراً', sort_high: 'الأعلى سعراً', sort_offers: 'العروض أولاً',
    sort_new: 'الأحدث', details: 'شوفي التفاصيل', order_now: 'اطلبي الآن', swipe_hint: 'اسحبي يمين ويسار ←→', sold_out: 'نفدت الكمية', new: 'جديد', best: 'الأكثر طلباً', sale: 'تخفيض', limited: 'كمية محدودة',
    available_sizes: 'المقاسات المتوفرة', pick_size: 'اختاري المقاس', last_piece: 'آخر قطعة', size_hint: 'المقاس المشطوب خالص حالياً.',
    order_wa: 'اطلبي عبر واتساب', choose_size_first: 'اختاري المقاس، أو اكبسي «لا أعرف مقاسي»', size_unsure: 'منختارلك المقاس المناسب حسب وزنك وطولك 🤍', by_weight: '🤍 لا أعرف مقاسي', weight: 'الوزن (كيلو)', height: 'الطول (سم)', enter_weight: 'اكتبي وزنك بالكيلو', enter_height: 'اكتبي طولك بالسنتي', qty: 'الكمية', your_info: 'معلوماتك',
    name: 'الاسم', phone: 'رقم الهاتف / واتساب', area: 'المنطقة', address: 'العنوان بالتفصيل', note: 'ملاحظة', optional: '(اختياري)',
    note_ph: 'مثلاً: مستعجلة على الاستلام', address_ph: 'المدينة، الحي، الشارع', subtotal: 'سعر العباية', delivery: 'التوصيل', total: 'المجموع',
    confirm: 'إرسال الطلب على واتساب', sending: 'جاري الإرسال…', done_title: 'تقريباً خلصنا 🤍', done_text: 'انفتح واتساب برسالة جاهزة فيها كل تفاصيل طلبك، بس اكبسي إرسال. إذا ما انفتح اكبسي الزر تحت.',
    last_step: '⬅ خطوة أخيرة: اكبسي الزر وأرسلي الرسالة على واتساب حتى يوصلنا طلبك.', send_wa: 'إرسال الطلب على واتساب',
    home: 'الرئيسية', instagram: 'إنستغرام', whatsapp: 'واتساب', rights: 'جميع الحقوق محفوظة',
    product_missing: 'هالعباية مش متوفرة حالياً.', back_home: 'رجوع للمعرض', no_products: 'رح نضيف العبايات قريباً 🤍',
    errors: { invalid_name: 'اكتبي الاسم', invalid_phone: 'رقم الهاتف غير صحيح', invalid_address: 'اكتبي العنوان', invalid_zone: 'اختاري المنطقة',
      out_of_stock: 'للأسف هالمقاس خلص هلّق، اختاري مقاس ثاني', invalid_size: 'اختاري المقاس', too_many_requests: 'محاولات كثيرة، جربي بعد شوي', default: 'صار خطأ، جربي مرة ثانية' },
  },
  en: {
    credit: 'Made by Explor Plus', all: 'All',
    cart: 'Bag', add_cart: 'Add to bag', added_cart: 'Added to your bag 🤍', cart_empty: 'Your bag is empty', keep_shopping: 'Keep shopping',
    cart_title: 'Your bag', remove: 'Remove', send_cart: 'Send order on WhatsApp', ask: 'Ask about this abaya', ask_msg: 'Hello 🤍 I would like to ask about',
    search_ph: 'Search by piece number or name', no_results: 'No abaya matches your search', size_filter: 'Size', just_in: 'Just in',
    unsure_size: 'I don’t know my size', items_word: 'pieces', cart_updated: 'Your bag was updated', item_gone: 'An item in your bag sold out and was removed', sizes: 'Sizes', menu: 'Menu', collection: 'All abayas', offers: 'Offers 🔥', videos: 'Videos', pages: 'Pages',
    piece_no: 'Piece no.', off: 'off', you_save: 'You save', size_guide: 'Size guide', see_piece: 'View piece', no_videos: 'Videos coming soon 🤍',
    follow: 'Follow us', browse: 'Browse', categories: 'Categories',
    view_grid: 'Grid', view_look: 'Lookbook', view_deck: '3D view', sort_featured: 'Featured', sort_low: 'Price: low to high', sort_high: 'Price: high to low', sort_offers: 'Offers first',
    sort_new: 'Newest', details: 'View details', order_now: 'Order now', swipe_hint: 'Swipe left & right ←→', sold_out: 'Sold out', new: 'New', best: 'Best seller', sale: 'Sale', limited: 'Limited',
    available_sizes: 'Available sizes', pick_size: 'Pick your size', last_piece: 'Last one', size_hint: 'Crossed-out sizes are sold out.',
    order_wa: 'Order on WhatsApp', choose_size_first: 'Pick a size, or tap “I don’t know my size”', size_unsure: 'We will pick the right size for you from your weight and height 🤍', by_weight: '🤍 I don’t know my size', weight: 'Weight (kg)', height: 'Height (cm)', enter_weight: 'Enter your weight in kg', enter_height: 'Enter your height in cm', qty: 'Quantity', your_info: 'Your details',
    name: 'Name', phone: 'Phone / WhatsApp', area: 'Area', address: 'Full address', note: 'Note', optional: '(optional)',
    note_ph: 'e.g. I need it urgently', address_ph: 'City, neighbourhood, street', subtotal: 'Abaya', delivery: 'Delivery', total: 'Total',
    confirm: 'Send order on WhatsApp', sending: 'Sending…', done_title: 'Almost done 🤍', done_text: 'WhatsApp opened with a ready message containing your order details, just tap send. If it did not open, tap the button below.',
    last_step: '⬅ Last step: tap the button and send the WhatsApp message so your order reaches us.', send_wa: 'Send order on WhatsApp',
    home: 'Home', instagram: 'Instagram', whatsapp: 'WhatsApp', rights: 'All rights reserved',
    product_missing: 'This abaya is not available right now.', back_home: 'Back to collection', no_products: 'Abayas coming soon 🤍',
    errors: { invalid_name: 'Please enter your name', invalid_phone: 'Invalid phone number', invalid_address: 'Please enter your address', invalid_zone: 'Please choose your area',
      out_of_stock: 'Sorry, this size just sold out. Please choose another', invalid_size: 'Please pick a size', too_many_requests: 'Too many attempts, try again later', default: 'Something went wrong, please try again' },
  },
};

const LANG = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'ar') localStorage.setItem('lang', q);
  return localStorage.getItem('lang') === 'en' ? 'en' : 'ar';
})();
const T = I18N[LANG];
document.documentElement.lang = LANG;
document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const loc = (o, f) => (LANG === 'en' && o[f + '_en']) ? o[f + '_en'] : o[f + '_ar'];
const fmt = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });

let STORE = null;
const price = n => `${fmt(n)} ${STORE?.settings.currency || '₪'}`;

async function api(url, opts = {}) {
  const res = await fetch(url, { headers: opts.body ? { 'Content-Type': 'application/json' } : {}, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || 'default'); e.code = data.error; throw e; }
  return data;
}
const errText = e => T.errors[e.code] || T.errors.default;
function toast(msg) {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t);
  setTimeout(() => t.remove(), 2800);
}
function track(event, data) { if (window.fbq) window.fbq('track', event, data || {}); }

const ICONS = {
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.1.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.8.9c.3.1.4.2.5.3.1.2.1.7-.2 1.2z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 4v10l-8 4-8-4V7z"/><path d="M4 7l8 4 8-4M12 11v10"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12v7h16v-7M12 3v12M8 7l4-4 4 4"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h11M4 17h16"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
  fire: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 21c-4 0-7-2.7-7-6.5 0-3 2-5 3.5-6.5.3 2 1.5 3 2.5 3.5C11 8 12 5 14.5 3c.5 3 4.5 5.5 4.5 11 0 4-3 7-7 7z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg>',
  page: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 11l8-7 8 7v9H4z"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

function waUrl(text = '') {
  const n = (STORE?.settings.whatsapp || '').replace(/\D/g, '');
  return n ? `https://wa.me/${n}${text ? '?text=' + encodeURIComponent(text) : ''}` : null;
}

function switchLang() {
  localStorage.setItem('lang', LANG === 'ar' ? 'en' : 'ar');
  const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u;
}

function priceHtml(p) {
  return `<span class="prices"><span class="now ${p.old_price ? 'sale' : ''}">${price(p.price)}</span>${p.old_price ? `<s>${price(p.old_price)}</s>` : ''}</span>`;
}

function renderChrome({ back = false } = {}) {
  const s = STORE.settings;
  const ann = loc(s, 'announcement');
  const langLabel = LANG === 'ar' ? 'EN' : 'ع';
  $('#hdr').outerHTML = `
    ${ann ? `<div class="announce">${esc(ann)}</div>` : ''}
    <header class="hdr" id="hdr"><div class="hdr-in">
      <div class="side">
        <button class="icon-btn" id="menuBtn" aria-label="${T.menu}">${ICONS.menu}</button>
        ${back ? `<a class="icon-btn" href="/#collection" aria-label="${T.home}" style="${LANG === 'en' ? 'transform:scaleX(-1)' : ''}">${ICONS.back}</a>` : ''}
      </div>
      <a class="logo" href="/" aria-label="${esc(loc(s, 'store_name'))}"><img src="/img/logo-mark-brown.png" alt="${esc(loc(s, 'store_name'))}" width="58" height="44"></a>
      <div class="side end">
        <button class="icon-btn cart-btn" id="cartBtn" aria-label="${T.cart}">${ICONS.bag}<i id="cartCount" hidden></i></button>
        <button class="lang-btn" id="langBtn">${langLabel}</button>
      </div>
    </div></header>`;
  $('#langBtn').onclick = switchLang;
  $('#cartBtn').onclick = () => openCart();
  updateCartCount();
  addEventListener('scroll', () => $('.hdr').classList.toggle('scrolled', scrollY > 10), { passive: true });

  // side menu
  const cats = STORE.categories.map(c => `<a class="lnk" href="/?c=${c.id}#collection">${ICONS.grid}${esc(loc(c, 'name'))}</a>`).join('');
  const pages = STORE.pages.map(p => `<a class="lnk" href="/page/${encodeURIComponent(p.slug)}">${ICONS.page}${esc(loc(p, 'title'))}</a>`).join('');
  document.body.insertAdjacentHTML('beforeend', `
    <div class="drawer-bg" id="drawerBg"></div>
    <aside class="drawer" id="drawer" aria-label="${T.menu}">
      <div class="top"><img src="/img/logo-full-cream.png" alt=""><button class="icon-btn" id="drawerX" aria-label="close">${ICONS.close}</button></div>
      <a class="lnk" href="/">${ICONS.home}${T.home}</a>
      <a class="lnk" href="/#collection">${ICONS.grid}${T.collection}</a>
      ${STORE.has_sale ? `<a class="lnk" href="/?c=sale#collection">${ICONS.fire}${T.offers}</a>` : ''}
      ${STORE.has_videos ? `<a class="lnk" href="/videos">${ICONS.play}${T.videos}</a>` : ''}
      ${cats ? `<h4>${T.categories}</h4>${cats}` : ''}
      ${pages ? `<h4>${T.pages}</h4>${pages}` : ''}
      <a class="lnk" href="#" id="drawerLang">${ICONS.globe}${LANG === 'ar' ? 'English' : 'العربية'}</a>
      <div class="social">
        ${s.instagram ? `<a class="lnk" href="${esc(s.instagram)}" target="_blank" rel="noopener">${ICONS.ig}</a>` : ''}
        ${waUrl() ? `<a class="lnk" href="${waUrl()}" target="_blank" rel="noopener">${ICONS.wa}</a>` : ''}
      </div>
    </aside>
    <div class="floats" id="floats">
      ${s.instagram ? `<a class="igfab" href="${esc(s.instagram)}" target="_blank" rel="noopener" aria-label="${T.instagram}">
        <svg viewBox="0 0 24 24" stroke-width="2"><defs><linearGradient id="igg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f9a13a"/><stop offset=".5" stop-color="#e1306c"/><stop offset="1" stop-color="#833ab4"/></linearGradient></defs>
        <rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/></svg></a>` : ''}
      ${waUrl() ? `<a class="fab" href="${waUrl()}" target="_blank" rel="noopener" aria-label="${T.whatsapp}">${ICONS.wa}</a>` : ''}
    </div>`);
  const open = o => { $('#drawer').classList.toggle('open', o); $('#drawerBg').classList.toggle('open', o); document.body.style.overflow = o ? 'hidden' : ''; };
  $('#menuBtn').onclick = () => open(true);
  $('#drawerX').onclick = $('#drawerBg').onclick = () => open(false);
  $('#drawer').addEventListener('click', e => { if (e.target.closest('a.lnk') && e.target.closest('a').getAttribute('href').startsWith('/')) open(false); });
  $('#drawerLang').onclick = e => { e.preventDefault(); switchLang(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });

  const ftr = $('#ftr');
  if (ftr) ftr.outerHTML = `<footer>
      <img src="/img/logo-full-cream.png" alt="" width="107" height="90">
      <nav><a href="/">${T.home}</a>
        ${STORE.has_videos ? `<a href="/videos">${T.videos}</a>` : ''}
        ${STORE.pages.map(p => `<a href="/page/${encodeURIComponent(p.slug)}">${esc(loc(p, 'title'))}</a>`).join('')}
        ${s.instagram ? `<a href="${esc(s.instagram)}" target="_blank" rel="noopener">${T.instagram}</a>` : ''}</nav>
      <small>© ${new Date().getFullYear()} ${esc(loc(s, 'store_name'))} · ${T.rights}</small>
      <a class="credit" href="https://instagram.com/explor.ps" target="_blank" rel="noopener">${ICONS.ig}${T.credit} <b>@explor.ps</b></a></footer>`;
}

// 3D reveal-on-scroll + pointer tilt for product cards
function animateCards(root) {
  const cards = [...root.querySelectorAll('.card')];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -40px' });
  cards.forEach((c, i) => { c.classList.add('reveal'); c.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(c); });
  if (!matchMedia('(hover: hover)').matches) return;
  cards.forEach(c => {
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transitionDelay = '0ms';
      c.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(10px)`;
    });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  });
}

function countText(n) {
  if (LANG === 'en') return `${n} ${n === 1 ? 'abaya' : 'abayas'}`;
  return n === 1 ? 'عباية وحدة' : n === 2 ? 'عبايتين' : n <= 10 ? `${n} عبايات` : `${n} عباية`;
}

async function loadStore() {
  STORE = await api('/api/store');
  return STORE;
}


// ------------------------------------------------------------------ cart + WhatsApp order
const WH = '__wh';                       // "I don't know my size" (weight & height instead)
const CART_KEY = 'cart';
const getCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } };
const saveCart = c => { localStorage.setItem(CART_KEY, JSON.stringify(c)); updateCartCount(); };
function updateCartCount() {
  const el = document.getElementById('cartCount'); if (!el) return;
  const n = getCart().reduce((a, i) => a + i.qty, 0);
  el.textContent = n; el.hidden = !n;
}
function addToCart(p, size, qty = 1) {
  const c = getCart();
  const hit = c.find(i => i.slug === p.slug && i.size === size);
  if (hit) hit.qty = Math.min(10, hit.qty + qty);
  else c.push({ slug: p.slug, code: p.code, name_ar: p.name_ar, name_en: p.name_en, image: p.images[0] || '', price: p.price, old_price: p.old_price, size, qty });
  saveCart(c);
  const b = document.getElementById('cartBtn');
  if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
}
const sizeLabel = s => s === WH ? T.unsure_size : s;
function askUrl(p) {
  return waUrl(`${T.ask_msg} ${loc(p, 'name')} #${p.code}\n${location.origin}/p/${p.slug}`);
}

// The WhatsApp message for one or more pieces
function orderMessage(items, c, zone, wh) {
  const cur = STORE.settings.currency || '₪', en = LANG === 'en', zn = loc(zone, 'name'), many = items.length > 1;
  const sub = items.reduce((a, i) => a + i.price * i.qty, 0), total = sub + (zone.fee || 0);
  const L = [en ? '🤍 *New order*' : '🤍 *طلب جديد*', ''];
  items.forEach((i, n) => {
    L.push(`${many ? `${n + 1}) ` : ''}🛍️ *${loc(i, 'name')}*`);
    L.push(en ? `🔖 Piece no.: *${i.code}*` : `🔖 رقم القطعة: *${i.code}*`);
    const sz = i.size === WH ? (en ? 'not sure (weight & height below)' : 'مش متأكدة (الوزن والطول تحت)') : i.size;
    L.push(en ? `📏 Size: ${sz}  ·  Qty: ${i.qty}` : `📏 المقاس: ${sz}  ·  الكمية: ${i.qty}`);
    L.push(`💰 ${fmt(i.price * i.qty)} ${cur}${i.old_price ? (en ? ` (instead of ${fmt(i.old_price * i.qty)})` : ` (بدل ${fmt(i.old_price * i.qty)})`) : ''}`);
    L.push(`🔗 ${location.origin}/p/${i.slug}`, '');
  });
  if (wh) L.push(en ? `⚖️ Weight: ${wh.w} kg  ·  Height: ${wh.h} cm` : `⚖️ الوزن: ${wh.w} كيلو  ·  الطول: ${wh.h} سم`, '');
  if (zone.fee) L.push(en ? `🚚 Delivery (${zn}): ${fmt(zone.fee)} ${cur}` : `🚚 التوصيل (${zn}): ${fmt(zone.fee)} ${cur}`);
  L.push(en ? `✅ *Total: ${fmt(total)} ${cur}*` : `✅ *المجموع: ${fmt(total)} ${cur}*`, '');
  L.push(en ? `👤 Name: ${c.name}` : `👤 الاسم: ${c.name}`);
  L.push(en ? `📍 Address: ${zn} – ${c.address}` : `📍 العنوان: ${zn} – ${c.address}`);
  if (c.note) L.push(en ? `📝 Note: ${c.note}` : `📝 ملاحظة: ${c.note}`);
  return { text: L.join('\n'), total };
}

// Customer form shared by the quick order and the bag: name, area, address, note (+ weight & height when needed)
function customerFields({ needWH }) {
  const saved = JSON.parse(localStorage.getItem('customer') || '{}');
  return `
    <div class="wh-box" id="whBox" ${needWH ? '' : 'hidden'}>
      <div class="two">
        <label class="field"><span>${T.weight}</span><input class="input" name="weight" type="number" inputmode="decimal" min="20" max="250" dir="ltr" placeholder="60" value="${esc(saved.w || '')}"></label>
        <label class="field"><span>${T.height}</span><input class="input" name="height" type="number" inputmode="decimal" min="100" max="220" dir="ltr" placeholder="160" value="${esc(saved.h || '')}"></label>
      </div>
      <div class="hint" style="margin-top:0">${T.size_unsure}</div>
    </div>
    <div class="lbl">${T.your_info}</div>
    <label class="field"><span>${T.name}</span><input class="input" name="name" autocomplete="name" required value="${esc(saved.name || '')}"></label>
    <label class="field"><span>${T.area}</span><select class="input" name="zone_id" required>
      ${STORE.zones.map(z => `<option value="${z.id}" ${String(z.id) === String(saved.zone_id) ? 'selected' : ''}>${esc(loc(z, 'name'))}${z.fee ? ` — ${price(z.fee)}` : ''}</option>`).join('')}</select></label>
    <label class="field"><span>${T.address}</span><input class="input" name="address" autocomplete="street-address" placeholder="${T.address_ph}" required value="${esc(saved.address || '')}"></label>
    <label class="field"><span>${T.note} <small>${T.optional}</small></span><textarea class="input" name="note" rows="2" placeholder="${T.note_ph}"></textarea></label>
    <div class="sum" id="sum"></div>
    <div class="err" id="err" hidden></div>`;
}
const zoneOf = f => STORE.zones.find(z => String(z.id) === f.zone_id.value) || { fee: 0, name_ar: '', name_en: '' };
function drawSummary(f, items) {
  const z = zoneOf(f), sub = items.reduce((a, i) => a + i.price * i.qty, 0), n = items.reduce((a, i) => a + i.qty, 0);
  const save = items.reduce((a, i) => a + (i.old_price ? (i.old_price - i.price) * i.qty : 0), 0);
  $('#sum', f).innerHTML = `<div><span>${items.length > 1 ? `${n} ${T.items_word}` : `${T.subtotal} × ${n}`}</span><span>${price(sub)}</span></div>
    ${save ? `<div class="save"><span>${T.you_save}</span><span>${price(save)}</span></div>` : ''}
    ${z.fee ? `<div><span>${T.delivery}</span><span>${price(z.fee)}</span></div>` : ''}
    <div class="t"><span>${T.total}</span><span>${price(sub + z.fee)}</span></div>`;
}
// Validate, build the message and go to WhatsApp. Returns false when something is missing.
function submitOrder(f, items, { onSent } = {}) {
  const err = $('#err', f);
  const show = (m, el) => { err.textContent = m; err.hidden = false; toast(m); (el || err).scrollIntoView({ block: 'center', behavior: 'smooth' }); if (el && el.focus) el.focus({ preventScroll: true }); return false; };
  const c = { name: f.name.value.trim(), zone_id: f.zone_id.value, address: f.address.value.trim(), note: f.note.value.trim() };
  let wh = null;
  if (items.some(i => i.size === WH)) {
    wh = { w: +f.weight.value, h: +f.height.value };
    if (!(wh.w >= 20 && wh.w <= 250)) return show(T.enter_weight, f.weight);
    if (!(wh.h >= 100 && wh.h <= 220)) return show(T.enter_height, f.height);
  }
  if (c.name.length < 2) return show(T.errors.invalid_name, f.name);
  if (c.address.length < 3) return show(T.errors.invalid_address, f.address);
  err.hidden = true;
  const { text, total } = orderMessage(items, c, zoneOf(f), wh);
  const url = waUrl(text);
  if (!url) return show(T.errors.default);
  localStorage.setItem('customer', JSON.stringify({ name: c.name, zone_id: c.zone_id, address: c.address, ...(wh ? { w: wh.w, h: wh.h } : {}) }));
  track('Lead', { content_ids: items.map(i => i.code), value: total, currency: 'ILS' });
  if (onSent) onSent();
  f.innerHTML = `<div class="done">
    <div class="ok"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></div>
    <h2>${T.done_title}</h2><p>${T.done_text}</p>
    <a class="btn wa block" href="${esc(url)}" target="_blank" rel="noopener">${ICONS.wa}${T.send_wa}</a>
  </div>`;
  // Phones: go to WhatsApp in the same tab (popups are often blocked there). Computers: new tab.
  if (matchMedia('(pointer: coarse)').matches) { location.href = url; return true; }
  const w = window.open(url, '_blank');
  if (w) w.opener = null; else location.href = url;
  return true;
}
function openSheetShell(html) {
  const bg = document.createElement('div');
  bg.className = 'sheet-bg';
  bg.innerHTML = `<form class="sheet" novalidate><div class="grab"></div>${html}</form>`;
  document.body.append(bg);
  document.body.style.overflow = 'hidden';
  const close = () => { bg.remove(); document.body.style.overflow = ''; };
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('.x')) close(); });
  return { bg, f: $('form', bg), close };
}

async function openCart() {
  const { f, close } = openSheetShell('<div class="spinner"></div>');
  // refresh prices and availability
  let cart = getCart();
  try {
    const live = await api('/api/products');
    const before = JSON.stringify(cart);
    let gone = false;
    cart = cart.filter(i => {
      const p = live.find(x => x.slug === i.slug);
      if (!p || p.sold_out || (i.size !== WH && !p.sizes.some(s => s.size === i.size && s.available))) { gone = true; return false; }
      Object.assign(i, { price: p.price, old_price: p.old_price, name_ar: p.name_ar, name_en: p.name_en, image: p.images[0] || i.image, code: p.code });
      return true;
    });
    if (JSON.stringify(cart) !== before) { saveCart(cart); toast(gone ? T.item_gone : T.cart_updated); }
  } catch { /* offline: keep what we have */ }
  const draw = () => {
    cart = getCart();
    if (!cart.length) {
      f.innerHTML = `<div class="grab"></div><div class="cart-head"><h2>${T.cart_title}</h2><button type="button" class="icon-btn x" aria-label="close">${ICONS.close}</button></div>
        <div class="empty" style="padding:30px 0"><p>${T.cart_empty}</p><br><a class="btn dark" href="/#collection">${T.keep_shopping}</a></div>`;
      $('.empty a', f).onclick = close;
      return;
    }
    f.innerHTML = `<div class="grab"></div><div class="cart-head"><h2>${T.cart_title}</h2><button type="button" class="icon-btn x" aria-label="close">${ICONS.close}</button></div>
      <div class="cart-items">${cart.map((i, n) => `<div class="ci" data-n="${n}">
        <a class="th" href="/p/${encodeURIComponent(i.slug)}">${i.image ? `<img src="${esc(i.image)}" alt="">` : ''}</a>
        <div class="ci-b"><b>${esc(loc(i, 'name'))}</b><small><bdi>#${esc(i.code)}</bdi> · ${esc(sizeLabel(i.size))}</small>${priceHtml(i)}</div>
        <div class="ci-a"><div class="qty sm"><button type="button" data-q="1">+</button><span>${i.qty}</span><button type="button" data-q="-1">−</button></div>
          <button type="button" class="ci-rm" data-rm>${T.remove}</button></div></div>`).join('')}</div>
      ${customerFields({ needWH: cart.some(i => i.size === WH) })}
      <button class="btn wa block" id="submit">${ICONS.wa}${T.send_cart}</button>
      <button type="button" class="btn ghost block" id="more" style="margin-top:10px">${T.keep_shopping}</button>`;
    drawSummary(f, cart);
    f.zone_id.onchange = () => drawSummary(f, cart);
    $('#more', f).onclick = close;
    $('.cart-items', f).onclick = e => {
      const row = e.target.closest('.ci'); if (!row) return;
      const c = getCart(), i = c[+row.dataset.n];
      const q = e.target.closest('[data-q]');
      if (q) i.qty = Math.min(10, Math.max(1, i.qty + +q.dataset.q));
      else if (e.target.closest('[data-rm]')) c.splice(+row.dataset.n, 1);
      else return;
      // keep what was typed
      const keep = { name: f.name.value, zone_id: f.zone_id.value, address: f.address.value, note: f.note.value, w: f.weight.value, h: f.height.value };
      saveCart(c); draw();
      if (f.name) { f.name.value = keep.name; f.zone_id.value = keep.zone_id; f.address.value = keep.address; f.note.value = keep.note; f.weight.value = keep.w; f.height.value = keep.h; drawSummary(f, getCart()); }
    };
  };
  draw();
  f.onsubmit = e => { e.preventDefault(); const c = getCart(); if (c.length) submitOrder(f, c, { onSent: () => saveCart([]) }); };
  track('InitiateCheckout', { content_ids: cart.map(i => i.code) });
}
