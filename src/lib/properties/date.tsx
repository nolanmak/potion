/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { defineProperty } from "./registry";
import type { CellProps, EditorProps } from "./registry";
import type { DatePropertyValue } from "./types";
import type { DateValue } from "@/types/schema";
import { cellStyle, inputStyle, mutedStyle } from "./styles";
import { isTaggedObject } from "./parse";

function formatDate(d: DateValue, includeTime?: boolean): string {
  const fmt = (iso: string) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return includeTime
      ? date.toLocaleString()
      : date.toLocaleDateString();
  };
  const start = fmt(d.start);
  return d.end ? `${start} → ${fmt(d.end)}` : start;
}

function DateCell({ value, config }: CellProps<"date">) {
  if (!value.value) {
    return <span style={{ ...cellStyle, ...mutedStyle }}>Empty</span>;
  }
  return <span style={cellStyle}>{formatDate(value.value, config.includeTime)}</span>;
}

function toInputValue(iso: string | undefined, includeTime: boolean): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  const ymd = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (!includeTime) return ymd;
  return `${ymd}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function DateEditor({ value, config, onChange }: EditorProps<"date">) {
  const includeTime = !!config.includeTime;
  return (
    <input
      type={includeTime ? "datetime-local" : "date"}
      style={inputStyle}
      value={toInputValue(value.value?.start, includeTime)}
      onChange={(e) => {
        const raw = e.target.value;
        if (!raw) {
          const next: DatePropertyValue = { type: "date", value: null };
          onChange(next);
          return;
        }
        const iso = new Date(raw).toISOString();
        const next: DatePropertyValue = {
          type: "date",
          value: { start: iso, end: value.value?.end ?? null },
        };
        onChange(next);
      }}
    />
  );
}

export const dateDef = defineProperty<"date">({
  kind: "date",
  label: "Date",
  defaultConfig: () => ({ includeTime: false }),
  defaultValue: () => ({ type: "date", value: null }),
  parseValue: (raw): DatePropertyValue => {
    if (isTaggedObject(raw, "date")) {
      const v = raw.value;
      if (
        v &&
        typeof v === "object" &&
        typeof (v as { start?: unknown }).start === "string"
      ) {
        const dv = v as { start: string; end?: string | null };
        return {
          type: "date",
          value: { start: dv.start, end: dv.end ?? null },
        };
      }
      if (v === null) return { type: "date", value: null };
    }
    return { type: "date", value: null };
  },
  serializeValue: (value) => ({
    type: "date",
    value: value.value
      ? { start: value.value.start, end: value.value.end ?? null }
      : null,
  }),
  components: {
    Cell: lazy(async () => ({ default: DateCell })),
    Editor: lazy(async () => ({ default: DateEditor })),
  },
});