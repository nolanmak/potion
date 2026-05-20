-- ============================================================
-- seed.sql — sample data for local dev / demo.
-- ============================================================
-- Runs automatically on `supabase db reset`.
-- All identifiers are generic; no real names, emails, or teams.
-- Re-running this file from a clean DB is safe; UUIDs are fixed.
--
-- Matches src/types/schema.ts: 6 tables, single Page model
-- (type page|database), 7 property types, single Share table.
-- ============================================================

-- Fixed UUIDs so the frontend can hardcode demo links.
--   workspace:        11111111-1111-1111-1111-111111111111
--   alice (owner):    aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa
--   bob (member):     bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb
--   welcome page:     d0000001-0000-0000-0000-000000000001
--   tasks database:   d0000002-0000-0000-0000-000000000002
--   row 1..3:         d0000003..d0000005

begin;

-- ------------------------------------------------------------
-- Auth users (Supabase auth.users). Inserted directly so seeded
-- ids are stable; real deployments use auth.signUp.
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
-- Pages
--   * 1 standalone welcome page (type='page', no parent, no database)
--   * 1 database page (type='database', schema set)
--   * 3 rows inside that database (type='page', database_id set)
--
-- Property defs (stored as JSON on the database page's `schema`):
--   notes    text
--   status   select  (todo / in_progress / complete)
--   due      date
--   assignee person
--   done     checkbox
-- ------------------------------------------------------------

insert into public.pages
  (id, workspace_id, type, parent_page_id, database_id,
   title, icon, properties, schema,
   created_by, updated_by)
values
  -- Standalone welcome page
  ('d0000001-0000-0000-0000-000000000001',
   '11111111-1111-1111-1111-111111111111',
   'page', null, null,
   'Welcome to Acme Notes', 'wave', null, null,
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),

  -- Database page
  ('d0000002-0000-0000-0000-000000000002',
   '11111111-1111-1111-1111-111111111111',
   'database', null, null,
   'Tasks', 'check', null,
   jsonb_build_array(
     jsonb_build_object('id','notes', 'name','Notes', 'type','text'),
     jsonb_build_object('id','status','name','Status','type','select',
       'options', jsonb_build_array(
         jsonb_build_object('id','todo',       'value','To-do',       'color','gray'),
         jsonb_build_object('id','in_progress','value','In progress', 'color','blue'),
         jsonb_build_object('id','complete',   'value','Complete',    'color','green')
       )
     ),
     jsonb_build_object('id','due',     'name','Due',     'type','date'),
     jsonb_build_object('id','assignee','name','Assignee','type','person'),
     jsonb_build_object('id','done',    'name','Done',    'type','checkbox')
   ),
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),

  -- Row 1
  ('d0000003-0000-0000-0000-000000000003',
   '11111111-1111-1111-1111-111111111111',
   'page', null, 'd0000002-0000-0000-0000-000000000002',
   'Draft project brief', null,
   jsonb_build_object(
     'notes',    jsonb_build_object('type','text',    'value','Outline scope and goals'),
     'status',   jsonb_build_object('type','select',  'value','todo'),
     'due',      jsonb_build_object('type','date',
                   'value', jsonb_build_object('start','2026-06-01','end',null)),
     'assignee', jsonb_build_object('type','person',
                   'value', jsonb_build_array('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')),
     'done',     jsonb_build_object('type','checkbox','value', false)
   ),
   null,
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),

  -- Row 2
  ('d0000004-0000-0000-0000-000000000004',
   '11111111-1111-1111-1111-111111111111',
   'page', null, 'd0000002-0000-0000-0000-000000000002',
   'Wire up authentication', null,
   jsonb_build_object(
     'notes',    jsonb_build_object('type','text',    'value','Supabase auth + RLS'),
     'status',   jsonb_build_object('type','select',  'value','in_progress'),
     'due',      jsonb_build_object('type','date',
                   'value', jsonb_build_object('start','2026-06-03','end',null)),
     'assignee', jsonb_build_object('type','person',
                   'value', jsonb_build_array('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')),
     'done',     jsonb_build_object('type','checkbox','value', false)
   ),
   null,
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),

  -- Row 3
  ('d0000005-0000-0000-0000-000000000005',
   '11111111-1111-1111-1111-111111111111',
   'page', null, 'd0000002-0000-0000-0000-000000000002',
   'Polish editor toolbar', null,
   jsonb_build_object(
     'notes',    jsonb_build_object('type','text',    'value','Hover states + tooltips'),
     'status',   jsonb_build_object('type','select',  'value','complete'),
     'due',      jsonb_build_object('type','date',
                   'value', jsonb_build_object('start','2026-05-18','end',null)),
     'assignee', jsonb_build_object('type','person',
                   'value', jsonb_build_array(
                     'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
                     'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
                   )),
     'done',     jsonb_build_object('type','checkbox','value', true)
   ),
   null,
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- Views over the Tasks database: table, board (groupBy=status), gallery.
-- ------------------------------------------------------------

insert into public.views
  (id, database_id, name, type, config, position)
values
  ('11110001-0000-0000-0000-000000000001',
   'd0000002-0000-0000-0000-000000000002',
   'All tasks', 'table',
   jsonb_build_object(
     'type','table',
     'properties', jsonb_build_array(
       jsonb_build_object('propertyId','notes',   'visible',true),
       jsonb_build_object('propertyId','status',  'visible',true),
       jsonb_build_object('propertyId','due',     'visible',true),
       jsonb_build_object('propertyId','assignee','visible',true),
       jsonb_build_object('propertyId','done',    'visible',true)
     )
   ),
   0),

  ('11110002-0000-0000-0000-000000000002',
   'd0000002-0000-0000-0000-000000000002',
   'By status', 'board',
   jsonb_build_object(
     'type','board',
     'groupBy','status',
     'properties', jsonb_build_array(
       jsonb_build_object('propertyId','notes',   'visible',true),
       jsonb_build_object('propertyId','due',     'visible',true),
       jsonb_build_object('propertyId','assignee','visible',true)
     )
   ),
   1),

  ('11110003-0000-0000-0000-000000000003',
   'd0000002-0000-0000-0000-000000000002',
   'Gallery', 'gallery',
   jsonb_build_object(
     'type','gallery',
     'properties', jsonb_build_array(
       jsonb_build_object('propertyId','notes', 'visible',true),
       jsonb_build_object('propertyId','status','visible',true)
     )
   ),
   2)
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- One demo share: read-only token for the welcome page.
-- ------------------------------------------------------------

insert into public.shares
  (id, page_id, token, access, created_by)
values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc',
   'd0000001-0000-0000-0000-000000000001',
   'demo-share-token-0001',
   'read',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')
on conflict (id) do nothing;

commit;
