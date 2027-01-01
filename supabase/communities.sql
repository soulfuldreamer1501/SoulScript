-- =====================================================================
-- SoulScript — Communities & Private Story Sharing Migration
-- Run this SQL inside your Supabase project's SQL Editor.
-- =====================================================================

-- 1. Add visibility column to stories ('public' or 'community')
alter table public.stories
  add column if not exists visibility text not null default 'public';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'stories_visibility_check'
  ) then
    alter table public.stories
      add constraint stories_visibility_check check (visibility in ('public', 'community'));
  end if;
end $$;

create index if not exists idx_stories_visibility on public.stories (visibility);

-- 2. Communities table (one community per user)
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_communities_owner on public.communities (owner_id);

-- 3. Community membership & join requests
create table if not exists public.community_members (
  id bigserial primary key,
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (community_id, user_id)
);

create index if not exists idx_community_members_community on public.community_members (community_id, status);
create index if not exists idx_community_members_user on public.community_members (user_id, status);

-- 4. Updated_at triggers
drop trigger if exists trg_communities_updated_at on public.communities;
create trigger trg_communities_updated_at before update on public.communities
  for each row execute function public.set_updated_at();

drop trigger if exists trg_community_members_updated_at on public.community_members;
create trigger trg_community_members_updated_at before update on public.community_members
  for each row execute function public.set_updated_at();

-- 5. Enable Row Level Security (Worker uses SUPABASE_SERVICE_ROLE_KEY)
alter table public.communities enable row level security;
alter table public.community_members enable row level security;

drop policy if exists "Public can read communities" on public.communities;
create policy "Public can read communities" on public.communities for select using (true);
