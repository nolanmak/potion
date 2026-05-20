# Supabase migrations

Files in this directory are applied in lexical order by the Supabase CLI. The
ordering matters: `0001_workspaces.sql` provisions identity and tenancy;
`0002_documents.sql` adds the central `documents` table (and its Yjs state side
table); `0003_collections.sql` layers the database/views model on top of
`documents` and closes the `documents.collection_id` foreign key; and
`0004_invites_permissions.sql` adds tokenised workspace invites and per-document
share grants. To run locally, use `supabase db reset` (which drops and reapplies
every migration against the local Postgres) or, for a one-off apply against an
arbitrary database, `psql "$DATABASE_URL" -f 0001_workspaces.sql` for each file
in numeric order. Row Level Security is enabled on every table here, but the
actual policies (and any helper functions for evaluating effective document
permissions) live in `0005_rls.sql`, which is owned by Lane C and lands in a
sibling PR; this PR contains schema only.
