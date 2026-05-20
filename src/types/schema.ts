// ============================================================
// Potion — Collaboration Platform Schema
// 6 tables: User, Workspace, WorkspaceMember, Page, View, Share
// Editor content lives in Yjs/Plate via Hocuspocus, not here.
// ============================================================

// --- Auth & Teams ---

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  createdAt: Date;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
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

// --- Pages ---
// A Page is either a standalone page or a database.
// Database rows are also Pages, with databaseId set.

export type PageType = "page" | "database";

export interface Page {
  id: string;
  workspaceId: string;
  type: PageType;

  // Tree nesting — sidebar, breadcrumbs, subpages.
  parentPageId: string | null;

  // Non-null only when this page is a row inside a database.
  databaseId: string | null;

  title: string;
  icon: string | null;
  coverUrl: string | null;

  // Property values for database rows, keyed by PropertyDef.id.
  // null for standalone pages that aren't in a database.
  properties: Record<string, PropertyValue> | null;

  // Column definitions. Non-null only when type === "database".
  schema: PropertyDef[] | null;

  position: number;

  createdBy: string;
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
  archivedAt: Date | null;
}

// Yjs document naming convention (not a column):
// const ydocName = (pageId: string) => `page:${pageId}`;
// Hocuspocus uses this to map connections to persisted documents.

// --- Property System ---

export type PropertyType =
  | "text"
  | "number"
  | "select"
  | "date"
  | "person"
  | "checkbox"
  | "relation";

export interface PropertyDef {
  id: string;
  name: string;
  type: PropertyType;
  options?: SelectOption[];       // only for select
  relationPageId?: string;        // only for relation: the target database page id
}

export interface SelectOption {
  id: string;
  value: string;
  color: SelectColor;
}

export type SelectColor =
  | "default" | "gray" | "brown" | "orange" | "yellow"
  | "green" | "blue" | "purple" | "pink" | "red";

// --- Property Values ---
// Stored as JSON on Page.properties, keyed by PropertyDef.id.

export type PropertyValue =
  | { type: "text"; value: string }
  | { type: "number"; value: number | null }
  | { type: "select"; value: string | null }
  | { type: "date"; value: DateValue | null }
  | { type: "person"; value: string[] }
  | { type: "checkbox"; value: boolean }
  | { type: "relation"; value: string[] };

export interface DateValue {
  start: string;
  end: string | null;
}

// --- Views ---
// A view is a lens over a database's rows: filter, sort, layout.

export type ViewType = "table" | "board" | "gallery";

export interface View {
  id: string;
  databaseId: string;
  name: string;
  type: ViewType;
  config: ViewConfig;
  filter: FilterGroup | null;
  sorts: Sort[];
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

export type ViewConfig = TableConfig | BoardConfig | GalleryConfig;

export interface TableConfig {
  type: "table";
  properties: ViewProperty[];
}

export interface BoardConfig {
  type: "board";
  groupBy: string;                // propertyId of a select property
  properties: ViewProperty[];
}

export interface GalleryConfig {
  type: "gallery";
  properties: ViewProperty[];
}

export interface ViewProperty {
  propertyId: string;
  visible: boolean;
  width?: number;
}

// --- Filtering & Sorting ---

export interface FilterGroup {
  operator: "and" | "or";
  conditions: FilterCondition[];
}

export interface FilterCondition {
  propertyId: string;
  operator: FilterOperator;
  value: string | number | boolean | string[] | null;
}

export type FilterOperator =
  | "equals" | "not_equals"
  | "contains" | "not_contains"
  | "is_empty" | "is_not_empty"
  | "gt" | "gte" | "lt" | "lte";

export interface Sort {
  propertyId: string;
  direction: "asc" | "desc";
}

// --- Sharing ---
// Link-based access. Generate a token, share the URL, recipient gets access.

export interface Share {
  id: string;
  pageId: string;
  token: string;
  access: "read" | "write";
  createdBy: string;
  createdAt: Date;
  expiresAt: Date | null;
  revokedAt: Date | null;
}
