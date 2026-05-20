# Orchid ↔ Potion Integration Plan

## Summary of relevant Orchid surfaces

Orchid (https://github.com/OrchidStudio/orchid) is a Tauri 1.4 desktop app (React 18 + TS + Tailwind frontend, Rust backend) for AI-powered interview/meeting assistance. The surfaces most relevant to Potion all live in `frontend/src/v2/`: **session notes** (`types/note.ts`), **project-scoped notes** (`types/projectNote.ts`), **highlights** (`types/highlights.ts`, `state/highlightLifecycleStore.ts`, `components/panels/HighlightsPanel.tsx`), **session summaries** rendered as Markdown (`components/panels/SessionSummary*.tsx`), **transcripts** (`v2/transcript/`), and a panel-based layout system (`v2/components/layout/ModernInterviewUI.tsx`, `panel-manager/`). Persistence is **Qdrant** for notes/highlights/summaries (snake_case payloads with `payloadTo*`/`*ToPayload` converters), plus Firebase auth and Composio for third-party export. Critically, Orchid already ships a `NotionExportModal` (`v2/components/modals/NotionExportModal.tsx`) that exports transcripts/questions/topics/highlights/global summaries to Notion via Composio — meaning the "push session artifacts to a Notion-style workspace" UX is already wired and could be redirected at a Potion workspace with minimal frontend churn. There is no rich-text page editor in Orchid today; everything is Markdown rendered through `rehype*` pipelines.

## Integration scenarios (ordered by hackathon feasibility)

### 1. "Send to Potion" export from Orchid sessions
**Pitch:** Reuse the existing `NotionExportModal` UX, add a `PotionExportModal` peer that pushes a session's transcript/summary/notes/highlights into a Potion workspace as a new Page.

- **Orchid files to add/change:**
  - New: `frontend/src/v2/components/modals/PotionExportModal.tsx` (copy of `NotionExportModal.tsx` shell).
  - New: `frontend/src/v2/utils/potionExportUtils.ts` (peer of `notionExportUtils.ts`) — HTTP POST to Potion's REST endpoint.
  - Modify: `frontend/src/v2/components/modals/export/useExportHandlers.ts`, `ExportButton.tsx`, `GlobalExportModal.tsx` to add a Potion option.
  - Modify: `frontend/src/v2/components/icons/IntegrationIcons.tsx` for a `PotionIcon`.
- **Potion modules reused:**
  - REST handler `POST /api/v1/import/orchid-session` (to be built) → creates a `Page` (and optionally a row Page (`databaseId` pointing to a "Sessions" database Page)) using `src/types/schema.ts`.
  - Plate.js Markdown deserializer to convert Orchid's Markdown summary into Plate AST → seeded into the Yjs doc.
- **Effort:** Small. ~1 day. Mostly forking the existing modal + writing one Potion endpoint.
- **Open questions:** Auth — does the modal use a Potion API token entered by the user, or piggyback on Firebase? For hackathon: simple bearer token in modal field.

### 2. Embed Orchid transcript/highlights as a Potion block
**Pitch:** A custom Plate.js block `orchid-session` that renders a read-only embed of a live Orchid session (transcript snippet + starred highlights), addressed by `orchid://session/<id>`.

- **Orchid files to add/change:**
  - New: a public read-only HTTP read endpoint that returns `{ summary, highlights[], notes[] }` for a session, gated by signed link.
  - Possibly add an "Copy Potion embed link" item to `HighlightItemDropdownMenu.tsx` and the summary header.
- **Potion modules reused:**
  - Plate.js media/embed node infrastructure (already on the roadmap — see RESEARCH.md).
  - Plate.js media/embed node infrastructure for URL embeds.
- **Effort:** Medium. ~1–1.5 days. Mostly Potion-side (custom Plate node + fetcher); Orchid only needs a read endpoint.
- **Open questions:** Where does Orchid host this endpoint? Today reads go through Qdrant + Firebase. May need a thin proxy or signed-URL scheme.

### 3. Orchid project notes ⇄ Potion database sync
**Pitch:** Map an Orchid Project's `ProjectNote[]` to a Potion database `Page` where each note is a row Page (`databaseId` set) with `text`, `checkbox`, `date` properties.

- **Orchid files to add/change:**
  - New service: `frontend/src/services/potionSync.ts` (bidirectional or write-only at first).
  - Modify: `v2/state/` for project note store to emit change events that the sync service can subscribe to.
- **Potion modules reused:**
  - `Page` (with `type: "database"`, `schema: PropertyDef[]`) + row Pages (`databaseId` set) with `properties` from `src/types/schema.ts` — schema already supports `text`, `checkbox`, `date`, `select` which covers all `ProjectNotePayload` fields.
  - REST upsert endpoint(s) on Potion side.
- **Effort:** Medium-large. ~2 days. Conflict resolution and reverse-direction sync are the time sinks.
- **Open questions:** One-way (Orchid → Potion) is hackathon-realistic; bidirectional needs ID mapping table + last-write-wins or CRDT bridging.

### 4. Embedded Potion editor inside Orchid as a "Session Notebook" panel
**Pitch:** A new Orchid panel that hosts the Potion editor (loaded via iframe or as a packaged React component) so users can take rich-text, editor command notes alongside a live transcript.

- **Orchid files to add/change:**
  - New: `frontend/src/v2/components/panels/PotionNotebookPanel.tsx` — iframe to Potion's hosted editor with `postMessage` bridge.
  - Modify: `v2/components/layout/ModernInterviewUI.tsx` + `panel-manager/` to register the new panel as a layout option.
- **Potion modules reused:**
  - The Plate.js editor component; needs to be wrapped in an `<PotionEditor>` that accepts `workspaceId` + `pageId` via URL params, hides chrome, exposes `postMessage` events (`block:inserted`, `page:saved`).
  - Yjs websocket provider must allow CORS from `tauri://localhost` / `https://tauri.localhost`.
- **Effort:** Large. ~3 days. The Tauri↔web bridge, auth proxying, and CORS are the real work.
- **Open questions:** Tauri CSP needs `frame-src` allowlisting; how to scope a Potion session to an Orchid user without re-login.

### 5. Orchid AI question generation as a Potion slash command
**Pitch:** A `/ask-orchid` slash command in Potion's editor that takes the surrounding block context, calls an Orchid AI endpoint, and inserts the generated questions/summary as new blocks.

- **Orchid files to add/change:**
  - Expose `frontend/src/services/agents/` orchestration as a tenant-aware HTTPS endpoint (does not exist today — Orchid is desktop-only).
- **Potion modules reused:**
  - Slash command registry in Plate.js config — add a new command entry for the Orchid AI provider.
- **Effort:** Largest. ~3+ days; requires standing up an Orchid-hosted inference service. **Not realistic for hackathon** — listed for completeness.
- **Open questions:** Where does the model run? Today Orchid does inference locally via ONNX + remote provider keys. Server-side equivalent is a project unto itself.

## Risks

- **Data model mismatch — flat notes vs. block tree.** Orchid notes are plain text strings; Potion blocks are Plate.js / Slate JSON trees stored in Yjs binary state. Round-tripping loses formatting unless we agree on Markdown as the lingua franca and accept that Markdown → Plate → Markdown is not bijective.
- **Auth boundary.** Orchid uses Firebase OAuth and Composio for third-party tokens; Potion's auth model (Supabase? bespoke?) is TBD. Until Potion has a stable token format, all integrations should accept a plain bearer token entered manually.
- **Tauri ↔ web bridge.** Orchid is a Tauri desktop app; calling `https://potion.app` from the renderer is fine, but embedding Potion in an iframe inside Tauri requires CSP `frame-src` adjustments in `tauri.conf.json` and may run into cookie/SameSite issues for the embed scenario.
- **Yjs persistence and CRDT semantics.** Orchid has no concept of CRDT page content — naive sync of Plate content would clobber concurrent edits. Anything bidirectional needs y-protocols on both sides or strict source-of-truth rules (Potion authoritative for page text, Orchid authoritative for transcript/highlight payloads).
- **Qdrant vs. Postgres semantics.** Orchid's primary store is a vector DB optimized for similarity search; Potion is row-oriented Postgres. Property filters (`gt`/`lt`/`equals`) work natively in Postgres JSONB, awkwardly in Qdrant. Sync is fine; live mirroring is not.
- **Workspace/project mapping.** Orchid `Project` ≠ Potion `Workspace`. We need an explicit mapping table (`orchid_project_id → potion_workspace_id` and optionally `→ potion_database_page_id`) maintained on the integration side.
- **Schema drift after hackathon.** Whatever schema Orchid integrates against will become a contract. Keep it versioned and behind an `/api/v1/` prefix from day one.

## "Build for integration" checklist

Hackathon tasks Potion should accept now to keep the Orchid merge path cheap:

- [ ] **Stable typed schema export.** Treat `src/types/schema.ts` as the public contract; add a `src/types/index.ts` barrel and never break field names without a version bump. Publish the types as a buildable package (`@potion/schema`) so Orchid can `npm install` it.
- [ ] **Embeddable editor component.** Surface the Plate.js editor as `<PotionEditor pageId workspaceId readOnly?>` — no implicit dependencies on the global app shell, no hard-coded routing, no global state that can't be overridden via props or a Provider.
- [ ] **No hard auth coupling in API routes.** Every write endpoint accepts an `Authorization: Bearer <token>` header; the token verifier is a single replaceable function (`verifyToken(token) → { userId, workspaceId }`). For hackathon ship a stub that accepts a long-lived API key per workspace.
- [ ] **REST import endpoint stub.** Even a noop `POST /api/v1/import/orchid-session` that 200s and creates a Page record and seeds the Hocuspocus Yjs document (`page:${pageId}`) with Markdown-converted Plate content unlocks scenario 1.
- [ ] **Markdown ↔ Plate converter exposed as a util.** Wrap whichever Plate plugin handles MD (Plate has `markdown-serializer`) and export `markdownToPlate(md): PlateValue` and `plateToMarkdown(value): string` from `src/lib/markdown.ts`. Orchid will need both directions.
- [ ] **Yjs persistence endpoint isolated.** Keep the y-websocket server behind a thin internal API so an alternate auth mode (e.g. one-shot signed URLs for Orchid embeds) can be added without touching the editor.
- [ ] **Page IDs are URL-safe.** Use UUIDs or nanoids in routes — anything Orchid can put in `orchid://potion/<workspaceSlug>/<pageId>` without escaping pain.
- [ ] **CORS allowlist is config-driven.** Allow `tauri://localhost`, `https://tauri.localhost`, and an env-configurable list — not hardcoded to a domain.
- [ ] **Editor command registry is data-driven.** Registered via a `registerEditorCommand()` API so external integrators (or a future Orchid plugin) can add `/ask-orchid` without forking.
- [ ] **One sample REST client.** Ship `examples/orchid-export.ts` showing how to authenticate and POST a session — saves the Orchid side a half-day of guessing.

## Recommended strategy

For hackathon scoring: ship **Scenario 1 ("Send to Potion") fully + Scenario 2 ("embed link") as a stub**. Together they demonstrate the integration story without committing either codebase to expensive contracts (no bidirectional sync, no embedded editor, no inference service). Scenarios 3–5 become roadmap items grounded in the schema export, embeddable editor, and import endpoint that this checklist forces Potion to build anyway.
