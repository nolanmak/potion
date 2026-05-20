// Usage examples for `@/lib/properties`. This file is documentation
// in TypeScript form so editors give live feedback on the API shape.
// It is intentionally not wired into any runtime path.

import {
  propertyTypeRegistry,
  getPropertyTypeDef,
  getStatusGroups,
  type PropertyType,
  type PropertyValue,
  type StatusConfig,
} from "./index";

// 1. Enumerate every supported property type.
export function listSupportedTypes(): PropertyType[] {
  return Object.keys(propertyTypeRegistry) as PropertyType[];
}

// 2. Seed a new database column with sane defaults.
export function seedDefaultColumn<K extends PropertyType>(kind: K) {
  const def = getPropertyTypeDef(kind);
  const config = def.defaultConfig();
  const value = def.defaultValue(config);
  return { kind, config, value };
}

// 3. Parse a raw JSON blob from `documents.properties` into a typed
// value. Unknown shapes coerce to the type's empty value.
export function parseStoredValue<K extends PropertyType>(
  kind: K,
  raw: unknown,
): PropertyValue {
  // Cast: each kind's parseValue returns its own narrowed shape but the
  // union of all of them is exactly `PropertyValue`.
  return getPropertyTypeDef(kind).parseValue(raw) as PropertyValue;
}

// 4. Build Kanban columns from a status property's config.
export function statusColumns(config: StatusConfig) {
  return getStatusGroups(config).map((group) => ({
    id: group.id,
    title: group.name,
    color: group.color,
    optionIds: group.options.map((o) => o.id),
  }));
}

// 5. Rendering a cell in a host view (sketch only):
//
//   const def = getPropertyTypeDef(kind);
//   const Cell = def.components.Cell;
//   <Suspense fallback={null}>
//     <Cell value={value} config={config} />
//   </Suspense>
