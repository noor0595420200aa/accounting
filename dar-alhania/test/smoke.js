// End-to-end API test on a throw-away database: node test/smoke.js
const fs = require('fs'); const os = require('os'); const path = require('path'); const assert = require('assert');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'dh-test-'));
process.env.ADMIN_PASSWORD = 'test-password-1';
const app = require('../server/index.js');

(async () => {
  const server = app.listen(0); const base = `http://127.0.0.1:${server.address().port}`;
  let cookie = '';
  const req = async (method, url, body, raw) => {
    const r = await fetch(base + url, { method, headers: { ...(body && !raw ? { 'Content-Type': 'application/json' } : {}), cookie },
      body: raw ? body : body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const ct = r.headers.get('content-type') || '';
    return { status: r.status, data: ct.includes('json') ? await r.json() : await r.text() };
  };
  try {
    // auth
    assert.equal((await req('GET', '/api/admin/orders')).status, 401);
    assert.equal((await req('POST', '/api/admin/login', { password: 'nope' })).status, 401);
    assert.equal((await req('POST', '/api/admin/login', { password: 'test-password-1' })).status, 200);
    await req('PUT', '/api/admin/settings', { whatsapp: '+970 599 123 456', instagram: '@dar.alhania' });
    const st = (await req('GET', '/api/admin/settings')).data;
    assert.equal(st.whatsapp, '970599123456'); assert.equal(st.instagram, 'https://instagram.com/dar.alhania');

    // product + image
    const cats = (await req('GET', '/api/admin/categories')).data;
    const p = (await req('POST', '/api/admin/products', { name_ar: 'عباية تجربة', name_en: 'Test Abaya', desc_ar: 'وصف', price: 150, category_id: cats[0].id,
      sizes: [{ size: '54', stock: 2 }, { size: '56', stock: 0 }] })).data;
    assert.equal(p.slug, 'test-abaya'); assert.equal(p.code, '101');
    // piece numbers: auto-increment, unique, editable
    const p2 = (await req('POST', '/api/admin/products', { name_ar: 'ثانية', price: 200, sale_price: 160, sizes: [{ size: 'M', stock: 3 }] })).data;
    assert.equal(p2.code, '102');
    assert.equal((await req('PUT', `/api/admin/products/${p2.id}`, { name_ar: 'ثانية', price: 200, code: '101' })).data.error, 'code_taken');
    assert.equal((await req('PUT', `/api/admin/products/${p2.id}`, { name_ar: 'ثانية', price: 200, sale_price: 250 })).data.error, 'invalid_sale_price');
    // pages & videos
    const pages = (await req('GET', '/api/admin/pages')).data;
    assert.ok(pages.length >= 3 && pages.every(x => !x.visible));
    await req('PUT', `/api/admin/pages/${pages[0].id}`, { ...pages[0], visible: true });
    const vfd = new FormData(); vfd.append('video', new Blob([Buffer.alloc(64)], { type: 'video/mp4' }), 'v.mp4'); vfd.append('title_ar', 'فيديو');
    vfd.append('product_id', String(p2.id));
    const vid = await req('POST', '/api/admin/videos', vfd, true);
    assert.equal(vid.status, 201);
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    const fd = new FormData(); fd.append('images', new Blob([png], { type: 'image/png' }), 'a.png');
    const imgs = (await req('POST', `/api/admin/products/${p.id}/images`, fd, true)).data;
    assert.equal(imgs.length, 1);
    assert.equal((await fetch(base + imgs[0].url)).status, 200);
    const bad = new FormData(); bad.append('images', new Blob(['<svg/>'], { type: 'image/svg+xml' }), 'x.svg');
    assert.equal((await req('POST', `/api/admin/products/${p.id}/images`, bad, true)).status, 400);

    // public views
    cookie = '';
    const list = (await req('GET', '/api/products')).data;
    assert.equal(list.length, 2);
    const sale = list.find(x => x.code === '102');
    assert.equal(sale.price, 160); assert.equal(sale.old_price, 200); assert.equal(sale.discount, 20);
    const pub = list.find(x => x.code === '101');
    assert.deepEqual(pub.sizes.map(s => s.available), [true, false]);
    assert.equal(pub.sizes[0].low, true); assert.equal(pub.sizes[0].stock, undefined);
    const store = (await req('GET', '/api/store')).data;
    assert.equal(store.pages.length, 1); assert.equal(store.has_videos, true); assert.equal(store.has_sale, true);
    assert.equal((await req('GET', '/page/' + store.pages[0].slug)).status, 200);
    assert.equal((await req('GET', '/api/videos')).data[0].code, '102');
    // sale price is what gets charged, and the piece number is in the WhatsApp message
    const zz = store.zones[0];
    const so = (await req('POST', '/api/orders', { slug: sale.slug, size: 'M', qty: 2, name: 'رنا', phone: '0599000111', zone_id: zz.id, address: 'الخليل' })).data;
    assert.equal(so.total, 320 + zz.fee); assert.ok(so.message.includes('رقم القطعة: *102*'));
    const page = await req('GET', '/p/test-abaya');
    assert.equal(page.status, 200); assert.ok(page.data.includes('<title>عباية تجربة | دار الهنية</title>'));
    assert.equal((await req('GET', '/p/missing')).status, 404);

    // orders + stock
    const zones = (await req('GET', '/api/store')).data.zones;
    const order = { slug: 'test-abaya', size: '54', qty: 1, name: 'سارة', phone: '0599 111 222', zone_id: zones[0].id, address: 'رام الله' };
    assert.equal((await req('POST', '/api/orders', { ...order, size: '56' })).data.error, 'out_of_stock');
    assert.equal((await req('POST', '/api/orders', { ...order, phone: '12' })).data.error, 'invalid_phone');
    const o1 = await req('POST', '/api/orders', order);
    assert.equal(o1.status, 201); assert.equal(o1.data.code, 'DH-1002'); assert.equal(o1.data.total, 150 + zones[0].fee);
    assert.ok(o1.data.whatsapp_url.startsWith('https://wa.me/970599123456?text='));
    assert.ok(decodeURIComponent(o1.data.whatsapp_url).includes('DH-1002'));
    const o2 = await req('POST', '/api/orders', { ...order, qty: 2 });
    assert.equal(o2.data.error, 'out_of_stock');
    assert.equal((await req('POST', '/api/orders', order)).status, 201);      // last piece
    assert.equal((await req('GET', '/api/products')).data.find(x => x.code === '101').sold_out, true);

    // tracking
    assert.equal((await req('GET', '/api/track?code=DH-1002&phone=0599111222')).data.status, 'new');
    assert.equal((await req('GET', '/api/track?code=dh-1002&phone=%2B970599111222')).status, 200);
    assert.equal((await req('GET', '/api/track?code=DH-1002&phone=0599000000')).status, 404);

    // admin cancel restores stock, un-cancel takes it again
    await req('POST', '/api/admin/login', { password: 'test-password-1' });
    const orders = (await req('GET', '/api/admin/orders')).data;
    assert.equal(orders.length, 3);
    assert.equal(orders.find(o => o.code === 'DH-1001').items[0].code, '102');
    const id = orders.find(o => o.code === 'DH-1002').id;
    await req('PATCH', `/api/admin/orders/${id}`, { status: 'cancelled' });
    let prod = (await req('GET', `/api/admin/products/${p.id}`)).data;
    assert.equal(prod.sizes.find(s => s.size === '54').stock, 1);
    await req('PATCH', `/api/admin/orders/${id}`, { status: 'confirmed' });
    prod = (await req('GET', `/api/admin/products/${p.id}`)).data;
    assert.equal(prod.sizes.find(s => s.size === '54').stock, 0);
    const stats = (await req('GET', '/api/admin/stats')).data;
    assert.equal(stats.new_orders, 2); assert.equal(stats.today.n, 3);

    // feed + hidden products
    const feed = await req('GET', '/feed/meta.csv');
    assert.ok(feed.data.includes('"101"') && feed.data.includes('150.00 ILS') && feed.data.includes('out of stock'));
    await req('PATCH', `/api/admin/products/${p.id}/visible`, { visible: false });
    assert.equal((await req('GET', '/api/products')).data.length, 1);

    // password change invalidates old sessions
    const oldCookie = cookie;
    assert.equal((await req('POST', '/api/admin/password', { current: 'test-password-1', next: 'short' })).status, 400);
    assert.equal((await req('POST', '/api/admin/password', { current: 'test-password-1', next: 'new-password-2' })).status, 200);
    cookie = oldCookie; assert.equal((await req('GET', '/api/admin/me')).status, 401);

    console.log('✓ all store tests passed');
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally { server.close(); fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true }); }
})();
