-- =====================================================================
-- SoulScript — Supabase PostgreSQL Schema
-- Run this SQL inside your Supabase project's SQL Editor.
-- =====================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. USERS (Profiles linked to auth or standalone Express JWT auth)
-- ---------------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username ~ '^[a-zA-Z0-9_]{3,24}$'),
  email text not null unique,
  password_hash text, -- null when authenticated strictly via OAuth
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_url text default '',
  bio text default '' check (char_length(bio) <= 400),
  provider text not null default 'local' check (provider in ('local', 'google')),
  likes_public boolean not null default false,
  bookmarks_public boolean not null default false,
  reset_token_hash text,
  reset_token_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_users_username_lower on public.users (lower(username));
create index if not exists idx_users_email_lower on public.users (lower(email));

-- ---------------------------------------------------------------------
-- 2. CATEGORIES
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id serial primary key,
  slug text not null unique,
  name text not null unique,
  description text not null default '',
  color text not null default '#C25E3A',
  created_at timestamptz not null default now()
);

insert into public.categories (slug, name, description, color) values
  ('romance', 'Romance', 'Love stories, quiet longing, and unforgettable connections.', '#B84A62'),
  ('horror', 'Horror', 'Eerie whispers, dark corners, and tales that linger after midnight.', '#5C374C'),
  ('mystery', 'Mystery', 'Puzzles, hidden motives, and truths buried beneath the surface.', '#355070'),
  ('thriller', 'Thriller', 'High-stakes tension, sharp twists, and relentless pacing.', '#9E2A2B'),
  ('science-fiction', 'Science Fiction', 'Speculative futures, distant worlds, and human questions.', '#2B6777'),
  ('fantasy', 'Fantasy', 'Mythic realms, quiet magic, and journeys beyond the map.', '#5B4B8A'),
  ('adventure', 'Adventure', 'Wild horizons, daring quests, and stories from the road.', '#C26D2E'),
  ('comedy', 'Comedy', 'Witty observations, absurd moments, and warm laughter.', '#B8860B'),
  ('personal-experiences', 'Personal Experiences', 'True reflections, turning points, and honest memories.', '#4A7C59'),
  ('motivation', 'Motivation', 'Resilience, courage, and words that lift the spirit.', '#C25E3A'),
  ('poetry', 'Poetry', 'Verse, rhythm, and distillations of feeling.', '#6D597A'),
  ('life-stories', 'Life Stories', 'Slices of everyday humanity, family, and growth.', '#2F5249'),
  ('others', 'Others', 'Experimental writing, essays, and stories that defy labels.', '#68615B')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------
-- 3. STORIES
-- ---------------------------------------------------------------------
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  author_id uuid not null references public.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  description text not null default '' check (char_length(description) <= 320),
  content text not null,
  category_slug text not null references public.categories(slug) on update cascade,
  status text not null default 'draft' check (status in ('draft', 'published')),
  reading_time integer not null default 1,
  views_count integer not null default 0,
  cover_tone text not null default 'amber',
  voice_note_url text not null default '',
  voice_note_duration integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_stories_author on public.stories (author_id);
create index if not exists idx_stories_category on public.stories (category_slug);
create index if not exists idx_stories_status_published on public.stories (status, published_at desc);

-- ---------------------------------------------------------------------
-- 4. STORY TAGS
-- ---------------------------------------------------------------------
create table if not exists public.story_tags (
  id bigserial primary key,
  story_id uuid not null references public.stories(id) on delete cascade,
  tag text not null check (char_length(tag) between 1 and 32),
  unique (story_id, tag)
);

create index if not exists idx_story_tags_tag on public.story_tags (lower(tag));

-- ---------------------------------------------------------------------
-- 5. COMMENTS (Supports nested replies via parent_id)
-- ---------------------------------------------------------------------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  author_id uuid not null references public.users(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_comments_story on public.comments (story_id, created_at asc);
create index if not exists idx_comments_parent on public.comments (parent_id);

-- ---------------------------------------------------------------------
-- 6. LIKES (Unique constraint prevents duplicate likes)
-- ---------------------------------------------------------------------
create table if not exists public.likes (
  id bigserial primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  story_id uuid not null references public.stories(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, story_id)
);

create index if not exists idx_likes_story on public.likes (story_id);
create index if not exists idx_likes_user on public.likes (user_id);

-- ---------------------------------------------------------------------
-- 7. FOLLOWERS (Unique constraint prevents duplicate follows)
-- ---------------------------------------------------------------------
create table if not exists public.followers (
  id bigserial primary key,
  follower_id uuid not null references public.users(id) on delete cascade,
  following_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (follower_id <> following_id),
  unique (follower_id, following_id)
);

create index if not exists idx_followers_following on public.followers (following_id);
create index if not exists idx_followers_follower on public.followers (follower_id);

-- ---------------------------------------------------------------------
-- 8. BOOKMARKS
-- ---------------------------------------------------------------------
create table if not exists public.bookmarks (
  id bigserial primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  story_id uuid not null references public.stories(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, story_id)
);

create index if not exists idx_bookmarks_user on public.bookmarks (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- UPDATED_AT TRIGGER
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at before update on public.users
  for each row execute function public.set_updated_at();

drop trigger if exists trg_stories_updated_at on public.stories;
create trigger trg_stories_updated_at before update on public.stories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_comments_updated_at on public.comments;
create trigger trg_comments_updated_at before update on public.comments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- ---------------------------------------------------------------------
alter table public.users enable row level security;
alter table public.categories enable row level security;
alter table public.stories enable row level security;
alter table public.story_tags enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.followers enable row level security;
alter table public.bookmarks enable row level security;

-- Public read policies (adjust for your auth integration)
create policy "Public can read categories" on public.categories for select using (true);
create policy "Public can read published stories" on public.stories for select using (status = 'published');
create policy "Public can read story tags" on public.story_tags for select using (true);
create policy "Public can read comments" on public.comments for select using (true);
create policy "Public can read public profiles" on public.users for select using (true);
create policy "Public can read likes counts" on public.likes for select using (true);
create policy "Public can read follows" on public.followers for select using (true);

-- Note: Write operations from the Express backend using SUPABASE_SERVICE_ROLE_KEY
-- bypass RLS after verifying JWT tokens and ownership inside server middleware.
