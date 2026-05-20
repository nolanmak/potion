# Supabase migrations

Files in this directory are applied in lexical order by the Supabase CLI.

- `0001_workspaces.sql` — identity and tenancy (`users`, `workspaces`, `workspace_memberships`) plus the `auth.users` → `public.users` mirror trigger.
- `0002_pages.sql` — the single `pages` table (type `page` | `database`). Holds both standalone pages and database rows; `parent_page_id` is the sidebar tree, `database_id` is the row-belongs-to-database link.
- `0003_views.sql` — `views` table (table / board / gallery configs over a database page).
- `0004_shares.sql` — link-based `shares` table (token + access level). Replaces separate invite and per-page permission tables.
- `0005_rls.sql` — enables and forces RLS on every table, plus the policies and helper functions in the `private` schema.

Schema matches `docs/RESEARCH.md` and `src/types/schema.ts`: 6 tables, single Page model, 7 property types, single Share table. Yjs editor state is persisted by Hocuspocus via its built-in Postgres adapter — no Yjs state column lives in this schema.

To run locally:

```
supabase db reset   # drops + reapplies every migration, then runs seed.sql
```

For a one-off apply against an arbitrary database:

```
for f in supabase/migrations/*.sql; do psql "$DATABASE_URL" -f "$f"; done
```
