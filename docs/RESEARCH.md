# Potion -- Research & Architecture Brief

## What we did

Deep reverse-engineered Notion's internal architecture by intercepting their private APIs and source code through Playwright. We captured the full wire protocol -- every API endpoint, the CRDT text editing format, the real-time WebSocket presence system (Primus/msgstore), the complete 33-command operation set, 113 block types, the transaction queue with IndexedDB write-ahead log, and the exact data structures for collections, views, and permissions.

## Why it matters

We now know exactly how Notion works under the hood, and more importantly, where the complexity is organizational (200+ record types, 10 years of product) vs architectural (CRDT + ordered lists + pub/sub -- well-known patterns we can get for free with libraries).

## What we built from it

A typed schema (`src/types/schema.ts`) for our competition app that maps Notion's internal patterns to a drastically simpler surface. 6 tables total: `User`, `Workspace`, `WorkspaceMember`, `Page`, `View`, `Share`. The editor layer uses Plate.js (Slate-based, has slash commands, embeds, drag-and-drop, and Yjs collab built in). The database/views layer is our own -- Page with `type: "database"` holds the property schema, child Pages are rows, Views are filter/sort/group configs rendered as table, kanban, or cards.

## Stack

- **Editor:** Plate.js (slash commands, embeds, drag-and-drop, Yjs collab all built-in)
- **Collab:** Yjs + Hocuspocus + remote cursor overlay
- **Database:** Postgres
- **Schema:** `src/types/schema.ts`

## Competition Requirements Map

| Requirement | Solution | Status |
|---|---|---|
| Document pages with properties | `Page` with `properties` JSON column | Schema done |
| Rich text editing | Plate.js editor | Plugin selection done |
| Slash command: embed video | Plate `media-video-node` (YouTube native) | Built-in |
| Slash command: link share card | Plate `media-embed-node` + `link-node` | Built-in |
| Block drag-and-drop | Plate `block-draggable` | Built-in |
| Collections (database style) | `Page` with `type: "database"` + `schema` column | Schema done |
| Relationships between docs | `relation` property type | Schema done |
| Table view | `TableConfig` on `View` | Schema done |
| Kanban board view | `BoardConfig` with `groupBy` select property | Schema done |
| Card/gallery view | `GalleryConfig` on `View` | Schema done |
| Sorting and filtering | `Sort[]` + `FilterGroup` on `View` | Schema done |
| Invite teammate / share | `Share` table with token + access level | Schema done |
| Access controls | `Share` (read/write) + `WorkspaceMember` roles | Schema done |
| Collaborative editing | Yjs + Hocuspocus + Plate `remote-cursor-overlay` | Architecture done |
| Search | TBD | Stretch |

## Key Architecture Decisions

1. **6 tables, not 10.** After multi-model schema review (codex, qwen3-coder, grok, kimi-k2.6), we merged Document + Collection into a single `Page` table with `type: "page" | "database"`. Database rows are child Pages with `databaseId` set.

2. **`parentPageId` + `databaseId`, not one `parentId`.** A page nested in the sidebar uses `parentPageId`. A row inside a database uses `databaseId`. No ambiguity in queries.

3. **No block tree in the DB.** Editor content lives in Yjs via Hocuspocus, not Postgres. The DB only stores page metadata, properties, and database schemas.

4. **Properties are JSON on Page.** Same pattern as Notion internally. 7 property types: `text`, `number`, `select`, `date`, `person`, `checkbox`, `relation`.

5. **Views are config objects, not data.** Table/board/gallery are just different render configs over the same database's rows. Board groups by a `select` property -- each option becomes a kanban column.

6. **Link-based sharing.** `Share` table with token + access level replaces both invitations and per-document permissions for the hackathon. `WorkspaceMember` handles workspace-level roles.

7. **Hocuspocus for Yjs persistence.** No `YjsState` table in our schema. Hocuspocus handles Yjs document persistence via its built-in Postgres extension. Document naming convention: `page:${pageId}`.
