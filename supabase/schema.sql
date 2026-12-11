-- Run in Supabase SQL Editor.
-- Safe to run on both fresh databases and existing Detragram projects.
create extension if not exists pgcrypto;

create or replace function public.is_admin()
returns boolean
language sql stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- Channel profile (singleton row id = 1)
create table if not exists public.channel_profile (
  id integer primary key default 1 check (id = 1),
  channel_name text not null default 'Detragram',
  handle text not null default '@detragram',
  bio text not null default 'Official creator broadcast channel.',
  avatar_url text default '',
  verified boolean not null default true,
  badge_text text not null default 'Broadcast Channel',
  updated_at timestamptz not null default now()
);

insert into public.channel_profile (id, channel_name, handle, bio, verified, badge_text)
values (1, 'Detragram', '@detragram', 'Official creator broadcast channel.', true, 'Broadcast Channel')
on conflict (id) do nothing;

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text default '',
  thumbnail_url text,
  video_url text default '',
  stream_uid text not null default '',
  status text not null default 'published' check (status in ('draft','published')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  published_at timestamptz default now()
);

-- Upgrade existing videos table if upgrading from v1
alter table public.videos add column if not exists video_url text default '';
alter table public.videos alter column stream_uid set default '';

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  body text not null,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  published_at timestamptz
);

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  title text default '',
  image_url text not null,
  description text default '',
  status text not null default 'published' check (status in ('draft','published')),
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null,
  content_type text not null check (content_type in ('video','post','photo')),
  content_title text not null,
  user_name text not null,
  phone_number text not null,
  reason text not null,
  details text default '',
  status text not null default 'pending' check (status in ('pending','reviewed','resolved')),
  created_at timestamptz not null default now()
);

alter table public.channel_profile enable row level security;
alter table public.videos enable row level security;
alter table public.posts enable row level security;
alter table public.gallery enable row level security;
alter table public.reports enable row level security;

drop policy if exists "Public reads channel profile" on public.channel_profile;
drop policy if exists "Admins manage channel profile" on public.channel_profile;
drop policy if exists "Public reads published videos" on public.videos;
drop policy if exists "Public reads published posts" on public.posts;
drop policy if exists "Public reads published gallery" on public.gallery;
drop policy if exists "Admins manage videos" on public.videos;
drop policy if exists "Admins manage posts" on public.posts;
drop policy if exists "Admins manage gallery" on public.gallery;
drop policy if exists "Visitors submit reports" on public.reports;
drop policy if exists "Admins read reports" on public.reports;
drop policy if exists "Admins update reports" on public.reports;

create policy "Public reads channel profile" on public.channel_profile
for select to anon, authenticated using (true);

create policy "Admins manage channel profile" on public.channel_profile
for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public reads published videos" on public.videos
for select to anon, authenticated using (status = 'published');

create policy "Public reads published posts" on public.posts
for select to anon, authenticated using (status = 'published');

create policy "Public reads published gallery" on public.gallery
for select to anon, authenticated using (status = 'published');

create policy "Admins manage videos" on public.videos
for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admins manage posts" on public.posts
for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admins manage gallery" on public.gallery
for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Visitors submit reports" on public.reports
for insert to anon, authenticated
with check (
  length(trim(user_name)) between 2 and 100
  and length(trim(phone_number)) between 7 and 25
  and length(trim(reason)) between 2 and 100
  and length(trim(content_title)) between 1 and 200
);

create policy "Admins read reports" on public.reports
for select to authenticated using (public.is_admin());

create policy "Admins update reports" on public.reports
for update to authenticated using (public.is_admin()) with check (public.is_admin());
