-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It creates the content table and the image bucket, and locks writing to YOUR email only.
-- If you ever change your admin email, change it in every place below.

-- 1) Content table ---------------------------------------------------------
create table if not exists public.site_content (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;

drop policy if exists "public reads live content" on public.site_content;
create policy "public reads live content" on public.site_content
  for select to anon, authenticated using (id = 'main');

drop policy if exists "owner reads all content" on public.site_content;
create policy "owner reads all content" on public.site_content
  for select to authenticated using ((auth.jwt() ->> 'email') = 'segun.ogunsunlade@gmail.com');

drop policy if exists "owner inserts content" on public.site_content;
create policy "owner inserts content" on public.site_content
  for insert to authenticated with check ((auth.jwt() ->> 'email') = 'segun.ogunsunlade@gmail.com');

drop policy if exists "owner updates content" on public.site_content;
create policy "owner updates content" on public.site_content
  for update to authenticated
  using ((auth.jwt() ->> 'email') = 'segun.ogunsunlade@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'segun.ogunsunlade@gmail.com');

-- 2) Image bucket (public to read, owner-only to write) --------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "public views media" on storage.objects;
create policy "public views media" on storage.objects
  for select to anon, authenticated using (bucket_id = 'media');

drop policy if exists "owner uploads media" on storage.objects;
create policy "owner uploads media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (auth.jwt() ->> 'email') = 'segun.ogunsunlade@gmail.com');

drop policy if exists "owner updates media" on storage.objects;
create policy "owner updates media" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (auth.jwt() ->> 'email') = 'segun.ogunsunlade@gmail.com')
  with check (bucket_id = 'media' and (auth.jwt() ->> 'email') = 'segun.ogunsunlade@gmail.com');

drop policy if exists "owner deletes media" on storage.objects;
create policy "owner deletes media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (auth.jwt() ->> 'email') = 'segun.ogunsunlade@gmail.com');
