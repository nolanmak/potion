/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { defineProperty } from "./registry";
import type { CellProps, EditorProps } from "./registry";
import type { EmailValue } from "./types";
import { cellStyle, inputStyle, mutedStyle } from "./styles";
import { isTaggedObject } from "./parse";

function EmailCell({ value }: CellProps<"email">) {
  if (!value.value) {
    return <span style={{ ...cellStyle, ...mutedStyle }}>Empty</span>;
  }
  return (
    <a
      style={{ ...cellStyle, color: "#2563eb", textDecoration: "underline" }}
      href={`mailto:${value.value}`}
    >
      {value.value}
    </a>
  );
}

function EmailEditor({ value, config, onChange }: EditorProps<"email">) {
  return (
    <input
      type="email"
      style={inputStyle}
      value={value.value}
      placeholder={config.placeholder ?? "name@example.com"}
      onChange={(e) => {
        const next: EmailValue = { type: "email", value: e.target.value };
        onChange(next);
      }}
    />
  );
}

export const emailDef = defineProperty<"email">({
  kind: "email",
  label: "Email",
  defaultConfig: () => ({}),
  defaultValue: () => ({ type: "email", value: "" }),
  parseValue: (raw): EmailValue => {
    if (isTaggedObject(raw, "email")) {
      const v = raw.value;
      if (typeof v === "string") return { type: "email", value: v };
    }
    return { type: "email", value: "" };
  },
  serializeValue: (value) => ({ type: "email", value: value.value ?? "" }),
  components: {
    Cell: lazy(async () => ({ default: EmailCell })),
    Editor: lazy(async () => ({ default: EmailEditor })),
  },
});