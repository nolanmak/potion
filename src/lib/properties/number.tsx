/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { defineProperty } from "./registry";
import type { CellProps, EditorProps } from "./registry";
import type { NumberValue } from "./types";
import { cellStyle, inputStyle, mutedStyle } from "./styles";
import { isTaggedObject } from "./parse";

function formatNumber(n: number, format?: string, precision?: number): string {
  const p = typeof precision === "number" ? precision : undefined;
  if (format === "percent") {
    return `${(n * 100).toFixed(p ?? 0)}%`;
  }
  if (format === "currency") {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: p ?? 2,
    }).format(n);
  }
  return p != null ? n.toFixed(p) : String(n);
}

function NumberCell({ value, config }: CellProps<"number">) {
  if (value.value == null) {
    return <span style={{ ...cellStyle, ...mutedStyle }}>—</span>;
  }
  return (
    <span style={cellStyle}>
      {formatNumber(value.value, config.format, config.precision)}
    </span>
  );
}

function NumberEditor({ value, onChange }: EditorProps<"number">) {
  return (
    <input
      type="number"
      style={inputStyle}
      value={value.value ?? ""}
      onChange={(e) => {
        const raw = e.target.value;
        const next: NumberValue = {
          type: "number",
          value: raw === "" ? null : Number(raw),
        };
        onChange(next);
      }}
    />
  );
}

export const numberDef = defineProperty<"number">({
  kind: "number",
  label: "Number",
  defaultConfig: () => ({ format: "number" }),
  defaultValue: () => ({ type: "number", value: null }),
  parseValue: (raw): NumberValue => {
    if (isTaggedObject(raw, "number")) {
      const v = raw.value;
      if (typeof v === "number" && Number.isFinite(v)) {
        return { type: "number", value: v };
      }
    }
    return { type: "number", value: null };
  },
  serializeValue: (value) => ({
    type: "number",
    value: value.value == null || !Number.isFinite(value.value) ? null : value.value,
  }),
  components: {
    Cell: lazy(async () => ({ default: NumberCell })),
    Editor: lazy(async () => ({ default: NumberEditor })),
  },
});