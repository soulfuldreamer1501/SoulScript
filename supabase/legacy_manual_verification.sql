-- =====================================================================
-- SoulScript — Legacy Manual Users Verification Status Table
-- Run this SQL inside your Supabase project's SQL Editor.
-- Shows ONLY manual (provider = 'local') users registered before
-- the email-verification update, and whether each email is verified.
-- =====================================================================

create table if not exists public.legacy_manual_users_verification (
  user_id uuid primary key references public.users(id) on delete cascade,
  username text not null,
  email text not null,
  display_name text not null,
  verified boolean not null default false,
  verification_status text not null default 'not_verified'
    check (verification_status in ('verified', 'not_verified', 'showcase_no_login')),
  verified_at timestamptz,
  registered_at timestamptz not null,
  updated_at timestamptz not null default now()
);

-- Protect private emails with RLS (viewable in Supabase Dashboard & via service_role)
alter table public.legacy_manual_users_verification enable row level security;

-- Snapshot all existing manual users registered so far (excluding Google OAuth users)
insert into public.legacy_manual_users_verification (
  user_id,
  username,
  email,
  display_name,
  verified,
  verification_status,
  verified_at,
  registered_at,
  updated_at
)
select
  u.id,
  u.username,
  u.email,
  u.display_name,
  coalesce(a.email_confirmed_at is not null, false) as verified,
  case
    when a.email_confirmed_at is not null then 'verified'
    when u.password_hash is null then 'showcase_no_login'
    else 'not_verified'
  end as verification_status,
  a.email_confirmed_at as verified_at,
  u.created_at as registered_at,
  now() as updated_at
from public.users u
left join auth.users a
  on lower(a.email) = lower(u.email)
where u.provider = 'local'
on conflict (user_id) do update set
  verified = excluded.verified,
  verification_status = excluded.verification_status,
  verified_at = excluded.verified_at,
  updated_at = now();

-- Preview results right away
select
  username,
  email,
  display_name,
  verified,
  verification_status,
  verified_at,
  registered_at
from public.legacy_manual_users_verification
order by registered_at desc;
