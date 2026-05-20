/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { defineProperty } from "./registry";
import type { CellProps, EditorProps } from "./registry";
import type { UrlValue } from "./types";
import { cellStyle, inputStyle, mutedStyle } from "./styles";
import { isTaggedObject } from "./parse";

function UrlCell({ value }: CellProps<"url">) {
  if (!value.value) {
    return <span style={{ ...cellStyle, ...mutedStyle }}>Empty</span>;
  }
  return (
    <a
      style={{ ...cellStyle, color: "#2563eb", textDecoration: "underline" }}
      href={value.value}
      target="_blank"
      rel="noopener noreferrer"
    >
      {value.value}
    </a>
  );
}

function UrlEditor({ value, config, onChange }: EditorProps<"url">) {
  return (
    <input
      type="url"
      style={inputStyle}
      value={value.value}
      placeholder={config.placeholder ?? "https://"}
      onChange={(e) => {
        const next: UrlValue = { type: "url", value: e.target.value };
        onChange(next);
      }}
    />
  );
}

export const urlDef = defineProperty<"url">({
  kind: "url",
  label: "URL",
  defaultConfig: () => ({}),
  defaultValue: () => ({ type: "url", value: "" }),
  parseValue: (raw): UrlValue => {
    if (isTaggedObject(raw, "url")) {
      const v = raw.value;
      if (typeof v === "string") return { type: "url", value: v };
    }
    return { type: "url", value: "" };
  },
  serializeValue: (value) => ({ type: "url", value: value.value ?? "" }),
  components: {
    Cell: lazy(async () => ({ default: UrlCell })),
    Editor: lazy(async () => ({ default: UrlEditor })),
  },
});