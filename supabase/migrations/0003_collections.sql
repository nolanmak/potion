-- Potion core migration 0003: collections (databases), property defs, views
-- Per RESEARCH.md every collection is backed by a document. Property def ids
-- are short Notion-style stable text ids so they can key documents.properties.
-- See src/types/schema.ts (PropertyDef, View, ViewConfig) and issue #9.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- collections: the database object. document_id points at the host page.
-- default_view_id FK is added after collection_views exists (below).
-- ---------------------------------------------------------------------------
create table if not exists public.collections (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  document_id     uuid not null references public.documents (id) on delete cascade,
  name            text,
  icon            text,
  default_view_id uuid,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (document_id)
);

create index if not exists collections_workspace_id_idx
  on public.collections (workspace_id);

-- Close the cycle from 0002: documents.collection_id -> collections.id.
alter table public.documents
  drop constraint if exists documents_collection_id_fkey;
alter table public.documents
  add constraint documents_collection_id_fkey
  foreign key (collection_id)
  references public.collections (id)
  on delete set null;

-- ---------------------------------------------------------------------------
-- collection_property_defs: ordered, stable text-id columns per collection.
-- Composite PK keeps the id short & stable within its collection.
-- ---------------------------------------------------------------------------
create table if not exists public.collection_property_defs (
  id            text not null,
  collection_id uuid not null references public.collections (id) on delete cascade,
  name          text not null,
  type          text not null check (type in (
    'title','text','number','select','multi_select','status',
    'date','person','checkbox','url','email','relation'
  )),
  config        jsonb not null default '{}'::jsonb,
  position      double precision not null default 0,
  created_at    timestamptz not null default now(),
  primary key (collection_id, id)
);

create index if not exists collection_property_defs_collection_id_idx
  on public.collection_property_defs (collection_id);

-- ---------------------------------------------------------------------------
-- collection_views: table / board / gallery configs over a collection.
-- ---------------------------------------------------------------------------
create table if not exists public.collection_views (
  id            uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections (id) on delete cascade,
  name          text not null,
  type          text not null check (type in ('table','board','gallery')),
  config        jsonb not null default '{}'::jsonb,
  filter        jsonb,
  sorts         jsonb not null default '[]'::jsonb,
  position      double precision not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists collection_views_collection_id_idx
  on public.collection_views (collection_id);

-- default_view_id FK, added now that the target table exists.
alter table public.collections
  drop constraint if exists collections_default_view_id_fkey;
alter table public.collections
  add constraint collections_default_view_id_fkey
  foreign key (default_view_id)
  references public.collection_views (id)
  on delete set null;

-- updated_at triggers (function defined in 0002_documents.sql).
drop trigger if exists collections_set_updated_at on public.collections;
create trigger collections_set_updated_at
  before update on public.collections
  for each row execute function public.set_updated_at();

drop trigger if exists collection_views_set_updated_at on public.collection_views;
create trigger collection_views_set_updated_at
  before update on public.collection_views
  for each row execute function public.set_updated_at();

alter table public.collections              enable row level security;
alter table public.collection_property_defs enable row level security;
alter table public.collection_views         enable row level security;
