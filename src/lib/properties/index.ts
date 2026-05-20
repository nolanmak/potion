// Public surface for the property type registry.
//
// Usage:
//   import {
//     propertyTypeRegistry,
//     getPropertyTypeDef,
//     type PropertyValue,
//     type PropertyType,
//   } from "@/lib/properties";

export {
  propertyTypeRegistry,
  getPropertyTypeDef,
  defineProperty,
} from "./registry";

export type {
  PropertyTypeDef,
  PropertyTypeRegistry,
  PropertyComponents,
  CellProps,
  EditorProps,
} from "./registry";

export type {
  PropertyType,
  PropertyValue,
  ConfigFor,
  ValueFor,
  PropertyKindMap,
  TextValue,
  NumberValue,
  SelectValue,
  MultiSelectValue,
  StatusValue,
  DatePropertyValue,
  PersonValue,
  CheckboxValue,
  UrlValue,
  EmailValue,
  RelationValue,
  TextConfig,
  NumberConfig,
  SelectConfig,
  MultiSelectConfig,
  StatusConfig,
  StatusGroup,
  StatusOption,
  DateConfig,
  PersonConfig,
  CheckboxConfig,
  UrlConfig,
  EmailConfig,
  RelationConfig,
} from "./types";

export { getStatusGroups, findStatusOption } from "./status";

export { colorPalette } from "./styles";
