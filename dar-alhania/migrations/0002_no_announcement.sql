-- Remove the top announcement bar text (can be set again from the admin settings)
UPDATE settings SET value = '' WHERE key IN ('announcement_ar', 'announcement_en');
