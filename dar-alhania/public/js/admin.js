/* Dar Al-Hania admin panel (Arabic) */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
let CUR = '₪', SETTINGS = {};
const price = n => `${fmt(n)} ${CUR}`;

const ERR = {
  wrong_password: 'كلمة المرور غير صحيحة', password_too_short: 'كلمة المرور لازم تكون 8 أحرف على الأقل',
  name_required: 'الاسم مطلوب', invalid_price: 'السعر غير صحيح',
  invalid_image_type: 'الصور لازم تكون JPG أو PNG أو WEBP', file_too_large: 'الملف كبير كثير (الفيديو حتى 25 ميجا)',
  code_taken: 'رقم القطعة مستخدم لعباية ثانية', invalid_sale_price: 'سعر العرض لازم يكون أقل من السعر الأصلي',
  invalid_video_type: 'الفيديو لازم يكون MP4 أو MOV أو WEBM', video_required: 'اختاري فيديو', too_many_requests: 'محاولات كثيرة، جربي بعد شوي',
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

const BADGES = { '': 'بدون', new: 'جديد', best: 'الأكثر طلباً', sale: 'تخفيض', limited: 'كمية محدودة' };
const ICON = {
  products: '<svg viewBox="0 0 24 24"><path d="M12 3l8 4v10l-8 4-8-4V7z"/></svg>',
  cats: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h6"/></svg>',
  zones: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  videos: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/></svg>',
  pages: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>',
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
const VIEWS = { products: ['العبايات', () => viewProducts()], videos: ['الفيديوهات', () => viewVideos()],
  pages: ['الصفحات', () => viewPages()], cats: ['الأقسام', () => viewCats()], zones: ['التوصيل', () => viewZones()], settings: ['الإعدادات', () => viewSettings()] };
let view = 'products';

async function start(mustChange) {
  SETTINGS = await api('/settings'); CUR = SETTINGS.currency || '₪';
  $('#app').innerHTML = `<div class="layout">
    <aside class="side"><img src="/img/logo-full-cream.png" alt=""><div class="sub">لوحة التحكم</div>
      <nav class="nav">${Object.entries(VIEWS).map(([k, [t]]) => `<button data-v="${k}">${ICON[k]}${t}</button>`).join('')}</nav>
      <div class="bottom"><a href="/" target="_blank">↗ فتح الموقع</a><button id="logout">تسجيل الخروج</button></div>
    </aside><main class="main" id="main"></main></div>`;
  $('.nav').onclick = e => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); };
  $('#logout').onclick = async () => { await api('/logout', { method: 'POST' }); showLogin(); };
  go(mustChange ? 'settings' : (location.hash.slice(1) in VIEWS ? location.hash.slice(1) : 'products'));
  if (mustChange) toast('غيّري كلمة المرور الافتراضية من الإعدادات');
}
function go(v) {
  view = v; history.replaceState(null, '', '#' + v);
  $$('.nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#main').innerHTML = '<div class="spinner"></div>'; scrollTo(0, 0);
  VIEWS[v][1]().catch(e => { if (e.message !== 'unauthorized') $('#main').innerHTML = `<p class="err">${esc(e.message)}</p>`; });
}

// ------------------------------------------------------------- products
// shrink phone photos (often 5–10 MB) to ~1600px JPEG before upload
async function compress(file, max = 1600) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
    return out && (out.size < file.size || !/^image\/(jpeg|png|webp)$/.test(file.type)) ? out : file;
  } catch { return file; }
}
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
        <div class="nm"><b><span dir="ltr" style="color:var(--gold)">#${esc(p.code)}</span> ${esc(p.name_ar)}</b><small>${p.sale_price ? `<span style="color:var(--bad);font-weight:700">عرض ${price(p.sale_price)}</span> <s>${price(p.price)}</s>` : price(p.price)}${cat ? ' · ' + esc(cat.name_ar) : ''}${p.notice_ar ? ` · <b style="color:var(--bad)">${esc(p.notice_ar)}</b>` : ''}${p.visible ? '' : ' · مخفية'}</small>
          <div class="stk">${p.sizes.map(s => `<i class="${s.available ? '' : 'z'}">${esc(s.size)}${s.available ? '' : ' · خالص'}</i>`).join('') || '<i class="z">ما في مقاسات</i>'}</div></div>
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
  p = p || { code: '', sale_price: null, name_ar: '', name_en: '', desc_ar: '', desc_en: '', price: '', category_id: CATS[0]?.id || null, badge: 'new', visible: true, sort: 0, images: [], sizes: [] };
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
          <input type="file" id="file" accept="image/*" multiple hidden></div>
        <div class="panel"><h3>المقاسات</h3><p class="help">اكبسي على المقاس لتضيفيه. كبسة على مقاس موجود بتبدّله بين <b style="color:var(--ok)">متوفر</b> و<b style="color:var(--bad)">خالص</b> (الخالص بينشطب بالموقع).</p>
          <div class="szchips" id="sizes"></div>
          <div class="quick" id="quick">${['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'Free Size'].map(s => `<button type="button" data-s="${s}">+ ${s}</button>`).join('')}</div>
          <button type="button" class="btn ghost" id="addSize" style="padding:8px 14px;font-size:13px">+ مقاس آخر</button>
        </div>
      </div>
      <div class="panel">
        <div style="display:grid;grid-template-columns:1fr 2.4fr;gap:10px">
          <label class="field"><span>رقم القطعة</span><input class="input" name="code" value="${esc(p.code)}" dir="ltr" placeholder="تلقائي"></label>
          <label class="field"><span>اسم العباية</span><input class="input" name="name_ar" required value="${esc(p.name_ar)}"></label>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end">
          <label class="field"><span>السعر الأصلي (${esc(CUR)})</span><input class="input" name="price" type="number" min="0" step="0.5" required value="${esc(p.price)}" dir="ltr"></label>
          <label class="field" style="display:flex;gap:10px;align-items:center;height:46px;margin-bottom:12px"><span class="switch"><input type="checkbox" id="saleOn" ${p.sale_price ? 'checked' : ''}><span></span></span><b style="color:var(--bad)">🔥 عرض على هالعباية</b></label>
        </div>
        <div class="panel" id="saleBox" style="background:#fdf3f0;margin:0 0 12px;padding:12px 14px" ${p.sale_price ? '' : 'hidden'}>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end">
            <label class="field" style="margin:0"><span>السعر بعد العرض (${esc(CUR)})</span><input class="input" name="sale_price" type="number" min="0" step="0.5" value="${esc(p.sale_price ?? '')}" dir="ltr"></label>
            <div id="salePrev" style="font-weight:800;padding-bottom:12px"></div>
          </div>
        </div>
        <label class="field"><span>تنويه <small>(اختياري، بيطلع بلون مميّز تحت السعر)</small></span><input class="input" name="notice_ar" maxlength="80" value="${esc(p.notice_ar || '')}" placeholder="مثلاً: باقي أقل من 3 قطع"></label>
        <div class="quick" id="noticeQuick" style="margin-top:-4px;margin-bottom:14px">${['باقي أقل من 3 قطع', 'آخر قطعتين', 'آخر قطعة', 'كمية محدودة', 'تفصيل حسب الطلب'].map(t => `<button type="button" data-n="${t}">${t}</button>`).join('')}<button type="button" data-n="">✕ بدون تنويه</button></div>
        <label class="field"><span>الوصف</span><textarea class="input" name="desc_ar" rows="5" placeholder="القماش، القصّة، اللون، إذا معها طرحة…">${esc(p.desc_ar)}</textarea></label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <label class="field"><span>القسم</span><select class="input" name="category_id"><option value="">بدون قسم</option>${CATS.map(c => `<option value="${c.id}" ${c.id === p.category_id ? 'selected' : ''}>${esc(c.name_ar)}</option>`).join('')}</select></label>
          <label class="field"><span>شارة</span><select class="input" name="badge">${Object.entries(BADGES).map(([k, t]) => `<option value="${k}" ${k === p.badge ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        </div>
        <details ${p.name_en || p.desc_en ? 'open' : ''} style="margin:4px 0 12px"><summary style="cursor:pointer;font-weight:700;color:var(--brown);margin-bottom:10px">English (للنسخة الإنجليزية من الموقع)</summary>
          <label class="field"><span>Name</span><input class="input" name="name_en" dir="ltr" value="${esc(p.name_en)}"></label>
          <label class="field"><span>Notice</span><input class="input" name="notice_en" dir="ltr" maxlength="80" value="${esc(p.notice_en || '')}" placeholder="e.g. Only a few left"></label>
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
    $('#sizes').innerHTML = sizes.length ? sizes.map((s, i) => `<span class="szc ${s.available ? 'ok' : 'out'}">
      <button type="button" data-tg="${i}"><bdi>${esc(s.size)}</bdi><small>${s.available ? 'متوفر' : 'خالص'}</small></button>
      <button type="button" class="rm" data-rs="${i}" title="شيلي المقاس">✕</button></span>`).join('')
      : '<p class="help">لسا ما في مقاسات، ضيفيها من الأزرار تحت.</p>';
    $$('#quick [data-s]').forEach(b => { b.hidden = sizes.some(s => s.size === b.dataset.s); });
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
  $('#sizes').onclick = e => {
    const tg = e.target.closest('[data-tg]'), rs = e.target.closest('[data-rs]');
    if (tg) { const x = sizes[+tg.dataset.tg]; x.available = !x.available; drawSizes(); }
    if (rs) { sizes.splice(+rs.dataset.rs, 1); drawSizes(); }
  };
  $('#quick').onclick = e => { const b = e.target.closest('[data-s]'); if (b && !sizes.some(s => s.size === b.dataset.s)) { sizes.push({ size: b.dataset.s, available: true }); drawSizes(); } };
  $('#addSize').onclick = () => {
    const v = (prompt('اسم المقاس (مثلاً 52 أو 54 أو Free Size):') || '').trim();
    if (v && !sizes.some(s => s.size === v)) { sizes.push({ size: v, available: true }); drawSizes(); }
  };
  $('#noticeQuick').onclick = e => { const b = e.target.closest('[data-n]'); if (b) $('[name=notice_ar]').value = b.dataset.n; };
  $('#back').onclick = () => go('products');
  const salePrev = () => {
    const o = +$('[name=price]').value, n = +$('[name=sale_price]').value;
    $('#salePrev').innerHTML = o && n && n < o ? `<s style="color:var(--muted)">${price(o)}</s> ← <span style="color:var(--bad)">${price(n)}</span> · خصم ${Math.round((1 - n / o) * 100)}%`
      : n >= o && n ? '<span style="color:var(--bad)">لازم يكون أقل من الأصلي</span>' : '';
  };
  $('#saleOn').onchange = e => { $('#saleBox').hidden = !e.target.checked; if (e.target.checked) $('[name=sale_price]').focus(); };
  $('[name=sale_price]').oninput = $('[name=price]').oninput = salePrev; salePrev();
  if (!isNew) $('#del').onclick = async () => {
    if (!confirm(`متأكدة بدك تحذفي «${p.name_ar}» نهائياً؟\n(إذا بس خلصت، الأفضل تخفيها بدل الحذف)`)) return;
    await api('/products/' + p.id, { method: 'DELETE' }); toast('تم الحذف'); go('products');
  };

  $('#pf').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, btn = $('#save'); btn.disabled = true;
    const body = {
      code: f.code.value, sale_price: $('#saleOn').checked ? f.sale_price.value : '',
      name_ar: f.name_ar.value, name_en: f.name_en.value, desc_ar: f.desc_ar.value, desc_en: f.desc_en.value,
      price: f.price.value, category_id: f.category_id.value || null, notice_ar: f.notice_ar.value, notice_en: f.notice_en.value, badge: f.badge.value, visible: f.visible.checked, sort: f.sort.value,
      sizes,
    };
    try {
      const saved = await api(isNew ? '/products' : '/products/' + p.id, { method: isNew ? 'POST' : 'PUT', body });
      if (pending.length) {
        btn.textContent = 'جاري رفع الصور…';
        for (const [i, x] of pending.entries()) {
          btn.textContent = `جاري رفع الصور… ${i + 1}/${pending.length}`;
          const fd = new FormData(); fd.append('images', await compress(x.file), 'photo.jpg');
          await api(`/products/${saved.id}/images`, { method: 'POST', body: fd });
        }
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

// ------------------------------------------------------------- pages
async function viewPages() {
  const pages = await api('/pages');
  $('#main').innerHTML = `<div class="top"><h1>الصفحات</h1><button class="btn dark" id="addPg">+ صفحة جديدة</button></div>
    <p class="help">الصفحات بتطلع بالقائمة الجانبية (☰) بالموقع وتحت بالفوتر. مثل: دليل المقاسات، التوصيل والاستبدال، من نحن.
      صفحة «دليل المقاسات» إذا كانت ظاهرة، بيطلع رابطها جنب المقاسات بصفحة كل عباية.</p>
    <div class="plist">${pages.map(pg => `<div class="prow ${pg.visible ? '' : 'hidden'}" data-id="${pg.id}">
      <div class="nm"><b>${esc(pg.title_ar)}</b><small>${pg.visible ? 'ظاهرة بالموقع' : 'مخفية — راجعيها وفعّليها'} · <span dir="ltr">/page/${esc(pg.slug)}</span></small></div>
      <button class="btn ghost" data-edit style="padding:8px 14px;font-size:13px">تعديل</button></div>`).join('') || '<p class="help">ما في صفحات.</p>'}</div>`;
  $('#addPg').onclick = () => editPage(null);
  $('.plist').onclick = e => { const r = e.target.closest('.prow'); if (r && e.target.closest('[data-edit]')) editPage(pages.find(x => x.id == r.dataset.id)); };
}
function editPage(pg) {
  const isNew = !pg;
  pg = pg || { title_ar: '', title_en: '', body_ar: '', body_en: '', visible: 1, sort: 0 };
  $('#main').innerHTML = `<div class="top"><h1>${isNew ? 'صفحة جديدة' : esc(pg.title_ar)}</h1><button class="btn ghost" id="back">→ رجوع</button></div>
    <form id="pgf" class="panel" style="max-width:820px">
      <label class="field"><span>العنوان</span><input class="input" name="title_ar" required value="${esc(pg.title_ar)}"></label>
      <label class="field"><span>المحتوى</span><textarea class="input" name="body_ar" rows="12">${esc(pg.body_ar)}</textarea></label>
      <details ${pg.title_en ? 'open' : ''}><summary style="cursor:pointer;font-weight:700;color:var(--brown);margin-bottom:10px">English</summary>
        <label class="field"><span>Title</span><input class="input" name="title_en" dir="ltr" value="${esc(pg.title_en)}"></label>
        <label class="field"><span>Content</span><textarea class="input" name="body_en" dir="ltr" rows="8">${esc(pg.body_en)}</textarea></label></details>
      <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:8px">
        <label style="display:flex;gap:10px;align-items:center;font-weight:700"><span class="switch"><input type="checkbox" name="visible" ${pg.visible ? 'checked' : ''}><span></span></span>ظاهرة بالقائمة</label>
        <label style="display:flex;gap:8px;align-items:center;font-size:13px;color:var(--muted)">الترتيب <input class="input" name="sort" type="number" value="${esc(pg.sort)}" style="width:80px;padding:8px" dir="ltr"></label>
      </div>
      <div class="savebar">${isNew ? '' : '<button type="button" class="btn ghost" id="del" style="color:var(--bad);margin-inline-end:auto">حذف</button>'}<button class="btn dark">حفظ ✓</button></div>
    </form>`;
  $('#back').onclick = () => go('pages');
  if (!isNew) $('#del').onclick = async () => { if (confirm('حذف الصفحة؟')) { await api('/pages/' + pg.id, { method: 'DELETE' }); go('pages'); } };
  $('#pgf').onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    const body = { title_ar: f.title_ar.value, title_en: f.title_en.value, body_ar: f.body_ar.value, body_en: f.body_en.value, visible: f.visible.checked, sort: f.sort.value };
    try { await api(isNew ? '/pages' : '/pages/' + pg.id, { method: isNew ? 'POST' : 'PUT', body }); toast('تم الحفظ'); go('pages'); }
    catch (ex) { toast(ex.message, true); }
  };
}

// ------------------------------------------------------------- videos
async function viewVideos() {
  const [vids, products] = await Promise.all([api('/videos'), api('/products')]);
  const opts = sel => `<option value="">بدون ربط</option>` + products.map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>#${esc(p.code)} ${esc(p.name_ar)}</option>`).join('');
  $('#main').innerHTML = `<div class="top"><h1>الفيديوهات</h1></div>
    <form class="panel" id="vf" style="max-width:820px"><h3>+ فيديو جديد</h3>
      <p class="help">الفيديوهات بتطلع بصفحة «فيديوهات» بالقائمة الجانبية، متل الريلز. الأفضل فيديو طولي (9:16) MP4 <b>حتى 25 ميجا</b> (فيديو 30 ثانية من إنستغرام عادة أقل من هيك).</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <label class="field"><span>الفيديو</span><input class="input" type="file" name="video" accept="video/mp4,video/quicktime,video/webm" required></label>
        <label class="field"><span>العنوان (اختياري)</span><input class="input" name="title_ar" placeholder="مثلاً: عباية سدرة بالحركة"></label>
      </div>
      <label class="field"><span>اربطيه بعباية (بيطلع زر «شوفي القطعة»)</span><select class="input" name="product_id">${opts(null)}</select></label>
      <button class="btn dark" id="up">رفع الفيديو</button>
    </form>
    <div class="orders" id="vl">${vids.map(v => `<div class="order" data-id="${v.id}" style="${v.visible ? '' : 'opacity:.6'}">
      <video src="${esc(v.url)}#t=0.1" preload="metadata" controls playsinline style="width:100%;aspect-ratio:9/12;object-fit:cover;border-radius:12px;background:#000"></video>
      <input class="input" name="title_ar" value="${esc(v.title_ar)}" placeholder="العنوان">
      <select class="input" name="product_id">${opts(v.product_id)}</select>
      <div class="acts" style="justify-content:space-between;align-items:center">
        <label style="display:flex;gap:8px;align-items:center;font-weight:700;font-size:13px"><span class="switch"><input type="checkbox" name="visible" ${v.visible ? 'checked' : ''}><span></span></span>ظاهر</label>
        <span><button class="btn ghost" data-save style="padding:8px 14px;font-size:13px">حفظ</button>
        <button class="btn ghost" data-del style="padding:8px 14px;font-size:13px;color:var(--bad)">حذف</button></span>
      </div></div>`).join('')}</div>`;
  $('#vf').onsubmit = async e => {
    e.preventDefault();
    const file = e.target.video.files[0];
    if (file && file.size > 25 * 1024 * 1024) return toast(`الفيديو ${(file.size / 1048576).toFixed(0)} ميجا، الحد 25 ميجا. قصّريه أو صغّري جودته.`, true);
    const btn = $('#up'); btn.disabled = true; btn.textContent = 'جاري الرفع…';
    try { await api('/videos', { method: 'POST', body: new FormData(e.target) }); toast('تم رفع الفيديو 🎬'); viewVideos(); }
    catch (ex) { toast(ex.message, true); btn.disabled = false; btn.textContent = 'رفع الفيديو'; }
  };
  $('#vl').onclick = async e => {
    const c = e.target.closest('.order'); if (!c) return;
    const v = vids.find(x => x.id == c.dataset.id);
    try {
      if (e.target.closest('[data-save]')) {
        await api('/videos/' + v.id, { method: 'PUT', body: { title_ar: $('[name=title_ar]', c).value, title_en: v.title_en, product_id: $('[name=product_id]', c).value, visible: $('[name=visible]', c).checked, sort: v.sort } });
        toast('تم الحفظ'); viewVideos();
      }
      if (e.target.closest('[data-del]') && confirm('حذف الفيديو؟')) { await api('/videos/' + v.id, { method: 'DELETE' }); viewVideos(); }
    } catch (ex) { toast(ex.message, true); }
  };
}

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
        ${F('whatsapp', 'رقم الواتساب اللي بتوصله الطلبات (مع رمز الدولة)', { dir: 'ltr', ph: '972597206297' })}
        <p class="help">اكتبي الرقم مع رمز الدولة وبدون صفر أو +، مثلاً <code>972597206297</code> أو <code>972599123456</code>.</p>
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
      <div class="panel"><h3>🏠 شاشة الترحيب والنصوص</h3>
        ${F('hero_title_ar', 'العبارة تحت الشعار (شاشة الترحيب)')}${F('hero_sub_ar', 'الجملة الصغيرة تحتها', { area: 1 })}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${F('hero_button_ar', 'نص الزر')}${F('collection_title_ar', 'عنوان قسم العبايات')}</div>
        ${F('announcement_ar', 'الشريط العلوي')}
        <details><summary style="cursor:pointer;font-weight:700;color:var(--brown);margin-bottom:10px">English</summary>
          ${F('announcement_en', 'Top bar', { dir: 'ltr' })}${F('hero_title_en', 'Tagline', { dir: 'ltr' })}${F('hero_sub_en', 'Subtitle', { dir: 'ltr', area: 1 })}${F('hero_button_en', 'Button', { dir: 'ltr' })}${F('collection_title_en', 'Collection title', { dir: 'ltr' })}</details>
      </div>
      <div class="panel"><h3>⚙️ عام</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${F('currency', 'رمز العملة')}${F('currency_code', 'كود العملة', { dir: 'ltr', ph: 'ILS' })}</div>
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
