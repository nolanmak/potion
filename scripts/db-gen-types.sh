#!/usr/bin/env bash
# ------------------------------------------------------------
# db-gen-types.sh
#
# Generates Postgres-derived TypeScript types from the Supabase
# project and writes them to src/types/database.ts.
#
# IMPORTANT: src/types/schema.ts is the hand-written canonical
# domain model used by application code (tagged unions for
# PropertyValue, view config, filters, etc.). src/types/database.ts
# mirrors the raw Postgres table row shapes and is generated.
# The two files are kept DISTINCT on purpose -- do not import one
# from the other. At the DB boundary, cast JSONB columns to the
# corresponding schema.ts types in a thin mapper layer.
# ------------------------------------------------------------

set -euo pipefail

if [ -z "${SUPABASE_PROJECT_ID:-}" ]; then
  echo "Error: SUPABASE_PROJECT_ID is not set." >&2
  echo "Set it to your Supabase project ref before running this script, e.g.:" >&2
  echo "  export SUPABASE_PROJECT_ID=abcdwxyz1234" >&2
  echo "  npm run db:types" >&2
  exit 1
fi

OUT_FILE="src/types/database.ts"

echo "Generating Supabase types for project $SUPABASE_PROJECT_ID -> $OUT_FILE"
npx supabase gen types typescript --project-id "$SUPABASE_PROJECT_ID" > "$OUT_FILE"
echo "Done."
