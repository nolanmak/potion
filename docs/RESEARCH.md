# Potion -- Research & Architecture Brief

## What we did

Deep reverse-engineered Notion's internal architecture by intercepting their private APIs and source code through Playwright. We captured the full wire protocol -- every API endpoint, the CRDT text editing format, the real-time WebSocket presence system (Primus/msgstore), the complete 33-command operation set, 113 block types, the transaction queue with IndexedDB write-ahead log, and the exact data structures for collections, views, and permissions.

## Why it matters

We now know exactly how Notion works under the hood, and more importantly, where the complexity is organizational (200+ record types, 10 years of product) vs architectural (CRDT + ordered lists + pub/sub -- well-known patterns we can get for free with libraries).

## What we built from it

A typed schema (`src/types/schema.ts`) for our competition app that maps Notion's internal patterns to a drastically simpler surface. The editor layer uses Plate.js (Slate-based, has slash commands, embeds, drag-and-drop, and Yjs collab built in). The database/views layer is our own -- collections with typed property schemas, views as filter/sort/group configs rendered as table, kanban, or cards.

## Stack

- **Editor:** Plate.js (slash commands, embeds, drag-and-drop, Yjs collab all built-in)
- **Collab:** Yjs + y-websocket + remote cursor overlay
- **Database:** Postgres
- **Schema:** `src/types/schema.ts`

## Competition Requirements Map

| Requirement | Solution | Status |
|---|---|---|
| Document pages with properties | Document + Collection property system | Schema done |
| Rich text editing | Plate.js editor | Plugin selection done |
| Slash command: embed video | Plate `media-video-node` (YouTube native) | Built-in |
| Slash command: link share card | Plate `media-embed-node` + `link-node` | Built-in |
| Block drag-and-drop | Plate `block-draggable` | Built-in |
| Collections (database style) | Collection + PropertyDef schema | Schema done |
| Relationships between docs | `relation` property type | Schema done |
| Table view | `TableViewConfig` with column widths | Schema done |
| Kanban board view | `BoardViewConfig` with groupBy status | Schema done |
| Card/gallery view | `GalleryViewConfig` with cover | Schema done |
| Sorting and filtering | `Sort[]` + `FilterGroup` on View | Schema done |
| Invite teammate | Invite model with token + email | Schema done |
| Access controls | DocumentPermission (full_access/editor/viewer) | Schema done |
| Collaborative editing | Yjs + Plate `remote-cursor-overlay` | Architecture done |
| Search | TBD | Stretch |

## Key Architecture Decisions

1. **No block tree in the DB.** Editor content lives in Yjs binary state, not Postgres rows. The DB only stores document metadata, properties, and collection schemas.

2. **Properties are JSON on Document.** Same pattern as Notion internally. Faster to implement, filterable via Postgres JSON operators.

3. **Every Collection is a Document.** A database is a page. Shows up in sidebar, can have rich text above it, inherits permissions.

4. **Views are config objects, not data.** Table/board/gallery are just different render configs over the same collection. One source of truth.

5. **Status groups = kanban columns.** The `status` property type has groups (To-do, In progress, Complete) whose options become board columns.
