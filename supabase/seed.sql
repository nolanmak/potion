-- ============================================================
-- seed.sql — Sample data for local dev / demo
-- ============================================================
-- Runs automatically on `supabase db reset`.
-- All identifiers are generic; no real names, emails, or teams.
-- Re-running this file from a clean DB is safe; UUIDs are fixed.
-- ============================================================

-- Fixed UUIDs so the frontend can hardcode demo links.
-- Workspace
--   ws:  11111111-1111-1111-1111-111111111111
-- Users
--   alice: aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa
--   bob:   bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb
-- Documents
--   page-welcome:    d0000001-0000-0000-0000-000000000001
--   collection-tasks d0000002-0000-0000-0000-000000000002
--   row-1:           d0000003-0000-0000-0000-000000000003
--   row-2:           d0000004-0000-0000-0000-000000000004
--   row-3:           d0000005-0000-0000-0000-000000000005
--   row-4:           d0000006-0000-0000-0000-000000000006
-- Property defs
--   text:         f0000001-0000-0000-0000-000000000001
--   status:       f0000002-0000-0000-0000-000000000002
--   date:         f0000003-0000-0000-0000-000000000003
--   person:       f0000004-0000-0000-0000-000000000004
--   multi_select: f0000005-0000-0000-0000-000000000005

begin;

-- ------------------------------------------------------------
-- Auth users (Supabase auth.users) — kept minimal.
-- Real Supabase deployments will use auth.signUp; here we
-- insert directly so RLS-aware queries can run against fixed ids.
-- ------------------------------------------------------------

insert into auth.users (id, email, instance_id, aud, role)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice@example.com',
   '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob@example.com',
   '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated')
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- App users
-- ------------------------------------------------------------

insert into public.users (id, email, name, avatar_url, created_at)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice@example.com', 'Alice', null, now()),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob@example.com',   'Bob',   null, now())
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- Workspace
-- ------------------------------------------------------------

insert into public.workspaces (id, name, slug, created_by, created_at)
values
  ('11111111-1111-1111-1111-111111111111',
   'Acme Notes', 'acme-notes',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', now())
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- Memberships (Alice = owner, Bob = member)
-- ------------------------------------------------------------

insert into public.workspace_memberships (workspace_id, user_id, role)
values
  ('11111111-1111-1111-1111-111111111111',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner'),
  ('11111111-1111-1111-1111-111111111111',
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'member')
on conflict do nothing;

-- ------------------------------------------------------------
-- Documents
--   1 regular welcome page + 1 collection page (the database) +
--   4 collection rows (children of the collection page).
-- ------------------------------------------------------------

insert into public.documents
  (id, workspace_id, parent_id, title, icon, cover_url,
   properties, yjs_state, is_collection, archived_at,
   created_by, created_at, updated_at, edited_by)
values
  -- Standalone welcome page
  ('d0000001-0000-0000-0000-000000000001',
   '11111111-1111-1111-1111-111111111111',
   null,
   'Welcome to Acme Notes',
   'wave', null,
   null, null, false, null,
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   now(), now(),
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),

  -- Collection (database) page
  ('d0000002-0000-0000-0000-000000000002',
   '11111111-1111-1111-1111-111111111111',
   null,
   'Tasks',
   'check', null,
   null, null, true, null,
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   now(), now(),
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),

  -- Row 1
  ('d0000003-0000-0000-0000-000000000003',
   '11111111-1111-1111-1111-111111111111',
   'd0000002-0000-0000-0000-000000000002',
   'Draft project brief', null, null,
   jsonb_build_object(
     'f0000001-0000-0000-0000-000000000001', jsonb_build_object('type','text','value','Outline scope and goals'),
     'f0000002-0000-0000-0000-000000000002', jsonb_build_object('type','select','value','todo'),
     'f0000003-0000-0000-0000-000000000003', jsonb_build_object('type','date','value', jsonb_build_object('start','2026-06-01','end',null)),
     'f0000004-0000-0000-0000-000000000004', jsonb_build_object('type','person','value', jsonb_build_array('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')),
     'f0000005-0000-0000-0000-000000000005', jsonb_build_object('type','multi_select','value', jsonb_build_array('writing','planning'))
   ),
   null, false, null,
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   now(), now(),
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),

  -- Row 2
  ('d0000004-0000-0000-0000-000000000004',
   '11111111-1111-1111-1111-111111111111',
   'd0000002-0000-0000-0000-000000000002',
   'Wire up authentication', null, null,
   jsonb_build_object(
     'f0000001-0000-0000-0000-000000000001', jsonb_build_object('type','text','value','Supabase auth + RLS'),
     'f0000002-0000-0000-0000-000000000002', jsonb_build_object('type','select','value','in_progress'),
     'f0000003-0000-0000-0000-000000000003', jsonb_build_object('type','date','value', jsonb_build_object('start','2026-06-03','end',null)),
     'f0000004-0000-0000-0000-000000000004', jsonb_build_object('type','person','value', jsonb_build_array('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')),
     'f0000005-0000-0000-0000-000000000005', jsonb_build_object('type','multi_select','value', jsonb_build_array('backend','security'))
   ),
   null, false, null,
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
   now(), now(),
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),

  -- Row 3
  ('d0000005-0000-0000-0000-000000000005',
   '11111111-1111-1111-1111-111111111111',
   'd0000002-0000-0000-0000-000000000002',
   'Polish editor toolbar', null, null,
   jsonb_build_object(
     'f0000001-0000-0000-0000-000000000001', jsonb_build_object('type','text','value','Hover states + tooltips'),
     'f0000002-0000-0000-0000-000000000002', jsonb_build_object('type','select','value','complete'),
     'f0000003-0000-0000-0000-000000000003', jsonb_build_object('type','date','value', jsonb_build_object('start','2026-05-18','end',null)),
     'f0000004-0000-0000-0000-000000000004', jsonb_build_object('type','person','value', jsonb_build_array('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')),
     'f0000005-0000-0000-0000-000000000005', jsonb_build_object('type','multi_select','value', jsonb_build_array('frontend','polish'))
   ),
   null, false, null,
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   now(), now(),
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),

  -- Row 4
  ('d0000006-0000-0000-0000-000000000006',
   '11111111-1111-1111-1111-111111111111',
   'd0000002-0000-0000-0000-000000000002',
   'Investigate sync conflicts', null, null,
   jsonb_build_object(
     'f0000001-0000-0000-0000-000000000001', jsonb_build_object('type','text','value','Yjs CRDT edge cases'),
     'f0000002-0000-0000-0000-000000000002', jsonb_build_object('type','select','value','todo'),
     'f0000003-0000-0000-0000-000000000003', jsonb_build_object('type','date','value', jsonb_build_object('start','2026-06-10','end','2026-06-12')),
     'f0000004-0000-0000-0000-000000000004', jsonb_build_object('type','person','value', jsonb_build_array('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')),
     'f0000005-0000-0000-0000-000000000005', jsonb_build_object('type','multi_select','value', jsonb_build_array('research','realtime'))
   ),
   null, false, null,
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
   now(), now(),
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- Collection property defs (text, status, date, person, multi_select)
-- ------------------------------------------------------------

insert into public.collection_property_defs
  (id, collection_id, name, type, config, position)
values
  ('f0000001-0000-0000-0000-000000000001',
   'd0000002-0000-0000-0000-000000000002',
   'Notes', 'text', '{}'::jsonb, 0),

  ('f0000002-0000-0000-0000-000000000002',
   'd0000002-0000-0000-0000-000000000002',
   'Status', 'status',
   jsonb_build_object(
     'options', jsonb_build_array(
       jsonb_build_object('id','todo',        'value','To-do',       'group','To-do',       'color','gray'),
       jsonb_build_object('id','in_progress', 'value','In progress', 'group','In progress', 'color','blue'),
       jsonb_build_object('id','complete',    'value','Complete',    'group','Complete',    'color','green')
     )
   ),
   1),

  ('f0000003-0000-0000-0000-000000000003',
   'd0000002-0000-0000-0000-000000000002',
   'Due', 'date', '{}'::jsonb, 2),

  ('f0000004-0000-0000-0000-000000000004',
   'd0000002-0000-0000-0000-000000000002',
   'Assignee', 'person', '{}'::jsonb, 3),

  ('f0000005-0000-0000-0000-000000000005',
   'd0000002-0000-0000-0000-000000000002',
   'Tags', 'multi_select',
   jsonb_build_object(
     'options', jsonb_build_array(
       jsonb_build_object('id','writing',  'value','writing',  'color','yellow'),
       jsonb_build_object('id','planning', 'value','planning', 'color','orange'),
       jsonb_build_object('id','backend',  'value','backend',  'color','blue'),
       jsonb_build_object('id','security', 'value','security', 'color','red'),
       jsonb_build_object('id','frontend', 'value','frontend', 'color','purple'),
       jsonb_build_object('id','polish',   'value','polish',   'color','pink'),
       jsonb_build_object('id','research', 'value','research', 'color','brown'),
       jsonb_build_object('id','realtime', 'value','realtime', 'color','green')
     )
   ),
   4)
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- Collection views: table, board (groupBy=status), gallery
-- ------------------------------------------------------------

insert into public.collection_views
  (id, collection_id, name, kind, config, position)
values
  ('11110001-0000-0000-0000-000000000001',
   'd0000002-0000-0000-0000-000000000002',
   'All tasks', 'table',
   jsonb_build_object(
     'type','table',
     'properties', jsonb_build_array(
       jsonb_build_object('propertyId','f0000001-0000-0000-0000-000000000001','visible',true),
       jsonb_build_object('propertyId','f0000002-0000-0000-0000-000000000002','visible',true),
       jsonb_build_object('propertyId','f0000003-0000-0000-0000-000000000003','visible',true),
       jsonb_build_object('propertyId','f0000004-0000-0000-0000-000000000004','visible',true),
       jsonb_build_object('propertyId','f0000005-0000-0000-0000-000000000005','visible',true)
     )
   ),
   0),

  ('11110002-0000-0000-0000-000000000002',
   'd0000002-0000-0000-0000-000000000002',
   'By status', 'board',
   jsonb_build_object(
     'type','board',
     'groupBy','f0000002-0000-0000-0000-000000000002',
     'properties', jsonb_build_array(
       jsonb_build_object('propertyId','f0000001-0000-0000-0000-000000000001','visible',true),
       jsonb_build_object('propertyId','f0000003-0000-0000-0000-000000000003','visible',true),
       jsonb_build_object('propertyId','f0000004-0000-0000-0000-000000000004','visible',true)
     )
   ),
   1),

  ('11110003-0000-0000-0000-000000000003',
   'd0000002-0000-0000-0000-000000000002',
   'Gallery', 'gallery',
   jsonb_build_object(
     'type','gallery',
     'properties', jsonb_build_array(
       jsonb_build_object('propertyId','f0000001-0000-0000-0000-000000000001','visible',true),
       jsonb_build_object('propertyId','f0000002-0000-0000-0000-000000000002','visible',true),
       jsonb_build_object('propertyId','f0000005-0000-0000-0000-000000000005','visible',true)
     )
   ),
   2)
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- One pending workspace invite
-- ------------------------------------------------------------

insert into public.workspace_invites
  (id, workspace_id, email, role, token, invited_by, accepted_at, expires_at)
values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc',
   '11111111-1111-1111-1111-111111111111',
   'carol@example.com', 'member',
   'demo-invite-token-0001',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   null,
   now() + interval '7 days')
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- One explicit document permission (Bob = editor on welcome page)
-- ------------------------------------------------------------

insert into public.document_permissions
  (document_id, user_id, role, granted_by, created_at)
values
  ('d0000001-0000-0000-0000-000000000001',
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
   'editor',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   now())
on conflict do nothing;

commit;
