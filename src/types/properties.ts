// ============================================================
// Property registry-wide types
//
// Extends the simpler base PropertyType in `schema.ts` with the
// additional kinds the property registry needs to ship
// (status, multi_select, url, email). schema.ts is intentionally
// untouched so the wire schema stays stable until the migration
// task lands.
// ============================================================

import type { DateValue, SelectColor, SelectOption } from "./schema";

// All property kinds the registry knows about.
// Superset of PropertyType in schema.ts.
export type RegistryPropertyType =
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

// ---- Per-property config shapes ----

export interface TextConfig {
  placeholder?: string;
}

export interface NumberConfig {
  format?: "number" | "percent" | "currency";
  precision?: number;
}

export interface SelectConfig {
  options: SelectOption[];
}

export interface MultiSelectConfig {
  options: SelectOption[];
}

export interface StatusOption {
  id: string;
  name: string;
}

export interface StatusGroup {
  id: string;
  name: string;
  color: SelectColor;
  options: StatusOption[];
}

export interface StatusConfig {
  groups: StatusGroup[];
}

export interface DateConfig {
  includeTime?: boolean;
}

export interface PersonConfig {
  allowMultiple?: boolean;
}

export interface CheckboxConfig {
  trueLabel?: string;
  falseLabel?: string;
}

export interface UrlConfig {
  placeholder?: string;
}

export interface EmailConfig {
  placeholder?: string;
}

export interface RelationConfig {
  targetDatabaseId: string | null;
}

// ---- Per-property serialized value shapes ----

export interface TextValue {
  type: "text";
  value: string;
}

export interface NumberValue {
  type: "number";
  value: number | null;
}

export interface SelectValue {
  type: "select";
  value: string | null;
}

export interface MultiSelectValue {
  type: "multi_select";
  value: string[];
}

export interface StatusValue {
  type: "status";
  value: string | null;
}

export interface DatePropertyValue {
  type: "date";
  value: DateValue | null;
}

export interface PersonValue {
  type: "person";
  value: string[];
}

export interface CheckboxValue {
  type: "checkbox";
  value: boolean;
}

export interface UrlValue {
  type: "url";
  value: string;
}

export interface EmailValue {
  type: "email";
  value: string;
}

export interface RelationValue {
  type: "relation";
  value: string[];
}

export type AnyPropertyValue =
  | TextValue
  | NumberValue
  | SelectValue
  | MultiSelectValue
  | StatusValue
  | DatePropertyValue
  | PersonValue
  | CheckboxValue
  | UrlValue
  | EmailValue
  | RelationValue;

// Map kind -> config / value for type-safe registry consumers.
export interface PropertyKindMap {
  text: { config: TextConfig; value: TextValue };
  number: { config: NumberConfig; value: NumberValue };
  select: { config: SelectConfig; value: SelectValue };
  multi_select: { config: MultiSelectConfig; value: MultiSelectValue };
  status: { config: StatusConfig; value: StatusValue };
  date: { config: DateConfig; value: DatePropertyValue };
  person: { config: PersonConfig; value: PersonValue };
  checkbox: { config: CheckboxConfig; value: CheckboxValue };
  url: { config: UrlConfig; value: UrlValue };
  email: { config: EmailConfig; value: EmailValue };
  relation: { config: RelationConfig; value: RelationValue };
}

export type ConfigFor<K extends RegistryPropertyType> = PropertyKindMap[K]["config"];
export type ValueFor<K extends RegistryPropertyType> = PropertyKindMap[K]["value"];
