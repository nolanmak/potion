-- ============================================================
-- 0005_rls.sql — Row-Level Security policies for the 6-table model.
-- ============================================================
-- Matches src/types/schema.ts and docs/RESEARCH.md.
--
-- Policy matrix (rough):
--   table                  | select                       | insert            | update           | delete
--   -----------------------|------------------------------|-------------------|------------------|-----------------------
--   users                  | self OR shares-workspace     | self              | self             | (none)
--   workspaces             | workspace member             | self as created_by| owner/admin      | owner only
--   workspace_memberships  | self OR same-workspace       | owner/admin       | owner/admin      | owner/admin
--   pages                  | workspace member (live) OR   | workspace member  | workspace member | creator OR
--                          |   creator/admin on archived  |                   |                  |   workspace admin
--   views                  | workspace member of parent   | workspace member  | workspace member | workspace member
--                          |   database page              |                   |                  |
--   shares                 | workspace member of page     | workspace member  | creator OR admin | creator OR admin
--
-- Token-bearer access to a shared page (read/write via Share.token) is NOT
-- represented in these policies. It is handled by a server-side RPC that
-- uses the service-role key, validates the token, and returns the page
-- payload directly. This keeps RLS itself simple and JWT-only.
--
-- Helper functions live in a `private` schema with SECURITY DEFINER and a
-- locked-down search_path to avoid policy recursion + search-path injection.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to postgres, anon, authenticated, service_role;

-- ------------------------------------------------------------
-- Helper functions
-- ------------------------------------------------------------

create or replace function private.is_workspace_member(workspace_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.workspace_memberships m
    where m.workspace_id = workspace_uuid
      and m.user_id = auth.uid()
  );
$$;

create or replace function private.is_workspace_admin(workspace_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.workspace_memberships m
    where m.workspace_id = workspace_uuid
      and m.user_id = auth.uid()
      and m.role in ('owner','admin')
  );
$$;

create or replace function private.is_workspace_owner(workspace_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.workspace_memberships m
    where m.workspace_id = workspace_uuid
      and m.user_id = auth.uid()
      and m.role = 'owner'
  );
$$;

-- Look up the workspace that owns a given page. Used by views/shares
-- policies so they piggyback on the page's workspace membership.
create or replace function private.page_workspace(page_uuid uuid)
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select workspace_id from public.pages where id = page_uuid;
$$;

-- ------------------------------------------------------------
-- Enable + force RLS on every table
-- ------------------------------------------------------------

alter table public.users                 enable row level security;
alter table public.users                 force  row level security;
alter table public.workspaces            enable row level security;
alter table public.workspaces            force  row level security;
alter table public.workspace_memberships enable row level security;
alter table public.workspace_memberships force  row level security;
alter table public.pages                 enable row level security;
alter table public.pages                 force  row level security;
alter table public.views                 enable row level security;
alter table public.views                 force  row level security;
alter table public.shares                enable row level security;
alter table public.shares                force  row level security;

-- ------------------------------------------------------------
-- users
-- ------------------------------------------------------------

create policy users_select_self_or_shared
  on public.users for select
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.workspace_memberships m1
      join public.workspace_memberships m2 on m2.workspace_id = m1.workspace_id
      where m1.user_id = auth.uid()
        and m2.user_id = public.users.id
    )
  );

create policy users_insert_self
  on public.users for insert
  with check (id = auth.uid());

create policy users_update_self
  on public.users for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- ------------------------------------------------------------
-- workspaces
-- ------------------------------------------------------------

create policy workspaces_select_member
  on public.workspaces for select
  using (private.is_workspace_member(id));

create policy workspaces_insert_authenticated
  on public.workspaces for insert
  with check (auth.uid() is not null and created_by = auth.uid());

create policy workspaces_update_admin
  on public.workspaces for update
  using (private.is_workspace_admin(id))
  with check (private.is_workspace_admin(id));

create policy workspaces_delete_owner
  on public.workspaces for delete
  using (private.is_workspace_owner(id));

-- ------------------------------------------------------------
-- workspace_memberships
-- ------------------------------------------------------------

create policy memberships_select_self_or_same_workspace
  on public.workspace_memberships for select
  using (
    user_id = auth.uid()
    or private.is_workspace_member(workspace_id)
  );

create policy memberships_insert_admin
  on public.workspace_memberships for insert
  with check (private.is_workspace_admin(workspace_id));

create policy memberships_update_admin
  on public.workspace_memberships for update
  using (private.is_workspace_admin(workspace_id))
  with check (private.is_workspace_admin(workspace_id));

create policy memberships_delete_admin
  on public.workspace_memberships for delete
  using (private.is_workspace_admin(workspace_id));

-- ------------------------------------------------------------
-- pages
-- ------------------------------------------------------------

create policy pages_select_member
  on public.pages for select
  using (
    private.is_workspace_member(workspace_id)
    and (
      archived_at is null
      or created_by = auth.uid()
      or private.is_workspace_admin(workspace_id)
    )
  );

create policy pages_insert_member
  on public.pages for insert
  with check (
    private.is_workspace_member(workspace_id)
    and created_by = auth.uid()
  );

create policy pages_update_member
  on public.pages for update
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy pages_delete_creator_or_admin
  on public.pages for delete
  using (
    created_by = auth.uid()
    or private.is_workspace_admin(workspace_id)
  );

-- ------------------------------------------------------------
-- views  (piggyback on parent database page's workspace membership)
-- ------------------------------------------------------------

create policy views_select_member
  on public.views for select
  using (private.is_workspace_member(private.page_workspace(database_id)));

create policy views_insert_member
  on public.views for insert
  with check (private.is_workspace_member(private.page_workspace(database_id)));

create policy views_update_member
  on public.views for update
  using (private.is_workspace_member(private.page_workspace(database_id)))
  with check (private.is_workspace_member(private.page_workspace(database_id)));

create policy views_delete_member
  on public.views for delete
  using (private.is_workspace_member(private.page_workspace(database_id)));

-- ------------------------------------------------------------
-- shares  (workspace-member readable; creator/admin manageable)
-- ------------------------------------------------------------

create policy shares_select_member
  on public.shares for select
  using (private.is_workspace_member(private.page_workspace(page_id)));

create policy shares_insert_member
  on public.shares for insert
  with check (
    private.is_workspace_member(private.page_workspace(page_id))
    and created_by = auth.uid()
  );

create policy shares_update_creator_or_admin
  on public.shares for update
  using (
    created_by = auth.uid()
    or private.is_workspace_admin(private.page_workspace(page_id))
  )
  with check (
    created_by = auth.uid()
    or private.is_workspace_admin(private.page_workspace(page_id))
  );

create policy shares_delete_creator_or_admin
  on public.shares for delete
  using (
    created_by = auth.uid()
    or private.is_workspace_admin(private.page_workspace(page_id))
  );
