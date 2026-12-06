-- Optional short notice per abaya, e.g. "باقي أقل من 3 قطع"
ALTER TABLE products ADD COLUMN notice_ar TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN notice_en TEXT NOT NULL DEFAULT '';
