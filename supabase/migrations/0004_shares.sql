-- 0004_shares.sql — link-based per-page sharing with token + access level.
-- Matches src/types/schema.ts (Share) and docs/RESEARCH.md key decision #6:
-- a single `shares` table replaces separate invite + per-page permission
-- tables for the hackathon. Workspace-level roles live on
-- workspace_memberships.

create extension if not exists pgcrypto;

create table if not exists public.shares (
  id          uuid primary key default gen_random_uuid(),
  page_id     uuid not null references public.pages (id) on delete cascade,
  token       text not null unique,
  access      text not null check (access in ('read','write')),
  created_by  uuid references public.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz,
  revoked_at  timestamptz
);

create index if not exists shares_page_id_idx
  on public.shares (page_id);

alter table public.shares enable row level security;
