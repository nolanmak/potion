-- 0002_pages.sql — the single Page table (pages and database rows alike).
-- Matches src/types/schema.ts (Page) and docs/RESEARCH.md key decisions #1, #2.
--
-- A page with type='database' is a database; it holds the property schema in
-- `schema` JSONB. Its rows are pages with `database_id` pointing back at it.
-- Sidebar tree nesting uses `parent_page_id` (self-FK). Database rows do not
-- live in the sidebar tree, so they keep `parent_page_id` null and use
-- `database_id` instead — no overloaded parent id.
--
-- Editor content lives in Yjs binary state and is persisted by Hocuspocus
-- via its built-in Postgres adapter — there is no Yjs state column here.

create extension if not exists pgcrypto;

create table if not exists public.pages (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  type            text not null check (type in ('page','database')),
  parent_page_id  uuid references public.pages (id) on delete cascade,
  database_id     uuid references public.pages (id) on delete cascade,
  title           text not null default '',
  icon            text,
  cover_url       text,
  properties      jsonb,
  schema          jsonb,
  position        double precision not null default 0,
  created_by      uuid references public.users (id) on delete set null,
  updated_by      uuid references public.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  archived_at     timestamptz
);

create index if not exists pages_workspace_archived_idx
  on public.pages (workspace_id, archived_at);
create index if not exists pages_parent_page_id_idx
  on public.pages (parent_page_id);
create index if not exists pages_database_id_idx
  on public.pages (database_id);
create index if not exists pages_properties_gin_idx
  on public.pages using gin (properties);

-- Shared updated_at helper, reused by later migrations.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists pages_set_updated_at on public.pages;
create trigger pages_set_updated_at
  before update on public.pages
  for each row execute function public.set_updated_at();

alter table public.pages enable row level security;
