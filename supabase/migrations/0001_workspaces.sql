-- Potion core migration 0001: identity & tenancy
-- Tables: users (mirrors auth.users), workspaces, workspace_memberships
-- See src/types/schema.ts (User, Workspace, WorkspaceMember) and issue #4.

create extension if not exists pgcrypto;
create extension if not exists citext;

-- ---------------------------------------------------------------------------
-- users: public mirror of auth.users. id is the same uuid as auth.users.id.
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       citext not null unique,
  name        text,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- workspaces
-- ---------------------------------------------------------------------------
create table if not exists public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  icon_url    text,
  created_by  uuid references public.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  constraint workspaces_slug_url_safe
    check (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$')
);

-- ---------------------------------------------------------------------------
-- workspace_memberships
-- ---------------------------------------------------------------------------
create table if not exists public.workspace_memberships (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id      uuid not null references public.users (id) on delete cascade,
  role         text not null check (role in ('owner', 'admin', 'member', 'guest')),
  joined_at    timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index if not exists workspace_memberships_user_id_idx
  on public.workspace_memberships (user_id);
create index if not exists workspace_memberships_workspace_id_idx
  on public.workspace_memberships (workspace_id);

-- ---------------------------------------------------------------------------
-- Auto-provision public.users when auth.users gets a new row.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ---------------------------------------------------------------------------
-- Enable RLS now; concrete policies land in 0005_rls.sql (Lane C).
-- ---------------------------------------------------------------------------
alter table public.users                 enable row level security;
alter table public.workspaces            enable row level security;
alter table public.workspace_memberships enable row level security;
