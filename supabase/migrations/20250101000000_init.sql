-- ============================================================================
-- Bargain Bay — initial schema
-- ----------------------------------------------------------------------------
-- Community deal sharing platform. Run this against a fresh Supabase project
-- (SQL Editor, or `supabase db push` with the CLI).
--
-- Contents:
--   1. Enums
--   2. Tables (profiles, categories, posts, comments, votes, reports)
--   3. Helper functions (admin check, terms check)
--   4. Triggers (new user, discount calc, comment depth, reputation)
--   5. Feed view with vote / comment aggregates
--   6. Row Level Security policies
--   7. Storage bucket + policies for post images
--   8. Seed categories
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. Enums
-- ============================================================================

do $$ begin
  create type public.user_role as enum ('user', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.source_type as enum ('online', 'carboot', 'marketplace', 'instore', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.post_status as enum ('active', 'expired', 'removed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_target as enum ('post', 'comment');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_status as enum ('pending', 'reviewed');
exception when duplicate_object then null; end $$;

-- ============================================================================
-- 2. Tables
-- ============================================================================

-- profiles ------------------------------------------------------------------
create table if not exists public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  username          text not null unique
                      check (char_length(username) between 3 and 24
                             and username ~ '^[a-zA-Z0-9_]+$'),
  avatar_url        text,
  bio               text check (char_length(bio) <= 300),
  created_at        timestamptz not null default now(),
  terms_accepted_at timestamptz,
  reputation_points integer not null default 0,
  role              public.user_role not null default 'user'
);

comment on column public.profiles.terms_accepted_at is
  'Set when the user ticks "I agree" at signup, or accepts the terms modal later. '
  'Posting and commenting are blocked (in the UI and by RLS) until this is set.';

create index if not exists profiles_username_idx on public.profiles (lower(username));

-- categories ----------------------------------------------------------------
create table if not exists public.categories (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique
);

-- posts ---------------------------------------------------------------------
create table if not exists public.posts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  title            text not null check (char_length(title) between 6 and 140),
  description      text not null check (char_length(description) between 10 and 4000),
  price            numeric(10, 2) check (price >= 0),
  original_price   numeric(10, 2) check (original_price >= 0),
  discount_percent integer check (discount_percent between 0 and 100),
  source_type      public.source_type not null default 'online',
  source_url       text,
  image_url        text,
  category_id      uuid references public.categories (id) on delete set null,
  created_at       timestamptz not null default now(),
  expires_at       timestamptz,
  status           public.post_status not null default 'active',
  constraint posts_price_sanity check (
    price is null or original_price is null or original_price >= price
  )
);

create index if not exists posts_created_at_idx  on public.posts (created_at desc);
create index if not exists posts_category_idx    on public.posts (category_id);
create index if not exists posts_user_idx        on public.posts (user_id);
create index if not exists posts_status_idx      on public.posts (status);
create index if not exists posts_expires_at_idx  on public.posts (expires_at)
  where expires_at is not null;

-- comments ------------------------------------------------------------------
create table if not exists public.comments (
  id                uuid primary key default gen_random_uuid(),
  post_id           uuid not null references public.posts (id) on delete cascade,
  user_id           uuid not null references public.profiles (id) on delete cascade,
  parent_comment_id uuid references public.comments (id) on delete cascade,
  body              text not null check (char_length(body) between 1 and 2000),
  created_at        timestamptz not null default now()
);

create index if not exists comments_post_idx   on public.comments (post_id, created_at);
create index if not exists comments_parent_idx on public.comments (parent_comment_id);
create index if not exists comments_user_idx   on public.comments (user_id);

-- votes ---------------------------------------------------------------------
create table if not exists public.votes (
  id      uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  value   smallint not null check (value in (-1, 1)),
  constraint votes_one_per_user unique (post_id, user_id)
);

create index if not exists votes_post_idx on public.votes (post_id);
create index if not exists votes_user_idx on public.votes (user_id);

-- reports -------------------------------------------------------------------
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  target_type public.report_target not null,
  target_id   uuid not null,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason      text not null check (reason in ('spam', 'offensive', 'scam', 'other')),
  details     text check (char_length(details) <= 500),
  created_at  timestamptz not null default now(),
  status      public.report_status not null default 'pending',
  constraint reports_one_per_target unique (target_type, target_id, reporter_id)
);

create index if not exists reports_status_idx on public.reports (status, created_at desc);
create index if not exists reports_target_idx on public.reports (target_type, target_id);

-- ============================================================================
-- 3. Helper functions
-- ============================================================================

-- Security definer so RLS policies on `profiles` don't recurse when a policy
-- on `profiles` itself needs to know whether the caller is an admin.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.has_accepted_terms()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and terms_accepted_at is not null
  );
$$;

-- Turn an arbitrary string (an email local part, an OAuth display name) into a
-- username that satisfies the profiles constraint, adding a numeric suffix
-- until it is unique.
create or replace function public.generate_username(seed text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  base      text;
  candidate text;
  suffix    integer := 0;
begin
  base := regexp_replace(coalesce(seed, ''), '[^a-zA-Z0-9_]', '', 'g');
  base := left(base, 18);

  if char_length(base) < 3 then
    base := 'bargainhunter';
  end if;

  candidate := base;

  while exists (select 1 from public.profiles where lower(username) = lower(candidate)) loop
    suffix    := suffix + 1;
    candidate := left(base, 18) || suffix::text;
  end loop;

  return candidate;
end;
$$;

-- ============================================================================
-- 4. Triggers
-- ============================================================================

-- Create a profile row whenever a new auth user appears (email/password or
-- Google). `username` and `terms_accepted` are passed through signup metadata;
-- OAuth users get a generated username and accept the terms in-app.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_username text;
  final_username     text;
  accepted           boolean;
begin
  requested_username := nullif(trim(new.raw_user_meta_data ->> 'username'), '');

  if requested_username is null then
    requested_username := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');
  end if;

  if requested_username is null then
    requested_username := split_part(coalesce(new.email, ''), '@', 1);
  end if;

  final_username := public.generate_username(requested_username);

  accepted := coalesce((new.raw_user_meta_data ->> 'terms_accepted')::boolean, false);

  insert into public.profiles (id, username, avatar_url, terms_accepted_at)
  values (
    new.id,
    final_username,
    nullif(new.raw_user_meta_data ->> 'avatar_url', ''),
    case when accepted then now() else null end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep discount_percent in sync with the two prices, so the value is correct
-- regardless of what the client sends.
create or replace function public.calculate_discount()
returns trigger
language plpgsql
as $$
begin
  if new.price is not null
     and new.original_price is not null
     and new.original_price > 0
     and new.original_price >= new.price
  then
    new.discount_percent := round(((new.original_price - new.price) / new.original_price) * 100);
  else
    new.discount_percent := null;
  end if;

  return new;
end;
$$;

drop trigger if exists posts_calculate_discount on public.posts;
create trigger posts_calculate_discount
  before insert or update of price, original_price on public.posts
  for each row execute function public.calculate_discount();

-- Comments support exactly one level of replies: a reply may not itself be
-- replied to, and a reply must belong to the same post as its parent.
create or replace function public.enforce_comment_depth()
returns trigger
language plpgsql
as $$
declare
  parent record;
begin
  if new.parent_comment_id is null then
    return new;
  end if;

  select id, post_id, parent_comment_id
    into parent
    from public.comments
   where id = new.parent_comment_id;

  if not found then
    raise exception 'Parent comment does not exist';
  end if;

  if parent.parent_comment_id is not null then
    raise exception 'Only one level of replies is supported';
  end if;

  if parent.post_id <> new.post_id then
    raise exception 'Reply must belong to the same post as its parent';
  end if;

  return new;
end;
$$;

drop trigger if exists comments_enforce_depth on public.comments;
create trigger comments_enforce_depth
  before insert or update on public.comments
  for each row execute function public.enforce_comment_depth();

-- Reputation = the sum of vote values across everything the user has posted.
create or replace function public.recalculate_reputation(target_user uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles p
     set reputation_points = coalesce((
       select sum(v.value)
         from public.votes v
         join public.posts po on po.id = v.post_id
        where po.user_id = target_user
     ), 0)
   where p.id = target_user;
$$;

create or replace function public.handle_vote_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  author uuid;
begin
  select user_id into author
    from public.posts
   where id = coalesce(new.post_id, old.post_id);

  if author is not null then
    perform public.recalculate_reputation(author);
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists votes_sync_reputation on public.votes;
create trigger votes_sync_reputation
  after insert or update or delete on public.votes
  for each row execute function public.handle_vote_change();

-- ============================================================================
-- 5. Feed view
-- ============================================================================
-- `security_invoker` makes the view run with the caller's permissions, so the
-- RLS policies on the underlying tables still apply.

drop view if exists public.posts_with_stats;
create view public.posts_with_stats
with (security_invoker = true)
as
select
  p.id,
  p.user_id,
  p.title,
  p.description,
  p.price,
  p.original_price,
  p.discount_percent,
  p.source_type,
  p.source_url,
  p.image_url,
  p.category_id,
  p.created_at,
  p.expires_at,
  p.status,
  prof.username        as author_username,
  prof.avatar_url      as author_avatar_url,
  prof.reputation_points as author_reputation,
  c.name               as category_name,
  c.slug               as category_slug,
  coalesce(v.score, 0)::integer         as score,
  coalesce(v.upvotes, 0)::integer       as upvotes,
  coalesce(v.downvotes, 0)::integer     as downvotes,
  coalesce(cm.comment_count, 0)::integer as comment_count,
  (p.expires_at is not null and p.expires_at <= now()) as is_expired,
  -- Reddit-ish gravity: score decayed by age so fresh bargains surface.
  (
    (coalesce(v.score, 0) + 1)::numeric
    / power((extract(epoch from (now() - p.created_at)) / 3600.0) + 2.0, 1.5)
  ) as hot_score
from public.posts p
join public.profiles prof on prof.id = p.user_id
left join public.categories c on c.id = p.category_id
left join (
  select
    post_id,
    sum(value)                            as score,
    count(*) filter (where value = 1)     as upvotes,
    count(*) filter (where value = -1)    as downvotes
  from public.votes
  group by post_id
) v on v.post_id = p.id
left join (
  select post_id, count(*) as comment_count
  from public.comments
  group by post_id
) cm on cm.post_id = p.id;

grant select on public.posts_with_stats to anon, authenticated;

-- Comments joined to their author, so the client can render a thread from a
-- single flat query.
drop view if exists public.comments_with_author;
create view public.comments_with_author
with (security_invoker = true)
as
select
  c.id,
  c.post_id,
  c.user_id,
  c.parent_comment_id,
  c.body,
  c.created_at,
  prof.username   as author_username,
  prof.avatar_url as author_avatar_url
from public.comments c
join public.profiles prof on prof.id = c.user_id;

grant select on public.comments_with_author to anon, authenticated;

-- ============================================================================
-- 6. Row Level Security
-- ============================================================================

alter table public.profiles   enable row level security;
alter table public.categories enable row level security;
alter table public.posts      enable row level security;
alter table public.comments   enable row level security;
alter table public.votes      enable row level security;
alter table public.reports    enable row level security;

-- profiles ------------------------------------------------------------------
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- categories ----------------------------------------------------------------
drop policy if exists "Categories are viewable by everyone" on public.categories;
create policy "Categories are viewable by everyone"
  on public.categories for select
  using (true);

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- posts ---------------------------------------------------------------------
drop policy if exists "Active posts are viewable by everyone" on public.posts;
create policy "Active posts are viewable by everyone"
  on public.posts for select
  using (
    status <> 'removed'
    or auth.uid() = user_id
    or public.is_admin()
  );

drop policy if exists "Members who accepted the terms can post" on public.posts;
create policy "Members who accepted the terms can post"
  on public.posts for insert
  to authenticated
  with check (auth.uid() = user_id and public.has_accepted_terms());

drop policy if exists "Users can update their own posts" on public.posts;
create policy "Users can update their own posts"
  on public.posts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own posts" on public.posts;
create policy "Users can delete their own posts"
  on public.posts for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins can moderate posts" on public.posts;
create policy "Admins can moderate posts"
  on public.posts for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete posts" on public.posts;
create policy "Admins can delete posts"
  on public.posts for delete
  to authenticated
  using (public.is_admin());

-- comments ------------------------------------------------------------------
drop policy if exists "Comments are viewable by everyone" on public.comments;
create policy "Comments are viewable by everyone"
  on public.comments for select
  using (true);

drop policy if exists "Members who accepted the terms can comment" on public.comments;
create policy "Members who accepted the terms can comment"
  on public.comments for insert
  to authenticated
  with check (auth.uid() = user_id and public.has_accepted_terms());

drop policy if exists "Users can update their own comments" on public.comments;
create policy "Users can update their own comments"
  on public.comments for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own comments" on public.comments;
create policy "Users can delete their own comments"
  on public.comments for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins can delete comments" on public.comments;
create policy "Admins can delete comments"
  on public.comments for delete
  to authenticated
  using (public.is_admin());

-- votes ---------------------------------------------------------------------
drop policy if exists "Votes are viewable by everyone" on public.votes;
create policy "Votes are viewable by everyone"
  on public.votes for select
  using (true);

drop policy if exists "Users can cast their own votes" on public.votes;
create policy "Users can cast their own votes"
  on public.votes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can change their own votes" on public.votes;
create policy "Users can change their own votes"
  on public.votes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can remove their own votes" on public.votes;
create policy "Users can remove their own votes"
  on public.votes for delete
  to authenticated
  using (auth.uid() = user_id);

-- reports -------------------------------------------------------------------
drop policy if exists "Users can file reports" on public.reports;
create policy "Users can file reports"
  on public.reports for insert
  to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists "Reporters and admins can read reports" on public.reports;
create policy "Reporters and admins can read reports"
  on public.reports for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_admin());

drop policy if exists "Admins can resolve reports" on public.reports;
create policy "Admins can resolve reports"
  on public.reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete reports" on public.reports;
create policy "Admins can delete reports"
  on public.reports for delete
  to authenticated
  using (public.is_admin());

-- Table privileges. Supabase grants these to the API roles by default; being
-- explicit keeps the migration correct on any project. RLS above decides which
-- *rows* each role actually sees.
grant usage on schema public to anon, authenticated;

grant select on
  public.profiles, public.categories, public.posts, public.comments, public.votes
  to anon, authenticated;

grant insert, update, delete on
  public.profiles, public.posts, public.comments, public.votes
  to authenticated;

grant select, insert, update, delete on public.reports to authenticated;
grant insert, update, delete on public.categories to authenticated;

-- ============================================================================
-- 7. Storage — post images
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'post-images',
  'post-images',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Post images are publicly readable" on storage.objects;
create policy "Post images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'post-images');

-- Uploads live under a folder named after the uploader's user id, so a user can
-- only write inside their own folder.
drop policy if exists "Users can upload their own post images" on storage.objects;
create policy "Users can upload their own post images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their own post images" on storage.objects;
create policy "Users can update their own post images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own post images" on storage.objects;
create policy "Users can delete their own post images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- 8. Seed categories
-- ============================================================================

insert into public.categories (name, slug) values
  ('Electronics',        'electronics'),
  ('Home & Garden',      'home-garden'),
  ('Fashion',            'fashion'),
  ('Groceries',          'groceries'),
  ('Toys & Games',       'toys-games'),
  ('Baby & Kids',        'baby-kids'),
  ('Beauty & Health',    'beauty-health'),
  ('Sports & Outdoors',  'sports-outdoors'),
  ('Books & Media',      'books-media'),
  ('Travel & Days Out',  'travel-days-out'),
  ('Motoring',           'motoring'),
  ('Other',              'other')
on conflict (slug) do nothing;
