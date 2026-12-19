-- Starter template catalog. Layout implementations are registered by slug in the frontend.
insert into public.templates
  (slug, name, event_type, tier, schema_version, preview_image_url, default_theme_tokens, section_manifest, is_active)
values
('royal-ivory','Royal Ivory','wedding','free',1,null,
 '{"colors":{"background":"#F8F5EF","surface":"#FFFFFF","text":"#302A25","accent":"#B89A62"},"fonts":{"heading":"Cormorant Garamond","body":"Inter"},"radius":"lg","animation":"soft"}',
 '[{"id":"hero","enabled":true},{"id":"story","enabled":true},{"id":"schedule","enabled":true},{"id":"venue","enabled":true},{"id":"rsvp","enabled":true}]',true),
('modern-noir','Modern Noir','wedding','free',1,null,
 '{"colors":{"background":"#111111","surface":"#1B1B1B","text":"#F5F5F5","accent":"#C9C9C9"},"fonts":{"heading":"Playfair Display","body":"Inter"},"radius":"none","animation":"fade"}',
 '[{"id":"hero","enabled":true},{"id":"story","enabled":true},{"id":"schedule","enabled":true},{"id":"venue","enabled":true},{"id":"rsvp","enabled":true}]',true),
('botanical-sage','Botanical Sage','wedding','free',1,null,
 '{"colors":{"background":"#F3F5EF","surface":"#FFFFFF","text":"#28352D","accent":"#82977C"},"fonts":{"heading":"DM Serif Display","body":"Manrope"},"radius":"xl","animation":"gentle"}',
 '[{"id":"hero","enabled":true},{"id":"story","enabled":true},{"id":"schedule","enabled":true},{"id":"venue","enabled":true},{"id":"rsvp","enabled":true}]',true),
('heritage-gold','Heritage Gold','wedding','premium',1,null,
 '{"colors":{"background":"#FBF7ED","surface":"#FFFDF7","text":"#3E2C1C","accent":"#A77A27"},"fonts":{"heading":"Cinzel","body":"Lato"},"radius":"md","animation":"classic"}',
 '[{"id":"hero","enabled":true},{"id":"poruwa","enabled":true},{"id":"reception","enabled":true},{"id":"homecoming","enabled":true},{"id":"rsvp","enabled":true}]',true),
('editorial-luxe','Editorial Luxe','birthday','free',1,null,
 '{"colors":{"background":"#F7F3F0","surface":"#FFFFFF","text":"#282323","accent":"#B77B68"},"fonts":{"heading":"Bodoni Moda","body":"Inter"},"radius":"lg","animation":"fade"}',
 '[{"id":"hero","enabled":true},{"id":"message","enabled":true},{"id":"schedule","enabled":true},{"id":"venue","enabled":true},{"id":"rsvp","enabled":true}]',true),
('midnight-confetti','Midnight Confetti','birthday','free',1,null,
 '{"colors":{"background":"#101322","surface":"#1B2038","text":"#F7F7FF","accent":"#A78BFA"},"fonts":{"heading":"Space Grotesk","body":"Inter"},"radius":"xl","animation":"playful"}',
 '[{"id":"hero","enabled":true},{"id":"message","enabled":true},{"id":"schedule","enabled":true},{"id":"venue","enabled":true},{"id":"rsvp","enabled":true}]',true)
on conflict (slug) do update set
 name=excluded.name,event_type=excluded.event_type,tier=excluded.tier,
 schema_version=excluded.schema_version,default_theme_tokens=excluded.default_theme_tokens,
 section_manifest=excluded.section_manifest,is_active=excluded.is_active;