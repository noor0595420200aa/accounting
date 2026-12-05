const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const { db, UPLOAD_DIR, getSettings, setSetting, getSecret } = require('./db');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const SECRET = getSecret();
const STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '200kb' }));
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ---------------------------------------------------------------- helpers
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const wrap = fn => (req, res, next) => { try { const r = fn(req, res, next); if (r && r.catch) r.catch(next); } catch (e) { next(e); } };
const str = (v, max = 500) => (v == null ? '' : String(v)).trim().slice(0, max);
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : NaN; };
const money = n => Math.round(n * 100) / 100;

function baseUrl(req) {
  return (process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
}
function normalizePhone(p) {
  const s = str(p, 30).replace(/[^\d+]/g, '');
  const digits = s.replace(/\D/g, '');
  return digits.length >= 9 && digits.length <= 15 ? s : '';
}
function slugify(s) {
  return str(s, 80).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function uniqueSlug(base, exceptId = 0) {
  let slug = base || 'abaya-' + crypto.randomBytes(3).toString('hex');
  for (let i = 2; db.prepare('SELECT 1 FROM products WHERE slug = ? AND id != ?').get(slug, exceptId); i++) slug = `${base}-${i}`;
  return slug;
}

function productSizes(id) {
  return db.prepare('SELECT size, stock FROM product_sizes WHERE product_id = ? ORDER BY sort, rowid').all(id);
}
function productImages(id) {
  return db.prepare('SELECT id, file FROM product_images WHERE product_id = ? ORDER BY sort, id').all(id)
    .map(i => ({ id: i.id, url: '/uploads/' + i.file }));
}
// what customers may see: sizes with availability, no exact stock except "last pieces"
const onSale = p => p.sale_price != null && p.sale_price > 0 && p.sale_price < p.price;
const finalPrice = p => onSale(p) ? p.sale_price : p.price;
function publicProduct(p, full = false) {
  const sizes = productSizes(p.id).map(s => ({ size: s.size, available: s.stock > 0, low: s.stock > 0 && s.stock <= 2 }));
  const images = productImages(p.id).map(i => i.url);
  const out = {
    slug: p.slug, code: p.code, name_ar: p.name_ar, name_en: p.name_en, badge: p.badge,
    price: finalPrice(p), old_price: onSale(p) ? p.price : null,
    discount: onSale(p) ? Math.round((1 - p.sale_price / p.price) * 100) : 0,
    category_id: p.category_id, images: full ? images : images.slice(0, 2), sizes,
    sold_out: !sizes.some(s => s.available),
  };
  if (full) { out.desc_ar = p.desc_ar; out.desc_en = p.desc_en; }
  else {
    const cut = t => (t || '').split('\n')[0].slice(0, 140) + ((t || '').length > 140 ? '…' : '');
    out.short_ar = cut(p.desc_ar); out.short_en = cut(p.desc_en);
    out.created_at = p.created_at;
  }
  return out;
}

// ---------------------------------------------------------------- admin auth
const sign = data => crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
function passwordVersion() { return (getSettings().admin_hash || '').slice(-12); }
function makeToken() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 30 * 864e5, v: passwordVersion() })).toString('base64url');
  return payload + '.' + sign(payload);
}
function checkToken(t) {
  if (!t || !t.includes('.')) return false;
  const [payload, sig] = t.split('.');
  const good = sign(payload);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false;
  try { const p = JSON.parse(Buffer.from(payload, 'base64url').toString()); return p.exp > Date.now() && p.v === passwordVersion(); }
  catch { return false; }
}
function cookie(req, name) {
  const m = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : '';
}
function requireAdmin(req, res, next) {
  if (!checkToken(cookie(req, 'dh_admin'))) return res.status(401).json({ error: 'unauthorized' });
  next();
}
if (!getSettings().admin_hash) {
  setSetting('admin_hash', bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'admin123', 10));
  setSetting('admin_must_change', process.env.ADMIN_PASSWORD ? '0' : '1');
}

// simple in-memory rate limiter
const hits = new Map();
function limit(key, max, windowMs) {
  const now = Date.now(), h = hits.get(key) || { n: 0, t: now };
  if (now - h.t > windowMs) { h.n = 0; h.t = now; }
  h.n++; hits.set(key, h);
  if (h.n > max) throw new HttpError(429, 'too_many_requests');
}
setInterval(() => { const now = Date.now(); for (const [k, h] of hits) if (now - h.t > 36e5) hits.delete(k); }, 6e5).unref();

// ---------------------------------------------------------------- WhatsApp message
function orderMessage(order, items, s) {
  const cur = s.currency;
  const en = order.lang === 'en';
  const lines = en
    ? [`Hello ${s.store_name_en} 🤍 I'd like to order:`, `🧾 Order: *${order.code}*`, '']
    : [`مرحباً ${s.store_name_ar} 🤍 بدي أطلب:`, `🧾 رقم الطلب: *${order.code}*`, ''];
  for (const it of items) {
    lines.push(`🛍️ *${it.name}*`);
    if (it.code) lines.push(en ? `🔖 Piece no.: *${it.code}*` : `🔖 رقم القطعة: *${it.code}*`);
    lines.push(en ? `📏 Size: ${it.size}  ·  Qty: ${it.qty}` : `📏 المقاس: ${it.size}  ·  الكمية: ${it.qty}`);
    lines.push(`💰 ${money(it.price * it.qty)} ${cur}`);
    if (it.link) lines.push(`🔗 ${it.link}`);
    lines.push('');
  }
  lines.push(en ? `🚚 Delivery (${order.zone_name}): ${order.delivery_fee} ${cur}` : `🚚 التوصيل (${order.zone_name}): ${order.delivery_fee} ${cur}`);
  lines.push(en ? `✅ *Total: ${order.total} ${cur}*` : `✅ *المجموع: ${order.total} ${cur}*`);
  lines.push('');
  lines.push(en ? `👤 Name: ${order.name}` : `👤 الاسم: ${order.name}`);
  lines.push(en ? `📱 Phone: ${order.phone}` : `📱 الهاتف: ${order.phone}`);
  lines.push(en ? `📍 Address: ${order.zone_name} – ${order.address}` : `📍 العنوان: ${order.zone_name} – ${order.address}`);
  if (order.note) lines.push(en ? `📝 Note: ${order.note}` : `📝 ملاحظة: ${order.note}`);
  return lines.join('\n');
}
const waLink = (number, text) => number ? `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}` : null;

// ================================================================ PUBLIC API
const PUBLIC_SETTINGS = ['store_name_ar', 'store_name_en', 'whatsapp', 'instagram', 'meta_pixel_id', 'currency',
  'announcement_ar', 'announcement_en', 'hero_title_ar', 'hero_title_en', 'hero_sub_ar', 'hero_sub_en',
  'hero_button_ar', 'hero_button_en', 'collection_title_ar', 'collection_title_en'];

app.get('/api/store', (req, res) => {
  const s = getSettings();
  res.json({
    settings: Object.fromEntries(PUBLIC_SETTINGS.map(k => [k, s[k] || ''])),
    categories: db.prepare(`SELECT c.id, c.name_ar, c.name_en FROM categories c
      WHERE EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id AND p.visible = 1) ORDER BY c.sort, c.id`).all(),
    zones: db.prepare('SELECT id, name_ar, name_en, fee FROM zones WHERE active = 1 ORDER BY sort, id').all(),
    pages: db.prepare('SELECT slug, title_ar, title_en FROM pages WHERE visible = 1 ORDER BY sort, id').all(),
    has_videos: !!db.prepare('SELECT 1 FROM videos WHERE visible = 1 LIMIT 1').get(),
    has_sale: !!db.prepare('SELECT 1 FROM products WHERE visible = 1 AND sale_price > 0 AND sale_price < price LIMIT 1').get(),
  });
});

app.get('/api/products', (req, res) => {
  const rows = db.prepare('SELECT * FROM products WHERE visible = 1 ORDER BY sort, id DESC').all();
  res.json(rows.map(p => publicProduct(p)));
});

app.get('/api/products/:slug', wrap((req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE slug = ? AND visible = 1').get(req.params.slug);
  if (!p) throw new HttpError(404, 'not_found');
  res.json(publicProduct(p, true));
}));

const placeOrder = db.transaction((input) => {
  const { product, size, qty, zone } = input;
  const row = db.prepare('SELECT stock FROM product_sizes WHERE product_id = ? AND size = ?').get(product.id, size);
  if (!row) throw new HttpError(400, 'invalid_size');
  if (row.stock < qty) throw new HttpError(409, 'out_of_stock');
  db.prepare('UPDATE product_sizes SET stock = stock - ? WHERE product_id = ? AND size = ?').run(qty, product.id, size);

  const subtotal = money(finalPrice(product) * qty), fee = money(zone.fee);
  const zoneName = input.lang === 'en' && zone.name_en ? zone.name_en : zone.name_ar;
  const info = db.prepare(`INSERT INTO orders (code, name, phone, zone_id, zone_name, address, note, subtotal, delivery_fee, total, lang)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run('tmp-' + crypto.randomUUID(), input.name, input.phone, zone.id, zoneName,
    input.address, input.note, subtotal, fee, money(subtotal + fee), input.lang);
  const code = (getSettings().order_prefix || 'DH-') + (1000 + Number(info.lastInsertRowid));
  db.prepare('UPDATE orders SET code = ? WHERE id = ?').run(code, info.lastInsertRowid);
  const name = input.lang === 'en' && product.name_en ? product.name_en : product.name_ar;
  db.prepare('INSERT INTO order_items (order_id, product_id, code, name, size, qty, price) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(info.lastInsertRowid, product.id, product.code || '', name, size, qty, finalPrice(product));
  return db.prepare('SELECT * FROM orders WHERE id = ?').get(info.lastInsertRowid);
});

app.post('/api/orders', wrap((req, res) => {
  limit('order:' + req.ip, 15, 36e5);
  const b = req.body || {};
  const product = db.prepare('SELECT * FROM products WHERE slug = ? AND visible = 1').get(str(b.slug, 120));
  if (!product) throw new HttpError(404, 'product_not_found');
  const qty = Math.floor(num(b.qty));
  if (!(qty >= 1 && qty <= 10)) throw new HttpError(400, 'invalid_qty');
  const zone = db.prepare('SELECT * FROM zones WHERE id = ? AND active = 1').get(num(b.zone_id));
  if (!zone) throw new HttpError(400, 'invalid_zone');
  const name = str(b.name, 80), phone = normalizePhone(b.phone), address = str(b.address, 300);
  if (name.length < 2) throw new HttpError(400, 'invalid_name');
  if (!phone) throw new HttpError(400, 'invalid_phone');
  if (address.length < 3) throw new HttpError(400, 'invalid_address');

  const lang = b.lang === 'en' ? 'en' : 'ar';
  const order = placeOrder({ product, size: str(b.size, 20), qty, zone, name, phone, address, note: str(b.note, 300), lang });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id)
    .map(it => ({ ...it, link: `${baseUrl(req)}/p/${product.slug}` }));
  const s = getSettings();
  const message = orderMessage(order, items, s);
  res.status(201).json({ code: order.code, total: order.total, message, whatsapp_url: waLink(s.whatsapp, message) });
}));

app.get('/api/pages/:slug', wrap((req, res) => {
  const p = db.prepare('SELECT slug, title_ar, title_en, body_ar, body_en FROM pages WHERE slug = ? AND visible = 1').get(req.params.slug);
  if (!p) throw new HttpError(404, 'not_found');
  res.json(p);
}));
app.get('/api/videos', (req, res) => {
  res.json(db.prepare(`SELECT v.id, v.file, v.title_ar, v.title_en, p.slug, p.code FROM videos v
    LEFT JOIN products p ON p.id = v.product_id AND p.visible = 1 WHERE v.visible = 1 ORDER BY v.sort, v.id DESC`).all()
    .map(v => ({ id: v.id, url: '/uploads/' + v.file, title_ar: v.title_ar, title_en: v.title_en, product: v.slug || null, code: v.code || null })));
});

app.get('/api/track', wrap((req, res) => {
  limit('track:' + req.ip, 30, 6e5);
  const code = str(req.query.code, 30).toUpperCase().replace(/\s/g, '');
  const digits = str(req.query.phone, 30).replace(/\D/g, '');
  const o = db.prepare('SELECT * FROM orders WHERE upper(code) = ?').get(code.startsWith('#') ? code.slice(1) : code);
  // match on the last 7 digits so 059.../+97059... both work
  if (!o || digits.length < 7 || !o.phone.replace(/\D/g, '').endsWith(digits.slice(-7))) throw new HttpError(404, 'not_found');
  res.json({
    code: o.code, status: o.status, created_at: o.created_at, updated_at: o.updated_at,
    subtotal: o.subtotal, delivery_fee: o.delivery_fee, total: o.total, zone_name: o.zone_name,
    items: db.prepare('SELECT code, name, size, qty, price FROM order_items WHERE order_id = ?').all(o.id),
  });
}));

// Meta (Facebook / Instagram Shopping) catalogue feed
app.get('/feed/meta.csv', (req, res) => {
  const s = getSettings(), base = baseUrl(req);
  const q = v => `"${String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
  const rows = [['id', 'title', 'description', 'availability', 'condition', 'price', 'sale_price', 'link', 'image_link', 'additional_image_link', 'brand']];
  for (const p of db.prepare('SELECT * FROM products WHERE visible = 1 ORDER BY sort, id DESC').all()) {
    const imgs = productImages(p.id).map(i => base + i.url);
    if (!imgs.length) continue;
    const inStock = db.prepare('SELECT SUM(stock) n FROM product_sizes WHERE product_id = ?').get(p.id).n > 0;
    rows.push([p.code || p.slug, `${p.name_ar} #${p.code}`, p.desc_ar || p.name_ar, inStock ? 'in stock' : 'out of stock', 'new',
      `${p.price.toFixed(2)} ${s.currency_code || 'ILS'}`, onSale(p) ? `${p.sale_price.toFixed(2)} ${s.currency_code || 'ILS'}` : '', `${base}/p/${p.slug}`, imgs[0], imgs.slice(1, 10).join(','), s.store_name_en]);
  }
  res.type('text/csv; charset=utf-8').send('﻿' + rows.map(r => r.map(q).join(',')).join('\n'));
});

// ================================================================ ADMIN API
const admin = express.Router();

admin.post('/login', wrap(async (req, res) => {
  limit('login:' + req.ip, 10, 9e5);
  const s = getSettings();
  if (!(await bcrypt.compare(str(req.body?.password, 200), s.admin_hash))) throw new HttpError(401, 'wrong_password');
  const secure = req.secure ? '; Secure' : '';
  res.set('Set-Cookie', `dh_admin=${makeToken()}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${30 * 86400}${secure}`);
  res.json({ ok: true, must_change: s.admin_must_change === '1' });
}));
admin.post('/logout', (req, res) => {
  res.set('Set-Cookie', 'dh_admin=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

admin.use(requireAdmin);

admin.get('/me', (req, res) => res.json({ ok: true, must_change: getSettings().admin_must_change === '1' }));

admin.post('/password', wrap(async (req, res) => {
  const s = getSettings();
  if (!(await bcrypt.compare(str(req.body?.current, 200), s.admin_hash))) throw new HttpError(400, 'wrong_password');
  const next = str(req.body?.next, 200);
  if (next.length < 8) throw new HttpError(400, 'password_too_short');
  setSetting('admin_hash', await bcrypt.hash(next, 10));
  setSetting('admin_must_change', '0');
  const secure = req.secure ? '; Secure' : '';
  res.set('Set-Cookie', `dh_admin=${makeToken()}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${30 * 86400}${secure}`);
  res.json({ ok: true });
}));

// ---- dashboard
admin.get('/stats', (req, res) => {
  const one = sql => db.prepare(sql).get();
  res.json({
    new_orders: one(`SELECT COUNT(*) n FROM orders WHERE status = 'new'`).n,
    today: one(`SELECT COUNT(*) n, COALESCE(SUM(total),0) t FROM orders WHERE status != 'cancelled' AND date(created_at,'localtime') = date('now','localtime')`),
    month: one(`SELECT COUNT(*) n, COALESCE(SUM(total),0) t FROM orders WHERE status != 'cancelled' AND strftime('%Y-%m', created_at,'localtime') = strftime('%Y-%m','now','localtime')`),
    low_stock: db.prepare(`SELECT p.id, p.name_ar, s.size, s.stock FROM product_sizes s JOIN products p ON p.id = s.product_id
      WHERE p.visible = 1 AND s.stock <= 1 ORDER BY s.stock, p.name_ar LIMIT 20`).all(),
  });
});

// ---- orders
admin.get('/orders', (req, res) => {
  const where = [], args = [];
  if (STATUSES.includes(req.query.status)) { where.push('o.status = ?'); args.push(req.query.status); }
  const q = str(req.query.q, 60);
  if (q) { where.push('(o.code LIKE ? OR o.name LIKE ? OR o.phone LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q.replace(/\D/g, '') || q}%`); }
  const rows = db.prepare(`SELECT o.* FROM orders o ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY o.id DESC LIMIT 300`).all(...args);
  const items = db.prepare('SELECT oi.*, (SELECT file FROM product_images WHERE product_id = oi.product_id ORDER BY sort, id LIMIT 1) img FROM order_items oi WHERE order_id = ?');
  res.json(rows.map(o => ({ ...o, items: items.all(o.id).map(i => ({ ...i, img: i.img ? '/uploads/' + i.img : null })) })));
});

const changeStatus = db.transaction((order, status) => {
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? AND product_id IS NOT NULL').all(order.id);
  if (status === 'cancelled' && order.status !== 'cancelled') {
    for (const it of items) db.prepare('UPDATE product_sizes SET stock = stock + ? WHERE product_id = ? AND size = ?').run(it.qty, it.product_id, it.size);
  } else if (order.status === 'cancelled' && status !== 'cancelled') {
    for (const it of items) {
      const r = db.prepare('UPDATE product_sizes SET stock = stock - ? WHERE product_id = ? AND size = ? AND stock >= ?').run(it.qty, it.product_id, it.size, it.qty);
      if (!r.changes) throw new HttpError(409, 'out_of_stock');
    }
  }
  db.prepare(`UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(status, order.id);
});

admin.patch('/orders/:id', wrap((req, res) => {
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!o) throw new HttpError(404, 'not_found');
  if (req.body.status !== undefined) {
    if (!STATUSES.includes(req.body.status)) throw new HttpError(400, 'invalid_status');
    if (req.body.status !== o.status) changeStatus(o, req.body.status);
  }
  if (req.body.admin_note !== undefined) db.prepare('UPDATE orders SET admin_note = ? WHERE id = ?').run(str(req.body.admin_note, 500), o.id);
  res.json(db.prepare('SELECT * FROM orders WHERE id = ?').get(o.id));
}));

// ---- products
function adminProduct(p) {
  return { ...p, visible: !!p.visible, images: productImages(p.id), sizes: productSizes(p.id) };
}
admin.get('/products', (req, res) => {
  res.json(db.prepare('SELECT * FROM products ORDER BY sort, id DESC').all().map(adminProduct));
});
admin.get('/products/:id', wrap((req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!p) throw new HttpError(404, 'not_found');
  res.json(adminProduct(p));
}));

function readProduct(b) {
  const p = {
    name_ar: str(b.name_ar, 120), name_en: str(b.name_en, 120),
    desc_ar: str(b.desc_ar, 3000), desc_en: str(b.desc_en, 3000),
    price: money(num(b.price)),
    sale_price: b.sale_price === '' || b.sale_price == null ? null : money(num(b.sale_price)),
    code: str(b.code, 20).replace(/^#/, ''),
    category_id: b.category_id ? num(b.category_id) : null,
    badge: ['', 'new', 'best', 'sale', 'limited'].includes(b.badge) ? b.badge : '',
    visible: b.visible === false || b.visible === 0 ? 0 : 1, sort: Math.floor(num(b.sort)) || 0,
  };
  if (!p.name_ar) throw new HttpError(400, 'name_required');
  if (!(p.price >= 0)) throw new HttpError(400, 'invalid_price');
  if (p.sale_price != null && !(p.sale_price > 0 && p.sale_price < p.price)) throw new HttpError(400, 'invalid_sale_price');
  if (p.category_id && !db.prepare('SELECT 1 FROM categories WHERE id = ?').get(p.category_id)) p.category_id = null;
  const seen = new Set();
  const sizes = (Array.isArray(b.sizes) ? b.sizes : []).map(s => ({ size: str(s.size, 20), stock: Math.max(0, Math.floor(num(s.stock)) || 0) }))
    .filter(s => s.size && !seen.has(s.size) && seen.add(s.size));
  return { p, sizes };
}
function pieceCode(code, exceptId = 0) {
  if (!code) return String((db.prepare("SELECT MAX(CAST(code AS INTEGER)) m FROM products WHERE code GLOB '[0-9]*'").get().m || 100) + 1);
  if (db.prepare('SELECT 1 FROM products WHERE code = ? AND id != ?').get(code, exceptId)) throw new HttpError(409, 'code_taken');
  return code;
}
const saveSizes = (id, sizes) => {
  db.prepare('DELETE FROM product_sizes WHERE product_id = ?').run(id);
  const ins = db.prepare('INSERT INTO product_sizes (product_id, size, stock, sort) VALUES (?, ?, ?, ?)');
  sizes.forEach((s, i) => ins.run(id, s.size, s.stock, i));
};

admin.post('/products', wrap((req, res) => {
  const { p, sizes } = readProduct(req.body || {});
  const id = db.transaction(() => {
    const slug = uniqueSlug(slugify(p.name_en) || slugify(str(req.body.slug, 80)));
    const info = db.prepare(`INSERT INTO products (slug, code, name_ar, name_en, desc_ar, desc_en, price, sale_price, category_id, badge, visible, sort)
      VALUES (@slug, @code, @name_ar, @name_en, @desc_ar, @desc_en, @price, @sale_price, @category_id, @badge, @visible, @sort)`).run({ ...p, slug, code: pieceCode(p.code) });
    saveSizes(info.lastInsertRowid, sizes);
    return info.lastInsertRowid;
  })();
  res.status(201).json(adminProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(id)));
}));

admin.put('/products/:id', wrap((req, res) => {
  const old = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!old) throw new HttpError(404, 'not_found');
  const { p, sizes } = readProduct(req.body || {});
  db.transaction(() => {
    db.prepare(`UPDATE products SET code=@code, name_ar=@name_ar, name_en=@name_en, desc_ar=@desc_ar, desc_en=@desc_en, price=@price,
      sale_price=@sale_price, category_id=@category_id, badge=@badge, visible=@visible, sort=@sort WHERE id=@id`)
      .run({ ...p, code: p.code ? pieceCode(p.code, old.id) : old.code, id: old.id });
    if (Array.isArray(req.body.sizes)) saveSizes(old.id, sizes);
  })();
  res.json(adminProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(old.id)));
}));

admin.patch('/products/:id/visible', wrap((req, res) => {
  const r = db.prepare('UPDATE products SET visible = ? WHERE id = ?').run(req.body.visible ? 1 : 0, req.params.id);
  if (!r.changes) throw new HttpError(404, 'not_found');
  res.json({ ok: true });
}));

admin.delete('/products/:id', wrap((req, res) => {
  const imgs = db.prepare('SELECT file FROM product_images WHERE product_id = ?').all(req.params.id);
  const r = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  if (!r.changes) throw new HttpError(404, 'not_found');
  for (const i of imgs) fs.rm(path.join(UPLOAD_DIR, i.file), { force: true }, () => {});
  res.json({ ok: true });
}));

// ---- images
const IMG_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + IMG_TYPES[file.mimetype]),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => cb(IMG_TYPES[file.mimetype] ? null : new HttpError(400, 'invalid_image_type'), !!IMG_TYPES[file.mimetype]),
});
admin.post('/products/:id/images', upload.array('images', 10), wrap((req, res) => {
  const p = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!p) { for (const f of req.files || []) fs.rm(f.path, { force: true }, () => {}); throw new HttpError(404, 'not_found'); }
  let sort = db.prepare('SELECT COALESCE(MAX(sort), -1) m FROM product_images WHERE product_id = ?').get(p.id).m;
  const ins = db.prepare('INSERT INTO product_images (product_id, file, sort) VALUES (?, ?, ?)');
  for (const f of req.files || []) ins.run(p.id, f.filename, ++sort);
  res.json(productImages(p.id));
}));
admin.put('/products/:id/images/order', wrap((req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number) : [];
  const upd = db.prepare('UPDATE product_images SET sort = ? WHERE id = ? AND product_id = ?');
  db.transaction(() => ids.forEach((id, i) => upd.run(i, id, req.params.id)))();
  res.json(productImages(req.params.id));
}));
admin.delete('/images/:id', wrap((req, res) => {
  const img = db.prepare('SELECT * FROM product_images WHERE id = ?').get(req.params.id);
  if (!img) throw new HttpError(404, 'not_found');
  db.prepare('DELETE FROM product_images WHERE id = ?').run(img.id);
  fs.rm(path.join(UPLOAD_DIR, img.file), { force: true }, () => {});
  res.json({ ok: true });
}));

// ---- categories & zones (same shape)
function simpleCrud(table, fields) {
  const r = express.Router();
  r.get('/', (req, res) => res.json(db.prepare(`SELECT * FROM ${table} ORDER BY sort, id`).all()));
  const read = b => {
    const o = {};
    for (const [f, type] of Object.entries(fields)) o[f] = type === 'num' ? (money(num(b[f])) || 0) : type === 'bool' ? (b[f] === false ? 0 : 1) : str(b[f], 80);
    if (!o.name_ar) throw new HttpError(400, 'name_required');
    return o;
  };
  const cols = Object.keys(fields);
  r.post('/', wrap((req, res) => {
    const o = read(req.body || {});
    const info = db.prepare(`INSERT INTO ${table} (${cols}) VALUES (${cols.map(c => '@' + c)})`).run(o);
    res.status(201).json(db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(info.lastInsertRowid));
  }));
  r.put('/:id', wrap((req, res) => {
    const o = read(req.body || {});
    const info = db.prepare(`UPDATE ${table} SET ${cols.map(c => `${c}=@${c}`)} WHERE id=@id`).run({ ...o, id: req.params.id });
    if (!info.changes) throw new HttpError(404, 'not_found');
    res.json(db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id));
  }));
  r.delete('/:id', wrap((req, res) => {
    db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id);
    res.json({ ok: true });
  }));
  return r;
}
admin.use('/categories', simpleCrud('categories', { name_ar: 'str', name_en: 'str', sort: 'num' }));
admin.use('/zones', simpleCrud('zones', { name_ar: 'str', name_en: 'str', fee: 'num', sort: 'num', active: 'bool' }));

// ---- pages (side menu)
admin.get('/pages', (req, res) => res.json(db.prepare('SELECT * FROM pages ORDER BY sort, id').all()));
function readPage(b) {
  const p = { title_ar: str(b.title_ar, 120), title_en: str(b.title_en, 120), body_ar: str(b.body_ar, 20000), body_en: str(b.body_en, 20000),
    visible: b.visible === false ? 0 : 1, sort: Math.floor(num(b.sort)) || 0 };
  if (!p.title_ar) throw new HttpError(400, 'name_required');
  return p;
}
admin.post('/pages', wrap((req, res) => {
  const p = readPage(req.body || {});
  let slug = slugify(p.title_en) || 'page-' + crypto.randomBytes(3).toString('hex');
  for (let i = 2; db.prepare('SELECT 1 FROM pages WHERE slug = ?').get(slug); i++) slug = `${slugify(p.title_en) || 'page'}-${i}`;
  const info = db.prepare(`INSERT INTO pages (slug, title_ar, title_en, body_ar, body_en, visible, sort)
    VALUES (@slug, @title_ar, @title_en, @body_ar, @body_en, @visible, @sort)`).run({ ...p, slug });
  res.status(201).json(db.prepare('SELECT * FROM pages WHERE id = ?').get(info.lastInsertRowid));
}));
admin.put('/pages/:id', wrap((req, res) => {
  const r = db.prepare(`UPDATE pages SET title_ar=@title_ar, title_en=@title_en, body_ar=@body_ar, body_en=@body_en, visible=@visible, sort=@sort
    WHERE id=@id`).run({ ...readPage(req.body || {}), id: req.params.id });
  if (!r.changes) throw new HttpError(404, 'not_found');
  res.json(db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id));
}));
admin.delete('/pages/:id', (req, res) => { db.prepare('DELETE FROM pages WHERE id = ?').run(req.params.id); res.json({ ok: true }); });

// ---- videos
const VIDEO_TYPES = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov' };
const videoUpload = multer({
  storage: multer.diskStorage({ destination: UPLOAD_DIR, filename: (req, file, cb) => cb(null, 'v-' + crypto.randomBytes(12).toString('hex') + VIDEO_TYPES[file.mimetype]) }),
  limits: { fileSize: 150 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(VIDEO_TYPES[file.mimetype] ? null : new HttpError(400, 'invalid_video_type'), !!VIDEO_TYPES[file.mimetype]),
});
const videoRow = v => ({ ...v, visible: !!v.visible, url: '/uploads/' + v.file });
admin.get('/videos', (req, res) => res.json(db.prepare('SELECT * FROM videos ORDER BY sort, id DESC').all().map(videoRow)));
admin.post('/videos', videoUpload.single('video'), wrap((req, res) => {
  if (!req.file) throw new HttpError(400, 'video_required');
  const b = req.body || {};
  const pid = num(b.product_id);
  const info = db.prepare('INSERT INTO videos (file, title_ar, title_en, product_id) VALUES (?, ?, ?, ?)')
    .run(req.file.filename, str(b.title_ar, 120), str(b.title_en, 120), pid && db.prepare('SELECT 1 FROM products WHERE id = ?').get(pid) ? pid : null);
  res.status(201).json(videoRow(db.prepare('SELECT * FROM videos WHERE id = ?').get(info.lastInsertRowid)));
}));
admin.put('/videos/:id', wrap((req, res) => {
  const b = req.body || {}, pid = num(b.product_id);
  const r = db.prepare('UPDATE videos SET title_ar = ?, title_en = ?, product_id = ?, visible = ?, sort = ? WHERE id = ?')
    .run(str(b.title_ar, 120), str(b.title_en, 120), pid && db.prepare('SELECT 1 FROM products WHERE id = ?').get(pid) ? pid : null,
      b.visible === false ? 0 : 1, Math.floor(num(b.sort)) || 0, req.params.id);
  if (!r.changes) throw new HttpError(404, 'not_found');
  res.json(videoRow(db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id)));
}));
admin.delete('/videos/:id', wrap((req, res) => {
  const v = db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id);
  if (!v) throw new HttpError(404, 'not_found');
  db.prepare('DELETE FROM videos WHERE id = ?').run(v.id);
  fs.rm(path.join(UPLOAD_DIR, v.file), { force: true }, () => {});
  res.json({ ok: true });
}));

// ---- settings
const EDITABLE = ['store_name_ar', 'store_name_en', 'whatsapp', 'instagram', 'meta_pixel_id', 'currency', 'currency_code',
  'announcement_ar', 'announcement_en', 'hero_title_ar', 'hero_title_en', 'hero_sub_ar', 'hero_sub_en', 'order_prefix', 'country_code',
  'hero_button_ar', 'hero_button_en', 'collection_title_ar', 'collection_title_en'];
admin.get('/settings', (req, res) => {
  const s = getSettings();
  res.json(Object.fromEntries(EDITABLE.map(k => [k, s[k] || ''])));
});
admin.put('/settings', wrap((req, res) => {
  const b = req.body || {};
  for (const k of EDITABLE) {
    if (b[k] === undefined) continue;
    let v = str(b[k], 300);
    if (k === 'whatsapp') v = v.replace(/\D/g, '').replace(/^00/, '');
    if (k === 'meta_pixel_id' || k === 'country_code') v = v.replace(/\D/g, '');
    if (k === 'instagram' && v && !/^https?:\/\//.test(v)) v = 'https://instagram.com/' + v.replace(/^@/, '');
    setSetting(k, v);
  }
  res.json({ ok: true });
}));

app.use('/api/admin', admin);

// ================================================================ PAGES
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true }));
app.use(express.static(PUBLIC_DIR, { index: false, maxAge: '1h' }));

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function page(file, meta = {}) {
  return (req, res) => {
    const s = getSettings();
    const title = meta.title ? meta.title(req, s) : `${s.store_name_ar} | ${s.store_name_en}`;
    if (title === null) return res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
    const html = fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8')
      .replace(/{{TITLE}}/g, esc(title))
      .replace(/{{DESC}}/g, esc(meta.desc ? meta.desc(req, s) : s.hero_sub_ar))
      .replace(/{{IMAGE}}/g, esc(baseUrl(req) + (meta.image ? meta.image(req) : '/img/og.png')))
      .replace(/{{URL}}/g, esc(baseUrl(req) + req.originalUrl.split('?')[0]))
      .replace(/{{PIXEL}}/g, s.meta_pixel_id ? `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${s.meta_pixel_id}');fbq('track','PageView');</script>` : '');
    res.type('html').set('Cache-Control', 'no-cache').send(html);
  };
}
const productBySlug = req => db.prepare('SELECT * FROM products WHERE slug = ? AND visible = 1').get(req.params.slug);

app.get('/', page('index.html'));
app.get('/p/:slug', page('product.html', {
  title: (req, s) => { const p = productBySlug(req); return p ? `${p.name_ar} | ${s.store_name_ar}` : null; },
  desc: (req, s) => { const p = productBySlug(req); return p ? (p.desc_ar || s.hero_sub_ar).slice(0, 160) : ''; },
  image: req => { const p = productBySlug(req); const i = p && productImages(p.id)[0]; return i ? i.url : '/img/og.png'; },
}));
app.get('/track', page('track.html'));
app.get('/videos', page('videos.html'));
const pageBySlug = req => db.prepare('SELECT * FROM pages WHERE slug = ? AND visible = 1').get(req.params.slug);
app.get('/page/:slug', page('page.html', {
  title: (req, s) => { const p = pageBySlug(req); return p ? `${p.title_ar} | ${s.store_name_ar}` : null; },
  desc: (req, s) => { const p = pageBySlug(req); return p ? p.body_ar.slice(0, 160) : ''; },
}));
app.get('/admin', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'admin.html')));
app.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\n`));

app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));
app.use((req, res) => res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html')));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'file_too_large' : 'upload_error' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid_json' });
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'server_error' });
});

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => console.log(`Dar Al-Hania store on http://localhost:${port}  (admin: /admin)`));
}
module.exports = app;
