-- Блестяшки 3DS: открытки. Вставь в Supabase -> SQL Editor -> Run (тот же проект, что и свечи).
-- Ключ publishable публичный: любой может читать открытки и отправить новую. Удалять и менять нельзя.

create table if not exists public.cards (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  card       smallint not null check (card between 0 and 63),                  -- which postcard
  name       text not null check (char_length(btrim(name)) between 1 and 30),  -- for whom
  sender     text check (sender is null or char_length(sender) between 1 and 30), -- from whom (optional)
  lang       text check (lang in ('ru', 'en'))
);
create index if not exists cards_created on public.cards (created_at desc);
create index if not exists cards_name on public.cards (lower(btrim(name)));

alter table public.cards enable row level security;
revoke all on public.cards from anon, authenticated;
grant select (id, created_at, card, name, sender, lang) on public.cards to anon;
grant insert (card, name, sender, lang) on public.cards to anon;

drop policy if exists cards_read on public.cards;
drop policy if exists cards_add on public.cards;
create policy cards_read on public.cards for select to anon using (true);
create policy cards_add on public.cards for insert to anon with check (true);

-- the list of names on the site: who got how many cards
create or replace function public.card_names() returns table (name text, n bigint, last_at timestamptz)
language sql stable security definer set search_path = public as $$
  select min(btrim(name)), count(*), max(created_at)
  from cards group by lower(btrim(name)) order by max(created_at) desc limit 500;
$$;

create or replace function public.card_total() returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from cards;
$$;

revoke all on function public.card_names(), public.card_total() from public;
grant execute on function public.card_names(), public.card_total() to anon;
