/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { defineProperty } from "./registry";
import type { CellProps, EditorProps } from "./registry";
import type { CheckboxValue } from "./types";
import { cellStyle } from "./styles";
import { isTaggedObject } from "./parse";

function CheckboxCell({ value, config }: CellProps<"checkbox">) {
  return (
    <span style={cellStyle}>
      <input type="checkbox" checked={value.value} readOnly />
      {value.value && config.trueLabel ? <span>{config.trueLabel}</span> : null}
      {!value.value && config.falseLabel ? <span>{config.falseLabel}</span> : null}
    </span>
  );
}

function CheckboxEditor({ value, onChange }: EditorProps<"checkbox">) {
  return (
    <input
      type="checkbox"
      checked={value.value}
      onChange={(e) => {
        const next: CheckboxValue = { type: "checkbox", value: e.target.checked };
        onChange(next);
      }}
    />
  );
}

export const checkboxDef = defineProperty<"checkbox">({
  kind: "checkbox",
  label: "Checkbox",
  defaultConfig: () => ({}),
  defaultValue: () => ({ type: "checkbox", value: false }),
  parseValue: (raw): CheckboxValue => {
    if (isTaggedObject(raw, "checkbox")) {
      return { type: "checkbox", value: !!raw.value };
    }
    return { type: "checkbox", value: false };
  },
  serializeValue: (value) => ({ type: "checkbox", value: !!value.value }),
  components: {
    Cell: lazy(async () => ({ default: CheckboxCell })),
    Editor: lazy(async () => ({ default: CheckboxEditor })),
  },
});