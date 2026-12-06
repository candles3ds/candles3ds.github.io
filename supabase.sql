-- Candles 3DS database. Paste into Supabase -> SQL Editor -> Run.
-- The anon key is public: anyone may read candles, light one, donate to the dome
-- and remove a candle only with its secret (known only to the 3DS that lit it).

create table if not exists public.candles (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  type       smallint not null check (type in (0, 1)),          -- 0 health, 1 in memory
  size       smallint not null check (size between 0 and 2),    -- 1 h / 6 h / 24 h
  slot       smallint check (slot between 0 and 11),            -- holder on the stand
  name       text not null check (char_length(name) between 1 and 40),
  lang       text check (lang in ('ru', 'en')),
  removed    boolean not null default false,
  secret     text not null check (char_length(secret) between 16 and 64)
);
create index if not exists candles_created on public.candles (created_at desc);
create index if not exists candles_secret on public.candles (secret);

create table if not exists public.donations (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  cents      integer not null check (cents between 1 and 100000),
  lang       text check (lang in ('ru', 'en'))
);

alter table public.candles enable row level security;
alter table public.donations enable row level security;

revoke all on public.candles, public.donations from anon, authenticated;
grant select (id, created_at, type, size, slot, name, lang, removed) on public.candles to anon;
grant insert (type, size, slot, name, lang, secret) on public.candles to anon;
grant insert (cents, lang) on public.donations to anon;

drop policy if exists candles_read on public.candles;
drop policy if exists candles_add on public.candles;
drop policy if exists donations_add on public.donations;
create policy candles_read on public.candles for select to anon using (true);
create policy candles_add on public.candles for insert to anon with check (removed = false);
create policy donations_add on public.donations for insert to anon with check (true);

-- remove your own candle (the 3DS sends the secret it made when lighting it)
create or replace function public.remove_candle(p_secret text) returns void
language sql security definer set search_path = public as $$
  update candles set removed = true where secret = p_secret;
$$;

-- totals for the website and the 3DS: candles ever lit and the dome repair fund
create or replace function public.stats() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'candles',    (select count(*) from candles),
    'fund_cents', (select coalesce(sum(cents), 0) from donations)
  );
$$;

revoke all on function public.remove_candle(text), public.stats() from public;
grant execute on function public.remove_candle(text), public.stats() to anon;
