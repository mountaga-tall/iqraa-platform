-- Starter multilingual categories; administrators can reassign each book in the catalogue screen.
INSERT INTO public.categories (slug, name_fr, name_ar, name_en, sort_order)
VALUES
  ('quran-tafsir', 'Coran et exégèse', 'القرآن والتفسير', 'Quran and Tafsir', 10),
  ('hadith', 'Hadith et traditions', 'الحديث والسنة', 'Hadith and Sunnah', 20),
  ('aqidah', 'Croyance et dogme', 'العقيدة', 'Aqeedah and Creed', 30),
  ('fiqh', 'Jurisprudence islamique', 'الفقه', 'Islamic Jurisprudence', 40),
  ('seerah', 'Biographie prophétique', 'السيرة النبوية', 'Prophetic Biography', 50),
  ('adhkar', 'Invocations et rappels', 'الأذكار والأدعية', 'Remembrance and Supplications', 60),
  ('spirituality', 'Spiritualité et éthique', 'التزكية والأخلاق', 'Spirituality and Ethics', 70),
  ('history', 'Histoire islamique', 'التاريخ الإسلامي', 'Islamic History', 80)
ON CONFLICT (slug) DO NOTHING;
