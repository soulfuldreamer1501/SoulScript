-- =====================================================================
-- SoulScript — Voice Note Migration
-- Run this SQL inside your Supabase project's SQL Editor.
-- =====================================================================

-- 1. Add voice note columns to stories
alter table public.stories
  add column if not exists voice_note_url text not null default '',
  add column if not exists voice_note_duration integer not null default 0;

-- 2. Create public "voice-notes" storage bucket (if it doesn't exist)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'voice-notes',
  'voice-notes',
  true,
  5242880, -- 5 MB
  array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/aac', 'audio/x-m4a']
)
on conflict (id) do nothing;

-- 3. Allow public read access to voice notes
drop policy if exists "Public can read voice notes" on storage.objects;
create policy "Public can read voice notes"
  on storage.objects for select
  using (bucket_id = 'voice-notes');

-- Note: Uploads and deletes are performed by the Express backend using
-- SUPABASE_SERVICE_ROLE_KEY after verifying JWT auth and story ownership.
