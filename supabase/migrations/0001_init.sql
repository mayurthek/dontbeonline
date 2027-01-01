-- dontbe.online — MVP schema
-- Run in the Supabase SQL editor, or with `supabase db push`.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.activity_category as enum (
  'outdoors', 'fitness', 'creative', 'social', 'exploration', 'personal'
);
create type public.activity_difficulty as enum ('easy', 'medium', 'hard', 'extreme');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  username      text not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name  text,
  bio           text check (char_length(bio) <= 160),
  avatar_url    text,
  total_points  integer not null default 0 check (total_points >= 0),
  is_public     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index profiles_username_lower_idx on public.profiles (lower(username));

create table public.activities (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique,
  title             text not null,
  short_description text not null check (char_length(short_description) <= 140),
  description       text not null,
  instructions      text[] not null default '{}',
  category          public.activity_category not null,
  difficulty        public.activity_difficulty not null,
  points            integer generated always as (
                      case difficulty
                        when 'easy' then 10
                        when 'medium' then 25
                        when 'hard' then 50
                        when 'extreme' then 100
                      end
                    ) stored,
  estimated_minutes integer not null check (estimated_minutes > 0),
  is_featured       boolean not null default false,
  is_repeatable     boolean not null default false,
  is_published      boolean not null default true,
  search_vector     tsvector generated always as (
                      to_tsvector(
                        'english',
                        coalesce(title, '') || ' ' ||
                        coalesce(short_description, '') || ' ' ||
                        coalesce(description, '')
                      )
                    ) stored,
  created_at        timestamptz not null default now()
);

create index activities_category_idx on public.activities (category);
create index activities_difficulty_idx on public.activities (difficulty);
create index activities_search_idx on public.activities using gin (search_vector);

create table public.completions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  activity_id   uuid not null references public.activities (id) on delete restrict,
  attempt_no    integer not null default 1 check (attempt_no > 0),
  photo_path    text not null,
  points_earned integer not null check (points_earned > 0),
  share_token   text not null unique default encode(gen_random_bytes(9), 'hex'),
  is_public     boolean not null default true,
  completed_at  timestamptz not null default now(),
  unique (user_id, activity_id, attempt_no)
);

create index completions_user_idx on public.completions (user_id, completed_at desc);
create index completions_activity_idx on public.completions (activity_id);
create index completions_share_idx on public.completions (share_token);

-- ---------------------------------------------------------------------------
-- Profile bootstrap
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_username text;
begin
  v_username := lower(
    regexp_replace(
      coalesce(new.raw_user_meta_data ->> 'username', ''),
      '[^a-z0-9_]',
      '',
      'g'
    )
  );

  if length(v_username) < 3 then
    v_username := 'user_' || substr(new.id::text, 1, 8);
  end if;

  v_username := left(v_username, 20);

  begin
    insert into public.profiles (id, username, display_name)
    values (
      new.id,
      v_username,
      coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), v_username)
    );
  exception when unique_violation then
    insert into public.profiles (id, username, display_name)
    values (
      new.id,
      left(v_username, 15) || '_' || substr(new.id::text, 1, 4),
      coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), v_username)
    );
  end;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Username availability (safe for anon signup)
-- ---------------------------------------------------------------------------
create or replace function public.is_username_available(
  p_username text,
  p_except uuid default null
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    p_username ~ '^[a-z0-9_]{3,20}$'
    and not exists (
      select 1
      from public.profiles p
      where lower(p.username) = lower(p_username)
        and (p_except is null or p.id <> p_except)
    );
$$;

revoke all on function public.is_username_available(text, uuid) from public;
grant execute on function public.is_username_available(text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Completion RPC — the only way a completion is created
-- ---------------------------------------------------------------------------
create or replace function public.complete_activity(
  p_activity_id uuid,
  p_photo_path text
)
returns public.completions
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_activity public.activities;
  v_attempt integer;
  v_completion public.completions;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_activity
  from public.activities
  where id = p_activity_id and is_published;

  if not found then
    raise exception 'activity_not_found';
  end if;

  if p_photo_path is null
     or p_photo_path !~ ('^' || v_uid::text || '/[0-9a-f-]{36}\.jpg$') then
    raise exception 'invalid_photo_path';
  end if;

  if not exists (
    select 1
    from storage.objects o
    where o.bucket_id = 'completion-photos'
      and o.name = p_photo_path
  ) then
    raise exception 'photo_not_found';
  end if;

  if not v_activity.is_repeatable
     and exists (
       select 1
       from public.completions c
       where c.user_id = v_uid and c.activity_id = p_activity_id
     ) then
    raise exception 'already_completed';
  end if;

  select coalesce(max(attempt_no), 0) + 1 into v_attempt
  from public.completions
  where user_id = v_uid and activity_id = p_activity_id;

  insert into public.completions (
    user_id, activity_id, attempt_no, photo_path, points_earned
  )
  values (
    v_uid, p_activity_id, v_attempt, p_photo_path, v_activity.points
  )
  returning * into v_completion;

  return v_completion;
exception
  when unique_violation then
    raise exception 'already_completed';
end;
$$;

revoke all on function public.complete_activity(uuid, text) from public, anon;
grant execute on function public.complete_activity(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Points integrity
-- ---------------------------------------------------------------------------
create or replace function public.on_completion_created()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.profiles
  set total_points = total_points + new.points_earned,
      updated_at = now()
  where id = new.user_id;
  return new;
end;
$$;

create trigger completions_award_points
after insert on public.completions
for each row execute function public.on_completion_created();

create or replace function public.on_completion_deleted()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.profiles
  set total_points = greatest(0, total_points - old.points_earned),
      updated_at = now()
  where id = old.user_id;
  return old;
end;
$$;

create trigger completions_revoke_points
after delete on public.completions
for each row execute function public.on_completion_deleted();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.activities enable row level security;
alter table public.completions enable row level security;

create policy "profiles read public or own"
on public.profiles for select
using (is_public or id = auth.uid());

create policy "profiles update own"
on public.profiles for update
using (id = auth.uid())
with check (id = auth.uid());

create policy "published activities are public"
on public.activities for select
using (is_published);

create policy "completions read own"
on public.completions for select
using (user_id = auth.uid());

create policy "completions read public"
on public.completions for select
using (is_public);

create policy "completions update own"
on public.completions for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Reads only. Completions are created by the RPC; activities are seed-managed.
revoke insert, update, delete on public.activities from anon, authenticated;
grant select on public.activities to anon, authenticated;

revoke insert, update, delete on public.completions from anon, authenticated;
grant select on public.completions to anon, authenticated;
grant update (is_public) on public.completions to authenticated;

-- Users may update profile fields, never their own total_points.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (username, display_name, bio, avatar_url, is_public, updated_at)
  on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('completion-photos', 'completion-photos', false),
  ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "completion photos insert own"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'completion-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "completion photos read"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'completion-photos'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1
      from public.completions c
      where c.photo_path = storage.objects.name
        and c.is_public
    )
  )
);

create policy "completion photos delete own"
on storage.objects for delete to authenticated
using (
  bucket_id = 'completion-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "avatars read"
on storage.objects for select to anon, authenticated
using (bucket_id = 'avatars');

create policy "avatars insert own"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "avatars update own"
on storage.objects for update to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);
