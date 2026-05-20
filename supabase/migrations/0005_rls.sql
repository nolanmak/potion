-- ============================================================
-- 0005_rls.sql — Row-Level Security policies
-- ============================================================
-- Policy matrix (rough):
--
--   table                       | select                                   | insert                              | update                              | delete
--   ----------------------------|------------------------------------------|-------------------------------------|-------------------------------------|--------------------------------
--   users                       | self OR shares-workspace                 | self (via auth trigger)             | self only                           | self only
--   workspaces                  | workspace member                         | any authenticated                   | owner/admin                         | owner only
--   workspace_memberships       | self OR same-workspace                   | owner/admin                         | owner/admin                         | owner/admin
--   documents                   | workspace member AND viewer access AND   | workspace member                    | editor/full_access OR owner/admin   | full_access OR owner
--                               |   (not archived OR owner/admin)          |                                     |                                     |
--   collection_property_defs    | viewer on parent collection              | editor on parent collection         | editor on parent collection         | editor on parent collection
--   collection_views            | viewer on parent collection              | editor on parent collection         | editor on parent collection         | editor on parent collection
--   workspace_invites           | owner/admin                              | owner/admin                         | owner/admin                         | owner/admin
--   document_permissions        | self OR doc full_access                  | doc full_access OR ws owner/admin   | doc full_access OR ws owner/admin   | doc full_access OR ws owner/admin
--
-- Helper functions live in the `private` schema with SECURITY DEFINER
-- and a locked-down search_path to avoid policy recursion + injection.
--
-- NOTE: This migration assumes the table/column conventions agreed in
-- the swarm (see PR body). If Lane B's PR uses different names, this
-- will conflict and the reviewer will reconcile.
-- ============================================================

-- ------------------------------------------------------------
-- Private schema + helper functions
-- ------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to postgres, anon, authenticated, service_role;

-- Is the current user a member of the given workspace?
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

-- Is the current user an owner or admin of the given workspace?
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
      and m.role in ('owner', 'admin')
  );
$$;

-- Is the current user the owner of the given workspace?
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

-- Rank of document-permission roles (higher = more powerful).
create or replace function private.doc_role_rank(role text)
returns int
language sql
immutable
as $$
  select case role
    when 'full_access' then 3
    when 'editor'      then 2
    when 'viewer'      then 1
    else 0
  end;
$$;

-- Effective access for the current user to a document.
-- Returns true when:
--   * caller is a workspace owner/admin (always full_access), OR
--   * an explicit document_permissions row meets min_role, OR
--   * caller is a workspace member (fallback = viewer-equivalent and
--     therefore only sufficient when min_role = 'viewer').
create or replace function private.has_document_access(
  doc_uuid uuid,
  min_role text default 'viewer'
)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  ws_id uuid;
  is_admin boolean;
  explicit_rank int;
  min_rank int := private.doc_role_rank(min_role);
begin
  select d.workspace_id into ws_id
  from public.documents d
  where d.id = doc_uuid;

  if ws_id is null then
    return false;
  end if;

  -- Caller must at minimum be a workspace member.
  if not private.is_workspace_member(ws_id) then
    return false;
  end if;

  -- Owner / admin shortcuts to full_access.
  select private.is_workspace_admin(ws_id) into is_admin;
  if is_admin then
    return true;
  end if;

  -- Explicit per-document grant.
  select max(private.doc_role_rank(p.role))
    into explicit_rank
  from public.document_permissions p
  where p.document_id = doc_uuid
    and p.user_id = auth.uid();

  if explicit_rank is not null and explicit_rank >= min_rank then
    return true;
  end if;

  -- Fallback: workspace membership grants viewer.
  return min_rank <= 1;
end;
$$;

-- Is the current user the owner (creator) of the document?
create or replace function private.is_document_owner(doc_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.documents d
    where d.id = doc_uuid
      and d.created_by = auth.uid()
  );
$$;

-- ------------------------------------------------------------
-- Enable + force RLS on every table
-- ------------------------------------------------------------

alter table public.users                    enable row level security;
alter table public.users                    force  row level security;
alter table public.workspaces               enable row level security;
alter table public.workspaces               force  row level security;
alter table public.workspace_memberships    enable row level security;
alter table public.workspace_memberships    force  row level security;
alter table public.documents                enable row level security;
alter table public.documents                force  row level security;
alter table public.collection_property_defs enable row level security;
alter table public.collection_property_defs force  row level security;
alter table public.collection_views         enable row level security;
alter table public.collection_views         force  row level security;
alter table public.workspace_invites        enable row level security;
alter table public.workspace_invites        force  row level security;
alter table public.document_permissions     enable row level security;
alter table public.document_permissions     force  row level security;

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
-- documents
-- ------------------------------------------------------------

create policy documents_select_viewer
  on public.documents for select
  using (
    private.is_workspace_member(workspace_id)
    and private.has_document_access(id, 'viewer')
    and (
      archived_at is null
      or private.is_workspace_admin(workspace_id)
      or created_by = auth.uid()
    )
  );

create policy documents_insert_member
  on public.documents for insert
  with check (
    private.is_workspace_member(workspace_id)
    and created_by = auth.uid()
  );

create policy documents_update_editor
  on public.documents for update
  using (private.has_document_access(id, 'editor'))
  with check (private.has_document_access(id, 'editor'));

create policy documents_delete_full_access
  on public.documents for delete
  using (
    private.has_document_access(id, 'full_access')
    or private.is_workspace_owner(workspace_id)
  );

-- ------------------------------------------------------------
-- collection_property_defs  (piggybacks on parent collection doc)
-- ------------------------------------------------------------

create policy property_defs_select_viewer
  on public.collection_property_defs for select
  using (private.has_document_access(collection_id, 'viewer'));

create policy property_defs_insert_editor
  on public.collection_property_defs for insert
  with check (private.has_document_access(collection_id, 'editor'));

create policy property_defs_update_editor
  on public.collection_property_defs for update
  using (private.has_document_access(collection_id, 'editor'))
  with check (private.has_document_access(collection_id, 'editor'));

create policy property_defs_delete_editor
  on public.collection_property_defs for delete
  using (private.has_document_access(collection_id, 'editor'));

-- ------------------------------------------------------------
-- collection_views  (piggybacks on parent collection doc)
-- ------------------------------------------------------------

create policy views_select_viewer
  on public.collection_views for select
  using (private.has_document_access(collection_id, 'viewer'));

create policy views_insert_editor
  on public.collection_views for insert
  with check (private.has_document_access(collection_id, 'editor'));

create policy views_update_editor
  on public.collection_views for update
  using (private.has_document_access(collection_id, 'editor'))
  with check (private.has_document_access(collection_id, 'editor'));

create policy views_delete_editor
  on public.collection_views for delete
  using (private.has_document_access(collection_id, 'editor'));

-- ------------------------------------------------------------
-- workspace_invites
-- ------------------------------------------------------------

create policy invites_select_admin
  on public.workspace_invites for select
  using (private.is_workspace_admin(workspace_id));

create policy invites_insert_admin
  on public.workspace_invites for insert
  with check (
    private.is_workspace_admin(workspace_id)
    and invited_by = auth.uid()
  );

create policy invites_update_admin
  on public.workspace_invites for update
  using (private.is_workspace_admin(workspace_id))
  with check (private.is_workspace_admin(workspace_id));

create policy invites_delete_admin
  on public.workspace_invites for delete
  using (private.is_workspace_admin(workspace_id));

-- ------------------------------------------------------------
-- document_permissions
-- ------------------------------------------------------------

create policy doc_perms_select_self_or_owner
  on public.document_permissions for select
  using (
    user_id = auth.uid()
    or private.has_document_access(document_id, 'full_access')
  );

create policy doc_perms_insert_full_access
  on public.document_permissions for insert
  with check (
    private.has_document_access(document_id, 'full_access')
    or exists (
      select 1
      from public.documents d
      where d.id = document_id
        and private.is_workspace_admin(d.workspace_id)
    )
  );

create policy doc_perms_update_full_access
  on public.document_permissions for update
  using (
    private.has_document_access(document_id, 'full_access')
    or exists (
      select 1
      from public.documents d
      where d.id = document_id
        and private.is_workspace_admin(d.workspace_id)
    )
  )
  with check (
    private.has_document_access(document_id, 'full_access')
    or exists (
      select 1
      from public.documents d
      where d.id = document_id
        and private.is_workspace_admin(d.workspace_id)
    )
  );

create policy doc_perms_delete_full_access
  on public.document_permissions for delete
  using (
    private.has_document_access(document_id, 'full_access')
    or exists (
      select 1
      from public.documents d
      where d.id = document_id
        and private.is_workspace_admin(d.workspace_id)
    )
  );
