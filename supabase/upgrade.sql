-- Run this ONCE in Supabase (SQL Editor -> New query -> paste -> Run) to switch on visitor analytics.
-- It is safe to run more than once. Your existing content and images are not touched.

create table if not exists public.site_events (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  type       text not null,
  label      text,
  ref        text,
  device     text,
  sid        text
);
create index if not exists site_events_created_idx on public.site_events (created_at desc);
alter table public.site_events enable row level security;

-- Visitors may ADD an event (short, anonymous). They can never read, change or delete anything.
drop policy if exists "anyone can record an event" on public.site_events;
create policy "anyone can record an event" on public.site_events
  for insert to anon, authenticated
  with check (
    char_length(type) between 1 and 40
    and char_length(coalesce(label, '')) <= 120
    and char_length(coalesce(ref, ''))   <= 80
    and char_length(coalesce(device, '')) <= 12
    and char_length(coalesce(sid, ''))   <= 24
  );

-- Only you can read or prune the stats.
drop policy if exists "owner reads events" on public.site_events;
create policy "owner reads events" on public.site_events
  for select to authenticated using ((auth.jwt() ->> 'email') = 'segun.ogunsunlade@gmail.com');

drop policy if exists "owner deletes events" on public.site_events;
create policy "owner deletes events" on public.site_events
  for delete to authenticated using ((auth.jwt() ->> 'email') = 'segun.ogunsunlade@gmail.com');
