-- Potion core migration 0002: documents (pages) + Yjs state side table
-- Per RESEARCH.md: properties are JSON on Page, editor content lives in Yjs binary
-- state, and every collection (database) is also a document.
-- See src/types/schema.ts (Page) and issue #6.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- documents: pages and database rows alike. collection_id null = standalone page.
-- ---------------------------------------------------------------------------
create table if not exists public.documents (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  -- collection_id FK is added in 0003_collections.sql once the collections
  -- table exists. We keep the column here so this migration is self-contained.
  collection_id uuid,
  parent_id     uuid references public.documents (id) on delete cascade,
  title         text not null default '',
  icon          text,
  cover_url     text,
  properties    jsonb not null default '{}'::jsonb,
  position      double precision not null default 0,
  created_by    uuid references public.users (id) on delete set null,
  updated_by    uuid references public.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  archived_at   timestamptz
);

create index if not exists documents_workspace_archived_idx
  on public.documents (workspace_id, archived_at);
create index if not exists documents_collection_id_idx
  on public.documents (collection_id);
create index if not exists documents_parent_id_idx
  on public.documents (parent_id);
create index if not exists documents_properties_gin_idx
  on public.documents using gin (properties);

-- ---------------------------------------------------------------------------
-- document_yjs_state: split off so listing documents doesn't haul binary blobs.
-- 1:1 with documents; cascades on document deletion.
-- ---------------------------------------------------------------------------
create table if not exists public.document_yjs_state (
  document_id  uuid primary key references public.documents (id) on delete cascade,
  state        bytea not null,
  state_vector bytea not null,
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at trigger (shared helper, reusable by later migrations).
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

drop trigger if exists document_yjs_state_set_updated_at on public.document_yjs_state;
create trigger document_yjs_state_set_updated_at
  before update on public.document_yjs_state
  for each row execute function public.set_updated_at();

alter table public.documents          enable row level security;
alter table public.document_yjs_state enable row level security;
