-- Dar Al-Hania catalogue (Cloudflare D1)
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '');

CREATE TABLE categories (
  id INTEGER PRIMARY KEY, name_ar TEXT NOT NULL, name_en TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL, name_en TEXT NOT NULL DEFAULT '',
  desc_ar TEXT NOT NULL DEFAULT '', desc_en TEXT NOT NULL DEFAULT '',
  price REAL NOT NULL, sale_price REAL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  badge TEXT NOT NULL DEFAULT '',
  visible INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE product_images (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  key TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_images_product ON product_images(product_id);

CREATE TABLE product_sizes (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size TEXT NOT NULL, available INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, size)
);

CREATE TABLE zones (
  id INTEGER PRIMARY KEY, name_ar TEXT NOT NULL, name_en TEXT NOT NULL DEFAULT '',
  fee REAL NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE pages (
  id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL,
  title_ar TEXT NOT NULL, title_en TEXT NOT NULL DEFAULT '',
  body_ar TEXT NOT NULL DEFAULT '', body_en TEXT NOT NULL DEFAULT '',
  visible INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE videos (
  id INTEGER PRIMARY KEY, key TEXT NOT NULL,
  title_ar TEXT NOT NULL DEFAULT '', title_en TEXT NOT NULL DEFAULT '',
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  visible INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE login_attempts (ip TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL);

INSERT INTO settings (key, value) VALUES
  ('store_name_ar', 'دار الهنية'),
  ('store_name_en', 'Dar Al-Hania'),
  ('whatsapp', '972597206297'),
  ('instagram', 'https://instagram.com/dar.alhania'),
  ('meta_pixel_id', ''),
  ('currency', '₪'),
  ('currency_code', 'ILS'),
  ('announcement_ar', 'توصيل لكل المناطق 🤍 الدفع عند الاستلام'),
  ('announcement_en', 'Delivery everywhere 🤍 Cash on delivery'),
  ('hero_title_ar', 'أناقتكِ… بلمسة هنيّة'),
  ('hero_title_en', 'Your elegance, the Hania way'),
  ('hero_sub_ar', 'عبايات ناعمة وراقية بتشبهك، لكل يوم ولكل مناسبة 🤍'),
  ('hero_sub_en', 'Soft, graceful abayas made for you, for every day and every occasion 🤍'),
  ('hero_button_ar', 'تصفّحي العبايات'),
  ('hero_button_en', 'Browse the collection'),
  ('collection_title_ar', 'تشكيلتنا'),
  ('collection_title_en', 'Our Collection');

INSERT INTO categories (name_ar, name_en, sort) VALUES
  ('يومية', 'Everyday', 0), ('مطرّزة', 'Embroidered', 1), ('بشت', 'Bisht', 2), ('مناسبات', 'Occasions', 3);

INSERT INTO zones (name_ar, name_en, fee, sort) VALUES
  ('الضفة الغربية', 'West Bank', 20, 0), ('القدس', 'Jerusalem', 30, 1), ('الداخل (أراضي 48)', 'Inside 48', 70, 2);

INSERT INTO pages (slug, title_ar, title_en, body_ar, visible, sort) VALUES
  ('size-guide', 'دليل المقاسات', 'Size guide', 'اكتبي هون الطول والعرض لكل مقاس، مثلاً:

XS — الطول ...
S — الطول ...
M — الطول ...
L — الطول ...
XL — الطول ...
XXL — الطول ...
XXXL — الطول ...

إذا محتارة بالمقاس راسلينا على الواتساب ومنساعدك 🤍', 0, 0),
  ('delivery', 'التوصيل والاستبدال', 'Delivery & exchange', 'اكتبي هون مدة التوصيل وسياسة الاستبدال عندك.', 0, 1),
  ('about', 'من نحن', 'About us', 'اكتبي هون قصة دار الهنية 🤍', 0, 2);
