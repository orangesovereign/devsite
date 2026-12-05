-- Sovereign County Development Ledger: Supabase schema and access policies
-- Run this once in Supabase SQL Editor. Public reads are safe; all writes use RLS.

create extension if not exists pgcrypto;

create table if not exists public.staff_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'County Staff',
  role text not null default 'editor' check (role in ('owner','admin','editor')),
  permissions jsonb not null default '{"roadmap":false,"field_notes":false,"journal":false,"known_issues":false,"settings":false}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id boolean primary key default true check (id),
  server_status text not null default 'Soft launch',
  status_label text not null default 'LIVE TESTING',
  status_description text not null default 'We are open for play while staff monitor stability and collect reports.',
  status_updated_at date not null default current_date,
  ticker_title text not null default 'COUNTY NOTICE',
  ticker_message text not null default 'Updates from Sovereign County staff.',
  announcement_title text not null default 'The county is taking shape.',
  announcement_body text not null default 'Check back for the latest news from Sovereign County RP.',
  announcement_date date not null default current_date,
  next_item_title text not null default 'Soft launch stability pass',
  next_item_description text not null default 'Player reports, script checks, and the details that surface in a living world.',
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (true) on conflict (id) do nothing;

create table if not exists public.roadmap_items (
  id uuid primary key default gen_random_uuid(),
  area text not null,
  title text not null,
  description text not null default '',
  status text not null default 'planned' check (status in ('planned','in-progress','complete')),
  progress integer not null default 0 check (progress between 0 and 100),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.roadmap_items add column if not exists created_at timestamptz not null default now();

create table if not exists public.field_notes (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null default current_date,
  category text not null default 'UPDATE',
  title text not null,
  body text not null,
  tag text not null default 'POSTED',
  kind text not null default 'note' check (kind in ('','fix','note')),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.journal_posts (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null default current_date,
  category text not null default 'STAFF',
  title text not null,
  body text not null,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

create index if not exists known_issues_public_order_idx on public.known_issues(is_published,sort_order,updated_at desc);
create index if not exists roadmap_items_sort_order_idx on public.roadmap_items(sort_order, created_at);
create index if not exists field_notes_published_date_idx on public.field_notes(is_published, entry_date desc);
create index if not exists journal_posts_published_date_idx on public.journal_posts(is_published, entry_date desc);

create or replace function public.has_staff_permission(permission_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.staff_profiles p
    where p.user_id = auth.uid()
      and (p.role in ('owner','admin') or coalesce((p.permissions ->> permission_name)::boolean, false))
  );
$$;

create or replace function public.is_county_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.staff_profiles p where p.user_id = auth.uid() and p.role = 'owner');
$$;

alter table public.staff_profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.roadmap_items enable row level security;
alter table public.field_notes enable row level security;
alter table public.journal_posts enable row level security;
alter table public.known_issues enable row level security;

drop policy if exists "staff can read own profile" on public.staff_profiles;
create policy "staff can read own profile" on public.staff_profiles for select to authenticated
using (user_id = auth.uid() or public.is_county_owner());
drop policy if exists "owner manages staff profiles" on public.staff_profiles;
create policy "owner manages staff profiles" on public.staff_profiles for all to authenticated
using (public.is_county_owner()) with check (public.is_county_owner());

drop policy if exists "public reads site settings" on public.site_settings;
create policy "public reads site settings" on public.site_settings for select to anon, authenticated using (true);
drop policy if exists "authorized staff updates settings" on public.site_settings;
create policy "authorized staff updates settings" on public.site_settings for update to authenticated
using (public.has_staff_permission('settings')) with check (public.has_staff_permission('settings'));

drop policy if exists "public reads roadmap" on public.roadmap_items;
create policy "public reads roadmap" on public.roadmap_items for select to anon, authenticated using (true);
drop policy if exists "authorized staff manages roadmap" on public.roadmap_items;
create policy "authorized staff manages roadmap" on public.roadmap_items for all to authenticated
using (public.has_staff_permission('roadmap')) with check (public.has_staff_permission('roadmap'));

drop policy if exists "public reads published field notes" on public.field_notes;
create policy "public reads published field notes" on public.field_notes for select to anon, authenticated using (is_published or public.has_staff_permission('field_notes'));
drop policy if exists "authorized staff manages field notes" on public.field_notes;
create policy "authorized staff manages field notes" on public.field_notes for all to authenticated
using (public.has_staff_permission('field_notes')) with check (public.has_staff_permission('field_notes'));

drop policy if exists "public reads published known issues" on public.known_issues;
create policy "public reads published known issues" on public.known_issues for select to anon, authenticated
using (is_published or public.has_staff_permission('known_issues'));
drop policy if exists "authorized staff manages known issues" on public.known_issues;
create policy "authorized staff manages known issues" on public.known_issues for all to authenticated
using (public.has_staff_permission('known_issues')) with check (public.has_staff_permission('known_issues'));

drop policy if exists "public reads published journal" on public.journal_posts;
create policy "public reads published journal" on public.journal_posts for select to anon, authenticated using (is_published or public.has_staff_permission('journal'));
drop policy if exists "authorized staff manages journal" on public.journal_posts;
create policy "authorized staff manages journal" on public.journal_posts for all to authenticated
using (public.has_staff_permission('journal')) with check (public.has_staff_permission('journal'));


-- Optional starter content. Remove or replace these sample rows in the admin area.
do $$
begin
  if not exists (select 1 from public.roadmap_items) then
    insert into public.roadmap_items (area,title,description,status,progress,sort_order) values
    ('CORE EXPERIENCE','Soft launch stability pass','Triage player reports, tighten rough edges, and keep core play feeling dependable.','in-progress',62,1),
    ('COMMUNITY','Rule Zero & player onboarding','Make expectations clear and welcoming from the first application through first session.','in-progress',70,2),
    ('LAW & ORDER','Law and Order suite','Build the tools and procedures that help lawmen create fair, grounded scenes.','in-progress',48,3),
    ('MEDICAL','Medical department tools','Support medical roleplay with clear workflows, records, training, and staff oversight.','complete',100,4),
    ('ECONOMY','County businesses & professions','Connect work, ownership, and services into an economy players can shape.','in-progress',35,5),
    ('WORLD SYSTEMS','Ranching, stables & livestock','Give ranchers, horse trainers, and animal keepers meaningful work across the county.','planned',0,6),
    ('COUNTY SERVICES','Housing & real estate','Create a practical way to find, manage, and own property across the county.','planned',0,7),
    ('WORLD SYSTEMS','Crafting, hunting & gathering','Round out the everyday systems that make the world feel lived in.','in-progress',28,8),
    ('COMMUNITY','Development dashboard','Keep public progress, daily changes, and staff announcements visible in one place.','in-progress',40,9);
  end if;
  if not exists (select 1 from public.field_notes) then
    insert into public.field_notes (entry_date,category,title,body,tag,kind,is_published) values
    ('2026-12-04','SOFT LAUNCH','First day in the county','The soft launch is underway. Staff are watching stability while players help us find the seams.','LIVE','',true),
    ('2026-12-03','FIX','Medical workflow polish','Adjusted department flows ahead of launch and clarified the staff review steps.','FIXED','fix',true),
    ('2026-12-02','COMMUNITY','Rule Zero added to onboarding','The welcome path now puts shared expectations and player safety front and center.','SHIPPED','note',true);
  end if;
  if not exists (select 1 from public.journal_posts) then
    insert into public.journal_posts (entry_date,category,title,body,is_published) values
    ('2026-12-04','STAFF','Soft launch: come help us fill the world','We have spent months building toward this opening. The county is live for testing, and every session helps us learn what needs attention.',true),
    ('2026-11-27','COMMUNITY','The promise behind Rule Zero','Sovereign County should be a place every person can enjoy without carrying the usual server-side ugliness into their play.',true),
    ('2026-11-18','DEVELOPMENT','Building a county one system at a time','A look at the practical work behind the world: interconnected tools, deliberate pacing, and room for player stories.',true);
  end if;
end $$;
 grant select on public.site_settings, public.roadmap_items, public.field_notes, public.journal_posts to anon, authenticated;
grant update on public.site_settings to authenticated;
grant insert, update, delete on public.roadmap_items, public.field_notes, public.journal_posts, public.known_issues to authenticated;
grant select on public.known_issues to anon, authenticated;
grant select, insert, update, delete on public.staff_profiles to authenticated;
grant execute on function public.has_staff_permission(text), public.is_county_owner() to authenticated;

