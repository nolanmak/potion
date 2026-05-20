/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { defineProperty } from "./registry";
import type { CellProps, EditorProps } from "./registry";
import type { MultiSelectValue } from "./types";
import { cellStyle, chipRowStyle, chipStyle, colorPalette, mutedStyle, selectStyle } from "./styles";
import { isTaggedObject } from "./parse";

function MultiSelectCell({ value, config }: CellProps<"multi_select">) {
  if (value.value.length === 0) {
    return <span style={{ ...cellStyle, ...mutedStyle }}>Empty</span>;
  }
  return (
    <span style={chipRowStyle}>
      {value.value.map((id) => {
        const opt = config.options.find((o) => o.id === id);
        if (!opt) return null;
        const palette = colorPalette[opt.color];
        return (
          <span
            key={id}
            style={{
              ...chipStyle,
              background: palette.bg,
              color: palette.fg,
            }}
          >
            {opt.value}
          </span>
        );
      })}
    </span>
  );
}

function MultiSelectEditor({ value, config, onChange }: EditorProps<"multi_select">) {
  return (
    <select
      multiple
      style={{ ...selectStyle, minWidth: 140 }}
      value={value.value}
      onChange={(e) => {
        const selected = Array.from(e.target.selectedOptions, (o) => o.value);
        const next: MultiSelectValue = { type: "multi_select", value: selected };
        onChange(next);
      }}
    >
      {config.options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.value}
        </option>
      ))}
    </select>
  );
}

export const multiSelectDef = defineProperty<"multi_select">({
  kind: "multi_select",
  label: "Multi-select",
  defaultConfig: () => ({ options: [] }),
  defaultValue: () => ({ type: "multi_select", value: [] }),
  parseValue: (raw): MultiSelectValue => {
    if (isTaggedObject(raw, "multi_select")) {
      const v = raw.value;
      if (Array.isArray(v) && v.every((x) => typeof x === "string")) {
        return { type: "multi_select", value: v as string[] };
      }
    }
    return { type: "multi_select", value: [] };
  },
  serializeValue: (value) => ({
    type: "multi_select",
    value: Array.isArray(value.value) ? value.value.filter((s) => typeof s === "string") : [],
  }),
  components: {
    Cell: lazy(async () => ({ default: MultiSelectCell })),
    Editor: lazy(async () => ({ default: MultiSelectEditor })),
  },
});