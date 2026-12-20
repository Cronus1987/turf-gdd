-- Turf Pilot cloud setup. Paste this whole file into Supabase > SQL Editor and press Run.
-- Safe to run again: it only adds what's missing.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ---------- synced app data ----------
create table if not exists public.records (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null,
  id text not null,
  data jsonb not null,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);
create index if not exists records_user_updated on public.records (user_id, updated_at);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := clock_timestamp(); return new; end $$;
drop trigger if exists records_touch on public.records;
create trigger records_touch before insert or update on public.records for each row execute function public.touch_updated_at();

alter table public.records enable row level security;
drop policy if exists "own records" on public.records;
create policy "own records" on public.records for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- photos ----------
insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict (id) do nothing;
drop policy if exists "turf photos select" on storage.objects;
drop policy if exists "turf photos insert" on storage.objects;
drop policy if exists "turf photos update" on storage.objects;
drop policy if exists "turf photos delete" on storage.objects;
create policy "turf photos select" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "turf photos insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "turf photos update" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "turf photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- push notifications (iPad / web) ----------
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh text not null,
  auth text not null,
  tz text,
  origin text,
  device text,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "own subs" on public.push_subs;
create policy "own subs" on public.push_subs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Only real push services (Apple, Google, Mozilla, Microsoft). The reminder function checks this too.
alter table public.push_subs drop constraint if exists push_subs_endpoint_ok;
alter table public.push_subs add constraint push_subs_endpoint_ok check (
  endpoint ~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/'
) not valid;

create table if not exists public.push_requests (
  id bigserial primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('test', 'check')),
  created_at timestamptz not null default now(),
  done_at timestamptz
);
alter table public.push_requests enable row level security;
drop policy if exists "own requests" on public.push_requests;
create policy "own requests" on public.push_requests for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.notified (
  user_id uuid not null references auth.users on delete cascade,
  key text not null,
  at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.notified enable row level security;

create table if not exists public.daily_runs (
  user_id uuid primary key references auth.users on delete cascade,
  last_date date,
  last_error text,
  at timestamptz default now()
);
alter table public.daily_runs enable row level security;
drop policy if exists "own runs" on public.daily_runs;
create policy "own runs" on public.daily_runs for select to authenticated using (user_id = auth.uid());

-- Private settings for the reminder job. No policies, so only the functions below can read it.
create table if not exists public.app_config (key text primary key, value text not null);
alter table public.app_config enable row level security;
insert into public.app_config (key, value)
  values ('cron_key', replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
  on conflict (key) do nothing;
insert into public.app_config (key, value) values ('project_url', 'https://hrzlvzqbbakltzvexzlu.supabase.co')
  on conflict (key) do update set value = excluded.value;
insert into public.app_config (key, value) values ('publishable_key', 'sb_publishable_jcWJQTljJZSruf4wX7_-ew_CKyfLj1_')
  on conflict (key) do update set value = excluded.value;

-- ---------- functions used by the app and the reminder job ----------
create or replace function public.get_vapid_public() returns text
language sql security definer set search_path = public stable as $$
  select value from app_config where key = 'vapid_public'
$$;
revoke execute on function public.get_vapid_public() from public, anon;
grant execute on function public.get_vapid_public() to authenticated;

create or replace function public._cron_ok(k text) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from app_config where key = 'cron_key' and value = k)
$$;
revoke execute on function public._cron_ok(text) from public, anon, authenticated;

create or replace function public.cron_vapid(k text, pub text default null, priv text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not _cron_ok(k) then raise exception 'forbidden'; end if;
  if pub is not null and priv is not null then
    insert into app_config (key, value) values ('vapid_public', pub) on conflict (key) do nothing;
    insert into app_config (key, value) values ('vapid_private', priv) on conflict (key) do nothing;
  end if;
  return jsonb_build_object(
    'publicKey', (select value from app_config where key = 'vapid_public'),
    'privateJwk', (select value from app_config where key = 'vapid_private'));
end $$;

create or replace function public.cron_jobs(k text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not _cron_ok(k) then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(j), '[]'::jsonb) from (
    select u.user_id,
      (select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'tz', s.tz, 'origin', s.origin))
         from push_subs s where s.user_id = u.user_id) as subs,
      (select r.data from records r where r.user_id = u.user_id and r.kind = 'settings' and not r.deleted limit 1) as settings,
      (select d.last_date from daily_runs d where d.user_id = u.user_id) as last_daily,
      (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'kind', q.kind)), '[]'::jsonb)
         from push_requests q where q.user_id = u.user_id and q.done_at is null) as requests
    from (select distinct user_id from push_subs) u) j);
end $$;

create or replace function public.cron_user_data(k text, uid uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not _cron_ok(k) then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'records', (select coalesce(jsonb_agg(jsonb_build_object('kind', r.kind, 'id', r.id, 'data', r.data)), '[]'::jsonb)
                from records r where r.user_id = uid and not r.deleted),
    'notified', (select coalesce(jsonb_agg(n.key), '[]'::jsonb) from notified n where n.user_id = uid));
end $$;

create or replace function public.cron_done(k text, uid uuid, keys text[] default '{}', daily date default null,
                                            req_ids bigint[] default '{}', err text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _cron_ok(k) then raise exception 'forbidden'; end if;
  insert into notified (user_id, key) select uid, x from unnest(keys) x on conflict do nothing;
  delete from notified where user_id = uid and at < now() - interval '400 days';
  update push_requests set done_at = now() where user_id = uid and id = any(req_ids);
  insert into daily_runs (user_id, last_date, last_error, at) values (uid, daily, err, now())
    on conflict (user_id) do update set last_date = coalesce(excluded.last_date, daily_runs.last_date),
      last_error = excluded.last_error, at = now();
end $$;

create or replace function public.cron_drop_sub(k text, ep text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _cron_ok(k) then raise exception 'forbidden'; end if;
  delete from push_subs where endpoint = ep;
end $$;

-- ---------- account deletion ----------
-- Deletes the signed-in user. Their records, push subscriptions, requests and reminder history go with it
-- (on delete cascade). The apps delete the user's photos from storage first, because Supabase won't delete
-- a user who still owns stored files.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if exists (select 1 from storage.objects where bucket_id = 'photos' and (storage.foldername(name))[1] = uid::text) then
    raise exception 'Some photos are still stored for this account. Try again.';
  end if;
  delete from auth.users where id = uid;
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- shared product library ----------
-- One product list that every signed-in user can read. Only the library owner can change it, through
-- publish_library() below (there are no write policies on the table).
create table if not exists public.library_products (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.library_products enable row level security;
drop policy if exists "library read" on public.library_products;
create policy "library read" on public.library_products for select to authenticated using (true);

-- The owner is set once, to the first account that was created. To hand it to someone else, change the
-- value of library_owner in app_config to their user id (Authentication > Users).
insert into public.app_config (key, value)
  select 'library_owner', id::text from auth.users order by created_at limit 1
  on conflict (key) do nothing;

-- First run: the library starts as a copy of the owner's own products.
insert into public.library_products (id, data)
  select r.id, r.data from public.records r
  where r.user_id::text = (select value from public.app_config where key = 'library_owner')
    and r.kind = 'product' and not r.deleted
    and not exists (select 1 from public.library_products)
  on conflict (id) do nothing;

create or replace function public.is_library_owner() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from app_config where key = 'library_owner' and value = auth.uid()::text)
$$;
revoke execute on function public.is_library_owner() from public, anon;
grant execute on function public.is_library_owner() to authenticated;

-- Replaces the whole library with the owner's list. Returns how many products it now holds.
create or replace function public.publish_library(items jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not is_library_owner() then raise exception 'Only the library owner can publish the shared library.'; end if;
  if jsonb_typeof(items) <> 'array' then raise exception 'Expected a list of products.'; end if;
  delete from library_products l
    where not exists (select 1 from jsonb_array_elements(items) x where x->>'id' = l.id);
  insert into library_products (id, data, updated_at)
    select x->>'id', x, now() from jsonb_array_elements(items) x
    where coalesce(x->>'id', '') <> '' and coalesce(trim(x->>'name'), '') <> ''
    on conflict (id) do update set data = excluded.data, updated_at = now()
      where library_products.data is distinct from excluded.data;
  select count(*) into n from library_products;
  return n;
end $$;
revoke execute on function public.publish_library(jsonb) from public, anon;
grant execute on function public.publish_library(jsonb) to authenticated;

-- ---------- API access (explicit, in case new tables aren't exposed automatically) ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.records, public.push_subs, public.push_requests to authenticated;
grant select on public.daily_runs to authenticated;
grant select on public.library_products to authenticated;
grant usage, select on sequence public.push_requests_id_seq to authenticated;
grant execute on function public.cron_vapid(text, text, text), public.cron_jobs(text), public.cron_user_data(text, uuid),
  public.cron_done(text, uuid, text[], date, bigint[], text), public.cron_drop_sub(text, text) to anon, authenticated;

-- ---------- run the reminder function every 2 minutes ----------
-- Only the secret cron key is sent. The function takes the project address from Supabase itself.
select cron.schedule('turf-pilot-reminders', '*/2 * * * *', $job$
  select net.http_post(
    url := (select value from public.app_config where key = 'project_url') || '/functions/v1/send-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json',
                                  'apikey', (select value from public.app_config where key = 'publishable_key')),
    body := jsonb_build_object('key', (select value from public.app_config where key = 'cron_key')),
    timeout_milliseconds := 60000)
$job$);

select 'Turf Pilot setup complete' as result;
