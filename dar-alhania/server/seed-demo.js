// Adds demo abayas (drawn placeholder images) so the store can be previewed before real photos exist.
// Usage: npm run seed-demo   (skips if products already exist)
const fs = require('fs');
const path = require('path');
const { db, UPLOAD_DIR } = require('./db');

if (db.prepare('SELECT COUNT(*) n FROM products').get().n) { console.log('Products already exist, skipping demo seed.'); process.exit(0); }

function abaya(color, bg, trim) {
  const body = 'M88 26 Q100 34 112 26 L134 36 Q156 46 164 72 L182 158 Q184 168 172 170 L160 128 L152 104 L168 290 Q100 304 32 290 L48 104 L40 128 L28 170 Q16 168 18 158 L36 72 Q44 46 66 36 Z';
  const t = trim === 'gold' ? '<path d="M100 32 L100 296 M160 128 L172 170 M40 128 L28 170" stroke="#c9a46b" stroke-width="3"/><path d="M92 60 q8 6 16 0 M92 80 q8 6 16 0 M92 100 q8 6 16 0" stroke="#c9a46b" stroke-width="1.6" fill="none"/>'
    : trim === 'belt' ? '<path d="M50 130 Q100 140 150 130" stroke="#000" stroke-width="7" fill="none" opacity=".45"/>'
    : trim === 'lace' ? '<path d="M34 286 Q100 300 166 286" stroke="#fff" stroke-width="5" stroke-dasharray="3 3" fill="none" opacity=".8"/>'
    : '<path d="M100 32 L100 296" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -30 240 320" width="900" height="1200"><rect x="-20" y="-30" width="240" height="320" fill="${bg}"/>
  <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".3" stop-color="#fff" stop-opacity=".1"/><stop offset=".55" stop-color="#000" stop-opacity=".05"/><stop offset=".75" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>
  <g transform="translate(10 0) scale(.9)"><ellipse cx="100" cy="300" rx="80" ry="7" fill="rgba(0,0,0,.12)"/><path d="${body}" fill="${color}"/><path d="${body}" fill="url(#g)"/>
  <path d="M70 120 Q66 210 58 288 M130 120 Q134 210 142 288 M100 110 Q96 200 92 294" stroke="rgba(0,0,0,.12)" stroke-width="1.4" fill="none"/>${t}</g></svg>`;
}

const cat = name => db.prepare('SELECT id FROM categories WHERE name_ar = ?').get(name)?.id ?? null;
const demo = [
  ['sidra', 'عباية سِدرة المطرّزة', 'Sidra Embroidered Abaya', 'عباية سوداء بقصّة واسعة مريحة، مطرّزة يدوياً بخيط ذهبي على الأمام والأكمام.\nالقماش كريب ناعم ما بيتجعّد، مناسبة للطلعات والمناسبات.', 'A relaxed black abaya, hand-embroidered with gold thread. Soft wrinkle-free crepe.', 180, 'مطرّزة', 'new', [['S', 3], ['M', 4], ['L', 2], ['XL', 1], ['XXL', 0]], ['#1f1b19', '#efe5d7', 'gold']],
  ['layla', 'بشت ليلى كريب', 'Layla Crepe Bisht', 'بشت بني فاتح بقصّة مفتوحة وحزام من نفس القماش، خفيف ومناسب لكل المواسم.', 'Light brown open bisht with a matching belt.', 150, 'بشت', 'best', [['M', 5], ['L', 3], ['XL', 2]], ['#a88a6e', '#e9e2da', 'belt']],
  ['naseem', 'عباية نسيم كتان', 'Naseem Linen Abaya', 'عباية كتان زيتي مع دانتيل على الأطراف، مثالية للصيف واللبس اليومي.', 'Olive linen abaya with lace trims, perfect for summer.', 130, 'يومية', '', [['XS', 2], ['S', 2], ['M', 1]], ['#5d6b5a', '#e7e5dc', 'lace']],
  ['waad', 'عباية وعد للمناسبات', 'Waad Occasion Abaya', 'عباية بيج فاخرة بتطريز ذهبي ناعم، للعزايم والمناسبات.', 'Luxurious beige abaya with fine gold embroidery.', 220, 'مناسبات', '', [['M', 1], ['L', 2], ['XL', 2], ['XXL', 1], ['XXXL', 1]], ['#d9c6ab', '#eee6dc', 'gold']],
  ['jood', 'بشت جود البني', 'Jood Brown Bisht', 'بشت بني غامق بقماش ثقيل للشتاء مع حزام.', 'Dark brown heavy winter bisht with belt.', 170, 'بشت', '', [['L', 0], ['XL', 0]], ['#7d5a44', '#efe5d7', 'belt']],
  ['reem', 'عباية ريم الكحلي', 'Reem Navy Abaya', 'عباية كحلي سادة بقصّة مستقيمة، عملية وأنيقة للدوام.', 'Plain navy straight-cut abaya, elegant for work.', 120, 'يومية', '', [['S', 4], ['M', 4], ['L', 3], ['XL', 2]], ['#3b3f52', '#e8e4e4', '']],
];
const insP = db.prepare(`INSERT INTO products (slug, code, name_ar, name_en, desc_ar, desc_en, price, sale_price, category_id, badge, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
const SALES = { reem: 89, layla: 120 };
const insI = db.prepare('INSERT INTO product_images (product_id, file, sort) VALUES (?, ?, ?)');
const insS = db.prepare('INSERT INTO product_sizes (product_id, size, stock, sort) VALUES (?, ?, ?, ?)');
db.transaction(() => demo.forEach(([slug, ar, en, dar, den, price, c, badge, sizes, [color, bg, trim]], i) => {
  const id = insP.run(slug, String(101 + i), ar, en, dar, den, price, SALES[slug] ?? null, cat(c), badge, i).lastInsertRowid;
  [[color, bg, trim], [color, '#f4efe7', trim === 'gold' ? '' : trim]].forEach((v, j) => {
    const f = `demo-${slug}-${j}.svg`;
    fs.writeFileSync(path.join(UPLOAD_DIR, f), abaya(...v));
    insI.run(id, f, j);
  });
  sizes.forEach(([s, n], k) => insS.run(id, s, n, k));
}))();
db.prepare("UPDATE pages SET visible = 1 WHERE slug = 'size-guide'").run();
console.log(`Seeded ${demo.length} demo abayas.`);
