// ============================================================
// Greenfield Games Ep.4 — Collaboration Platform Schema
// Plate.js + Yjs + Postgres
// ============================================================

// --- Auth & Teams ---

export interface User {
  id: string;                // uuid
  email: string;
  name: string;
  avatarUrl: string | null;
  createdAt: Date;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;             // URL-safe identifier
  iconUrl: string | null;
  createdAt: Date;
}

export type WorkspaceRole = "owner" | "admin" | "member" | "guest";

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: Date;
}

export interface Invite {
  id: string;
  workspaceId: string;
  email: string;
  role: WorkspaceRole;
  invitedBy: string;        // userId
  token: string;            // unique invite token
  expiresAt: Date;
  acceptedAt: Date | null;
}

// --- Documents ---

export interface Document {
  id: string;
  workspaceId: string;
  collectionId: string | null;   // null = standalone page, set = database row
  parentId: string | null;       // for nested pages
  title: string;
  icon: string | null;           // emoji or URL
  coverUrl: string | null;
  properties: Record<string, PropertyValue>;  // keyed by PropertyDef.id
  position: number;              // sort order within parent or collection
  createdBy: string;
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
  archivedAt: Date | null;
}

// --- Rich Text / Collaboration ---
// Plate.js editor content lives in Yjs, not in Postgres.
// We store the Yjs binary state for persistence and cold-start.

export interface YjsState {
  documentId: string;        // 1:1 with Document
  state: Uint8Array;         // Y.encodeStateAsUpdate(ydoc)
  stateVector: Uint8Array;   // Y.encodeStateVector(ydoc) — for efficient sync
  updatedAt: Date;
}

// --- Collections (the "database" feature) ---

export interface Collection {
  id: string;
  workspaceId: string;
  documentId: string;        // every collection is backed by a document (the "page" it lives on)
  name: string;
  icon: string | null;
  schema: PropertyDef[];     // ordered column definitions
  defaultViewId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// --- Property System ---

export type PropertyType =
  | "title"
  | "text"
  | "number"
  | "select"
  | "multi_select"
  | "status"
  | "date"
  | "person"
  | "checkbox"
  | "url"
  | "email"
  | "relation";

export interface PropertyDef {
  id: string;                // short stable ID (like Notion's "BmuX")
  name: string;
  type: PropertyType;
  config: PropertyConfig;
}

export type PropertyConfig =
  | { type: "title" }
  | { type: "text" }
  | { type: "number"; format?: NumberFormat }
  | { type: "select"; options: SelectOption[] }
  | { type: "multi_select"; options: SelectOption[] }
  | { type: "status"; groups: StatusGroup[]; options: SelectOption[] }
  | { type: "date" }
  | { type: "person" }
  | { type: "checkbox" }
  | { type: "url" }
  | { type: "email" }
  | { type: "relation"; collectionId: string; bidirectional: boolean };

export type NumberFormat = "number" | "currency" | "percent";

export interface SelectOption {
  id: string;
  value: string;
  color: SelectColor;
}

export type SelectColor =
  | "default" | "gray" | "brown" | "orange" | "yellow"
  | "green" | "blue" | "purple" | "pink" | "red";

export interface StatusGroup {
  id: string;
  name: string;              // "To-do", "In progress", "Complete"
  optionIds: string[];
}

// --- Property Values (stored as JSON on Document.properties) ---

export type PropertyValue =
  | { type: "title"; value: string }
  | { type: "text"; value: string }
  | { type: "number"; value: number | null }
  | { type: "select"; value: string | null }          // optionId
  | { type: "multi_select"; value: string[] }          // optionIds
  | { type: "status"; value: string | null }           // optionId
  | { type: "date"; value: DateValue | null }
  | { type: "person"; value: string[] }                // userIds
  | { type: "checkbox"; value: boolean }
  | { type: "url"; value: string | null }
  | { type: "email"; value: string | null }
  | { type: "relation"; value: string[] };             // documentIds

export interface DateValue {
  start: string;             // ISO date string
  end: string | null;        // null = single date, set = date range
}

// --- Views ---

export type ViewType = "table" | "board" | "gallery";

export interface View {
  id: string;
  collectionId: string;
  name: string;
  type: ViewType;
  config: ViewConfig;
  filter: FilterGroup | null;
  sorts: Sort[];
  createdAt: Date;
  updatedAt: Date;
}

export type ViewConfig =
  | TableViewConfig
  | BoardViewConfig
  | GalleryViewConfig;

export interface TableViewConfig {
  type: "table";
  properties: ViewProperty[];      // column visibility and width
  wrapCells: boolean;
}

export interface BoardViewConfig {
  type: "board";
  groupBy: {
    propertyId: string;            // must be select, status, or multi_select
    hideEmptyGroups: boolean;
  };
  properties: ViewProperty[];      // card properties
  cardSize: "small" | "medium";
}

export interface GalleryViewConfig {
  type: "gallery";
  properties: ViewProperty[];      // card properties
  coverProperty: string | null;    // propertyId for cover image, or null for page cover
  cardSize: "small" | "medium" | "large";
}

export interface ViewProperty {
  propertyId: string;
  visible: boolean;
  width: number | null;            // px, only for table
}

// --- Filtering & Sorting ---

export interface FilterGroup {
  operator: "and" | "or";
  conditions: FilterCondition[];
}

export interface FilterCondition {
  propertyId: string;
  operator: FilterOperator;
  value: unknown;
}

export type FilterOperator =
  | "equals" | "not_equals"
  | "contains" | "not_contains"
  | "starts_with" | "ends_with"
  | "is_empty" | "is_not_empty"
  | "gt" | "gte" | "lt" | "lte"
  | "date_is" | "date_before" | "date_after";

export interface Sort {
  propertyId: string;
  direction: "asc" | "desc";
}

// --- Access Control ---

export type PermissionLevel = "full_access" | "editor" | "viewer";

export interface DocumentPermission {
  id: string;
  documentId: string;
  userId: string | null;           // null = workspace-wide default
  level: PermissionLevel;
  grantedBy: string;
  grantedAt: Date;
}

// --- Slash Command Registry (Plate.js integration) ---
// Not stored in DB — this is the type for the slash menu config

export interface SlashCommand {
  id: string;
  label: string;
  description: string;
  icon: string;
  keywords: string[];              // search aliases
  action: SlashAction;
}

export type SlashAction =
  | { type: "insert_block"; blockType: string }
  | { type: "embed_media"; mediaType: "video" | "image" | "file" | "audio" }
  | { type: "embed_url" }          // generic URL embed / bookmark
  | { type: "create_collection"; viewType: ViewType }
  | { type: "turn_into"; blockType: string };

// --- Realtime / Collaboration (Yjs layer, not DB) ---
// These types describe the wire protocol, not stored data

export interface PresenceState {
  userId: string;
  name: string;
  avatarUrl: string | null;
  cursor: CursorPosition | null;
  lastActive: number;              // timestamp
}

export interface CursorPosition {
  anchor: { path: number[]; offset: number };
  focus: { path: number[]; offset: number };
}
