// ------------------------------------------------------------
// supabase.ts
//
// Shared, typed Supabase client. Every feature should import
// the `supabase` instance from this file so the whole app
// shares a single connection and a single auth state.
//
// The client is parameterized on the generated `Database` type.
// Until `npm run db:types` is run against a live project,
// `src/types/database.ts` is an empty placeholder, so we
// declare a minimal `Database` shape locally that matches what
// `supabase gen types typescript` emits for an empty schema.
// Once the generator runs and `database.ts` actually exports a
// `Database` type, swap the local fallback below for:
//
//   import type { Database } from '@/types/database';
//
// ------------------------------------------------------------

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Touch the placeholder so the path is "live" and any future
// `Database` export is the obvious one to switch to.
import '@/types/database';

// Placeholder shape -- replaced by the generated `Database` type
// the moment `npm run db:types` produces one.
export type Database = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

// Ergonomic row-type helper:
//   type PageRow = Tables['pages']['Row'];
export type Tables = Database['public']['Tables'];

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    '[supabase] Missing env vars. Set VITE_SUPABASE_URL and ' +
      'VITE_SUPABASE_ANON_KEY in .env.local (see README "Setup"). ' +
      'On Netlify, configure them under Site settings -> ' +
      'Environment variables for Production and Deploy Previews.',
  );
}

export const supabase: SupabaseClient<Database> = createClient<Database>(
  url,
  anonKey,
);
