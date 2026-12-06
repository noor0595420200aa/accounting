// End-to-end test against a local Cloudflare runtime (wrangler dev, throw-away D1 + KV): npm test
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'); const os = require('os'); const path = require('path'); const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'dh-test-'));
const PORT = 8790 + Math.floor(Math.random() * 100);
const base = `http://127.0.0.1:${PORT}`;
const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
const wrangler = path.join(ROOT, 'node_modules', '.bin', 'wrangler');

execFileSync(wrangler, ['d1', 'migrations', 'apply', 'DB', '--local', '--persist-to', DIR], { cwd: ROOT, env, stdio: 'ignore' });
const dev = spawn(wrangler, ['dev', '--local', '--persist-to', DIR, '--port', String(PORT), '--ip', '127.0.0.1', '--var', 'ADMIN_PASSWORD:test-password-1'],
  { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; dev.stdout.on('data', d => { log += d; }); dev.stderr.on('data', d => { log += d; });

let cookie = '';
const req = async (method, url, body, raw) => {
  const r = await fetch(base + url, { method, headers: { ...(body && !raw ? { 'Content-Type': 'application/json' } : {}), cookie, ...(raw?.headers || {}) },
    body: raw?.form || (body ? JSON.stringify(body) : undefined) });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, headers: r.headers, data: ct.includes('json') ? await r.json() : ct.startsWith('text') ? await r.text() : Buffer.from(await r.arrayBuffer()) };
};
// 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

(async () => {
  for (let i = 0; i < 60; i++) { try { await fetch(base + '/robots.txt'); break; } catch { await new Promise(r => setTimeout(r, 500)); } }
  try {
    // auth
    assert.equal((await req('GET', '/api/admin/products')).status, 401);
    assert.equal((await req('POST', '/api/admin/login', { password: 'nope' })).status, 401);
    assert.equal((await req('POST', '/api/admin/login', { password: 'test-password-1' })).status, 200);
    assert.equal((await req('GET', '/api/admin/me')).status, 200);
    await req('PUT', '/api/admin/settings', { whatsapp: '+972 59 720 6297', instagram: '@dar.alhania' });
    const st = (await req('GET', '/api/admin/settings')).data;
    assert.equal(st.whatsapp, '972597206297'); assert.equal(st.instagram, 'https://instagram.com/dar.alhania');

    // products: auto piece numbers, available / sold-out sizes, offers
    const cats = (await req('GET', '/api/admin/categories')).data;
    const p = (await req('POST', '/api/admin/products', { name_ar: 'عباية تجربة', name_en: 'Test Abaya', desc_ar: 'وصف', price: 150, category_id: cats[0].id,
      notice_ar: 'باقي أقل من 3 قطع', sizes: [{ size: 'M', available: true }, { size: 'L', available: false }] })).data;
    assert.equal(p.code, '101'); assert.equal(p.slug, 'test-abaya-101');
    const p2 = (await req('POST', '/api/admin/products', { name_ar: 'ثانية', price: 200, sale_price: 160, sizes: [{ size: 'XL', available: false }] })).data;
    assert.equal(p2.code, '102'); assert.equal(p2.slug, 'abaya-102');
    assert.equal((await req('PUT', `/api/admin/products/${p2.id}`, { name_ar: 'ثانية', price: 200, code: '101' })).data.error, 'code_taken');
    assert.equal((await req('PUT', `/api/admin/products/${p2.id}`, { name_ar: 'ثانية', price: 200, sale_price: 250 })).data.error, 'invalid_sale_price');

    // images -> KV
    const fd = new FormData(); fd.append('images', new Blob([PNG], { type: 'image/png' }), 'a.png'); fd.append('images', new Blob([PNG], { type: 'image/png' }), 'b.png');
    const imgs = (await req('POST', `/api/admin/products/${p.id}/images`, null, { form: fd })).data;
    assert.equal(imgs.length, 2);
    const img = await req('GET', imgs[0].url);
    assert.equal(img.status, 200); assert.equal(img.headers.get('content-type'), 'image/png'); assert.ok(img.data.equals(PNG));
    const bad = new FormData(); bad.append('images', new Blob(['<svg/>'], { type: 'image/svg+xml' }), 'x.svg');
    assert.equal((await req('POST', `/api/admin/products/${p.id}/images`, null, { form: bad })).data.error, 'invalid_image_type');
    const reordered = (await req('PUT', `/api/admin/products/${p.id}/images/order`, { ids: [imgs[1].id, imgs[0].id] })).data;
    assert.equal(reordered[0].id, imgs[1].id);

    // public catalogue
    let list = (await req('GET', '/api/products')).data;
    assert.equal(list.length, 2);
    const pub = list.find(x => x.code === '101');
    assert.deepEqual(pub.sizes, [{ size: 'M', available: true }, { size: 'L', available: false }]);
    assert.equal(pub.notice_ar, 'باقي أقل من 3 قطع');
    assert.equal(pub.sold_out, false); assert.equal(pub.images.length, 2);
    const pub2 = list.find(x => x.code === '102');
    assert.equal(pub2.sold_out, true); assert.equal(pub2.price, 160); assert.equal(pub2.old_price, 200); assert.equal(pub2.discount, 20);
    const one = (await req('GET', '/api/products/' + p.slug)).data;
    assert.equal(one.desc_ar, 'وصف');
    const store = (await req('GET', '/api/store')).data;
    assert.equal(store.has_sale, true); assert.equal(store.categories.length, 1); assert.ok(store.zones.length >= 3);
    assert.equal(store.settings.whatsapp, '972597206297');
    assert.equal(store.settings.admin_hash, undefined);
    assert.ok(!JSON.stringify(store).includes('session_secret'));

    // toggling a size to available, hiding a product
    await req('PUT', `/api/admin/products/${p2.id}`, { name_ar: 'ثانية', price: 200, sale_price: 160, sizes: [{ size: 'XL', available: true }] });
    assert.equal((await req('GET', '/api/products/abaya-102')).data.sold_out, false);
    await req('PATCH', `/api/admin/products/${p2.id}/visible`, { visible: false });
    assert.equal((await req('GET', '/api/products/abaya-102')).status, 404);
    list = (await req('GET', '/api/products')).data; assert.equal(list.length, 1);

    // no order endpoints anymore
    assert.equal((await req('POST', '/api/orders', { slug: p.slug })).status, 405);

    // pages
    const pages = (await req('GET', '/api/admin/pages')).data;
    assert.ok(pages.length >= 3 && pages.every(x => !x.visible));
    await req('PUT', `/api/admin/pages/${pages[0].id}`, { ...pages[0], visible: true });
    assert.equal((await req('GET', '/api/pages/' + pages[0].slug)).status, 200);
    assert.equal((await req('GET', '/page/' + pages[0].slug)).status, 200);
    const np = (await req('POST', '/api/admin/pages', { title_ar: 'سياسة', title_en: 'Returns Policy', body_ar: 'نص' })).data;
    assert.equal(np.slug, 'returns-policy');

    // videos (KV + range requests)
    const vbytes = Buffer.alloc(4096, 7);
    const vfd = new FormData(); vfd.append('video', new Blob([vbytes], { type: 'video/mp4' }), 'v.mp4'); vfd.append('title_ar', 'فيديو'); vfd.append('product_id', String(p.id));
    const v = (await req('POST', '/api/admin/videos', null, { form: vfd })).data;
    assert.ok(v.url.startsWith('/media/'));
    const vids = (await req('GET', '/api/videos')).data;
    assert.equal(vids.length, 1); assert.equal(vids[0].code, '101');
    const part = await req('GET', v.url, null, { headers: { Range: 'bytes=100-199' } });
    assert.equal(part.status, 206); assert.equal(part.data.length, 100); assert.equal(part.headers.get('content-range'), 'bytes 100-199/4096');

    // HTML routes + share previews
    const html = (await req('GET', '/p/' + p.slug)).data;
    assert.ok(html.includes('عباية تجربة #101')); assert.ok(html.includes('/media/'));
    assert.equal((await req('GET', '/p/missing')).status, 404);
    assert.equal((await req('GET', '/track')).status, 404);
    assert.equal((await req('GET', '/videos')).status, 200);
    assert.ok((await req('GET', '/admin')).data.includes('admin'));
    const feed = (await req('GET', '/feed/meta.csv')).data;
    assert.ok(feed.includes('"101"') && feed.includes('in stock'));

    // password change invalidates old session cookie
    const old = cookie;
    assert.equal((await req('POST', '/api/admin/password', { current: 'wrong', next: 'whatever123' })).data.error, 'wrong_password');
    assert.equal((await req('POST', '/api/admin/password', { current: 'test-password-1', next: 'new-password-2' })).status, 200);
    cookie = old;
    assert.equal((await req('GET', '/api/admin/me')).status, 401);
    assert.equal((await req('POST', '/api/admin/login', { password: 'new-password-2' })).status, 200);

    // delete product removes its media
    await req('DELETE', `/api/admin/products/${p.id}`);
    assert.equal((await req('GET', imgs[0].url + '?x')).status, 404);

    // security headers + cross-origin admin writes refused
    const home = await req('GET', '/');
    assert.ok(home.headers.get('content-security-policy')); assert.equal(home.headers.get('x-frame-options'), 'DENY');
    assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
    assert.equal((await req('POST', '/api/admin/categories', { name_ar: 'x' }, { headers: { Origin: 'https://evil.example' } })).status, 403);
    assert.ok(home.data.includes('/css/store.css?v='));
    assert.match((await req('GET', '/css/store.css?v=1')).headers.get('cache-control'), /immutable/);

    console.log('✓ all store tests passed');
  } catch (e) {
    console.error(e); console.error(log.slice(-3000)); process.exitCode = 1;
  } finally {
    dev.kill(); fs.rmSync(DIR, { recursive: true, force: true });
  }
})();
