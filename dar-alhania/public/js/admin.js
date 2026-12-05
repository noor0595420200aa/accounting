/* Dar Al-Hania admin panel (Arabic) */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
let CUR = '₪', SETTINGS = {};
const price = n => `${fmt(n)} ${CUR}`;

const ERR = {
  wrong_password: 'كلمة المرور غير صحيحة', password_too_short: 'كلمة المرور لازم تكون 8 أحرف على الأقل',
  name_required: 'الاسم مطلوب', invalid_price: 'السعر غير صحيح', out_of_stock: 'ما في مخزون كافي لإرجاع هذا الطلب',
  invalid_image_type: 'الصور لازم تكون JPG أو PNG أو WEBP', image_too_large: 'الصورة أكبر من 10 ميجا', too_many_requests: 'محاولات كثيرة، جربي بعد شوي',
};
async function api(url, opts = {}) {
  const isForm = opts.body instanceof FormData;
  const res = await fetch('/api/admin' + url, {
    ...opts, headers: opts.body && !isForm ? { 'Content-Type': 'application/json' } : {},
    body: opts.body ? (isForm ? opts.body : JSON.stringify(opts.body)) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && url !== '/login') { showLogin(); throw new Error('unauthorized'); }
  if (!res.ok) throw new Error(ERR[data.error] || 'صار خطأ: ' + (data.error || res.status));
  return data;
}
function toast(msg, bad) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  if (bad) t.style.background = 'var(--bad)';
  document.body.append(t); setTimeout(() => t.remove(), 2800);
}

const STATUS = { new: 'جديد', confirmed: 'مؤكد · قيد التجهيز', shipped: 'مع التوصيل', delivered: 'تم التسليم', cancelled: 'ملغي' };
const BADGES = { '': 'بدون', new: 'جديد', best: 'الأكثر طلباً', sale: 'تخفيض', limited: 'كمية محدودة' };
const ICON = {
  orders: '<svg viewBox="0 0 24 24"><path d="M6 8h12l-1 12H7z"/><path d="M9 8a3 3 0 0 1 6 0"/></svg>',
  products: '<svg viewBox="0 0 24 24"><path d="M12 3l8 4v10l-8 4-8-4V7z"/></svg>',
  cats: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h6"/></svg>',
  zones: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/></svg>',
};

// ------------------------------------------------------------- login
function showLogin() {
  $('#app').innerHTML = `<div class="login"><form id="lf">
    <img src="/img/logo-full-brown.png" alt="دار الهنية">
    <label class="field" style="text-align:start"><span>كلمة المرور</span><input class="input" type="password" name="password" autocomplete="current-password" autofocus required></label>
    <button class="btn dark block">دخول</button><div class="err" id="le" hidden></div></form></div>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    try { const r = await api('/login', { method: 'POST', body: { password: e.target.password.value } }); start(r.must_change); }
    catch (ex) { $('#le').textContent = ex.message; $('#le').hidden = false; }
  };
}

// ------------------------------------------------------------- shell
const VIEWS = { orders: ['الطلبات', () => viewOrders()], products: ['العبايات', () => viewProducts()], cats: ['الأقسام', () => viewCats()], zones: ['التوصيل', () => viewZones()], settings: ['الإعدادات', () => viewSettings()] };
let view = 'orders';

async function start(mustChange) {
  SETTINGS = await api('/settings'); CUR = SETTINGS.currency || '₪';
  $('#app').innerHTML = `<div class="layout">
    <aside class="side"><img src="/img/logo-full-cream.png" alt=""><div class="sub">لوحة التحكم</div>
      <nav class="nav">${Object.entries(VIEWS).map(([k, [t]]) => `<button data-v="${k}">${ICON[k]}${t}${k === 'orders' ? '<span class="cnt" id="newCnt" hidden></span>' : ''}</button>`).join('')}</nav>
      <div class="bottom"><a href="/" target="_blank">↗ فتح الموقع</a><button id="logout">تسجيل الخروج</button></div>
    </aside><main class="main" id="main"></main></div>`;
  $('.nav').onclick = e => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); };
  $('#logout').onclick = async () => { await api('/logout', { method: 'POST' }); showLogin(); };
  go(mustChange ? 'settings' : (location.hash.slice(1) in VIEWS ? location.hash.slice(1) : 'orders'));
  if (mustChange) toast('غيّري كلمة المرور الافتراضية من الإعدادات');
  refreshCount(); setInterval(refreshCount, 60000);
}
async function refreshCount() {
  const s = await api('/stats').catch(() => null); if (!s) return;
  const c = $('#newCnt'); if (!c) return;
  c.textContent = s.new_orders; c.hidden = !s.new_orders;
  document.title = (s.new_orders ? `(${s.new_orders}) ` : '') + 'لوحة التحكم | دار الهنية';
}
function go(v) {
  view = v; history.replaceState(null, '', '#' + v);
  $$('.nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#main').innerHTML = '<div class="spinner"></div>'; scrollTo(0, 0);
  VIEWS[v][1]().catch(e => { if (e.message !== 'unauthorized') $('#main').innerHTML = `<p class="err">${esc(e.message)}</p>`; });
}

// ------------------------------------------------------------- orders
function waPhone(p) {
  let d = String(p).replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = (SETTINGS.country_code || '970') + d.slice(1);
  return d;
}
function customerMsg(o) {
  const en = o.lang === 'en', url = location.origin + '/track?code=' + encodeURIComponent(o.code);
  const T = en ? {
    new: `Hello ${o.name} 🤍 We received your order ${o.code}. Total ${o.total} ${CUR} including delivery. Shall we confirm it?`,
    confirmed: `Hello ${o.name} 🤍 Your order ${o.code} is confirmed and being prepared ✨\nTrack it here: ${url}`,
    shipped: `🚚 Your order ${o.code} is out for delivery and will reach you within 1–3 days.\nTotal to pay: ${o.total} ${CUR}\nTrack: ${url}`,
    delivered: `Thank you ${o.name} 🤍 We hope you love your abaya! We'd love to see a photo or hear your feedback.`,
    cancelled: `Hello ${o.name}, your order ${o.code} has been cancelled. Message us anytime 🤍`,
  } : {
    new: `أهلاً ${o.name} 🤍 وصلنا طلبك رقم ${o.code}، المجموع ${o.total} ${CUR} مع التوصيل. منأكدلك الطلب؟`,
    confirmed: `أهلاً ${o.name} 🤍 تم تأكيد طلبك رقم ${o.code} وهو هلّق قيد التجهيز ✨\nتتبعي طلبك من هون: ${url}`,
    shipped: `🚚 طلبك رقم ${o.code} طلع مع التوصيل وبيوصلك خلال ١–٣ أيام إن شاء الله.\nالمبلغ المطلوب: ${o.total} ${CUR}\nتتبّع الطلب: ${url}`,
    delivered: `شكراً ${o.name} 🤍 إن شاء الله العباية عجبتك! بنحب نشوف صورتك فيها أو نسمع رأيك.`,
    cancelled: `أهلاً ${o.name}، تم إلغاء طلبك رقم ${o.code}. إذا بدك أي إشي إحنا موجودين 🤍`,
  };
  return T[o.status];
}

let orderFilter = 'new', orderQ = '';
async function viewOrders() {
  const [stats, orders] = await Promise.all([api('/stats'), api(`/orders?status=${orderFilter}&q=${encodeURIComponent(orderQ)}`)]);
  $('#main').innerHTML = `
    <div class="top"><h1>الطلبات</h1><input class="input search" id="q" placeholder="🔍 رقم الطلب، الاسم أو الهاتف" value="${esc(orderQ)}"></div>
    <div class="kpis">
      <div class="kpi ${stats.new_orders ? 'warn' : ''}"><small>طلبات جديدة</small><b>${stats.new_orders}</b></div>
      <div class="kpi"><small>مبيعات اليوم</small><b>${price(stats.today.t)}</b><small>${stats.today.n} طلب</small></div>
      <div class="kpi"><small>مبيعات هذا الشهر</small><b>${price(stats.month.t)}</b><small>${stats.month.n} طلب</small></div>
      <div class="kpi ${stats.low_stock.length ? 'warn' : ''}"><small>مقاسات خلصت أو آخر قطعة</small><b>${stats.low_stock.length}</b></div>
    </div>
    ${stats.low_stock.length ? `<div class="panel"><h3>⚠️ تنبيه المخزون</h3><div class="stk">${stats.low_stock.map(l => `<i class="${l.stock ? 'l' : 'z'}">${esc(l.name_ar)} · ${esc(l.size)}: ${l.stock ? 'آخر قطعة' : 'خلص'}</i>`).join('')}</div></div>` : ''}
    <div class="filters">${[['', 'الكل'], ...Object.entries(STATUS)].map(([k, t]) => `<button data-f="${k}" class="${k === orderFilter ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="orders">${orders.length ? orders.map(orderCard).join('') : '<p class="help" style="padding:30px 0">ما في طلبات هون.</p>'}</div>`;
  $('.filters').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { orderFilter = b.dataset.f; viewOrders(); } };
  let t; $('#q').oninput = e => { clearTimeout(t); t = setTimeout(() => { orderQ = e.target.value; viewOrders().then(() => { const q = $('#q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }); }, 350); };
  $('.orders').onchange = async e => {
    const card = e.target.closest('.order'); if (!card) return;
    const id = card.dataset.id;
    try {
      if (e.target.name === 'status') { await api('/orders/' + id, { method: 'PATCH', body: { status: e.target.value } }); toast('تم تحديث الحالة'); refreshCount(); viewOrders(); }
      if (e.target.name === 'note') { await api('/orders/' + id, { method: 'PATCH', body: { admin_note: e.target.value } }); toast('تم حفظ الملاحظة'); }
    } catch (ex) { toast(ex.message, true); viewOrders(); }
  };
  window.__orders = orders;
}
function orderCard(o) {
  const date = new Date(o.created_at.replace(' ', 'T') + 'Z');
  const wa = `https://wa.me/${waPhone(o.phone)}?text=${encodeURIComponent(customerMsg(o))}`;
  return `<div class="order ${o.status === 'new' ? 'is-new' : ''}" data-id="${o.id}">
    <div class="hd"><b dir="ltr">${esc(o.code)}</b><span class="st ${o.status}">${STATUS[o.status]}</span></div>
    <div class="meta">👤 ${esc(o.name)} · <a href="tel:${esc(o.phone)}" dir="ltr">${esc(o.phone)}</a><br>
      📍 ${esc(o.zone_name)} – ${esc(o.address)}<br>
      <small>🕒 ${date.toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' })}${o.lang === 'en' ? ' · EN' : ''}</small></div>
    ${o.note ? `<div class="note">📝 ملاحظة الزبونة: ${esc(o.note)}</div>` : ''}
    ${o.items.map(it => `<div class="oi"><div class="th">${it.img ? `<img src="${esc(it.img)}" alt="" loading="lazy">` : ''}</div>
      <div><b>${esc(it.name)}</b><br><small style="color:var(--muted)">مقاس ${esc(it.size)} × ${it.qty}</small></div><span>${price(it.price * it.qty)}</span></div>`).join('')}
    <div class="tot"><span>المجموع (مع توصيل ${price(o.delivery_fee)})</span><span>${price(o.total)}</span></div>
    <div class="acts">
      <select name="status">${Object.entries(STATUS).map(([k, t]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <a class="btn wa" href="${wa}" target="_blank" rel="noopener">${ICON.wa} رسالة للزبونة</a>
    </div>
    <input class="input" name="note" placeholder="ملاحظة داخلية (ما بتشوفها الزبونة)" value="${esc(o.admin_note)}" style="font-size:13px;padding:8px 12px">
  </div>`;
}

// ------------------------------------------------------------- products
let CATS = [];
async function viewProducts() {
  const [products, cats] = await Promise.all([api('/products'), api('/categories')]);
  CATS = cats;
  $('#main').innerHTML = `
    <div class="top"><h1>العبايات <small style="font-size:14px;color:var(--muted);font-weight:500">(${products.length})</small></h1><button class="btn dark" id="add">+ عباية جديدة</button></div>
    <div class="plist">${products.length ? products.map(p => {
      const cat = cats.find(c => c.id === p.category_id);
      return `<div class="prow ${p.visible ? '' : 'hidden'}" data-id="${p.id}">
        <div class="th">${p.images[0] ? `<img src="${esc(p.images[0].url)}" alt="" loading="lazy">` : ''}</div>
        <div class="nm"><b>${esc(p.name_ar)}</b><small>${price(p.price)}${cat ? ' · ' + esc(cat.name_ar) : ''}${p.visible ? '' : ' · مخفية'}</small>
          <div class="stk">${p.sizes.map(s => `<i class="${s.stock === 0 ? 'z' : s.stock <= 1 ? 'l' : ''}">${esc(s.size)}: ${s.stock}</i>`).join('') || '<i class="z">ما في مقاسات</i>'}</div></div>
        <label class="switch" title="إظهار بالمعرض"><input type="checkbox" ${p.visible ? 'checked' : ''}><span></span></label>
        <button class="btn ghost" data-edit style="padding:8px 14px;font-size:13px">تعديل</button>
      </div>`;
    }).join('') : '<p class="help" style="padding:30px 0">لسا ما في عبايات. اكبسي «عباية جديدة» لتضيفي أول وحدة.</p>'}</div>`;
  $('#add').onclick = () => editProduct(null);
  $('.plist').onclick = e => { const r = e.target.closest('.prow'); if (r && e.target.closest('[data-edit]')) editProduct(products.find(p => p.id == r.dataset.id)); };
  $('.plist').onchange = async e => {
    const r = e.target.closest('.prow'); if (!r || e.target.type !== 'checkbox') return;
    await api(`/products/${r.dataset.id}/visible`, { method: 'PATCH', body: { visible: e.target.checked } });
    r.classList.toggle('hidden', !e.target.checked); toast(e.target.checked ? 'صارت ظاهرة بالمعرض' : 'تم إخفاؤها من المعرض');
  };
}

function editProduct(p) {
  const isNew = !p;
  p = p || { name_ar: '', name_en: '', desc_ar: '', desc_en: '', price: '', category_id: CATS[0]?.id || null, badge: 'new', visible: true, sort: 0, images: [], sizes: [] };
  let images = [...p.images];            // saved: {id,url}
  let pending = [];                      // new files: {file,url}
  let sizes = p.sizes.map(s => ({ ...s }));
  $('#main').innerHTML = `
    <div class="top"><h1>${isNew ? 'إضافة عباية جديدة' : 'تعديل: ' + esc(p.name_ar)}</h1>
      <button class="btn ghost" id="back">→ رجوع</button></div>
    <form id="pf">
    <div class="edit">
      <div>
        <div class="panel"><h3>الصور</h3><p class="help">أول صورة هي اللي بتطلع بالمعرض. الصورة الثانية بتطلع لما تمرري الماوس على العباية.</p>
          <div class="photos" id="photos"></div>
          <input type="file" id="file" accept="image/jpeg,image/png,image/webp" multiple hidden></div>
        <div class="panel"><h3>المقاسات والمخزون</h3><p class="help">اكتبي كم قطعة عندك من كل مقاس. لما يصير 0 بينشطب المقاس بالموقع لحاله.</p>
          <table class="sizes-ed"><tbody id="sizes"></tbody></table>
          <div class="quick" id="quick">${['50', '52', '54', '56', '58', '60', '62', 'Free size'].map(s => `<button type="button" data-s="${s}">+ ${s}</button>`).join('')}</div>
          <button type="button" class="btn ghost" id="addSize" style="padding:8px 14px;font-size:13px">+ مقاس آخر</button>
        </div>
      </div>
      <div class="panel">
        <div class="two" style="display:grid;grid-template-columns:2fr 1fr;gap:10px">
          <label class="field"><span>اسم العباية</span><input class="input" name="name_ar" required value="${esc(p.name_ar)}"></label>
          <label class="field"><span>السعر (${esc(CUR)})</span><input class="input" name="price" type="number" min="0" step="0.5" required value="${esc(p.price)}" dir="ltr"></label>
        </div>
        <label class="field"><span>الوصف</span><textarea class="input" name="desc_ar" rows="5" placeholder="القماش، القصّة، اللون، إذا معها طرحة…">${esc(p.desc_ar)}</textarea></label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <label class="field"><span>القسم</span><select class="input" name="category_id"><option value="">بدون قسم</option>${CATS.map(c => `<option value="${c.id}" ${c.id === p.category_id ? 'selected' : ''}>${esc(c.name_ar)}</option>`).join('')}</select></label>
          <label class="field"><span>شارة</span><select class="input" name="badge">${Object.entries(BADGES).map(([k, t]) => `<option value="${k}" ${k === p.badge ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        </div>
        <details ${p.name_en || p.desc_en ? 'open' : ''} style="margin:4px 0 12px"><summary style="cursor:pointer;font-weight:700;color:var(--brown);margin-bottom:10px">English (للنسخة الإنجليزية من الموقع)</summary>
          <label class="field"><span>Name</span><input class="input" name="name_en" dir="ltr" value="${esc(p.name_en)}"></label>
          <label class="field"><span>Description</span><textarea class="input" name="desc_en" dir="ltr" rows="4">${esc(p.desc_en)}</textarea></label>
        </details>
        <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
          <label style="display:flex;gap:10px;align-items:center;font-weight:700"><span class="switch"><input type="checkbox" name="visible" ${p.visible ? 'checked' : ''}><span></span></span>ظاهرة بالمعرض</label>
          <label style="display:flex;gap:8px;align-items:center;font-size:13px;color:var(--muted)">الترتيب <input class="input" name="sort" type="number" value="${esc(p.sort)}" style="width:80px;padding:8px" dir="ltr"></label>
        </div>
      </div>
    </div>
    <div class="savebar">${isNew ? '' : '<button type="button" class="btn ghost" id="del" style="color:var(--bad);margin-inline-end:auto">حذف العباية</button>'}
      <button class="btn dark" id="save">${isNew ? 'نشر بالمعرض ✓' : 'حفظ التعديلات ✓'}</button></div>
    </form>`;

  const drawPhotos = () => {
    const all = [...images.map(i => ({ ...i, saved: true })), ...pending];
    $('#photos').innerHTML = all.map((im, i) => `<div class="photo ${im.saved ? '' : 'pending'}">
        <img src="${esc(im.url)}" alt="">${i === 0 ? '<span class="first">الرئيسية</span>' : ''}
        <div class="ctl"><button type="button" data-mv="${i}" title="قدّم">→</button><button type="button" class="del" data-rm="${i}" title="حذف">✕</button></div></div>`).join('')
      + `<label class="addphoto" for="file">＋<br>إضافة صور</label>`;
  };
  const drawSizes = () => {
    $('#sizes').innerHTML = sizes.length ? `<tr><td style="font-size:12px;color:var(--muted)">المقاس</td><td style="font-size:12px;color:var(--muted)">الكمية</td><td></td></tr>` + sizes.map((s, i) => `<tr>
      <td><input class="input" data-i="${i}" data-k="size" value="${esc(s.size)}" dir="ltr" style="padding:9px"></td>
      <td><input class="input" data-i="${i}" data-k="stock" type="number" min="0" value="${esc(s.stock)}" dir="ltr" style="padding:9px"></td>
      <td style="width:40px"><button type="button" class="icon-btn" data-rs="${i}" style="color:var(--bad)">✕</button></td></tr>`).join('')
      : '<tr><td class="help">ضيفي المقاسات من الأزرار تحت.</td></tr>';
  };
  drawPhotos(); drawSizes();

  $('#file').onchange = e => {
    for (const f of e.target.files) pending.push({ file: f, url: URL.createObjectURL(f) });
    e.target.value = ''; drawPhotos();
  };
  $('#photos').onclick = async e => {
    const rm = e.target.closest('[data-rm]'), mv = e.target.closest('[data-mv]');
    if (rm) {
      const i = +rm.dataset.rm;
      if (i < images.length) {
        if (!confirm('حذف الصورة؟')) return;
        await api('/images/' + images[i].id, { method: 'DELETE' }); images.splice(i, 1);
      } else pending.splice(i - images.length, 1);
      drawPhotos();
    }
    if (mv) {
      const i = +mv.dataset.mv; if (i === 0) return;
      if (i < images.length) { [images[i - 1], images[i]] = [images[i], images[i - 1]]; await api(`/products/${p.id}/images/order`, { method: 'PUT', body: { ids: images.map(x => x.id) } }); }
      else if (i > images.length) { const j = i - images.length; [pending[j - 1], pending[j]] = [pending[j], pending[j - 1]]; }
      drawPhotos();
    }
  };
  $('#sizes').oninput = e => { const t = e.target; if (t.dataset.k) sizes[t.dataset.i][t.dataset.k] = t.dataset.k === 'stock' ? +t.value : t.value; };
  $('#sizes').onclick = e => { const b = e.target.closest('[data-rs]'); if (b) { sizes.splice(+b.dataset.rs, 1); drawSizes(); } };
  $('#quick').onclick = e => { const b = e.target.closest('[data-s]'); if (b && !sizes.some(s => s.size === b.dataset.s)) { sizes.push({ size: b.dataset.s, stock: 1 }); drawSizes(); } };
  $('#addSize').onclick = () => { sizes.push({ size: '', stock: 1 }); drawSizes(); $$('#sizes input[data-k=size]').pop().focus(); };
  $('#back').onclick = () => go('products');
  if (!isNew) $('#del').onclick = async () => {
    if (!confirm(`متأكدة بدك تحذفي «${p.name_ar}» نهائياً؟\n(إذا بس خلصت، الأفضل تخفيها بدل الحذف)`)) return;
    await api('/products/' + p.id, { method: 'DELETE' }); toast('تم الحذف'); go('products');
  };

  $('#pf').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, btn = $('#save'); btn.disabled = true;
    const body = {
      name_ar: f.name_ar.value, name_en: f.name_en.value, desc_ar: f.desc_ar.value, desc_en: f.desc_en.value,
      price: f.price.value, category_id: f.category_id.value || null, badge: f.badge.value, visible: f.visible.checked, sort: f.sort.value,
      sizes: sizes.filter(s => String(s.size).trim()),
    };
    try {
      const saved = await api(isNew ? '/products' : '/products/' + p.id, { method: isNew ? 'POST' : 'PUT', body });
      if (pending.length) {
        btn.textContent = 'جاري رفع الصور…';
        const fd = new FormData(); pending.forEach(x => fd.append('images', x.file));
        await api(`/products/${saved.id}/images`, { method: 'POST', body: fd });
      }
      toast(isNew ? 'تمت إضافة العباية للمعرض 🤍' : 'تم الحفظ'); go('products');
    } catch (ex) { toast(ex.message, true); btn.disabled = false; btn.textContent = 'حفظ'; }
  };
}

// ------------------------------------------------------------- categories / zones
function simpleTable(title, url, cols, help) {
  return async function render() {
    const rows = await api(url);
    $('#main').innerHTML = `<div class="top"><h1>${title}</h1></div>
      <div class="panel">${help ? `<p class="help">${help}</p>` : ''}
      <table class="simple"><tr>${cols.map(c => `<th>${c.label}</th>`).join('')}<th></th></tr>
      ${[...rows, {}].map(r => `<tr data-id="${r.id || ''}">${cols.map(c => `<td>${c.type === 'bool'
        ? `<label class="switch"><input type="checkbox" name="${c.key}" ${r.id === undefined || r[c.key] ? 'checked' : ''}><span></span></label>`
        : `<input class="input" name="${c.key}" type="${c.type === 'num' ? 'number' : 'text'}" value="${esc(r[c.key] ?? '')}" ${c.dir ? `dir="${c.dir}"` : ''} placeholder="${r.id ? '' : c.ph || ''}" style="padding:9px">`}</td>`).join('')}
        <td style="white-space:nowrap"><button class="btn ${r.id ? 'ghost' : 'dark'}" data-save style="padding:8px 14px;font-size:13px">${r.id ? 'حفظ' : '+ إضافة'}</button>
        ${r.id ? '<button class="icon-btn" data-del style="color:var(--bad);display:inline-grid">✕</button>' : ''}</td></tr>`).join('')}</table></div>`;
    $('#main table').onclick = async e => {
      const tr = e.target.closest('tr'); if (!tr) return;
      const id = tr.dataset.id;
      try {
        if (e.target.closest('[data-save]')) {
          const body = {}; cols.forEach(c => { const i = $(`[name=${c.key}]`, tr); body[c.key] = c.type === 'bool' ? i.checked : i.value; });
          await api(id ? `${url}/${id}` : url, { method: id ? 'PUT' : 'POST', body }); toast('تم الحفظ'); render();
        }
        if (e.target.closest('[data-del]') && confirm('حذف؟')) { await api(`${url}/${id}`, { method: 'DELETE' }); render(); }
      } catch (ex) { toast(ex.message, true); }
    };
  };
}
const viewCats = simpleTable('الأقسام', '/categories', [
  { key: 'name_ar', label: 'الاسم', ph: 'قسم جديد' }, { key: 'name_en', label: 'English', dir: 'ltr' }, { key: 'sort', label: 'الترتيب', type: 'num' }],
  'الأقسام بتطلع كأزرار فوق المعرض (القسم الفاضي ما بيطلع).');
const viewZones = simpleTable('مناطق وأسعار التوصيل', '/zones', [
  { key: 'name_ar', label: 'المنطقة', ph: 'منطقة جديدة' }, { key: 'name_en', label: 'English', dir: 'ltr' },
  { key: 'fee', label: 'سعر التوصيل', type: 'num' }, { key: 'sort', label: 'الترتيب', type: 'num' }, { key: 'active', label: 'مفعّلة', type: 'bool' }],
  'الزبونة بتختار منطقتها وبينضاف سعر التوصيل على المجموع.');

// ------------------------------------------------------------- settings
async function viewSettings() {
  const s = SETTINGS = await api('/settings');
  const F = (k, label, o = {}) => `<label class="field"><span>${label}</span>${o.area
    ? `<textarea class="input" name="${k}" rows="2" ${o.dir ? `dir="${o.dir}"` : ''}>${esc(s[k])}</textarea>`
    : `<input class="input" name="${k}" value="${esc(s[k])}" ${o.dir ? `dir="${o.dir}"` : ''} placeholder="${o.ph || ''}">`}</label>`;
  $('#main').innerHTML = `<div class="top"><h1>الإعدادات</h1></div>
  <form id="sf"><div class="edit">
    <div>
      <div class="panel"><h3>📱 واتساب</h3>
        ${F('whatsapp', 'رقم الواتساب اللي بتوصله الطلبات (مع رمز الدولة)', { dir: 'ltr', ph: '970599123456' })}
        <p class="help">اكتبي الرقم مع رمز الدولة وبدون صفر أو +، مثلاً <code>970599123456</code> أو <code>972599123456</code>.</p>
        ${F('country_code', 'رمز الدولة لأرقام الزبائن', { dir: 'ltr', ph: '970' })}
        <p class="help">لما تكتب الزبونة رقمها مثل 059…، بنحوّله لـ ${esc(s.country_code || '970')}59… حتى يشتغل زر الواتساب.</p>
      </div>
      <div class="panel"><h3>📸 إنستغرام وميتا</h3>
        ${F('instagram', 'رابط حساب الإنستغرام', { dir: 'ltr', ph: 'https://instagram.com/…' })}
        ${F('meta_pixel_id', 'Meta Pixel ID (اختياري)', { dir: 'ltr', ph: '1234567890' })}
        <p class="help">البكسل بيقيس مين دخل الموقع من إعلانات إنستغرام ومين طلب.<br>
          لربط العبايات بمتجر إنستغرام (Instagram Shopping)، حطي هذا الرابط بـ Commerce Manager كـ Data Feed:<br>
          <code>${esc(location.origin)}/feed/meta.csv</code><br>
          وحطي رابط الموقع <code>${esc(location.origin)}</code> بالبايو.</p>
      </div>
    </div>
    <div>
      <div class="panel"><h3>🏠 نصوص الصفحة الرئيسية</h3>
        ${F('announcement_ar', 'الشريط العلوي')}${F('hero_title_ar', 'العنوان')}${F('hero_sub_ar', 'الجملة تحت العنوان', { area: 1 })}
        <details><summary style="cursor:pointer;font-weight:700;color:var(--brown);margin-bottom:10px">English</summary>
          ${F('announcement_en', 'Top bar', { dir: 'ltr' })}${F('hero_title_en', 'Title', { dir: 'ltr' })}${F('hero_sub_en', 'Subtitle', { dir: 'ltr', area: 1 })}</details>
      </div>
      <div class="panel"><h3>⚙️ عام</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${F('currency', 'رمز العملة')}${F('order_prefix', 'بادئة رقم الطلب', { dir: 'ltr' })}</div>
      </div>
    </div>
  </div>
  <div class="savebar"><button class="btn dark">حفظ الإعدادات ✓</button></div></form>
  <form class="panel" id="pw" style="max-width:520px"><h3>🔒 تغيير كلمة المرور</h3>
    <label class="field"><span>كلمة المرور الحالية</span><input class="input" type="password" name="current" autocomplete="current-password" required></label>
    <label class="field"><span>كلمة المرور الجديدة (8 أحرف أو أكثر)</span><input class="input" type="password" name="next" autocomplete="new-password" minlength="8" required></label>
    <button class="btn ghost">تغيير</button></form>`;
  $('#sf').onsubmit = async e => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    try { await api('/settings', { method: 'PUT', body }); SETTINGS = await api('/settings'); CUR = SETTINGS.currency || '₪'; toast('تم حفظ الإعدادات'); viewSettings(); }
    catch (ex) { toast(ex.message, true); }
  };
  $('#pw').onsubmit = async e => {
    e.preventDefault();
    try { await api('/password', { method: 'POST', body: { current: e.target.current.value, next: e.target.next.value } }); e.target.reset(); toast('تم تغيير كلمة المرور'); }
    catch (ex) { toast(ex.message, true); }
  };
}

// ------------------------------------------------------------- boot
api('/me').then(r => start(r.must_change)).catch(e => { if (e.message !== 'unauthorized') showLogin(); });
