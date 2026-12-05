const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'store.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY, name_ar TEXT NOT NULL, name_en TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL, name_en TEXT NOT NULL DEFAULT '',
  desc_ar TEXT NOT NULL DEFAULT '', desc_en TEXT NOT NULL DEFAULT '',
  price REAL NOT NULL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  badge TEXT NOT NULL DEFAULT '',
  visible INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS product_images (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  file TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS product_sizes (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size TEXT NOT NULL, stock INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, size)
);
CREATE TABLE IF NOT EXISTS zones (
  id INTEGER PRIMARY KEY, name_ar TEXT NOT NULL, name_en TEXT NOT NULL DEFAULT '',
  fee REAL NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL, phone TEXT NOT NULL,
  zone_id INTEGER REFERENCES zones(id) ON DELETE SET NULL, zone_name TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
  subtotal REAL NOT NULL, delivery_fee REAL NOT NULL DEFAULT 0, total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  lang TEXT NOT NULL DEFAULT 'ar',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  name TEXT NOT NULL, size TEXT NOT NULL, qty INTEGER NOT NULL, price REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
`);

const DEFAULT_SETTINGS = {
  store_name_ar: 'دار الهنية',
  store_name_en: 'Dar Al-Hania',
  whatsapp: '',            // international format without +, e.g. 970599123456
  instagram: '',           // e.g. https://instagram.com/dar.alhania
  meta_pixel_id: '',
  currency: '₪',
  currency_code: 'ILS',
  announcement_ar: 'توصيل لكل المناطق 🤍 الدفع عند الاستلام',
  announcement_en: 'Delivery everywhere 🤍 Cash on delivery',
  hero_title_ar: 'معرض العبايات',
  hero_title_en: 'The Abaya Collection',
  hero_sub_ar: 'اختاري العباية والمقاس، والطلب بيوصلنا على الواتساب',
  hero_sub_en: 'Pick your abaya and size, your order reaches us on WhatsApp',
  order_prefix: 'DH-',
  country_code: '970',     // used to turn local numbers (059...) into WhatsApp links
};
const insSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) insSetting.run(k, v);

// Delivery zones (Palestine defaults, editable from the admin panel)
if (!db.prepare('SELECT COUNT(*) c FROM zones').get().c) {
  const z = db.prepare('INSERT INTO zones (name_ar, name_en, fee, sort) VALUES (?, ?, ?, ?)');
  [['الضفة الغربية', 'West Bank', 20], ['القدس', 'Jerusalem', 30], ['الداخل (أراضي 48)', 'Inside 48', 70]]
    .forEach((r, i) => z.run(r[0], r[1], r[2], i));
}
if (!db.prepare('SELECT COUNT(*) c FROM categories').get().c) {
  const c = db.prepare('INSERT INTO categories (name_ar, name_en, sort) VALUES (?, ?, ?)');
  [['يومية', 'Everyday'], ['مطرّزة', 'Embroidered'], ['بشت', 'Bisht'], ['مناسبات', 'Occasions']]
    .forEach((r, i) => c.run(r[0], r[1], i));
}

function getSettings() {
  return Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map(r => [r.key, r.value]));
}
function setSetting(k, v) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(k, String(v));
}

// secret for signing admin sessions
function getSecret() {
  if (process.env.APP_SECRET) return process.env.APP_SECRET;
  const f = path.join(DATA_DIR, 'secret.key');
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  return fs.readFileSync(f, 'utf8').trim();
}

module.exports = { db, DATA_DIR, UPLOAD_DIR, getSettings, setSetting, getSecret };
