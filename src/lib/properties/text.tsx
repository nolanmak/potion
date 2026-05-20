/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { defineProperty } from "./registry";
import type { CellProps, EditorProps } from "./registry";
import type { TextValue } from "./types";
import { cellStyle, inputStyle, mutedStyle } from "./styles";
import { isTaggedObject } from "./parse";

function TextCell({ value }: CellProps<"text">) {
  if (!value.value) {
    return <span style={{ ...cellStyle, ...mutedStyle }}>Empty</span>;
  }
  return <span style={cellStyle}>{value.value}</span>;
}

function TextEditor({ value, config, onChange }: EditorProps<"text">) {
  return (
    <input
      type="text"
      style={inputStyle}
      value={value.value}
      placeholder={config.placeholder ?? ""}
      onChange={(e) =>
        onChange({ type: "text", value: e.target.value } satisfies TextValue)
      }
    />
  );
}

export const textDef = defineProperty<"text">({
  kind: "text",
  label: "Text",
  defaultConfig: () => ({}),
  defaultValue: () => ({ type: "text", value: "" }),
  parseValue: (raw): TextValue => {
    if (isTaggedObject(raw, "text") && typeof raw.value === "string") {
      return { type: "text", value: raw.value };
    }
    return { type: "text", value: "" };
  },
  serializeValue: (value) => ({ type: "text", value: value.value ?? "" }),
  components: {
    Cell: lazy(async () => ({ default: TextCell })),
    Editor: lazy(async () => ({ default: TextEditor })),
  },
});