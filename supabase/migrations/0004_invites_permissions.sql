-- Potion core migration 0004: workspace invites + per-document share grants
-- Per RESEARCH.md the share model is full_access | editor | viewer and is
-- distinct from workspace roles. A row with user_id null is the workspace-wide
-- default for that document (enforced via a partial unique index).
-- See issue #12.

create extension if not exists pgcrypto;
create extension if not exists citext;

-- ---------------------------------------------------------------------------
-- workspace_invites: tokenised email invites with optional expiry.
-- Tokens are generated app-side (cryptographically random) and stored as-is.
-- ---------------------------------------------------------------------------
create table if not exists public.workspace_invites (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  email         citext not null,
  role          text not null check (role in ('owner','admin','member','guest')),
  invited_by    uuid references public.users (id) on delete set null,
  token         text not null unique,
  expires_at    timestamptz not null,
  accepted_at   timestamptz,
  created_at    timestamptz not null default now()
);

create index if not exists workspace_invites_workspace_id_idx
  on public.workspace_invites (workspace_id);
create index if not exists workspace_invites_email_idx
  on public.workspace_invites (email);

-- ---------------------------------------------------------------------------
-- document_permissions: per-document share grants.
-- user_id null  -> workspace-wide default for the document (singleton row)
-- user_id set   -> grant for a specific user
-- Effective permission = max(workspace-default row, user-specific row),
-- computed in the RLS helper landing in 0005_rls.sql.
-- ---------------------------------------------------------------------------
create table if not exists public.document_permissions (
  id          uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  user_id     uuid references public.users (id) on delete cascade,
  level       text not null check (level in ('full_access','editor','viewer')),
  granted_by  uuid references public.users (id) on delete set null,
  granted_at  timestamptz not null default now()
);

-- One row per (document_id, user_id) when user_id is non-null.
create unique index if not exists document_permissions_doc_user_uniq
  on public.document_permissions (document_id, user_id)
  where user_id is not null;

-- Exactly one workspace-default row per document (user_id is null).
create unique index if not exists document_permissions_doc_workspace_default_uniq
  on public.document_permissions (document_id)
  where user_id is null;

create index if not exists document_permissions_user_id_idx
  on public.document_permissions (user_id);

alter table public.workspace_invites     enable row level security;
alter table public.document_permissions  enable row level security;
