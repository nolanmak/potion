/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { defineProperty } from "./registry";
import type { CellProps, EditorProps } from "./registry";
import type { SelectValue } from "./types";
import type { SelectOption } from "@/types/schema";
import { cellStyle, chipStyle, colorPalette, mutedStyle, selectStyle } from "./styles";
import { isTaggedObject } from "./parse";

function findOption(options: SelectOption[], id: string | null): SelectOption | undefined {
  if (!id) return undefined;
  return options.find((o) => o.id === id);
}

function SelectCell({ value, config }: CellProps<"select">) {
  const opt = findOption(config.options, value.value);
  if (!opt) {
    return <span style={{ ...cellStyle, ...mutedStyle }}>Empty</span>;
  }
  const palette = colorPalette[opt.color];
  return (
    <span
      style={{
        ...chipStyle,
        background: palette.bg,
        color: palette.fg,
      }}
    >
      {opt.value}
    </span>
  );
}

function SelectEditor({ value, config, onChange }: EditorProps<"select">) {
  return (
    <select
      style={selectStyle}
      value={value.value ?? ""}
      onChange={(e) => {
        const next: SelectValue = {
          type: "select",
          value: e.target.value === "" ? null : e.target.value,
        };
        onChange(next);
      }}
    >
      <option value="">— None —</option>
      {config.options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.value}
        </option>
      ))}
    </select>
  );
}

export const selectDef = defineProperty<"select">({
  kind: "select",
  label: "Select",
  defaultConfig: () => ({ options: [] }),
  defaultValue: () => ({ type: "select", value: null }),
  parseValue: (raw): SelectValue => {
    if (isTaggedObject(raw, "select")) {
      const v = raw.value;
      if (typeof v === "string") return { type: "select", value: v };
      if (v === null) return { type: "select", value: null };
    }
    return { type: "select", value: null };
  },
  serializeValue: (value) => ({ type: "select", value: value.value ?? null }),
  components: {
    Cell: lazy(async () => ({ default: SelectCell })),
    Editor: lazy(async () => ({ default: SelectEditor })),
    Chip: lazy(async () => ({ default: SelectCell })),
  },
});