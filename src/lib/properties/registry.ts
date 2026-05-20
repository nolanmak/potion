// Property type registry.
//
// One entry per PropertyType. Components are lazy-imported so
// consumers only pay for what they actually render.

import { lazy } from "react";
import type { ComponentType, LazyExoticComponent } from "react";
import type { ConfigFor, PropertyType, ValueFor } from "./types";

// Components in the registry are passed at runtime as lazy
// component refs; consumers wrap them in <Suspense>.
export interface CellProps<K extends PropertyType> {
  value: ValueFor<K>;
  config: ConfigFor<K>;
}

export interface EditorProps<K extends PropertyType> {
  value: ValueFor<K>;
  config: ConfigFor<K>;
  onChange: (next: ValueFor<K>) => void;
  // Optional extras some editors use (e.g. person candidate list).
  // Editors that don't need this ignore it.
  extras?: Record<string, unknown>;
}

export interface PropertyComponents<K extends PropertyType> {
  Cell: LazyExoticComponent<ComponentType<CellProps<K>>>;
  Editor: LazyExoticComponent<ComponentType<EditorProps<K>>>;
  Chip?: LazyExoticComponent<ComponentType<CellProps<K>>>;
}

export interface PropertyTypeDef<K extends PropertyType> {
  kind: K;
  label: string;
  defaultConfig: () => ConfigFor<K>;
  defaultValue: (config: ConfigFor<K>) => ValueFor<K>;
  // Coerce arbitrary JSON into the canonical value shape.
  parseValue: (raw: unknown) => ValueFor<K>;
  // Canonicalize before persisting.
  serializeValue: (value: ValueFor<K>) => ValueFor<K>;
  components: PropertyComponents<K>;
}

// Helper used by every module to declare a registry entry without
// fighting the type-system on the K parameter.
export function defineProperty<K extends PropertyType>(
  def: PropertyTypeDef<K>,
): PropertyTypeDef<K> {
  return def;
}

// The registry itself. Each entry is loaded synchronously here
// (small modules), but the React components inside `components`
// are themselves React.lazy() so rendering them is on-demand.
//
// We intentionally import the lazy bundles via dynamic `import()`
// at the call site -- the module re-exports its `def` synchronously
// so the registry stays type-safe and tree-shakable.

import { textDef } from "./text";
import { numberDef } from "./number";
import { selectDef } from "./select";
import { multiSelectDef } from "./multiSelect";
import { statusDef } from "./status";
import { dateDef } from "./date";
import { personDef } from "./person";
import { checkboxDef } from "./checkbox";
import { urlDef } from "./url";
import { emailDef } from "./email";
import { relationDef } from "./relation";

export type PropertyTypeRegistry = {
  [K in PropertyType]: PropertyTypeDef<K>;
};

export const propertyTypeRegistry: PropertyTypeRegistry = {
  text: textDef,
  number: numberDef,
  select: selectDef,
  multi_select: multiSelectDef,
  status: statusDef,
  date: dateDef,
  person: personDef,
  checkbox: checkboxDef,
  url: urlDef,
  email: emailDef,
  relation: relationDef,
};

// Convenience lookup with narrowed types.
export function getPropertyTypeDef<K extends PropertyType>(
  kind: K,
): PropertyTypeDef<K> {
  return propertyTypeRegistry[kind];
}

// Re-export `lazy` so per-property modules import it from a single
// place; keeps the surface area small.
export { lazy };
