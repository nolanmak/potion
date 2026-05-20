-- 0003_views.sql — per-database view configs (table / board / gallery).
-- Matches src/types/schema.ts (View, ViewConfig) and docs/RESEARCH.md key
-- decision #5: views are config objects, not data. A view is a lens over a
-- database page's rows.

create extension if not exists pgcrypto;

create table if not exists public.views (
  id           uuid primary key default gen_random_uuid(),
  database_id  uuid not null references public.pages (id) on delete cascade,
  name         text not null,
  type         text not null check (type in ('table','board','gallery')),
  config       jsonb not null default '{}'::jsonb,
  filter       jsonb,
  sorts        jsonb not null default '[]'::jsonb,
  position     double precision not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists views_database_id_idx
  on public.views (database_id);

drop trigger if exists views_set_updated_at on public.views;
create trigger views_set_updated_at
  before update on public.views
  for each row execute function public.set_updated_at();

alter table public.views enable row level security;
