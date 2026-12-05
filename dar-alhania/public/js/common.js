/* Shared storefront code: language, store data, header/footer, helpers */
const I18N = {
  ar: {
    all: 'الكل', sizes: 'المقاسات', menu: 'القائمة', collection: 'كل العبايات', offers: 'العروض 🔥', videos: 'فيديوهات', pages: 'صفحات',
    piece_no: 'رقم القطعة', off: 'خصم', you_save: 'وفّرتي', size_guide: 'دليل المقاسات', see_piece: 'شوفي القطعة', no_videos: 'رح نضيف فيديوهات قريباً 🤍',
    follow: 'تابعينا', browse: 'تصفّحي', categories: 'الأقسام',
    view_grid: 'شبكة', view_look: 'عرض كبير', view_deck: 'عرض 3D', sort_featured: 'المميّزة', sort_low: 'الأقل سعراً', sort_high: 'الأعلى سعراً', sort_offers: 'العروض أولاً',
    sort_new: 'الأحدث', details: 'شوفي التفاصيل', order_now: 'اطلبي الآن', swipe_hint: 'اسحبي يمين ويسار ←→', sold_out: 'نفدت الكمية', new: 'جديد', best: 'الأكثر طلباً', sale: 'تخفيض', limited: 'كمية محدودة',
    available_sizes: 'المقاسات المتوفرة', pick_size: 'اختاري المقاس', last_piece: 'آخر قطعة', size_hint: 'المقاس المشطوب خلصت كميته.',
    order_wa: 'اطلبي عبر واتساب', choose_size_first: 'اختاري المقاس أولاً', qty: 'الكمية', your_info: 'معلوماتك',
    name: 'الاسم', phone: 'رقم الهاتف / واتساب', area: 'المنطقة', address: 'العنوان بالتفصيل', note: 'ملاحظة', optional: '(اختياري)',
    note_ph: 'مثلاً: بدي الطول أقصر 2 سم', address_ph: 'المدينة، الحي، الشارع', subtotal: 'سعر العباية', delivery: 'التوصيل', total: 'المجموع',
    confirm: 'تأكيد الطلب', sending: 'جاري الإرسال…', done_title: 'تم تسجيل طلبك 🤍', done_text: 'هذا رقم طلبك، احتفظي فيه لتتبّع الطلب.',
    last_step: '⬅ خطوة أخيرة: اكبسي الزر وأرسلي الرسالة على واتساب حتى يوصلنا طلبك.', send_wa: 'إرسال الطلب على واتساب',
    track_order: 'تتبّع طلبي', home: 'الرئيسية', instagram: 'إنستغرام', whatsapp: 'واتساب', rights: 'جميع الحقوق محفوظة',
    track_title: 'تتبّع طلبك', track_sub: 'اكتبي رقم الطلب ورقم الهاتف اللي طلبتي فيه', order_code: 'رقم الطلب', search: 'بحث',
    not_found: 'ما لقينا طلب بهالمعلومات، تأكدي من الرقم والهاتف.', st_new: 'تم استلام الطلب', st_new_d: 'رح نتواصل معك على الواتساب للتأكيد',
    st_confirmed: 'تم تأكيد الطلب', st_confirmed_d: 'طلبك قيد التجهيز', st_shipped: 'طلع مع التوصيل', st_shipped_d: 'بيوصلك خلال ١–٣ أيام',
    st_delivered: 'تم التسليم', st_delivered_d: 'إن شاء الله تلبسيها بالعافية 🤍', st_cancelled: 'تم إلغاء هذا الطلب',
    product_missing: 'هالعباية مش متوفرة حالياً.', back_home: 'رجوع للمعرض', no_products: 'رح نضيف العبايات قريباً 🤍',
    errors: { invalid_name: 'اكتبي الاسم', invalid_phone: 'رقم الهاتف غير صحيح', invalid_address: 'اكتبي العنوان', invalid_zone: 'اختاري المنطقة',
      out_of_stock: 'للأسف هالمقاس خلص هلّق، اختاري مقاس ثاني', invalid_size: 'اختاري المقاس', too_many_requests: 'محاولات كثيرة، جربي بعد شوي', default: 'صار خطأ، جربي مرة ثانية' },
  },
  en: {
    all: 'All', sizes: 'Sizes', menu: 'Menu', collection: 'All abayas', offers: 'Offers 🔥', videos: 'Videos', pages: 'Pages',
    piece_no: 'Piece no.', off: 'off', you_save: 'You save', size_guide: 'Size guide', see_piece: 'View piece', no_videos: 'Videos coming soon 🤍',
    follow: 'Follow us', browse: 'Browse', categories: 'Categories',
    view_grid: 'Grid', view_look: 'Lookbook', view_deck: '3D view', sort_featured: 'Featured', sort_low: 'Price: low to high', sort_high: 'Price: high to low', sort_offers: 'Offers first',
    sort_new: 'Newest', details: 'View details', order_now: 'Order now', swipe_hint: 'Swipe left & right ←→', sold_out: 'Sold out', new: 'New', best: 'Best seller', sale: 'Sale', limited: 'Limited',
    available_sizes: 'Available sizes', pick_size: 'Pick your size', last_piece: 'Last one', size_hint: 'Crossed-out sizes are sold out.',
    order_wa: 'Order on WhatsApp', choose_size_first: 'Please pick a size first', qty: 'Quantity', your_info: 'Your details',
    name: 'Name', phone: 'Phone / WhatsApp', area: 'Area', address: 'Full address', note: 'Note', optional: '(optional)',
    note_ph: 'e.g. make it 2 cm shorter', address_ph: 'City, neighbourhood, street', subtotal: 'Abaya', delivery: 'Delivery', total: 'Total',
    confirm: 'Place order', sending: 'Sending…', done_title: 'Your order is saved 🤍', done_text: 'This is your order number, keep it to track your order.',
    last_step: '⬅ Last step: tap the button and send the WhatsApp message so your order reaches us.', send_wa: 'Send order on WhatsApp',
    track_order: 'Track my order', home: 'Home', instagram: 'Instagram', whatsapp: 'WhatsApp', rights: 'All rights reserved',
    track_title: 'Track your order', track_sub: 'Enter your order number and the phone you ordered with', order_code: 'Order number', search: 'Search',
    not_found: 'No order found with these details. Please check the number and phone.', st_new: 'Order received', st_new_d: 'We will confirm with you on WhatsApp',
    st_confirmed: 'Order confirmed', st_confirmed_d: 'Your order is being prepared', st_shipped: 'Out for delivery', st_shipped_d: 'Arrives within 1–3 days',
    st_delivered: 'Delivered', st_delivered_d: 'Wear it in good health 🤍', st_cancelled: 'This order was cancelled',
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
        <a class="icon-btn" href="/track" aria-label="${T.track_order}" title="${T.track_order}">${ICONS.box}</a>
        <button class="lang-btn" id="langBtn">${langLabel}</button>
      </div>
    </div></header>`;
  $('#langBtn').onclick = switchLang;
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
      <a class="lnk" href="/track">${ICONS.box}${T.track_order}</a>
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
      <nav><a href="/">${T.home}</a><a href="/track">${T.track_order}</a>
        ${STORE.has_videos ? `<a href="/videos">${T.videos}</a>` : ''}
        ${STORE.pages.map(p => `<a href="/page/${encodeURIComponent(p.slug)}">${esc(loc(p, 'title'))}</a>`).join('')}
        ${s.instagram ? `<a href="${esc(s.instagram)}" target="_blank" rel="noopener">${T.instagram}</a>` : ''}</nav>
      <small>© ${new Date().getFullYear()} ${esc(loc(s, 'store_name'))} · ${T.rights}</small></footer>`;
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
