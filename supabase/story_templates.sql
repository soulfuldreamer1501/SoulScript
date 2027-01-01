-- =====================================================================
-- SoulScript — Story Templates & Fonts Migration (Optional)
-- Run this SQL inside your Supabase project's SQL Editor to enable
-- cross-device cloud persistence for author-selected templates & fonts.
-- =====================================================================

alter table public.stories
  add column if not exists template_id text not null default 'default',
  add column if not exists font_id text not null default 'source-serif';
