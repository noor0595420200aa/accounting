-- Delivery areas in Gaza (fees are set from the admin panel)
DELETE FROM zones;
INSERT INTO zones (name_ar, name_en, fee, sort) VALUES
  ('شمال غزة', 'North Gaza', 0, 0), ('غزة', 'Gaza City', 0, 1), ('الوسطى', 'Middle Area', 0, 2),
  ('خانيونس', 'Khan Younis', 0, 3), ('رفح', 'Rafah', 0, 4);
