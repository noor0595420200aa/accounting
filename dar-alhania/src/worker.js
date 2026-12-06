/**
 * Dar Al-Hania — abaya catalogue on Cloudflare Workers.
 *  - D1 (env.DB): abayas, sizes, categories, delivery zones, pages, videos, settings
 *  - KV (env.MEDIA): photos and videos
 *  - Static files from /public, bundled into the Worker by scripts/build-static.js
 * Customers browse and send their order on WhatsApp; nothing about orders is stored.
 */

import STATIC from './static.gen.js';

// Serves the bundled /public files (same interface as a Workers static-assets binding).
const DECODED = new Map();
const ASSETS = {
  async fetch(input) {
    const path = decodeURIComponent(new URL(input.url || input).pathname);
    const entry = STATIC[path];
    if (!entry) return new Response('Not found', { status: 404 });
    if (!DECODED.has(path)) DECODED.set(path, Uint8Array.from(atob(entry[1]), c => c.charCodeAt(0)));
    // css/js are linked with ?v=<hash> (scripts/build-static.js), so a versioned URL never changes
    const versioned = new URL(input.url || input).searchParams.has('v');
    const cache = versioned ? 'public, max-age=31536000, immutable' : /^\/(fonts|img)\//.test(path) ? 'public, max-age=604800' : 'no-cache';
    return new Response(DECODED.get(path), { headers: { 'Content-Type': entry[0], 'Cache-Control': cache } });
  },
};

const MAX_IMAGE = 6 * 1024 * 1024;     // photos are compressed in the browser before upload
const MAX_VIDEO = 25 * 1024 * 1024;    // Workers KV value limit
const IMG_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const VIDEO_TYPES = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
const BADGES = ['', 'new', 'best', 'sale', 'limited'];
const PUBLIC_SETTINGS = ['store_name_ar', 'store_name_en', 'whatsapp', 'instagram', 'meta_pixel_id', 'currency',
  'announcement_ar', 'announcement_en', 'hero_title_ar', 'hero_title_en', 'hero_sub_ar', 'hero_sub_en',
  'hero_button_ar', 'hero_button_en', 'collection_title_ar', 'collection_title_en'];
const EDITABLE_SETTINGS = [...PUBLIC_SETTINGS.filter(k => !k.startsWith('store_name')), 'store_name_ar', 'store_name_en', 'currency_code'];

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

// ------------------------------------------------------------------ helpers
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
const str = (v, max = 500) => (v == null ? '' : String(v)).trim().slice(0, max);
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : NaN; };
const money = n => Math.round(n * 100) / 100;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = s => str(s, 80).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const randomHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const b64url = buf => b64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const onSale = p => p.sale_price != null && p.sale_price > 0 && p.sale_price < p.price;
const mediaUrl = key => '/media/' + key;

async function body(req) {
  try { return await req.json(); } catch { throw new HttpError(400, 'invalid_json'); }
}
async function all(db, sql, ...args) { return (await db.prepare(sql).bind(...args).all()).results; }
async function first(db, sql, ...args) { return db.prepare(sql).bind(...args).first(); }
async function run(db, sql, ...args) { return db.prepare(sql).bind(...args).run(); }

async function getSettings(env) {
  return Object.fromEntries((await all(env.DB, 'SELECT key, value FROM settings')).map(r => [r.key, r.value]));
}
async function setSetting(env, k, v) {
  await run(env.DB, 'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', k, String(v));
}

// ------------------------------------------------------------------ products
async function hydrate(env, products, { allImages = false } = {}) {
  if (!products.length) return [];
  const ids = products.map(p => p.id);
  const marks = ids.map(() => '?').join(',');
  const imgs = await all(env.DB, `SELECT id, product_id, key FROM product_images WHERE product_id IN (${marks}) ORDER BY sort, id`, ...ids);
  const sizes = await all(env.DB, `SELECT product_id, size, available FROM product_sizes WHERE product_id IN (${marks}) ORDER BY sort, rowid`, ...ids);
  return products.map(p => ({
    ...p,
    images: imgs.filter(i => i.product_id === p.id).map(i => ({ id: i.id, url: mediaUrl(i.key) })).slice(0, allImages ? 99 : 2),
    sizes: sizes.filter(s => s.product_id === p.id).map(s => ({ size: s.size, available: !!s.available })),
  }));
}
function publicProduct(p, full) {
  const out = {
    slug: p.slug, code: p.code, name_ar: p.name_ar, name_en: p.name_en, badge: p.badge, category_id: p.category_id, notice_ar: p.notice_ar || '', notice_en: p.notice_en || '',
    price: onSale(p) ? p.sale_price : p.price, old_price: onSale(p) ? p.price : null,
    discount: onSale(p) ? Math.round((1 - p.sale_price / p.price) * 100) : 0,
    images: p.images.map(i => i.url), sizes: p.sizes, sold_out: !p.sizes.some(s => s.available), created_at: p.created_at,
  };
  if (full) { out.desc_ar = p.desc_ar; out.desc_en = p.desc_en; }
  else {
    const cut = t => (t || '').split('\n')[0].slice(0, 140) + ((t || '').length > 140 ? '…' : '');
    out.short_ar = cut(p.desc_ar); out.short_en = cut(p.desc_en);
  }
  return out;
}

// ------------------------------------------------------------------ admin auth
async function hashPassword(pw, saltB64) {
  const salt = saltB64 ? fromB64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256);
  return `pbkdf2$${b64(salt)}$${b64(bits)}`;
}
async function verifyPassword(pw, stored) {
  const [, salt, hash] = (stored || '').split('$');
  if (!salt || !hash) return false;
  const again = (await hashPassword(pw, salt)).split('$')[2];
  return timingSafe(again, hash);
}
function timingSafe(a, b) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function secretKey(env, s) {
  let secret = env.SESSION_SECRET || s.session_secret;
  if (!secret) { secret = randomHex(32); await setSetting(env, 'session_secret', secret); }
  return crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}
async function makeToken(env, s) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ exp: Date.now() + 30 * 864e5, v: (s.admin_hash || '').slice(-12) })));
  const sig = b64url(await crypto.subtle.sign('HMAC', await secretKey(env, s), new TextEncoder().encode(payload)));
  return `${payload}.${sig}`;
}
async function isAdmin(req, env) {
  const m = (req.headers.get('Cookie') || '').match(/(?:^|;\s*)dh_admin=([^;]+)/);
  if (!m) return false;
  const [payload, sig] = m[1].split('.');
  if (!payload || !sig) return false;
  const s = await getSettings(env);
  const good = b64url(await crypto.subtle.sign('HMAC', await secretKey(env, s), new TextEncoder().encode(payload)));
  if (!timingSafe(sig, good)) return false;
  try {
    const p = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return p.exp > Date.now() && p.v === (s.admin_hash || '').slice(-12);
  } catch { return false; }
}
const sessionCookie = (token, req) =>
  `dh_admin=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${token ? 30 * 86400 : 0}${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`;

async function loginLimit(env, ip) {
  const now = Date.now(), row = await first(env.DB, 'SELECT n, t FROM login_attempts WHERE ip = ?', ip);
  const n = row && now - row.t < 15 * 60e3 ? row.n + 1 : 1;
  await run(env.DB, 'INSERT INTO login_attempts (ip, n, t) VALUES (?, ?, ?) ON CONFLICT(ip) DO UPDATE SET n = excluded.n, t = CASE WHEN excluded.n = 1 THEN excluded.t ELSE login_attempts.t END', ip, n, now);
  if (n > 10) throw new HttpError(429, 'too_many_requests');
}

// ------------------------------------------------------------------ media (KV)
async function putMedia(env, file, types, max) {
  const ext = types[file.type];
  if (!ext) throw new HttpError(400, types === IMG_TYPES ? 'invalid_image_type' : 'invalid_video_type');
  if (file.size > max) throw new HttpError(400, 'file_too_large');
  const key = `${randomHex(12)}.${ext}`;
  await env.MEDIA.put(key, await file.arrayBuffer(), { metadata: { type: file.type } });
  return key;
}
async function serveMedia(req, env, ctx, key) {
  const range = req.headers.get('Range');
  const cache = caches.default;
  if (!range) { const hit = await cache.match(req); if (hit) return hit; }
  const { value, metadata } = await env.MEDIA.getWithMetadata(key, 'arrayBuffer');
  if (!value) return new Response('Not found', { status: 404 });
  const headers = { 'Content-Type': metadata?.type || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff' };
  const size = value.byteLength;
  const m = range && range.match(/bytes=(\d*)-(\d*)/);
  if (m) {
    let start = m[1] === '' ? size - Number(m[2]) : Number(m[1]);
    let end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
    if (start < 0) start = 0;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    return new Response(value.slice(start, end + 1), { status: 206, headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) } });
  }
  const res = new Response(value, { headers: { ...headers, 'Content-Length': String(size) } });
  ctx.waitUntil(cache.put(req, res.clone()));
  return res;
}

// ------------------------------------------------------------------ public API
async function apiStore(env) {
  const s = await getSettings(env);
  return json({
    settings: Object.fromEntries(PUBLIC_SETTINGS.map(k => [k, s[k] || ''])),
    categories: await all(env.DB, `SELECT c.id, c.name_ar, c.name_en FROM categories c
      WHERE EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id AND p.visible = 1) ORDER BY c.sort, c.id`),
    zones: await all(env.DB, 'SELECT id, name_ar, name_en, fee FROM zones WHERE active = 1 ORDER BY sort, id'),
    pages: await all(env.DB, 'SELECT slug, title_ar, title_en FROM pages WHERE visible = 1 ORDER BY sort, id'),
    has_videos: !!(await first(env.DB, 'SELECT 1 x FROM videos WHERE visible = 1 LIMIT 1')),
    has_sale: !!(await first(env.DB, 'SELECT 1 x FROM products WHERE visible = 1 AND sale_price > 0 AND sale_price < price LIMIT 1')),
  });
}
async function apiProducts(env) {
  const rows = await hydrate(env, await all(env.DB, 'SELECT * FROM products WHERE visible = 1 ORDER BY sort, id DESC'));
  return json(rows.map(p => publicProduct(p, false)));
}
async function apiProduct(env, slug) {
  const p = await first(env.DB, 'SELECT * FROM products WHERE slug = ? AND visible = 1', slug);
  if (!p) throw new HttpError(404, 'not_found');
  return json(publicProduct((await hydrate(env, [p], { allImages: true }))[0], true));
}
async function apiVideos(env) {
  const rows = await all(env.DB, `SELECT v.id, v.key, v.title_ar, v.title_en, p.slug, p.code FROM videos v
    LEFT JOIN products p ON p.id = v.product_id AND p.visible = 1 WHERE v.visible = 1 ORDER BY v.sort, v.id DESC`);
  return json(rows.map(v => ({ id: v.id, url: mediaUrl(v.key), title_ar: v.title_ar, title_en: v.title_en, product: v.slug || null, code: v.code || null })));
}
async function metaFeed(env, origin) {
  const s = await getSettings(env), cur = s.currency_code || 'ILS';
  const q = v => `"${String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
  const rows = [['id', 'title', 'description', 'availability', 'condition', 'price', 'sale_price', 'link', 'image_link', 'additional_image_link', 'brand']];
  const products = await hydrate(env, await all(env.DB, 'SELECT * FROM products WHERE visible = 1 ORDER BY sort, id DESC'), { allImages: true });
  for (const p of products) {
    if (!p.images.length) continue;
    const imgs = p.images.map(i => origin + i.url);
    rows.push([p.code, `${p.name_ar} #${p.code}`, p.desc_ar || p.name_ar, p.sizes.some(x => x.available) ? 'in stock' : 'out of stock', 'new',
      `${p.price.toFixed(2)} ${cur}`, onSale(p) ? `${p.sale_price.toFixed(2)} ${cur}` : '', `${origin}/p/${p.slug}`, imgs[0], imgs.slice(1, 10).join(','), s.store_name_en]);
  }
  return new Response('﻿' + rows.map(r => r.map(q).join(',')).join('\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
}

// ------------------------------------------------------------------ admin API
async function readProduct(env, b, id = 0) {
  const p = {
    name_ar: str(b.name_ar, 120), name_en: str(b.name_en, 120), desc_ar: str(b.desc_ar, 3000), desc_en: str(b.desc_en, 3000),
    price: money(num(b.price)), sale_price: b.sale_price === '' || b.sale_price == null ? null : money(num(b.sale_price)),
    code: str(b.code, 20).replace(/^#/, ''), category_id: b.category_id ? num(b.category_id) : null,
    notice_ar: str(b.notice_ar, 80), notice_en: str(b.notice_en, 80),
    badge: BADGES.includes(b.badge) ? b.badge : '', visible: b.visible === false || b.visible === 0 ? 0 : 1, sort: Math.floor(num(b.sort)) || 0,
  };
  if (!p.name_ar) throw new HttpError(400, 'name_required');
  if (!(p.price >= 0)) throw new HttpError(400, 'invalid_price');
  if (p.sale_price != null && !(p.sale_price > 0 && p.sale_price < p.price)) throw new HttpError(400, 'invalid_sale_price');
  if (p.category_id && !(await first(env.DB, 'SELECT 1 x FROM categories WHERE id = ?', p.category_id))) p.category_id = null;
  if (p.code) {
    if (await first(env.DB, 'SELECT 1 x FROM products WHERE code = ? AND id != ?', p.code, id)) throw new HttpError(409, 'code_taken');
  }
  const seen = new Set();
  const sizes = (Array.isArray(b.sizes) ? b.sizes : []).map(s => ({ size: str(s.size, 20), available: s.available === false || s.available === 0 ? 0 : 1 }))
    .filter(s => s.size && !seen.has(s.size) && seen.add(s.size));
  return { p, sizes: Array.isArray(b.sizes) ? sizes : null };
}
const sizeStatements = (env, id, sizes) => [
  env.DB.prepare('DELETE FROM product_sizes WHERE product_id = ?').bind(id),
  ...sizes.map((s, i) => env.DB.prepare('INSERT INTO product_sizes (product_id, size, available, sort) VALUES (?, ?, ?, ?)').bind(id, s.size, s.available, i)),
];
async function adminProduct(env, id) {
  const p = await first(env.DB, 'SELECT * FROM products WHERE id = ?', id);
  if (!p) throw new HttpError(404, 'not_found');
  const [h] = await hydrate(env, [p], { allImages: true });
  return { ...h, visible: !!h.visible };
}
async function nextCode(env) {
  const r = await first(env.DB, "SELECT MAX(CAST(code AS INTEGER)) m FROM products WHERE code GLOB '[0-9]*'");
  return String((r?.m || 100) + 1);
}

function crud(table, fields) {
  const cols = Object.keys(fields);
  const read = b => {
    const o = {};
    for (const [f, t] of Object.entries(fields)) o[f] = t === 'num' ? (money(num(b[f])) || 0) : t === 'bool' ? (b[f] === false ? 0 : 1) : str(b[f], 80);
    if (!o.name_ar) throw new HttpError(400, 'name_required');
    return cols.map(c => o[c]);
  };
  return {
    list: env => all(env.DB, `SELECT * FROM ${table} ORDER BY sort, id`),
    create: async (env, b) => {
      const r = await run(env.DB, `INSERT INTO ${table} (${cols}) VALUES (${cols.map(() => '?')})`, ...read(b));
      return first(env.DB, `SELECT * FROM ${table} WHERE id = ?`, r.meta.last_row_id);
    },
    update: async (env, id, b) => {
      const r = await run(env.DB, `UPDATE ${table} SET ${cols.map(c => `${c} = ?`)} WHERE id = ?`, ...read(b), id);
      if (!r.meta.changes) throw new HttpError(404, 'not_found');
      return first(env.DB, `SELECT * FROM ${table} WHERE id = ?`, id);
    },
    remove: (env, id) => run(env.DB, `DELETE FROM ${table} WHERE id = ?`, id),
  };
}
const CATS = crud('categories', { name_ar: 'str', name_en: 'str', sort: 'num' });
const ZONES = crud('zones', { name_ar: 'str', name_en: 'str', fee: 'num', sort: 'num', active: 'bool' });

async function adminApi(req, env, path, method) {
  const ip = req.headers.get('CF-Connecting-IP') || 'local';

  if (path === 'login' && method === 'POST') {
    await loginLimit(env, ip);
    const b = await body(req);
    let s = await getSettings(env);
    if (!s.admin_hash) {
      if (!env.ADMIN_PASSWORD) throw new HttpError(503, 'admin_password_not_set');
      await setSetting(env, 'admin_hash', await hashPassword(env.ADMIN_PASSWORD));
      s = await getSettings(env);
    }
    if (!(await verifyPassword(str(b.password, 200), s.admin_hash))) throw new HttpError(401, 'wrong_password');
    await run(env.DB, 'DELETE FROM login_attempts WHERE ip = ?', ip);
    return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(await makeToken(env, s), req) });
  }
  if (path === 'logout') return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', req) });
  if (!(await isAdmin(req, env))) throw new HttpError(401, 'unauthorized');
  if (path === 'me') return json({ ok: true });

  if (path === 'password' && method === 'POST') {
    const b = await body(req), s = await getSettings(env);
    if (!(await verifyPassword(str(b.current, 200), s.admin_hash))) throw new HttpError(400, 'wrong_password');
    const next = str(b.next, 200);
    if (next.length < 8) throw new HttpError(400, 'password_too_short');
    await setSetting(env, 'admin_hash', await hashPassword(next));
    return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(await makeToken(env, await getSettings(env)), req) });
  }

  // ---- products
  let m;
  if (path === 'products' && method === 'GET') {
    const rows = await hydrate(env, await all(env.DB, 'SELECT * FROM products ORDER BY sort, id DESC'), { allImages: true });
    return json(rows.map(p => ({ ...p, visible: !!p.visible })));
  }
  if (path === 'products' && method === 'POST') {
    const b = await body(req);
    const { p, sizes } = await readProduct(env, b);
    const code = p.code || await nextCode(env);
    const slug = slugify(p.name_en) ? `${slugify(p.name_en)}-${code}` : `abaya-${code}`;
    const r = await run(env.DB, `INSERT INTO products (code, slug, name_ar, name_en, desc_ar, desc_en, price, sale_price, category_id, badge, visible, sort, notice_ar, notice_en)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, code, slug, p.name_ar, p.name_en, p.desc_ar, p.desc_en, p.price, p.sale_price, p.category_id, p.badge, p.visible, p.sort, p.notice_ar, p.notice_en);
    const id = r.meta.last_row_id;
    if (sizes) await env.DB.batch(sizeStatements(env, id, sizes));
    return json(await adminProduct(env, id), 201);
  }
  if ((m = path.match(/^products\/(\d+)$/))) {
    const id = Number(m[1]);
    if (method === 'GET') return json(await adminProduct(env, id));
    if (method === 'PUT') {
      const old = await first(env.DB, 'SELECT * FROM products WHERE id = ?', id);
      if (!old) throw new HttpError(404, 'not_found');
      const { p, sizes } = await readProduct(env, await body(req), id);
      await env.DB.batch([
        env.DB.prepare(`UPDATE products SET code = ?, name_ar = ?, name_en = ?, desc_ar = ?, desc_en = ?, price = ?, sale_price = ?, category_id = ?, badge = ?, visible = ?, sort = ?, notice_ar = ?, notice_en = ? WHERE id = ?`)
          .bind(p.code || old.code, p.name_ar, p.name_en, p.desc_ar, p.desc_en, p.price, p.sale_price, p.category_id, p.badge, p.visible, p.sort, p.notice_ar, p.notice_en, id),
        ...(sizes ? sizeStatements(env, id, sizes) : []),
      ]);
      return json(await adminProduct(env, id));
    }
    if (method === 'DELETE') {
      const imgs = await all(env.DB, 'SELECT key FROM product_images WHERE product_id = ?', id);
      const r = await run(env.DB, 'DELETE FROM products WHERE id = ?', id);
      if (!r.meta.changes) throw new HttpError(404, 'not_found');
      await Promise.all(imgs.map(i => env.MEDIA.delete(i.key)));
      return json({ ok: true });
    }
  }
  if ((m = path.match(/^products\/(\d+)\/visible$/)) && method === 'PATCH') {
    const r = await run(env.DB, 'UPDATE products SET visible = ? WHERE id = ?', (await body(req)).visible ? 1 : 0, m[1]);
    if (!r.meta.changes) throw new HttpError(404, 'not_found');
    return json({ ok: true });
  }
  if ((m = path.match(/^products\/(\d+)\/images$/)) && method === 'POST') {
    const id = Number(m[1]);
    if (!(await first(env.DB, 'SELECT 1 x FROM products WHERE id = ?', id))) throw new HttpError(404, 'not_found');
    const files = (await req.formData()).getAll('images').filter(f => typeof f === 'object');
    if (!files.length || files.length > 10) throw new HttpError(400, 'upload_error');
    let sort = (await first(env.DB, 'SELECT COALESCE(MAX(sort), -1) m FROM product_images WHERE product_id = ?', id)).m;
    for (const f of files) {
      const key = await putMedia(env, f, IMG_TYPES, MAX_IMAGE);
      await run(env.DB, 'INSERT INTO product_images (product_id, key, sort) VALUES (?, ?, ?)', id, key, ++sort);
    }
    return json((await adminProduct(env, id)).images);
  }
  if ((m = path.match(/^products\/(\d+)\/images\/order$/)) && method === 'PUT') {
    const ids = ((await body(req)).ids || []).map(Number);
    if (ids.length) await env.DB.batch(ids.map((imgId, i) => env.DB.prepare('UPDATE product_images SET sort = ? WHERE id = ? AND product_id = ?').bind(i, imgId, m[1])));
    return json((await adminProduct(env, m[1])).images);
  }
  if ((m = path.match(/^images\/(\d+)$/)) && method === 'DELETE') {
    const img = await first(env.DB, 'SELECT * FROM product_images WHERE id = ?', m[1]);
    if (!img) throw new HttpError(404, 'not_found');
    await run(env.DB, 'DELETE FROM product_images WHERE id = ?', img.id);
    await env.MEDIA.delete(img.key);
    return json({ ok: true });
  }

  // ---- videos
  if (path === 'videos' && method === 'GET') {
    return json((await all(env.DB, 'SELECT * FROM videos ORDER BY sort, id DESC')).map(v => ({ ...v, visible: !!v.visible, url: mediaUrl(v.key) })));
  }
  const productRef = async v => { const id = num(v); return id && (await first(env.DB, 'SELECT 1 x FROM products WHERE id = ?', id)) ? id : null; };
  if (path === 'videos' && method === 'POST') {
    const fd = await req.formData(), file = fd.get('video');
    if (!file || typeof file !== 'object') throw new HttpError(400, 'video_required');
    const key = await putMedia(env, file, VIDEO_TYPES, MAX_VIDEO);
    const r = await run(env.DB, 'INSERT INTO videos (key, title_ar, title_en, product_id) VALUES (?, ?, ?, ?)',
      key, str(fd.get('title_ar'), 120), str(fd.get('title_en'), 120), await productRef(fd.get('product_id')));
    const v = await first(env.DB, 'SELECT * FROM videos WHERE id = ?', r.meta.last_row_id);
    return json({ ...v, visible: !!v.visible, url: mediaUrl(v.key) }, 201);
  }
  if ((m = path.match(/^videos\/(\d+)$/))) {
    const v = await first(env.DB, 'SELECT * FROM videos WHERE id = ?', m[1]);
    if (!v) throw new HttpError(404, 'not_found');
    if (method === 'PUT') {
      const b = await body(req);
      await run(env.DB, 'UPDATE videos SET title_ar = ?, title_en = ?, product_id = ?, visible = ?, sort = ? WHERE id = ?',
        str(b.title_ar, 120), str(b.title_en, 120), await productRef(b.product_id), b.visible === false ? 0 : 1, Math.floor(num(b.sort)) || 0, v.id);
      return json({ ok: true });
    }
    if (method === 'DELETE') { await run(env.DB, 'DELETE FROM videos WHERE id = ?', v.id); await env.MEDIA.delete(v.key); return json({ ok: true }); }
  }

  // ---- pages
  const readPage = b => {
    const p = [str(b.title_ar, 120), str(b.title_en, 120), str(b.body_ar, 20000), str(b.body_en, 20000), b.visible === false ? 0 : 1, Math.floor(num(b.sort)) || 0];
    if (!p[0]) throw new HttpError(400, 'name_required');
    return p;
  };
  if (path === 'pages' && method === 'GET') return json(await all(env.DB, 'SELECT * FROM pages ORDER BY sort, id'));
  if (path === 'pages' && method === 'POST') {
    const p = readPage(await body(req));
    const base = slugify(p[1]) || 'page';
    let slug = base === 'page' ? `page-${randomHex(3)}` : base;
    for (let i = 2; await first(env.DB, 'SELECT 1 x FROM pages WHERE slug = ?', slug); i++) slug = `${base}-${i}`;
    const r = await run(env.DB, 'INSERT INTO pages (title_ar, title_en, body_ar, body_en, visible, sort, slug) VALUES (?, ?, ?, ?, ?, ?, ?)', ...p, slug);
    return json(await first(env.DB, 'SELECT * FROM pages WHERE id = ?', r.meta.last_row_id), 201);
  }
  if ((m = path.match(/^pages\/(\d+)$/))) {
    if (method === 'PUT') {
      const r = await run(env.DB, 'UPDATE pages SET title_ar = ?, title_en = ?, body_ar = ?, body_en = ?, visible = ?, sort = ? WHERE id = ?', ...readPage(await body(req)), m[1]);
      if (!r.meta.changes) throw new HttpError(404, 'not_found');
      return json(await first(env.DB, 'SELECT * FROM pages WHERE id = ?', m[1]));
    }
    if (method === 'DELETE') { await run(env.DB, 'DELETE FROM pages WHERE id = ?', m[1]); return json({ ok: true }); }
  }

  // ---- categories & zones
  for (const [name, c] of [['categories', CATS], ['zones', ZONES]]) {
    if (path === name && method === 'GET') return json(await c.list(env));
    if (path === name && method === 'POST') return json(await c.create(env, await body(req)), 201);
    if ((m = path.match(new RegExp(`^${name}/(\\d+)$`)))) {
      if (method === 'PUT') return json(await c.update(env, m[1], await body(req)));
      if (method === 'DELETE') { await c.remove(env, m[1]); return json({ ok: true }); }
    }
  }

  // ---- settings
  if (path === 'settings' && method === 'GET') {
    const s = await getSettings(env);
    return json(Object.fromEntries(EDITABLE_SETTINGS.map(k => [k, s[k] || ''])));
  }
  if (path === 'settings' && method === 'PUT') {
    const b = await body(req);
    for (const k of EDITABLE_SETTINGS) {
      if (b[k] === undefined) continue;
      let v = str(b[k], 300);
      if (k === 'whatsapp') v = v.replace(/\D/g, '').replace(/^00/, '');
      if (k === 'meta_pixel_id') v = v.replace(/\D/g, '');
      if (k === 'instagram' && v && !/^https?:\/\//.test(v)) v = 'https://instagram.com/' + v.replace(/^@/, '');
      await setSetting(env, k, v);
    }
    return json({ ok: true });
  }

  throw new HttpError(404, 'not_found');
}

// ------------------------------------------------------------------ HTML pages
async function renderPage(req, env, file, meta = {}) {
  const s = await getSettings(env);
  const origin = new URL(req.url).origin;
  const tpl = await ASSETS.fetch(new URL('/' + file, origin));
  let html = await tpl.text();
  const title = meta.title || `${s.store_name_ar} | ${s.store_name_en}`;
  const pixel = s.meta_pixel_id ? `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${s.meta_pixel_id}');fbq('track','PageView');</script>` : '';
  html = html.replace(/{{TITLE}}/g, esc(title)).replace(/{{DESC}}/g, esc(meta.desc ?? s.hero_sub_ar))
    .replace(/{{IMAGE}}/g, esc(origin + (meta.image || '/img/og.png'))).replace(/{{URL}}/g, esc(origin + new URL(req.url).pathname))
    .replace(/{{PIXEL}}/g, pixel);
  return new Response(html, { status: meta.status || 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
}
async function notFound(req, env) {
  const r = await ASSETS.fetch(new URL('/404.html', req.url));
  return new Response(r.body, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// ------------------------------------------------------------------ router
const CSP = ["default-src 'self'", "img-src 'self' data: blob: https://www.facebook.com", "media-src 'self' blob:",
  "script-src 'self' 'unsafe-inline' https://connect.facebook.net", "style-src 'self' 'unsafe-inline'", "font-src 'self'",
  "connect-src 'self' https://www.facebook.com https://connect.facebook.net", "frame-ancestors 'none'", "base-uri 'self'",
  "form-action 'self'", "object-src 'none'"].join('; ');
function secure(res) {
  const r = new Response(res.body, res);
  const h = r.headers;
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  h.set('X-Frame-Options', 'DENY');
  if ((h.get('Content-Type') || '').startsWith('text/html')) h.set('Content-Security-Policy', CSP);
  return r;
}

export default {
  async fetch(req, env, ctx) {
    return secure(await route(req, env, ctx));
  },
};

async function route(req, env, ctx) {
    const url = new URL(req.url);
    const path = decodeURIComponent(url.pathname);
    const method = req.method;
    try {
      if (path.startsWith('/api/admin/')) {
        // changes only from the site's own pages (blocks cross-site requests)
        const origin = req.headers.get('Origin');
        if (method !== 'GET' && origin && origin !== url.origin) throw new HttpError(403, 'forbidden');
        return await adminApi(req, env, path.slice(11), method);
      }
      if (path.startsWith('/api/')) {
        if (method !== 'GET') throw new HttpError(405, 'method_not_allowed');
        let m;
        if (path === '/api/store') return await apiStore(env);
        if (path === '/api/products') return await apiProducts(env);
        if ((m = path.match(/^\/api\/products\/([^/]+)$/))) return await apiProduct(env, m[1]);
        if (path === '/api/videos') return await apiVideos(env);
        if ((m = path.match(/^\/api\/pages\/([^/]+)$/))) {
          const p = await first(env.DB, 'SELECT slug, title_ar, title_en, body_ar, body_en FROM pages WHERE slug = ? AND visible = 1', m[1]);
          if (!p) throw new HttpError(404, 'not_found');
          return json(p);
        }
        throw new HttpError(404, 'not_found');
      }
      if (path.startsWith('/media/') && method === 'GET') return await serveMedia(req, env, ctx, path.slice(7));
      if (path === '/feed/meta.csv') return await metaFeed(env, url.origin);
      if (path === '/robots.txt') return new Response('User-agent: *\nDisallow: /admin\nDisallow: /api/\n', { headers: { 'Content-Type': 'text/plain' } });

      if (path === '/' || path === '/index.html') return await renderPage(req, env, 'index.html');
      if (path === '/videos') return await renderPage(req, env, 'videos.html');
      if (path === '/admin') {
        const r = await ASSETS.fetch(new URL('/admin.html', url.origin));
        return new Response(r.body, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex' } });
      }
      let m;
      if ((m = path.match(/^\/p\/([^/]+)$/))) {
        const s = await getSettings(env);
        const p = await first(env.DB, 'SELECT * FROM products WHERE slug = ? AND visible = 1', m[1]);
        if (!p) return notFound(req, env);
        const img = await first(env.DB, 'SELECT key FROM product_images WHERE product_id = ? ORDER BY sort, id LIMIT 1', p.id);
        return await renderPage(req, env, 'product.html', {
          title: `${p.name_ar} #${p.code} | ${s.store_name_ar}`, desc: (p.desc_ar || s.hero_sub_ar).slice(0, 160), image: img ? mediaUrl(img.key) : null,
        });
      }
      if ((m = path.match(/^\/page\/([^/]+)$/))) {
        const s = await getSettings(env);
        const p = await first(env.DB, 'SELECT * FROM pages WHERE slug = ? AND visible = 1', m[1]);
        if (!p) return notFound(req, env);
        return await renderPage(req, env, 'page.html', { title: `${p.title_ar} | ${s.store_name_ar}`, desc: p.body_ar.slice(0, 160) });
      }
      if (/\.html$/.test(path)) return notFound(req, env);   // templates are only served through the routes above

      const asset = await ASSETS.fetch(req);
      if (asset.status === 404) return notFound(req, env);
      return asset;
    } catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      return json({ error: e instanceof HttpError ? e.message : 'server_error' }, e.status || 500);
    }
}
