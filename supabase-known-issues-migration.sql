-- Sovereign County RP: add the public Known Issues tracker.
-- Run once in Supabase SQL Editor after the main schema is installed.

create table if not exists public.known_issues (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null default current_date,
  category text not null default 'GENERAL',
  title text not null,
  description text not null,
  status text not null default 'reported' check (status in ('reported','investigating','identified','in_progress','monitoring','resolved')),
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists known_issues_public_order_idx
  on public.known_issues(is_published,sort_order,updated_at desc);

alter table public.known_issues enable row level security;

create policy "public reads published known issues"
  on public.known_issues for select to anon, authenticated
  using (is_published or public.has_staff_permission('known_issues'));

create policy "authorized staff manages known issues"
  on public.known_issues for all to authenticated
  using (public.has_staff_permission('known_issues'))
  with check (public.has_staff_permission('known_issues'));

grant select on public.known_issues to anon, authenticated;
grant insert, update, delete on public.known_issues to authenticated;
